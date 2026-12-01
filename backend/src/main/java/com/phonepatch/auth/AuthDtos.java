package com.phonepatch.auth;

import com.phonepatch.boss.Boss;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 인증 API가 주고받는 모양. 앱 쪽 타입은 mobile/src/lib/api.ts */
public final class AuthDtos {

	private AuthDtos() {}

	public record SignupRequest(
			@NotBlank(message = "이메일을 적어 주세요.") @Email(message = "이메일 형식을 확인해 주세요.") @Size(max = 200, message = "이메일이 너무 길어요.") String email,
			// BCrypt는 72바이트까지만 쓰므로 길이를 막아 둔다
			@NotBlank(message = "비밀번호를 적어 주세요.") @Size(min = 8, max = 72, message = "비밀번호는 8~72자예요.") String password,
			@NotBlank(message = "사장님 이름을 적어 주세요.") @Size(max = 12, message = "사장님 이름은 12자까지예요.") String bossName) {}

	public record LoginRequest(
			@NotBlank(message = "이메일을 적어 주세요.") String email,
			@NotBlank(message = "비밀번호를 적어 주세요.") String password) {}

	public record RenameRequest(
			@NotBlank(message = "사장님 이름을 적어 주세요.") @Size(max = 12, message = "사장님 이름은 12자까지예요.") String bossName) {}

	/** 비밀번호 해시는 절대 내보내지 않는다 */
	public record BossResponse(long id, String email, String bossName) {
		public static BossResponse of(Boss b) {
			return new BossResponse(b.getBossId(), b.getEmail(), b.getBossName());
		}
	}

	public record AuthResponse(String token, BossResponse user) {}
}
