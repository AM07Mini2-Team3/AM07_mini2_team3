package com.workhelper.service;

import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;

import java.util.ArrayDeque;
import java.util.concurrent.TimeUnit;

// 서버 인스턴스 기준 최근 1분간 IP별 10회, 전체 100회. 성공 요청도 포함한다.
@org.springframework.stereotype.Component
final class DemoLoginLimiter {
    private record Attempt(String ip, long time) {}
    private final ArrayDeque<Attempt> attempts = new ArrayDeque<>();

    void check(String ip) {
        check(ip, System.nanoTime());
    }

    synchronized void check(String ip, long now) {
        while (!attempts.isEmpty() && now - attempts.peekFirst().time() >= TimeUnit.MINUTES.toNanos(1)) {
            attempts.removeFirst();
        }
        if (ip == null || ip.isBlank() || attempts.size() >= 100
                || attempts.stream().filter(a -> ip.equals(a.ip())).count() >= 10) {
            throw new BusinessException(ErrorCode.LOGIN_BLOCKED);
        }
        attempts.addLast(new Attempt(ip, now));
    }
}
