package vn.luma.controllers;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import vn.luma.exceptions.ApiException;
import vn.luma.models.dtos.PilotModels.*;
import vn.luma.services.AccountRecovery;

@RestController
@RequestMapping("/api/v1")
public class AccountController {
    private final AccountRecovery recovery;
    public AccountController(AccountRecovery recovery) {this.recovery=recovery;}

    @PostMapping("/auth/verify") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void verify(Authentication user,@RequestBody @Valid Code request) {
        if(!recovery.verify(user.getName(),request.code()))
            throw new ApiException(HttpStatus.BAD_REQUEST,"CODE_INVALID","Mã sai, đã hết hạn hoặc đã dùng. Hãy kiểm tra lại hoặc yêu cầu mã mới.");
    }
    @PostMapping("/auth/resend") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resend(Authentication user) { recovery.issue(user.getName(),false); }

    @PostMapping("/auth/forgot-password") @ResponseStatus(HttpStatus.ACCEPTED)
    public void forgot(@RequestBody @Valid Forgot request) {
        // Do not expose whether the address exists via response status or SMTP latency.
        Thread.startVirtualThread(()->{
            try {recovery.issue(request.email(),true);}
            catch(RuntimeException e) {org.slf4j.LoggerFactory.getLogger(AccountController.class).error("PILOT_ALERT recovery_delivery_failed");}
        });
    }
    @PostMapping("/auth/reset-password") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset(@RequestBody @Valid Reset input) {recovery.reset(input);}

    @PostMapping("/me/revoke-sessions") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(Authentication user,HttpServletRequest req) {
        recovery.revoke(user.getName());
        var session=req.getSession(false);
        if(session!=null) session.invalidate();
    }
}
