package com.workhelper.ai.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.function.Consumer;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.Filter;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionOperations;

import com.workhelper.ai.repository.DocumentRevisionRepository;
import com.workhelper.ai.dto.DocumentIngestResponse;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;

class DocumentIngestServiceTest {

	private static final String CONTENT = """
			# 취업규칙 제5장 휴가

			## 제4조 (반차 및 반반차)
			오전 반차는 09:00~14:00, 오후 반차는 14:00~18:00 휴가로 한다.
			""";

	private VectorStore vectorStore;
	private Consumer<String> documentLock;
	private DocumentIngestService service;

	@BeforeEach
	void setUp() {
		vectorStore = mock(VectorStore.class);
		documentLock = mockLock();
		var revisions = mock(DocumentRevisionRepository.class);
		when(revisions.revision(any(), any())).thenReturn("none");
		service = new DocumentIngestService(vectorStore, TransactionOperations.withoutTransaction(), documentLock, 500,
				revisions);
	}

	@Test
	void replacesExistingChunksAndStoresMetadata() {
		DocumentIngestResponse response = service.ingest(markdown("01_취업규칙.md"), " Regulation ");

		assertThat(response.source()).isEqualTo("01_취업규칙.md");
		assertThat(response.collection()).isEqualTo("regulation");
		assertThat(response.chunkCount()).isPositive();

		InOrder order = inOrder(documentLock, vectorStore);
		order.verify(documentLock).accept("regulation/01_취업규칙.md");
		order.verify(vectorStore).delete(any(Filter.Expression.class));
		@SuppressWarnings("unchecked")
		ArgumentCaptor<List<Document>> captor = ArgumentCaptor.forClass(List.class);
		order.verify(vectorStore).add(captor.capture());

		Document chunk = captor.getValue().get(0);
		assertThat(chunk.getText()).startsWith("출처: 01_취업규칙.md\n").contains("오전 반차는 09:00~14:00");
		assertThat(chunk.getMetadata())
				.containsEntry("collection", "regulation")
				.containsEntry("source", "01_취업규칙.md");
	}

	@Test
	void deletesOnlySameCollectionAndSource() {
		service.ingest(markdown("01_취업규칙.md"), "regulation");

		ArgumentCaptor<Filter.Expression> captor = ArgumentCaptor.forClass(Filter.Expression.class);
		verify(vectorStore).delete(captor.capture());
		assertThat(captor.getValue().toString())
				.contains("collection").contains("regulation")
				.contains("source").contains("01_취업규칙.md");
	}

	@Test
	void keepsShortDocument() {
    	MockMultipartFile shortText = new MockMultipartFile(
            "file", "short.txt", "text/plain", "휴가".getBytes(StandardCharsets.UTF_8));

    	DocumentIngestResponse response = service.ingest(shortText, "regulation");

    assertThat(response.chunkCount()).isEqualTo(1);
}
	
	@Test
	void rejectsBrokenPdfAsInvalidDocument() {
		MockMultipartFile brokenPdf = new MockMultipartFile(
				"file", "a.pdf", "application/pdf", "hello".getBytes(StandardCharsets.UTF_8));

		assertInvalid(() -> service.ingest(brokenPdf, "regulation"));
		verify(vectorStore, never()).add(anyList());
	}

	@Test
	void rejectsUnknownCollectionWithoutTouchingVectorStore() {
		assertInvalid(() -> service.ingest(markdown("01_취업규칙.md"), "hr"));
	}

	@Test
	void rejectsUnsupportedExtension() {
		MockMultipartFile file = new MockMultipartFile("file", "규정.docx", "application/octet-stream", new byte[] {1});
		assertInvalid(() -> service.ingest(file, "regulation"));
	}

	@Test
	void rejectsEmptyAndOversizedFiles() {
		assertInvalid(() -> service.ingest(new MockMultipartFile("file", "a.md", "text/markdown", new byte[0]), "welfare"));
		byte[] big = new byte[(int) DocumentIngestService.MAX_FILE_SIZE + 1];
		assertInvalid(() -> service.ingest(new MockMultipartFile("file", "a.md", "text/markdown", big), "welfare"));
	}

	@Test
	void usesFileNameWithoutPath() {
		DocumentIngestResponse response = service.ingest(markdown("../../etc/03_복리후생안내.md"), "welfare");
		assertThat(response.source()).isEqualTo("03_복리후생안내.md");
	}

	@Test
	void wrapsStoreFailure() {
		doThrow(new RuntimeException("embedding failed")).when(vectorStore).add(anyList());

		assertThatThrownBy(() -> service.ingest(markdown("01_취업규칙.md"), "regulation"))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException) e).getErrorCode())
				.isEqualTo(ErrorCode.DOCUMENT_INGEST_FAILED);
	}

	@SuppressWarnings("unchecked")
	private static Consumer<String> mockLock() {
		return mock(Consumer.class);
	}

	private void assertInvalid(Runnable call) {
		assertThatThrownBy(call::run)
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException) e).getErrorCode())
				.isEqualTo(ErrorCode.INVALID_DOCUMENT);
		verify(vectorStore, never()).delete(any(Filter.Expression.class));
		verify(vectorStore, never()).add(anyList());
	}

	private static MockMultipartFile markdown(String name) {
		return new MockMultipartFile("file", name, "text/markdown", CONTENT.getBytes(StandardCharsets.UTF_8));
	}
}
