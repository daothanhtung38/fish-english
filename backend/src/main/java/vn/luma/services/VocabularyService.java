package vn.luma.services;

import java.text.Normalizer;
import java.time.Instant;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.luma.exceptions.ApiException;
import vn.luma.models.dtos.VocabularyModels.*;
import vn.luma.repositories.*;
import vn.luma.repositories.ReviewRepository.State;
import vn.luma.services.StudyService.Actor;
import vn.luma.services.ReviewScheduler.Rating;

@Service
@Transactional(readOnly=true)
public class VocabularyService {
    private final StudyRepository study;
    private final VocabularyRepository words;
    private final DeckRepository decks;
    private final ReviewRepository reviews;
    private final ReviewScheduler scheduler;

    public VocabularyService(StudyRepository study,VocabularyRepository words,DeckRepository decks,
                             ReviewRepository reviews,ReviewScheduler scheduler) {
        this.study=study;
        this.words=words;
        this.decks=decks;
        this.reviews=reviews;
        this.scheduler=scheduler;
    }

    private static ApiException missing() {
        return new ApiException(HttpStatus.NOT_FOUND,"VOCAB_NOT_FOUND","Không tìm thấy từ, câu hoặc bộ thẻ.");
    }
    private static ApiException invalid(String text) {
        return new ApiException(HttpStatus.BAD_REQUEST,"VOCAB_INVALID",text);
    }
    private static ApiException stale() {
        return new ApiException(HttpStatus.CONFLICT,"REVIEW_CHANGED","Lịch ôn đã thay đổi. Vui lòng tải lại thẻ.");
    }
    private static String normalize(String text) {
        return Normalizer.normalize(text,Normalizer.Form.NFKC).strip().replaceAll("\\s+"," ")
                .replace('’','\'').replace('‘','\'').toLowerCase(Locale.ROOT);
    }
    private static boolean matches(String sentence,String lemma,Integer index) {
        var tokens=DictationScorer.words(sentence);
        var term=DictationScorer.words(lemma);
        if(term.isEmpty()) return false;
        if(index==null) return Collections.indexOfSubList(tokens,term)>=0;
        return index>=0 && index<=tokens.size()-term.size() && tokens.subList(index,index+term.size()).equals(term);
    }

    public List<Sense> lookup(Actor actor,String q,String locale,UUID contextId) {
        String term=normalize(q);
        if(term.isBlank() || term.length()>120 || !Set.of("vi","vi-VN","en","en-US","en-GB").contains(locale))
            throw invalid("Hãy nhập một từ hoặc cụm từ tiếng Anh tối đa 120 ký tự.");
        if (contextId!=null && !matches(words.segment(actor,contextId).orElseThrow(VocabularyService::missing),term,null))
            throw invalid("Từ này không khớp với câu đang học.");
        var senses=words.lookup(actor.id(),term);
        if (locale.startsWith("en-")) senses.forEach(s->s.pronunciations()
                .sort(Comparator.comparing(p->!p.accent().equals(locale))));
        return senses;
    }

    private List<Card> cards(Actor actor,List<State> rows,Instant now) {
        var senses=words.byIds(actor.id(),rows.stream().map(State::sense).toList());
        var contexts=words.contexts(actor,rows.stream().map(State::item).toList());
        return rows.stream().map(r->new Card(r.id(),r.item(),senses.get(r.sense()),
                contexts.getOrDefault(r.item(),List.of()),r.note(),r.due(),r.minutes(),r.lapses(),
                r.version(),!r.due().isAfter(now))).toList();
    }

    public List<Card> notebook(Actor actor) {
        return cards(actor,reviews.notebook(actor.id()),scheduler.now());
    }

    @Transactional
    public Card save(Actor actor,Save request) {
        UUID user=actor.id();
        study.lock(user);
        return saveLocked(actor,request);
    }

    private Card saveLocked(Actor actor,Save request) {
        UUID user=actor.id();
        Sense sense=words.byIds(user,List.of(request.senseId())).get(request.senseId());
        if(sense==null) throw missing();
        if((request.segmentId()==null)!=(request.tokenIndex()==null)) throw invalid("Thiếu câu hoặc vị trí từ.");
        Instant now=scheduler.now();
        UUID item=reviews.save(user,sense.id(),now);
        if(request.segmentId()!=null) {
            String line=words.segment(actor,request.segmentId()).orElseThrow(VocabularyService::missing);
            if(!matches(line,sense.lemma(),request.tokenIndex())) throw invalid("Vị trí từ không khớp với câu.");
            reviews.context(item,request.segmentId(),request.tokenIndex(),line);
        }
        return cards(actor,reviews.byItem(user,item),now).getFirst();
    }

    @Transactional
    public Card manual(Actor actor,Manual input) {
        UUID user=actor.id();
        study.lock(user);
        String lemma=normalize(input.lemma());
        if(lemma.length()>120 || DictationScorer.words(lemma).isEmpty()) throw invalid("Từ chưa hợp lệ.");
        UUID sense=words.manual(user,lemma,input.gloss().strip(),input.example().strip());
        if(input.deckSlug()!=null && !input.deckSlug().isBlank() && !decks.addPrivate(user,input.deckSlug(),sense))
            throw missing();
        // A bad token must roll back the manual entry, deck change and review card together.
        return saveLocked(actor,new Save(sense,input.segmentId(),input.tokenIndex()));
    }

    private static void page(int cursor,int limit) {
        if(cursor<0 || limit<1 || limit>100) throw invalid("Trang không hợp lệ.");
    }
    private static Integer next(int total,int cursor,int limit) {
        return cursor<total-limit ? cursor+limit : null;
    }

    public DeckPage list(UUID user,String tag,String level,int cursor,int limit) {
        page(cursor,limit);
        List<Deck> result=decks.list(user,scheduler.now()).stream()
                .filter(d->tag.isBlank() || d.tag().equalsIgnoreCase(tag))
                .filter(d->level.isBlank() || d.level().equalsIgnoreCase(level)).toList();
        return new DeckPage(result.stream().skip(cursor).limit(limit).toList(),result.size(),next(result.size(),cursor,limit));
    }

    public DeckDetail detail(UUID user,String slug) {
        return decks.detail(user,slug,scheduler.now()).orElseThrow(VocabularyService::missing);
    }

    @Transactional
    public DeckDetail create(UUID user,CreateDeck request) {
        study.lock(user);
        var unique=new LinkedHashSet<>(request.senseIds());
        var selected=words.byIds(user,unique);
        if(selected.size()!=unique.size()) throw missing();
        if(request.visibility().equals("COMMUNITY") && selected.values().stream().anyMatch(Sense::personal))
            throw invalid("Bộ cộng đồng chỉ được chứa nghĩa công khai. Hãy chọn bộ riêng tư để dùng từ tự thêm.");
        return detail(user,decks.create(user,request,unique));
    }

    @Transactional
    public DeckDetail enroll(UUID user,String slug) {
        study.lock(user);
        var deck=detail(user,slug);
        var now=scheduler.now();
        deck.groups().forEach(g->g.senses().forEach(s->reviews.save(user,s.id(),now)));
        return detail(user,slug);
    }

    public Due due(Actor actor,String kind,int cursor,int limit) {
        page(cursor,limit);
        if(!"VOCABULARY".equalsIgnoreCase(kind)) throw invalid("Loại thẻ chưa được hỗ trợ.");
        Instant now=scheduler.now();
        int total=reviews.dueIds(actor.id(),now).size();
        var items=cards(actor,reviews.due(actor.id(),now,limit,cursor),now);
        return new Due(items,total,next(total,cursor,limit),reviews.nextDue(actor.id(),now));
    }

    @Transactional
    public Receipt rate(UUID user,UUID id,Rate input) {
        Rating rating;
        try { rating=Rating.valueOf(input.rating().toUpperCase(Locale.ROOT)); }
        catch (IllegalArgumentException e) { throw invalid("Chọn Khó, Thường hoặc Dễ."); }
        study.lock(user);
        var old=reviews.event(user,input.clientKey());
        if (old.isPresent()) {
            var receipt=old.get();
            if(receipt.cardId().equals(id) && receipt.rating().equals(rating.name())
                    && receipt.version()-1==input.version()) return receipt;
            throw new ApiException(HttpStatus.CONFLICT,"REVIEW_KEY_CONFLICT","Mã đánh giá đã dùng cho thao tác khác.");
        }
        State card=reviews.byId(user,id).orElseThrow(VocabularyService::missing);
        if(card.version()!=input.version() || card.due().isAfter(scheduler.now())) throw stale();
        var schedule=scheduler.next(card.minutes(),card.lapses(),rating);
        if(!reviews.advance(user,card,schedule)) throw stale();
        return reviews.log(user,card,schedule,rating.name(),input.clientKey());
    }
}
