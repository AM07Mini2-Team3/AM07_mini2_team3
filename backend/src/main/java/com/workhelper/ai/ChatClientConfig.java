package com.workhelper.ai;

import java.nio.charset.StandardCharsets;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;

@Configuration(proxyBeanMethods = false)
public class ChatClientConfig {

	@Bean
	public ChatClient workHelperChatClient(ChatClient.Builder builder,
			@Value("classpath:prompts/work-helper-system.st") Resource systemPrompt) {
		return builder.clone()
				.defaultSystem(systemPrompt, StandardCharsets.UTF_8)
				.build();
	}
}
