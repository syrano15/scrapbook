/* 이와타가 묻는다 — 전문 읽기 화면.
 * 인터뷰 전문·번역은 공개 저장소에 없다. 비공개 저장소(scrapbook-data)의 iwata/ 를
 * 기존 토큰으로 읽어 온다: iwata/status.json(목록 표시), iwata/docs/<id>.json(본문). */
(function () {
  "use strict";
  var PREF = "scrapbook.iwata.reader";
  var ST_CACHE = "scrapbook.cache.iwata.status";
  var DOC_CACHE = "scrapbook.cache.iw.";
  var ENGINE_LABEL = { deepl: "DeepL", claude: "Claude", nllb: "NLLB(로컬)", tgemma: "TranslateGemma(로컬)" };
  var status = null, statusLoading = null;

  function prefs() { return Object.assign({ lang: "ko", engine: "" }, lsGet(PREF, {}) || {}); }
  function savePrefs(p) { lsSet(PREF, p); }

  /* ---------- 목록용 상태 ---------- */
  function cachedStatus() { if (!status) status = lsGet(ST_CACHE, null); return status; }
  function loadStatus() {
    if (statusLoading) return statusLoading;
    statusLoading = readJson("iwata/status.json").then(function (r) {
      status = r ? r.data : { items: {} };
      lsSet(ST_CACHE, status);
      return status;
    }).catch(function () { return cachedStatus(); }).then(function (s) { statusLoading = null; return s; });
    return statusLoading;
  }
  function info(id) {
    var s = cachedStatus();
    var it = s && s.items && s.items[id];
    if (!it || (it.state !== "translated" && it.state !== "source_only")) return null;
    return { korean: !!(it.complete && it.complete.length), original: true, engines: it.complete || [] };
  }

  /* ---------- 본문 ---------- */
  function loadDoc(id) {
    var key = DOC_CACHE + id;
    return readJson("iwata/docs/" + id + ".json").then(function (r) {
      if (!r) { lsDel(key); return null; }
      if (!lsSet(key, r.data)) { /* 저장 공간 부족: 화면만 보여 준다 */ }
      return r.data;
    }).catch(function (e) {
      var c = lsGet(key, null);
      if (c) return c;
      throw e;
    });
  }

  function koOf(obj, engine) {
    if (!obj || !obj.ko) return "";
    return obj.ko[engine] || obj.ko._ || "";
  }

  function render(doc, slot, opts) {
    opts = opts || {};
    var p = prefs();
    var ORDER = ["deepl", "claude", "tgemma", "nllb"];
    var engines = (doc.engines || []).slice().sort(function (x, y) { return (ORDER.indexOf(x) + 99) % 99 - (ORDER.indexOf(y) + 99) % 99; });
    var engine = engines.indexOf(p.engine) >= 0 ? p.engine : (engines[0] || "");
    var hasKo = !!engine;
    var lang = hasKo ? p.lang : "ja";

    var root = h("div", "iw-reader");
    var bar = h("div", "iw-bar");
    var seg = h("div", "seg iw-seg");
    seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "보기 언어");
    [["ko", "한국어"], ["ja", "일본어"], ["both", "대조"]].forEach(function (o) {
      var b = h("button", null, o[1]); b.type = "button";
      b.setAttribute("aria-pressed", lang === o[0]);
      if (!hasKo && o[0] !== "ja") b.disabled = true;
      b.addEventListener("click", function () { if (lang === o[0]) return; p.lang = o[0]; savePrefs(p); rerender(); });
      seg.appendChild(b);
    });
    bar.appendChild(seg);
    if (engines.length > 1) {
      var es = h("div", "seg iw-seg");
      es.setAttribute("role", "group"); es.setAttribute("aria-label", "번역 엔진");
      engines.forEach(function (en) {
        var b = h("button", null, ENGINE_LABEL[en] || en); b.type = "button";
        b.setAttribute("aria-pressed", engine === en);
        b.addEventListener("click", function () { if (engine === en) return; p.engine = en; savePrefs(p); rerender(); });
        es.appendChild(b);
      });
      bar.appendChild(es);
    }
    root.appendChild(bar);
    root.appendChild(h("p", "iw-notice", hasKo
      ? "공식 인터뷰의 개인 열람용 사본 · " + (ENGINE_LABEL[engine] || engine) + " 기계 번역. 공유하지 마세요."
      : "공식 인터뷰의 개인 열람용 사본 · 한국어 번역 전이라 일본어 원문만 있어요. 공유하지 마세요."));

    /* 목차 */
    if (doc.chapters.length > 1) {
      var toc = h("nav", "iw-toc"); toc.setAttribute("aria-label", "장 목차");
      var ol = h("ol");
      doc.chapters.forEach(function (ch) {
        var li = h("li"), b = h("button", null, chTitle(ch)); b.type = "button";
        b.addEventListener("click", function () { var t = root.querySelector('[data-ch="' + ch.n + '"]'); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); });
        li.appendChild(b); ol.appendChild(li);
      });
      toc.appendChild(ol); root.appendChild(toc);
    }

    if (doc.hero) root.appendChild(figure(doc.hero, ""));

    function chTitle(ch) {
      var t = lang === "ja" ? ch.title.ja : (koOf(ch.title, engine) || ch.title.ja);
      if (!t) return ch.n + "장";
      return (doc.chapters.length > 1 && !/^\s*[0-9０-９]+\s*[.．、]/.test(t) ? ch.n + ". " : "") + t;
    }
    function text(obj) {
      if (lang === "ja") return [obj.ja, false];
      var k = koOf(obj, engine);
      return k ? [k, false] : [obj.ja, true];
    }
    function para(obj, cls, key) {
      var wrap = document.createDocumentFragment();
      var t = text(obj);
      var p1 = h("p", cls + (t[1] ? " iw-untr" : ""), t[0]); p1.setAttribute("data-k", key);
      if (t[1]) p1.title = "번역 없음 — 원문 표시";
      wrap.appendChild(p1);
      if (lang === "both" && !t[1]) { var p2 = h("p", cls + " iw-ja", obj.ja); p2.lang = "ja"; wrap.appendChild(p2); }
      if (lang === "ja") p1.lang = "ja";
      return wrap;
    }

    doc.chapters.forEach(function (ch) {
      var sec = h("section", "iw-chapter"); sec.setAttribute("data-ch", ch.n);
      var hd = h("h2", "iw-ch-title", chTitle(ch));
      sec.appendChild(hd);
      if (lang === "both" && ch.title.ja && koOf(ch.title, engine)) { var sub = h("p", "iw-ch-ja", ch.title.ja); sub.lang = "ja"; sec.appendChild(sub); }
      ch.blocks.forEach(function (b, bi) {
        var key = ch.n + "." + bi;
        if (b.t === "say") {
          var box = h("div", "iw-say" + (b.sp && b.sp.ja === "岩田" ? " iw-iwata" : "") + (!b.sp || !b.sp.ja ? " iw-cont" : ""));
          if (b.sp && b.sp.ja) {
            var name = lang === "ja" ? b.sp.ja : (koOf(b.sp, engine) || b.sp.ja);
            box.appendChild(h("div", "iw-sp", name));
          }
          var body = h("div", "iw-body");
          b.paras.forEach(function (x, i) { body.appendChild(para(x, "iw-p", key + "." + i)); });
          b.notes.forEach(function (n, i) {
            var note = h("div", "iw-note");
            if (n.mark) note.appendChild(h("span", "iw-mark", n.mark));
            note.appendChild(para(n, "iw-note-t", key + ".n" + i));
            body.appendChild(note);
          });
          box.appendChild(body);
          sec.appendChild(box);
        } else if (b.t === "img") {
          sec.appendChild(figure(b.src, b.alt));
        } else if (b.t === "other") {
          sec.appendChild(para(b, "iw-other", key));
        }
      });
      var src = h("p", "iw-ch-src");
      var a = h("a", null, "이 장 공식 원문 ↗"); a.href = ch.url; a.target = "_blank"; a.rel = "noopener noreferrer";
      src.appendChild(a); sec.appendChild(src);
      root.appendChild(sec);
    });

    slot.innerHTML = "";
    slot.appendChild(root);

    function rerender() {
      /* 화면 위쪽에 보이던 문단을 기준으로 위치를 유지한다 */
      var anchor = null, top = 0;
      var els = slot.querySelectorAll("[data-k]");
      for (var i = 0; i < els.length; i++) { var r = els[i].getBoundingClientRect(); if (r.bottom > 60) { anchor = els[i].getAttribute("data-k"); top = r.top; break; } }
      render(doc, slot, opts);
      if (anchor) { var el = slot.querySelector('[data-k="' + anchor + '"]'); if (el) window.scrollBy(0, el.getBoundingClientRect().top - top); }
    }
  }

  function figure(src, alt) {
    var fig = h("figure", "iw-fig");
    var im = h("img"); im.loading = "lazy"; im.decoding = "async"; im.src = src; im.alt = alt || "";
    im.addEventListener("error", function () { fig.remove(); });
    fig.appendChild(im);
    return fig;
  }

  window.IwataReader = { loadStatus: loadStatus, info: info, loadDoc: loadDoc, render: render };
})();
