# 엄지노조 백엔드

엄지노동조합 앱의 회원가입, 로그인, 사장님 이름 저장을 맡는 서버입니다.

## 사용한 기술

- Java 21, Spring Boot 4.0.10
- MyBatis (MyBatis 스타터가 Spring Boot 4.0까지 지원해서 4.0 버전을 쓰고 있습니다)
- Oracle 18c XE

패키지는 기능별로 나눴습니다.

- `com.phonepatch.auth`: 회원가입, 로그인, 로그아웃
- `com.phonepatch.boss`: 내 정보 조회, 사장님 이름 변경
- `com.phonepatch.common`: 오류 응답, 로그인 확인 설정

## API

| 메서드 | 경로 | 하는 일 |
|---|---|---|
| POST | `/api/auth/signup` | 회원가입. 이메일, 비밀번호(8~72자), 사장님 이름(12자까지)을 받습니다 |
| POST | `/api/auth/login` | 로그인 |
| POST | `/api/auth/logout` | 로그아웃 |
| GET | `/api/me` | 내 정보 조회 (로그인 필요) |
| PUT | `/api/me` | 사장님 이름 변경 (로그인 필요) |

로그인이 필요한 요청은 `Authorization: Bearer 토큰` 헤더를 붙여서 보냅니다. 오류가 나면 `{"message": "..."}` 형태로 앱에 그대로 보여 줄 수 있는 문구를 돌려줍니다.

로그인 토큰은 무작위 문자열을 DB에 30일 동안 저장하는 방식입니다. JWT보다 단순하고, 로그아웃하면 서버에서 바로 지울 수 있어서 이 방식을 골랐습니다. 비밀번호는 BCrypt로 암호화해서 저장합니다.

## 실행 방법

1. `src/main/resources/application-local.properties.example` 파일을 복사해서 `application-local.properties`를 만들고, DB 계정과 비밀번호를 적습니다. 이 파일은 git에 올라가지 않습니다.
2. 서버를 켭니다.
   ```bash
   ./gradlew bootRun
   ```
   처음 켤 때 `BOSS`, `AUTH_TOKEN` 테이블이 없으면 자동으로 만듭니다(`schema.sql`).
3. 폰을 USB로 연결해서 쓴다면, 폰에서 PC 서버에 접속할 수 있도록 포트를 이어 줍니다.
   ```bash
   adb reverse tcp:8080 tcp:8080
   ```

DB 계정에는 CREATE SESSION, CREATE TABLE, CREATE SEQUENCE 권한과 USERS 테이블스페이스 사용량이 필요합니다. 아이디 컬럼을 IDENTITY로 만들기 때문에 CREATE SEQUENCE 권한이 빠지면 테이블 생성이 실패합니다.
