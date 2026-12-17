package com.workhelper.ai.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.util.StringUtils;

class SectionTextSplitter {

	private static final String DOC_TITLE = "# ";
	private static final String SECTION = "## ";
	private static final String FAQ_QUESTION = "**Q.";
	private static final String PATH_SEPARATOR = " > ";

	private final int maxChars;

	SectionTextSplitter(int maxChars) {
		if (maxChars < 100) {
			throw new IllegalArgumentException("maxChars는 100 이상이어야 합니다: " + maxChars);
		}
		this.maxChars = maxChars;
	}

	List<String> split(String text) {
		if (!StringUtils.hasText(text)) {
			return List.of();
		}
		List<String> lines = text.replace("\r\n", "\n").replace('\r', '\n').lines().toList();
		boolean hasSections = lines.stream().anyMatch(line -> line.startsWith(SECTION));
		List<String> chunks = new ArrayList<>();
		if (hasSections) {
			splitSections(lines, chunks);
		}
		else {
			pack(paragraphs(lines), "", chunks);
		}
		return chunks;
	}

	private void splitSections(List<String> lines, List<String> chunks) {
		String docTitle = null;
		String heading = null;
		List<String> body = new ArrayList<>();
		for (String line : lines) {
			if (docTitle == null && heading == null && line.startsWith(DOC_TITLE)) {
				docTitle = line.substring(DOC_TITLE.length()).trim();
			}
			else if (line.startsWith(SECTION)) {
				flushSection(docTitle, heading, body, chunks);
				heading = line.substring(SECTION.length()).trim();
				body = new ArrayList<>();
			}
			else {
				body.add(line);
			}
		}
		flushSection(docTitle, heading, body, chunks);
	}

	private void flushSection(String docTitle, String heading, List<String> body, List<String> chunks) {
		String label = (heading == null) ? "문서 정보" : heading;
		String prefix = prefix(docTitle, label);
		if (body.stream().noneMatch(StringUtils::hasText)) {
			if (heading != null) {
				chunks.add(prefix.strip());
			}
			return;
		}

		if (body.stream().anyMatch(line -> line.startsWith(FAQ_QUESTION))) {
			for (List<String> question : faqQuestions(body)) {
				pack(List.of(join(question)), prefix, chunks);
			}
		}
		else {
			pack(paragraphs(body), prefix, chunks);
		}
	}

	private String prefix(String docTitle, String label) {
		int maxPath = maxChars / 4 - 3;
		if (docTitle == null) {
			return "[" + shorten(label, maxPath) + "]\n";
		}
		int pathBudget = maxPath - PATH_SEPARATOR.length();
		String doc = shorten(docTitle, Math.max(pathBudget - label.length(), pathBudget / 3));
		String section = shorten(label, pathBudget - doc.length());
		return "[" + doc + PATH_SEPARATOR + section + "]\n";
	}

	private static String shorten(String text, int max) {
		if (text.length() <= max) {
			return text;
		}
		return text.substring(0, safeEnd(text, max - 1)) + "…";
	}

	private static int safeEnd(String text, int end) {
		return Character.isHighSurrogate(text.charAt(end - 1)) ? end - 1 : end;
	}

	private static List<List<String>> faqQuestions(List<String> body) {
		List<List<String>> questions = new ArrayList<>();
		List<String> current = new ArrayList<>();
		for (String line : body) {
			if (line.startsWith(FAQ_QUESTION) && current.stream().anyMatch(StringUtils::hasText)) {
				questions.add(current);
				current = new ArrayList<>();
			}
			current.add(line);
		}
		if (current.stream().anyMatch(StringUtils::hasText)) {
			questions.add(current);
		}
		return questions;
	}

	private static List<String> paragraphs(List<String> lines) {
		List<String> paragraphs = new ArrayList<>();
		List<String> current = new ArrayList<>();
		for (String line : lines) {
			if (line.isBlank()) {
				if (!current.isEmpty()) {
					paragraphs.add(join(current));
					current = new ArrayList<>();
				}
			}
			else {
				current.add(line);
			}
		}
		if (!current.isEmpty()) {
			paragraphs.add(join(current));
		}
		return paragraphs;
	}

	private void pack(List<String> paragraphs, String prefix, List<String> chunks) {
		int limit = maxChars - prefix.length();
		StringBuilder current = new StringBuilder();
		for (String paragraph : paragraphs) {
			for (String piece : fit(paragraph, limit)) {
				if (current.length() > 0 && current.length() + 2 + piece.length() > limit) {
					chunks.add(prefix + current);
					current.setLength(0);
				}
				if (current.length() > 0) {
					current.append("\n\n");
				}
				current.append(piece);
			}
		}
		if (StringUtils.hasText(current)) {
			chunks.add(prefix + current);
		}
	}

	private static List<String> fit(String paragraph, int limit) {
		String trimmed = paragraph.strip();
		if (trimmed.length() <= limit) {
			return trimmed.isEmpty() ? List.of() : List.of(trimmed);
		}
		List<String> pieces = new ArrayList<>();
		StringBuilder current = new StringBuilder();
		for (String line : trimmed.lines().toList()) {
			for (String part : hardSplit(line, limit)) {
				if (current.length() > 0 && current.length() + 1 + part.length() > limit) {
					pieces.add(current.toString());
					current.setLength(0);
				}
				if (current.length() > 0) {
					current.append('\n');
				}
				current.append(part);
			}
		}
		if (current.length() > 0) {
			pieces.add(current.toString());
		}
		return pieces;
	}

	private static List<String> hardSplit(String line, int limit) {
		List<String> parts = new ArrayList<>();
		int start = 0;
		while (line.length() - start > limit) {
			int end = safeEnd(line, start + limit);
			parts.add(line.substring(start, end));
			start = end;
		}
		parts.add(line.substring(start));
		return parts;
	}

	private static String join(List<String> lines) {
		return String.join("\n", lines).strip();
	}
}
