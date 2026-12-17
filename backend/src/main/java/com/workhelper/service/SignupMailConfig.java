package com.workhelper.service;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.util.Assert;
import org.springframework.web.client.RestClient;

@Configuration(proxyBeanMethods = false)
class SignupMailConfig {

    @Bean
    @Profile("!prod")
    SignupMailTransport smtpSignupMail(JavaMailSender sender) {
        return (from, to, subject, text) -> {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(from);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(text);
            sender.send(message);
        };
    }

    @Bean
    @Profile("prod")
    SignupMailTransport brevoSignupMail(
            @Value("${app.mail.brevo-api-key}") String apiKey,
            @Value("${app.mail.from}") String fromAddress) {
        Assert.hasText(apiKey, "BREVO_API_KEY is required");
        Assert.hasText(fromAddress, "MAIL_FROM is required");

        HttpClient http = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(Duration.ofSeconds(10));
        return brevoTransport(RestClient.builder().requestFactory(factory).build(), apiKey);
    }

    static SignupMailTransport brevoTransport(RestClient client, String apiKey) {
        return (from, to, subject, text) -> client.post()
                .uri("https://api.brevo.com/v3/smtp/email")
                .header("api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "sender", Map.of("name", "WorkHelper", "email", from),
                        "to", List.of(Map.of("email", to)),
                        "subject", subject,
                        "textContent", text))
                .retrieve()
                .toBodilessEntity();
    }
}
