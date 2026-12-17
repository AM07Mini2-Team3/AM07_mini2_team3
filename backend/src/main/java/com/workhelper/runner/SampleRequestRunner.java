package com.workhelper.runner;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import com.workhelper.entity.Employee;
import com.workhelper.entity.LeaveRequest;
import com.workhelper.entity.LeaveType;
import com.workhelper.entity.SupplyRequest;
import com.workhelper.repository.LeaveRequestRepository;
import com.workhelper.repository.SupplyRequestRepository;

@Component
@Profile({"demo", "prod & showcase"})
public class SampleRequestRunner {

    private final LeaveRequestRepository leaves;
    private final SupplyRequestRepository supplies;

    public SampleRequestRunner(LeaveRequestRepository leaves, SupplyRequestRepository supplies) {
        this.leaves = leaves;
        this.supplies = supplies;
    }

    // InitDataRunner에서 호출해 직원 생성과 신청 저장을 같은 트랜잭션으로 처리한다.
    void create(Employee first, Employee second, Employee third) {
        LocalDate monday = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY));
        LocalDate wed = monday.plusDays(2);
        LocalDate thu = monday.plusDays(3);
        LocalDate fri = monday.plusDays(4);

        LeaveRequest annual = new LeaveRequest(first, LeaveType.ANNUAL, monday, monday.plusDays(1),
                new BigDecimal("2.0"), "가족 여행");
        annual.approve();
        first.useLeave(annual.getDays());
        LeaveRequest half = new LeaveRequest(first, LeaveType.HALF, wed, wed,
                new BigDecimal("0.5"), "은행 방문");
        LeaveRequest sick = new LeaveRequest(second, LeaveType.SICK, thu, thu,
                new BigDecimal("0.0"), "병원 진료");
        LeaveRequest rejected = new LeaveRequest(second, LeaveType.ANNUAL, fri, fri,
                new BigDecimal("1.0"), "개인 일정");
        rejected.reject("고객사 방문 일정을 조정한 뒤 다시 신청해 주세요.");
        LeaveRequest canceled = new LeaveRequest(third, LeaveType.HALF, monday, monday,
                new BigDecimal("0.5"), "이사 준비");
        canceled.cancel();
        leaves.saveAll(List.of(annual, half, sick, rejected, canceled));

        SupplyRequest mouse = new SupplyRequest(first, "무선 마우스", 1, "기존 장비 교체");
        SupplyRequest keyboard = new SupplyRequest(first, "키보드", 1, "입력 불량");
        keyboard.approve();
        SupplyRequest folders = new SupplyRequest(second, "서류 파일", 5, "제안서 정리");
        SupplyRequest monitor = new SupplyRequest(third, "모니터", 1, "교육장 준비");
        monitor.reject("보관 중인 여분 장비를 먼저 사용해 주세요.");
        SupplyRequest pens = new SupplyRequest(third, "볼펜", 10, "신입 교육");
        pens.cancel();
        supplies.saveAll(List.of(mouse, keyboard, folders, monitor, pens));
    }
}
