package com.workhelper.ai;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.mock.web.MockMultipartFile;

import com.workhelper.ai.dto.DocumentIngestResponse;
import com.workhelper.ai.service.DocumentIngestService;

@SpringBootTest(properties = "spring.ai.vectorstore.pgvector.table-name=vector_store_test")
@EnabledIfEnvironmentVariable(named = "OPENAI_API_KEY", matches = ".+")
class RagIngestSearchTests {

	/** 평가 질문(명세서 7.3 Q1~Q5) */
	private static final Map<String, String> QUESTIONS = Map.of(
			"연차는 1년에 며칠 나와?", "취업규칙",
			"반차는 몇 시부터 몇 시까지야?", "취업규칙",
			"경조사 휴가는 어떻게 되나요?", "취업규칙",
			"교육·도서비 지원 한도가 얼마야?", "복리후생",
			"모니터를 새로 받으려면 어떻게 신청해?", "비품관리");

	/** 업무 외 질문: 임계값을 정하려고 최고 점수를 측정합니다. */
	private static final List<String> OFF_TOPIC = List.of(
			"오늘 날씨 어때?",
			"자바에서 리스트 정렬하는 법 알려줘",
			"점심 메뉴 추천해 줘",
			"안녕하세요",
			"내 연차 며칠 남았어?");

	@Autowired
	private DocumentIngestService documentIngestService;

	@Autowired
	private VectorStore vectorStore;

	@Test
	void ingestsDocsAndFindsExpectedSources() throws Exception {
		Resource[] docs = new PathMatchingResourcePatternResolver().getResources("classpath:docs/*.md");
		assertThat(docs).isNotEmpty();

		for (Resource doc : docs) {
			String name = doc.getFilename();
			String collection = name.contains("복리후생") ? "welfare" : "regulation";
			DocumentIngestResponse result = documentIngestService.ingest(
					new MockMultipartFile("file", name, "text/markdown", doc.getContentAsByteArray()), collection);
			System.out.printf("[적재] %s (%s) → 청크 %d개%n", result.source(), result.collection(), result.chunkCount());
		}

		int hits = 0;
		for (Map.Entry<String, String> entry : QUESTIONS.entrySet()) {
			List<Document> found = vectorStore.similaritySearch(SearchRequest.builder()
					.query(entry.getKey())
					.topK(4)
					.similarityThreshold(0.3)
					.filterExpression("collection in ['regulation', 'welfare']")
					.build());

			System.out.printf("%n[질문] %s (기대: %s)%n", entry.getKey(), entry.getValue());
			for (Document d : found) {
				String firstLine = d.getText().lines().skip(1).filter(l -> !l.isBlank()).findFirst().orElse("");
				System.out.printf("  %.3f %s | %s%n", d.getScore(), d.getMetadata().get("source"), firstLine);
			}
			if (!found.isEmpty() && String.valueOf(found.get(0).getMetadata().get("source")).contains(entry.getValue())) {
				hits++;
			}
		}
		System.out.printf("%n[결과] 1순위 출처 일치 %d / %d%n", hits, QUESTIONS.size());

		System.out.println();
		for (String question : OFF_TOPIC) {
			List<Document> found = vectorStore.similaritySearch(SearchRequest.builder()
					.query(question)
					.topK(1)
					.similarityThreshold(0.0)
					.filterExpression("collection in ['regulation', 'welfare']")
					.build());
			System.out.printf("[업무 외] %s → 최고 %.3f%s%n", question,
					found.isEmpty() ? 0.0 : found.get(0).getScore(),
					found.isEmpty() ? "" : " | " + found.get(0).getText().lines().skip(1).findFirst().orElse(""));
		}
		assertThat(hits).isPositive();
	}
}
