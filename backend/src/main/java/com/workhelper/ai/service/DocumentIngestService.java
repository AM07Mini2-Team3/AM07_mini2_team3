package com.workhelper.ai.service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;
import java.util.function.BiPredicate;

import javax.sql.DataSource;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.document.DocumentReader;
import org.springframework.ai.reader.TextReader;
import org.springframework.ai.reader.pdf.PagePdfDocumentReader;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.Filter;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionOperations;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.workhelper.ai.dto.DocumentIngestResponse;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;

@Service
public class DocumentIngestService {

	public static final String METADATA_COLLECTION = "collection";
	public static final String METADATA_SOURCE = "source";

	static final long MAX_FILE_SIZE = 5L * 1024 * 1024;
	static final Set<String> COLLECTIONS = Set.of("regulation", "welfare");
	private static final Set<String> TEXT_EXTENSIONS = Set.of("md", "txt");
	private static final String PDF_EXTENSION = "pdf";

	private static final Logger log = LoggerFactory.getLogger(DocumentIngestService.class);

	private final VectorStore vectorStore;
	private final TransactionOperations vectorTransaction;
	private final SectionTextSplitter splitter;
	private final Consumer<String> documentLock;

	@Autowired
	public DocumentIngestService(VectorStore vectorStore,
			@Qualifier("vectorDataSource") DataSource vectorDataSource,
			@Value("${rag.chunk-max-chars:1200}") int maxChunkChars) {
		this(vectorStore, new TransactionTemplate(new DataSourceTransactionManager(vectorDataSource)),
				advisoryLock(new JdbcTemplate(vectorDataSource)), maxChunkChars);
	}

	DocumentIngestService(VectorStore vectorStore, TransactionOperations vectorTransaction,
			Consumer<String> documentLock, int maxChunkChars) {
		this.vectorStore = vectorStore;
		this.vectorTransaction = vectorTransaction;
		this.documentLock = documentLock;
		this.splitter = new SectionTextSplitter(maxChunkChars);
	}

	private static Consumer<String> advisoryLock(JdbcTemplate jdbcTemplate) {
		return key -> jdbcTemplate.query("SELECT pg_advisory_xact_lock(hashtext(?))", rs -> null, key);
	}

	public DocumentIngestResponse ingest(MultipartFile file, String collection) {
		return ingestIfCurrent(file, collection, (category, name) -> true);
	}

	public static final class VersionConflict extends RuntimeException {
		private static final long serialVersionUID = 1L;
	}

	public DocumentIngestResponse ingestIfCurrent(MultipartFile file, String collection,
			BiPredicate<String, String> isCurrent) {
		if (file == null || file.isEmpty() || file.getSize() > MAX_FILE_SIZE) {
			throw new BusinessException(ErrorCode.INVALID_DOCUMENT);
		}
		DocumentKey key = normalizeKey(collection, file.getOriginalFilename());
		String normalizedCollection = key.collection();
		String source = key.source();
		String extension = StringUtils.getFilenameExtension(source).toLowerCase(Locale.ROOT);

		List<Document> chunks = toChunks(read(file, source, extension), source, normalizedCollection);
		if (chunks.isEmpty()) {
			throw new BusinessException(ErrorCode.INVALID_DOCUMENT);
		}

		try {
			vectorTransaction.executeWithoutResult(status -> {
				documentLock.accept(normalizedCollection + "/" + source);
				if (!isCurrent.test(normalizedCollection, source)) throw new VersionConflict();
				vectorStore.delete(sameDocument(normalizedCollection, source));
				vectorStore.add(chunks);
			});
		}
		catch (VersionConflict e) {
			throw e;
		}
		catch (RuntimeException e) {
			log.error("문서 적재 실패: collection={}, source={}", normalizedCollection, source, e);
			throw new BusinessException(ErrorCode.DOCUMENT_INGEST_FAILED);
		}

		log.info("문서 적재 완료: collection={}, source={}, chunks={}", normalizedCollection, source, chunks.size());
		return new DocumentIngestResponse(source, normalizedCollection, chunks.size());
	}

	public record DocumentKey(String collection, String source) {}

	// 조회, 잠금, 저장에서 같은 분류와 파일명을 사용한다.
	public DocumentKey normalizeKey(String collection, String source) {
		String value = collection == null ? "" : collection.trim().toLowerCase(Locale.ROOT);
		if (!COLLECTIONS.contains(value) || !StringUtils.hasText(source)) {
			throw new BusinessException(ErrorCode.INVALID_DOCUMENT);
		}
		String filename = StringUtils.getFilename(StringUtils.cleanPath(source));
		if (!StringUtils.hasText(filename)) {
			throw new BusinessException(ErrorCode.INVALID_DOCUMENT);
		}
		String name = Normalizer.normalize(filename.trim(), Normalizer.Form.NFC);
		String extension = StringUtils.getFilenameExtension(name);
		if (!StringUtils.hasText(name) || name.contains("'") || name.contains("\"") || extension == null) {
			throw new BusinessException(ErrorCode.INVALID_DOCUMENT);
		}
		String lower = extension.toLowerCase(Locale.ROOT);
		if (!TEXT_EXTENSIONS.contains(lower) && !PDF_EXTENSION.equals(lower)) {
			throw new BusinessException(ErrorCode.INVALID_DOCUMENT);
		}
		return new DocumentKey(value, name);
	}

	private List<Document> read(MultipartFile file, String source, String extension) {
		Resource resource;
		try {
			resource = new NamedByteArrayResource(file.getBytes(), source);
		}
		catch (IOException e) {
			throw new BusinessException(ErrorCode.INVALID_DOCUMENT);
		}

		try {
			DocumentReader reader;
			if (PDF_EXTENSION.equals(extension)) {
				reader = new PagePdfDocumentReader(resource);
			}
			else {
				TextReader textReader = new TextReader(resource);
				textReader.setCharset(StandardCharsets.UTF_8);
				reader = textReader;
			}
			return reader.get();
		}
		catch (RuntimeException e) {
			log.warn("문서를 읽지 못했습니다: source={}", source, e);
			throw new BusinessException(ErrorCode.INVALID_DOCUMENT);
		}
	}

	private List<Document> toChunks(List<Document> documents, String source, String collection) {
		return documents.stream()
				.flatMap(document -> splitter.split(document.getText()).stream())
				.map(chunk -> new Document(
						"출처: " + source + "\n" + chunk,
						Map.of(METADATA_COLLECTION, collection, METADATA_SOURCE, source)))
				.toList();
	}

	private Filter.Expression sameDocument(String collection, String source) {
		FilterExpressionBuilder b = new FilterExpressionBuilder();
		return b.and(b.eq(METADATA_COLLECTION, collection), b.eq(METADATA_SOURCE, source)).build();
	}

	private static final class NamedByteArrayResource extends ByteArrayResource {

		private final String filename;

		NamedByteArrayResource(byte[] bytes, String filename) {
			super(bytes);
			this.filename = filename;
		}

		@Override
		public String getFilename() {
			return filename;
		}
	}
}
