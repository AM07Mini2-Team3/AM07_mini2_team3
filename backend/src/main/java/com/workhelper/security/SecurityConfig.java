package com.workhelper.security;

import com.workhelper.repository.EmployeeRepository;

import jakarta.servlet.DispatcherType;
import lombok.RequiredArgsConstructor;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import tools.jackson.databind.ObjectMapper;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtTokenProvider jwtTokenProvider;
    private final EmployeeRepository employeeRepository;
    private final JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;
    private final JwtAccessDeniedHandler jwtAccessDeniedHandler;
    private final ObjectMapper objectMapper;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        return http

                // Authorization Bearer 헤더 기반 JWT 인증을 사용한다.
                // 인증용 쿠키 및 세션을 사용하지 않는 API 구조이다.
                .csrf(csrf -> csrf.disable())

                .cors(Customizer.withDefaults())

                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .logout(logout -> logout.disable())

                .sessionManagement(session -> session
                        .sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        ))

                .authorizeHttpRequests(auth -> auth

                        // ERROR 디스패치 허용
                        .dispatcherTypeMatchers(DispatcherType.ERROR)
                        .permitAll()

                        // 배포 상태 확인은 GET 한 경로만 공개
                        .requestMatchers(HttpMethod.GET, "/actuator/health")
                        .permitAll()

                        // 회원가입, 로그인 및 토큰 관리
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/signup/verification-code",
                                "/api/auth/signup",
                                "/api/auth/login",
                                "/api/auth/demo-login",
                                "/api/auth/admin-demo-login",
                                "/api/auth/refresh",
                                "/api/auth/logout"
                        ).permitAll()

                        // 체험 컨트롤러에서 전용 서명과 메모리 세션을 검증한다. 문서 쓰기는 필터에서도 차단한다.
                        .requestMatchers(HttpMethod.GET, "/api/admin-demo/admin/documents").permitAll()
                        .requestMatchers("/api/admin-demo/admin/documents/**").denyAll()
                        .requestMatchers("/api/admin-demo/**").permitAll()

                        // 공지 등록 관리자 전용
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/notices"
                        ).hasRole("ADMIN")

                        // 공지 수정 관리자 전용
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/notices/**"
                        ).hasRole("ADMIN")

                        .requestMatchers(
                                HttpMethod.PATCH,
                                "/api/notices/**"
                        ).hasRole("ADMIN")

                        // 공지 삭제 관리자 전용
                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/api/notices/**"
                        ).hasRole("ADMIN")

                        // 관리자 API
                        .requestMatchers("/api/admin/**")
                        .hasRole("ADMIN")

                        // 나머지 API는 로그인 필요
                        .requestMatchers("/api/**")
                        .authenticated()

                        // 정의되지 않은 경로 차단
                        .anyRequest()
                        .denyAll()
                )

                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(
                                jwtAuthenticationEntryPoint
                        )
                        .accessDeniedHandler(
                                jwtAccessDeniedHandler
                        ))

                .addFilterBefore(
                        new JwtAuthenticationFilter(
                                jwtTokenProvider,
                                employeeRepository,
                                objectMapper
                        ),
                        UsernamePasswordAuthenticationFilter.class
                )

                .build();
    }
}
