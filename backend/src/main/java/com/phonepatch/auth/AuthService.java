package com.phonepatch.auth;

import com.phonepatch.auth.AuthDtos.AuthResponse;
import com.phonepatch.auth.AuthDtos.BossResponse;
import com.phonepatch.auth.AuthDtos.LoginRequest;
import com.phonepatch.auth.AuthDtos.SignupRequest;
import com.phonepatch.boss.Boss;
import com.phonepatch.boss.BossMapper;
import com.phonepatch.common.ApiException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Locale;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 회원가입·로그인·로그아웃.
 * 토큰은 무작위 32바이트(16진수 64자)를 AUTH_TOKEN 테이블에 30일 동안 저장하는 방식이다.
 * (JWT보다 단순하고, 로그아웃하면 서버에서 바로 지울 수 있다)
 */
@Service
public class AuthService {

	private static final int TOKEN_DAYS = 30;
	private static final String LOGIN_FAILED = "이메일이나 비밀번호가 맞지 않아요.";

	private final BossMapper mapper;
	private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
	private final SecureRandom random = new SecureRandom();

	public AuthService(BossMapper mapper) {
		this.mapper = mapper;
	}

	@Transactional
	public AuthResponse signup(SignupRequest req) {
		String email = normalize(req.email());
		if (mapper.findByEmail(email) != null) {
			throw new ApiException(HttpStatus.CONFLICT, "이미 가입된 이메일이에요. 로그인해 주세요.");
		}
		Boss boss = new Boss();
		boss.setEmail(email);
		boss.setPasswordHash(encoder.encode(req.password()));
		boss.setBossName(req.bossName().trim());
		try {
			mapper.insertBoss(boss);
		} catch (DuplicateKeyException e) {
			// 거의 동시에 같은 이메일로 두 번 가입한 경우 (UQ_BOSS_EMAIL)
			throw new ApiException(HttpStatus.CONFLICT, "이미 가입된 이메일이에요. 로그인해 주세요.");
		}
		return new AuthResponse(issueToken(boss.getBossId()), BossResponse.of(boss));
	}

	@Transactional
	public AuthResponse login(LoginRequest req) {
		Boss boss = mapper.findByEmail(normalize(req.email()));
		// 이메일이 없을 때와 비밀번호가 틀릴 때 같은 메시지 (가입 여부를 알려 주지 않으려고)
		if (boss == null || !encoder.matches(req.password(), boss.getPasswordHash())) {
			throw new ApiException(HttpStatus.UNAUTHORIZED, LOGIN_FAILED);
		}
		return new AuthResponse(issueToken(boss.getBossId()), BossResponse.of(boss));
	}

	public void logout(String token) {
		mapper.deleteToken(token);
	}

	/** 토큰 → 사장 id. 없거나 만료면 null */
	public Long bossIdOf(String token) {
		return mapper.findBossIdByToken(token);
	}

	private String issueToken(long bossId) {
		byte[] bytes = new byte[32];
		random.nextBytes(bytes);
		String token = HexFormat.of().formatHex(bytes);
		mapper.insertToken(token, bossId, LocalDateTime.now().plusDays(TOKEN_DAYS));
		return token;
	}

	private static String normalize(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}
}
