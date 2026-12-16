package com.workhelper.service;

import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Service
public class LoginAttemptService {

    private static final int MAX_ENTRIES = 10_000;

    private final Map<String, AttemptState> emailAttempts =
            new HashMap<>();

    private final Map<String, AttemptState> ipAttempts =
            new HashMap<>();

    @Value("${app.login.max-email-attempts}")
    private int maxEmailAttempts;

    @Value("${app.login.max-ip-attempts}")
    private int maxIpAttempts;

    @Value("${app.login.window-seconds}")
    private long windowSeconds;

    @Value("${app.login.block-seconds}")
    private long blockSeconds;

    // 로그인 시도 정보
    public record LoginAttempt(String email, String ip) {
    }

    // 로그인 실패 및 차단 상태
    private static class AttemptState {

        private int failures;
        private int inProgress;
        private Instant windowEnd;
        private Instant blockedUntil = Instant.EPOCH;

        private AttemptState(Instant windowEnd) {
            this.windowEnd = windowEnd;
        }
    }

    // 로그인 시도 가능 여부 확인
    public synchronized LoginAttempt begin(
            String email,
            String ip
    ) {

        Instant now = Instant.now();

        removeExpired(emailAttempts, now);
        removeExpired(ipAttempts, now);

        AttemptState ipState = getState(ipAttempts, ip, now);
        checkAllowed(ipState, maxIpAttempts, now);

        AttemptState emailState =
                getState(emailAttempts, email, now);

        checkAllowed(emailState, maxEmailAttempts, now);

        // 동시에 들어오는 로그인 요청도 제한에 포함
        ipState.inProgress++;
        emailState.inProgress++;

        return new LoginAttempt(email, ip);
    }

    // 로그인 시도 완료 처리
    public synchronized void finish(
            LoginAttempt attempt,
            boolean failed
    ) {

        Instant now = Instant.now();

        completeAttempt(
                emailAttempts.get(attempt.email()),
                maxEmailAttempts,
                failed,
                now
        );

        completeAttempt(
                ipAttempts.get(attempt.ip()),
                maxIpAttempts,
                failed,
                now
        );
    }

    // 로그인 상태 조회 또는 생성
    private AttemptState getState(
            Map<String, AttemptState> attempts,
            String key,
            Instant now
    ) {

        AttemptState state = attempts.get(key);

        if (state == null) {

            // 메모리에 저장되는 기록 수 제한
            if (attempts.size() >= MAX_ENTRIES) {
                throw new BusinessException(ErrorCode.LOGIN_BLOCKED);
            }

            state = new AttemptState(
                    now.plusSeconds(windowSeconds)
            );

            attempts.put(key, state);
        }

        resetExpiredWindow(state, now);

        return state;
    }

    // 로그인 제한 확인
    private void checkAllowed(
            AttemptState state,
            int maxAttempts,
            Instant now
    ) {

        if (now.isBefore(state.blockedUntil)
                || state.failures + state.inProgress >= maxAttempts) {

            throw new BusinessException(ErrorCode.LOGIN_BLOCKED);
        }
    }

    // 로그인 성공 또는 실패 처리
    private void completeAttempt(
            AttemptState state,
            int maxAttempts,
            boolean failed,
            Instant now
    ) {

        state.inProgress--;

        resetExpiredWindow(state, now);

        if (failed) {

            state.failures++;

            if (state.failures >= maxAttempts
                    && !now.isBefore(state.blockedUntil)) {

                state.blockedUntil =
                        now.plusSeconds(blockSeconds);
            }
        }
    }

    // 집계 시간 또는 차단 시간이 지나면 초기화
    private void resetExpiredWindow(
            AttemptState state,
            Instant now
    ) {

        if (!now.isBefore(state.windowEnd)
                && !now.isBefore(state.blockedUntil)) {

            state.failures = 0;
            state.windowEnd =
                    now.plusSeconds(windowSeconds);

            state.blockedUntil = Instant.EPOCH;
        }
    }

    // 만료된 로그인 기록 제거
    private void removeExpired(
            Map<String, AttemptState> attempts,
            Instant now
    ) {

        attempts.entrySet().removeIf(entry -> {

            AttemptState state = entry.getValue();

            return state.inProgress == 0
                    && !now.isBefore(state.windowEnd)
                    && !now.isBefore(state.blockedUntil);
        });
    }
}