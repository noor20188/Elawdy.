/* أسعار الخامات — العوضي للاستيراد والتجارة
   كل الأسعار بتتقرأ من materials.json، فتعديل سعر = تعديل رقم واحد في الملف ده. */

const WHATSAPP_NUMBER = '201026174801';
// ضع رابط Google Sheet هنا (بصيغة CSV) ليتم تحديث الأسعار منه تلقائياً
const GOOGLE_SHEET_CSV_URL = '';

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
  const unavailable = item.available === false;
  const el = document.createElement('article');
  el.className = 'card' + (unavailable ? ' unavailable' : '');
  el.innerHTML =
    '<div class="card-media">' +
      '<img src="' + esc(item.image) + '" alt="' + esc(item.name) + '" loading="lazy" />' +
      (unavailable ? '<span class="badge-unavailable">غير متاح حالياً</span>' : '') +
    '</div>' +
    '<div class="card-body">' +
      '<h2 class="card-title">' + esc(item.name) + '</h2>' +
      '<div class="price-row">' +
        '<span class="price">' + esc(item.price) + '</span>' +
        '<span class="cur">جنيه</span>' +
        '<span class="unit">/ ' + esc(item.unit) + '</span>' +
      '</div>' +
      '<div class="meta">آخر تحديث: ' + esc(fmtDate(item.updated)) + '</div>' +
      (unavailable
        ? '<span class="btn-order btn-disabled">غير متاح حالياً</span>'
        : '<a class="btn-order" href="' + esc(orderLink(item.name)) + '" target="_blank" rel="noopener">اطلب على واتساب</a>') +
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

function parseCSVLine(line) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
      else { inQuotes = !inQuotes; }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter(function (l) { return l.trim(); });
  if (lines.length < 2) return { items: [] };
  const headers = parseCSVLine(lines[0]).map(function (h) { return h.toLowerCase(); });
  const items = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const obj = {};
    headers.forEach(function (h, idx) { obj[h] = cols[idx] || ''; });
    if (obj.name) items.push(obj);
  }
  return { items: items };
}

function loadLocal() {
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

function load() {
  if (GOOGLE_SHEET_CSV_URL) {
    fetch(GOOGLE_SHEET_CSV_URL + (GOOGLE_SHEET_CSV_URL.indexOf('?') > -1 ? '&' : '?') + 't=' + Date.now())
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then(function (csv) {
        const parsed = parseCSV(csv);
        if (parsed.items && parsed.items.length) render(parsed);
        else loadLocal();
      })
      .catch(loadLocal);
  } else {
    loadLocal();
  }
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
