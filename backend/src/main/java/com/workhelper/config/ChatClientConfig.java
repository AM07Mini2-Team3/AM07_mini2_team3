package com.workhelper.config;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.vectorstore.QuestionAnswerAdvisor;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;

@Configuration(proxyBeanMethods = false)
public class ChatClientConfig {

	@Bean
	public ChatClient workHelperChatClient(ChatClient.Builder builder,
			@Value("classpath:prompts/work-helper-system.st") Resource systemPrompt,
			QuestionAnswerAdvisor ragAdvisor) {
		return builder.clone()
				.defaultSystem(systemPrompt, StandardCharsets.UTF_8)
				.defaultAdvisors(ragAdvisor)
				.build();
	}

	// 질문과 비슷한 문서 청크를 pgvector에서 찾아 사용자 메시지 뒤에 참고 자료로 붙입니다.
	@Bean
	public QuestionAnswerAdvisor ragAdvisor(VectorStore vectorStore,
			@Value("classpath:prompts/rag-context.st") Resource ragPrompt,
			@Value("${rag.top-k:4}") int topK,
			@Value("${rag.similarity-threshold:0.3}") double similarityThreshold) {
		return QuestionAnswerAdvisor.builder(vectorStore)
				.searchRequest(SearchRequest.builder()
						.topK(topK)
						.similarityThreshold(similarityThreshold)
						.build())
				.promptTemplate(new PromptTemplate(read(ragPrompt)))
				.build();
	}

	private static String read(Resource resource) {
		try {
			return resource.getContentAsString(StandardCharsets.UTF_8);
		}
		catch (IOException e) {
			throw new UncheckedIOException(e);
		}
	}
}
