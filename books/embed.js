/* يعمل فقط حين يُفتح الكتاب داخل المنصة: يخفي روابط الانتقال لدروس أخرى، وزر «إلى المكتبة» يرسل إشارة للمنصة */
(function () {
  if (window.parent === window) return;
  var st = document.createElement('style');
  st.textContent = '.end p a[href$=".html"],.bar a[href="index.html"]{display:none}';
  document.head.appendChild(st);
  var nx = document.getElementById('next');
  if (nx) nx.addEventListener('click', function (e) {
    if (/المكتبة|تقييم/.test(nx.textContent)) { e.stopImmediatePropagation(); e.preventDefault(); window.parent.postMessage({ rbook: 'end' }, '*'); }
  }, true);
  new MutationObserver(function () {
    if (nx && nx.textContent.indexOf('المكتبة') >= 0) nx.textContent = 'إلى تقييم الدرس';
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
