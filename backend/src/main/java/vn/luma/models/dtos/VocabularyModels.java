package vn.luma.models.dtos;

import java.time.Instant;
import java.util.*;
import jakarta.validation.constraints.*;

public final class VocabularyModels {
    private VocabularyModels() {}
    public record Pronunciation(String accent,String ipa,String audioUrl) {}
    public record Sense(UUID id,String lemma,String partOfSpeech,String gloss,String definition,String source,
                        List<Pronunciation> pronunciations,List<String> examples,boolean saved,boolean personal) {}
    public record Context(UUID segmentId,int tokenIndex,String excerpt,String lesson) {}
    public record Save(@NotNull UUID senseId,UUID segmentId,@PositiveOrZero Integer tokenIndex) {}
    public record Manual(@NotBlank @Size(max=120) String lemma,@NotBlank @Size(max=500) String gloss,
                         @NotNull @Size(max=1000) String example,@Size(max=100) String deckSlug,
                         UUID segmentId,@PositiveOrZero Integer tokenIndex) {}
    public record Card(UUID id,UUID itemId,Sense sense,List<Context> contexts,String note,
                       Instant dueAt,int intervalMinutes,int lapses,long version,boolean due) {}
    public record Due(List<Card> items,int total,Integer nextCursor,Instant nextDue) {}
    public record Rate(@NotNull @PositiveOrZero Long version,@NotBlank String rating,
                       @NotBlank @Size(max=100) String clientKey) {}
    public record Receipt(UUID eventId,UUID cardId,String rating,Instant dueAt,int intervalMinutes,
                          int lapses,long version) {}
    public record Deck(String slug,String title,String tag,String level,String visibility,boolean mine,
                       int count,int saved,int due,List<String> sample) {}
    public record Group(UUID id,String title,List<Sense> senses) {}
    public record DeckDetail(Deck deck,List<Group> groups) {}
    public record DeckPage(List<Deck> items,int total,Integer nextCursor) {}
    public record CreateDeck(@NotBlank @Size(max=100) String title,
                             @NotNull @Pattern(regexp="[ABC][12]") String level,
                             @NotNull @Pattern(regexp="PRIVATE|COMMUNITY") String visibility,
                             @NotEmpty @Size(max=100) List<@NotNull UUID> senseIds) {}
}
