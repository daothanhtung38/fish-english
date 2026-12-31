package vn.luma.operations;

import java.io.IOException;
import java.util.concurrent.atomic.LongAdder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import jakarta.servlet.*;
import jakarta.servlet.http.*;

@Component
public class ApiAlerts extends OncePerRequestFilter {
    private final LongAdder failures=new LongAdder();
    public long failures() { return failures.sum(); }
    @Override protected boolean shouldNotFilter(HttpServletRequest req) {
        return !req.getRequestURI().startsWith("/api/");
    }
    @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
            throws ServletException,IOException {
        boolean finished=false;
        try {
            chain.doFilter(req,res);
            finished=true;
        } finally {
            if(!finished || res.getStatus()>=500) {
                failures.increment();
                // No paths, answers, user names or query parameters in alerts.
                org.slf4j.LoggerFactory.getLogger(ApiAlerts.class).error("PILOT_ALERT api_failure status={} total={}",
                        finished?res.getStatus():500,failures());
            }
        }
    }
}
