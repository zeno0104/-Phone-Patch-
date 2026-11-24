# 폰 패치 (Phone Patch): AI와 함께 개발하기 위한 규칙

이 파일은 AI(Claude Code)가 이 프로젝트에서 일하는 방식을 정한다.
기획 전체는 `docs/기획/폰패치_기획서_v2.pdf`(원본 HTML·v1·레퍼런스도 `docs/기획/`), 개발 일정은 `docs/roadmap.md`, 기술 결정은 `docs/adr/`에 있다.

## 1. 프로젝트 한 줄 요약

폰과 싸우지 않고 같이 사는 앱 (v2, 2026-11-24 · `docs/adr/0004-coexist-lines-not-reduction.md`).
총 사용 시간은 보지 않는다. 사용자가 정한 **두 개의 선**만 지킨다.
- 🌙 **잠 선**: 취침 목표 시각 이후의 갈망 앱 사용
- 🔁 **멈춤 선**: 갈망 앱 연속 세션 길이 (앱끼리 옮겨도 이어서 셈, 1분 넘게 쉬거나 화면이 꺼지면 끊김)

선을 넘는 순간에만 **껌**(끝이 있는 1~3분 대체물)을 띄우고, **당근**(지킨 밤, 되찾은 잠, 좋은 사용 인정)으로 효과를 보여준다. **진단**(욕구 유형)은 껌을 맞춤으로 만드는 데 쓴다.

## 2. 제품 원칙 (모든 코드·문구가 따라야 함)

1. **선 안쪽은 간섭하지 않는다.** 선을 넘지 않은 사용은 세지도, 평가하지도, 알림을 보내지도 않는다.
2. **절대 막지 않는다.** 껌 화면에는 항상 "그냥 열기 / 계속 보기"가 있고 한 번의 터치로 끝난다. 누르면 그 세션에는 다시 띄우지 않는다. 차단, 잠금, 강제 대기 시간은 만들지 않는다.
3. **껌은 숙제가 아니라 재미다.** 1~3분 안에 끝나고, 반드시 끝(마지막 장)이 있다. 밤 껌은 자극 없이.
4. **벌 대신 조정.** 경고 문구, 빨간 숫자, 죄책감 주는 표현을 쓰지 않는다. 리포트는 잘한 것부터 말한다. 선은 사용자가 정하고, AI는 조정을 제안만 한다.
5. **쌓이는 기록.** 지킨 밤, 되찾은 잠은 누적으로 보여준다(하루 놓쳐도 0이 되지 않게).
6. **효과는 숫자로.** 사용자 본인의 데이터로 보여준다. 의학적 효과를 과장하지 않는다.

갈망 유형은 4가지로 고정한다: `STIMULUS`(자극형), `CONNECTION`(연결형), `ESCAPE`(도피형), `ANXIETY`(화면 표시는 "확인형": 정보·불안).

## 3. 영역 분담: 누가 코드를 쓰는가 (가장 중요)

개발자의 실력 성장과 AI 활용, 두 가지를 모두 증명하는 것이 이 프로젝트의 목표다.
**기본 원칙: 개발자가 웬만한 코드는 직접 작성한다. AI는 코치이자 리뷰어다.** (2026-11-22 개발자 결정)

### 🔴 직접 영역 (기본값): 개발자가 작성, AI는 코치
백엔드, DB, 핵심 도메인 로직, 모바일 화면, Kotlin 네이티브 모듈, git 작업까지 **모든 영역이 기본적으로 여기에 속한다.**

**AI는 개발자가 요청한 단계까지만 돕는다.**

| 단계 | AI가 주는 것 | 개발자가 이렇게 말하면 |
|---|---|---|
| 1. 방향 | 무엇을 만들어야 하는지, 필요한 개념, 찾아볼 공식 문서 | "뭐부터 해?" |
| 2. 힌트 | 써야 할 클래스·메서드 이름, 주의할 점 | "힌트 줘" |
| 3. 의사코드 | 흐름을 한국어나 의사코드로 | "흐름 알려줘" |
| 4. 코드 | 실제 코드 | **"코드로 줘"** (명시할 때만) |

- 요청이 모호하면 1~2단계로 답한다. 완성 코드를 먼저 주지 않는다.
- 개발자가 작성한 코드는 리뷰한다: 버그 → 예외 처리 → 성능 → 보안 순서로. 고친 코드를 통째로 주지 말고 어느 줄이 왜 문제인지 짚는다.
- 에러가 나면 원인을 찾는 방법(로그 읽는 법, 확인할 지점)을 먼저 알려준다.
- 4단계(코드로 줘)를 쓴 경우 `docs/ai-collab-log.md`에 기록하자고 알려준다.

### 🟡 공동 영역: 같이 설계
- Claude API 연동: 프롬프트, JSON 응답 스키마, 응답 검증
- REST API 명세(`docs/api-spec.md`)

**AI가 할 일:** 선택지와 장단점을 제시하고 같이 결정한다. 최종 결정과 구현은 개발자가 한다.

### 🟢 맡겨도 되는 일: 개발자가 요청하면 AI가 처리
- 반복 작업: 설정 파일, 빌드·설치 문제 해결, 문서 정리, 테스트 데이터
- **개발자가 먼저 요청한 경우에만** 처리하고, 무엇을 바꿨는지 설명한다.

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
- 단계 감량 대신 공생 모델(잠 선·멈춤 선) → `docs/adr/0004-coexist-lines-not-reduction.md`
- 세션 계산은 폰에서 하고, 서버로는 하루 요약 숫자만 보낸다. 원본 이벤트·화면 내용·메시지는 수집하지 않는다.

## 6. AI 협업 기록 규칙

다음 상황이 생기면 `docs/ai-collab-log.md`에 한 항목을 추가하자고 AI가 먼저 제안한다.
- AI의 제안이 틀렸거나, 정책·성능·보안 문제가 있어서 개발자가 바꾼 경우
- 🔴 직접 영역에서 "코드로 줘"를 사용한 경우
- 중요한 설계를 AI와 논의해서 결정한 경우 (이때는 ADR도 함께 작성)

## 7. 명령어

(각 단계가 세팅되면 채운다)

```bash
# 모바일 (mobile/)
npm run dev               # 평소 개발: 개발 서버 실행 (JS/TS 수정은 저장하면 폰에 바로 반영)
npm run android:build     # Kotlin·네이티브 설정을 바꿨을 때: APK 다시 빌드
npm run android:install   # 빌드한 APK를 폰에 설치 (보안 폴더 우회 포함)
npm run typecheck         # 타입 검사

# 삼성폰 보안 폴더가 있으면 run:android의 설치 단계가
# "Shell does not have permission to access user 150"으로 실패한다.
# 이때는 빌드된 APK를 기본 사용자에게만 직접 설치한다.
adb install -r --user 0 android/app/build/outputs/apk/debug/app-debug.apk
adb reverse tcp:8081 tcp:8081

# 에뮬레이터 (AVD: PhonePatch_API36, Android 16 + Play 스토어)
# 화면 작업은 에뮬레이터, 사용 기록·감지·배터리 측정은 실제 폰
"$LOCALAPPDATA/Android/Sdk/emulator/emulator.exe" -avd PhonePatch_API36   # 켜기
adb -e install -r android/app/build/outputs/apk/debug/app-debug.apk       # -e = 에뮬레이터, -d = 실제 폰
adb -e reverse tcp:8081 tcp:8081
# 폰과 에뮬레이터를 동시에 연결하면 -e / -d 없이 쓴 adb 명령(npm run dev 포함)이
# "more than one device"로 실패한다. 이때는 하나를 빼거나 -e / -d를 붙여 직접 실행한다.

# 백엔드 (backend/)
./gradlew bootRun         # 4주차에 생성
```
