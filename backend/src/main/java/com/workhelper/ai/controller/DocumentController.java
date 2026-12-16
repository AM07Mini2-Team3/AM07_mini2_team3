package com.workhelper.ai.controller;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.workhelper.ai.dto.DocumentIngestResponse;
import com.workhelper.ai.service.DocumentIngestService;

@RestController
@RequestMapping("/api/admin/documents")
public class DocumentController {

	private final DocumentIngestService documentIngestService;

	public DocumentController(DocumentIngestService documentIngestService) {
		this.documentIngestService = documentIngestService;
	}

	@PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<DocumentIngestResponse> upload(
			@RequestParam("file") MultipartFile file,
			@RequestParam("collection") String collection) {
		return ResponseEntity.ok(documentIngestService.ingest(file, collection));
	}
}
