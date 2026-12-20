/* 이와타가 묻는다 — 공개 색인, 개인 기록은 기존 user.json 동기화만 사용 */
(function () {
  "use strict";
  var GROUPS = [["all","전체"],["wiiu","Wii U"],["n3ds","Nintendo 3DS"],["wii","Wii"],["ds","Nintendo DS"],["other","특별 인터뷰"]];
  var STATES = [["all","전체"],["ready","본문 있음"],["link_only","본문 준비 중"],["featured","추천"],["unread","읽을 글"],["reading","읽는 중"],["done","다 읽음"],["fav","즐겨찾기"]];
  var STORAGE = "scrapbook.iwata.liststate";
  var PHOTO_SOURCE = "https://commons.wikimedia.org/wiki/File:Satoru_Iwata_GDC_2011_(3x4_cropped).jpg";
  function catalog() { return window.IWATA_CATALOG || {entries:[],sourceJa:"https://www.nintendo.co.jp/corporate/links/index.html",sourceEn:"https://iwataasks.nintendo.com/"}; }
  /* 본문 = 내가 등록한 번역(비공개 저장소 iwata/translations/). AI 재구성 기사는 쓰지 않는다. */
  function articleOf(e) { return window.IwataUser && IwataUser.has(e.id); }
  function groupLabel(k) { var g = GROUPS.filter(function (a) { return a[0] === k; })[0]; return g ? g[1] : ""; }
  function link(label,url,cls) {
    var a = h("a",cls,label);
    a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }
  function internal(label,hash,cls) { var a=h("a",cls,label); a.href=hash; return a; }
  function collectionNav(active) {
    var nav=h("nav","collection-nav"); nav.setAttribute("aria-label","스크랩북 컬렉션");
    [["articles","일반 기사","#/"],["iwata","이와타가 묻는다","#/iwata"]].forEach(function(o) {
      var a=internal(o[1],o[2],"collection-link");
      if(o[0]===active)a.setAttribute("aria-current","page");
      nav.appendChild(a);
    });
    return nav;
  }
  function state() {
    var st=lsGet(STORAGE,{});
    if (!st || typeof st !== "object") st={};
    return Object.assign({group:"all",status:"all",q:"",sort:"new",limit:36,y:0},st);
  }
  function save(st){lsSet(STORAGE,st);}
  function statusOf(e){return uitem(e.id).status || "unread";}
  function norm(s){return String(s || "").normalize("NFKC").toLowerCase();}
  function find(id){return catalog().entries.filter(function(e){return e.id===id;})[0]||null;}
  function sourceLinks() {
    var box=h("div","iwata-source-links");
    box.appendChild(link("일본어 공식 색인 ↗",catalog().sourceJa));
    box.appendChild(link("영어 공식 색인 ↗",catalog().sourceEn));
    return box;
  }
  function hero(){
    var box=h("section","iwata-hero");
    var copy=h("div","iwata-intro");
    copy.appendChild(h("p","iwata-kicker","社長が訊く · IWATA ASKS"));
    copy.appendChild(h("h1",null,"이와타가 묻는다"));
    copy.appendChild(h("p","iwata-years","2006–2015 · 닌텐도 개발자 인터뷰"));
    copy.appendChild(h("p","iwata-intro-text","닌텐도 개발자들의 이야기. 직접 준비한 한국어 번역을 등록한 인터뷰는 스크랩북에서 바로 읽을 수 있어요."));
    var total=catalog().entries.length, ready=catalog().entries.filter(articleOf).length;
    copy.appendChild(h("p","iwata-content-count","한국어 본문 "+ready+" / "+total+" · 준비 중 "+(total-ready)));
    copy.appendChild(sourceLinks());
    var fig=h("figure","iwata-portrait");
    var im=h("img");im.src="iwata-portrait.jpg";im.width=704;im.height=939;im.alt="2011년 GDC의 이와타 사토루";im.decoding="async";
    im.addEventListener("error",function(){fig.hidden=true;});
    fig.appendChild(im);
    var cap=h("figcaption");cap.appendChild(link("Official GDC",PHOTO_SOURCE));cap.appendChild(document.createTextNode(" · "));cap.appendChild(link("CC BY 2.0","https://creativecommons.org/licenses/by/2.0/"));fig.appendChild(cap);
    box.appendChild(copy);box.appendChild(fig);return box;
  }
  function chip(label,on,action,count){
    var b=h("button","chip",label);b.type="button";b.setAttribute("aria-pressed",!!on);
    if(count!=null)b.appendChild(h("span","n",String(count)));
    b.addEventListener("click",action);return b;
  }
  function renderIwataList(){
    var st=state(), data=catalog().entries;
    $app.innerHTML="";
    $app.appendChild(topbar({right:[themeBtn(),iconBtn("gear","설정",null,"#/settings")]}));
    var main=h("main","wrap iwata-main");
    main.appendChild(collectionNav("iwata"));main.appendChild(hero());
    var head=h("div","list-head iwata-list-head");
    var q=h("input","search");q.type="search";q.placeholder="게임 제목, 일본어 제목, 시리즈 검색";q.value=st.q;q.setAttribute("aria-label","이와타 인터뷰 검색");head.appendChild(q);
    var group=h("div","filters");group.setAttribute("aria-label","플랫폼");head.appendChild(group);
    var filters=h("div","filters");filters.setAttribute("aria-label","읽기 상태");head.appendChild(filters);main.appendChild(head);
    var info=h("div","iwata-results");
    var results=h("span","muted");results.setAttribute("aria-live","polite");info.appendChild(results);
    var sort=h("select","sort");sort.setAttribute("aria-label","인터뷰 정렬");
    [["new","최근 공개순"],["old","오래된 순"],["title","제목순"]].forEach(function(o){var p=h("option",null,o[1]);p.value=o[0];sort.appendChild(p);});sort.value=st.sort;
    sort.addEventListener("change",function(){st.sort=sort.value;reset();});info.appendChild(sort);main.appendChild(info);
    var ul=h("ul","items compact iwata-items");main.appendChild(ul);
    var footer=h("div","iwata-footer");main.appendChild(footer);$app.appendChild(main);
    function reset(){st.limit=36;st.y=0;save(st);paint();}
    function paint(){
      var cnt=main.querySelector(".iwata-hero .iwata-content-count");
      if(cnt){var total=data.length,ready=data.filter(articleOf).length;cnt.textContent="한국어 본문 "+ready+" / "+total+" · 준비 중 "+(total-ready);}
      group.innerHTML="";filters.innerHTML="";
      GROUPS.forEach(function(g){
        var n=data.filter(function(e){return g[0]==="all"||e.group===g[0];}).length;
        group.appendChild(chip(g[1],st.group===g[0],function(){st.group=g[0];reset();},n));
      });
      var subset=data.filter(function(e){return st.group==="all"||e.group===st.group;});
      function matchStatus(e,k){return k==="all"||(k==="ready"&&!!articleOf(e))||(k==="link_only"&&!articleOf(e))||(k==="featured"&&e.featured)||(k==="fav"&&uitem(e.id).favorite)||statusOf(e)===k;}
      STATES.forEach(function(s){filters.appendChild(chip(s[1],st.status===s[0],function(){st.status=s[0];reset();},subset.filter(function(e){return matchStatus(e,s[0]);}).length));});
      var term=norm(st.q).trim().replace(/\s+/g," ");
      var list=subset.filter(function(e){return matchStatus(e,st.status)&&(!term||norm([e.title,e.originalTitle,e.series,e.description,groupLabel(e.group)].join(" ")).indexOf(term)>=0);});
      list.sort(function(a,b){
        var readyOrder=Number(!!articleOf(b))-Number(!!articleOf(a));
        if(readyOrder)return readyOrder;
        if(st.sort==="title")return a.title.localeCompare(b.title,"ko");
        if(!a.date&&!b.date)return a.title.localeCompare(b.title,"ko");if(!a.date)return 1;if(!b.date)return -1;
        return st.sort==="old"? a.date.localeCompare(b.date):b.date.localeCompare(a.date);
      });
      results.textContent=list.length+"개 항목 · 다 읽음 "+subset.filter(function(e){return statusOf(e)==="done";}).length+"개";
      ul.innerHTML="";footer.innerHTML="";
      if(!data.length){ul.appendChild(h("li","empty","색인을 불러오지 못했어요. 인터넷 연결 후 새로고침해 주세요."));return;}
      if(!list.length){ul.appendChild(h("li","empty","조건에 맞는 인터뷰가 없어요."));return;}
      var readyCount=list.filter(articleOf).length;
      // Every registered translation stays visible; paginate only the pending group.
      var limit=Math.min(list.length,readyCount+Math.max(36,st.limit||36));
      list.slice(0,limit).forEach(function(e,i){
        var isReady=!!articleOf(e);
        if(i===0||i===readyCount){
          var section=h("li","iwata-list-section "+(isReady?"iwata-section-ready":"iwata-section-pending"));
          section.appendChild(h("h2",null,isReady?"한국어 본문 있음":"본문 준비 중"));
          section.appendChild(h("span","iwata-section-count",(isReady?readyCount:list.length-readyCount)+"개"));
          ul.appendChild(section);
        }
        var li=h("li","item row"+(isReady?" iwata-ready-row":" iwata-pending-row")+(statusOf(e)==="done"?" is-done":""));
        var a=internal("","#/iwata/"+encodeURIComponent(e.id),"iwata-row-link");
        a.innerHTML="";a.addEventListener("click",function(){st.y=window.scrollY;save(st);});
        var kicker=h("div","iwata-row-meta");
        kicker.appendChild(h("span",null,groupLabel(e.group)+(e.series?" · 외부 개발사":"")));
        if(e.date)kicker.appendChild(h("span",null,fmtDate(e.date)));
        if(e.kind==="video")kicker.appendChild(h("span",null,"영상"));
        if(e.kind==="series")kicker.appendChild(h("span",null,"시리즈 색인"));
        if(!e.ja)kicker.appendChild(h("span","badge","원문 링크 없음"));
        if(statusOf(e)==="reading")kicker.appendChild(h("span","badge reading","읽는 중"));
        if(statusOf(e)==="done")kicker.appendChild(h("span","badge done","✓ 다 읽음"));
        if(uitem(e.id).favorite)kicker.appendChild(h("span","star","★"));
        if(e.featured)kicker.appendChild(h("span","iwata-pick","추천"));
        kicker.appendChild(h("span",isReady?"iwata-ready-badge":"iwata-preparing",isReady?"한국어 바로 읽기":(e.ja||e.en?"원문 링크만":"본문 준비 중")));
        a.appendChild(kicker);
        a.appendChild(h("h2",null,e.title));a.appendChild(h("div","iwata-original",e.originalTitle));
        if(e.description)a.appendChild(h("p","iwata-description",e.description));
        var meta=h("div","iwata-row-meta iwata-language");
        if(e.ja)meta.appendChild(h("span",null,e.kind==="video"?"일본어 영상":"일본어 원문"));
        if(e.en)meta.appendChild(h("span",null,"영어 원문"));
        a.appendChild(meta);li.appendChild(a);ul.appendChild(li);
      });
      if(list.length>limit){var more=h("button","btn iwata-more","더 보기 ("+limit+" / "+list.length+")");more.type="button";more.addEventListener("click",function(){st.limit+=36;save(st);paint();});footer.appendChild(more);}
      footer.appendChild(h("p","iwata-footnote","한국어 본문이 없는 항목은 준비 중이에요. 모든 인터뷰의 원문 링크와 사진 출처는 가능한 범위에서 유지합니다."));
    }
    q.addEventListener("input",debounce(function(){st.q=q.value;reset();},120));
    if(window.IwataUser)IwataUser.loadIndex().then(function(){if(view&&view.refresh===paint)paint();});
    paint();requestAnimationFrame(function(){if(st.y)window.scrollTo(0,st.y);else window.scrollTo(0,0);});
    view={refresh:paint,leave:function(){st.y=window.scrollY;save(st);}};
  }
  function renderIwataDetail(id){
    var e=find(id);$app.innerHTML="";window.scrollTo(0,0);
    if(!e){
      $app.appendChild(topbar({back:true,backHref:"#/iwata"}));
      var missing=h("main","wrap page");missing.appendChild(h("p","empty","해당 인터뷰를 찾지 못했어요."));missing.appendChild(internal("이와타 인터뷰 목록으로","#/iwata","btn"));$app.appendChild(missing);return;
    }
    var fav=iconBtn("star","즐겨찾기",function(){var active=!uitem(id).favorite;setU(id,{favorite:active});paintFavorite();toast(active?"즐겨찾기에 넣었어요":"즐겨찾기에서 뺐어요");});
    function paintFavorite(){var on=!!uitem(id).favorite;fav.querySelector("svg").setAttribute("fill",on?"currentColor":"none");fav.classList.toggle("star",on);fav.setAttribute("aria-pressed",on);}
    $app.appendChild(topbar({back:true,backHref:"#/iwata",right:[themeBtn(),fav]}));paintFavorite();
    var main=h("main","wrap iwata-detail");
    var header=h("header","art-head");
    header.appendChild(h("div","art-kick",[groupLabel(e.group),fmtDate(e.date),e.kind==="video"?"영상":e.kind==="series"?"시리즈 색인":"인터뷰"].filter(Boolean).join(" · ")));
    header.appendChild(h("h1","art-title",e.title));header.appendChild(h("p","art-orig",e.originalTitle));
    if(e.series)header.appendChild(h("p","art-sub",e.series+(e.episode?" "+e.episode+"편":"")));
    main.appendChild(header);
    var slot=h("div","iw-slot");main.appendChild(slot);
    var canEdit=e.kind==="interview"&&!!window.IwataUser;
    function editLink(label){var a=internal(label,"#/iwata/"+encodeURIComponent(id)+"/edit","btn");return a;}
    function awaiting(){
      slot.innerHTML="";
      var waiting=h("div","iwata-read-box iwata-awaiting");
      waiting.appendChild(h("h2",null,"한국어 본문 준비 중"));
      waiting.appendChild(h("p","iwata-hint","이 인터뷰는 아직 등록한 번역이 없어요."+(canEdit?" 직접 준비한 번역을 등록하면 여기서 읽을 수 있어요.":"")));
      if(canEdit){var b=h("div","btns iwt-actions");b.appendChild(editLink("번역 등록"));waiting.appendChild(b);}
      slot.appendChild(waiting);
    }
    if(canEdit){
      slot.appendChild(h("p","iw-loading","번역을 확인하는 중…"));
      IwataUser.loadDoc(id).then(function(r){
        if(!document.body.contains(slot))return;
        if(!r||!r.data||!r.data.ko){awaiting();return;}
        slot.innerHTML="";
        header.appendChild(h("p","iwata-content-count","내가 등록한 한국어 번역"));
        IwataUser.render(r.data,slot);
        var b=h("div","btns iwt-actions");b.appendChild(editLink("번역 수정"));slot.appendChild(b);
      }).catch(function(){if(document.body.contains(slot))awaiting();});
    }else awaiting();
    var src=h("section","iwata-read-box");src.appendChild(h("h2",null,"원문 읽기"));
    var actions=h("div","btns");
    function openRead(label,url,p){var a=link(label,url,p?"btn primary":"btn");a.addEventListener("click",function(){if(statusOf(e)==="unread"){setU(id,{status:"reading",openedAt:nowIso()});paintStatus();}});return a;}
    if(e.ja)actions.appendChild(openRead(e.kind==="video"?"일본어 영상 열기 ↗":"일본어 원문 열기 ↗",e.ja,true));
    if(e.en)actions.appendChild(openRead("영어 원문 열기 ↗",e.en,!e.ja));
    if(!e.ja&&!e.en)actions.appendChild(link("공식 색인 확인 ↗",catalog().sourceJa,"btn"));
    src.appendChild(actions);
    src.appendChild(h("p","iwata-hint",!e.ja?"공식 색인에 수록되어 있지만 개별 원문 주소는 제공되지 않아요.":e.kind==="video"?"공식 페이지에 등록된 영상으로 이동해요.":"공식 원문에는 전체 대화와 사진이 있어요. 일본어 페이지를 열고 Chrome 또는 Edge의 한국어 페이지 번역을 사용하면 사진과 함께 읽을 수 있어요."));
    if(!e.en&&e.ja&&e.kind!=="video")src.appendChild(h("p","iwata-hint","영어판은 공식 영어 색인에서 확인되는 대응 링크가 아직 없어요."));
    main.appendChild(src);
    if(e.description){
      var intro=h("section","iwata-detail-section");intro.appendChild(h("h2",null,"읽을거리 소개"));intro.appendChild(h("p",null,e.description));main.appendChild(intro);

    }
    function sectionLinks(title,items){
      if(!items||!items.length)return;
      var section=h("section","iwata-detail-section");section.appendChild(h("h2",null,title));var ul=h("ul","iwata-chapters");
      items.forEach(function(s){var li=h("li"),a=openRead(s.title+" ↗",s.url,false);a.className="iwata-chapter-link";li.appendChild(a);ul.appendChild(li);});
      section.appendChild(ul);main.appendChild(section);
    }
    sectionLinks("일본어 관련 편 · 목차",e.sections);
    sectionLinks("영어 관련 편",e.englishSections);
    if(e.photoLinks && e.photoLinks.length){
      var photoSec=h("section","iwata-detail-section");photoSec.appendChild(h("h2",null,"원문 사진"));
      var photoGrid=h("div","iwata-photo-links");
      e.photoLinks.forEach(function(p){photoGrid.appendChild(link(p.title+" ↗",p.url,"btn"));});
      photoSec.appendChild(photoGrid);photoSec.appendChild(h("p","iwata-footnote","닌텐도 공식 페이지의 사진 파일로 연결해요. 사진을 복제하거나 저장하지 않아요."));main.appendChild(photoSec);
    }
    if(e.kind==="series"){
      var section=h("section","iwata-detail-section");section.appendChild(h("h2",null,"외부 개발사 인터뷰 24편"));
      var ul=h("ul","iwata-chapters");
      catalog().entries.filter(function(x){return x.episode;}).sort(function(a,b){return a.episode-b.episode;}).forEach(function(x){var li=h("li");li.appendChild(internal(x.episode+"편 · "+x.title,"#/iwata/"+encodeURIComponent(x.id)));ul.appendChild(li);});section.appendChild(ul);main.appendChild(section);
    }
    var personal=h("section","art-end iwata-personal");
    personal.appendChild(h("div","sec-title","읽기 상태"));
    var stbox=h("div","seg");personal.appendChild(stbox);
    function paintStatus(){stbox.innerHTML="";["unread","reading","done"].forEach(function(s){var b=h("button",null,STATUS[s]);b.type="button";b.setAttribute("aria-pressed",statusOf(e)===s);b.addEventListener("click",function(){var old=uitem(id);setU(id,{status:s,finishedAt:s==="done"?(old.finishedAt||nowIso()):null});paintStatus();toast(STATUS[s]+"(으)로 바꿨어요");});stbox.appendChild(b);});}
    paintStatus();
    personal.appendChild(h("div","sec-title","내 메모"));
    var memo=h("textarea","memo");memo.value=uitem(id).memo||"";memo.placeholder="읽고 알게 된 내용을 적어 두세요.";memo.setAttribute("aria-label","내 메모");
    var memoState=h("div","memo-state");
    memo.addEventListener("input",function(){setU(id,{memo:memo.value});memoState.textContent="이 기기에 저장했어요. 상단에 동기화 상태가 표시돼요.";});
    personal.appendChild(memo);personal.appendChild(memoState);main.appendChild(personal);
    var source=h("section","iwata-detail-section");source.appendChild(h("h2",null,"출처"));source.appendChild(sourceLinks());source.appendChild(h("p","iwata-footnote","제목과 공개일: Nintendo 공식 색인. 원문과 사진의 권리는 각 권리자에게 있어요."));main.appendChild(source);
    $app.appendChild(main);
    view={refresh:function(){paintStatus();paintFavorite();if(document.activeElement!==memo)memo.value=uitem(id).memo||"";},leave:function(){if(dirty)queueSave(800);}};
  }
  window.collectionNav=collectionNav;
  window.renderIwataList=renderIwataList;
  window.renderIwataDetail=renderIwataDetail;
  window.iwataFind=find;
})();
