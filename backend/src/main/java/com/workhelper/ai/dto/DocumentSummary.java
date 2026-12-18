package com.workhelper.ai.dto;

public record DocumentSummary(String collection, String source, long chunkCount, String revision) {}
