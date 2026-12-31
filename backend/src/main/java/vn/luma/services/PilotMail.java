package vn.luma.services;

import java.nio.file.*;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import java.time.Instant;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.slf4j.*;
import tools.jackson.databind.json.JsonMapper;

/** Explicit local test mailboxes stay outside the web root. Never log recipients or proofs. */
@Component
public class PilotMail {
    private static final Logger log=LoggerFactory.getLogger(PilotMail.class);
    private final Environment env;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
    public PilotMail(Environment env) {this.env=env;}

    public String baseUrl() {
        return env.getProperty("LUMA_WEB_ORIGIN","8081".equals(env.getProperty("server.port"))
                ?"http://127.0.0.1:5174":"http://127.0.0.1:5173");
    }
    public void deliver(String email,String subject,String text) {
        try {
            String relay=env.getProperty("LUMA_MAIL_URL","");
            if(!relay.isBlank()) {
                URI uri=URI.create(relay);
                if(!"https".equals(uri.getScheme())) throw new IllegalStateException();
                String body=JsonMapper.builder().build().writeValueAsString(Map.of("from",env.getRequiredProperty("LUMA_MAIL_FROM"),
                    "to",List.of(email),"subject",subject,"text",text));
                var request=HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(8))
                    .header("Authorization","Bearer "+env.getRequiredProperty("LUMA_MAIL_KEY"))
                    .header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(body)).build();
                var response=http.send(request,HttpResponse.BodyHandlers.discarding());
                if(response.statusCode()/100!=2) throw new IllegalStateException();
                return;
            }
            if(!env.matchesProfiles("local","staging","test","test-postgres") || env.matchesProfiles("production"))
                throw new IllegalStateException();
            var folder=Path.of(env.getProperty("LUMA_TEST_OUTBOX",env.matchesProfiles("test","test-postgres")
                    ?"target/test-outbox":".data/mail"));
            Files.createDirectories(folder);
            // Local-only mailbox. A random name prevents path injection via the address.
            Files.writeString(folder.resolve(Instant.now().toEpochMilli()+"-"+UUID.randomUUID()+".txt"),
                    "To: "+email+"\nSubject: "+subject+"\n\n"+text+"\n", StandardOpenOption.CREATE_NEW);
        } catch(Exception ex) {
            if(ex instanceof InterruptedException) Thread.currentThread().interrupt();
            log.error("PILOT_ALERT mail_delivery_failed");
            throw new IllegalStateException("Không thể chuyển thư.");
        }
    }
}
