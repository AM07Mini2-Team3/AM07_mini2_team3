package com.workhelper.ai.controller;

import com.workhelper.ai.dto.DocumentSummary;
import com.workhelper.ai.service.DocumentIngestService;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.security.*;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({DocumentController.class, DocumentRevisionController.class})
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
class DocumentManagementTest {
    private static final String URL = "/api/admin/documents";
    private static final String VERSION = "a".repeat(64);

    @Autowired MockMvc mvc;
    @MockitoBean DocumentIngestService service;
    @MockitoBean JwtTokenProvider jwt;
    @MockitoBean EmployeeRepository employees;

    @Test
    @WithMockUser(roles = "ADMIN")
    void legacyUploadReturnsConflictWhenDocumentChanged() throws Exception {
        when(service.ingest(any(), eq("regulation"))).thenThrow(new DocumentIngestService.VersionConflict());
        mvc.perform(multipart(URL).file("file", new byte[]{1}).param("collection", "regulation"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error.code").value("DOCUMENT_CHANGED"));
    }

    @Test
    void anonymousRequestsReturn401() throws Exception {
        mvc.perform(get(URL)).andExpect(status().isUnauthorized());
        mvc.perform(delete(URL)).andExpect(status().isUnauthorized());
        verifyNoInteractions(service);
    }

    @Test
    @WithMockUser(roles = "EMPLOYEE")
    void employeesCannotReadOrDeleteDocuments() throws Exception {
        mvc.perform(get(URL)).andExpect(status().isForbidden());
        mvc.perform(delete(URL)).andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void returnsOnlyDocumentMetadataAndHandlesEmptyList() throws Exception {
        when(service.listDocuments()).thenReturn(List.of(
                new DocumentSummary("welfare", "복지.md", 3, VERSION))).thenReturn(List.of());
        mvc.perform(get(URL)).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.data[0].source").value("복지.md"))
                .andExpect(jsonPath("$.data[0].collection").value("welfare"))
                .andExpect(jsonPath("$.data[0].chunkCount").value(3))
                .andExpect(jsonPath("$.data[0].revision").value(VERSION))
                .andExpect(jsonPath("$.data[0].content").doesNotExist())
                .andExpect(jsonPath("$.data[0].embedding").doesNotExist());
        mvc.perform(get(URL)).andExpect(status().isOk()).andExpect(jsonPath("$.data").isEmpty());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void validatesDeleteAndReturnsVersionErrors() throws Exception {
        mvc.perform(delete(URL).param("collection", "regulation").param("source", "a.md"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error.code").value("INVALID_DOCUMENT"));
        verifyNoInteractions(service);
        when(service.deleteDocument("regulation", "a.md", VERSION))
                .thenThrow(new BusinessException(ErrorCode.DOCUMENT_CHANGED))
                .thenReturn(new DocumentIngestService.DocumentKey("regulation", "a.md"))
                .thenThrow(new BusinessException(ErrorCode.DOCUMENT_NOT_FOUND));
        for (int statusCode : new int[]{409, 200, 404}) {
            mvc.perform(delete(URL).param("collection", "regulation")
                    .param("source", "a.md").param("revision", VERSION))
                    .andExpect(status().is(statusCode));
        }
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void handlesCommonMvcErrors() throws Exception {
        mvc.perform(put(URL)).andExpect(status().isMethodNotAllowed())
                .andExpect(header().exists("Allow")).andExpect(jsonPath("$.error.code").value("METHOD_NOT_ALLOWED"));
        mvc.perform(get(URL + "/unknown")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
        mvc.perform(get(URL + "/revision")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("INVALID_DOCUMENT"));
    }
}
