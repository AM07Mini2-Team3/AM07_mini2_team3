package com.workhelper.ai.tool;

import com.workhelper.ai.dto.LeaveBalance;
import com.workhelper.ai.dto.LeaveRequestInfo;
import com.workhelper.ai.dto.SupplyRequestInfo;
import com.workhelper.entity.Employee;
import com.workhelper.repository.EmployeeRepository;
import com.workhelper.repository.LeaveRequestRepository;
import com.workhelper.repository.SupplyRequestRepository;
import org.springframework.ai.chat.model.ToolContext;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class MyWorkTools {

    private final EmployeeRepository employeeRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final SupplyRequestRepository supplyRequestRepository;

    public MyWorkTools(
            EmployeeRepository employeeRepository,
            LeaveRequestRepository leaveRequestRepository,
            SupplyRequestRepository supplyRequestRepository
    ) {
        this.employeeRepository = employeeRepository;
        this.leaveRequestRepository = leaveRequestRepository;
        this.supplyRequestRepository = supplyRequestRepository;
    }

    private Long getEmployeeId(ToolContext toolContext) {

        if (toolContext == null) {
            throw new IllegalArgumentException(
                    "사용자 인증 정보가 없습니다."
            );
        }

        Object value = toolContext.getContext().get("employeeId");

        if (!(value instanceof Long employeeId) || employeeId <= 0) {
            throw new IllegalArgumentException(
                    "로그인 사용자 정보가 올바르지 않습니다."
            );
        }

        return employeeId;
    }

    @Tool(description = "로그인한 본인의 전체 연차, 사용 연차, 잔여 연차를 조회합니다.")
    public LeaveBalance getMyLeaveBalance(ToolContext toolContext) {

        Long employeeId = getEmployeeId(toolContext);

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new IllegalStateException(
                        "직원 정보를 확인할 수 없습니다."
                ));

        return new LeaveBalance(
                employee.getTotalLeave(),
                employee.getUsedLeave(),
                employee.getRemainingLeave()
        );
    }

    @Tool(description =
            "로그인한 본인의 최근 휴가 신청 내역을 최대 5건 조회합니다. " +
                    "결과는 휴가 사용일이 아닌 신청 시각 기준 최신순으로 반환됩니다. " +
                    "목록의 첫 번째 항목이 가장 최근에 신청한 휴가입니다. " +
                    "가장 최근 신청의 상태를 질문받으면 첫 번째 항목의 휴가 종류, " +
                    "기간, 일수, 처리 상태를 기준으로 답변하세요. " +
                    "승인 대기, 승인, 반려, 취소 상태를 모두 포함하며 반려 사유도 확인할 수 있습니다."
    )
    public List<LeaveRequestInfo> getMyLeaveRequests(ToolContext toolContext) {

        Long employeeId = getEmployeeId(toolContext);

        return leaveRequestRepository
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(employeeId)
                .stream()
                .map(request -> new LeaveRequestInfo(
                        request.getId(),
                        request.getLeaveType().name(),
                        request.getStartDate(),
                        request.getEndDate(),
                        request.getDays(),
                        request.getStatus().name(),
                        request.getRejectReason()
                ))
                .toList();
    }

    @Tool(description =
            "로그인한 본인의 최근 비품 신청 내역을 최대 5건 조회합니다. " +
                    "결과는 신청 시각 기준 최신순으로 반환됩니다. " +
                    "비품명, 신청 수량, 신청일, 처리 상태 및 반려 사유를 확인할 수 있습니다. " +
                    "처리 상태는 승인 대기(PENDING), 승인(APPROVED), " +
                    "반려(REJECTED), 취소(CANCELED)를 모두 포함합니다. " +
                    "비품 승인 여부를 질문받으면 반환된 각 신청의 실제 처리 상태를 기준으로 답변하세요. " +
                    "여러 신청의 상태를 요약할 때 취소를 누락하거나 다른 상태로 분류하지 마세요. " +
                    "특정 품목을 지정하지 않은 질문에는 조회된 최근 신청 내역을 기준으로 답변하세요."
    )
    public List<SupplyRequestInfo> getMySupplyRequests(ToolContext toolContext) {

        Long employeeId = getEmployeeId(toolContext);

        return supplyRequestRepository
                .findTop5ByEmployeeIdOrderByCreatedAtDesc(employeeId)
                .stream()
                .map(request -> new SupplyRequestInfo(
                        request.getId(),
                        request.getItemName(),
                        request.getQuantity(),
                        request.getCreatedAt().toLocalDate(),
                        request.getStatus().name(),
                        request.getRejectReason()
                ))
                .toList();
    }
}