package com.workhelper.service;

import com.workhelper.dto.request.LoginRequest;
import com.workhelper.dto.request.SignUpRequest;
import com.workhelper.dto.request.VerificationCodeRequest;
import com.workhelper.dto.response.LoginResponse;
import com.workhelper.dto.response.SignUpResponse;
import com.workhelper.dto.response.VerificationCodeResponse;
import com.workhelper.entity.Employee;
import com.workhelper.entity.RefreshToken;
import com.workhelper.entity.SignupVerification;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.RefreshTokenRepository;
import com.workhelper.repository.SignupVerificationRepository;
import com.workhelper.security.JwtTokenProvider;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final EmployeeRepository employeeRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final SignupVerificationRepository signupVerificationRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final ApplicationEventPublisher eventPublisher;
    private final LoginAttemptService loginAttemptService;

    @Value("${jwt.refresh-token-validity-seconds}")
    private long refreshTokenValiditySeconds;

    @Value("${app.signup.code-validity-seconds}")
    private long codeValiditySeconds;

    @Value("${app.signup.resend-after-seconds}")
    private long resendAfterSeconds;

    @Value("${app.signup.max-attempts}")
    private int maxAttempts;

    // 회원가입 인증 코드 발송
    @Transactional
    public VerificationCodeResponse sendVerificationCode(
            VerificationCodeRequest request) {

        VerificationCodeResponse response = new VerificationCodeResponse(
                codeValiditySeconds,
                resendAfterSeconds);

        // 직원 조회 및 잠금
        Employee employee = employeeRepository
                .findByEmailForUpdate(request.email())
                .orElse(null);

        // 직원 정보 불일치 또는 이미 등록된 계정
        if (employee == null
                || employee.isRegistered()
                || !employee.getName().equals(request.name())) {

            return response;
        }

        LocalDateTime now = LocalDateTime.now();

        SignupVerification verification = signupVerificationRepository
                .findByEmployeeId(employee.getId())
                .orElse(null);

        // 인증 코드 재발송 제한 확인
        if (verification != null
                && !verification.canResendAt(
                        now,
                        resendAfterSeconds)) {

            return response;
        }

        // 숫자 6자리 인증 코드 생성
        String code = String.format(
                Locale.ROOT,
                "%06d",
                RANDOM.nextInt(1_000_000));

        String codeHash = sha256(code);

        LocalDateTime expiresAt = now.plusSeconds(codeValiditySeconds);

        // 최초 인증 코드 발급
        if (verification == null) {

            signupVerificationRepository.save(
                    new SignupVerification(
                            employee,
                            codeHash,
                            now,
                            expiresAt));

        } else {

            // 기존 인증 코드 교체
            verification.reissue(
                    codeHash,
                    now,
                    expiresAt);
        }

        // DB 커밋 후 인증 메일 발송
        eventPublisher.publishEvent(
                new SignupMailSender.VerificationMail(
                        employee.getEmail(),
                        code,
                        codeValiditySeconds));

        return response;
    }

    // 이메일 인증 후 계정 등록
    @Transactional(noRollbackFor = BusinessException.class)
    public SignUpResponse signup(SignUpRequest request) {

        // 비밀번호 확인
        if (!request.password().equals(request.passwordConfirm())) {

            throw new BusinessException(
                    ErrorCode.INVALID_INPUT,
                    ErrorCode.INVALID_INPUT.getMessage(),
                    Map.of(
                            "passwordConfirm",
                            "비밀번호가 일치하지 않습니다."));
        }

        // 직원 조회 및 동시 등록 방지
        Employee employee = employeeRepository
                .findByEmailForUpdate(request.email())
                .orElseThrow(this::invalidVerificationCode);

        // 이름 확인
        if (!employee.getName().equals(request.name())) {

            throw invalidVerificationCode();
        }

        LocalDateTime now = LocalDateTime.now();

        // 인증 코드 조회
        SignupVerification verification = signupVerificationRepository
                .findByEmployeeId(employee.getId())
                .orElseThrow(this::invalidVerificationCode);

        // 인증 코드 사용 여부, 만료 시간, 실패 횟수 확인
        if (!verification.isUsableAt(now, maxAttempts)) {

            throw invalidVerificationCode();
        }

        // 인증 코드 해시 비교
        if (!verification.getCodeHash().equals(
                sha256(request.verificationCode()))) {

            verification.recordFailure();

            throw invalidVerificationCode();
        }

        // 중복 등록 방지
        if (employee.isRegistered()) {

            throw new BusinessException(ErrorCode.DUPLICATE_EMAIL);
        }

        // BCrypt 비밀번호 저장
        employee.register(
                passwordEncoder.encode(request.password()));

        // 인증 코드 사용 처리
        verification.markUsed(now);

        return new SignUpResponse(
                employee.getId(),
                employee.getEmail(),
                employee.getName());
    }

    // 로그인
    @Transactional
    public LoginResponse login(
            LoginRequest request,
            String ip) {

        // 로그인 제한 확인
        LoginAttemptService.LoginAttempt attempt = loginAttemptService.begin(request.email(), ip);

        boolean failed = false;

        try {

            Employee employee = employeeRepository
                    .findByEmailIgnoreCase(request.email())
                    .orElse(null);

            // 계정 등록 여부 및 비밀번호 확인
            if (employee == null
                    || !employee.isRegistered()
                    || !passwordEncoder.matches(
                            request.password(),
                            employee.getPassword())) {

                failed = true;

                throw new BusinessException(
                        ErrorCode.LOGIN_FAILED);
            }

            LocalDateTime now = LocalDateTime.now();

            // Refresh Token 생성
            String refreshToken = generateRefreshToken();

            // Refresh Token 해시 저장
            refreshTokenRepository.save(
                    new RefreshToken(
                            employee,
                            sha256(refreshToken),
                            employee.getTokenVersion(),
                            now,
                            now.plusSeconds(refreshTokenValiditySeconds)));

            return createLoginResponse(
                    employee,
                    refreshToken);

        } finally {

            // 로그인 시도 완료 및 실패 횟수 기록
            loginAttemptService.finish(attempt, failed);
        }
    }

    // 토큰 재발급
    @Transactional
    public LoginResponse refresh(String refreshToken) {

        RefreshToken savedToken = refreshTokenRepository
                .findByTokenHashForUpdate(sha256(refreshToken))
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));

        Employee employee = savedToken.getEmployee();

        // 만료 여부, 계정 등록 여부, 토큰 버전 확인
        if (savedToken.isExpired(LocalDateTime.now())
                || !employee.isRegistered()
                || savedToken.getTokenVersion() != employee.getTokenVersion()) {

            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }

        // 새로운 Refresh Token 발급
        String newRefreshToken = generateRefreshToken();

        // 기존 Refresh Token 교체
        savedToken.rotate(sha256(newRefreshToken));

        return createLoginResponse(employee, newRefreshToken);
    }

    // 로그아웃
    @Transactional
    public void logout(String refreshToken) {

        refreshTokenRepository
                .findByTokenHashForUpdate(sha256(refreshToken))
                .ifPresent(refreshTokenRepository::delete);
    }

    // 로그인 응답 생성
    private LoginResponse createLoginResponse(
            Employee employee,
            String refreshToken) {

        String role = employee.getAuthenticationRole();

        String accessToken = jwtTokenProvider.generateToken(
                employee.getId(),
                role,
                employee.getTokenVersion());

        LoginResponse.EmployeeInfo employeeInfo = new LoginResponse.EmployeeInfo(
                employee.getId(),
                employee.getEmail(),
                employee.getName(),
                role,
                employee.getDepartment().getName());

        return new LoginResponse(
                accessToken,
                refreshToken,
                "Bearer",
                jwtTokenProvider.getAccessTokenValiditySeconds(),
                employeeInfo);
    }

    // Refresh Token 생성
    private String generateRefreshToken() {

        byte[] bytes = new byte[32];

        RANDOM.nextBytes(bytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);
    }

    // SHA-256 해시 생성
    private String sha256(String value) {

        try {

            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    value.getBytes(StandardCharsets.UTF_8));

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException e) {

            throw new IllegalStateException(
                    "SHA-256 해시 생성에 실패했습니다.",
                    e);
        }
    }

    // 인증 코드 검증 실패
    private BusinessException invalidVerificationCode() {

        return new BusinessException(
                ErrorCode.INVALID_INPUT,
                "인증 코드가 올바르지 않거나 만료되었습니다. "
                        + "코드를 다시 받아 주세요.");
    }
}