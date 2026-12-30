package vn.luma.exceptions;

import vn.luma.models.global.ApiErrorResponse;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.http.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import java.util.*;

@RestControllerAdvice
public class ApiErrors {
    @ExceptionHandler(ApiException.class)
    ResponseEntity<ApiErrorResponse> known(ApiException e) {
        return ResponseEntity.status(e.status).body(new ApiErrorResponse(e.code, e.getMessage(), Map.of()));
    }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiErrorResponse> validation(MethodArgumentNotValidException e) {
        Map<String, String> fields = new LinkedHashMap<>();
        e.getBindingResult().getFieldErrors().forEach(f -> fields.putIfAbsent(f.getField(), f.getDefaultMessage()));
        return ResponseEntity.badRequest().body(new ApiErrorResponse("VALIDATION", "Vui lòng kiểm tra thông tin đã nhập.", fields));
    }
    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    ResponseEntity<ApiErrorResponse> stale() {
        return ResponseEntity.status(409).body(new ApiErrorResponse("VERSION_CONFLICT", "Cài đặt đã thay đổi. Vui lòng tải lại.", Map.of()));
    }
    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ApiErrorResponse> duplicate() {
        return ResponseEntity.status(409).body(new ApiErrorResponse("CONFLICT", "Thông tin đã tồn tại. Vui lòng kiểm tra lại.", Map.of()));
    }
    @ExceptionHandler(org.springframework.http.converter.HttpMessageNotReadableException.class)
    ResponseEntity<ApiErrorResponse> unreadable() {
        return ResponseEntity.badRequest().body(new ApiErrorResponse("INVALID_BODY", "Dữ liệu gửi lên chưa hợp lệ.", Map.of()));
    }
}
