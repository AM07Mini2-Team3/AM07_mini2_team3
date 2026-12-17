package com.workhelper.ai;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "OPENAI_API_KEY", matches = ".+")
class ChatClientSmokeTests {

	@Autowired
	private ChatClient workHelperChatClient;

	@Test
	void answersHello() {
		String answer = workHelperChatClient.prompt()
				.user("안녕")
				.call()
				.content();

		System.out.println("[ChatClient 응답] " + answer);
		assertThat(answer).isNotBlank();
	}
}
