# 이와타가 묻는다 컬렉션

## 구성

- URL: `#/iwata`, 상세: `#/iwata/<id>`
- `iwata-catalog.js`: 닌텐도 공식 색인의 공개 메타데이터, 한국어 제목, 원문 링크, 선택 인터뷰의 자체 작성 소개·해설.
- `iwata.js`: 전용 목록, 제목 검색, 플랫폼/읽기 상태 필터, 정렬, 더 보기, 상세, 개인 기록.
- `iwata.css`: 기존 스크랩북 글꼴 및 라이트/다크 색상 변수 사용.
- `iwata-portrait.jpg`: 2011 GDC 이와타 사토루 사진. Official GDC, [원본 및 출처](https://commons.wikimedia.org/wiki/File:Satoru_Iwata_GDC_2011_(3x4_cropped).jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Commons에 게시된 크롭 파일을 수정하지 않고 사용.
- `index.html`: 일반 기사 목록 상단에 전용 탭 연결. 기존 기사 저장소와 라우트 유지.
- `sw.js`: 전용 색인·UI·허가 사진의 앱 셸 캐시.

## 범위 (2026-12-20)

일본어 공식 [社長が訊く 색인](https://www.nintendo.co.jp/corporate/links/index.html)의 149개 항목(외부 개발사 크리에이터 시리즈 색인 및 개별 링크 없는 영상판 포함)과 해당 크리에이터 시리즈의 24개 개별 편을 수록했다(총 173개). 172개 항목에 직접 일본어 원문/영상 주소가 있고, 마리오 카트 7 영상판은 공식 색인에 항목만 있어 이를 표시한다. 114개 항목에 영어 원문 링크가 있고, 추가 영어 관련 편까지 합하면 공식 [Iwata Asks 영어 색인](https://iwataasks.nintendo.com/)의 126개 주소 중 125개를 연결했다. 미포함 1개는 Reggie Asks 인터뷰이다.

한국어 제목은 정식 한국어명이 확인되지 않는 경우 설명형으로 표기했다. 일부 시리즈는 첫 편을 원문으로 연결하고, 나머지 편은 공식 페이지 자체 목차를 이용한다. 추천 7개에는 독립 작성한 한국어 소개, 개발 비화 요약, PM·QA 관점의 별도 의견, 공식 원문 사진 주소를 연결했다. 닌텐도 인터뷰 전문이나 사진 파일을 복제하지 않았다.

## 이후 콘텐츠 추가

`window.IWATA_CATALOG.entries` 배열에 다음 필드를 사용한다.

- `id`: 고정 식별자, `iwata-` 접두사. 기존 ID 변경 금지(개인 상태가 연결됨).
- `title`, `originalTitle`: 한국어 표시 제목과 공식 일본어 제목.
- `group`: `wiiu`, `n3ds`, `wii`, `ds`, `other`.
- `date`: 공식 공개일(YYYY-MM-DD, 알 수 없으면 null).
- `kind`: `interview`, `video`, `series`.
- `ja`, `en`: 공식 원문/영상 주소. 확인되지 않으면 null.
- `series`, `episode`: 개별 시리즈 편(선택).
- `description`, `featured`: 한국어 소개 및 추천 표시(선택).
- `readingNotes`: 실제 원문과 대조한 한국어 자체 작성 사실 요약 배열(선택).
- `pmThought`: 본문과 구분한 독립적 PM·QA 관점(선택).
- `sections`, `englishSections`, `photoLinks`: 실제 확인한 직접 URL 목록(`{title,url}`, 선택). 사진은 원문 링크만, 허가 범위 밖의 파일 복제 금지.

기존 일반 기사는 비공개 저장소 `index.json` 및 `articles/`를 그대로 사용한다. 이와타 컬렉션은 이미 공개된 색인 메타데이터만 공개 사이트에 둔다. 읽음 상태·즐겨찾기·메모는 기존 브라우저의 인증과 `user.json` 저장 절차를 그대로 사용한다. 외부 링크 클릭 시 읽는 중으로 표시되고, 완료는 사용자가 직접 변경한다. 브라우저 외부 페이지의 스크롤 위치는 수집하지 않는다. 


## 번역 본문 (2026-12-21 변경)
AI가 재구성한 기사(`iwata-articles.js`)와 자동 수집·번역 실험은 제거했다. 본문은 사용자가 직접 준비한 번역만 앱에서 등록하며, 비공개 저장소 `iwata/translations/`에 저장된다. 형식: `IWATA_TRANSLATION_SPEC.md`.
