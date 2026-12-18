package com.workhelper.ai.controller;

import java.util.ArrayDeque;
import java.util.concurrent.TimeUnit;

/**
 * AI 호출 한도를 1분 단위로 세는 창. 직원별 한도와 전체 한도를 함께 적용합니다.
 * 한 인스턴스 안의 메모리에만 기록하므로 서버를 여러 대 띄우면 한도가 각 서버에 따로 적용됩니다.
 * 락은 횟수 확인과 기록에만 쓰고, AI 호출 중에는 잡지 않습니다.
 */
final class AiRateWindow {
    private record Entry(long user, long time) {}

    private final ArrayDeque<Entry> entries = new ArrayDeque<>();
    private final int perUser;
    private final int total;

    AiRateWindow(int perUser, int total) {
        if (perUser < 1 || total < 1) throw new IllegalArgumentException("Invalid AI rate limits");
        this.perUser = perUser;
        this.total = total;
    }

    synchronized boolean allow(long user) {
        return allowAt(user, System.nanoTime());
    }

    synchronized boolean allowAt(long user, long now) {
        while (!entries.isEmpty() && now - entries.getFirst().time() >= TimeUnit.MINUTES.toNanos(1)) {
            entries.removeFirst();
        }
        if (entries.size() >= total || entries.stream().filter(e -> e.user() == user).count() >= perUser) {
            return false;
        }
        entries.addLast(new Entry(user, now));
        return true;
    }
}
