# backend (🔴 직접 영역)

3주차에 직접 생성한다. AI는 리뷰와 힌트만 준다 (`CLAUDE.md` 3장).

## 생성 방법
1. https://start.spring.io 접속
2. Gradle - Groovy / Java 21 / Spring Boot 4.x
3. Group `com.phonepatch`, Artifact `backend`
4. Dependencies: Spring Web, MyBatis Framework, Oracle Driver, Validation, Lombok(선택)
5. 압축을 풀어 이 폴더에 넣는다

## 비밀 값
`src/main/resources/application-local.properties`에 DB 비밀번호와 Claude API 키를 넣고, 이 파일은 git에 올리지 않는다(`.gitignore`에 등록됨).
