package com.workhelper.config;

import io.micrometer.observation.ObservationRegistry;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.vectorstore.observation.VectorStoreObservationConvention;
import org.springframework.ai.vectorstore.pgvector.PgVectorStore;
import org.springframework.ai.vectorstore.pgvector.autoconfigure.PgVectorStoreProperties;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

/** pgvector 전용 데이터소스를 사용하는 Spring AI 벡터 저장소를 구성합니다. */
@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(PgVectorStoreProperties.class)
public class PgVectorStoreConfig {

	@Bean
	public PgVectorStore pgVectorStore(
			@Qualifier("vectorJdbcTemplate") JdbcTemplate jdbcTemplate,
			EmbeddingModel embeddingModel,
			PgVectorStoreProperties properties,
			ObjectProvider<ObservationRegistry> observationRegistry,
			ObjectProvider<VectorStoreObservationConvention> observationConvention) {
		return PgVectorStore.builder(jdbcTemplate, embeddingModel)
				.schemaName(properties.getSchemaName())
				.idType(properties.getIdType())
				.vectorTableName(properties.getTableName())
				.vectorTableValidationsEnabled(properties.isSchemaValidation())
				.dimensions(properties.getDimensions())
				.distanceType(properties.getDistanceType())
				.removeExistingVectorStoreTable(properties.isRemoveExistingVectorStoreTable())
				.indexType(properties.getIndexType())
				.initializeSchema(properties.isInitializeSchema())
				.observationRegistry(observationRegistry.getIfUnique(ObservationRegistry::create))
				.customObservationConvention(observationConvention.getIfAvailable())
				.maxDocumentBatchSize(properties.getMaxDocumentBatchSize())
				.build();
	}
}
