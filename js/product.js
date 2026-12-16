/* product.js — 상품 상세 사진: 썸네일 누르기 · 화살표 · 밀어서 넘기기
   제품 사진 뒤에 이어지는 납품 사례 사진(data-cap)은 큰 사진 위에 "납품 사례 · 제목" 표시 */
(function () {
  var main = document.getElementById('pdMain'), box = document.querySelector('.pd-thumbs');
  if (!main || !box) return;
  var cap = document.getElementById('pdCap'), wrap = main.parentNode;
  var btns = [].slice.call(box.querySelectorAll('button')), at = 0;
  function show(i) {
    at = (i + btns.length) % btns.length;
    var b = btns[at], c = b.getAttribute('data-cap');
    main.src = b.dataset.src;
    if (cap) { cap.hidden = !c; cap.textContent = c ? '납품 사례 · ' + c : ''; }
    btns.forEach(function (x) { x.classList.toggle('on', x === b); });
    if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
  }
  box.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) show(btns.indexOf(b)); });
  wrap.addEventListener('click', function (e) {
    if (e.target.closest('.pd-prev')) show(at - 1);
    else if (e.target.closest('.pd-next')) show(at + 1);
  });
  var x0 = null, y0 = 0;
  wrap.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  wrap.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(at + (dx < 0 ? 1 : -1));
  });
})();
