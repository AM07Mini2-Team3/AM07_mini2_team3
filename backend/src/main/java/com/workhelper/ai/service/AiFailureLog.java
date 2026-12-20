package com.workhelper.ai.service;

import java.util.StringJoiner;

public final class AiFailureLog {
    private AiFailureLog() {}

    private static final java.util.regex.Pattern STATUS = java.util.regex.Pattern.compile(
            "(?i)(?:^|HTTP(?:/\\d\\.\\d)?\\s+|status(?: code)?[ :=]+|error[ :=]+)([45]\\d{2})\\b");
    private static final java.util.regex.Pattern CODE = java.util.regex.Pattern.compile(
            "\\b(invalid_api_key|insufficient_quota|rate_limit_exceeded|model_not_found|unsupported_parameter|invalid_request_error|permission_denied|billing_hard_limit_reached|invalid_model|context_length_exceeded|server_error|account_deactivated)\\b");

    // Only log exception types, HTTP status hints and known codes. Never print raw messages.
    public static String describe(Throwable error) {
        String status = "unknown", code = "unknown";
        StringJoiner types = new StringJoiner(">");
        for (int i = 0; error != null && i < 12; i++, error = error.getCause()) {
            types.add(error.getClass().getSimpleName());
            String message = String.valueOf(error.getMessage());
            var http = STATUS.matcher(message);
            if (http.find()) status = http.group(1);
            var known = CODE.matcher(message);
            while (known.find()) {
                if (code.equals("unknown") || !known.group().equals("invalid_request_error")) {
                    code = known.group();
                }
            }
        }
        return "types=" + types + " statusHint=" + status + " codeHint=" + code;
    }
}
