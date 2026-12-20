package com.workhelper.service;

import com.workhelper.dto.response.LoginResponse;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.time.Clock;
import java.util.*;

@Service
public class AdminDemoService {
    static final String ACCOUNT = "portfolio-admin@example.com";
    private static final int TTL = 900;
    private static final int MAX_SESSIONS = 1600;
    private final DemoLoginLimiter limiter;
    private final boolean enabled;
    private final Clock clock;
    // 운영 JWT와 키를 공유하지 않는다. 재기동 시 체험 데이터와 키를 함께 폐기한다.
    private final SecretKey key = Jwts.SIG.HS256.key().build();
    private final Map<String, Entry> sessions = new HashMap<>();
    private record Entry(long expires, DemoWorkspace data) {}

    @Autowired
    AdminDemoService(DemoLoginLimiter limiter, @Value("${app.admin-demo.enabled:false}") boolean enabled) {
        this(limiter, enabled, Clock.systemUTC());
    }

    AdminDemoService(DemoLoginLimiter limiter, boolean enabled, Clock clock) {
        this.limiter = limiter;
        this.enabled = enabled;
        this.clock = clock;
    }

    public synchronized LoginResponse login(String ip) {
        if (!enabled) throw new BusinessException(ErrorCode.NOT_FOUND);
        limiter.check(ip);
        var now = clock.instant();
        sessions.values().removeIf(entry -> entry.expires <= now.toEpochMilli());
        if (sessions.size() >= MAX_SESSIONS) throw new BusinessException(ErrorCode.LOGIN_BLOCKED);
        String id = UUID.randomUUID().toString();
        var end = now.plusSeconds(TTL);
        String token = Jwts.builder().issuer("admin-demo").subject(ACCOUNT).id(id)
                .expiration(Date.from(end)).signWith(key).compact();
        sessions.put(id, new Entry(end.toEpochMilli(), new DemoWorkspace()));
        return new LoginResponse(token, null, "Demo", TTL,
                new LoginResponse.EmployeeInfo(-1L, ACCOUNT, DemoWorkspace.NAME, "ADMIN", "경영지원팀"));
    }

    private String sessionId(String header) {
        if (!enabled) throw new BusinessException(ErrorCode.NOT_FOUND);
        if (header == null || !header.startsWith("Demo ") || header.length() > 1024) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        try {
            return Jwts.parser().verifyWith(key).clock(() -> Date.from(clock.instant()))
                    .requireIssuer("admin-demo").requireSubject(ACCOUNT).build()
                    .parseSignedClaims(header.substring(5)).getPayload().getId();
        } catch (JwtException | IllegalArgumentException ex) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
    }

    public DemoWorkspace workspace(String header) {
        String id = sessionId(header);
        synchronized (this) {
            Entry entry = sessions.get(id);
            if (entry == null || entry.expires <= clock.millis()) {
                throw new BusinessException(ErrorCode.UNAUTHORIZED);
            }
            return entry.data;
        }
    }

    public synchronized void logout(String header) {
        sessions.remove(sessionId(header));
    }
}
