package com.workhelper.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.vectorstore.QuestionAnswerAdvisor;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.core.io.ClassPathResource;

import com.workhelper.config.ChatClientConfig;

class ChatClientConfigTest {

	@Test
	void addsRetrievedDocumentsToUserMessage() {
		VectorStore vectorStore = mock(VectorStore.class);
		when(vectorStore.similaritySearch(any(SearchRequest.class))).thenReturn(List.of(new Document(
				"출처: 01_취업규칙.md\n오전 반차는 09:00~14:00 휴가로 한다.",
				Map.of("source", "01_취업규칙.md"))));

		ChatModel chatModel = mock(ChatModel.class);
		when(chatModel.getOptions()).thenReturn(ChatOptions.builder().build());
		when(chatModel.call(any(Prompt.class)))
				.thenReturn(new ChatResponse(List.of(new Generation(new AssistantMessage("답변")))));

		ChatClientConfig config = new ChatClientConfig();
		QuestionAnswerAdvisor advisor = config.ragAdvisor(
				vectorStore, new ClassPathResource("prompts/rag-context.st"), 4, 0.3);
		ChatClient chatClient = config.workHelperChatClient(
				ChatClient.builder(chatModel), new ClassPathResource("prompts/work-helper-system.st"), advisor);

		String answer = chatClient.prompt().user("반차 시간 알려줘").call().content();

		ArgumentCaptor<Prompt> prompt = ArgumentCaptor.forClass(Prompt.class);
		verify(chatModel).call(prompt.capture());
		String userText = prompt.getValue().getUserMessage().getText();
		assertThat(answer).isEqualTo("답변");
		assertThat(userText)
				.startsWith("반차 시간 알려줘")
				.contains("오전 반차는 09:00~14:00")
				.contains("참고 자료에 있는 내용으로만");
		assertThat(prompt.getValue().getSystemMessage().getText()).contains("사내 업무 도우미");

		ArgumentCaptor<SearchRequest> search = ArgumentCaptor.forClass(SearchRequest.class);
		verify(vectorStore).similaritySearch(search.capture());
		assertThat(search.getValue().getTopK()).isEqualTo(4);
		assertThat(search.getValue().getFilterExpression())
				.isEqualTo(new FilterExpressionBuilder().in("collection", "regulation", "welfare").build());
	}
}
