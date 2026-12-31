package vn.luma;

import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import vn.luma.services.IdentityService;
import vn.luma.models.dtos.IdentityModels;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class ApiFlowTests {
    @LocalServerPort int port;
    @Autowired IdentityService identities;
    @Autowired JdbcTemplate jdbc;
    final JsonMapper json=JsonMapper.builder().build();
    final String password="TestPassword!2026";
    HttpClient browser() {return HttpClient.newBuilder().cookieHandler(new CookieManager(null,CookiePolicy.ACCEPT_ALL)).build();}
    HttpResponse<String> request(HttpClient c,String method,String path,String body,String token) throws Exception {
        var b=HttpRequest.newBuilder(URI.create("http://localhost:"+port+"/api/v1"+path));
        if(token!=null)b.header("X-CSRF-TOKEN",token);
        if(body!=null)b.header("Content-Type",path.endsWith("/login")?"application/x-www-form-urlencoded":"application/json");
        return c.send(b.method(method,body==null?HttpRequest.BodyPublishers.noBody():HttpRequest.BodyPublishers.ofString(body)).build(),HttpResponse.BodyHandlers.ofString());
    }
    String csrf(HttpClient c) throws Exception {return json.readTree(request(c,"GET","/auth/csrf",null,null).body()).get("token").asText();}
    String email() {return "test-"+UUID.randomUUID()+"@luma.test";}
    String registration(String email) {return "{\"displayName\":\"An Nguyễn\",\"email\":\""+email+"\",\"password\":\""+password+"\",\"role\":\"ADMIN\"}";}
    void register(HttpClient c,String email) throws Exception {
        assertThat(request(c,"POST","/auth/register",registration(email),csrf(c)).statusCode()).isEqualTo(201);
    }
    void login(HttpClient c,String email) throws Exception {
        var r=request(c,"POST","/auth/login","email="+URLEncoder.encode(email,StandardCharsets.UTF_8)+"&password="+password,csrf(c));
        assertThat(r.statusCode()).as(r.body()).isEqualTo(200);
    }
    JsonNode me(HttpClient c) throws Exception {
        var r=request(c,"GET","/me",null,null);assertThat(r.statusCode()).isEqualTo(200);return json.readTree(r.body());
    }
    @Test void guestsCannotReadProfilesAndWritesRequireCsrf() throws Exception {
        var c=browser();assertThat(request(c,"GET","/me",null,null).statusCode()).isEqualTo(401);
        assertThat(request(c,"POST","/auth/register",registration(email()),null).statusCode()).isEqualTo(403);
    }
    @Test void registrationNormalizesEmailAndCannotChooseRole() throws Exception {
        var c=browser();String e=email();register(c,e.toUpperCase(Locale.ROOT));
        var duplicate=request(c,"POST","/auth/register",registration(e),csrf(c));
        assertThat(duplicate.statusCode()).isEqualTo(409);
        login(c,e);var me=me(c);assertThat(me.get("email").asText()).isEqualTo(e);
        assertThat(me.get("roles").get(0).asText()).isEqualTo("LEARNER");
        assertThat(me.toString()).doesNotContain("password", "passwordHash");
        assertThat(request(c,"GET","/admin/status",null,null).statusCode()).isEqualTo(403);
        assertThat(jdbc.queryForObject("select count(*) from spring_session where principal_name=?",Integer.class,e)).isPositive();
    }
    @Test void invalidRegistrationDoesNotCreateAccount() throws Exception {
        var c=browser();var body="{\"displayName\":\" \",\"email\":\"bad\",\"password\":\"123\"}";
        assertThat(request(c,"POST","/auth/register",body,csrf(c)).statusCode()).isEqualTo(400);
    }
    @Test void loginRefreshAndLogoutUsePersistentCookieSessions() throws Exception {
        var c=browser();String e=email();register(c,e);
        assertThat(request(c,"POST","/auth/login","email="+e+"&password=incorrect",csrf(c)).statusCode()).isEqualTo(401);
        login(c,e);assertThat(me(c).get("email").asText()).isEqualTo(e);
        assertThat(me(c).get("email").asText()).isEqualTo(e);
        assertThat(request(c,"POST","/auth/logout",null,null).statusCode()).isEqualTo(403);
        assertThat(request(c,"POST","/auth/logout",null,csrf(c)).statusCode()).isEqualTo(204);
        assertThat(request(c,"GET","/me",null,null).statusCode()).isEqualTo(401);
        assertThat(jdbc.queryForObject("select count(*) from spring_session where principal_name=?",Integer.class,e)).isZero();
    }
    @Test void preferencesValidateAndRejectStaleVersion() throws Exception {
        var c=browser();String e=email();register(c,e);login(c,e);String t=csrf(c);
        assertThat(request(c,"PATCH","/me/preferences","{\"version\":0,\"dailyMinutes\":999}",t).statusCode()).isEqualTo(400);
        assertThat(request(c,"PATCH","/me/preferences","{\"version\":0,\"timezone\":\"Made/Up\"}",t).statusCode()).isEqualTo(400);
        var changed=request(c,"PATCH","/me/preferences","{\"version\":0,\"goal\":\"WORK\",\"cefr\":\"B1\",\"dailyMinutes\":15,\"onboardingCompleted\":true}",t);
        assertThat(changed.statusCode()).as(changed.body()).isEqualTo(200);
        assertThat(json.readTree(changed.body()).get("preferences").get("version").asLong()).isEqualTo(1);
        assertThat(request(c,"PATCH","/me/preferences","{\"version\":0,\"dailyMinutes\":30}",t).statusCode()).isEqualTo(409);
        assertThat(me(c).get("preferences").get("dailyMinutes").asInt()).isEqualTo(15);
    }
    @Test void profileOnlyChangesAlsoAdvanceVersion() throws Exception {
        var c=browser();String e=email();register(c,e);login(c,e);
        var changed=request(c,"PATCH","/me/preferences","{\"version\":0,\"displayName\":\"Tên mới\"}",csrf(c));
        assertThat(changed.statusCode()).isEqualTo(200);
        assertThat(json.readTree(changed.body()).get("preferences").get("version").asLong()).isEqualTo(1);
    }
    @Test void sessionsCannotReadOrOverwriteOtherProfiles() throws Exception {
        var a=browser();var b=browser();String ea=email(),eb=email();register(a,ea);register(b,eb);login(a,ea);login(b,eb);
        request(a,"PATCH","/me/preferences","{\"version\":0,\"displayName\":\"Alice\"}",csrf(a));
        assertThat(me(b).get("displayName").asText()).isEqualTo("An Nguyễn");
        assertThat(me(a).get("id").asText()).isNotEqualTo(me(b).get("id").asText());
    }
    @Test void editorAndAdminHaveDifferentPrivileges() throws Exception {
        for(String role:List.of("EDITOR","ADMIN")) {
            String e=email();identities.create(new IdentityModels.Registration("Staff",e,password),role,true);
            var c=browser();login(c,e);
            assertThat(request(c,"GET","/editor/status",null,null).statusCode()).isEqualTo(200);
            assertThat(request(c,"GET","/admin/status",null,null).statusCode()).isEqualTo(role.equals("ADMIN")?200:403);
        }
    }

    private String localMail(String recipient,String subject) throws Exception {
        var directory=java.nio.file.Path.of("target","test-outbox");
        for(int attempt=0;attempt<80;attempt++) {
            try(var files=java.nio.file.Files.list(directory)) {
                for(var file:files.toList()) {
                    String text=java.nio.file.Files.readString(file);
                    if(text.startsWith("To: "+recipient+"\n") && text.contains(subject)) return text;
                }
            }
            Thread.sleep(50);
        }
        throw new AssertionError("Missing test mail");
    }

    @Test void confirmEmailThenRecoverAccountOnceAndRevokeSessions() throws Exception {
        String email=email(); var client=browser(); var alt=browser();
        register(client,email);login(client,email);login(alt,email);
        assertThat(me(client).get("emailVerified").asBoolean()).isFalse();
        var matcher=java.util.regex.Pattern.compile("là ([0-9]{6})").matcher(localMail(email,"Xác minh"));
        assertThat(matcher.find()).isTrue();
        var code=json.writeValueAsString(Map.of("code",matcher.group(1)));
        assertThat(request(client,"POST","/auth/resend",null,csrf(client)).statusCode()).isEqualTo(429);
        assertThat(request(client,"POST","/auth/verify",code,csrf(client)).statusCode()).isEqualTo(204);
        assertThat(me(alt).get("emailVerified").asBoolean()).isTrue();
        assertThat(request(client,"POST","/auth/verify",code,csrf(client)).statusCode()).isEqualTo(400);

        var guest=browser();
        for(String address:List.of(email,email())) {
            var res=request(guest,"POST","/auth/forgot-password",json.writeValueAsString(Map.of("email",address)),csrf(guest));
            assertThat(res.statusCode()).isEqualTo(202);
            assertThat(res.body()).isEmpty();
        }
        var token=localMail(email,"Đặt lại").split("#")[1].strip();
        var body=json.writeValueAsString(Map.of("token",token,"password","NewPassword!0123"));
        assertThat(request(guest,"POST","/auth/reset-password",body,csrf(guest)).statusCode()).isEqualTo(204);
        assertThat(request(guest,"POST","/auth/reset-password",body,csrf(guest)).statusCode()).isEqualTo(400);
        for(var old:List.of(client,alt)) assertThat(request(old,"GET","/me",null,null).statusCode()).isEqualTo(401);
        assertThat(request(guest,"POST","/auth/login","email="+email+"&password="+password,csrf(guest)).statusCode()).isEqualTo(401);
        assertThat(request(guest,"POST","/auth/login","email="+email+"&password=NewPassword!0123",csrf(guest)).statusCode()).isEqualTo(200);
    }

    @Test void lockExpiredCodesAndLimitRepeatedLogin() throws Exception {
        String email=email();var c=browser();register(c,email);login(c,email);
        var proof=java.util.regex.Pattern.compile("là ([0-9]{6})").matcher(localMail(email,"Xác minh"));
        assertThat(proof.find()).isTrue();
        String wrong=proof.group(1).equals("000000")?"000001":"000000";
        for(int i=0;i<6;i++)
            assertThat(request(c,"POST","/auth/verify",json.writeValueAsString(Map.of("code",i<5?wrong:proof.group(1))),csrf(c)).statusCode()).isEqualTo(400);
        assertThat(me(c).get("emailVerified").asBoolean()).isFalse();
        var guest=browser();String t=csrf(guest);
        for(int i=0;i<9;i++)
            assertThat(request(guest,"POST","/auth/login","email="+email+"&password=incorrect",t).statusCode()).isEqualTo(i<8?401:429);
    }

    @Test void pilotReportsAndReviewsRespectAccountBoundaries() throws Exception {
        var a=browser(); var b=browser();String first=email(),other=email();
        register(a,first);login(a,first);register(b,other);login(b,other);
        assertThat(request(a,"POST","/me/guide-completed",null,csrf(a)).statusCode()).isEqualTo(204);
        assertThat(request(a,"POST","/me/recorded",null,csrf(a)).statusCode()).isEqualTo(204);
        var path=request(a,"GET","/learning-path",null,null);
        assertThat(path.statusCode()).as(path.body()).isEqualTo(200);
        assertThat(json.readTree(path.body()).get("recorded").asBoolean()).isTrue();
        assertThat(json.readTree(request(b,"GET","/learning-path",null,null).body()).get("guideClosed").asBoolean()).isFalse();
        String secret=UUID.randomUUID().toString();
        var review=json.writeValueAsString(Map.of("body",secret,"stars",4));
        var sent=request(a,"POST","/feedback",review,csrf(a));
        assertThat(sent.statusCode()).as(sent.body()).isEqualTo(201);
        assertThat(request(a,"GET","/feedback",null,null).body()).contains(secret);
        assertThat(request(b,"GET","/feedback",null,null).body()).doesNotContain(secret);
        var publicReview=json.writeValueAsString(Map.of("body","nice pilot","stars",5,"shared",true));
        assertThat(request(a,"POST","/feedback",publicReview,csrf(a)).statusCode()).isEqualTo(201);
        assertThat(request(b,"GET","/feedback",null,null).body()).contains("nice pilot").doesNotContain(first);
        assertThat(request(a,"GET","/admin/pilot",null,null).statusCode()).isEqualTo(403);
        var guest=browser();
        var contact=json.writeValueAsString(Map.of("email",first,"category","BUG","body","Need help"));
        assertThat(request(guest,"POST","/contact",contact,csrf(guest)).statusCode()).isEqualTo(201);
        String staff=email();identities.create(new IdentityModels.Registration("Admin",staff,password),"ADMIN",true);
        login(guest,staff);
        var data=request(guest,"GET","/admin/pilot",null,null);
        assertThat(data.statusCode()).as(data.body()).isEqualTo(200);
        assertThat(data.body()).contains(secret,"Need help");
        assertThat(json.readTree(data.body()).get("funnel").toString()).contains("COMPLETED").doesNotContain(first,secret,"Need help");
        assertThat(request(a,"POST","/me/revoke-sessions",null,csrf(a)).statusCode()).isEqualTo(204);
        assertThat(request(a,"GET","/me",null,null).statusCode()).isEqualTo(401);
        assertThat(me(b).get("email").asText()).isEqualTo(other);
    }

    @Test void proofIsBoundToOneAccountAndExpires() throws Exception {
        var owner=browser();var other=browser();String email=email(),second=email();
        register(owner,email);register(other,second);login(owner,email);login(other,second);
        var code=java.util.regex.Pattern.compile("là ([0-9]{6})").matcher(localMail(email,"Xác minh"));
        assertThat(code.find()).isTrue();
        String body=json.writeValueAsString(Map.of("code",code.group(1)));
        // Remove the second challenge to test binding independently of a possible random code collision.
        jdbc.update("DELETE FROM account_challenge WHERE learner_id IN (SELECT learner_id FROM identity WHERE subject=?)",second);
        assertThat(request(other,"POST","/auth/verify",body,csrf(other)).statusCode()).isEqualTo(400);
        jdbc.update("UPDATE account_challenge SET expires_at=? WHERE learner_id IN (SELECT learner_id FROM identity WHERE subject=?)",
                java.sql.Timestamp.from(java.time.Instant.now().minusSeconds(60)),email);
        assertThat(request(owner,"POST","/auth/verify",body,csrf(owner)).statusCode()).isEqualTo(400);
        for(var c:List.of(owner,other)) assertThat(me(c).get("emailVerified").asBoolean()).isFalse();
    }
}
