/* 이와타가 묻는다 — 내가 준비한 번역 등록·열람.
 * 번역 본문은 공개 저장소에 두지 않는다. 비공개 저장소(scrapbook-data)에 기존 토큰으로 저장한다.
 *   iwata/translations/index.json  등록 목록 { items: { <id>: { updatedAt, chars, hasJa } } }
 *   iwata/translations/<id>.json   { schema, id, title, ko, ja, note, updatedAt }
 * 본문 형식(Markdown): ## 장 제목 / **화자** 발언 / > 주석 / ![사진 설명](https://…) — 형식은 IWATA_TRANSLATION_SPEC.md */
(function () {
  "use strict";
  var DIR = "iwata/translations/";
  var IDX_CACHE = "scrapbook.cache.iwata.tr.index";
  var DOC_CACHE = "scrapbook.cache.iwata.tr.";
  var SUM_CACHE = "scrapbook.cache.iwata.sum.";
  var PREF = "scrapbook.iwata.tr.lang";
  var index = null, indexSha = null, loading = null;

  function cached() { if (!index) index = lsGet(IDX_CACHE, null); return index; }
  function loadIndex(force) {
    if (loading && !force) return loading;
    loading = readJson(DIR + "index.json").then(function (r) {
      index = r ? r.data : { schema: 1, items: {} };
      if (!index.items) index.items = {};
      indexSha = r ? r.sha : null;
      lsSet(IDX_CACHE, index);
      return index;
    }).catch(function () { return cached(); }).then(function (x) { loading = null; return x; });
    return loading;
  }
  function has(id) { var c = cached(); return !!(c && c.items && c.items[id]); }

  function loadDoc(id) {
    return readJson(DIR + id + ".json").then(function (r) {
      if (!r) { lsDel(DOC_CACHE + id); return null; }
      lsSet(DOC_CACHE + id, r.data);
      return { data: r.data, sha: r.sha };
    }).catch(function (e) { var c = lsGet(DOC_CACHE + id, null); if (c) return { data: c, sha: null }; throw e; });
  }

  function info(id) { var c = cached(); return (c && c.items && c.items[id]) || null; }

  /* 목록 카드용 요약(장 제목·사진 수·표지). 번역이 바뀌었을 때만 본문을 다시 읽는다. */
  function summary(id) {
    var at = (info(id) || {}).updatedAt, key = SUM_CACHE + id, hit = lsGet(key, null);
    if (hit && at && hit.at === at) return Promise.resolve(hit);
    var doc = lsGet(DOC_CACHE + id, null);
    return (doc && at && doc.updatedAt === at ? Promise.resolve({ data: doc }) : loadDoc(id)).then(function (r) {
      if (!r || !r.data) throw new Error("no doc");
      var ko = String(r.data.ko || ""), all = [], re = /!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/g, m;
      while ((m = re.exec(ko))) all.push(m[1]);
      var heads = (ko.match(/^## .+$/gm) || []).map(function (t) { return t.slice(3).trim(); });
      var num = heads.filter(function (t) { return /^\d+\.\s/.test(t); });
      var sum = { at: r.data.updatedAt, photos: all.length,
        chapters: (num.length ? num : heads.filter(function (t) { return t !== "목차"; })).map(function (t) { return t.replace(/^\d+\.\s+/, "").replace(/[*_`]/g, ""); }),
        banner: all.filter(function (u) { return /mainvisual/.test(u); })[0] || "",
        photo: all[0] || "" };
      lsSet(key, sum);
      return sum;
    });
  }

  function saveIndex(mutate) {
    /* 목록 파일은 다른 기기와 겹칠 수 있어 최신본을 다시 읽고 고친다 */
    return readJson(DIR + "index.json").then(function (r) {
      var data = r ? r.data : { schema: 1, items: {} };
      if (!data.items) data.items = {};
      mutate(data);
      data.updatedAt = nowIso();
      return writeFile(DIR + "index.json", JSON.stringify(data, null, 1), r ? r.sha : null, "이와타 번역 목록 갱신").then(function () {
        index = data; lsSet(IDX_CACHE, index);
      });
    });
  }

  function save(entry, ko, ja, note) {
    var path = DIR + entry.id + ".json";
    var doc = { schema: 1, id: entry.id, title: entry.title, originalTitle: entry.originalTitle, source: entry.ja,
      ko: ko, ja: ja || "", note: note || "", updatedAt: nowIso() };
    return readFile(path).then(function (f) {
      return writeFile(path, JSON.stringify(doc, null, 1), f ? f.sha : null, "이와타 번역 저장: " + entry.title);
    }).then(function () {
      lsSet(DOC_CACHE + entry.id, doc);
      return saveIndex(function (d) { d.items[entry.id] = { updatedAt: doc.updatedAt, chars: ko.length, hasJa: !!doc.ja }; });
    });
  }

  function remove(entry) {
    return deleteFile(DIR + entry.id + ".json", "이와타 번역 삭제: " + entry.title).then(function () {
      lsDel(DOC_CACHE + entry.id);
      return saveIndex(function (d) { delete d.items[entry.id]; });
    });
  }

  /* ---------- 본문 그리기 ---------- */
  var IMG = /^!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)\s*$/;
  function renderText(src, box) {
    var lines = String(src || "").replace(/\r/g, "").split("\n"), buf = [];
    function flush() {
      if (!buf.length) return;
      var d = h("div"); d.innerHTML = md(buf.join("\n"), { n: 0, checks: {} });
      while (d.firstChild) box.appendChild(d.firstChild);
      buf = [];
    }
    lines.forEach(function (line) {
      var m = line.trim().match(IMG);
      if (!m) { buf.push(line); return; }
      flush();
      var fig = h("figure", "iwt-fig"), im = h("img");
      im.loading = "lazy"; im.decoding = "async"; im.alt = m[1]; im.src = m[2];
      im.addEventListener("error", function () { fig.remove(); });
      fig.appendChild(im);
      if (m[1]) fig.appendChild(h("figcaption", null, m[1]));
      box.appendChild(fig);
    });
    flush();
  }

  function render(doc, slot) {
    var lang = doc.ja && lsGet(PREF, "ko") === "ja" ? "ja" : "ko";
    slot.innerHTML = "";
    var wrap = h("div", "iwt");
    if (doc.ja) {
      var seg = h("div", "seg iwt-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "보기 언어");
      [["ko", "한국어"], ["ja", "일본어"]].forEach(function (o) {
        var b = h("button", null, o[1]); b.type = "button"; b.setAttribute("aria-pressed", lang === o[0]);
        b.addEventListener("click", function () { if (lang === o[0]) return; lsSet(PREF, o[0]); render(doc, slot); });
        seg.appendChild(b);
      });
      wrap.appendChild(seg);
    }
    if (doc.note) wrap.appendChild(h("p", "iwt-note", doc.note));
    var body = h("article", "prose iwt-body"); body.setAttribute("aria-label", lang === "ja" ? "일본어 원문" : "한국어 번역");
    if (lang === "ja") body.lang = "ja";
    renderText(lang === "ja" ? doc.ja : doc.ko, body);
    wrap.appendChild(body);
    slot.appendChild(wrap);
  }

  /* ---------- 등록·수정 화면 ---------- */
  function renderEditor(entry) {
    $app.innerHTML = ""; window.scrollTo(0, 0);
    $app.appendChild(topbar({ back: true, backHref: "#/iwata/" + encodeURIComponent(entry.id), right: [themeBtn()] }));
    var main = h("main", "wrap page iwt-edit");
    main.appendChild(h("div", "art-kick", "이와타가 묻는다 · 내 번역 등록"));
    main.appendChild(h("h1", "art-title", entry.title));
    main.appendChild(h("p", "art-orig", entry.originalTitle));
    main.appendChild(h("p", "iwata-hint", "직접 준비한 번역을 붙여 넣거나 파일(.md, .txt)로 불러오세요. 비공개 저장소에만 저장돼요. 형식: ## 장 제목 · **화자** 발언 · > 주석 · ![사진 설명](사진 주소)"));

    function field(label, ph) {
      var box = h("div", "iwt-field");
      var top = h("div", "iwt-field-top"); top.appendChild(h("label", "sec-title", label));
      var file = h("input"); file.type = "file"; file.accept = ".md,.txt,text/markdown,text/plain"; file.hidden = true;
      var pick = h("button", "btn iwt-file", "파일 불러오기"); pick.type = "button";
      pick.addEventListener("click", function () { file.click(); });
      top.appendChild(pick); top.appendChild(file); box.appendChild(top);
      var ta = h("textarea", "field iwt-ta"); ta.placeholder = ph; ta.setAttribute("aria-label", label);
      file.addEventListener("change", function () {
        var f = file.files && file.files[0]; if (!f) return;
        f.text().then(function (t) { ta.value = t; ta.dispatchEvent(new Event("input")); toast(f.name + " 불러옴"); });
        file.value = "";
      });
      box.appendChild(ta); main.appendChild(box);
      return ta;
    }
    var ko = field("한국어 번역 (필수)", "## 1. 장 제목\n\n**이와타** 오늘은 잘 부탁드립니다.\n\n**노가미** 네, 잘 부탁드립니다.");
    var ja = field("일본어 원문 (선택 · 전환 보기용)", "## 1. 章のタイトル\n\n**岩田** …");
    var noteLbl = h("label", "sec-title", "메모 (선택 · 번역 출처 등)"); main.appendChild(noteLbl);
    var note = h("input", "field"); note.type = "text"; note.setAttribute("aria-label", "메모"); main.appendChild(note);

    var count = h("p", "iwata-hint");
    function upd() { count.textContent = "한국어 " + ko.value.trim().length.toLocaleString() + "자" + (ja.value.trim() ? " · 일본어 " + ja.value.trim().length.toLocaleString() + "자" : ""); }
    ko.addEventListener("input", upd); ja.addEventListener("input", upd);
    main.appendChild(count);

    var btns = h("div", "btns");
    var saveBtn = h("button", "btn primary", "저장"); saveBtn.type = "button";
    var prevBtn = h("button", "btn", "미리 보기"); prevBtn.type = "button";
    btns.appendChild(saveBtn); btns.appendChild(prevBtn);
    var delBtn = h("button", "btn danger iwt-del", "번역 삭제"); delBtn.type = "button"; delBtn.hidden = true;
    btns.appendChild(delBtn);
    main.appendChild(btns);
    var preview = h("div", "iwt-preview"); main.appendChild(preview);
    $app.appendChild(main);

    var loaded = false;
    loadDoc(entry.id).then(function (r) {
      if (r && r.data) { ko.value = r.data.ko || ""; ja.value = r.data.ja || ""; note.value = r.data.note || ""; delBtn.hidden = false; }
      loaded = true; upd();
    }).catch(function () { loaded = true; toast("기존 번역을 불러오지 못했어요"); });

    prevBtn.addEventListener("click", function () {
      preview.innerHTML = "";
      if (!ko.value.trim()) { toast("한국어 번역을 먼저 넣어 주세요"); return; }
      preview.appendChild(h("div", "sec-title", "미리 보기"));
      var slot = h("div"); preview.appendChild(slot);
      render({ ko: ko.value, ja: ja.value, note: note.value }, slot);
      preview.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    saveBtn.addEventListener("click", function () {
      if (!loaded) return;
      if (!ko.value.trim()) { toast("한국어 번역을 넣어 주세요"); return; }
      saveBtn.disabled = true; saveBtn.textContent = "저장 중…";
      save(entry, ko.value.replace(/\r/g, ""), ja.value.replace(/\r/g, ""), note.value.trim()).then(function () {
        toast("번역을 저장했어요"); location.hash = "#/iwata/" + encodeURIComponent(entry.id);
      }).catch(function (e) {
        saveBtn.disabled = false; saveBtn.textContent = "저장";
        toast("저장하지 못했어요: " + (e && e.message ? e.message : "알 수 없는 오류"));
      });
    });
    delBtn.addEventListener("click", function () {
      if (!confirm("이 인터뷰의 번역을 비공개 저장소에서 삭제할까요? 읽기 상태·즐겨찾기·메모는 그대로 남아요.")) return;
      delBtn.disabled = true;
      remove(entry).then(function () { toast("번역을 삭제했어요"); location.hash = "#/iwata/" + encodeURIComponent(entry.id); })
        .catch(function (e) { delBtn.disabled = false; toast("삭제하지 못했어요: " + (e && e.message ? e.message : "")); });
    });
    view = { refresh: function () {}, leave: function () {} };
  }

  window.IwataUser = { loadIndex: loadIndex, has: has, info: info, summary: summary, loadDoc: loadDoc, render: render, renderEditor: renderEditor };
})();
