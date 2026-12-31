package vn.luma.operations;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import static org.assertj.core.api.Assertions.*;

class ApiAlertsTests {
    @Test void onlyServerErrorsAndUnhandledExceptionsRaiseAnAlert() throws Exception {
        var alerts=new ApiAlerts();
        for (int status:new int[]{200,400,401,429,503}) {
            var response=new MockHttpServletResponse();
            alerts.doFilter(new MockHttpServletRequest("GET","/api/v1/lessons"),response,
                    (req,res)->response.setStatus(status));
        }
        assertThat(alerts.failures()).isEqualTo(1);
        assertThatThrownBy(()->alerts.doFilter(new MockHttpServletRequest("GET","/api/v1/lessons"),
                new MockHttpServletResponse(),(req,res)->{throw new IllegalStateException();}))
                .isInstanceOf(IllegalStateException.class);
        assertThat(alerts.failures()).isEqualTo(2);
    }
}
