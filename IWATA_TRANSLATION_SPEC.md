# 「이와타가 묻는다」 내 번역 등록 형식

직접 준비한 번역만 등록한다. 번역 본문은 **비공개 저장소 `scrapbook-data`의 `iwata/translations/`** 에만 저장되고, 이 공개 저장소에는 들어가지 않는다.

## 등록 방법
앱에서 인터뷰 상세 → **번역 등록**(이미 있으면 **번역 수정**) → 한국어 번역을 붙여 넣거나 `.md`/`.txt` 파일 불러오기 → 미리 보기 → 저장.
일본어 원문도 함께 넣으면 상세 화면에서 한국어/일본어 전환 보기가 생긴다(선택).

## 본문 형식 (Markdown)
```
## 1. 장 제목

**이와타** 오늘은 잘 부탁드립니다.

**노가미** 네, 잘 부탁드립니다. (웃음)

> ※1 주석 내용

![사진 설명](https://www.nintendo.co.jp/....jpg)
```
- `## ` 장 제목 / `**화자**` 발언 / `> ` 주석 / `![설명](https 주소)` 사진(한 줄 단독). 사진은 주소로 연결만 하고 파일은 저장하지 않는다.
- 저장 파일: `iwata/translations/<인터뷰 ID>.json` `{ schema, id, title, originalTitle, source, ko, ja, note, updatedAt }`
- 목록 파일: `iwata/translations/index.json` `{ items: { <ID>: { updatedAt, chars, hasJa } } }`
- 인터뷰 ID는 `iwata-catalog.js`의 `id`를 그대로 쓴다(바꾸지 말 것 — 읽기 상태·즐겨찾기·메모가 연결됨).
