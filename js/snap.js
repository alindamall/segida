/* snap.js — 인스타그램 현장 스냅 (실제 사이트: /api/insta → Netlify 함수)
   - #snapGrid  : 납품 사례 페이지(/portfolio/) (카테고리 칩 + 벽돌식 그리드 + 크게 보기)
   - #snapStrip : 홈의 가로 한 줄 맛보기 (게시물이 없으면 섹션째 숨김)
   - 카테고리는 게시물 글(해시태그 포함)에 아래 단어가 들어 있으면 자동 분류 */
(function () {
  var CATS = [
    { key: 'tumbler', label: '텀블러·머그', words: ['텀블러', '머그', '보틀', '컵'], shop: 'tumbler' },
    { key: 'pen', label: '볼펜', words: ['볼펜', '펜'], shop: 'pen' },
    { key: 'fan', label: '선풍기', words: ['선풍기', '핸디팬', '손풍기'], shop: 'fan' },
    { key: 'gift', label: '답례품·세트', words: ['답례품', '선물세트', '세트', '타월', '우산'], shop: 'gift' },
    { key: 'kitchen', label: '주방용품', words: ['락앤락', '주방', '밀폐', '지퍼백'], shop: 'kitchen' },
    { key: 'print', label: '인쇄·각인', words: ['각인', 'DTF', '인쇄', '실크'], shop: '' },
    { key: 'ship', label: '포장·출고', words: ['포장', '출고', '납품', '배송'], shop: '' }
  ];
  var LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  var R = window.SITE_ROOT || '/', IMG = window.IMG || '/img/';
  var esc = function (s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function fmt(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); }
  function text(c) { return String(c || '').replace(/#[^\s#]+/g, '').replace(/\n{3,}/g, '\n\n').trim(); }
  function catsOf(p) { var c = p.caption || ''; return CATS.filter(function (k) { return k.words.some(function (w) { return c.indexOf(w) > -1; }); }); }

  /* 미리보기(내 컴퓨터)에서만 쓰는 견본 — 실제 사이트에서는 절대 안 보임 */
  function sample() {
    var pics = ['site/cur-corporate-sm.webp', 'site/cur-event-sm.webp', 'site/cur-promo-sm.webp', 'site/cur-group-sm.webp', 'site/hero-sm.webp'];
    var caps = ['오늘 출고된 텀블러 각인 300개 #텀블러 #각인', '항공사 볼펜 실크인쇄 #볼펜 #인쇄', '핸디팬 DTF 작업 중 #선풍기 #DTF', '답례품 세트 포장 완료 #답례품 #포장', '머그컵 박스 출고 #머그 #출고'];
    var out = [];
    for (var i = 0; i < 18; i++) out.push({ id: 's' + i, type: i % 7 === 3 ? 'VIDEO' : (i % 5 === 1 ? 'CAROUSEL_ALBUM' : 'IMAGE'), img: IMG + pics[i % 5], caption: caps[i % 5] + (i % 3 ? '' : '\n\n작업 과정이 궁금하시면 편하게 문의 주세요.'), link: '#', date: new Date(Date.now() - i * 3 * 864e5).toISOString() });
    return { username: 'alinda (견본)', posts: out };
  }
  function load() {
    if (LOCAL) return Promise.resolve(sample());
    return fetch('/api/insta', { headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && j.posts && j.posts.length ? j : null; })
      .catch(function () { return null; });
  }
  var ICON = {
    VIDEO: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    CAROUSEL_ALBUM: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="7" width="13" height="13" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/></svg>'
  };
  function tile(p, i, cls) {
    return '<button type="button" class="' + cls + '" data-i="' + i + '" aria-label="' + esc(text(p.caption).slice(0, 40) || '현장 사진') + '">' +
      '<img src="' + esc(p.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' +
      (ICON[p.type] ? '<span class="snap-ico">' + ICON[p.type] + '</span>' : '') + '</button>';
  }

  /* ---------- 홈: 가로 한 줄 ---------- */
  function initStrip(data) {
    var strip = document.getElementById('snapStrip'); if (!strip) return;
    var sec = strip.closest('section');
    if (!data) { if (sec) sec.hidden = true; return; }
    strip.innerHTML = data.posts.slice(0, 10).map(function (p) {
      return '<a class="snap-mini" href="' + R + 'portfolio/"><img src="' + esc(p.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' + (ICON[p.type] ? '<span class="snap-ico">' + ICON[p.type] + '</span>' : '') + '</a>';
    }).join('');
    if (sec) sec.hidden = false;
  }

  /* ---------- 스냅 페이지 ---------- */
  function initGrid(data) {
    var grid = document.getElementById('snapGrid'); if (!grid) return;
    var chipsEl = document.getElementById('snapChips'), moreBtn = document.getElementById('snapMore'), empty = document.getElementById('snapEmpty');
    if (!data) { grid.hidden = true; if (chipsEl) chipsEl.hidden = true; if (empty) empty.hidden = false; return; }
    var posts = data.posts, cur = 'all', shown = 24, list = posts;
    var used = CATS.filter(function (k) { return posts.some(function (p) { return catsOf(p).indexOf(k) > -1; }); });
    chipsEl.innerHTML = '<button type="button" class="tab on" data-c="all">전체</button>' + used.map(function (k) { return '<button type="button" class="tab" data-c="' + k.key + '">' + k.label + '</button>'; }).join('');
    function render() {
      list = cur === 'all' ? posts : posts.filter(function (p) { return catsOf(p).some(function (k) { return k.key === cur; }); });
      var n = innerWidth >= 1024 ? 4 : innerWidth >= 640 ? 3 : 2, cols = [];   // 최신 사진이 왼쪽→오른쪽으로 이어지게 칸별로 나눠 담음
      for (var c = 0; c < n; c++) cols.push('');
      list.slice(0, shown).forEach(function (p, i) { cols[i % n] += tile(p, i, 'snap-tile'); });
      grid.innerHTML = cols.map(function (h) { return '<div class="snap-col">' + h + '</div>'; }).join('');
      moreBtn.hidden = list.length <= shown;
    }
    var lastN = 0; addEventListener('resize', function () { var n = innerWidth >= 1024 ? 4 : innerWidth >= 640 ? 3 : 2; if (n !== lastN) { lastN = n; render(); } });
    chipsEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]'); if (!b) return;
      cur = b.getAttribute('data-c'); shown = 24;
      chipsEl.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('on', t === b); });
      render();
    });
    moreBtn.addEventListener('click', function () { shown += 24; render(); });
    grid.addEventListener('click', function (e) { var t = e.target.closest('[data-i]'); if (t) openBox(+t.getAttribute('data-i')); });
    render();

    /* 크게 보기 */
    var box = document.getElementById('snapBox'), at = 0;
    function openBox(i) {
      at = (i + list.length) % list.length;
      var p = list[at], ks = catsOf(p), shop = ks.filter(function (k) { return k.shop; })[0], t = text(p.caption);
      var label = ks[0] ? ks[0].label : '현장 사진';
      box.querySelector('.sb-media').innerHTML = p.video
        ? '<video src="' + esc(p.video) + '" poster="' + esc(p.img) + '" controls playsinline></video>'
        : '<img src="' + esc(p.img) + '" alt="' + esc(t.slice(0, 60)) + '" referrerpolicy="no-referrer">';
      box.querySelector('.sb-info').innerHTML =
        '<span class="eyebrow">' + esc(label) + '</span>' +
        '<p class="sb-cap">' + (esc(t) || '알린다 현장 사진').replace(/\n/g, '<br>') + '</p>' +
        '<p class="sb-date">' + fmt(p.date) + (p.type === 'CAROUSEL_ALBUM' ? ' · 사진 여러 장' : '') + '</p>' +
        '<div class="sb-btns">' +
        '<button type="button" class="btn btn--primary" data-quote="" data-purpose="' + esc(label) + '" data-msg="' + esc('현장 스냅에서 본 제품 문의: ' + p.link) + '">이걸로 견적 문의</button>' +
        (shop ? '<a class="btn btn--line" href="' + R + 'shop/?cat=' + shop.shop + '">비슷한 제품 보기</a>' : '') +
        '<a class="sb-ig" href="' + esc(p.link) + '" target="_blank" rel="noopener">인스타그램에서 보기 →</a></div>';
      box.hidden = false; document.body.style.overflow = 'hidden';
    }
    function closeBox() { box.hidden = true; document.body.style.overflow = ''; var v = box.querySelector('video'); if (v) v.pause(); }
    box.addEventListener('click', function (e) {
      if (e.target.closest('[data-sb-close]') || e.target === box) closeBox();
      else if (e.target.closest('[data-sb-prev]')) openBox(at - 1);
      else if (e.target.closest('[data-sb-next]')) openBox(at + 1);
      else if (e.target.closest('[data-quote]')) closeBox();
    });
    document.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') closeBox(); else if (e.key === 'ArrowLeft') openBox(at - 1); else if (e.key === 'ArrowRight') openBox(at + 1);
    });
    var prof = document.getElementById('snapProfile');
    if (prof && data.username && !LOCAL) { prof.href = 'https://www.instagram.com/' + encodeURIComponent(data.username) + '/'; prof.hidden = false; }
  }

  if (!document.getElementById('snapGrid') && !document.getElementById('snapStrip')) return;
  load().then(function (d) { initStrip(d); initGrid(d); });
})();
