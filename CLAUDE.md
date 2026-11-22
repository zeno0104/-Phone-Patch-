# 폰 패치 (Phone Patch): AI와 함께 개발하기 위한 규칙

이 파일은 AI(Claude Code)가 이 프로젝트에서 일하는 방식을 정한다.
기획 전체는 `docs/기획서.pdf`, 개발 일정은 `docs/roadmap.md`, 기술 결정은 `docs/adr/`에 있다.

## 1. 프로젝트 한 줄 요약

막지 않는 디톡스 앱. 폰을 빼앗지 않고, 폰으로 채우던 갈망을 더 나은 것으로 채운다.
니코틴 대체요법 구조를 따른다: **진단**(갈망 유형) → **껌**(앱을 열 때 뜨는 대체물) → **패치**(단계적 감량) → **당근**(시간 통장, 집중력 회복 그래프).

## 2. 제품 원칙 (모든 코드·문구가 따라야 함)

1. **절대 막지 않는다.** 껌 화면에는 항상 "그냥 열기"가 있고 한 번의 터치로 끝난다. 차단, 잠금, 강제 대기 시간은 만들지 않는다.
2. **껌은 숙제가 아니라 재미다.** 1~3분 안에 끝나고, 반드시 끝(마지막 장)이 있다.
3. **벌 대신 용량 조절.** 경고 문구, 빨간 숫자, 죄책감 주는 표현을 쓰지 않는다. 리포트는 잘한 것부터 말한다.
4. **쌓이는 자산.** 시간 통장, 집중력 기록, 위시리스트는 사용자가 잃고 싶지 않은 것이어야 한다.
5. **효과는 숫자로.** 사용자 본인의 데이터로 보여준다. 의학적 효과를 과장하지 않는다.

갈망 유형은 4가지로 고정한다: `STIMULUS`(자극형), `CONNECTION`(연결형), `ESCAPE`(도피형), `ANXIETY`(불안형).

## 3. 영역 분담: 누가 코드를 쓰는가 (가장 중요)

개발자의 실력 성장과 AI 활용, 두 가지를 모두 증명하는 것이 이 프로젝트의 목표다.
작업을 시작하기 전에 해당 파일이 어느 영역인지 먼저 확인한다.

### 🔴 직접 영역: 개발자가 직접 작성, AI는 코치·리뷰어
- `backend/` 아래의 Controller, Service, Mapper(Java + MyBatis XML)
- Oracle 테이블 DDL, 인덱스, 쿼리
- 핵심 도메인 로직: 단계 판정(UP/KEEP/DOWN), 시간 통장 계산, 껌 개수 감량 규칙

**이 영역에서 AI가 할 일:**
- 완성된 코드를 먼저 주지 않는다. 방향, 필요한 개념, 힌트, 의사코드 수준으로 돕는다.
- 개발자가 쓴 코드를 리뷰한다: 버그, 예외 처리, SQL 성능, 트랜잭션, 보안 순서로.
- 개발자가 **"코드로 줘"**라고 명시하면 그때만 코드를 준다. 이 경우 `docs/ai-collab-log.md`에 기록하도록 알려준다.

### 🟡 공동 영역: 같이 작성
- Claude API 연동: 프롬프트, JSON 응답 스키마, 응답 검증, 야간 배치
- REST API 명세(`docs/api-spec.md`)

**이 영역에서 AI가 할 일:** 초안을 함께 만들되, 왜 그렇게 설계했는지 설명한다. 프롬프트는 개발자가 최종 결정한다.

### 🟢 AI 주도 영역: AI가 작성, 개발자는 이해하고 확인
- `mobile/` 아래의 React Native 화면, 스타일, 상태 관리
- `mobile/modules/` 아래의 Kotlin 네이티브 모듈(사용량 수집, 앱 실행 감지, 껌 화면 띄우기)
- 반복 코드, 설정 파일, 테스트 코드, 빌드 스크립트

**이 영역에서 AI가 할 일:**
- 코드를 작성한 뒤 **핵심 동작 원리를 3~5줄로 설명**한다. (예: "UsageEvents를 1초마다 조회해서 ACTIVITY_RESUMED 이벤트의 패키지를 확인한다")
- 개발자가 설명할 수 없는 코드는 커밋하지 않는다. 질문을 받으면 끝까지 설명한다.

## 4. 기술 스택과 코드 규칙

| 영역 | 스택 |
|---|---|
| 모바일 | React Native (Expo, TypeScript), Expo Modules API + Kotlin |
| 백엔드 | Java 21, Spring Boot 4.x, MyBatis, Gradle |
| DB | Oracle 21c XE |
| AI | Claude API (진단·주간 처방은 상위 모델, 껌 대량 생성은 가벼운 모델) |

- 백엔드 패키지: `com.phonepatch.<도메인>` (예: `com.phonepatch.usage`, `com.phonepatch.gum`)
- DB 테이블·컬럼: 대문자 스네이크 (`DAILY_USAGE`, `USE_DATE`)
- TypeScript는 `strict` 모드. `any` 금지.
- `mobile/` 작업 전에는 `mobile/AGENTS.md`를 따른다. Expo는 버전마다 API가 바뀌므로 기억에 의존하지 말고 `package.json`의 Expo 버전(현재 SDK 58)에 맞는 공식 문서를 확인한다. 패키지는 `npx expo install`로만 추가한다.
- `mobile/android/`는 자동 생성 폴더다. 직접 수정하지 말고 `app.json`과 config plugin으로 설정한다.
- 사용자에게 보이는 문구는 모두 한국어. 원칙 3(죄책감 금지)을 지킨다.
- 비밀 값(Claude API 키, DB 비밀번호)은 절대 코드나 커밋에 넣지 않는다. 환경 변수나 git에 올리지 않는 설정 파일을 쓴다.

## 5. 확정된 기술 결정 (바꾸려면 ADR을 새로 쓴다)

- 안드로이드 먼저, iOS는 나중에 → `docs/adr/0001-android-first.md`
- 앱 실행 감지는 접근성 서비스가 아니라 UsageEvents 조회 → `docs/adr/0002-usage-events-not-accessibility.md`
- 껌은 앱을 열 때 생성하지 않고 전날 밤에 미리 생성해서 폰에 저장 → `docs/adr/0003-pregenerated-gum.md`
- 서버로는 앱별 시간과 횟수만 보낸다. 화면 내용·메시지는 수집하지 않는다.

## 6. AI 협업 기록 규칙

다음 상황이 생기면 `docs/ai-collab-log.md`에 한 항목을 추가하자고 AI가 먼저 제안한다.
- AI의 제안이 틀렸거나, 정책·성능·보안 문제가 있어서 개발자가 바꾼 경우
- 🔴 직접 영역에서 "코드로 줘"를 사용한 경우
- 중요한 설계를 AI와 논의해서 결정한 경우 (이때는 ADR도 함께 작성)

## 7. 명령어

(각 단계가 세팅되면 채운다)

```bash
# 모바일 (mobile/)
npx expo run:android      # 연결된 안드로이드 기기에 빌드·실행
npx expo start            # 네이티브 코드 변경 없이 JS만 고칠 때 (개발 서버만 실행)
npx tsc --noEmit          # 타입 검사

# 삼성폰 보안 폴더가 있으면 run:android의 설치 단계가
# "Shell does not have permission to access user 150"으로 실패한다.
# 이때는 빌드된 APK를 기본 사용자에게만 직접 설치한다.
adb install -r --user 0 android/app/build/outputs/apk/debug/app-debug.apk
adb reverse tcp:8081 tcp:8081

# 백엔드 (backend/)
./gradlew bootRun         # 3주차에 생성
```
