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
    private static final long CLEANUP_INTERVAL_SECONDS = 60;

    private final Map<String, AttemptState> emailAttempts =
            new HashMap<>();

    private final Map<String, AttemptState> ipAttempts =
            new HashMap<>();

    private final int maxEmailAttempts;
    private final int maxIpAttempts;
    private final long windowSeconds;
    private final long blockSeconds;

    private Instant nextCleanup = Instant.EPOCH;

    public LoginAttemptService(
            @Value("${app.login.max-email-attempts}")
            int maxEmailAttempts,

            @Value("${app.login.max-ip-attempts}")
            int maxIpAttempts,

            @Value("${app.login.window-seconds}")
            long windowSeconds,

            @Value("${app.login.block-seconds}")
            long blockSeconds
    ) {

        if (maxEmailAttempts <= 0
                || maxIpAttempts <= 0
                || windowSeconds <= 0
                || blockSeconds <= 0) {

            throw new IllegalArgumentException(
                    "로그인 제한 설정은 0보다 커야 합니다."
            );
        }

        this.maxEmailAttempts = maxEmailAttempts;
        this.maxIpAttempts = maxIpAttempts;
        this.windowSeconds = windowSeconds;
        this.blockSeconds = blockSeconds;
    }

    // 로그인 시도 정보
    public record LoginAttempt(
            String email,
            String ip
    ) {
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

        cleanup(now);

        AttemptState emailState =
                emailAttempts.get(email);

        AttemptState ipState =
                ipAttempts.get(ip);

        // 이메일 및 IP 차단 여부 확인
        checkAllowed(
                emailState,
                maxEmailAttempts,
                now
        );

        checkAllowed(
                ipState,
                maxIpAttempts,
                now
        );

        // 신규 기록을 저장할 공간이 있는지 확인
        checkCapacity(emailAttempts, email);
        checkCapacity(ipAttempts, ip);

        // 모든 제한 조건을 통과한 후 기록 생성
        emailState = emailAttempts.computeIfAbsent(
                email,
                key -> new AttemptState(
                        now.plusSeconds(windowSeconds)
                )
        );

        ipState = ipAttempts.computeIfAbsent(
                ip,
                key -> new AttemptState(
                        now.plusSeconds(windowSeconds)
                )
        );

        // 동시에 들어오는 로그인 요청도 제한에 포함
        emailState.inProgress++;
        ipState.inProgress++;

        return new LoginAttempt(email, ip);
    }

    // 로그인 시도 완료 처리
    public synchronized void finish(
            LoginAttempt attempt,
            boolean failed
    ) {

        Instant now = Instant.now();

        completeAttempt(
                emailAttempts,
                attempt.email(),
                maxEmailAttempts,
                failed,
                now
        );

        completeAttempt(
                ipAttempts,
                attempt.ip(),
                maxIpAttempts,
                failed,
                now
        );
    }

    // 로그인 제한 확인
    private void checkAllowed(
            AttemptState state,
            int maxAttempts,
            Instant now
    ) {

        if (state == null) {
            return;
        }

        resetExpiredWindow(state, now);

        if (now.isBefore(state.blockedUntil)
                || state.failures + state.inProgress
                        >= maxAttempts) {

            throw new BusinessException(
                    ErrorCode.LOGIN_BLOCKED
            );
        }
    }

    // 신규 기록 저장 공간 확인
    private void checkCapacity(
            Map<String, AttemptState> attempts,
            String key
    ) {

        if (!attempts.containsKey(key)
                && attempts.size() >= MAX_ENTRIES) {

            throw new BusinessException(
                    ErrorCode.LOGIN_UNAVAILABLE
            );
        }
    }

    // 로그인 성공 또는 실패 처리
    private void completeAttempt(
            Map<String, AttemptState> attempts,
            String key,
            int maxAttempts,
            boolean failed,
            Instant now
    ) {

        AttemptState state = attempts.get(key);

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

        // 실패 기록과 진행 중인 요청이 없으면 제거
        if (state.failures == 0
                && state.inProgress == 0
                && !now.isBefore(state.blockedUntil)) {

            attempts.remove(key);
        }
    }

    // 집계 시간 또는 차단 시간이 지나면 초기화
    private void resetExpiredWindow(
            AttemptState state,
            Instant now
    ) {

        boolean blockExpired =
                !state.blockedUntil.equals(Instant.EPOCH)
                        && !now.isBefore(state.blockedUntil);

        boolean windowExpired =
                !now.isBefore(state.windowEnd)
                        && !now.isBefore(state.blockedUntil);

        if (blockExpired || windowExpired) {

            state.failures = 0;

            state.windowEnd =
                    now.plusSeconds(windowSeconds);

            state.blockedUntil = Instant.EPOCH;
        }
    }

    // 일정 간격으로 만료된 기록 정리
    private void cleanup(Instant now) {

        if (now.isBefore(nextCleanup)) {
            return;
        }

        removeExpired(emailAttempts, now);
        removeExpired(ipAttempts, now);

        nextCleanup =
                now.plusSeconds(CLEANUP_INTERVAL_SECONDS);
    }

    // 만료된 로그인 기록 제거
    private void removeExpired(
            Map<String, AttemptState> attempts,
            Instant now
    ) {

        attempts.entrySet().removeIf(entry -> {

            AttemptState state = entry.getValue();

            boolean blockExpired =
                    !state.blockedUntil.equals(Instant.EPOCH)
                            && !now.isBefore(state.blockedUntil);

            boolean windowExpired =
                    !now.isBefore(state.windowEnd)
                            && !now.isBefore(state.blockedUntil);

            return state.inProgress == 0
                    && (blockExpired || windowExpired);
        });
    }
}