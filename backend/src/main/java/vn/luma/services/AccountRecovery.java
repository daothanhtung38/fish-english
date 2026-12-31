package vn.luma.services;

import java.nio.charset.StandardCharsets;
import java.security.*;
import java.sql.Timestamp;
import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.luma.exceptions.ApiException;
import vn.luma.models.dtos.PilotModels.Reset;

@Service
public class AccountRecovery {
    private final JdbcTemplate db;
    private final PasswordEncoder encoder;
    private final PilotMail mail;
    private final SecureRandom random=new SecureRandom();

    public AccountRecovery(JdbcTemplate db,PasswordEncoder encoder,PilotMail mail) {
        this.db=db;
        this.encoder=encoder;
        this.mail=mail;
    }
    private static String digest(String token) {
        try {return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(token.getBytes(StandardCharsets.UTF_8)));}
        catch(NoSuchAlgorithmException e) {throw new IllegalStateException(e);}
    }

    @Transactional
    public void issue(String address,boolean reset) {
        String email=IdentityService.normalize(address);
        String purpose=reset?"RESET":"VERIFY";
        var ids=db.queryForList("SELECT learner_id FROM identity WHERE provider='email' AND subject=? AND (? OR NOT email_verified) FOR UPDATE",
                UUID.class,email,reset);
        if(ids.isEmpty()) return;
        var id=ids.getFirst();
        Instant now=Instant.now();
        var recent=db.queryForList("SELECT issued_at FROM account_challenge WHERE learner_id=? AND purpose=?",
                Timestamp.class,id,purpose);
        if(!recent.isEmpty() && recent.getFirst().toInstant().plusSeconds(45).isAfter(now)) {
            if(reset) return;
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,"WAIT","Vui lòng chờ 45 giây giữa hai lần gửi.");
        }
        db.update("DELETE FROM account_challenge WHERE learner_id=? AND purpose=?",id,purpose);
        byte[] bytes=new byte[32];
        random.nextBytes(bytes);
        String token=reset?Base64.getUrlEncoder().withoutPadding().encodeToString(bytes):
                String.format(Locale.ROOT,"%06d",random.nextInt(1000000));
        db.update("INSERT INTO account_challenge(learner_id,purpose,proof,issued_at,expires_at) VALUES(?,?,?,?,?)",
                id,purpose,reset?digest(token):encoder.encode(token),Timestamp.from(now),Timestamp.from(now.plusSeconds(reset?1200:600)));
        try {
            if(reset) mail.deliver(email,"Fish English · Đặt lại mật khẩu",
                    "Mở liên kết sau trong 20 phút để chọn mật khẩu mới. Nếu bạn không yêu cầu, hãy bỏ qua thư này.\n"
                    +mail.baseUrl()+"/reset-password#"+token);
            else mail.deliver(email,"Fish English · Xác minh email",
                    "Mã xác minh của bạn là "+token+". Mã có hiệu lực trong 10 phút. Không chia sẻ mã này.\n"
                    +mail.baseUrl()+"/auth/otp");
        } catch(IllegalStateException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,"MAIL","Chưa gửi được thư. Hãy thử lại sau.");
        }
    }

    // Return instead of throwing on a mismatch so the attempt counter commits.
    @Transactional
    public boolean verify(String email,String code) {
        UUID id=db.queryForObject("SELECT learner_id FROM identity WHERE subject=? AND provider='email' FOR UPDATE",UUID.class,email);
        var proofs=db.queryForList("""
            SELECT proof FROM account_challenge WHERE learner_id=? AND purpose='VERIFY'
            AND failures<5 AND expires_at>CURRENT_TIMESTAMP
            """,String.class,id);
        if(proofs.isEmpty()) return false;
        if(!encoder.matches(code,proofs.getFirst())) {
            db.update("UPDATE account_challenge SET failures=failures+1 WHERE learner_id=? AND purpose='VERIFY'",id);
            return false;
        }
        db.update("UPDATE identity SET email_verified=TRUE WHERE learner_id=?",id);
        db.update("DELETE FROM account_challenge WHERE learner_id=? AND purpose='VERIFY'",id);
        return true;
    }

    @Transactional
    public void reset(Reset input) {
        if(input.password().getBytes(StandardCharsets.UTF_8).length>72)
            throw new ApiException(HttpStatus.BAD_REQUEST,"PASSWORD_LENGTH","Mật khẩu vượt quá 72 byte UTF-8.");
        var hash=digest(input.token());
        var emails=db.queryForList("""
            SELECT subject FROM identity WHERE learner_id IN
            (SELECT learner_id FROM account_challenge WHERE purpose='RESET' AND proof=?) FOR UPDATE
            """,String.class,hash);
        if(emails.isEmpty() || db.update("DELETE FROM account_challenge WHERE purpose='RESET' AND proof=? AND expires_at>CURRENT_TIMESTAMP",hash)!=1)
            throw new ApiException(HttpStatus.BAD_REQUEST,"RESET_INVALID","Liên kết không hợp lệ hoặc đã hết hạn. Hãy yêu cầu liên kết mới.");
        String email=emails.getFirst();
        db.update("UPDATE identity SET password_hash=?,email_verified=TRUE WHERE subject=? AND provider='email'",
                encoder.encode(input.password()),email);
        db.update("DELETE FROM account_challenge WHERE learner_id IN (SELECT learner_id FROM identity WHERE subject=? AND provider='email')",email);
        revoke(email);
    }

    @Transactional
    public void revoke(String email) {
        db.update("DELETE FROM spring_session WHERE principal_name=?",email);
    }
}
