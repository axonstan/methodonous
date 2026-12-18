'use strict';
/* ---------- математика ---------- */
const fmt = (x, d = 2) => x.toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (x, d = 1) => fmt(100 * x, d) + '%';
function lgamma(x) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015;
  for (const ci of c) s += ci / ++y;
  return -t + Math.log(2.5066282746310005 * s / x);
}
function erf(x) {
  const s = Math.sign(x); x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}
const normPdf = (x, m = 0, s = 1) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
const normCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
const binomPmf = (n, k, p) => k < 0 || k > n ? 0 : p === 0 ? +(k === 0) : p === 1 ? +(k === n)
  : Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p));
const poisPmf = (k, l) => Math.exp(k * Math.log(l) - l - lgamma(k + 1));
const tPdf = (x, df) => Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2)) / Math.sqrt(df * Math.PI) * (1 + x * x / df) ** (-(df + 1) / 2);
function betacf(a, b, x) {
  const TINY = 1e-300; let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < TINY) d = TINY; d = 1 / d; let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((a - 1 + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY; c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY; d = 1 / d; h *= d * c;
    aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + 1 + m2));
    d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY; c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY; d = 1 / d;
    const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-12) break;
  }
  return h;
}
function betai(a, b, x) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
}
/** P(|T| > t) for Student with df degrees of freedom. */
const tTwoTail = (t, df) => betai(df / 2, 0.5, df / (df + t * t));
function tCritical(df, alpha = 0.05) { let lo = 0, hi = 400; for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; tTwoTail(mid, df) > alpha ? lo = mid : hi = mid; } return lo; }
const randn = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const randExp = (rate = 1) => -Math.log(1 - Math.random()) / rate;

/* ---------- DOM ---------- */
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === 'class' ? (e.className = v) : e.setAttribute(k, v);
  e.append(...kids); return e;
};
const W = 640, H = 250, M = { l: 40, r: 14, t: 14, b: 30 };
const plotBox = (cls = 'plot', w = W, h = H, label = 'График') => {
  const d = el('div', { class: cls }); d.innerHTML = `<svg viewBox="0 0 ${w} ${h}" direction="ltr" role="img" aria-label="${label}"></svg>`; return d;
};
const scale = (xmin, xmax, ymin, ymax, w = W, h = H, m = M) => ({
  px: (x) => m.l + (x - xmin) / (xmax - xmin) * (w - m.l - m.r),
  py: (y) => h - m.b - (y - ymin) / (ymax - ymin) * (h - m.t - m.b),
  ix: (p) => xmin + (p - m.l) / (w - m.l - m.r) * (xmax - xmin),
});
const xAxis = (s, ticks, f = String, h = H) => `<line class="axis" x1="${M.l}" x2="${W - M.r}" y1="${h - M.b}" y2="${h - M.b}"/>` +
  ticks.map((t) => `<line class="tick" x1="${s.px(t)}" x2="${s.px(t)}" y1="${h - M.b}" y2="${h - M.b + 4}"/><text class="lab" x="${s.px(t)}" y="${h - M.b + 16}" text-anchor="middle">${f(t)}</text>`).join('');
const yAxis = (s, ticks, f = String) => `<line class="axis" x1="${M.l}" x2="${M.l}" y1="${M.t}" y2="${H - M.b}"/>` +
  ticks.map((t) => `<line class="tick" x1="${M.l - 4}" x2="${M.l}" y1="${s.py(t)}" y2="${s.py(t)}"/><text class="lab" x="${M.l - 7}" y="${s.py(t) + 4}" text-anchor="end">${f(t)}</text>`).join('');
const steps = (a, b, step) => { const o = []; for (let v = Math.ceil(a / step - 1e-9) * step; v <= b + 1e-9; v += step) o.push(+v.toFixed(6)); return o; };
const linePath = (xs, f, s) => xs.map((x, i) => `${i ? 'L' : 'M'}${s.px(x).toFixed(1)} ${s.py(f(x)).toFixed(1)}`).join('');
const areaPath = (a, b, f, s, n = 120) => {
  const xs = Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  return linePath(xs, f, s) + `L${s.px(b).toFixed(1)} ${s.py(0).toFixed(1)}L${s.px(a).toFixed(1)} ${s.py(0).toFixed(1)}Z`;
};
const grid = (a, b, n = 400) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const barsSvg = (s, xs, ys, w, cls) => xs.map((x, i) => `<rect class="${cls}" x="${(s.px(x) - w / 2).toFixed(1)}" y="${s.py(ys[i]).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0, s.py(0) - s.py(ys[i])).toFixed(1)}"/>`).join('');

function range(label, min, max, step, value, on, show = (v) => v) {
  const input = el('input', { type: 'range', min, max, step, value });
  const out = el('output');
  const sync = () => { out.textContent = show(+input.value); };
  input.addEventListener('input', () => { sync(); on(+input.value); });
  sync();
  return el('label', { class: 'ctl' }, el('span', {}, label), input, out);
}
function seg(options, value, on) {
  const box = el('div', { class: 'seg', role: 'group' });
  const buttons = options.map(([key, text]) => {
    const b = el('button', { type: 'button', 'aria-pressed': String(key === value) }, text);
    b.addEventListener('click', () => { buttons.forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); on(key); });
    return b;
  });
  box.append(...buttons); return box;
}
const button = (text, on) => { const b = el('button', { type: 'button' }, text); b.addEventListener('click', on); return b; };
const readout = () => el('dl', { class: 'read', 'aria-live': 'polite' });
const setRead = (dl, rows) => { dl.innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join(''); };
const figure = (title, ...kids) => { const f = el('figure', { class: 'viz' }, el('figcaption', {}, title)); f.append(...kids); return f; };

/* ---------- дополнительные помощники ---------- */
const NS = 'http://www.w3.org/2000/svg';
const sum = (a) => a.reduce((x, y) => x + y, 0);
const mean = (a) => sum(a) / a.length;
const variance = (a, ddof = 1) => { const m = mean(a); return sum(a.map((x) => (x - m) ** 2)) / (a.length - ddof); };
const sd = (a, ddof = 1) => Math.sqrt(variance(a, ddof));
const median = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const quantile = (a, q) => { const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (i - lo); };
function normInv(p) { let lo = -10, hi = 10; for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; normCdf(m) < p ? (lo = m) : (hi = m); } return (lo + hi) / 2; }
/** Welch's t statistic, degrees of freedom and two-sided p-value. */
function welch(a, b) {
  const va = variance(a) / a.length, vb = variance(b) / b.length, t = (mean(a) - mean(b)) / Math.sqrt(va + vb);
  const df = (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1));
  return { t, df, p: tTwoTail(Math.abs(t), df) };
}
const randGamma = (k, theta = 1) => { let s = 0; for (let i = 0; i < k; i++) s += randExp(1); return s * theta; };
const gammaPdf = (x, k, theta) => (x <= 0 ? 0 : Math.exp((k - 1) * Math.log(x) - x / theta - lgamma(k) - k * Math.log(theta)));
function histogram(values, lo, hi, bins) {
  const counts = Array(bins).fill(0), w = (hi - lo) / bins;
  for (const v of values) { const b = Math.floor((v - lo) / w); if (b >= 0 && b < bins) counts[b]++; }
  return { w, centers: counts.map((_, i) => lo + (i + 0.5) * w), dens: counts.map((c) => c / (values.length * w)), counts };
}
function svgPoint(svg, e) {
  const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
  return { x: vb.x + ((e.clientX - r.left) / r.width) * vb.width, y: vb.y + ((e.clientY - r.top) / r.height) * vb.height };
}
function makeDot(parent, label, r = 8) {
  const c = document.createElementNS(NS, 'circle');
  c.setAttribute('class', 'dot'); c.setAttribute('r', r); c.setAttribute('tabindex', 0); c.setAttribute('role', 'slider'); c.setAttribute('aria-label', label);
  parent.append(c); return c;
}
function enableDrag(svg, c, onMove, onKey) {
  let on = false;
  c.addEventListener('pointerdown', (e) => { on = true; c.setPointerCapture(e.pointerId); c.focus(); });
  c.addEventListener('pointermove', (e) => { if (on) onMove(svgPoint(svg, e)); });
  c.addEventListener('pointerup', () => { on = false; });
  c.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (d) { e.preventDefault(); onKey(d[0], d[1]); }
  });
}
const SECTIONS = [['d', 'Вероятность'], ['e', 'Оценивание'], ['f', 'Гипотезы и A/B'], ['g', 'Зависимости'], ['h', 'Теория информации']];
const link = (id, text) => `<a href="#/${id}">${text}</a>`;
const xlink = (proto, id, text) => `<a href="../${proto}/index.html#/${id}">${text}</a>`;
const ghost = (text) => `<span class="ghost" title="Заметка ещё не написана">${text}</span>`;

/** Sidebar, breadcrumbs, page body and pager for one section of the statistics tree. */
function mountSection({ proto, notes, order }) {
  const tree = document.getElementById('tree'), main = document.getElementById('main');
  const root = order[0];
  function renderTree(current) {
    const item = (id) => {
      const kids = order.filter((k) => notes[k].parent === id);
      return `<li><a href="#/${id}"${id === current ? ' aria-current="page"' : ''}>${notes[id].title}</a>${kids.length ? `<ul>${kids.map(item).join('')}</ul>` : ''}</li>`;
    };
    tree.innerHTML = `<ul><li><span class="item top">Математика</span><ul><li><span class="item top">Статистика</span><ul>` +
      SECTIONS.map(([p, t]) => (p === proto ? item(root) : `<li><a href="../${p}/index.html" class="later">${t}</a></li>`)).join('') + '</ul></li></ul></li></ul>';
  }
  function render() {
    const id = (location.hash.match(/^#\/([\w-]+)/) || [])[1], key = notes[id] ? id : root, note = notes[key];
    renderTree(key);
    const chain = []; for (let k = key; k; k = notes[k].parent) chain.unshift(k === key ? note.title : link(k, notes[k].title));
    const i = order.indexOf(key), prev = order[i - 1], next = order[i + 1];
    main.innerHTML = `<div class="crumbs">Математика / Статистика / ${chain.join(' / ')}</div><h1>${note.title}</h1>` +
      note.body().replace('<!--viz-->', '<div id="viz-slot"></div>') +
      (note.kids ? `<h2>Темы раздела</h2><ul class="kids">${note.kids.map(([k, t, d]) => `<li><a href="#/${k}">${t}<small>${d}</small></a></li>`).join('')}</ul>` : '') +
      `<div class="pager"><span>${prev ? `← ${link(prev, notes[prev].title)}` : ''}</span><span>${next ? `${link(next, notes[next].title)} →` : ''}</span></div>`;
    const slot = document.getElementById('viz-slot');
    if (slot && note.viz) slot.replaceWith(note.viz()); else slot?.remove();
    document.title = `${note.title} — прототип ${proto.toUpperCase()}`;
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);
  render();
}

/* ---------- блок кода и визуализация со сбросом ---------- */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Статичный блок кода на Python: на сайте он не исполняется, только показывается. */
const py = (code) => `<pre class="code" lang="python" dir="ltr"><code>${esc(code.trim())}</code></pre>`;
/** Визуализация, у которой кнопка «Сбросить» стоит в правом верхнем углу. build() каждый раз собирает свежее состояние. */
function resettable(title, build) {
  const body = el('div', { class: 'viz-body' });
  const mount = () => { body.replaceChildren(...build()); };
  const head = el('div', { class: 'viz-head' }, el('span', { class: 'cap' }, title), button('↺ Сбросить', mount));
  const f = el('figure', { class: 'viz' }, head, body);
  mount();
  return f;
}
