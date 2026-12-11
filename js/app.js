const $ = id => document.getElementById(id);
const base = { theme: 'dark', font: 'monospace', size: 28, lang: 'English', sound: true, liveWpm: true, liveAcc: true, keyboard: true, timer: true, smooth: true, caret: 'line', blind: false, confidence: false };
let D = { set: {}, history: [], name: 'Mehmon', avatar: '⌨️', mode: 'time', val: 30, custom: '' };
try { Object.assign(D, JSON.parse(localStorage.mytype || '{}')); } catch {}
const S = D.set = { ...base, ...D.set };
const save = () => { try { localStorage.mytype = JSON.stringify(D); } catch {} };
const el = (tag, text = '', cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
const btn = (text, fn, cls) => { const b = el('button', text, cls); b.type = 'button'; b.onclick = () => { beep(500); fn(); }; return b; };
let ac;
function beep(f, d = .04) { if (!S.sound || !window.AudioContext) return; ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = .04; o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); }

const OPTIONS = { time: [15, 30, 60, 120, 180], words: [10, 25, 50, 100, 200], quote: ['qisqa', 'o‘rta', 'uzun'], custom: [], zen: [] };
const NAMES = { time: 'Vaqt', words: 'So‘z', quote: 'Maqol', custom: 'O‘z matnim', zen: 'Zen' };
const norm = s => s.normalize('NFC').replace(/[‘’ʻʼ`´]/g, "'");
const chars = s => Array.from(s.normalize('NFC'));
let T;
const words = n => { const w = LANGS[S.lang].w.split(' '); return Array.from({ length: n }, () => w[Math.random() * w.length | 0]).join(' '); };
function makeText() {
  if (D.mode === 'time') return words(80);
  if (D.mode === 'words') return words(D.val);
  if (D.mode === 'quote') return [...LANGS[S.lang].q].sort(() => Math.random() - .5).slice(0, { qisqa: 1, 'o‘rta': 2, uzun: 4 }[D.val]).join(' ');
  return D.mode === 'custom' ? D.custom : '';
}
function reset(same) {
  clearInterval(T?.id);
  const text = same && T ? T.target.join('') : makeText();
  T = { target: chars(text), typed: [], start: 0, keys: 0, good: 0, samples: [], done: false, id: 0 };
  $('input').value = ''; $('text').replaceChildren(...T.target.map(c => el('span', c))); $('text').style.top = 0;
  $('finish').hidden = D.mode !== 'zen';
  show('Test'); draw(0); $('input').focus();
}
const elapsed = () => T.start ? (performance.now() - T.start) / 1000 : 0;
const correct = () => D.mode === 'zen' ? T.typed.length : T.typed.filter((c, i) => norm(c) === norm(T.target[i] || '')).length;
const wpm = (n, sec) => sec > 0 ? Math.round(n / 5 / (sec / 60)) : 0;
const acc = () => T.keys ? Math.round(T.good / T.keys * 1000) / 10 : 100;
function draw(from) {
  const spans = $('text').children;
  if (D.mode === 'zen') $('text').textContent = T.typed.join('') || 'Istagancha yozing…';
  else for (let i = Math.max(0, from); i < spans.length; i++) {
    const c = T.typed[i];
    spans[i].className = c === undefined ? '' : S.blind || norm(c) === norm(T.target[i]) ? 'ok' : 'bad';
    if (c === undefined && i > T.typed.length) break;
  }
  const s = spans[T.typed.length], line = parseFloat(S.size) * 1.6;
  const x = s ? s.offsetLeft : 0, y = s ? s.offsetTop : 0, top = Math.max(0, y - line);
  $('text').style.top = -top + 'px'; $('caret').style.left = x + 'px'; $('caret').style.top = y - top + 4 + 'px'; $('caret').hidden = D.mode === 'zen';
  live();
}
function live() {
  const sec = elapsed(), ok = correct(), out = [];
  if (S.timer) out.push(D.mode === 'time' ? Math.max(0, Math.ceil(D.val - sec)) + ' s' : Math.floor(sec) + ' s');
  if (S.liveWpm) out.push(wpm(ok, sec) + ' wpm');
  if (S.liveAcc) out.push(acc() + '%');
  out.push('xato ' + (T.keys - T.good), 'belgi ' + T.typed.length);
  if (D.mode !== 'zen') out.push(Math.round(100 * (D.mode === 'time' ? Math.min(1, sec / D.val) : T.typed.length / (T.target.length || 1))) + '%');
  $('live').replaceChildren(...out.map(t => el('span', t)));
}
function tick() {
  const sec = elapsed();
  if (Math.floor(sec) > T.samples.length) { const prev = T.samples.reduce((n, p) => n + p.n, 0); T.samples.push({ n: T.keys - prev, raw: (T.keys - prev) * 12, wpm: wpm(correct(), sec), acc: acc() }); }
  if (D.mode === 'time' && sec >= D.val) finish(); else live();
}
$('input').oninput = () => {
  if (T.done) return;
  let next = chars($('input').value);
  let same = 0; while (same < next.length && next[same] === T.typed[same]) same++;
  if (S.confidence && same < T.typed.length) { $('input').value = T.typed.join(''); return; }
  if (D.mode !== 'zen') next = next.slice(0, T.target.length);
  if (!T.start && next.length) { T.start = performance.now(); T.id = setInterval(tick, 100); beep(800, .1); }
  for (let i = same; i < next.length; i++) {
    const ok = D.mode === 'zen' || norm(next[i]) === norm(T.target[i]);
    T.keys++; if (ok) T.good++; beep(ok ? 600 : 180);
    flash(next[i], ok);
  }
  T.typed = next;
  if (D.mode === 'time' && T.target.length - next.length < 100) { const more = chars(' ' + words(40)); T.target.push(...more); $('text').append(...more.map(c => el('span', c))); }
  draw(same - 1);
  if (D.mode !== 'time' && D.mode !== 'zen' && next.length === T.target.length) finish();
};
$('input').onpaste = $('input').ondrop = e => e.preventDefault();
$('input').onclick = () => $('input').setSelectionRange(1e9, 1e9);
function finish() {
  if (T.done || !T.start) return;
  T.done = true; clearInterval(T.id);
  const sec = D.mode === 'time' ? D.val : Math.max(elapsed(), .5), ok = correct();
  const raws = T.samples.map(p => p.raw), mean = raws.reduce((a, b) => a + b, 0) / (raws.length || 1);
  const dev = Math.sqrt(raws.reduce((a, b) => a + (b - mean) ** 2, 0) / (raws.length || 1));
  const key = `${NAMES[D.mode]} ${OPTIONS[D.mode].length ? D.val : ''} ${S.lang}`;
  const best = Math.max(0, ...D.history.filter(h => h.key === key).map(h => h.wpm));
  const r = { at: Date.now(), key, wpm: wpm(ok, sec), raw: wpm(T.keys, sec), acc: acc(), ok, bad: T.typed.length - ok, total: T.typed.length, words: T.typed.join('').split(/\s+/).filter(Boolean).length, sec: Math.round(sec), cons: mean ? Math.max(0, Math.round(100 - dev / mean * 100)) : 100 };
  D.history.push(r); D.history = D.history.slice(-500); save(); beep(1000, .3);
  const text = `MY TYPE: ${r.wpm} WPM, aniqlik ${r.acc}% (${key})`;
  const p = page(r.wpm > best ? '🏆 Yangi rekord!' : 'Natija');
  p.append(cards({ WPM: r.wpm, 'Raw WPM': r.raw, 'Aniqlik %': r.acc, 'Xato %': Math.round((100 - r.acc) * 10) / 10, 'To‘g‘ri belgi': r.ok, 'Noto‘g‘ri belgi': r.bad, 'Jami belgi': r.total, 'So‘zlar': r.words, 'Soniya': r.sec, 'Barqarorlik %': r.cons, 'Eng yaxshi': Math.max(best, r.wpm) }),
    chart('WPM vaqt bo‘yicha', T.samples.map(s => s.wpm)), chart('Raw tezlik', raws), chart('Aniqlik', T.samples.map(s => s.acc)));
  const row = el('div', '', 'row');
  row.append(btn('Shu matn bilan', () => reset(true)), btn('Yangi test (Enter)', () => reset()), btn('Nusxalash', () => copy(text)), btn('Ulashish', () => navigator.share ? navigator.share({ text }).catch(() => {}) : copy(text)), btn('Statistika', () => show('Statistika')));
  p.append(row);
}
const copy = t => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => alert('Nusxalandi.'), () => prompt('Nusxa oling:', t));
const cards = o => { const d = el('div', '', 'stats'); for (const [k, v] of Object.entries(o)) { const c = el('div', k); c.append(el('b', v)); d.append(c); } return d; };
function chart(title, v) {
  const d = el('div'), max = Math.max(1, ...v);
  d.append(el('h3', `${title} (max ${Math.round(max)})`));
  d.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline fill="none" stroke="var(--main)" stroke-width="2" vector-effect="non-scaling-stroke" points="${(v.length > 1 ? v : [v[0] || 0, v[0] || 0]).map((n, i, a) => `${i / (a.length - 1) * 100},${98 - n / max * 94}`).join(' ')}"/></svg>`);
  return d;
}
function page(title) { $('test').hidden = true; const p = $('page'); p.hidden = false; p.replaceChildren(el('h2', title)); return p; }
function table(head, rows) { const t = el('table'); [head, ...rows].forEach(r => { const tr = t.insertRow(); r.forEach(c => tr.insertCell().textContent = c); }); return t; }
const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;
function period(days) { const g = {}; for (const h of D.history) { const k = Math.floor((h.at / 864e5) / days); (g[k] ||= []).push(h.wpm); } return Object.values(g).map(avg); }
function show(name) {
  [...$('nav').children].forEach(b => b.classList.toggle('on', b.textContent === name));
  if (name === 'Test') { $('test').hidden = false; $('page').hidden = true; if (T.done) reset(); return; }
  if (T.start && !T.done) reset();
  const p = page(name), H = D.history;
  const rows = list => table(['Sana', 'Rejim', 'WPM', 'Aniqlik'], list.map(h => [new Date(h.at).toLocaleString(), h.key, h.wpm, h.acc + '%']));
  if (name === 'Statistika') {
    const best = {}; for (const h of H) if (!best[h.key] || h.wpm > best[h.key].wpm) best[h.key] = h;
    p.append(cards({ Testlar: H.length, 'O‘rtacha WPM': avg(H.map(h => h.wpm)), 'Eng yuqori': Math.max(0, ...H.map(h => h.wpm)), 'O‘rtacha aniqlik %': avg(H.map(h => h.acc)), Belgilar: H.reduce((n, h) => n + h.total, 0), 'So‘zlar': H.reduce((n, h) => n + h.words, 0), 'Daqiqa': Math.round(H.reduce((n, h) => n + h.sec, 0) / 60) }),
      chart('Kunlik WPM', period(1)), chart('Haftalik', period(7)), chart('Oylik', period(30)), chart('Aniqlik tarixi', H.map(h => h.acc)), el('h3', 'Shaxsiy rekordlar'), rows(Object.values(best)), el('h3', 'Oxirgi testlar'), rows(H.slice(-20).reverse()), btn('Tarixni o‘chirish', () => { if (confirm('O‘chirilsinmi?')) { D.history = []; save(); show(name); } }));
  } else if (name === 'Reyting') {
    const since = ms => H.filter(h => Date.now() - h.at < ms).sort((a, b) => b.wpm - a.wpm).slice(0, 5);
    p.append(el('p', 'Faqat shu qurilmadagi natijalar. Umumjahon reytingi uchun server kerak.'), el('h3', 'Eng tez'), rows(since(Infinity)), el('h3', 'Eng aniq'), rows([...H].sort((a, b) => b.acc - a.acc).slice(0, 5)), el('h3', 'Bugun (24 soat)'), rows(since(864e5)), el('h3', 'Hafta'), rows(since(6048e5)));
  } else if (name === 'Profil') {
    p.append(el('h3', `${D.avatar} ${D.name}`), cards({ 'Eng yaxshi WPM': Math.max(0, ...H.map(h => h.wpm)), Testlar: H.length }), btn('Ismni o‘zgartirish', () => { const n = prompt('Ism', D.name); if (n) { D.name = n.slice(0, 20); save(); show(name); } }), btn('Avatar', () => { const a = ['⌨️', '🦊', '🚀', '🐼', '⚡']; D.avatar = a[(a.indexOf(D.avatar) + 1) % 5]; save(); show(name); }));
  } else if (name === 'Haqida') {
    p.append(el('p', 'MY TYPE yozish tezligini o‘lchaydi. WPM = to‘g‘ri belgilar / 5 / daqiqa. Aniqlik = to‘g‘ri bosishlar / jami bosishlar.'), el('p', 'Tab, keyin Enter: qayta boshlash. Ctrl+Shift+P: sozlamalar. Shift+Enter: Zen testni tugatish. F11: to‘liq ekran.'));
  } else {
    const L = { theme: 'Mavzu', font: 'Shrift', size: 'O‘lcham', lang: 'Test tili', sound: 'Ovoz', liveWpm: 'Jonli WPM', liveAcc: 'Jonli aniqlik', keyboard: 'Klaviatura', timer: 'Taymer', smooth: 'Silliq kursor', caret: 'Kursor turi', blind: 'Ko‘r rejim', confidence: 'Ishonch rejimi (Backspace yo‘q)' };
    const O = { theme: 'dark light matrix dracula ocean midnight sunset forest cyberpunk nord'.split(' '), font: ['monospace', 'serif', 'sans-serif', 'Courier New', 'Georgia'], size: [20, 24, 28, 34, 40], lang: Object.keys(LANGS), caret: ['line', 'block', 'underline'] };
    for (const k in L) {
      const row = el('label', L[k] + ' ', 'row'), c = el(O[k] ? 'select' : 'input');
      if (O[k]) { O[k].forEach(v => c.add(new Option(v))); c.value = S[k]; } else { c.type = 'checkbox'; c.checked = S[k]; }
      c.onchange = () => { S[k] = O[k] ? c.value : c.checked; save(); apply(); if (k === 'lang') { reset(); show('Sozlamalar'); } };
      row.append(c); p.append(row);
    }
  }
}
function apply() {
  const h = document.documentElement; h.dataset.theme = S.theme; h.style.setProperty('--font', S.font); h.style.setProperty('--size', S.size + 'px');
  $('box').className = `${S.caret} ${S.smooth ? 'smooth' : ''}`; $('kb').hidden = !S.keyboard; $('snd').textContent = S.sound ? '🔊' : '🔇';
}
function modes() {
  const pick = (m, v) => {
    if (m === 'custom') {
      const t = prompt('Matningizni kiriting', D.custom); if (!t?.trim()) return;
      const w = t.trim().split(/\s+/), n = parseInt(prompt('Nechta so‘z?', w.length)) || w.length;
      D.custom = w.slice(0, n).join(' ');
    }
    D.mode = m; D.val = v; save(); modes(); reset();
  };
  $('modes').replaceChildren(...Object.keys(OPTIONS).map(m => btn(NAMES[m], () => pick(m, OPTIONS[m][1]), D.mode === m ? 'on' : '')), el('span', '|'), ...OPTIONS[D.mode].map(v => btn(v, () => pick(D.mode, v), D.val === v ? 'on' : '')));
}
function flash(c, ok) { const k = $('kb').querySelector(`[data-k="${CSS.escape(c === ' ' ? 'space' : norm(c).toLowerCase())}"]`); if (k) light(k, ok ? 'hit' : 'miss'); }
const light = (k, cls) => { k.classList.add(cls); setTimeout(() => k.classList.remove(cls), 150); };
for (const line of ["q w e r t y u i o p Backspace", "a s d f g h j k l ' Enter", 'Shift z x c v b n m , . -', 'space']) { const d = el('div'); for (const k of line.split(' ')) { const s = el('span', k); s.dataset.k = k.toLowerCase(); d.append(s); } $('kb').append(d); }
for (const n of ['Test', 'Statistika', 'Reyting', 'Profil', 'Sozlamalar', 'Haqida']) $('nav').append(btn(n, () => { show(n); if (n === 'Test') $('input').focus(); }));
$('nav').after(Object.assign(el('div', '', 'row'), { id: 'tools' }));
const snd = btn('', () => { S.sound = !S.sound; save(); apply(); }); snd.id = 'snd';
$('tools').append(btn('🎨', () => { const t = 'dark light matrix dracula ocean midnight sunset forest cyberpunk nord'.split(' '); S.theme = t[(t.indexOf(S.theme) + 1) % t.length]; save(); apply(); }), snd, btn('⛶', () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()));
$('restart').onclick = () => reset();
$('finish').onclick = finish;
let tab = false;
addEventListener('keydown', e => {
  const k = $('kb').querySelector(`[data-k="${CSS.escape(e.key.toLowerCase())}"]`); if (k && e.key.length > 1) light(k, 'hit');
  if (e.ctrlKey && e.shiftKey && e.code === 'KeyP') { e.preventDefault(); return show('Sozlamalar'); }
  if (e.key === 'Escape') { $('input').blur(); return show('Test'); }
  if (e.key === 'Tab' && e.target === $('input')) { e.preventDefault(); tab = true; return; }
  if (e.key === 'Enter') {
    if (tab && e.target === $('input')) { e.preventDefault(); reset(); }
    else if (D.mode === 'zen' && e.shiftKey) { e.preventDefault(); finish(); }
    else if (T.done && !$('page').hidden && e.target.tagName !== 'BUTTON') { e.preventDefault(); reset(); }
    else if (e.target === $('input')) e.preventDefault();
  }
  tab = false;
});
apply(); modes(); reset();
