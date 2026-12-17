package com.workhelper.config;

import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.List;

import javax.sql.DataSource;

import jakarta.annotation.PostConstruct;

import org.springframework.core.env.Environment;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.jdbc.autoconfigure.DataSourceProperties;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;

import com.zaxxer.hikari.HikariDataSource;

/** MariaDB와 pgvector를 위한 데이터소스 및 JDBC 템플릿을 구성합니다. */
@Configuration(proxyBeanMethods = false)
public class DataSourceConfig {

	private final Environment env;

	public DataSourceConfig(Environment env) {
		this.env = env;
	}

	// 두 데이터소스가 생성되기 전에 demo 연결 대상과 키를 검사한다.
	@PostConstruct
	void validateDemo() throws SQLException {
		if (!env.matchesProfiles("demo")) {
			return;
		}

		String jwt = env.getRequiredProperty("DEMO_JWT_SECRET");
		String hmac = env.getRequiredProperty("DEMO_SIGNUP_HMAC_SECRET");
		if (!jwt.matches("[0-9a-fA-F]{64}") || !hmac.matches("[0-9a-fA-F]{64}")
				|| jwt.equalsIgnoreCase(hmac)
				|| !jwt.equals(env.getProperty("jwt.secret"))
				|| !hmac.equals(env.getProperty("app.signup.hmac-secret"))) {
			throw new IllegalStateException("시연용 JWT와 HMAC 키를 서로 다른 64자리 16진수로 설정하세요.");
		}
		for (String key : List.of("JWT_SECRET", "SIGNUP_HMAC_SECRET")) {
			String developmentKey = env.getProperty(key);
			if (jwt.equalsIgnoreCase(developmentKey) || hmac.equalsIgnoreCase(developmentKey)) {
				throw new IllegalStateException("시연용 키는 개발용 키와 달라야 합니다.");
			}
		}

		// Flyway가 별도 URL을 쓰거나 풀이 검사한 URL을 덮어쓰지 않도록 한다.
		for (String key : List.of("spring.flyway.url", "spring.flyway.user",
				"spring.flyway.schemas", "spring.flyway.default-schema",
				"spring.datasource.hikari.jdbc-url", "app.datasource.vector.hikari.jdbc-url",
				"spring.datasource.hikari.catalog", "app.datasource.vector.hikari.catalog",
				"spring.datasource.hikari.connection-init-sql", "app.datasource.vector.hikari.connection-init-sql")) {
			if (env.containsProperty(key)) {
				throw new IllegalStateException("demo에서는 별도 연결 설정을 제거하세요. " + key);
			}
		}

		checkDatabase("spring.datasource", "mariadb", "workhelper_demo", "SELECT DATABASE()");
		checkDatabase("app.datasource.vector", "postgresql", "workhelper_vector_demo", "SELECT current_database()");
	}

	private void checkDatabase(String prefix, String driver, String expected, String query) throws SQLException {
		String url = env.getRequiredProperty(prefix + ".url");
		String pattern = "jdbc:" + driver + "://(localhost|127[.]0[.]0[.]1):[0-9]{1,5}/" + expected;
		if (!url.matches(pattern)) {
			throw new IllegalStateException(prefix + ".url에 로컬 시연 DB를 지정하세요. " + expected);
		}
		try (var connection = DriverManager.getConnection(url, env.getRequiredProperty(prefix + ".username"),
				env.getRequiredProperty(prefix + ".password"));
				var statement = connection.createStatement();
				var result = statement.executeQuery(query)) {
			if (!result.next() || !expected.equals(result.getString(1))) {
				throw new IllegalStateException("실제 연결된 DB가 시연 DB와 다릅니다. " + expected);
			}
		}
	}

	@Bean
	@Primary
	@ConfigurationProperties("spring.datasource")
	public DataSourceProperties mariaDbDataSourceProperties() {
		return new DataSourceProperties();
	}

	@Bean
	@Primary
	@ConfigurationProperties("spring.datasource.hikari")
	public HikariDataSource dataSource(
			@Qualifier("mariaDbDataSourceProperties") DataSourceProperties properties) {
		return properties.initializeDataSourceBuilder()
				.type(HikariDataSource.class)
				.build();
	}

	@Bean
	@ConfigurationProperties("app.datasource.vector")
	public DataSourceProperties vectorDataSourceProperties() {
		return new DataSourceProperties();
	}

	@Bean
	@ConfigurationProperties("app.datasource.vector.hikari")
	public HikariDataSource vectorDataSource(
			@Qualifier("vectorDataSourceProperties") DataSourceProperties properties) {
		return properties.initializeDataSourceBuilder()
				.type(HikariDataSource.class)
				.build();
	}

	@Bean
	@Primary
	public JdbcTemplate jdbcTemplate(@Qualifier("dataSource") DataSource dataSource) {
		return new JdbcTemplate(dataSource);
	}

	@Bean
	public JdbcTemplate vectorJdbcTemplate(@Qualifier("vectorDataSource") DataSource dataSource) {
		return new JdbcTemplate(dataSource);
	}
}
