const STORAGE_KEY = 'elawdy_bag_rates_v1';

const DEFAULT_RATES = {
  pvc: 115,
  mat: 130,
  waste: 1.4,
  zipper: 2.22,
  slider: 0.70,
  ruler: 2.50,
  strapImported: 1.55,
  strapEmbossed: 1.00,
  strapLocal: 0.77,
  wire: 6.50,
  cover: 3.00,
  labor: 8.00
};

let rates = loadRates();
let orientation = 'lying'; // 'lying' (نايمة) or 'standing' (واقفة)
let lastReportText = '';

const $ = (id) => document.getElementById(id);

function loadRates() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return { ...DEFAULT_RATES, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.error(e);
  }
  return { ...DEFAULT_RATES };
}

function populateSettingsInputs() {
  $('ratePvc').value = rates.pvc;
  $('rateMat').value = rates.mat;
  $('rateWaste').value = rates.waste;
  $('rateZipper').value = rates.zipper;
  $('rateSlider').value = rates.slider;
  $('rateRuler').value = rates.ruler;
  $('rateStrapImported').value = rates.strapImported;
  $('rateStrapEmbossed').value = rates.strapEmbossed;
  $('rateStrapLocal').value = rates.strapLocal;
  $('rateWire').value = rates.wire;
  $('rateCover').value = rates.cover;
  $('rateLabor').value = rates.labor;
}

function saveSettingsFromInputs() {
  rates = {
    pvc: parseFloat($('ratePvc').value) || DEFAULT_RATES.pvc,
    mat: parseFloat($('rateMat').value) || DEFAULT_RATES.mat,
    waste: parseFloat($('rateWaste').value) || DEFAULT_RATES.waste,
    zipper: parseFloat($('rateZipper').value) || DEFAULT_RATES.zipper,
    slider: parseFloat($('rateSlider').value) || DEFAULT_RATES.slider,
    ruler: parseFloat($('rateRuler').value) || DEFAULT_RATES.ruler,
    strapImported: parseFloat($('rateStrapImported').value) || DEFAULT_RATES.strapImported,
    strapEmbossed: parseFloat($('rateStrapEmbossed').value) || DEFAULT_RATES.strapEmbossed,
    strapLocal: parseFloat($('rateStrapLocal').value) || DEFAULT_RATES.strapLocal,
    wire: parseFloat($('rateWire').value) || DEFAULT_RATES.wire,
    cover: parseFloat($('rateCover').value) || DEFAULT_RATES.cover,
    labor: parseFloat($('rateLabor').value) || DEFAULT_RATES.labor
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rates));
  calculate();
  showToast('✅ تم حفظ أسعار الخامات بنجاح');
  $('settingsPanel').classList.add('hidden');
}

function getZeroValue() {
  const preset = $('zeroPreset').value;
  if (preset === 'custom') {
    return parseFloat($('customZero').value) || 0.13;
  }
  return parseFloat(preset);
}

function getStrapCostAndLabel(type) {
  switch (type) {
    case 'imported': return { cost: rates.strapImported, label: 'مستورد' };
    case 'embossed': return { cost: rates.strapEmbossed, label: 'منقرش' };
    case 'local': return { cost: rates.strapLocal, label: 'محلي' };
    default: return { cost: 0, label: 'بدون' };
  }
}

function fmt(num) {
  return Number(num).toFixed(2);
}

function calculate() {
  const w = Math.max(0, parseFloat($('width').value) || 0);
  const l = Math.max(0, parseFloat($('length').value) || 0);
  const d = Math.max(0, parseFloat($('depth').value) || 0);
  const zero = getZeroValue();
  const slidersCount = Math.max(0, parseInt($('slidersCount').value, 10) || 0);
  const strapType = $('strapType').value;
  const includeWozra = $('includeWozra').checked;
  const includeRuler = $('includeRuler').checked;
  const includeWire = $('includeWire').checked;
  const includeCover = $('includeCover').checked;
  const qty = Math.max(1, parseInt($('quantity').value, 10) || 1);
  const customMargin = Math.max(0, parseFloat($('customMargin').value) || 0);

  const largeSide = Math.max(w, l);
  const smallSide = Math.min(w, l);

  // 1. PVC Meshama (الوجهين): (W + 3) * (L + 3) * 2 * waste * zero * pvcPrice
  const facesAreaM2 = ((w + 3) / 100) * ((l + 3) / 100) * 2;
  const facesWeightKg = facesAreaM2 * rates.waste * zero;
  const facesCost = facesWeightKg * rates.pvc;

  // 2. Silsila / Inflation (نفخ السلسلة)
  const silsilaLengthCm = orientation === 'lying'
    ? largeSide + (2 * smallSide) + 10
    : smallSide + (2 * largeSide) + 10;
  const silsilaLengthM = silsilaLengthCm / 100;
  const depthM = d / 100;
  const silsilaWeightKg = silsilaLengthM * depthM * rates.waste * zero;
  const silsilaCost = silsilaWeightKg * rates.pvc;

  // 3. Base / Inflation (نفخ القاعدة)
  const baseLengthCm = Math.max(0, (orientation === 'lying' ? largeSide : smallSide) - 10);
  const baseWidthCm = d + 3;
  const baseWeightKg = (baseLengthCm / 100) * (baseWidthCm / 100) * rates.waste * zero;
  const baseCost = baseWeightKg * rates.pvc;

  // 4. Zipper & Sliders (السوستة والجرارات)
  const zipperCost = silsilaLengthM * rates.zipper;
  const slidersCost = slidersCount * rates.slider;

  // 5. Wozra Mat & Biye (الوزرة والبييه)
  const perimeterM = (2 * (w + l)) / 100;
  const wozraWeightKg = includeWozra ? perimeterM * 0.12 * rates.waste * zero : 0;
  const wozraCost = wozraWeightKg * rates.mat;
  const biyeWeightKg = includeWozra ? perimeterM * 0.016 * rates.waste * zero : 0;
  const biyeCost = biyeWeightKg * rates.mat;

  // 6. Handles (اليد)
  const rulerCost = includeRuler ? rates.ruler : 0;
  const strap = getStrapCostAndLabel(strapType);
  const handlesTotalCost = rulerCost + strap.cost;

  // 7. Fixed Costs (الثوابت)
  const wireCost = includeWire ? rates.wire : 0;
  const coverCost = includeCover ? rates.cover : 0;
  const laborCost = rates.labor;

  const totalWeightGrams = Math.round((facesWeightKg + silsilaWeightKg + baseWeightKg + wozraWeightKg + biyeWeightKg) * 1000);

  const unitCost =
    facesCost +
    silsilaCost +
    baseCost +
    zipperCost +
    slidersCost +
    wozraCost +
    biyeCost +
    handlesTotalCost +
    wireCost +
    coverCost +
    laborCost;

  const unitSellCustom = unitCost * (1 + customMargin / 100);
  const price10 = unitCost * 1.10;
  const price15 = unitCost * 1.15;
  const price20 = unitCost * 1.20;

  // Update summary UI
  $('unitCostDisplay').innerHTML = `${fmt(unitCost)} <span>ج.م</span>`;
  $('customMarginLabel').textContent = customMargin;
  $('unitSellDisplay').innerHTML = `${fmt(unitSellCustom)} <span>ج.م</span>`;
  $('price10').textContent = `${fmt(price10)} ج.م`;
  $('price15').textContent = `${fmt(price15)} ج.م`;
  $('price20').textContent = `${fmt(price20)} ج.م`;
  $('totalWeightBadge').textContent = `الوزن التقريبي: ${totalWeightGrams} جم`;

  // Quantity totals
  if (qty > 1) {
    $('orderTotalsBox').classList.remove('hidden');
    $('qtyLabel').textContent = qty;
    $('totalOrderCost').textContent = `${fmt(unitCost * qty)} ج.م`;
    $('totalOrderSell').textContent = `${fmt(unitSellCustom * qty)} ج.م`;
    $('totalOrderProfit').textContent = `${fmt((unitSellCustom - unitCost) * qty)} ج.م`;
  } else {
    $('orderTotalsBox').classList.add('hidden');
  }

  // Breakdown rows
  const rows = [
    {
      name: 'الوجهين (مشمع PVC)',
      detail: `${w + 3}×${l + 3} سم × 2 | ${Math.round(facesWeightKg * 1000)} جم`,
      cost: facesCost
    },
    {
      name: 'نفخ السلسلة',
      detail: `طول ${silsilaLengthCm} سم × عمق ${d} سم | ${Math.round(silsilaWeightKg * 1000)} جم`,
      cost: silsilaCost
    },
    {
      name: 'نفخ القاعدة',
      detail: `${baseLengthCm}×${baseWidthCm} سم | ${Math.round(baseWeightKg * 1000)} جم`,
      cost: baseCost
    },
    {
      name: 'السوستة',
      detail: `${silsilaLengthM.toFixed(2)} متر × ${rates.zipper} ج.م`,
      cost: zipperCost
    },
    {
      name: 'الجرارات',
      detail: `${slidersCount} جرار × ${rates.slider} ج.م`,
      cost: slidersCost
    }
  ];

  if (includeWozra) {
    rows.push({
      name: 'وزرة مات (12 سم)',
      detail: `محيط ${perimeterM.toFixed(2)} م | ${Math.round(wozraWeightKg * 1000)} جم`,
      cost: wozraCost
    });
    rows.push({
      name: 'بييه (1.6 سم)',
      detail: `محيط ${perimeterM.toFixed(2)} م | ${Math.round(biyeWeightKg * 1000)} جم`,
      cost: biyeCost
    });
  }

  rows.push({
    name: 'اليد (مسطرة + قايش)',
    detail: `${includeRuler ? 'مسطرة عظم' : 'بدون مسطرة'} + قايش ${strap.label}`,
    cost: handlesTotalCost
  });

  if (includeWire) {
    rows.push({ name: 'السلك', detail: 'ثابت', cost: wireCost });
  }
  if (includeCover) {
    rows.push({ name: 'الكسوة', detail: 'ثابت', cost: coverCost });
  }
  rows.push({ name: 'المصنعية', detail: 'ثابت', cost: laborCost });

  $('breakdownBody').innerHTML = rows.map(r => `
    <tr>
      <td><strong>${r.name}</strong></td>
      <td><span class="detail-sub">${r.detail}</span></td>
      <td>${fmt(r.cost)} ج.م</td>
    </tr>
  `).join('');

  // Prepare WhatsApp / Copy report
  const orientLabel = orientation === 'lying' ? 'نايمة' : 'واقفة';
  const zeroLabel = Math.round(zero * 100);
  let report = `*مصنع العوضي للشنط* 🛍️\n`;
  report += `━━━━━━━━━━━━━━━\n`;
  report += `📐 *المقاس:* ${w} × ${l} × ${d} سم (${orientLabel})\n`;
  report += `📏 *الزيرو:* زيرو ${zeroLabel} | *الوزن:* ~${totalWeightGrams} جم\n`;
  report += `👜 *اليد:* ${includeRuler ? 'مسطرة عظم + ' : ''}قايش ${strap.label}\n`;
  report += `━━━━━━━━━━━━━━━\n`;
  report += `💰 *تكلفة الشنطة:* ${fmt(unitCost)} ج.م\n`;
  report += `🏷️ *سعر البيع (${customMargin}%):* ${fmt(unitSellCustom)} ج.م\n`;
  report += `• ربح 10%: ${fmt(price10)} ج.م\n`;
  report += `• ربح 15%: ${fmt(price15)} ج.م\n`;
  report += `• ربح 20%: ${fmt(price20)} ج.م\n`;
  if (qty > 1) {
    report += `━━━━━━━━━━━━━━━\n`;
    report += `📦 *الكمية:* ${qty} شنطة\n`;
    report += `💵 *إجمالي التكلفة:* ${fmt(unitCost * qty)} ج.م\n`;
    report += `💳 *إجمالي البيع:* ${fmt(unitSellCustom * qty)} ج.م\n`;
    report += `📈 *صافي الربح:* ${fmt((unitSellCustom - unitCost) * qty)} ج.م\n`;
  }
  report += `━━━━━━━━━━━━━━━\n`;
  report += `_العوضي — ابتكار بلا حدود_`;

  lastReportText = report;
}

function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => t.classList.add('hidden'), 2300);
}

// Event Listeners
document.querySelectorAll('.seg-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    orientation = btn.dataset.orientation;
    calculate();
  });
});

$('zeroPreset').addEventListener('change', (e) => {
  $('customZeroWrapper').classList.toggle('hidden', e.target.value !== 'custom');
  calculate();
});

[
  'width', 'length', 'depth', 'customZero', 'strapType', 'slidersCount',
  'includeWozra', 'includeRuler', 'includeWire', 'includeCover',
  'quantity', 'customMargin'
].forEach(id => {
  $(id).addEventListener('input', calculate);
  $(id).addEventListener('change', calculate);
});

$('toggleSettingsBtn').addEventListener('click', () => {
  $('settingsPanel').classList.toggle('hidden');
});

$('saveSettingsBtn').addEventListener('click', saveSettingsFromInputs);

$('resetSettingsBtn').addEventListener('click', () => {
  rates = { ...DEFAULT_RATES };
  localStorage.removeItem(STORAGE_KEY);
  populateSettingsInputs();
  calculate();
  showToast('🔄 تم استعادة الأسعار الافتراضية');
});

$('whatsappBtn').addEventListener('click', () => {
  const url = `https://wa.me/?text=${encodeURIComponent(lastReportText)}`;
  window.open(url, '_blank');
});

$('copyBtn').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(lastReportText);
    showToast('📋 تم نسخ التقرير بنجاح');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = lastReportText;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('📋 تم نسخ التقرير بنجاح');
  }
});

// Init
populateSettingsInputs();
calculate();
