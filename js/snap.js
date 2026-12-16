/* snap.js — 납품 사례 사진 (2026-12-16: 인스타 연동 보류 → 시트 '납품사례' 탭 + 납품사례 폴더)
   데이터: js/cases.js 의 window.CASES (build.py 가 만듦). 인스타 버전은 dev/snap_인스타연동_보류.js 에 보관
   - #snapGrid  : 납품 사례 페이지(/portfolio/) (카테고리 칩 + 벽돌식 그리드 + 크게 보기)
   - #snapStrip : 홈의 가로 한 줄 맛보기 (사례가 없으면 섹션째 숨김)
   - 카테고리는 시트 '카테고리' 칸, 비어 있으면 제목·제품·설명에 아래 단어가 있으면 자동 분류 */
(function () {
  var CATS = [
    { key: 'tumbler', label: '텀블러·머그', words: ['텀블러', '머그', '보틀', '컵'], shop: 'tumbler' },
    { key: 'pen', label: '볼펜', words: ['볼펜', '펜'], shop: 'pen' },
    { key: 'fan', label: '선풍기', words: ['선풍기', '핸디팬', '손풍기'], shop: 'fan' },
    { key: 'gift', label: '답례품·세트', words: ['답례품', '선물세트', '세트', '타월', '우산'], shop: 'gift' },
    { key: 'kitchen', label: '주방용품', words: ['주방', '밀폐', '지퍼백'], shop: 'kitchen' },
    { key: 'print', label: '인쇄·각인', words: ['각인', 'DTF', '인쇄', '실크'], shop: '' },
    { key: 'ship', label: '포장·출고', words: ['포장', '출고', '배송'], shop: '' }
  ];
  var R = window.SITE_ROOT || '/';
  var esc = function (s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function fmt(d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? m[1] + '.' + m[2] + '.' + m[3] : ''; }
  function catsOf(p) {
    if (p._cats) return p._cats;
    var picked = CATS.filter(function (k) { return k.label === p.cat; });
    var t = [p.title, p.product, p.method, p.desc].join(' ');
    p._cats = picked.length ? picked : CATS.filter(function (k) { return k.words.some(function (w) { return t.indexOf(w) > -1; }); });
    return p._cats;
  }
  function meta(p) { return [p.product, p.method, p.qty].filter(Boolean); }
  var ALBUM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="7" width="13" height="13" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/></svg>';
  function tile(p, i) {
    var im = p.imgs[0];
    return '<button type="button" class="snap-tile" data-i="' + i + '" aria-label="' + esc(p.title) + ' 크게 보기">' +
      '<img src="' + esc(im.sm) + '" alt="' + esc(p.title + (p.product ? ' ' + p.product : '')) + '" loading="lazy" width="600" height="' + Math.round(600 * im.r) + '">' +
      (p.imgs.length > 1 ? '<span class="snap-ico">' + ALBUM + '</span>' : '') +
      '<span class="snap-cap">' + esc(p.title) + '</span></button>';
  }
  var data = (window.CASES || []).filter(function (p) { return p.imgs && p.imgs.length; });
  // 노출 순서는 들어올 때마다 랜덤 (사용자 지시 2026-12-16)
  for (var s = data.length - 1; s > 0; s--) { var q = Math.floor(Math.random() * (s + 1)), tmp = data[s]; data[s] = data[q]; data[q] = tmp; }

  /* ---------- 홈: 가로 한 줄 ---------- */
  (function () {
    var strip = document.getElementById('snapStrip'); if (!strip) return;
    var sec = strip.closest('section');
    if (!data.length) { if (sec) sec.hidden = true; return; }
    strip.innerHTML = data.slice(0, 10).map(function (p) {
      return '<a class="snap-mini" href="' + R + 'portfolio/"><img src="' + esc(p.imgs[0].sm) + '" alt="' + esc(p.title) + '" loading="lazy">' +
        (p.imgs.length > 1 ? '<span class="snap-ico">' + ALBUM + '</span>' : '') + '</a>';
    }).join('');
    if (sec) sec.hidden = false;
  })();

  /* ---------- 납품 사례 페이지 ---------- */
  var grid = document.getElementById('snapGrid'); if (!grid) return;
  var chipsEl = document.getElementById('snapChips'), moreBtn = document.getElementById('snapMore'), empty = document.getElementById('snapEmpty');
  if (!data.length) { grid.hidden = true; chipsEl.hidden = true; empty.hidden = false; return; }
  var cur = 'all', shown = 24, list = data;
  // 제품·카테고리별로 나누지 않고 한 화면에 섞어서 보여줌 (사용자 지시 2026-12-16) — 칩 숨김
  chipsEl.innerHTML = ''; chipsEl.hidden = true;
  function cols() { return innerWidth >= 1024 ? 4 : innerWidth >= 640 ? 3 : 2; }
  function render() {
    list = cur === 'all' ? data : data.filter(function (p) { return catsOf(p).some(function (k) { return k.key === cur; }); });
    var n = cols(), c = [];   // 최신 사진이 왼쪽→오른쪽으로 이어지게 칸별로 나눠 담음
    for (var j = 0; j < n; j++) c.push('');
    list.slice(0, shown).forEach(function (p, i) { c[i % n] += tile(p, i); });
    grid.innerHTML = c.map(function (h) { return '<div class="snap-col">' + h + '</div>'; }).join('');
    moreBtn.hidden = list.length <= shown;
  }
  var lastN = cols(); addEventListener('resize', function () { var n = cols(); if (n !== lastN) { lastN = n; render(); } });
  chipsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-c]'); if (!b) return;
    cur = b.getAttribute('data-c'); shown = 24;
    chipsEl.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('on', t === b); });
    render();
  });
  moreBtn.addEventListener('click', function () { shown += 24; render(); });
  grid.addEventListener('click', function (e) { var t = e.target.closest('[data-i]'); if (t) openBox(+t.getAttribute('data-i'), 0); });
  render();

  /* 크게 보기 — 앞뒤 화살표: 사례 안 사진이 여러 장이면 그 사진들 먼저, 끝나면 다음 사례 */
  var box = document.getElementById('snapBox'), at = 0, pic = 0;
  function openBox(i, k) {
    at = (i + list.length) % list.length;
    var p = list[at], ks = catsOf(p), shop = ks.filter(function (x) { return x.shop; })[0];
    pic = k < 0 ? p.imgs.length - 1 : Math.min(k, p.imgs.length - 1);
    var im = p.imgs[pic];
    box.querySelector('.sb-media').innerHTML = '<img src="' + esc(im.src) + '" alt="' + esc(p.title + (p.product ? ' ' + p.product : '')) + '">' +
      (p.imgs.length > 1 ? '<span class="sb-count">' + (pic + 1) + ' / ' + p.imgs.length + '</span>' : '');
    var m = meta(p);
    box.querySelector('.sb-info').innerHTML =
      '<span class="eyebrow">' + esc(ks[0] ? ks[0].label : '납품 사례') + '</span>' +
      '<h2 class="sb-title">' + esc(p.title) + '</h2>' +
      (m.length ? '<p class="sb-meta">' + m.map(esc).join('<i>·</i>') + '</p>' : '') +
      (p.desc ? '<p class="sb-cap">' + esc(p.desc).replace(/\n/g, '<br>') + '</p>' : '') +
      (p.date ? '<p class="sb-date">' + fmt(p.date) + ' 납품</p>' : '') +
      '<div class="sb-btns">' +
      '<button type="button" class="btn btn--primary" data-quote="" data-purpose="' + esc(ks[0] ? ks[0].label : '') + '" data-msg="' + esc('납품 사례에서 본 제품 문의: ' + p.title + (p.product ? ' (' + p.product + ')' : '')) + '">이걸로 견적 문의</button>' +
      (p.url ? '<a class="btn btn--line" href="' + esc(p.url) + '">이 제품 보기</a>' : shop ? '<a class="btn btn--line" href="' + R + 'shop/?cat=' + shop.shop + '">비슷한 제품 보기</a>' : '') +
      '</div>';
    box.hidden = false; document.body.style.overflow = 'hidden';
  }
  function step(d) {
    var p = list[at];
    if (pic + d >= 0 && pic + d < p.imgs.length) openBox(at, pic + d);
    else openBox(at + d, d < 0 ? -1 : 0);
  }
  function closeBox() { box.hidden = true; document.body.style.overflow = ''; }
  box.addEventListener('click', function (e) {
    if (e.target.closest('[data-sb-close]') || e.target === box) closeBox();
    else if (e.target.closest('[data-sb-prev]')) step(-1);
    else if (e.target.closest('[data-sb-next]')) step(1);
    else if (e.target.closest('[data-quote]')) closeBox();
  });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') closeBox(); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1);
  });
})();
