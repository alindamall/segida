/* shop.js — Shop 목록 필터: 카테고리(#pen) + 카테고리별 세부 분류(#pen/세부분류). 예전 ?cat=pen&sub=… 도 받음
   상단 검색(search.js)에서 오면 #q=단어 → 검색 결과만 잘 맞는 순서로 보여 줌 */
(function () {
  var nav = document.getElementById('shopTabs'), btns = nav ? [].slice.call(nav.querySelectorAll('button')) : [],
      list = document.getElementById('shopList'), grid = document.getElementById('shopGrid'), cnt = document.getElementById('shopCount'),
      subBoxes = [].slice.call(document.querySelectorAll('.subtabs[data-for]'));
  if (!nav) return;
  var cat = 'all', sub = '', q = '', title = document.getElementById('shopQ');
  function apply() {
    var n = 0;
    btns.forEach(function (x) { x.classList.toggle('on', x.dataset.f === cat); });
    var box = null;
    subBoxes.forEach(function (bx) { bx.hidden = bx.getAttribute('data-for') !== cat; if (!bx.hidden) box = bx; });
    if (!box || ![].some.call(box.querySelectorAll('button'), function (x) { return x.dataset.sub === sub; })) sub = '';  // 없는 세부 분류면 전체
    else box.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x.dataset.sub === sub); });
    var hit = null;
    if (q && window.searchProducts) { hit = {}; searchProducts(q).forEach(function (p, i) { hit[p.url] = i + 1; }); }
    if (title) { title.hidden = !hit; title.querySelector('b').textContent = '‘' + q + '’ 검색 결과'; }
    grid.querySelectorAll('.pcard').forEach(function (c) {
      var at = hit && hit[c.getAttribute('href')];
      c.style.order = at || '';
      var show = hit ? !!at : (cat === 'all' || c.dataset.cat === cat) && (!sub || c.dataset.sub === sub);
      c.hidden = !show; if (show) n++;
    });
    cnt.textContent = n + '개 제품';
    var on = nav.querySelector('button.on'); if (on) nav.querySelector('.wrap').scrollLeft = on.offsetLeft - 20;
    // 주소는 /shop/#pen , /shop/#gift/세부분류 (2026-12-21: ?cat= 은 검색엔진이 다른 페이지로 봐서 제목·설명 중복으로 잡힘 → # 로 바꿈)
    var b = nav.querySelector('button.on'), h = b && b.dataset.slug ? '#' + b.dataset.slug + (sub ? '/' + encodeURIComponent(sub) : '') : '';
    if (hit) h = '#q=' + encodeURIComponent(q);
    history.replaceState(null, '', location.pathname + h);
  }
  function dec(t) { try { return decodeURIComponent(t); } catch (e) { return ''; } }
  function fromUrl() {
    if (location.hash.indexOf('#q=') === 0) { q = dec(location.hash.slice(3)).trim().slice(0, 60); cat = 'all'; sub = ''; apply(); return; }
    q = '';
    var qs = new URLSearchParams(location.search), m = location.hash.slice(1).split('/'),
        slug = m[0] || qs.get('cat'), s = m[0] ? dec(m[1] || '') : (qs.get('sub') || ''),
        t = slug && nav.querySelector('[data-slug="' + slug + '"]');
    cat = t ? t.dataset.f : 'all'; sub = t ? s : '';
    apply();
  }
  function toTop() {
    var top = list.getBoundingClientRect().top + scrollY - nav.offsetHeight - document.getElementById('header').offsetHeight;
    if (scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
  }
  nav.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    cat = b.dataset.f; sub = ''; q = ''; apply(); toTop();
  });
  subBoxes.forEach(function (bx) {
    bx.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      sub = b.dataset.sub; apply(); toTop();
    });
  });
  if (title) title.querySelector('button').addEventListener('click', function () { q = ''; apply(); });
  if (location.hash || location.search) fromUrl();  // 예전 ?cat= 링크도 받음
  addEventListener('hashchange', function () { fromUrl(); toTop(); });  // Shop 화면에서 메뉴의 카테고리를 눌렀을 때
})();
