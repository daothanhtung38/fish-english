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
}
