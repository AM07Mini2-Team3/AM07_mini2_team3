package com.workhelper.service;

@FunctionalInterface
interface SignupMailTransport {
    void send(String from, String to, String subject, String text);
}
