package com.workhelper.dto.common;

import java.util.Map;

public record ApiError(String code, String message, Map<String, String> fields) {
}
