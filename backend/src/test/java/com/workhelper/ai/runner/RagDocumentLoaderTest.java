package com.workhelper.ai.runner;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.web.multipart.MultipartFile;

import com.workhelper.ai.dto.DocumentIngestResponse;
import com.workhelper.ai.service.DocumentIngestService;

class RagDocumentLoaderTest {

	// 실제 resources/docs의 문서 3종이 올바른 컬렉션으로 적재되는지 확인합니다.
	@Test
	void loadsBundledDocumentsIntoMatchingCollections() {
		DocumentIngestService service = mock(DocumentIngestService.class);
		when(service.ingest(any(), anyString())).thenAnswer(call -> new DocumentIngestResponse(
				call.<MultipartFile>getArgument(0).getOriginalFilename(), call.getArgument(1), 1));

		new RagDocumentLoader(service).run(new DefaultApplicationArguments());

		verify(service, times(3)).ingest(any(), anyString());
		verify(service).ingest(argThat(file -> file.getOriginalFilename().startsWith("01_") && !file.isEmpty()),
				eq("regulation"));
		verify(service).ingest(argThat(file -> file.getOriginalFilename().startsWith("02_")), eq("regulation"));
		verify(service).ingest(argThat(file -> file.getOriginalFilename().startsWith("03_")), eq("welfare"));
	}

	@Test
	void continuesWithoutRetryingDeletedDocument() {
		DocumentIngestService service = mock(DocumentIngestService.class);
		when(service.ingest(any(), anyString()))
				.thenThrow(new DocumentIngestService.VersionConflict())
				.thenReturn(new DocumentIngestResponse("02.md", "regulation", 1))
				.thenReturn(new DocumentIngestResponse("03.md", "welfare", 1));

		new RagDocumentLoader(service).run(new DefaultApplicationArguments());

		verify(service, times(3)).ingest(any(), anyString());
		verify(service).ingest(argThat(file -> file.getOriginalFilename().startsWith("01_")), eq("regulation"));
		verify(service).ingest(argThat(file -> file.getOriginalFilename().startsWith("02_")), eq("regulation"));
		verify(service).ingest(argThat(file -> file.getOriginalFilename().startsWith("03_")), eq("welfare"));
	}

	// 첫 문서 적재가 실패해도 나머지 두 문서는 적재를 시도해야 합니다.
	@Test
	void keepsLoadingWhenOneDocumentFails() {
		DocumentIngestService service = mock(DocumentIngestService.class);
		when(service.ingest(any(), anyString()))
				.thenThrow(new IllegalStateException("embedding failed"))
				.thenReturn(new DocumentIngestResponse("02.md", "regulation", 1))
				.thenReturn(new DocumentIngestResponse("03.md", "welfare", 1));

		new RagDocumentLoader(service).run(new DefaultApplicationArguments());

		verify(service, times(3)).ingest(any(), anyString());
	}

	// 설정이 없거나 false면 빈이 등록되지 않아 테스트·다른 팀원 환경에 영향이 없습니다.
	@Test
	void runsOnlyWhenEnabled() {
		ApplicationContextRunner context = new ApplicationContextRunner()
				.withBean(DocumentIngestService.class, () -> mock(DocumentIngestService.class))
				.withUserConfiguration(RagDocumentLoader.class);

		context.run(ctx -> assertThat(ctx).doesNotHaveBean(RagDocumentLoader.class));
		context.withPropertyValues("rag.load-docs-on-startup=false")
				.run(ctx -> assertThat(ctx).doesNotHaveBean(RagDocumentLoader.class));
		context.withPropertyValues("rag.load-docs-on-startup=true")
				.run(ctx -> assertThat(ctx).hasSingleBean(RagDocumentLoader.class));
	}

	@Test
	void picksWelfareCollectionOnlyForWelfareGuide() {
		assertThat(RagDocumentLoader.collectionOf("03_복리후생안내.md")).isEqualTo("welfare");
		assertThat(RagDocumentLoader.collectionOf("01_취업규칙.md")).isEqualTo("regulation");
		assertThat(RagDocumentLoader.collectionOf("02_비품관리규정.md")).isEqualTo("regulation");
	}
}
