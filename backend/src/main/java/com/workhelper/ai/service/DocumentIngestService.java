package com.workhelper.ai.service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;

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
import com.workhelper.ai.dto.DocumentSummary;
import com.workhelper.ai.repository.DocumentRevisionRepository;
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
	private final DocumentRevisionRepository revisions;
	private final TransactionOperations vectorTransaction;
	private final SectionTextSplitter splitter;
	private final Consumer<String> documentLock;

	@Autowired
	public DocumentIngestService(VectorStore vectorStore,
			@Qualifier("vectorDataSource") DataSource vectorDataSource,
			DocumentRevisionRepository revisions,
			@Value("${rag.chunk-max-chars:1200}") int maxChunkChars) {
		this(vectorStore, new TransactionTemplate(new DataSourceTransactionManager(vectorDataSource)),
				advisoryLock(new JdbcTemplate(vectorDataSource)), maxChunkChars, revisions);
	}

	DocumentIngestService(VectorStore vectorStore, TransactionOperations vectorTransaction,
			Consumer<String> documentLock, int maxChunkChars, DocumentRevisionRepository revisions) {
		this.revisions = revisions;
		this.vectorStore = vectorStore;
		this.vectorTransaction = vectorTransaction;
		this.documentLock = documentLock;
		this.splitter = new SectionTextSplitter(maxChunkChars);
	}

	private static Consumer<String> advisoryLock(JdbcTemplate jdbcTemplate) {
		return key -> jdbcTemplate.query("SELECT pg_advisory_xact_lock(hashtext(?))", rs -> null, key);
	}

	public DocumentIngestResponse ingest(MultipartFile file, String collection) {
		return replace(file, collection, null);
	}

	public static final class VersionConflict extends BusinessException {
		private static final long serialVersionUID = 1L;

		public VersionConflict() {
			super(ErrorCode.DOCUMENT_CHANGED, "문서가 변경되거나 삭제되었습니다. 최신 상태를 확인한 뒤 등록하세요.");
		}
	}

	public DocumentIngestResponse ingestIfCurrent(MultipartFile file, String collection, String expected) {
		if (!StringUtils.hasText(expected)) {
			throw new BusinessException(ErrorCode.INVALID_DOCUMENT);
		}
		return replace(file, collection, expected);
	}

	private String initialRevision(DocumentKey key) {
		String current;
		try {
			current = revisions.revision(key.collection(), key.source());
		}
		catch (org.springframework.dao.DataAccessException e) {
			log.error("문서 등록 전 버전 조회 실패: collection={}, source={}", key.collection(), key.source(), e);
			throw new BusinessException(ErrorCode.DOCUMENT_INGEST_FAILED);
		}
		if (!StringUtils.hasText(current)) {
			throw new BusinessException(ErrorCode.DOCUMENT_INGEST_FAILED);
		}
		// 삭제 후에는 관리자가 삭제 버전을 확인한 /checked 요청만 허용한다.
		if (isDeletedRevision(current)) {
			throw new VersionConflict();
		}
		return current;
	}

	private DocumentIngestResponse replace(MultipartFile file, String collection, String expected) {
		if (file == null || file.isEmpty() || file.getSize() > MAX_FILE_SIZE) {
			throw new BusinessException(ErrorCode.INVALID_DOCUMENT);
		}
		DocumentKey key = normalizeKey(collection, file.getOriginalFilename());
		String normalizedCollection = key.collection();
		String source = key.source();
		String extension = StringUtils.getFilenameExtension(source).toLowerCase(Locale.ROOT);

		// 버전 없는 등록과 자동 적재도 파일을 읽기 전에 기준 버전을 확보한다.
		String baseline = expected != null ? expected : initialRevision(key);

		List<Document> chunks = toChunks(read(file, source, extension), source, normalizedCollection);
		if (chunks.isEmpty()) {
			throw new BusinessException(ErrorCode.INVALID_DOCUMENT);
		}

		try {
			vectorTransaction.executeWithoutResult(status -> {
				documentLock.accept(normalizedCollection + "/" + source);
				if (!baseline.equals(revisions.revision(normalizedCollection, source))) {
					throw new VersionConflict();
				}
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

	public List<DocumentSummary> listDocuments() {
		return revisions.findAll();
	}

	public String revision(String collection, String source) {
		DocumentKey key = normalizeKey(collection, source);
		return revisions.revision(key.collection(), key.source());
	}

	public static boolean isDeletedRevision(String revision) {
		return revision != null && revision.startsWith("deleted:");
	}

	public DocumentKey deleteDocument(String collection, String source, String expected) {
		DocumentKey key = normalizeKey(collection, source);
		// 삭제 시 경로가 다른 파일의 이름으로 축약되는 것을 허용하지 않는다.
		if (!key.source().equals(Normalizer.normalize(source.trim(), Normalizer.Form.NFC))
				|| expected == null || !expected.matches(
						"none|[0-9a-f]{64}|deleted:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}")) {
			throw new BusinessException(ErrorCode.INVALID_DOCUMENT);
		}

		try {
			vectorTransaction.executeWithoutResult(status -> {
				// 업로드와 같은 키로 잠근 뒤 최신 버전을 확인한다.
				documentLock.accept(key.collection() + "/" + key.source());
				String current = revisions.revision(key.collection(), key.source());
				if ("none".equals(current) || isDeletedRevision(current)) {
					throw new BusinessException(ErrorCode.DOCUMENT_NOT_FOUND);
				}
				if (!expected.equals(current)) {
					throw new BusinessException(ErrorCode.DOCUMENT_CHANGED);
				}
				vectorStore.delete(sameDocument(key.collection(), key.source()));
				// 청크 삭제와 새 삭제 버전을 함께 커밋한다. 이전의 none 요청은 재사용할 수 없다.
				revisions.markDeleted(key.collection(), key.source());
				if (!isDeletedRevision(revisions.revision(key.collection(), key.source()))) {
					throw new BusinessException(ErrorCode.DOCUMENT_DELETE_FAILED);
				}
			});
		}
		catch (BusinessException e) {
			throw e;
		}
		catch (RuntimeException e) {
			log.error("문서 삭제 실패: collection={}, source={}", key.collection(), key.source(), e);
			throw new BusinessException(ErrorCode.DOCUMENT_DELETE_FAILED);
		}
		log.info("문서 삭제: collection={}, source={}", key.collection(), key.source());
		return key;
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
