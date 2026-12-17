package com.workhelper.ai;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.ChatClientResponse;
import org.springframework.ai.chat.client.advisor.vectorstore.QuestionAnswerAdvisor;
import org.springframework.ai.document.Document;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.mock.web.MockMultipartFile;

import com.workhelper.ai.service.DocumentIngestService;

@SpringBootTest(properties = "spring.ai.vectorstore.pgvector.table-name=vector_store_test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@EnabledIfEnvironmentVariable(named = "OPENAI_API_KEY", matches = ".+")
class RagChatTests {

	@Autowired
	private ChatClient workHelperChatClient;

	@Autowired
	private DocumentIngestService documentIngestService;

	@BeforeAll
	void ingestDocs() throws Exception {
		Resource[] docs = new PathMatchingResourcePatternResolver().getResources("classpath:docs/*.md");
		for (Resource doc : docs) {
			String name = doc.getFilename();
			String collection = name.contains("복리후생") ? "welfare" : "regulation";
			documentIngestService.ingest(
					new MockMultipartFile("file", name, "text/markdown", doc.getContentAsByteArray()), collection);
		}
	}

	@Test
	void answersAnnualLeaveFromDocs() {
		assertThat(ask("1년 이상 다니면 연차는 며칠 나와?")).contains("15");
	}

	@Test
	void answersHalfDayFromDocs() {
		assertThat(ask("오전 반차는 몇 시부터 몇 시까지야?")).contains("14:00");
	}

	@Test
	void answersEducationBudgetFromDocs() {
		assertThat(ask("교육·도서비 지원 한도가 얼마야?")).contains("100만");
	}

	@Test
	void saysNotFoundForMissingPolicy() {
		assertThat(ask("사내 헬스장은 몇 시까지 이용할 수 있어?")).contains("찾을 수 없습니다");
	}

	private String ask(String question) {
		ChatClientResponse response = workHelperChatClient.prompt()
				.user(question)
				.call()
				.chatClientResponse();

		@SuppressWarnings("unchecked")
		List<Document> retrieved = (List<Document>) response.context()
				.getOrDefault(QuestionAnswerAdvisor.RETRIEVED_DOCUMENTS, List.of());
		String answer = response.chatResponse().getResult().getOutput().getText();

		System.out.printf("%n[질문] %s%n", question);
		retrieved.forEach(d -> System.out.printf("  검색 %.3f %s%n", d.getScore(), d.getMetadata().get("source")));
		System.out.printf("[답변] %s%n", answer);
		return answer;
	}
}
