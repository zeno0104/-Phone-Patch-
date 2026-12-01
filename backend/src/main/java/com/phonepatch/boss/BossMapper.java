package com.phonepatch.boss;

import java.time.LocalDateTime;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

/** SQL은 resources/mapper/BossMapper.xml */
@Mapper
public interface BossMapper {

	/** 넣고 나면 boss.bossId가 채워진다 */
	int insertBoss(Boss boss);

	Boss findByEmail(String email);

	Boss findById(long bossId);

	int updateBossName(@Param("bossId") long bossId, @Param("bossName") String bossName);

	int insertToken(@Param("token") String token, @Param("bossId") long bossId, @Param("expiresAt") LocalDateTime expiresAt);

	/** 만료되지 않은 토큰의 주인. 없으면 null */
	Long findBossIdByToken(String token);

	int deleteToken(String token);
}
