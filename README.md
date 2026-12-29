# ITDA 사이트

개발을 몰라도 결과물을 확인하고 지급하는 IT 외주 플랫폼 ITDA의 사이트 코드.

## 지금 상태

- 화면 18개가 있다. 프로젝트, 금액, 업체는 모두 예시이고 화면에 "예시"라고 표시한다.
- 상담 신청만 실제로 저장된다. 슈퍼베이스 연결 값이 없으면 저장하지 않고 화면에 그렇게 알린다.
- 로그인과 회원가입은 아직 연결하지 않았다.

## 화면

| 주소 | 화면 |
|---|---|
| `/` | 메인 |
| `/how-it-works` | 이용방법 |
| `/consult` | 상담 신청 |
| `/login`, `/signup` | 로그인, 회원가입 (준비 중) |
| `/projects`, `/projects/sample` | 프로젝트 찾기, 공고 상세 |
| `/client/projects` | 의뢰자: 내 프로젝트 |
| `/client/applicants` | 의뢰자: 추천 지원자 비교 |
| `/client/contract` | 의뢰자: 계약(과업 항목과 확인 방법) |
| `/client/progress` | 의뢰자: 프로젝트 진행 |
| `/client/report` | 의뢰자: 완료 보고 |
| `/client/review` | 의뢰자: 점검 결과 |
| `/client/payment` | 의뢰자: 지급 결정 |
| `/partner/apply` | 수행자: 지원하기 |
| `/partner/progress` | 수행자: 진행·확인 요청 |
| `/manager/register` | 매니저: 프로젝트 등록 |
| `/manager/review` | 매니저: 항목별 점검 |

## 내 컴퓨터에서 보기

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 을 연다.

## 슈퍼베이스 연결

1. 슈퍼베이스 프로젝트에 `supabase/migrations/0001_consultations.sql`을 실행한다.
2. `.env.example`을 `.env.local`로 복사하고 두 값을 채운다.
3. 베르셀에는 같은 두 값을 Environment Variables에 넣는다.

## 폴더

- `src/app` 화면
- `src/components` 여러 화면이 같이 쓰는 부품
- `src/lib/sample.ts` 화면에 보여 주는 예시 자료
- `src/lib/supabase.ts` 슈퍼베이스 연결
- `supabase/migrations` DB 표를 만드는 SQL
