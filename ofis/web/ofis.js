/* Fener Dostları — Sanal Ofis istemcisi (Ajan 37)
 * Kural: dışarıdan gelen her metin textContent ile basılır; innerHTML kullanılmaz. */
(() => {
  'use strict';

  const YENILEME_MS = 2000;
  const ODALAR = [
    { ad: 'Yönetim Katı', yer: 'genis cati' },
    { ad: 'Tasarım Odası', yer: 'sol' },
    { ad: 'Bulmaca Laboratuvarı', yer: 'sag' },
    { ad: 'Mühendislik Odası', yer: 'genis' },
    { ad: 'Sanat Atölyesi', yer: 'sol' },
    { ad: 'Kalite Laboratuvarı', yer: 'sag' },
    { ad: 'Büyüme Ofisi', yer: 'sol' },
    { ad: 'Ofis Hizmetleri', yer: 'sag' },
  ];
  const DURUM_AD = { calisiyor: 'Çalışıyor', inceleniyor: 'İnceleniyor', bekliyor: 'Bekliyor', takildi: 'Takıldı' };
  const STUDYO_AD = { calisiyor: 'Çalışıyor', duraklatildi: 'Duraklatıldı', duraklat: 'Duraklatıldı', durdu: 'Durdu', dur: 'Durdu' };
  const KOMUT_AD = {
    'duraklat': 'Duraklat', 'devam': 'Devam', 'dur': 'DUR', 'simdi-yayinla': 'Şimdi yayınla',
    'es-zamanli': 'Eş zamanlı ajan', 'oda-onceligi': 'Oda önceliği', 'otomatik-gonderim': 'Otomatik gönderim',
    'dinlendir': 'Dinlendir', 'uyandir': 'Uyandır', 'ajana-not': 'Ajana not', 'yeni-fikir': 'Yeni fikir',
  };
  const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- küçük yardımcılar ----------
  const $ = (s, k = document) => k.querySelector(s);
  const $$ = (s, k = document) => Array.from(k.querySelectorAll(s));
  function el(etiket, ozellik, ...cocuklar) {
    const e = document.createElement(etiket);
    if (ozellik) {
      for (const [a, d] of Object.entries(ozellik)) {
        if (d == null || d === false) continue;
        if (a === 'class') e.className = d;
        else if (a === 'text') e.textContent = d;
        else if (a === 'dataset') Object.assign(e.dataset, d);
        else e.setAttribute(a, d === true ? '' : String(d));
      }
    }
    for (const c of cocuklar) if (c != null) e.append(c instanceof Node ? c : String(c));
    return e;
  }
  function metinYaz(e, m) { m = m == null ? '' : String(m); if (e && e.textContent !== m) e.textContent = m; }
  function attrYaz(e, a, d) { d = d == null ? null : String(d); if (e.getAttribute(a) !== d) { d == null ? e.removeAttribute(a) : e.setAttribute(a, d); } }
  const noDuzelt = (n) => { const s = String(n ?? '').trim(); return /^\d{1,2}$/.test(s) ? s.padStart(2, '0') : s; };
  function saat(iso) {
    const t = new Date(iso);
    if (isNaN(t)) return '';
    return t.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  function tarihSaat(iso) {
    const t = new Date(iso);
    if (isNaN(t)) return '';
    return t.toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }
  const imza = (v) => { try { return JSON.stringify(v); } catch { return String(Math.random()); } };

  // ---------- basit, güvenli markdown (DOM düğümleriyle; HTML hiç yorumlanmaz) ----------
  function satirIci(metin) {
    const parca = document.createDocumentFragment();
    const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\((https?:\/\/[^\s)]+)\))/g;
    let son = 0, m;
    while ((m = re.exec(metin))) {
      if (m.index > son) parca.append(metin.slice(son, m.index));
      const t = m[0];
      if (t.startsWith('**')) parca.append(el('strong', { text: t.slice(2, -2) }));
      else if (t.startsWith('`')) parca.append(el('code', { text: t.slice(1, -1) }));
      else {
        const ad = t.slice(1, t.indexOf(']('));
        parca.append(el('a', { href: m[2], target: '_blank', rel: 'noopener noreferrer', text: ad }));
      }
      son = m.index + t.length;
    }
    if (son < metin.length) parca.append(metin.slice(son));
    return parca;
  }
  function markdown(metin) {
    const kok = document.createDocumentFragment();
    if (!metin) return kok;
    const satirlar = String(metin).replace(/\r\n?/g, '\n').split('\n');
    let liste = null, paragraf = null, kod = null;
    const kapat = () => { liste = null; paragraf = null; };
    for (const ham of satirlar) {
      if (kod) {
        if (/^\s*```/.test(ham)) { kod = null; continue; }
        kod.textContent += (kod.textContent ? '\n' : '') + ham;
        continue;
      }
      if (/^\s*```/.test(ham)) { kapat(); const pre = el('pre'); kod = el('code'); pre.append(kod); kok.append(pre); continue; }
      const s = ham.trimEnd();
      if (!s.trim()) { kapat(); continue; }
      let m;
      if ((m = s.match(/^(#{1,4})\s+(.*)$/))) { kapat(); const h = el('h' + m[1].length); h.append(satirIci(m[2])); kok.append(h); continue; }
      if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(s)) { kapat(); kok.append(el('hr')); continue; }
      if ((m = s.match(/^\s*>\s?(.*)$/))) { kapat(); const b = el('blockquote'); b.append(satirIci(m[1])); kok.append(b); continue; }
      const madde = s.match(/^\s*[-*+]\s+(.*)$/);
      const sirali = s.match(/^\s*\d+[.)]\s+(.*)$/);
      if (madde || sirali) {
        const tur = madde ? 'ul' : 'ol';
        if (!liste || liste.tagName.toLowerCase() !== tur) { paragraf = null; liste = el(tur); kok.append(liste); }
        const li = el('li'); li.append(satirIci((madde || sirali)[1])); liste.append(li);
        continue;
      }
      if (liste && /^\s{2,}/.test(ham)) { liste.lastChild.append(' ', satirIci(s.trim())); continue; }
      liste = null;
      if (!paragraf) { paragraf = el('p'); kok.append(paragraf); } else paragraf.append(el('br'));
      paragraf.append(satirIci(s.trim()));
    }
    return kok;
  }
  function mdYaz(kap, metin, bosMetin) {
    kap.replaceChildren();
    if (metin == null || !String(metin).trim()) { kap.append(el('p', { class: 'bos', text: bosMetin })); return; }
    kap.append(markdown(metin));
  }

  // ---------- bildirim ----------
  let bildirimZaman;
  function bildir(mesaj, hata = false) {
    const b = $('#bildirim');
    b.textContent = mesaj;
    b.classList.toggle('hata', hata);
    b.classList.add('goster');
    clearTimeout(bildirimZaman);
    bildirimZaman = setTimeout(() => b.classList.remove('goster'), 2600);
  }

  // ---------- sunucu ----------
  async function komutGonder(tur, veri = {}) {
    try {
      const yanit = await fetch('/api/kontrol', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tur, veri }),
      });
      const j = await yanit.json().catch(() => ({}));
      if (!yanit.ok) throw new Error(j.hata || `HTTP ${yanit.status}`);
      bildir(`✨ Gönderildi: ${KOMUT_AD[tur] || tur}`);
      if (j.kontrol) { son.kontrol = j.kontrol; kontrolCiz(j.kontrol); ajanlariCiz(son.ajanlar, j.kontrol); }
      return true;
    } catch (e) {
      bildir(`Gönderilemedi: ${e.message}`, true);
      return false;
    }
  }

  // ---------- gök ----------
  function yildizlariKur() {
    const kap = $('#yildizlar');
    let tohum = 37;
    const rastgele = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90; i++) {
      const y = el('span', { class: 'yildiz' + (rastgele() > 0.85 ? ' buyuk' : '') });
      y.style.left = (rastgele() * 100).toFixed(2) + '%';
      y.style.top = (rastgele() * 70).toFixed(2) + '%';
      y.style.setProperty('--sure', (2 + rastgele() * 4).toFixed(2) + 's');
      y.style.setProperty('--gecikme', (-rastgele() * 6).toFixed(2) + 's');
      kap.append(y);
    }
  }

  // ---------- odalar ve masalar ----------
  const odaEl = new Map();   // oda adı -> { kok, masalar, sayi }
  const masaEl = new Map();  // ajan no -> { kok, hayvan, etiket, oda, imza }
  function odaKur(ad, yer) {
    const kok = el('section', { class: `oda ${yer}`, 'aria-label': ad, dataset: { oda: ad } });
    if (yer.includes('cati')) kok.append(el('span', { class: 'cati-sekil', 'aria-hidden': 'true' }));
    const sayi = el('small');
    kok.append(el('h2', { class: 'oda-baslik' }, el('span', { text: ad }), sayi));
    const masalar = el('div', { class: 'masalar' });
    kok.append(masalar);
    $('#agac').append(kok);
    const kayit = { kok, masalar, sayi };
    odaEl.set(ad, kayit);
    return kayit;
  }
  function odalariKur() { for (const o of ODALAR) odaKur(o.ad, o.yer); }
  function odaBul(ad) {
    const a = typeof ad === 'string' && ad.trim() ? ad.trim() : 'Diğer';
    return odaEl.get(a) || odaKur(a, 'genis');
  }
  function masaKur(no) {
    const hayvan = el('span', { class: 'hayvan' });
    const etiketNo = el('b');
    const etiketAd = el('span');
    const kok = el('button', { class: 'masa yeni', type: 'button', 'aria-pressed': 'false', dataset: { no } },
      el('span', { class: 'masa-sahne', 'aria-hidden': 'true' },
        hayvan,
        el('span', { class: 'fener' }),
        el('span', { class: 'cay', text: '☕' }),
        el('span', { class: 'zzz', text: '💤' }),
        el('span', { class: 'unlem', text: '!' })),
      el('span', { class: 'masa-tahta', 'aria-hidden': 'true' }),
      el('span', { class: 'masa-etiket' }, etiketNo, etiketAd));
    kok.addEventListener('click', () => panelAc(no));
    kok.addEventListener('animationend', () => kok.classList.remove('yeni'), { once: true });
    const kayit = { kok, hayvan, etiketNo, etiketAd, oda: null, imza: '' };
    masaEl.set(no, kayit);
    return kayit;
  }
  function dinleniyorMu(a, kontrol) {
    const liste = kontrol && Array.isArray(kontrol.dinlenenAjanlar) ? kontrol.dinlenenAjanlar.map(noDuzelt) : [];
    return liste.includes(noDuzelt(a.no)) || a.dinleniyor === true;
  }
  function ajanlariCiz(ajanlar, kontrol) {
    if (!Array.isArray(ajanlar)) return;
    const gorulen = new Set();
    for (const a of ajanlar) {
      if (!a || a.no == null) continue;
      const no = noDuzelt(a.no);
      gorulen.add(no);
      const m = masaEl.get(no) || masaKur(no);
      const durum = DURUM_AD[a.durum] ? a.durum : 'bekliyor';
      const dinlen = dinleniyorMu(a, kontrol);
      const yeniImza = imza([a.ad, a.hayvan, a.oda, durum, dinlen, a.is]);
      if (m.imza === yeniImza) continue;
      m.imza = yeniImza;
      const oda = odaBul(a.oda);
      if (m.oda !== oda) {
        // no sırasını koruyarak yerleştir
        const sonraki = Array.from(oda.masalar.children).find((c) => c.dataset.no > no);
        oda.masalar.insertBefore(m.kok, sonraki || null);
        m.oda = oda;
      }
      metinYaz(m.hayvan, a.hayvan || '🐾');
      metinYaz(m.etiketNo, no);
      metinYaz(m.etiketAd, a.ad || a.kisa || '');
      attrYaz(m.kok, 'data-durum', durum);
      attrYaz(m.kok, 'data-dinleniyor', dinlen ? 'true' : 'false');
      const baslik = `${no} · ${a.ad || ''} — ${DURUM_AD[durum]}${dinlen ? ' (dinleniyor)' : ''}${a.is ? `\n${a.is}` : ''}`;
      attrYaz(m.kok, 'title', baslik);
      attrYaz(m.kok, 'aria-label', baslik);
    }
    for (const [no, m] of masaEl) {
      if (!gorulen.has(no)) { m.kok.remove(); masaEl.delete(no); }
    }
    for (const [ad, o] of odaEl) {
      const n = o.masalar.children.length;
      metinYaz(o.sayi, n ? `${n} dost` : 'boş');
      if (ad === 'Diğer' || !ODALAR.some((x) => x.ad === ad)) o.kok.hidden = n === 0;
    }
    if (acikAjan) panelGuncelle();
  }

  // ---------- ateş böceği (devir animasyonu) ----------
  function atesBocegiUcur(kimden, kime) {
    if ($('#sahne').hidden) return;
    const a = masaEl.get(noDuzelt(kimden));
    const b = masaEl.get(noDuzelt(kime));
    if (!a || !b || a === b) return;
    const sahne = $('#sahne').getBoundingClientRect();
    const merkez = (m) => {
      const r = m.kok.querySelector('.fener').getBoundingClientRect();
      return { x: r.left + r.width / 2 - sahne.left, y: r.top + r.height / 2 - sahne.top };
    };
    const p0 = merkez(a), p1 = merkez(b);
    const bocek = el('span', { class: 'ates-bocegi' });
    $('#ucuslar').append(bocek);
    if (azHareket.matches) {
      const anim = bocek.animate([
        { transform: `translate(${p1.x}px, ${p1.y}px)`, opacity: 0 },
        { transform: `translate(${p1.x}px, ${p1.y}px)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${p1.x}px, ${p1.y}px)`, opacity: 0 },
      ], { duration: 1200 });
      anim.onfinish = () => bocek.remove();
      return;
    }
    const mesafe = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const yay = Math.min(160, 40 + mesafe * 0.3);
    const kare = [];
    const adim = 24;
    for (let i = 0; i <= adim; i++) {
      const t = i / adim;
      // kuadratik Bezier: tepe noktası yukarıda
      const cx = (p0.x + p1.x) / 2, cy = Math.min(p0.y, p1.y) - yay;
      const x = (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * cx + t ** 2 * p1.x;
      const y = (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * cy + t ** 2 * p1.y + Math.sin(t * Math.PI * 6) * 6;
      kare.push({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`, opacity: t < 0.08 ? t / 0.08 : t > 0.92 ? (1 - t) / 0.08 : 1 });
    }
    const anim = bocek.animate(kare, { duration: Math.min(3200, 1200 + mesafe * 2), easing: 'ease-in-out' });
    anim.onfinish = () => { bocek.remove(); b.kok.animate([{ filter: 'brightness(1.8)' }, { filter: 'none' }], { duration: 600 }); };
  }

  // ---------- günlük ----------
  let gunlukSonAnahtar = null;
  let ilkGunluk = true;
  const satirAnahtar = (s) => imza([s.zaman, s.ajan, s.olay, s.hedef]);
  function gunlukCiz(satirlar) {
    if (!Array.isArray(satirlar)) return;
    let yeniler;
    if (gunlukSonAnahtar == null) yeniler = satirlar;
    else {
      let i = -1;
      for (let k = satirlar.length - 1; k >= 0; k--) if (satirAnahtar(satirlar[k]) === gunlukSonAnahtar) { i = k; break; }
      yeniler = i >= 0 ? satirlar.slice(i + 1) : satirlar;
      if (i < 0) $('#gunluk').replaceChildren();
    }
    if (!yeniler.length) return;
    gunlukSonAnahtar = satirAnahtar(satirlar[satirlar.length - 1]);
    const liste = $('#gunluk');
    const kaydirmada = liste.scrollHeight - liste.scrollTop - liste.clientHeight < 30;
    for (const s of yeniler.slice(-80)) {
      const kim = s.ajan === 'kullanici' ? '👤 Sen' : noDuzelt(s.ajan);
      const ajan = masaEl.get(noDuzelt(s.ajan));
      const li = el('li', { class: ilkGunluk ? null : 'yeni' },
        el('time', { datetime: s.zaman, text: saat(s.zaman) }),
        el('span', { class: 'kim', text: `${ajan ? ajan.hayvan.textContent + ' ' : ''}${kim}` }),
        s.hedef != null && s.hedef !== '' ? el('span', { class: 'ok', text: `→ ${noDuzelt(s.hedef)}` }) : null,
        el('span', { class: 'olay', text: s.olay == null ? '' : String(s.olay) }));
      liste.append(li);
      if (!ilkGunluk && s.hedef != null && s.hedef !== '') atesBocegiUcur(s.ajan, s.hedef);
    }
    while (liste.children.length > 200) liste.firstChild.remove();
    if (kaydirmada || ilkGunluk) liste.scrollTop = liste.scrollHeight;
    ilkGunluk = false;
  }

  // ---------- üst şerit ----------
  function ustSeritCiz(d, k) {
    d = d || {};
    metinYaz($('#ozet'), d.ozet || '');
    attrYaz($('#ozet'), 'title', d.ozet || null);
    metinYaz($('#g-dongu'), d.dongu ?? '–');
    metinYaz($('#g-surum'), d.surum ?? '–');
    metinYaz($('#g-km'), d.kilometreTasi ?? '–');
    const km = Array.isArray(d.kilometreTaslari) ? d.kilometreTaslari.find((x) => x && x.kod === d.kilometreTasi) : null;
    metinYaz($('#g-km-ad'), km && km.ad ? km.ad : '');
    const yuzde = Math.max(0, Math.min(100, Number(d.kilometreYuzde) || 0));
    $('#g-km-dolu').style.width = yuzde + '%';
    attrYaz($('#g-km-cubuk'), 'aria-valuenow', yuzde);
    attrYaz($('#g-km-cubuk'), 'title', `%${yuzde}`);
    metinYaz($('#g-seviye'), d.dogrulanmisSeviye ?? '–');
    metinYaz($('#g-gecen'), d.test && d.test.gecen != null ? d.test.gecen : '–');
    metinYaz($('#g-kalan'), d.test && d.test.kalan != null ? d.test.kalan : '–');
    metinYaz($('#g-derleme'), d.derleme ?? '–');
    const canli = $('#g-canli');
    if (typeof d.canliAdres === 'string' && /^https?:\/\//i.test(d.canliAdres)) {
      attrYaz(canli, 'href', d.canliAdres);
      metinYaz(canli, 'Aç ↗');
      attrYaz(canli, 'title', d.canliAdres);
    } else { attrYaz(canli, 'href', null); metinYaz(canli, '–'); }
    const sd = k && k.durum ? String(k.durum) : '';
    metinYaz($('#g-studyo'), STUDYO_AD[sd] || sd || '–');
    attrYaz($('#g-studyo'), 'data-durum', sd || null);
  }

  // ---------- sekmeler ----------
  let acikSekme = 'ofis';
  function sekmeAc(ad) {
    acikSekme = ad;
    for (const b of $$('.sekmeler [role="tab"]')) b.setAttribute('aria-selected', String(b.dataset.sekme === ad));
    for (const s of $$('.sayfa')) s.hidden = s.dataset.sayfa !== ad;
    try { localStorage.setItem('ofis-sekme', ad); } catch { /* önemli değil */ }
    sekmeIcerikYenile(ad);
  }

  const sekmeImza = {};
  function degistiMi(ad, veri) { const i = imza(veri); if (sekmeImza[ad] === i) return false; sekmeImza[ad] = i; return true; }

  function islerCiz(isler, ajanlar) {
    if (!degistiMi('isler', [isler, (ajanlar || []).map((a) => [a.no, a.hayvan])])) return;
    const liste = isler && Array.isArray(isler.isler) ? isler.isler : [];
    const hayvan = new Map((ajanlar || []).map((a) => [noDuzelt(a.no), a.hayvan]));
    for (const sutun of $$('#isler-pano .sutun')) {
      const durum = sutun.dataset.durum;
      const ol = $('ol', sutun);
      const secili = liste.filter((i) => i && (i.durum === durum || (durum === 'bekliyor' && !['suruyor', 'bitti', 'takildi'].includes(i.durum))));
      secili.sort((a, b) => (Number(a.oncelik) || 9) - (Number(b.oncelik) || 9) || String(a.id).localeCompare(String(b.id), 'tr', { numeric: true }));
      metinYaz($('h2 small', sutun), `(${secili.length})`);
      ol.replaceChildren(...secili.map((i) => {
        const no = noDuzelt(i.ajan);
        const bag = Array.isArray(i.bagimli) && i.bagimli.length ? `Bağlı: ${i.bagimli.join(', ')}` : null;
        return el('li', { class: 'kart' },
          el('div', { class: 'ust' }, el('span', { text: i.id ?? '' }), el('span', { text: [i.kilometre, i.oncelik != null ? `Ö${i.oncelik}` : null].filter(Boolean).join(' · ') })),
          el('div', { class: 'baslik', text: i.baslik ?? '' }),
          el('div', { class: 'alt', text: [no ? `${hayvan.get(no) || ''} ${no}`.trim() : null, bag].filter(Boolean).join(' · ') }));
      }));
    }
  }

  function hatalarCiz(hatalar) {
    const liste = hatalar && Array.isArray(hatalar.hatalar) ? hatalar.hatalar : Array.isArray(hatalar) ? hatalar : null;
    const acik = liste ? liste.filter((h) => h && !['kapandi', 'cozuldu', 'bitti'].includes(h.durum)).length : 0;
    const rozet = $('#rozet-hata');
    rozet.hidden = !acik;
    metinYaz(rozet, acik);
    if (!degistiMi('hatalar', hatalar)) return;
    const kap = $('#hatalar-icerik');
    kap.replaceChildren();
    if (!liste) { kap.append(el('p', { class: 'bos', text: 'Hata listesi okunamadı.' })); return; }
    if (!liste.length) { kap.append(el('p', { class: 'bos', text: '🎉 Kayıtlı hata yok.' })); return; }
    const kartlar = el('div', { class: 'liste-kart' });
    for (const h of liste) {
      if (!h || typeof h !== 'object') { kartlar.append(el('div', { class: 'kart', text: String(h) })); continue; }
      const baslik = h.baslik || h.ozet || h.ad || h.mesaj || '(başlıksız)';
      const ust = [h.id, h.ciddiyet || h.oncelik, h.durum].filter((x) => x != null && x !== '').join(' · ');
      const alt = [h.ajan ? `Ajan ${noDuzelt(h.ajan)}` : null, h.zaman ? tarihSaat(h.zaman) : null].filter(Boolean).join(' · ');
      const aciklama = h.aciklama || h.ayrinti || h.detay || null;
      kartlar.append(el('div', { class: 'kart' },
        el('div', { class: 'ust' }, el('span', { text: ust })),
        el('div', { class: 'baslik', text: String(baslik) }),
        aciklama ? el('div', { text: String(aciklama) }) : null,
        alt ? el('div', { class: 'alt', text: alt }) : null));
    }
    kap.append(kartlar);
  }

  const RAPOR_BOS = {
    denge: 'Henüz denge raporu yok.',
    dongu: 'Henüz döngü raporu yok.',
    inceleme: 'Henüz inceleme raporu yok.',
  };
  function dengeCiz(denge) { raporCiz('denge', denge); }
  // Yeniden çizimde kullanıcının açtığı raporlar kapanmasın.
  function acikDetaylar(kap) { return new Set($$('details[open]', kap).map((x) => x.dataset.ad)); }
  function raporCiz(tur, liste) {
    if (!degistiMi('rapor-' + tur, liste)) return;
    const kap = $(`#${tur}-icerik`);
    const ilkCizim = !kap.querySelector('details');
    const acikAdlar = acikDetaylar(kap);
    kap.replaceChildren();
    if (!Array.isArray(liste) || !liste.length) { kap.append(el('p', { class: 'bos', text: RAPOR_BOS[tur] })); return; }
    liste.forEach((r, i) => {
      const d = el('details', { class: 'rapor', 'data-ad': r.ad });
      if (ilkCizim ? i === 0 : acikAdlar.has(String(r.ad))) d.open = true;
      d.append(el('summary', null, String(r.ad ?? ''), r.zaman ? el('time', { datetime: r.zaman, text: tarihSaat(r.zaman) }) : null));
      const md = el('div', { class: 'md' });
      md.append(markdown(r.icerik || ''));
      d.append(md);
      kap.append(d);
    });
  }
  // ---------- istekler ----------
  function istekOzetCiz(ozet) {
    const acik = ozet && Number.isFinite(Number(ozet.acik)) ? Number(ozet.acik) : null;
    metinYaz($('#g-istek'), acik == null ? '–' : acik);
    attrYaz($('#g-istek'), 'title', ozet ? `${acik} açık / ${ozet.toplam} toplam — İstekler sekmesini aç` : null);
    const rozet = $('#rozet-istek');
    rozet.hidden = !acik;
    metinYaz(rozet, acik || '');
  }
  let istekSon = null;
  function istekSuzgeci() { const s = $('input[name="istek-suzgec"]:checked'); return s ? s.value : 'acik'; }
  function istekleriCiz(veri) {
    if (veri) istekSon = veri;
    veri = istekSon;
    const suzgec = istekSuzgeci();
    if (!degistiMi('istekler', [veri, suzgec])) return;
    const kap = $('#istekler-icerik');
    const acikAdlar = acikDetaylar(kap);
    kap.replaceChildren();
    const liste = veri && Array.isArray(veri.istekler) ? veri.istekler : null;
    if (!liste) { kap.append(el('p', { class: 'bos', text: 'İstekler yükleniyor…' })); return; }
    istekOzetCiz({ acik: veri.acik, toplam: veri.toplam });
    metinYaz($('#istek-sayac'), `${veri.acik} açık · ${veri.toplam - veri.acik} kapalı`);
    const secili = liste.filter((i) => suzgec === 'hepsi' || (suzgec === 'acik' ? i.acik : !i.acik));
    if (!secili.length) {
      kap.append(el('p', { class: 'bos', text: suzgec === 'acik' ? '🎉 Açık istek yok.' : 'Bu süzgeçte istek yok.' }));
      return;
    }
    for (const i of secili) {
      const d = el('details', { class: 'rapor istek', 'data-acik': String(!!i.acik), 'data-ad': i.ad });
      if (acikAdlar.has(String(i.ad))) d.open = true;
      const yon = [i.kimden ? `Ajan ${i.kimden}` : null, i.kime ? `Ajan ${i.kime}` : null].filter(Boolean).join(' → ');
      d.append(el('summary', null,
        el('span', { class: 'istek-durum', text: i.acik ? 'Açık' : 'Yapıldı' }),
        String(i.ad ?? ''),
        yon ? el('small', { class: 'soluk', text: ' · ' + yon }) : null,
        i.zaman ? el('time', { datetime: i.zaman, text: tarihSaat(i.zaman) }) : null));
      const md = el('div', { class: 'md' });
      md.append(markdown(i.icerik || ''));
      d.append(md);
      kap.append(d);
    }
  }

  // Ağır içerik yalnızca sekmesi açıkken istenir; /api/durum hafif kalır.
  const SEKME_UCLARI = { dongu: '/api/raporlar/dongu', inceleme: '/api/raporlar/inceleme', istekler: '/api/istekler' };
  async function sekmeIcerikYenile(ad = acikSekme) {
    const uc = SEKME_UCLARI[ad];
    if (!uc) return;
    try {
      const y = await fetch(uc, { cache: 'no-store' });
      if (!y.ok) return;
      const v = await y.json();
      if (ad === 'istekler') istekleriCiz(v); else raporCiz(ad, v.raporlar);
    } catch { /* bir sonraki yenilemede yeniden denenir */ }
  }

  function metinSekmeCiz(ad, kapSecici, metin, bos) {
    if (!degistiMi(ad, metin)) return;
    mdYaz($(kapSecici), metin, bos);
  }

  // ---------- yan panel ----------
  let acikAjan = null;
  let ajanAyrinti = null;
  function perdeGuncelle() {
    const acik = !$('#yan-panel').hidden || !$('#kontrol').hidden;
    $('#perde').hidden = !acik;
  }
  async function panelAc(no) {
    kontrolKapat();
    acikAjan = no;
    ajanAyrinti = null;
    for (const [n, m] of masaEl) attrYaz(m.kok, 'aria-pressed', String(n === no));
    $('#yan-panel').hidden = false;
    perdeGuncelle();
    $('#p-not').value = '';
    panelGuncelle();
    mdYaz($('#p-ogrendiklerim'), '…', '');
    try {
      const y = await fetch(`/api/ajan/${encodeURIComponent(no)}`);
      if (!y.ok) throw new Error();
      const j = await y.json();
      if (acikAjan !== no) return;
      ajanAyrinti = j;
      mdYaz($('#p-ogrendiklerim'), j.ogrendiklerim, 'Henüz bir şey öğrenmedi.');
    } catch {
      if (acikAjan === no) mdYaz($('#p-ogrendiklerim'), null, 'Okunamadı.');
    }
    $('#yan-panel .kapat').focus({ preventScroll: true });
  }
  function panelKapat() {
    acikAjan = null;
    $('#yan-panel').hidden = true;
    for (const m of masaEl.values()) attrYaz(m.kok, 'aria-pressed', 'false');
    perdeGuncelle();
  }
  function panelGuncelle() {
    if (!acikAjan) return;
    const a = (son.ajanlar || []).find((x) => noDuzelt(x.no) === acikAjan) || (ajanAyrinti && ajanAyrinti.ajan) || { no: acikAjan };
    const durum = DURUM_AD[a.durum] ? a.durum : 'bekliyor';
    metinYaz($('#p-hayvan'), a.hayvan || '🐾');
    metinYaz($('#p-ad'), a.ad || '');
    metinYaz($('#p-no'), `Ajan ${acikAjan}`);
    metinYaz($('#p-oda'), a.oda || '');
    metinYaz($('#p-durum'), DURUM_AD[durum]);
    attrYaz($('#p-durum'), 'data-durum', durum);
    metinYaz($('#p-zaman'), a.guncelleme ? `güncelleme ${tarihSaat(a.guncelleme)}` : '');
    metinYaz($('#p-is'), a.is || '');
    const teslimler = Array.isArray(a.teslimler) ? a.teslimler.slice(0, 5) : [];
    const ti = imza(teslimler);
    const ol = $('#p-teslimler');
    if (ol.dataset.imza !== ti) {
      ol.dataset.imza = ti;
      ol.replaceChildren(...teslimler.map((t) => {
        if (t && typeof t === 'object') {
          const m = t.ozet || t.baslik || t.metin || t.is || imza(t);
          return el('li', null, String(m), t.zaman ? el('time', { datetime: t.zaman, text: tarihSaat(t.zaman) }) : null);
        }
        return el('li', { text: String(t) });
      }));
    }
    const dinlen = dinleniyorMu(a, son.kontrol);
    const d = $('#p-dinlendir');
    metinYaz(d, dinlen ? '☀️ Uyandır' : '💤 Dinlendir');
    d.dataset.tur = dinlen ? 'uyandir' : 'dinlendir';
  }

  // ---------- kontrol çekmecesi ----------
  const kaydiriciMesgul = new Set();
  function kontrolAc() {
    panelKapat();
    $('#kontrol').hidden = false;
    $('#kontrol-ac').setAttribute('aria-expanded', 'true');
    perdeGuncelle();
    $('#kontrol .kapat').focus({ preventScroll: true });
  }
  function kontrolKapat() {
    $('#kontrol').hidden = true;
    $('#kontrol-ac').setAttribute('aria-expanded', 'false');
    perdeGuncelle();
  }
  function kaydiriciBagla(input, gosterge, gonder) {
    const birak = () => kaydiriciMesgul.delete(input);
    input.addEventListener('pointerdown', () => kaydiriciMesgul.add(input));
    input.addEventListener('input', () => { kaydiriciMesgul.add(input); metinYaz(gosterge, input.value); });
    input.addEventListener('change', async () => { await gonder(Number(input.value)); birak(); });
    input.addEventListener('blur', birak);
  }
  function odaKaydiricilariKur() {
    const kap = $('#k-odalar');
    for (const o of ODALAR) {
      const deger = el('b', { text: '–' });
      const input = el('input', { type: 'range', min: 1, max: 5, step: 1, 'aria-label': `${o.ad} önceliği`, dataset: { oda: o.ad } });
      kap.append(el('label', null, el('span', null, el('span', { text: o.ad }), deger), input));
      kaydiriciBagla(input, deger, (d) => komutGonder('oda-onceligi', { oda: o.ad, deger: d }));
    }
  }
  function kontrolCiz(k) {
    if (!k) return;
    const es = $('#k-es');
    if (!kaydiriciMesgul.has(es) && k.esZamanliAjan != null) { es.value = k.esZamanliAjan; metinYaz($('#k-es-deger'), es.value); }
    const oto = $('#k-oto');
    if (document.activeElement !== oto) oto.checked = !!k.otomatikGonderim;
    const oncelik = k.odaOnceligi || {};
    for (const input of $$('#k-odalar input')) {
      if (kaydiriciMesgul.has(input)) continue;
      const d = oncelik[input.dataset.oda];
      input.value = d ?? 3;
      metinYaz(input.parentElement.querySelector('b'), input.value);
    }
    const bekleyen = (Array.isArray(k.komutlar) ? k.komutlar : []).filter((c) => c && c.uygulandi === false);
    if (!degistiMi('bekleyen', bekleyen)) return;
    $('#k-bekleyen').replaceChildren(...bekleyen.slice(-30).reverse().map((c) => {
      const v = c.veri || {};
      let ek = '';
      if (c.tur === 'es-zamanli') ek = String(v.deger);
      else if (c.tur === 'oda-onceligi') ek = `${v.oda}: ${v.deger}`;
      else if (c.tur === 'otomatik-gonderim') ek = v.acik ? 'açık' : 'kapalı';
      else if (c.tur === 'dinlendir' || c.tur === 'uyandir') ek = `Ajan ${v.no}`;
      else if (c.tur === 'ajana-not') ek = `Ajan ${v.no}: ${String(v.metin || '').slice(0, 60)}`;
      else if (c.tur === 'yeni-fikir') ek = String(v.metin || '').slice(0, 70);
      return el('li', null,
        el('span', { class: 'etiket-bekliyor', text: 'bekliyor' }),
        el('span', { text: `${KOMUT_AD[c.tur] || c.tur}${ek ? ' — ' + ek : ''}` }),
        el('time', { datetime: c.zaman, text: saat(c.zaman) }));
    }));
  }

  // ---------- ana döngü ----------
  const son = { ajanlar: [], kontrol: null };
  let bagliMi = true;
  function bagEtkin(v) {
    if (bagliMi === v) return;
    bagliMi = v;
    $('#baglanti-yok').hidden = v;
  }
  async function yenile() {
    const ctl = new AbortController();
    const zaman = setTimeout(() => ctl.abort(), 6000);
    try {
      const y = await fetch('/api/durum', { cache: 'no-store', signal: ctl.signal });
      if (!y.ok) throw new Error('HTTP ' + y.status);
      const v = await y.json();
      bagEtkin(true);
      son.ajanlar = Array.isArray(v.ajanlar) ? v.ajanlar : [];
      son.kontrol = v.kontrol;
      ustSeritCiz(v.durum, v.kontrol);
      ajanlariCiz(son.ajanlar, v.kontrol);
      gunlukCiz(v.gunluk);
      islerCiz(v.isler, son.ajanlar);
      hatalarCiz(v.hatalar);
      dengeCiz(v.denge);
      istekOzetCiz(v.istekler);
      await sekmeIcerikYenile();
      metinSekmeCiz('kararlar', '#kararlar-icerik', v.kararlar, 'Henüz karar yazılmadı.');
      metinSekmeCiz('sorular', '#sorular-icerik', v.sorular, 'Bekleyen soru yok.');
      kontrolCiz(v.kontrol);
    } catch (e) {
      bagEtkin(false);
    } finally {
      clearTimeout(zaman);
      setTimeout(yenile, YENILEME_MS);
    }
  }

  // ---------- olaylar ----------
  function baglaOlaylar() {
    for (const b of $$('.sekmeler [role="tab"]')) b.addEventListener('click', () => sekmeAc(b.dataset.sekme));
    $('#g-istek').addEventListener('click', (e) => { e.preventDefault(); sekmeAc('istekler'); });
    for (const r of $$('input[name="istek-suzgec"]')) r.addEventListener('change', () => istekleriCiz());
    $('#kontrol-ac').addEventListener('click', () => ($('#kontrol').hidden ? kontrolAc() : kontrolKapat()));
    $('#perde').addEventListener('click', () => { panelKapat(); kontrolKapat(); });
    for (const k of $$('[data-kapat]')) k.addEventListener('click', () => { panelKapat(); kontrolKapat(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { panelKapat(); kontrolKapat(); } });

    for (const b of $$('[data-komut]')) {
      b.addEventListener('click', async () => {
        const tur = b.dataset.komut;
        if (tur === 'dur' && !window.confirm('Stüdyo tamamen DURSUN mu?\nSüren işler güvenli noktaya getirilip kaydedilecek.')) return;
        if (tur === 'simdi-yayinla' && !window.confirm('Bekleyen değişiklikler şimdi yayınlansın mı?')) return;
        b.disabled = true;
        await komutGonder(tur);
        b.disabled = false;
      });
    }
    kaydiriciBagla($('#k-es'), $('#k-es-deger'), (d) => komutGonder('es-zamanli', { deger: d }));
    $('#k-oto').addEventListener('change', (e) => komutGonder('otomatik-gonderim', { acik: e.target.checked }));
    $('#k-fikir-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const t = $('#k-fikir');
      const metin = t.value.trim();
      if (!metin) { bildir('Önce fikrini yaz 🙂', true); return; }
      if (await komutGonder('yeni-fikir', { metin })) t.value = '';
    });
    $('#p-not-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const t = $('#p-not');
      const metin = t.value.trim();
      if (!acikAjan) return;
      if (!metin) { bildir('Önce notunu yaz 🙂', true); return; }
      if (await komutGonder('ajana-not', { no: acikAjan, metin })) t.value = '';
    });
    $('#p-dinlendir').addEventListener('click', async (e) => {
      if (!acikAjan) return;
      await komutGonder(e.currentTarget.dataset.tur || 'dinlendir', { no: acikAjan });
    });
  }

  // ---------- başlat ----------
  yildizlariKur();
  odalariKur();
  odaKaydiricilariKur();
  baglaOlaylar();
  let kayitliSekme = 'ofis';
  try { kayitliSekme = localStorage.getItem('ofis-sekme') || 'ofis'; } catch { /* önemli değil */ }
  // Adres çubuğundaki #sekme (ör. #istekler) kayıtlı sekmeden önce gelir.
  if (location.hash.length > 1) kayitliSekme = decodeURIComponent(location.hash.slice(1));
  sekmeAc($$('.sekmeler [role="tab"]').some((b) => b.dataset.sekme === kayitliSekme) ? kayitliSekme : 'ofis');
  yenile();
})();
