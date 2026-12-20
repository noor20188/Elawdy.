/* أسعار الخامات — العوضي للاستيراد والتجارة
   كل الأسعار بتتقرأ من materials.json، فتعديل سعر = تعديل رقم واحد في الملف ده. */

const WHATSAPP_NUMBER = '201026174801';

const grid = document.getElementById('grid');
const chip = document.getElementById('updatedChip');
const loadError = document.getElementById('loadError');

const AR_DATE = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});

function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return isNaN(d.getTime()) ? '' : AR_DATE.format(d);
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function orderLink(name) {
  const text = 'عايز أطلب: ' + name;
  return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text);
}

function cardEl(item) {
  const el = document.createElement('article');
  el.className = 'card';
  el.innerHTML =
    '<div class="card-media">' +
      '<img src="' + esc(item.image) + '" alt="' + esc(item.name) + '" loading="lazy" />' +
    '</div>' +
    '<div class="card-body">' +
      '<h2 class="card-title">' + esc(item.name) + '</h2>' +
      '<div class="price-row">' +
        '<span class="price">' + esc(item.price) + '</span>' +
        '<span class="cur">جنيه</span>' +
        '<span class="unit">/ ' + esc(item.unit) + '</span>' +
      '</div>' +
      '<div class="meta">آخر تحديث: ' + esc(fmtDate(item.updated)) + '</div>' +
      '<a class="btn-order" href="' + esc(orderLink(item.name)) + '" target="_blank" rel="noopener">' +
        'اطلب على واتساب' +
      '</a>' +
    '</div>';
  return el;
}

function render(data) {
  const items = (data && data.items) || [];
  grid.innerHTML = '';
  if (!items.length) {
    loadError.textContent = 'مفيش خامات متاحة دلوقتي.';
    loadError.classList.remove('hidden');
    return;
  }
  items.forEach(function (item) {
    grid.appendChild(cardEl(item));
  });

  const dates = items.map(function (i) { return i.updated; }).filter(Boolean).sort();
  const latest = dates.length ? dates[dates.length - 1] : (data.updated || '');
  chip.textContent = 'آخر تحديث: ' + (fmtDate(latest) || '—');
}

function load() {
  fetch('materials.json?t=' + Date.now())
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(render)
    .catch(function () {
      loadError.classList.remove('hidden');
    });
}

/* ---------- promo video sound toggle ---------- */
(function () {
  const video = document.getElementById('promoVideo');
  const btn = document.getElementById('promoSound');
  if (!video || !btn) return;

  function paint() {
    const on = !video.muted;
    btn.textContent = on ? '🔊' : '🔇';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'كتم الصوت' : 'تشغيل الصوت');
  }

  btn.addEventListener('click', function () {
    video.muted = !video.muted;
    if (!video.muted) {
      const p = video.play();
      if (p && p.catch) p.catch(function () {});
    }
    paint();
  });

  video.addEventListener('volumechange', paint);
  paint();
})();

load();
