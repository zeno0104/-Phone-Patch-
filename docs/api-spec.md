# REST API 명세 (🟡 공동 영역)

3주차부터 작성한다. 엔드포인트를 추가할 때마다 이 문서를 먼저 고치고 구현한다.

## 공통
- Base URL: `/api/v1`
- 응답 형식: JSON
- 인증: (3주차에 결정. 후보: 기기 UUID 기반 익명 계정 → 이후 소셜 로그인)

## 엔드포인트 목록

| 메서드 | 경로 | 설명 | 주차 |
|---|---|---|---|
| POST | `/users` | 익명 사용자 생성 | 3 |
| PUT | `/users/{id}/craving-apps` | 갈망 앱 목록 저장 | 3 |
| POST | `/users/{id}/usage/daily` | 하루 사용량 업로드 | 3 |
| POST | `/users/{id}/diagnosis` | 설문 제출 → AI 유형 진단 | 4 |
| GET | `/users/{id}/gums?date=` | 그날 껌 내려받기 | 5 |
| POST | `/users/{id}/gum-events` | 껌 받기 / 그냥 열기 기록 | 6 |
| GET | `/users/{id}/weekly-plans/latest` | 이번 주 처방·리포트 | 7 |
| POST | `/users/{id}/focus-tests` | 집중력 테스트 결과 | 8 |

## 상세

(엔드포인트별 요청·응답 예시를 여기에 추가)
