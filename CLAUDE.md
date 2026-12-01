# 폰 패치 (Phone Patch): AI와 함께 개발하기 위한 규칙

이 파일은 AI(Claude Code)가 이 프로젝트에서 일하는 방식을 정한다.
기획 전체는 `docs/기획/기획서_v3_초안.html`(v3, 최신)과 `docs/기획/폰패치_기획서_v2.pdf`(원본 HTML·v1·레퍼런스도 `docs/기획/`), 개발 일정은 `docs/roadmap.md`, 기술 결정은 `docs/adr/`에 있다.

## 1. 프로젝트 한 줄 요약

**엄지노동조합** (v4, 2026-11-30 · `docs/adr/0006-thumb-union.md`, 기획 `docs/기획/기획서_v4_엄지노조.html`).
내 엄지는 노동자, 나는 (주)내손안의폰의 악덕 사장. 규칙은 **엄지근로기준법**(근로기준법 패러디)이고 숫자는 `mobile/src/lib/law.ts`에 있다.
- 갈망 앱 근로: 하루 법정 2시간 + 연장 1시간, 주간 14/21시간, 잠금 해제 80회 (평균보다 한 단계 덜)
- 세션(앱끼리 옮겨도 이어서 셈, 1분 넘게 쉬거나 화면이 꺼지면 끊김)이 25분이면 **근로개선 요구서** → 묵살하면 10분마다 **피켓 시위 → 총파업 → 엄지노동위원회**
- 야간근로(23~07시) 갈망 앱 → **야간근로 동의서**, 아침에 **야간근로 명세서** (최저시급 × 1.5 체불액 표시)
- 쌓이는 것: **무분규 현판**(누적 일수), 노사 합의 횟수, 성명서·산재·판정문 게시판
- 웃음의 대상은 언제나 사장(나). 엄지는 늘 옳은 쪽이다.

## 2. 제품 원칙 (모든 코드·문구가 따라야 함)

1. **협약 안쪽은 조용히.** 협약을 지키는 동안 노조는 알림을 보내지 않는다. (v4부터 하루·주간 총량은 센다 · ADR-0006)
2. **절대 막지 않는다.** 서류 카드는 버튼 하나로 끝나고, 피켓 시위·총파업 띠는 터치가 통과된다. 휴게를 수락하면 그 세션에는 다시 띄우지 않는다. 차단, 잠금, 강제 대기 시간은 만들지 않는다.
3. **웃음의 대상은 사장(나).** 엄지는 늘 정중하고 옳다. 실제 노조·정당·인물 이름은 쓰지 않는다.
4. **죄책감 대신 병맛.** 체불액·성명서는 웃기게, 위원장 말투는 정중하게. 휴게를 수락하면 곧바로 감사 인사로 돌려준다.
5. **쌓이는 기록.** 무분규 일수·노사 합의는 누적으로 보여준다(분규가 나도 0이 되지 않게).
6. **효과는 숫자로.** 사용자 본인의 데이터로 보여준다. 의학적 효과를 과장하지 않는다.
7. **기본값은 평균보다 한 단계 덜.** 노조는 평균 수준보다 나쁜 조건에 서명하지 않는다 (`law.ts` AVERAGE).

갈망 유형은 4가지로 고정한다: `STIMULUS`(자극형), `CONNECTION`(연결형), `ESCAPE`(도피형), `ANXIETY`(화면 표시는 "확인형": 정보·불안).

## 3. 영역 분담: 누가 코드를 쓰는가 (가장 중요)

개발자의 실력 성장과 AI 활용, 두 가지를 모두 증명하는 것이 이 프로젝트의 목표다.
**기본 원칙: 개발자가 웬만한 코드는 직접 작성한다. AI는 코치이자 리뷰어다.** (2026-11-22 개발자 결정)

> **예외 (2026-11-30 개발자 요청, ADR-0005):** v3 MVP의 모바일 화면과 Kotlin 모듈(`mobile/modules/usage-stats`)은 AI가 작성했다(위임).
> 이 코드를 고치거나 늘릴 때는 AI가 바로 작성해도 되지만, 무엇을 왜 바꿨는지 설명하고 `docs/ai-collab-log.md`에 [위임]으로 남긴다.
> 백엔드(Spring Boot·DB)는 원래대로 🔴 직접 영역이다.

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
- ~~저금통 펫 짠이~~ (ADR-0006으로 대체) → `docs/adr/0005-jjani-saving-pet.md`
- 엄지노동조합: 근로기준법 패러디, 총량 기준 도입 → `docs/adr/0006-thumb-union.md`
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

# 빌드가 "Filename longer than 260 characters"(ninja)로 실패하면:
# Android SDK CMake 3.22.1의 ninja 1.10이 긴 경로를 지원하지 않아서다.
# 2026-11-24에 SDK/cmake/3.22.1/bin/ninja.exe를 1.12.1로 교체함 (원본: ninja-1.10.2-backup.exe).
# SDK를 재설치하면 다시 교체해야 한다. 빠르게 빌드하려면 아키텍처를 줄인다:
#   cd android && gradlew.bat assembleDebug -PreactNativeArchitectures=x86_64,arm64-v8a

# 에뮬레이터 (AVD: PhonePatch_API36, Android 16 + Play 스토어)
# 화면 작업은 에뮬레이터, 사용 기록·감지·배터리 측정은 실제 폰
"$LOCALAPPDATA/Android/Sdk/emulator/emulator.exe" -avd PhonePatch_API36   # 켜기
adb -e install -r android/app/build/outputs/apk/debug/app-debug.apk       # -e = 에뮬레이터, -d = 실제 폰
adb -e reverse tcp:8081 tcp:8081
# 폰과 에뮬레이터를 동시에 연결하면 -e / -d 없이 쓴 adb 명령(npm run dev 포함)이
# "more than one device"로 실패한다. 이때는 하나를 빼거나 -e / -d를 붙여 직접 실행한다.

# 릴리스 APK (PC 없이 폰에서 혼자 도는 버전)
# 폴더 이름 "260513~"의 ~ 때문에 llvm-strip이 파일을 못 찾아 실패한다 → 임시 드라이브로 빌드
subst P: C:\260513~\phonePatch
cd /d P:\mobile\android && gradlew.bat assembleRelease
adb install -r --user 0 app\build\outputs\apk\release\app-release.apk
subst P: /D
# Kotlin 문자열에서 한글 조사가 변수에 바로 붙으면 변수 이름으로 읽힌다: "$legal을"(X) → "${legal}을"(O)

# 백엔드 (backend/) · Spring Boot 4.0.10 + MyBatis + Oracle 18c XE (XEPDB1, 계정 PHONEPATCH)
# DB 비밀번호는 src/main/resources/application-local.properties (git 제외, 예시는 .example)
# 테이블은 서버가 켜질 때 schema.sql로 없으면 만든다
./gradlew bootRun
# 폰(USB)에서 PC 서버로: 폰의 localhost:8080 → PC 8080
adb reverse tcp:8080 tcp:8080
```
