package vn.luma.models.global;

import java.util.Map;

/** Common error response, independent from the exception handler implementation. */
public record ApiErrorResponse(String code, String message, Map<String, String> fields) {}
