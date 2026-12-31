package vn.luma.configs;

import java.util.*;
import java.time.Instant;
import org.springframework.web.filter.OncePerRequestFilter;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import vn.luma.services.IdentityService;

/** Single-instance guard for the pilot. Run after CSRF validation and before form login. */
final class PilotLimits extends OncePerRequestFilter {
    private final Map<String,ArrayDeque<Long>> windows=new HashMap<>();
    private static final Map<String,Integer> IP=Map.of(
        "/auth/login",180, "/auth/register",80, "/auth/forgot-password",20,
        "/auth/reset-password",25, "/auth/verify",80, "/auth/resend",40,
        "/contact",10, "/feedback",20);
    private synchronized boolean allow(String key,int max) {
        long now=Instant.now().getEpochSecond();
        if(windows.size()>=8192) {
            windows.values().removeIf(q->q.isEmpty() || q.getLast()<=now-600);
            if(windows.size()>=8192 && !windows.containsKey(key)) return false;
        }
        var q=windows.computeIfAbsent(key,k->new ArrayDeque<>());
        while(!q.isEmpty() && q.getFirst()<=now-600) q.removeFirst();
        if(q.size()>=max) return false;
        q.addLast(now);
        return true;
    }
    private synchronized void clear(String key) { windows.remove(key); }

    @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
            throws ServletException,IOException {
        String path=req.getRequestURI();
        if(!"POST".equals(req.getMethod()) || !path.startsWith("/api/v1/") || !IP.containsKey(path.substring(7))) {
            chain.doFilter(req,res);
            return;
        }
        String slot=path.substring(7);
        String login=slot.equals("/auth/login")?IdentityService.normalize(Objects.toString(req.getParameter("email"),"")):null;
        if(!allow(slot+"@"+req.getRemoteAddr(),IP.get(slot)) || (login!=null &&
                (login.length()>254 || !allow("user:"+login,8)))) {
            res.setHeader("Retry-After","600");
            SecurityConfig.error(res,429,"SLOW_DOWN","Quá nhiều yêu cầu. Hãy thử lại sau 10 phút.");
            return;
        }
        chain.doFilter(req,res);
        if(login!=null && res.getStatus()==200) clear("user:"+login);
    }
}
