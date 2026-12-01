package com.phonepatch.auth;

import com.phonepatch.common.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * 로그인이 필요한 API(/api/me/**) 앞에서 "Authorization: Bearer 토큰"을 확인하고,
 * 주인 id를 요청 속성 BOSS_ID에 넣어 둔다. 컨트롤러는 @RequestAttribute로 꺼내 쓴다.
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

	public static final String BOSS_ID = "bossId";

	private final AuthService auth;

	public AuthInterceptor(AuthService auth) {
		this.auth = auth;
	}

	@Override
	public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
		String token = bearer(req.getHeader("Authorization"));
		Long bossId = token == null ? null : auth.bossIdOf(token);
		if (bossId == null) {
			throw new ApiException(HttpStatus.UNAUTHORIZED, "로그인이 풀렸어요. 다시 로그인해 주세요.");
		}
		req.setAttribute(BOSS_ID, bossId);
		return true;
	}

	/** "Bearer abc" → "abc" (형식이 다르면 null) */
	static String bearer(String header) {
		if (header == null || !header.startsWith("Bearer ")) return null;
		String t = header.substring(7).trim();
		return t.isEmpty() ? null : t;
	}
}
