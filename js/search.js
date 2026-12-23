/* search.js — 상단 제품 검색 (모든 페이지). 제품 정보는 products.js 의 PRODUCTS 를 그대로 씀
   - 돋보기 → 검색창. 치는 대로 결과, 엔터 → Shop 검색 결과(/shop/#q=단어)
   - 검색어는 GA4 'search' 이벤트(search_term)로, 결과가 없던 검색어는 'search_no_result' 로도 남김 */
(function () {
  /* 손님이 다르게 부르는 말 → 제품에 적힌 말. 띄어쓰기 없이 적기 */
  var SAME = {
    '보온병': ['텀블러'], '보냉병': ['텀블러'], '물병': ['텀블러'], '물통': ['텀블러'], '보틀': ['텀블러'], '컵': ['텀블러', '머그'], '머그컵': ['머그'], '머그잔': ['머그'], '유리컵': ['유리머그'], '텀블라': ['텀블러'],
    '락엔락': ['락앤락'], '락액락': ['락앤락'], '락앤락텀블러': ['브랜드텀블러'], 'locknlock': ['락앤락'], 'locklock': ['락앤락'],
    '펜': ['볼펜'], '필기구': ['볼펜'], '필기류': ['볼펜'], '삼색볼펜': ['3색'], '3색볼펜': ['3색'], '메탈볼펜': ['메탈'],
    '손선풍기': ['휴대용선풍기'], '핸디선풍기': ['핸디휴대용선풍기'], '핸디팬': ['핸디휴대용선풍기'], '미니선풍기': ['휴대용선풍기'], '탁상용선풍기': ['탁상형선풍기'], '부채': ['선풍기'],
    '충전기': ['보조배터리'], '배터리': ['보조배터리'], '파워뱅크': ['보조배터리'], '밧데리': ['보조배터리'],
    '답례품': ['굿즈키트기프트세트'], '기프트세트': ['굿즈키트기프트세트'], '선물세트': ['굿즈키트기프트세트', '오설록'], '웰컴키트': ['굿즈키트기프트세트'], '굿즈키트': ['굿즈키트기프트세트'], '기념품': ['굿즈키트기프트세트'], '선물': ['굿즈키트기프트세트'],
    '손난로': ['핫팩'], '수건': ['타월'], '타올': ['타월'], '우산': ['우양산'], '양산': ['우양산'], '물티슈': ['티슈'], '방향제': ['디퓨저'],
    '녹차': ['오설록'], '티백': ['오설록'], '티세트': ['오설록'], '차세트': ['오설록'],
    '화장품': ['코스메틱'], '선크림': ['선케어', '선블럭'], '썬크림': ['선케어', '선블럭'], '선블록': ['선블럭', '선케어'], '선스틱': ['선케어'], '선쿠션': ['선케어'], '로션': ['스킨로션', '스킨밀크'], '바디워시': ['스킨워시'], '폼클렌징': ['페이스워시', '클렌징'], '마스크팩': ['페이스시트'], '닥터g': ['닥터지'], 'drg': ['닥터지'],
    '후라이팬': ['프라이팬'], '후라이펜': ['프라이팬'], '지퍼락': ['지퍼백'], '반찬통': ['보관용기', '비스프리'], '밀폐용기': ['보관용기', '비스프리'], '아이스백': ['보냉백'], '보냉가방': ['보냉백'], '에코백': ['보냉백'],
    '보온죽통': ['푸드자'], '죽통': ['푸드자'], '보온통': ['푸드자'], '보온도시락': ['푸드자'], '도시락통': ['푸드자', '보관용기'], '푸드자': ['푸드자'], '푸드쟈': ['푸드자'], '이유식용기': ['푸드자'], '이유식통': ['푸드자'], '빨대텀블러': ['듀얼원터치'], '손잡이텀블러': ['핸들', '프리플로우', '메트로머그', '마일드머그'], '핸들텀블러': ['핸들', '프리플로우'], '대용량텀블러': ['프리플로우', '메트로킹'], '세라믹코팅': ['세라믹'],
    '계산기': ['전자계산기'], '호치키스': ['스테이플러'], '커터': ['커터칼'], '칼': ['커터칼'], '자': ['북마크자'], '책갈피': ['북마크'], '문구': ['사무용품'], '사무용품': ['사무용품'], '스티커': ['스티커']
  };
  var SUGGEST = ['텀블러', '볼펜', '핫팩', '선물세트', '우산', '타월', '선풍기'];
  var EXACT = { '자': 1, '칼': 1, '컵': 1, '펜': 1 };  // 한 글자는 엉뚱한 제품에 걸려서(예: 자→자개) 바꾼 말로만 찾음

  var norm = function (s) { return String(s || '').normalize('NFC').toLowerCase().replace(/[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]/g, ''); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var idx = null;
  function index() {
    return idx || (idx = (window.PRODUCTS || []).map(function (p, i) {
      return { p: p, i: i, name: norm(p.name), cat: norm(p.cat), hay: [p.name, p.cat, p.sub, p.one].concat(p.curation || []).map(norm).join('|') };
    }));
  }
  /* 검색어 → 제품 목록 (잘 맞는 순서). 띄어 쓴 단어는 모두 들어 있어야 함 */
  window.searchProducts = function (q) {
    var words = String(q || '').trim().split(/\s+/).map(norm).filter(Boolean), all = words.join('');
    if (words.length > 1 && SAME[all]) words = [all];  // '머그 컵' = '머그컵'
    words = words.map(function (w) { return w.length > 1 ? w.replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, '') || w : w; });  // 치는 중인 'ㅂ' 같은 낱자는 빼고
    if (!words.length) return [];
    return index().map(function (x) {
      var ok = words.every(function (w) {
        return (!EXACT[w] && x.hay.indexOf(w) > -1) || (SAME[w] || []).some(function (s) { return x.hay.indexOf(s) > -1; });
      });
      if (!ok) return null;
      var alt = SAME[all] || [];
      var s = x.name.indexOf(all) === 0 ? 4 : x.cat.indexOf(all) > -1 || alt.some(function (a) { return x.cat.indexOf(a) > -1; }) ? 3
        : x.name.indexOf(all) > -1 || alt.some(function (a) { return x.name.indexOf(a) > -1; }) ? 2 : 1;
      return { p: x.p, i: x.i, s: s };
    }).filter(Boolean).sort(function (a, b) { return b.s - a.s || a.i - b.i; }).map(function (x) { return x.p; });
  };

  /* 검색어 기록 — 같은 단어는 한 페이지에서 한 번만. 이메일·전화번호처럼 보이면 남기지 않음 */
  var sent = {};
  function log(q, how) {
    q = String(q || '').trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 60);
    if (norm(q).length < 2 && !SAME[norm(q)]) return;
    if (sent[q] || /@/.test(q) || q.replace(/\D/g, '').length >= 7) return;
    sent[q] = 1;
    var n = searchProducts(q).length;
    track('search', { search_term: q, results: n, how: how });
    if (!n) track('search_no_result', { search_term: q });
  }

  var btn = document.getElementById('searchBtn');
  if (!btn) return;
  var box = document.createElement('div');
  box.className = 'sch'; box.hidden = true;
  box.innerHTML = '<div class="sch-bg" data-x></div><div class="sch-box" role="dialog" aria-modal="true" aria-label="제품 검색">' +
    '<form class="sch-form" role="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>' +
    '<input type="search" enterkeyhint="search" autocomplete="off" maxlength="60" placeholder="찾는 제품을 입력하세요" aria-label="제품 검색어">' +
    '<button type="button" class="sch-x" data-x>닫기</button></form><div class="sch-out" aria-live="polite"></div></div>';
  document.body.appendChild(box);
  var inp = box.querySelector('input'), out = box.querySelector('.sch-out'), wait;

  function chips(t) {
    return '<p class="sch-h">' + t + '</p><div class="sch-chips">' + SUGGEST.map(function (s) { return '<button type="button" data-s="' + s + '">' + s + '</button>'; }).join('') + '</div>';
  }
  function render() {
    clearTimeout(wait);
    var q = inp.value.trim();
    if (!q) { out.innerHTML = chips('이런 제품을 찾아보세요'); return; }
    var list = searchProducts(q);
    if (!list.length) {  // 한글을 치는 중간에는 잠깐 결과가 없을 수 있어서 조금 기다렸다 보여 줌
      wait = setTimeout(function () {
        out.innerHTML = '<div class="sch-none"><b>‘' + esc(q) + '’ 검색 결과가 없어요</b><p>홈페이지에 없는 제품도 제작할 수 있는지 확인해 드려요.</p>' +
          '<button type="button" class="btn btn--primary" data-quote="" data-msg="' + esc('찾는 제품: ' + q) + '">견적 문의하기</button></div>' + chips('다른 제품을 찾아보세요');
      }, 450);
      return;
    }
    out.innerHTML = '<ul class="sch-list">' + list.slice(0, 7).map(function (p) {
      return '<li><a href="' + esc(p.url) + '">' + (p.img ? '<img src="' + esc(p.img) + '" alt="" width="56" height="56">' : '<span class="sch-ph"></span>') +
        '<span><small>' + esc(p.cat) + '</small><b>' + esc(p.name) + '</b><em>' + esc(p.price) + (p.badge === 'sold' ? ' · 품절' : '') + '</em></span></a></li>';
    }).join('') + '</ul><button type="button" class="sch-all">검색 결과 ' + list.length + '개 모두 보기</button>';
  }
  function open() {
    box.hidden = false; document.body.style.overflow = 'hidden'; btn.setAttribute('aria-expanded', 'true');
    render(); inp.focus(); inp.select();
  }
  function close(keep) {
    if (box.hidden) return;
    clearTimeout(wait);
    box.hidden = true; document.body.style.overflow = ''; btn.setAttribute('aria-expanded', 'false');
    if (!keep) btn.focus({ preventScroll: true });
  }
  function all(how) {
    var q = inp.value.trim().replace(/\s+/g, ' '); if (!q) return;
    log(q, how); inp.blur(); close(true);
    location.href = (window.SITE_ROOT || '/') + 'shop/#q=' + encodeURIComponent(q);
  }
  btn.addEventListener('click', open);
  inp.addEventListener('input', render);
  box.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); all('enter'); });
  box.addEventListener('click', function (e) {
    var s = e.target.closest('[data-s]');
    if (s) { inp.value = s.getAttribute('data-s'); render(); inp.focus(); return; }
    if (e.target.closest('.sch-all')) { all('all'); return; }
    if (e.target.closest('.sch-list a')) { log(inp.value, 'click'); return; }
    if (e.target.closest('[data-quote]')) {  // 이어서 견적 팝업이 열림. 메인은 팝업 대신 아래 문의 폼으로
      log(inp.value, 'quote'); close(true);
      var cf = document.getElementById('contactForm');
      if (!document.querySelector('.qm') && cf) {
        var m = cf.querySelector('[name=message]'); if (m && !m.value) m.value = e.target.closest('[data-quote]').getAttribute('data-msg');
        cf.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    if (e.target.closest('[data-x]')) { log(inp.value, 'close'); close(); }
  });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') { log(inp.value, 'close'); close(); return; }
    var f = [].slice.call(box.querySelectorAll('input,button,a[href]')), i = f.indexOf(document.activeElement);
    if (e.key === 'Tab') {  // 검색창 안에서만 이동
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !e.isComposing) {
      var l = [inp].concat([].slice.call(box.querySelectorAll('.sch-list a'))), k = l.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
      if (l[k]) { e.preventDefault(); l[k].focus(); }
    }
  });
})();
