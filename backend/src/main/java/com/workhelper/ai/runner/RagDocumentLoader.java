package com.workhelper.ai.runner;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.text.Normalizer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.core.io.support.ResourcePatternResolver;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import com.workhelper.ai.dto.DocumentIngestResponse;
import com.workhelper.ai.service.DocumentIngestService;

// 로컬 개발용: 앱이 시작될 때 resources/docs/*.md 문서를 pgvector에 적재합니다.
// rag.load-docs-on-startup=true(환경변수 RAG_LOAD_DOCS_ON_STARTUP=true)일 때만 빈이 등록되고, 기본은 꺼져 있습니다.
@Component
@ConditionalOnProperty(name = "rag.load-docs-on-startup", havingValue = "true")
public class RagDocumentLoader implements ApplicationRunner {

	static final String DOCS_PATTERN = "classpath:docs/*.md";

	private static final Logger log = LoggerFactory.getLogger(RagDocumentLoader.class);

	private final DocumentIngestService documentIngestService;
	private final ResourcePatternResolver resolver;

	// 생성자가 두 개라 Spring이 쓸 생성자를 지정합니다. 아래 생성자는 테스트용입니다.
	@Autowired
	public RagDocumentLoader(DocumentIngestService documentIngestService) {
		this(documentIngestService, new PathMatchingResourcePatternResolver());
	}

	RagDocumentLoader(DocumentIngestService documentIngestService, ResourcePatternResolver resolver) {
		this.documentIngestService = documentIngestService;
		this.resolver = resolver;
	}

	@Override
	public void run(ApplicationArguments args) {
		Resource[] docs;
		try {
			docs = resolver.getResources(DOCS_PATTERN);
		}
		catch (IOException e) {
			log.warn("RAG 문서 목록을 읽지 못했습니다: {}", DOCS_PATTERN, e);
			return;
		}

		// 같은 문서는 DocumentIngestService가 기존 청크를 교체하므로 재시작해도 중복되지 않습니다.
		int loaded = 0;
		for (Resource doc : docs) {
			// macOS에서 만든 jar는 한글 파일명이 NFD일 수 있어 NFC로 맞춥니다.
			String name = Normalizer.normalize(String.valueOf(doc.getFilename()), Normalizer.Form.NFC);
			String collection = collectionOf(name);
			try {
				DocumentIngestResponse response = documentIngestService.ingest(
						new BundledDocument(name, doc.getContentAsByteArray()), collection);
				log.info("RAG 문서 자동 적재: {} ({}) → 청크 {}개", response.source(), response.collection(),
						response.chunkCount());
				loaded++;
			}
			catch (DocumentIngestService.VersionConflict e) {
				log.info("삭제되거나 변경된 문서 자동 적재 건너뜀: {} ({})", name, collection);
			}
			// 한 문서가 실패해도(예: OpenAI 키 없음) 앱 시작을 막지 않고 다음 문서를 적재합니다.
			catch (IOException | RuntimeException e) {
				log.warn("RAG 문서 자동 적재 실패: {} ({})", name, collection, e);
			}
		}
		log.info("RAG 문서 자동 적재 완료: {} / {}", loaded, docs.length);
	}

	// 복리후생 안내만 welfare, 취업규칙·비품관리규정은 regulation 컬렉션입니다.
	static String collectionOf(String fileName) {
		return fileName.contains("복리후생") ? "welfare" : "regulation";
	}

	// DocumentIngestService가 MultipartFile을 받기 때문에, 클래스패스 문서를 업로드 파일처럼 감쌉니다.
	// MockMultipartFile은 테스트 전용 라이브러리라 운영 코드에서 쓸 수 없습니다.
	record BundledDocument(String fileName, byte[] content) implements MultipartFile {

		@Override
		public String getName() {
			return "file";
		}

		@Override
		public String getOriginalFilename() {
			return fileName;
		}

		@Override
		public String getContentType() {
			return "text/markdown";
		}

		@Override
		public boolean isEmpty() {
			return content.length == 0;
		}

		@Override
		public long getSize() {
			return content.length;
		}

		@Override
		public byte[] getBytes() {
			return content.clone();
		}

		@Override
		public InputStream getInputStream() {
			return new ByteArrayInputStream(content);
		}

		@Override
		public void transferTo(File dest) throws IOException {
			Files.write(dest.toPath(), content);
		}
	}
}
