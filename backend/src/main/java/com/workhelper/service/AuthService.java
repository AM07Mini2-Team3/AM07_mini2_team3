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

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;

@Service
@lombok.extern.slf4j.Slf4j
@RequiredArgsConstructor
public class AuthService {

    private static final SecureRandom RANDOM = new SecureRandom();

    // 기존 43자 형식 유지. 일반 로그인과 구분해 갱신 시에도 데모 정책을 확인한다.
    private static final String DEMO_PREFIX = "demo_";
    private final DemoLoginLimiter demoLimiter = new DemoLoginLimiter();

    @Value("${app.demo-login.enabled:false}")
    private boolean demoEnabled;

    @Value("${app.demo-login.email:employee1@example.com}")
    private String demoEmail;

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

    @Value("${app.signup.hmac-secret}")
    private String signupHmacSecret;

    private SecretKeySpec signupHmacKey;
    private String dummyPasswordHash;

    // 인증 코드 비밀 키 및 더미 비밀번호 해시 초기화
    @PostConstruct
    public void init() {
        if (signupHmacSecret == null
                || !signupHmacSecret.matches("[0-9a-fA-F]{64}")) {
            throw new IllegalStateException(
                    "인증 코드 비밀 키는 64자리 16진수여야 합니다.");
        }

        signupHmacKey = new SecretKeySpec(
                HexFormat.of().parseHex(signupHmacSecret),
                "HmacSHA256");

        dummyPasswordHash = passwordEncoder.encode(generateRefreshToken());
    }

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
                && !verification.canResendAt(now, resendAfterSeconds)) {
            return response;
        }

        // 숫자 6자리 인증 코드 생성
        String code = String.format(
                Locale.ROOT,
                "%06d",
                RANDOM.nextInt(1_000_000));

        // 직원 ID와 인증 코드를 HMAC으로 처리
        String codeHash = hashVerificationCode(employee.getId(), code);
        LocalDateTime expiresAt = now.plusSeconds(codeValiditySeconds);

        // 최초 인증 코드 발급 또는 기존 코드 교체
        if (verification == null) {
            signupVerificationRepository.save(
                    new SignupVerification(employee, codeHash, now, expiresAt));
        } else {
            verification.reissue(codeHash, now, expiresAt);
        }

        // DB 커밋 후 인증 메일 발송
        eventPublisher.publishEvent(
                new SignupMailSender.VerificationMail(
                        employee.getEmail(), code, codeValiditySeconds));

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
                    Map.of("passwordConfirm", "비밀번호가 일치하지 않습니다."));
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

        // 인증 코드 HMAC 비교
        String expectedHash = hashVerificationCode(
                employee.getId(), request.verificationCode());

        if (!MessageDigest.isEqual(
                verification.getCodeHash().getBytes(StandardCharsets.UTF_8),
                expectedHash.getBytes(StandardCharsets.UTF_8))) {
            verification.recordFailure();
            throw invalidVerificationCode();
        }

        // 중복 등록 방지
        if (employee.isRegistered()) {
            throw new BusinessException(ErrorCode.DUPLICATE_EMAIL);
        }

        // BCrypt 비밀번호 저장
        employee.register(passwordEncoder.encode(request.password()));

        // 인증 코드 사용 처리
        verification.markUsed(now);

        return new SignUpResponse(
                employee.getId(), employee.getEmail(), employee.getName());
    }

    // 로그인
    @Transactional
    public LoginResponse login(LoginRequest request, String ip) {

        // 이메일 및 IP 로그인 제한 확인
        LoginAttemptService.LoginAttempt attempt =
                loginAttemptService.begin(request.email(), ip);

        boolean failed = false;

        try {
            Employee employee = employeeRepository
                    .findByEmailIgnoreCase(request.email())
                    .orElse(null);

            boolean registered = employee != null && employee.isRegistered();

            // 존재하지 않거나 미등록인 직원도 BCrypt 검증 수행
            String passwordHash = registered
                    ? employee.getPassword()
                    : dummyPasswordHash;

            boolean passwordMatches = passwordEncoder.matches(
                    request.password(), passwordHash);

            if (!registered || !passwordMatches) {
                failed = true;
                throw new BusinessException(ErrorCode.LOGIN_FAILED);
            }

            return issueTokens(employee, false);
        } finally {
            // 로그인 시도 완료 및 실패 횟수 기록
            loginAttemptService.finish(attempt, failed);
        }
    }

    @Transactional
    public LoginResponse demoLogin(String ip) {
        if (!demoEnabled) {
            throw new BusinessException(ErrorCode.NOT_FOUND);
        }
        demoLimiter.check(ip);
        // 환경변수 오타로 실제 직원에게 비밀번호 없는 로그인을 열지 않는다.
        if (!"employee1@example.com".equalsIgnoreCase(demoEmail)) {
            throw unavailableDemo(ip);
        }
        Employee employee = employeeRepository.findByEmailForUpdate(demoEmail.toLowerCase(Locale.ROOT))
                .filter(this::isDemoEmployee)
                .orElseThrow(() -> unavailableDemo(ip));
        LoginResponse response = issueTokens(employee, true);
        log.info("데모 로그인 ip={}", ip);
        return response;
    }

    private BusinessException unavailableDemo(String ip) {
        log.warn("데모 로그인 불가 ip={}", ip);
        return new BusinessException(ErrorCode.NOT_FOUND);
    }

    private boolean isDemoEmployee(Employee employee) {
        return demoEnabled && employee.isRegistered()
                && "employee1@example.com".equalsIgnoreCase(employee.getEmail())
                && employee.getEmail().equalsIgnoreCase(demoEmail)
                && "ROLE_EMPLOYEE".equals(employee.getRoles())
                && "EMPLOYEE".equals(employee.getAuthenticationRole());
    }

    private LoginResponse issueTokens(Employee employee, boolean demo) {
        LocalDateTime now = LocalDateTime.now();

        // Refresh Token 생성 및 해시 저장
        String refreshToken = nextRefreshToken(demo);

        refreshTokenRepository.save(
                new RefreshToken(
                        employee,
                        refreshTokenKey(refreshToken),
                        employee.getTokenVersion(),
                        now,
                        now.plusSeconds(refreshTokenValiditySeconds)));

        return createLoginResponse(employee, refreshToken);
    }

    private String nextRefreshToken(boolean demo) {
        String token = generateRefreshToken();
        if (demo) {
            return DEMO_PREFIX + token.substring(DEMO_PREFIX.length());
        }
        while (token.startsWith(DEMO_PREFIX)) {
            token = generateRefreshToken();
        }
        return token;
    }

    // 토큰 재발급
    @Transactional
    public LoginResponse refresh(String refreshToken) {

        RefreshToken savedToken = refreshTokenRepository
                .findByTokenHashForUpdate(refreshTokenKey(refreshToken))
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));

        Employee employee = savedToken.getEmployee();

        // 만료 여부, 등록 여부, 토큰 버전 확인
        boolean demo = refreshToken.startsWith(DEMO_PREFIX);
        if ((demo && !isDemoEmployee(employee))
                || savedToken.isExpired(LocalDateTime.now())
                || !employee.isRegistered()
                || savedToken.getTokenVersion() != employee.getTokenVersion()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }

        // 새로운 Refresh Token 발급 및 기존 토큰 교체
        String newRefreshToken = nextRefreshToken(demo);
        savedToken.rotate(refreshTokenKey(newRefreshToken));

        return createLoginResponse(employee, newRefreshToken);
    }

    // 로그아웃
    @Transactional
    public void logout(String refreshToken) {
        RefreshToken savedToken = refreshTokenRepository
                .findByTokenHashForUpdate(refreshTokenKey(refreshToken))
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));

        refreshTokenRepository.delete(savedToken);
    }

    // 로그인 응답 생성
    private LoginResponse createLoginResponse(Employee employee, String refreshToken) {
        String role = employee.getAuthenticationRole();

        String accessToken = jwtTokenProvider.generateToken(
                employee.getId(), role, employee.getTokenVersion());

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

    // 일반 세션은 기존 64자리 hex 키 유지. 데모 세션은 구버전에서 조회할 수 없는
    // 별도 형식으로 저장한다. SHA-256 전체를 Base64URL로 표현하면 접두사 포함 48자다.
    private String refreshTokenKey(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(value.getBytes(StandardCharsets.UTF_8));

            if (value.startsWith(DEMO_PREFIX)) {
                return "demo:" + Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
            }
            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 해시 생성에 실패했습니다.", e);
        }
    }

    // 이메일 인증 코드 HMAC-SHA256 생성
    private String hashVerificationCode(Long employeeId, String code) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(signupHmacKey);

            String value = employeeId + ":" + code;
            byte[] hash = mac.doFinal(value.getBytes(StandardCharsets.UTF_8));

            return HexFormat.of().formatHex(hash);

        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("인증 코드 해시 생성에 실패했습니다.", e);
        }
    }

    // 인증 코드 검증 실패
    private BusinessException invalidVerificationCode() {
        return new BusinessException(
                ErrorCode.INVALID_INPUT,
                "인증 코드가 올바르지 않거나 만료되었습니다. 코드를 다시 받아 주세요.");
    }
}
