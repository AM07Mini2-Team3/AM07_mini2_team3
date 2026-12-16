package com.workhelper.dto.response;

public record VerificationCodeResponse(

        long expiresIn,
        long resendAfter

) {
}