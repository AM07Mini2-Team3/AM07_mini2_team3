package com.workhelper.ai.service;

import com.workhelper.ai.tool.MyWorkTools;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import com.workhelper.exception.BusinessException;
import com.workhelper.exception.ErrorCode;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.util.Arrays;

import java.util.Map;

@Service
public class ChatService {

    private static final Logger log =
            LoggerFactory.getLogger(ChatService.class);
    private static final int MAX_QUESTION_LENGTH = 500;

    private final ChatClient chatClient;
    private final MyWorkTools myWorkTools;

    public ChatService(
            @Qualifier("workHelperChatClient") ChatClient chatClient,
            MyWorkTools myWorkTools
    ) {
        this.chatClient = chatClient;
        this.myWorkTools = myWorkTools;
    }

    public String ask(Long employeeId, String question) {

        validate(question);

        if (employeeId == null || employeeId <= 0) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }

        String answer;

        try {
            answer = chatClient.prompt()
                    .user(question)
                    .tools(myWorkTools)
                    .toolContext(Map.of("employeeId", employeeId))
                    .call()
                    .content();
        } catch (RuntimeException exception) {

            log.error(
                    "AI 호출 실패: type={}, stackTrace={}",
                    exception.getClass().getName(),
                    Arrays.toString(exception.getStackTrace())
            );

            throw new BusinessException(ErrorCode.AI_ERROR);
        }

        if (answer == null || answer.isBlank()) {
            throw new BusinessException(ErrorCode.AI_ERROR);
        }

        return answer;
    }

    // 컨트롤러가 호출 한도를 차감하기 전에 호출해, 잘못된 질문이 공유 예산을 쓰지 않게 합니다.
    public void validate(String question) {

        if (question == null || question.isBlank()) {
            throw new BusinessException(
                    ErrorCode.INVALID_CHAT_INPUT,
                    "질문을 입력해 주세요."
            );
        }

        if (question.length() > MAX_QUESTION_LENGTH) {
            throw new BusinessException(
                    ErrorCode.INVALID_CHAT_INPUT,
                    "질문은 최대 500자까지 입력할 수 있습니다."
            );
        }
    }
}