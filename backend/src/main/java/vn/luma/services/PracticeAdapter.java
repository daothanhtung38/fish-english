package vn.luma.services;

import java.util.*;
import org.springframework.stereotype.Component;
import vn.luma.models.dtos.AssessmentModels.*;
import vn.luma.services.SpeechFiles.Signal;

interface AssessmentAdapter {
    String version();
    Feedback writing(String mode,String body,int targetWords);
    Feedback speech(Signal signal);
}

/** Local checks only. No claim about meaning, pronunciation, CEFR or exam bands. */
@Component
class PracticeAdapter implements AssessmentAdapter {
    public String version() { return "practice-v1"; }

    public Feedback writing(String mode,String body,int targetWords) {
        String text=body.strip();
        int words=(int)Arrays.stream(text.split("\\s+")).filter(w->w.matches(".*[a-zA-Z].*")).count();
        boolean upper=Character.isUpperCase(text.charAt(0));
        boolean punctuation=".!?".indexOf(text.charAt(text.length()-1))>=0;
        boolean email=mode.equals("EMAIL");
        boolean structure=switch(mode) {
            case "SENTENCE" -> words>1;
            case "EMAIL" -> text.matches("(?is)^(hello|hi|dear)\\b.*\\b(regards|thanks|sincerely|best)\\b.*");
            case "IELTS" -> text.contains("\n") && text.matches("(?is).*\\b(example|instance|because|however)\\b.*");
            default -> text.matches("(?s).*[.!?]\\s+\\w.*");
        };
        var issues=new ArrayList<Finding>();
        if(words<targetWords)issues.add(new Finding("Nội dung",words+" từ có chữ cái tiếng Anh, mục tiêu "+targetWords+".",
            "Kiểm tra lại các ý trong đề và bổ sung chi tiết còn thiếu."));
        if(!structure)issues.add(new Finding("Diễn đạt","Chưa nhận diện được cấu trúc thường gặp.",switch(mode){
            case "EMAIL" -> "Bắt đầu bằng Dear hoặc Hello và kết thư bằng Best regards.";
            case "IELTS" -> "Chia đoạn và thêm ví dụ với For example.";
            case "PARAGRAPH" -> "Tách các ý thành câu, thêm dấu chấm và khoảng trắng.";
            default -> "Viết thành câu đầy đủ, kiểm tra chủ ngữ và động từ.";
        }));
        if(!upper)issues.add(new Finding("Hình thức","Chữ đầu chưa viết hoa.","Viết hoa chữ cái đầu tiên."));
        if(!punctuation && !email)issues.add(new Finding("Hình thức","Thiếu dấu câu ở cuối.","Thêm dấu chấm, chấm hỏi hoặc chấm than."));
        return feedback(Map.of("Nội dung",Math.min(100,words*100/targetWords),
            "Diễn đạt",structure?100:0,"Hình thức",words==0?0:(upper?50:0)+(punctuation||email?50:0)),issues);
    }

    public Feedback speech(Signal s){
        int pace=Math.max(0,100-Math.abs(s.milliseconds()-s.targetMs())*100/Math.max(1,s.targetMs()));
        var issues=new ArrayList<Finding>();
        if(pace<75)issues.add(new Finding("Thời lượng","Bản ghi "+s.milliseconds()+" ms, câu mẫu "+s.targetMs()+" ms.",
            "Nghe lại và thử nói theo từng cụm từ."));
        if(s.volume()<3)issues.add(new Finding("Âm lượng","Âm thanh rất nhỏ hoặc im lặng.","Đưa mic lại gần và thu ở nơi yên tĩnh."));
        if(s.volume()>65)issues.add(new Finding("Âm lượng","Âm thanh lớn.","Để mic xa hơn một chút."));
        return feedback(Map.of("Thời lượng",s.volume()==0?0:pace,
            "Âm lượng",s.volume()>65?50:Math.min(100,s.volume()*25)),issues);
    }

    private Feedback feedback(Map<String,Integer> metrics,List<Finding> issues){
        return new Feedback((int)Math.round(metrics.values().stream().mapToInt(i->i).average().orElseThrow()),100,metrics,issues,false);
    }
}
