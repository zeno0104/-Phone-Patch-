package com.phonepatch.common;

import org.springframework.http.HttpStatus;

/** 앱에 그대로 보여 줄 한국어 메시지를 담은 예외. GlobalExceptionHandler가 {"message": ...}로 바꾼다 */
public class ApiException extends RuntimeException {

	private final HttpStatus status;

	public ApiException(HttpStatus status, String message) {
		super(message);
		this.status = status;
	}

	public HttpStatus getStatus() {
		return status;
	}
}
