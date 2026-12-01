package com.phonepatch.auth;

import com.phonepatch.auth.AuthDtos.AuthResponse;
import com.phonepatch.auth.AuthDtos.LoginRequest;
import com.phonepatch.auth.AuthDtos.SignupRequest;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** POST /api/auth/signup · /login · /logout */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthService auth;

	public AuthController(AuthService auth) {
		this.auth = auth;
	}

	@PostMapping("/signup")
	@ResponseStatus(HttpStatus.CREATED)
	public AuthResponse signup(@Valid @RequestBody SignupRequest req) {
		return auth.signup(req);
	}

	@PostMapping("/login")
	public AuthResponse login(@Valid @RequestBody LoginRequest req) {
		return auth.login(req);
	}

	/** 토큰이 없거나 이미 지워졌어도 성공으로 친다 */
	@PostMapping("/logout")
	public Map<String, Boolean> logout(@RequestHeader(value = "Authorization", required = false) String header) {
		String token = AuthInterceptor.bearer(header);
		if (token != null) auth.logout(token);
		return Map.of("ok", true);
	}
}
