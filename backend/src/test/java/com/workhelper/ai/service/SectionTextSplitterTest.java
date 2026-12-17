package com.workhelper.ai.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

class SectionTextSplitterTest {

	private final SectionTextSplitter splitter = new SectionTextSplitter(1200);

	@Test
	void keepsWholeArticleWithTableInOneChunk() throws Exception {
		List<String> chunks = splitter.split(doc("01_"));

		List<String> article7 = chunks.stream().filter(c -> c.contains("제7조 (경조사휴가)")).toList();
		assertThat(article7).hasSize(1);
		assertThat(article7.get(0))
				.startsWith("[취업규칙 제5장 휴가 > 제7조 (경조사휴가)]\n")
				.contains("| 본인 결혼 | 5일 |")
				.contains("| 자녀 사망 | 5일 |");
	}

	@Test
	void splitsFaqByQuestion() throws Exception {
		List<String> faq = splitter.split(doc("01_")).stream()
				.filter(c -> c.startsWith("[취업규칙 제5장 휴가 > 자주 묻는 질문 (FAQ)]"))
				.toList();

		assertThat(faq).hasSizeGreaterThan(1)
				.allSatisfy(c -> assertThat(c.split("\\*\\*Q\\.", -1)).hasSize(2));
		assertThat(faq).anySatisfy(c -> assertThat(c).contains("반차는 시간이").contains("09:00~14:00"));
	}

	@Test
	void keepsDocumentInfoBeforeFirstArticle() throws Exception {
		String first = splitter.split(doc("02_")).get(0);

		assertThat(first).startsWith("[비품관리규정 > 문서 정보]\n").contains("시행일");
	}

	@Test
	void everyRealDocumentChunkFitsLimit() throws Exception {
		for (String name : List.of("01_", "02_", "03_")) {
			String text = doc(name);
			List<String> chunks = splitter.split(text);

			assertThat(chunks).as(name).isNotEmpty()
					.allSatisfy(c -> assertThat(c.length()).isLessThanOrEqualTo(1200))
					.allSatisfy(c -> assertThat(c).doesNotContain("\uFFFD"));
			// 조항(##) 수보다 청크가 적으면 어떤 조항이 빠진 것입니다.
			long sections = text.lines().filter(l -> l.startsWith("## ")).count();
			assertThat(chunks.size()).as(name).isGreaterThan((int) sections);
		}
	}

	@Test
	void splitsLongKoreanTextWithoutBrokenCharacters() {

		String text = "사내 규정에 따라 연차를 신청합니다 ".repeat(100);

		List<String> chunks = new SectionTextSplitter(500).split(text);

		assertThat(chunks).hasSizeGreaterThan(1)
				.allSatisfy(c -> assertThat(c.length()).isLessThanOrEqualTo(500))
				.allSatisfy(c -> assertThat(c).doesNotContain("\uFFFD"));
		assertThat(String.join("", chunks)).isEqualTo(text.strip());
	}

	@Test
	void packsParagraphsWhenThereAreNoHeadings() {
		String text = "첫 번째 문단입니다.\n\n두 번째 문단입니다.";

		assertThat(splitter.split(text)).containsExactly("첫 번째 문단입니다.\n\n두 번째 문단입니다.");
	}

	@Test
	void doesNotSplitSurrogatePair() {
		String text = "가".repeat(99) + "😀" + "나".repeat(50);

		List<String> chunks = new SectionTextSplitter(100).split(text);

		assertThat(chunks).allSatisfy(c -> assertThat(Character.isHighSurrogate(c.charAt(c.length() - 1))).isFalse());
		assertThat(String.join("", chunks)).isEqualTo(text);
	}

	@Test
	void keepsChunkWithinLimitEvenWithLongTitles() {
		String text = "# " + "가".repeat(680) + "\n\n## 제1조 (목적과 적용 범위)\n" + "나".repeat(600);

		List<String> chunks = splitter.split(text);

		assertThat(chunks).isNotEmpty()
				.allSatisfy(c -> assertThat(c.length()).isLessThanOrEqualTo(1200));
		assertThat(String.join("", chunks)).contains("나".repeat(300));
	}

	@Test
	void keepsArticleTitleWhenDocumentTitleIsShortened() {
		String text = "# " + "가".repeat(300) + "\n\n## 제1조 (삭제)\n\n## 제2조 (삭제)\n\n## 제3조 (목적)\n본문";

		List<String> chunks = splitter.split(text);

		assertThat(chunks).hasSize(3)
				.allSatisfy(c -> assertThat(c.lines().findFirst().orElseThrow().length()).isLessThanOrEqualTo(300));
		assertThat(chunks.get(0)).endsWith("… > 제1조 (삭제)]");
		assertThat(chunks.get(1)).endsWith("… > 제2조 (삭제)]");
		assertThat(chunks.get(2)).contains("… > 제3조 (목적)]\n본문");
	}

	@Test
	void shortensBothTitlesWhenArticleTitleIsAlsoLong() {
		String text = "# " + "가".repeat(300) + "\n\n## " + "나".repeat(400) + "\n본문";

		String chunk = splitter.split(text).get(0);
		String path = chunk.lines().findFirst().orElseThrow();

		assertThat(path.length()).isLessThanOrEqualTo(300);
		assertThat(path).contains("가").contains(" > 나");
		assertThat(chunk).endsWith("\n본문");
	}

	@Test
	void keepsArticleThatHasOnlyHeading() {
		String text = "# 취업규칙\n\n## 제1조 (목적)\n목적입니다.\n\n## 제2조 (삭제)\n\n## 제3조 (문의)\n인사팀";

		assertThat(splitter.split(text)).containsExactly(
				"[취업규칙 > 제1조 (목적)]\n목적입니다.",
				"[취업규칙 > 제2조 (삭제)]",
				"[취업규칙 > 제3조 (문의)]\n인사팀");
	}

	@Test
	void returnsNothingForBlankText() {
		assertThat(splitter.split("  \n ")).isEmpty();
	}

	private static String doc(String prefix) throws Exception {
		Resource[] found = new PathMatchingResourcePatternResolver().getResources("classpath:docs/" + prefix + "*.md");
		assertThat(found).hasSize(1);
		return found[0].getContentAsString(StandardCharsets.UTF_8);
	}
}
