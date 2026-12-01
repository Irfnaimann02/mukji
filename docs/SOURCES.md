# 먹지(Mukji) 출처 자료

발표 슬라이드와 결과보고서에 사용한 모든 수치·자료의 출처를 정리한 문서입니다.

---

## A. 외부 자료 (슬라이드 4 · 보고서 §1/§2)

| 슬라이드 수치 | 원문 내용 | 출처 |
|---|---|---|
| **국내 외국인 주민 266만 명 (인구의 5.1%)** | 2025년 11월 1일 기준 2,662,967명으로 역대 최대, 전체 인구의 5.1%. 행정안전부 자료(2026년 10월 28일 보도). 유학생 증가가 주요 요인 | Korea Times: https://www.koreatimes.co.kr/southkorea/others/20261028/foreign-resident-population-in-korea-hits-record-266-mil-as-intl-student-numbers-surge |
| **유학생 30만 명 이상** | 2025년 8월 30만 명 돌파(어학연수생 포함). 대학 재학생만 보면 153,477명(KEDI 2025) | PIE News: https://thepienews.com/south-korea-reaches-300000-international-enrolments/ · ICEF: https://monitor.icef.com/?p=48616 |
| **무슬림 관광객 100만 명 이상** ⚠️ | 36만 명(2022) → 80만 명(2023) → **100만 명 이상(2024)**; 2025년 10월까지 약 99.8만 명. ⚠️ 한국관광공사(KTO) 수치를 인용한 **2차 자료**임 | VerifyHalal: https://wire.verifyhalal.com/2025/12/31/halal-tourism-gains-momentum-in-south-korea-driven-by-muslim-friendly-dining-and-inclusive-travel-experiences/ |
| **국내 채식 인구 약 250만 명** ⚠️ | 한국채식연합의 2022년 **추정치**(2008년 15만 명). ⚠️ 공식 통계가 아닌 **민간 단체 추정치**임 | Korea Times: https://www.koreatimes.co.kr/amp/lifestyle/trends/20220325/more-established-food-brands-join-in-on-global-popularity-of-plant-based-diet |
| **일반 음식점은 알레르기 유발 성분 표시 의무 없음** ⚠️ | 알레르기 유발 성분 22종 + 영양성분 표시는 **가맹점 50개 이상인 어린이 기호식품 프랜차이즈(햄버거, 피자, 제과, 아이스크림)에만** 의무. 식품의약품안전처, 2021년 7월 14일. ⚠️ "모든 프랜차이즈"가 아니라 "**50개 이상 일부 업종**"에 해당 | 대한민국 정책브리핑 (식약처): https://www.korea.kr/multi/visualNewsView.do?newsId=148890102 |

### 추가 자료 (슬라이드 미사용, 질의응답·보고서 참고용)
| 수치 | 출처 |
|---|---|
| 무슬림 소비자 식품 지출: **1.43조 달러(2023) → 1.94조 달러(2028)** | SGIE 2024/25 (Salaam Gateway): https://salaamgateway.com/story/the-global-islamic-economy-202425-overview-muslim-consumer-market-size-and-trajectory |
| 국내 단백질 식품 시장: **813억 원(2018) → 4,500억 원(2023)**, 약 6배 (aT) | 아시아경제: https://www.asiae.co.kr/en/article/2022062709073102651 |
| 고단백 식품 생산액: **2024년 5,688억 원, 전년 대비 +24%** (식약처) | PR Newswire: https://tools.prnewswire.com/en-us/live/20823/release/20260428EN41419 |
| 국내 성인 식품 알레르기 유병률: **약 3.6~5%** (2014년 연구) | KoreaScience: https://koreascience.kr/article/JAKO201416747604718.pdf |

---

## B. 자체 설문조사 (슬라이드 2, 5 · 보고서 §2)

| 항목 | 내용 |
|---|---|
| 설문지 | Google Form "Eating out near ERICA / 에리카 근처 외식 설문" (팀 Google Drive) |
| 응답 | Google Sheet "Mukji survey responses". **n=33**, 2026년 10월 31일 ~ 11월 2일 |
| 슬라이드 2 인용문 | "I ordered topokki but suddenly there's sausage in it." / "bacon topping on pasta, sausage in tteokbokki" (주관식 응답 원문) |
| 94% | 33명 중 31명이 재료를 몰라 식당 이용을 포기하거나 나온 경험이 있음 ("자주" 12명 + "가끔" 19명) |
| 기능 선호도 차트 (슬라이드 5) | 식단 지도 25 · 메뉴별 안전/문의/회피 표시 18 · 함께 먹기 9 · AI 스캐너 6 · 한국어 카드 2 (최대 2개 선택) |
| 81% / 88% | 앱 사용 의향 26/32 (4~5점) · 리뷰 작성자의 식단이 표시되면 리뷰를 더 신뢰 29/33 |
| ⚠️ 한계 | 응답자 전원이 유학생이며 그중 32명이 할랄 식단 → 슬라이드 5와 보고서 §9에 명시 |

*위 수치는 응답 시트에서 직접 집계했습니다. Google Forms → 응답 → 요약에서 확인할 수 있습니다.*

---

## C. 프로젝트 자체 수치 (슬라이드 6~11)

| 슬라이드 수치 | 근거 |
|---|---|
| **병합된 PR 97개 이상** | github.com/Irfnaimann02/mukji 에서 `gh pr list --state merged` (11월 30일 밤 기준) |
| **이슈 54개** | `gh issue list --state all` (전체 이슈) |
| **자동화 테스트 233개 이상** | main 브랜치에서 `npm test`: 33개 스위트, 233개 테스트 |
| **SQL 마이그레이션 52개** | `supabase/sql/001` … `052` |
| **약 9,000개 장소** | `supabase/sql/033_ansan_restaurants_import.sql` (행정안전부 인허가 데이터 기반 안산 음식점 7,533곳) + 추가분; SQL 050에서 중복 26건 삭제 → 약 8,990곳 |
| 소라 / 뿌링클 사례 (슬라이드 10) | PR #148 (SQL 048), PR #153 (SQL 052); 8,000원 이상 프랜차이즈 메뉴 전수 점검 |
| "메뉴 미확인" vs "식단에 맞지 않음" 구분 | PR #151 (Aqil/Adib), #153 |
| AI 오류 사례: CARTO 지도 타일 | PR #148; PROMPTS.md에 기록 (Irfan 항목) |
| AI가 아닌 규칙 기반 코드 (슬라이드 8) | `mobile/src/logic/profile-filter.ts` → `dishStatus()` |
| 범위 설정 (Must/Should/Won't) | 팀 활동지 `docs/week-04.md`, `docs/week-05.md` (nikmar9705/aix2026f-team1) |

---

## D. 슬라이드 내 스크린샷
- **앱 화면:** 배포 사이트 https://mukji-mobile.vercel.app, 2026년 12월 1일 00:30경(KST) 휴대폰 화면 크기로 캡처: 시작 화면, 홈(채식), 프로필 식단 설정, 웹 지도, Sarai 식당 페이지(영/한), "왜?" 설명(할랄), "pizza" 검색.
- **출처 화면:** Korea Times 기사 제목(외국인 주민), 정책브리핑 기사 제목(식약처 알레르기 표시). 인용 목적으로 제목 부분만 작게 캡처.
