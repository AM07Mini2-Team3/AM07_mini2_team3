package com.workhelper.security;

import com.workhelper.entity.Employee;
import com.workhelper.repository.EmployeeRepository;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Slf4j
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtTokenProvider jwtTokenProvider;
    private final EmployeeRepository employeeRepository;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        // JWT가 존재하고 아직 인증되지 않은 경우
        // Bearer 인증 스킴은 대소문자를 구분하지 않음
        if (authHeader != null
                && authHeader.regionMatches(
                        true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length()
                )
                && SecurityContextHolder.getContext().getAuthentication() == null) {

            // 토큰 앞뒤의 불필요한 공백 제거
            String token = authHeader
                    .substring(BEARER_PREFIX.length())
                    .trim();

            authenticate(request, token);
        }

        // 다음 필터 실행
        filterChain.doFilter(request, response);
    }

    private void authenticate(
            HttpServletRequest request,
            String token
    ) {

        try {

            // JWT 서명 및 만료 시간 검증
            Claims claims = jwtTokenProvider.parseClaims(token);

            // 직원 ID, 권한, 토큰 버전 추출
            Long employeeId = Long.valueOf(claims.getSubject());
            String role = claims.get("role", String.class);
            Long tokenVersion = claims.get("tokenVersion", Long.class);

            // 유효한 인증 정보인지 확인
            if (employeeId <= 0
                    || claims.getExpiration() == null
                    || tokenVersion == null
                    || tokenVersion < 0
                    || !("EMPLOYEE".equals(role) || "ADMIN".equals(role))) {

                throw new IllegalArgumentException(
                        "잘못된 JWT 인증 정보"
                );
            }

            // DB에서 직원 정보 조회
            Employee employee = employeeRepository.findById(employeeId)
                    .orElseThrow(() ->
                            new IllegalArgumentException(
                                    "존재하지 않는 직원"
                            ));

            // 계정 등록 여부 확인
            if (!employee.isRegistered()) {

                throw new IllegalArgumentException(
                        "등록되지 않은 계정"
                );
            }

            // JWT와 DB의 토큰 버전 비교
            if (tokenVersion.longValue() != employee.getTokenVersion()) {

                throw new IllegalArgumentException(
                        "무효화된 JWT"
                );
            }

            // DB의 현재 직원 권한 확인
            String currentRole = employee.getAuthenticationRole();

            if (!currentRole.equals(role)) {

                throw new IllegalArgumentException(
                        "변경된 직원 권한"
                );
            }

            // 로그인 사용자 객체 생성
            LoginUser loginUser = new LoginUser(
                    employeeId,
                    currentRole
            );

            // Spring Security 인증 객체 생성
            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            loginUser,
                            null,
                            List.of(new SimpleGrantedAuthority(
                                    "ROLE_" + currentRole
                            ))
                    );

            authentication.setDetails(
                    new WebAuthenticationDetailsSource()
                            .buildDetails(request)
            );

            // SecurityContext에 인증 정보 저장
            SecurityContextHolder.getContext()
                    .setAuthentication(authentication);

        } catch (JwtException | IllegalArgumentException e) {

            log.debug("JWT 인증 실패");

            SecurityContextHolder.clearContext();
        }
    }
}