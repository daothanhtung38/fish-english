package vn.luma.configs;

import vn.luma.models.security.AccountRole;

import vn.luma.models.entities.Identity;
import vn.luma.repositories.IdentityRepository;
import vn.luma.services.IdentityService;

import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

@Configuration
public class SecurityConfig {
    @Bean PasswordEncoder encoder() {return PasswordEncoderFactories.createDelegatingPasswordEncoder();}
    @Bean UserDetailsService users(IdentityRepository identities) {
        return email -> {
            Identity identity=identities.findByProviderAndSubject("email",IdentityService.normalize(email))
                .orElseThrow(()->new UsernameNotFoundException("Invalid credentials"));
            return User.withUsername(identity.getSubject()).password(identity.getPasswordHash())
                .roles(identity.getLearner().getRole()).build();
        };
    }
    static void error(HttpServletResponse r,int status,String code,String message) throws IOException {
        r.setStatus(status);r.setContentType("application/json;charset=UTF-8");
        r.getWriter().write("{\"code\":\""+code+"\",\"message\":\""+message+"\",\"fields\":{}}");
    }
    @Bean SecurityFilterChain chain(HttpSecurity http) throws Exception {
        return http.addFilterAfter(new PilotLimits(), org.springframework.security.web.csrf.CsrfFilter.class)
            .authorizeHttpRequests(a->a
            .requestMatchers(org.springframework.http.HttpMethod.GET,"/api/v1/journal","/api/v1/journal/html/*","/api/v1/topics","/api/v1/tags","/api/v1/lessons","/api/v1/lessons/*","/media/**").permitAll()
            .requestMatchers("/api/v1/auth/forgot-password","/api/v1/auth/reset-password","/api/v1/contact",
                    "/api/v1/auth/csrf","/api/v1/auth/register","/api/v1/auth/login","/actuator/health","/error").permitAll()
            .requestMatchers("/api/v1/admin/**").hasRole(AccountRole.ADMIN.name())
            .requestMatchers("/api/v1/editor/**").hasAnyRole(AccountRole.EDITOR.name(), AccountRole.ADMIN.name())
            .anyRequest().authenticated())
            .formLogin(f->f.loginProcessingUrl("/api/v1/auth/login").usernameParameter("email")
                .successHandler((req,res,a)->{res.setContentType("application/json");res.getWriter().write("{\"authenticated\":true}");})
                .failureHandler((req,res,e)->error(res,401,"INVALID_CREDENTIALS","Email hoặc mật khẩu chưa đúng.")))
            .logout(l->l.logoutUrl("/api/v1/auth/logout").deleteCookies("LUMA_SESSION")
                .logoutSuccessHandler((req,res,a)->res.setStatus(204)))
            .exceptionHandling(e->e.authenticationEntryPoint((req,res,x)->error(res,401,"UNAUTHENTICATED","Vui lòng đăng nhập để tiếp tục."))
                .accessDeniedHandler((req,res,x)->error(res,403,"FORBIDDEN","Bạn không có quyền hoặc phiên xác thực đã thay đổi.")))
            .requestCache(c->c.disable())
            .build();
    }
}
