package com.phonepatch.boss;

import com.phonepatch.auth.AuthDtos.BossResponse;
import com.phonepatch.auth.AuthDtos.RenameRequest;
import com.phonepatch.auth.AuthInterceptor;
import com.phonepatch.common.ApiException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 내 정보: GET /api/me, PUT /api/me (사장님 이름 바꾸기). 로그인 필요 (WebConfig) */
@RestController
@RequestMapping("/api/me")
public class BossController {

	private final BossMapper mapper;

	public BossController(BossMapper mapper) {
		this.mapper = mapper;
	}

	@GetMapping
	public BossResponse me(@RequestAttribute(AuthInterceptor.BOSS_ID) long bossId) {
		return BossResponse.of(find(bossId));
	}

	@PutMapping
	public BossResponse rename(@RequestAttribute(AuthInterceptor.BOSS_ID) long bossId, @Valid @RequestBody RenameRequest req) {
		mapper.updateBossName(bossId, req.bossName().trim());
		return BossResponse.of(find(bossId));
	}

	private Boss find(long bossId) {
		Boss b = mapper.findById(bossId);
		if (b == null) throw new ApiException(HttpStatus.NOT_FOUND, "사장 정보를 찾을 수 없어요.");
		return b;
	}
}
