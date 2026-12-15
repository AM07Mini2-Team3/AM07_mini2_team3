package com.workhelper.config;

import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.vectorstore.pgvector.PgVectorStore;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.jdbc.autoconfigure.DataSourceProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;

@Configuration
public class DataSourceConfig {

    // MariaDB 연결 설정
    @Bean
    @Primary
    @ConfigurationProperties("spring.datasource")
    public DataSourceProperties dataSourceProperties() {
        return new DataSourceProperties();
    }

    // MariaDB DataSource (JPA에서 사용)
    @Bean
    @Primary
    public DataSource dataSource(
            @Qualifier("dataSourceProperties")
            DataSourceProperties properties
    ) {
        return properties.initializeDataSourceBuilder().build();
    }

    // PostgreSQL 연결 설정
    @Bean
    @ConfigurationProperties("vector.datasource")
    public DataSourceProperties vectorDataSourceProperties() {
        return new DataSourceProperties();
    }

    // PostgreSQL DataSource (pgvector에서 사용)
    @Bean
    public DataSource vectorDataSource(
            @Qualifier("vectorDataSourceProperties")
            DataSourceProperties properties
    ) {
        return properties.initializeDataSourceBuilder().build();
    }

    // AI 벡터 저장소 설정
    @Bean
    public PgVectorStore pgVectorStore(
            @Qualifier("vectorDataSource") DataSource dataSource,
            EmbeddingModel embeddingModel
    ) {
        return PgVectorStore.builder(
                        new JdbcTemplate(dataSource),
                        embeddingModel
                )
                .dimensions(1536)
                .distanceType(PgVectorStore.PgDistanceType.COSINE_DISTANCE)
                .indexType(PgVectorStore.PgIndexType.HNSW)
                .initializeSchema(true)
                .build();
    }
}