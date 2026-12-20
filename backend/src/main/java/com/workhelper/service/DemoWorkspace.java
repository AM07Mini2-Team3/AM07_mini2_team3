package com.workhelper.service;

import com.workhelper.dto.*;
import com.workhelper.dto.request.NoticeRequest;
import com.workhelper.dto.response.NoticeResponse;
import com.workhelper.entity.RequestStatus;
import com.workhelper.exception.BusinessException;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import java.util.function.Function;

import static com.workhelper.entity.RequestStatus.*;
import static com.workhelper.exception.ErrorCode.*;

// 한 방문자에게만 보이는 데이터. 실제 업무 Repository와 연결하지 않는다.
public final class DemoWorkspace {
    static final String NAME = "체험 관리자";
    private final Map<Long, LeaveResponse> leaves = new LinkedHashMap<>();
    private final Map<Long, SupplyResponse> supplies = new LinkedHashMap<>();
    private final Map<Long, NoticeResponse> notices = new LinkedHashMap<>();
    private long next;
    private static final BigDecimal TOTAL = new BigDecimal("15.0");

    DemoWorkspace() {
        reset();
    }

    public synchronized void reset() {
        leaves.clear();
        supplies.clear();
        notices.clear();
        var day = LocalDate.now().plusDays(1);
        while (day.getDayOfWeek().getValue() > 5) day = day.plusDays(1);
        leaves.put(++next, new LeaveResponse(next, "ANNUAL", day, day, BigDecimal.ONE, "개인 일정",
                PENDING, null, LocalDateTime.now(), "한여름", "개발팀"));
        supplies.put(++next, new SupplyResponse(next, "무선 마우스", 2, "신규 장비 요청",
                PENDING, null, LocalDateTime.now(), "이하늘", "영업팀"));
        leaves.put(++next, new LeaveResponse(next, "HALF", day, day, new BigDecimal("0.5"), "오후 외출",
                PENDING, null, LocalDateTime.now(), "정가을", "인사팀"));
        saveNotice(null, new NoticeRequest("회의실 이용 안내", "사용 후 자리를 정리해 주세요.", true));
    }

    public synchronized MyInfoResponse me() {
        var used = leaves.values().stream().filter(r -> NAME.equals(r.employeeName()) && r.status() == APPROVED)
                .map(LeaveResponse::days).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new MyInfoResponse(-1L, AdminDemoService.ACCOUNT, NAME, "팀장", "경영지원팀",
                TOTAL, used, TOTAL.subtract(used));
    }

    private static <T> T required(Map<Long,T> rows, long id) {
        T row = rows.get(id);
        if (row == null) throw new BusinessException(NOT_FOUND);
        return row;
    }

    private static void capacity(Map<?,?> rows) {
        if (rows.size() >= 30) throw new BusinessException(INVALID_INPUT, "체험 목록이 가득 찼습니다. 초기화 후 이용하세요.");
    }

    private static <T> PageResponse<T> page(List<T> rows, int page, int size) {
        if (page < 0 || size < 1 || size > 100) throw new BusinessException(INVALID_INPUT);
        int total = rows.size();
        int from = (int) Math.min((long) page * size, total);
        return new PageResponse<>(List.copyOf(rows.subList(from, Math.min(total, from + size))),
                total, (total + size - 1) / size, page, size);
    }

    public synchronized PageResponse<NoticeResponse> notices(int number, int size) {
        return page(notices.values().stream().sorted(Comparator.comparing(NoticeResponse::pinned)
                .thenComparing(NoticeResponse::id).reversed()).toList(), number, size);
    }

    public synchronized NoticeResponse notice(long id) {
        return required(notices, id);
    }

    public synchronized NoticeResponse saveNotice(Long id, NoticeRequest body) {
        if (body.content().length() > 3000) throw new BusinessException(INVALID_INPUT, "체험 공지는 3000자까지 작성할 수 있습니다.");
        if (id == null) capacity(notices);
        var current = id == null ? null : notice(id);
        var item = new NoticeResponse(id == null ? ++next : id, body.title(), body.content(), body.pinned(),
                current == null ? LocalDateTime.now() : current.createdAt());
        notices.put(item.id(), item);
        return item;
    }

    public synchronized void removeNotice(long id) {
        notice(id);
        notices.remove(id);
    }

    public synchronized LeaveResponse leave(long id) {
        return required(leaves, id);
    }

    // 대기 중인 신청은 일정 중복만 막는다. 잔여 연차는 조회와 같은 기준으로 확인한다.
    private void requireBalance(BigDecimal days) {
        if (days.compareTo(me().remainingLeave()) > 0) throw new BusinessException(INSUFFICIENT_LEAVE);
    }

    public synchronized LeaveResponse addLeave(LeaveRequestCreateRequest body) {
        capacity(leaves);
        LeaveService.validateDates(body.type(), body.startDate(), body.endDate());
        var days = LeaveService.calculateDays(body.type(), body.startDate(), body.endDate());
        for (var r : leaves.values()) {
            if (!NAME.equals(r.employeeName()) || (r.status() != PENDING && r.status() != APPROVED)) continue;
            if (!r.endDate().isBefore(body.startDate()) && !r.startDate().isAfter(body.endDate())) {
                throw new BusinessException(OVERLAPPING_LEAVE_REQUEST);
            }
        }
        requireBalance(days);
        var item = new LeaveResponse(++next, body.type().name(), body.startDate(), body.endDate(), days,
                body.reason(), PENDING, null, LocalDateTime.now(), NAME, "경영지원팀");
        leaves.put(item.id(), item);
        return item;
    }

    public synchronized SupplyResponse addSupply(SupplyRequestCreateRequest body) {
        capacity(supplies);
        var item = new SupplyResponse(++next, body.itemName(), body.quantity(), body.reason(), PENDING,
                null, LocalDateTime.now(), NAME, "경영지원팀");
        supplies.put(item.id(), item);
        return item;
    }

    private static <T> PageResponse<T> filter(Collection<T> data, Function<T,String> name,
            Function<T,RequestStatus> state, boolean mine, RequestStatus status, int number, int size) {
        var rows = new ArrayList<T>();
        for (var r : data) {
            if ((!mine || NAME.equals(name.apply(r))) && (status == null || state.apply(r) == status)) rows.add(r);
        }
        Collections.reverse(rows);
        return page(rows, number, size);
    }

    public synchronized PageResponse<?> requests(String type, boolean mine, RequestStatus status, int number, int size) {
        if (!mine && status == null) status = PENDING;
        return switch (type) {
            case "leaves" -> filter(leaves.values(), LeaveResponse::employeeName, LeaveResponse::status, mine, status, number, size);
            case "supplies" -> filter(supplies.values(), SupplyResponse::employeeName, SupplyResponse::status, mine, status, number, size);
            default -> throw new BusinessException(NOT_FOUND);
        };
    }

    private static void check(RequestStatus current, String name, RequestStatus target) {
        if (current != PENDING) throw new BusinessException(INVALID_STATUS);
        if (target == CANCELED && !NAME.equals(name)) throw new BusinessException(FORBIDDEN);
    }

    public synchronized Object decide(String type, long id, RequestStatus status, String reason) {
        if ("leaves".equals(type)) {
            var r = leave(id);
            check(r.status(), r.employeeName(), status);
            if (status == APPROVED && NAME.equals(r.employeeName())) {
                requireBalance(r.days());
            }
            var updated = new LeaveResponse(id, r.type(), r.startDate(), r.endDate(), r.days(), r.reason(),
                    status, reason, r.createdAt(), r.employeeName(), r.departmentName());
            leaves.put(id, updated);
            return updated;
        }
        if (!"supplies".equals(type)) throw new BusinessException(NOT_FOUND);
        var r = required(supplies, id);
        check(r.status(), r.employeeName(), status);
        var updated = new SupplyResponse(id, r.itemName(), r.quantity(), r.reason(), status, reason,
                r.createdAt(), r.employeeName(), r.departmentName());
        supplies.put(id, updated);
        return updated;
    }
}
