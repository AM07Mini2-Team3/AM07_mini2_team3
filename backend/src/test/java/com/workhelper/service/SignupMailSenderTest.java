package com.workhelper.service;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.core.env.MapPropertySource;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mock.http.client.MockClientHttpRequest;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.json.JsonMapper;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class SignupMailSenderTest {
    private static final String FROM = "sender@example.invalid";
    private static final String TO = "employee@example.invalid";
    private static final SignupMailSender.VerificationMail EVENT =
            new SignupMailSender.VerificationMail(TO, "012345", 600);

    private SignupMailSender sender(RestClient.Builder builder) {
        SignupMailSender sender = new SignupMailSender(
                SignupMailConfig.brevoTransport(builder.build(), "test-key"));
        ReflectionTestUtils.setField(sender, "from", FROM);
        return sender;
    }

    @Test
    void sendsBrevoRequestWithVerificationCode() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("https://api.brevo.com/v3/smtp/email"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("api-key", "test-key"))
                .andExpect(request -> {
                    byte[] body = ((MockClientHttpRequest) request).getBodyAsBytes();
                    var json = new JsonMapper().readTree(body);
                    assertEquals(FROM, json.at("/sender/email").asString());
                    assertEquals(TO, json.at("/to/0/email").asString());
                    assertTrue(json.get("textContent").asString().contains("012345"));
                    assertTrue(json.get("textContent").asString().contains("10분"));
                })
                .andRespond(withStatus(HttpStatus.CREATED));
        sender(builder).sendVerificationMail(EVENT);
        server.verify();
    }

    @Test
    void handlesProviderFailureWithoutRetry() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("https://api.brevo.com/v3/smtp/email"))
                .andRespond(withStatus(HttpStatus.UNAUTHORIZED));
        SignupMailSender sender = sender(builder);
        assertDoesNotThrow(() -> sender.sendVerificationMail(EVENT));
        server.verify();
    }

    @Test
    void demoUsesSmtpWithoutApiKey() {
        try (var context = new AnnotationConfigApplicationContext()) {
            context.getEnvironment().setActiveProfiles("demo");
            class FakeMailSender extends JavaMailSenderImpl {
                SimpleMailMessage received;

                @Override
                public void send(SimpleMailMessage message) {
                    received = message;
                }
            }
            FakeMailSender smtp = new FakeMailSender();
            context.getBeanFactory().registerSingleton("smtp", smtp);
            context.register(SignupMailConfig.class);
            context.refresh();
            context.getBean(SignupMailTransport.class).send(FROM, TO, "subject", "body");
            assertArrayEquals(new String[]{TO}, smtp.received.getTo());
            assertEquals("body", smtp.received.getText());
        }
    }

    @Test
    void prodWithShowcaseNeedsNoSmtpBean() {
        try (var context = new AnnotationConfigApplicationContext()) {
            context.getEnvironment().setActiveProfiles("prod", "showcase");
            context.getEnvironment().getPropertySources().addFirst(new MapPropertySource(
                    "test", Map.of("app.mail.brevo-api-key", "test-key", "app.mail.from", FROM)));
            context.register(SignupMailConfig.class);
            context.refresh();
            assertNotNull(context.getBean(SignupMailTransport.class));
        }
    }

    @Test
    void rejectsBlankProductionSettings() {
        SignupMailConfig config = new SignupMailConfig();
        assertThrows(IllegalArgumentException.class, () -> config.brevoSignupMail(" ", FROM));
        assertThrows(IllegalArgumentException.class, () -> config.brevoSignupMail("key", ""));
    }
}
