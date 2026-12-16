package com.workhelper.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Slf4j
@Service
@RequiredArgsConstructor
public class SignupMailSender {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from}")
    private String from;

    // 인증 코드 발송에 필요한 데이터
    public record VerificationMail(
            String email,
            String code,
            long expiresIn
    ) {
    }

    // 인증 코드 저장이 완료된 후 메일 발송
    @Async
    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    public void sendVerificationMail(VerificationMail event) {

        try {
            SimpleMailMessage message = new SimpleMailMessage();

            message.setFrom(from);
            message.setTo(event.email());
            message.setSubject("[WorkHelper] 회원가입 인증 코드");

            message.setText(
                    "안녕하세요. WorkHelper입니다.\n\n"
                            + "회원가입 인증 코드: " + event.code()
                            + "\n\n"
                            + "인증 코드는 "
                            + event.expiresIn() / 60
                            + "분 동안 유효합니다.\n"
                            + "본인이 요청하지 않았다면 이 메일을 무시해 주세요."
            );

            mailSender.send(message);

        } catch (MailException e) {
            log.warn(
                    "회원가입 인증 메일 발송 실패: {}",
                    e.getClass().getSimpleName()
            );
        }
    }
}