package com.workhelper.controller;

import jakarta.servlet.http.HttpServletRequest;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.regex.Pattern;

final class LoginClientIp {
    private static final Pattern IPV4 = Pattern.compile("[0-9]{1,3}([.][0-9]{1,3}){3}");
    private static final Pattern IPV6 = Pattern.compile("[a-fA-F0-9:.]+");

    private LoginClientIp() {}

    // Railway 공개 Edge 외의 직접 연결도 신뢰하거나 차단한 환경에서만 활성화한다.
    static String resolve(HttpServletRequest request, boolean trustRailwayEdge) {
        String peer = request.getRemoteAddr();
        if (!trustRailwayEdge) {
            return peer;
        }

        var values = request.getHeaders("X-Real-IP");
        if (values == null || !values.hasMoreElements()) {
            return peer;
        }
        String ip = values.nextElement().trim();
        if (values.hasMoreElements() || ip.length() > 45) {
            return peer;
        }

        // 단일 IP 리터럴만 허용한다. 호스트명, 포트, 주소 목록은 사용하지 않는다.
        boolean ipv6 = ip.contains(":") && IPV6.matcher(ip).matches();
        if (!ipv6 && !IPV4.matcher(ip).matches()) {
            return peer;
        }
        try {
            return InetAddress.getByName(ip).getHostAddress();
        } catch (UnknownHostException invalid) {
            return peer;
        }
    }
}
