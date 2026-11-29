// Generates the animated profile SVGs into dist/:
//   header.svg   name, role and a typed line that cycles through what I build
//   stats.svg    contributions this year / this month, current and longest streak
//   activity.svg contributions per month for the last 12 months
// Data comes from the GitHub contribution calendar, which includes private
// contributions when "Private contributions" is enabled on the profile.
// Usage: GITHUB_TOKEN=... GH_USER=... node scripts/generate-stats.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const user = process.env.GH_USER;
const token = process.env.GITHUB_TOKEN;
if (!user || !token) throw new Error('GH_USER and GITHUB_TOKEN are required');

const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
  totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query, variables: { login: user } }),
});
const json = await res.json();
if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json));
const cal = json.data.user.contributionsCollection.contributionCalendar;
const days = cal.weeks.flatMap((w) => w.contributionDays);

// ---------- helpers ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const num = (n) => n.toLocaleString('en-US');
const fmt = (iso, withYear = false) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC',
  });
// Show the year on both ends when a range crosses into a new year.
const range = (a, b) =>
  a === b ? fmt(a, true) : `${fmt(a, a.slice(0, 4) !== b.slice(0, 4))} – ${fmt(b, true)}`;
const r2 = (n) => Math.round(n * 100) / 100;

const FONT = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`;
const MONO = `ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace`;
const style = (extra = '') => `
  <style>
    :root { --bg:#ffffff; --border:#d0d7de; --text:#1f2328; --muted:#59636e; --accent:#1a7f37; --accent2:#2da44e; --soft:#dafbe1; --grid:#eaeef2; }
    @media (prefers-color-scheme: dark) {
      :root { --bg:#0d1117; --border:#30363d; --text:#e6edf3; --muted:#9198a1; --accent:#3fb950; --accent2:#2ea043; --soft:#0f2e1a; --grid:#21262d; }
    }
    text { font-family: ${FONT}; fill: var(--text); }
    .muted { fill: var(--muted); }
    .accent { fill: var(--accent); }
    .rise { opacity: 0; transform: translateY(8px); animation: rise .7s cubic-bezier(.2,.7,.2,1) forwards; }
    @keyframes rise { to { opacity: 1; transform: translateY(0); } }
    ${extra}
  </style>`;
const frame = (w, h) => `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="10" fill="var(--bg)" stroke="var(--border)"/>`;
// A thin accent line across the top whose highlight sweeps from left to right.
const sheen = (w) => `
  <defs><linearGradient id="sheen" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="var(--accent2)" stop-opacity=".15"/>
    <stop offset=".5" stop-color="var(--accent)" stop-opacity="1"/>
    <stop offset="1" stop-color="var(--accent2)" stop-opacity=".15"/>
    <animate attributeName="x1" values="-1;1" dur="4s" repeatCount="indefinite"/>
    <animate attributeName="x2" values="0;2" dur="4s" repeatCount="indefinite"/>
  </linearGradient></defs>
  <rect x="10" y="0.5" width="${w - 20}" height="3" rx="1.5" fill="url(#sheen)"/>`;

// ---------- header ----------
const lines = [
  'Multi-tenant SaaS platforms',
  'Marketplaces and e-commerce',
  'Internal tools people actually use',
  'Integrations that survive failures',
  'Open to freelance and contract work',
];
const HW = 800, HH = 190, fs = 18, charW = fs * 0.56, tx = 74, ty = 150;
// One shared timeline: the clip width types each line in, holds, then erases it.
const TYPE = 0.06, ERASE = 0.025, HOLD = 1.8, GAP = 0.35;
const slots = [];
let t = 0;
for (const l of lines) {
  const start = t;
  const typed = start + l.length * TYPE;
  const held = typed + HOLD;
  const erased = held + l.length * ERASE;
  t = erased + GAP;
  slots.push({ l, start, typed, held, erased, end: t });
}
const total = t;
const pts = []; // [time, width]
for (const s of slots) {
  for (let k = 0; k <= s.l.length; k++) pts.push([s.start + k * TYPE, k * charW]);
  for (let k = s.l.length - 1; k >= 0; k--) pts.push([s.held + (s.l.length - k) * ERASE, k * charW]);
}
pts[0][0] = 0;
const keyTimes = pts.map(([tt]) => r2(tt / total).toFixed(4));
// keyTimes must be strictly ascending and end at 1 for discrete animations.
for (let i = 1; i < keyTimes.length; i++) if (+keyTimes[i] <= +keyTimes[i - 1]) keyTimes[i] = (+keyTimes[i - 1] + 0.0001).toFixed(4);
keyTimes.push('1');
const widths = [...pts.map(([, w]) => r2(w)), 0];
const xs = widths.map((w) => r2(tx + w + 2));
const lineEls = slots.map((s, i) => {
  const a = r2(s.start / total), b = r2(s.end / total);
  const anim = i === 0
    ? `<animate attributeName="opacity" values="1;0" keyTimes="0;${b}" calcMode="discrete" dur="${r2(total)}s" repeatCount="indefinite"/>`
    : i === slots.length - 1
      ? `<animate attributeName="opacity" values="0;1" keyTimes="0;${a}" calcMode="discrete" dur="${r2(total)}s" repeatCount="indefinite"/>`
      : `<animate attributeName="opacity" values="0;1;0" keyTimes="0;${a};${b}" calcMode="discrete" dur="${r2(total)}s" repeatCount="indefinite"/>`;
  return `<text x="${tx}" y="${ty}" font-size="${fs}" class="accent" style="font-family:${MONO}" textLength="${r2(s.l.length * charW)}" lengthAdjust="spacing" opacity="${i === 0 ? 1 : 0}">${esc(s.l)}${anim}</text>`;
}).join('\n    ');
// Code fragments drifting upwards on the right side of the header, behind the text.
const floaters = [
  ['</>', 520, 175, 0], ['{ }', 610, 185, 1.6], ['=>', 700, 170, 3.1], ['$_', 560, 180, 4.4],
  ['SELECT', 655, 190, 5.8], ['git push', 470, 185, 7.2], ['200 OK', 735, 182, 2.4], ['fn()', 760, 188, 6.5],
].map(([t, x, y, d]) => `<text x="${x}" y="${y}" class="float" style="animation-delay:${d}s">${esc(t)}</text>`).join('\n    ');

const header = `<svg xmlns="http://www.w3.org/2000/svg" width="${HW}" height="${HH}" viewBox="0 0 ${HW} ${HH}" role="img" aria-label="Cătălin-Cristian Cistelican, full-stack web developer. ${esc(lines.join('. '))}.">${style(`
    .dot { transform-origin: center; transform-box: fill-box; animation: pulse 2s ease-out infinite; }
    @keyframes pulse { 0% { opacity: .6; transform: scale(1); } 100% { opacity: 0; transform: scale(2.6); } }
    .blink { animation: blink 1s steps(1) infinite; }
    @keyframes blink { 50% { opacity: 0; } }
    .float { opacity: 0; animation: float 9s linear infinite; }
    @keyframes float { 0% { opacity: 0; transform: translateY(0); } 15% { opacity: .5; } 85% { opacity: .5; } 100% { opacity: 0; transform: translateY(-120px); } }`)}
  ${frame(HW, HH)}${sheen(HW)}
  <g style="font-family:${MONO}" class="muted" font-size="13">
    ${floaters}
  </g>
  <g class="rise">
    <text x="40" y="66" font-size="32" font-weight="700">Cătălin-Cristian Cistelican</text>
  </g>
  <g class="rise" style="animation-delay:.15s">
    <text x="40" y="98" font-size="16" class="muted">Full-stack web developer · PHP · JavaScript / TypeScript · MySQL · <tspan class="accent" font-weight="600">horizen.ro</tspan></text>
  </g>
  <g class="rise" style="animation-delay:.3s">
    <text x="40" y="${ty}" font-size="${fs}" class="muted" style="font-family:${MONO}">&gt;_</text>
    <defs><clipPath id="type"><rect x="${tx}" y="${ty - fs}" width="0" height="${fs + 8}">
      <animate attributeName="width" values="${widths.join(';')}" keyTimes="${keyTimes.join(';')}" calcMode="discrete" dur="${r2(total)}s" repeatCount="indefinite"/>
    </rect></clipPath></defs>
    <g clip-path="url(#type)">
    ${lineEls}
    </g>
    <rect y="${ty - fs + 3}" width="${r2(charW * 0.9)}" height="${fs + 2}" fill="var(--accent)" class="blink" x="${tx + 2}">
      <animate attributeName="x" values="${xs.join(';')}" keyTimes="${keyTimes.join(';')}" calcMode="discrete" dur="${r2(total)}s" repeatCount="indefinite"/>
    </rect>
  </g>
  <g class="rise" style="animation-delay:.45s">
    <circle cx="${HW - 186}" cy="40" r="5" fill="var(--accent)" class="dot"/>
    <circle cx="${HW - 186}" cy="40" r="5" fill="var(--accent)"/>
    <text x="${HW - 172}" y="45" font-size="14" class="muted">Available for projects</text>
  </g>
</svg>
`;

// ---------- streaks ----------
let longest = { len: 0, start: null, end: null };
let run = { len: 0, start: null };
for (const d of days) {
  if (d.contributionCount > 0) {
    run = run.len ? { len: run.len + 1, start: run.start } : { len: 1, start: d.date };
    if (run.len > longest.len) longest = { len: run.len, start: run.start, end: d.date };
  } else run = { len: 0, start: null };
}
let i = days.length - 1;
if (days[i].contributionCount === 0) i--; // today may still be empty
const current = { len: 0, start: null, end: i >= 0 ? days[i].date : null };
for (; i >= 0 && days[i].contributionCount > 0; i--) { current.len++; current.start = days[i].date; }

// ---------- months ----------
const byMonth = new Map();
for (const d of days) byMonth.set(d.date.slice(0, 7), (byMonth.get(d.date.slice(0, 7)) ?? 0) + d.contributionCount);
const lastDay = days.at(-1).date;
const months = [];
{
  let y = +lastDay.slice(0, 4), m = +lastDay.slice(5, 7);
  for (let k = 0; k < 12; k++) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    months.unshift({ key, count: byMonth.get(key) ?? 0 });
    if (--m === 0) { m = 12; y--; }
  }
}
const monthName = (key, long = false) =>
  new Date(key + '-01T00:00:00Z').toLocaleDateString('en-US', { month: long ? 'long' : 'short', year: long ? 'numeric' : undefined, timeZone: 'UTC' });
const thisMonth = months.at(-1);
const yearTotal = months.reduce((s, m) => s + m.count, 0);
const activeMonths = months.filter((m) => m.count > 0).length;

// Odometer-style number: every digit is a column of 0-9 that rolls up to its value.
function roll(value, cx, y, size, delay, id, accent) {
  const dw = size * 0.62, cw = size * 0.3, lh = size * 1.2;
  const chars = [...String(value)];
  const width = chars.reduce((w, ch) => w + (/\d/.test(ch) ? dw : cw), 0);
  let x = cx - width / 2;
  const cls = accent ? ' class="accent"' : '';
  const parts = chars.map((ch, j) => {
    const x0 = x;
    x += /\d/.test(ch) ? dw : cw;
    if (!/\d/.test(ch)) return `<text x="${r2(x0 + cw / 2)}" y="${y}" font-size="${size}" font-weight="700"${cls}>${esc(ch)}</text>`;
    const d = +ch;
    const seq = [...Array(10).keys(), ...Array.from({ length: d + 1 }, (_, n) => n)]; // spin once, land on d
    const dist = r2((seq.length - 1) * lh);
    const dur = r2(1.1 + j * 0.12);
    return `<defs><clipPath id="${id}c${j}"><rect x="${r2(x0)}" y="${r2(y - size)}" width="${r2(dw)}" height="${r2(size * 1.25)}"/></clipPath></defs>
    <g clip-path="url(#${id}c${j})"><g>
      ${seq.map((n, s) => `<text x="${r2(x0 + dw / 2)}" y="${r2(y + s * lh)}" font-size="${size}" font-weight="700"${cls}>${n}</text>`).join('')}
      <animateTransform attributeName="transform" type="translate" values="0 0;0 -${dist}" keyTimes="0;1" calcMode="spline" keySplines=".15 .75 .25 1" begin="${delay}s" dur="${dur}s" fill="freeze"/>
    </g></g>`;
  });
  return parts.join('\n    ');
}

// ---------- stats card ----------
const SW = 800, SH = 150, col = SW / 4;
const cells = [
  { value: num(cal.totalContributions), label: 'Contributions', sub: `last 12 months` },
  { value: num(thisMonth.count), label: monthName(thisMonth.key, true), sub: 'so far this month' },
  { value: `${current.len}`, label: 'Current streak', sub: current.len ? range(current.start, current.end) : 'starts today', accent: true },
  { value: `${longest.len}`, label: 'Longest streak', sub: longest.len ? range(longest.start, longest.end) : '–' },
];
const stats = `<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}" role="img" aria-label="${cal.totalContributions} contributions in the last year, ${thisMonth.count} this month, current streak ${current.len} days, longest streak ${longest.len} days">${style()}
  ${frame(SW, SH)}${sheen(SW)}
  ${[1, 2, 3].map((k) => `<line x1="${col * k}" y1="34" x2="${col * k}" y2="${SH - 30}" stroke="var(--border)"/>`).join('')}
  ${cells.map((c, k) => `<g class="rise" style="animation-delay:${k * 0.12}s" text-anchor="middle">
    ${roll(c.value, col * k + col / 2, 68, 30, 0.3 + k * 0.15, `n${k}`, c.accent)}
    <text x="${col * k + col / 2}" y="96" font-size="14" font-weight="600">${esc(c.label)}</text>
    <text x="${col * k + col / 2}" y="118" font-size="12" class="muted">${esc(c.sub)}</text>
  </g>`).join('\n  ')}
</svg>
`;

// ---------- monthly activity ----------
const AW = 800, AH = 300, pl = 52, pr = 24, pt = 70, pb = 44;
const iw = AW - pl - pr, ih = AH - pt - pb;
const max = Math.max(10, ...months.map((m) => m.count));
const step = Math.ceil(max / 4 / 10) * 10 || 10;
const top = step * 4;
const slot = iw / months.length, bw = slot * 0.56;
const yv = (v) => pt + ih - (ih * v) / top;
const bars = months.map((m, k) => {
  const x = pl + slot * k + (slot - bw) / 2;
  const h = r2((ih * m.count) / top);
  const y = r2(pt + ih - h);
  const delay = r2(0.25 + k * 0.07);
  const isNow = k === months.length - 1;
  const glow = isNow && m.count ? `<rect x="${r2(x - 4)}" y="${r2(y - 4)}" width="${r2(bw + 8)}" height="${r2(h + 4)}" rx="7" fill="var(--accent)" opacity="0">
      <animate attributeName="opacity" values="0;.28;0" dur="2.4s" begin="${r2(delay + 0.9)}s" repeatCount="indefinite"/>
    </rect>` : '';
  return `<g>
    ${glow}
    <title>${monthName(m.key, true)}: ${num(m.count)} contributions</title>
    <rect x="${r2(x)}" y="${pt + ih}" width="${r2(bw)}" height="0" rx="4" fill="url(#bar)"${isNow ? ' stroke="var(--accent)" stroke-width="1.5"' : ''}>
      <animate attributeName="height" from="0" to="${h}" begin="${delay}s" dur=".8s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".2 .7 .2 1"/>
      <animate attributeName="y" from="${pt + ih}" to="${y}" begin="${delay}s" dur=".8s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".2 .7 .2 1"/>
    </rect>
    ${m.count ? `<text x="${r2(x + bw / 2)}" y="${r2(y - 8)}" font-size="12" font-weight="600" text-anchor="middle" class="rise" style="animation-delay:${r2(delay + 0.6)}s">${num(m.count)}</text>` : ''}
    <text x="${r2(x + bw / 2)}" y="${AH - 18}" font-size="12" text-anchor="middle" class="muted"${isNow ? ' font-weight="600"' : ''}>${monthName(m.key)}</text>
  </g>`;
}).join('\n  ');
// Month-over-month change, shown as a small pill next to the title.
const prev = months.at(-2);
const monthOnly = (key) => new Date(key + '-01T00:00:00Z').toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
let badge = '';
if (prev.count > 0) {
  const pct = Math.round(((thisMonth.count - prev.count) / prev.count) * 100);
  const label = `${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct)}% vs ${monthOnly(prev.key)}`;
  const pw = r2(label.length * 7 + 20);
  badge = `<g class="rise" style="animation-delay:1.6s">
      <rect x="${pl + 196}" y="21" width="${pw}" height="24" rx="12" fill="var(--soft)" stroke="var(--accent)" stroke-opacity=".5"/>
      <text x="${r2(pl + 196 + pw / 2)}" y="37" font-size="12" font-weight="600" text-anchor="middle" class="accent">${esc(label)}</text>
    </g>`;
}
const activity = `<svg xmlns="http://www.w3.org/2000/svg" width="${AW}" height="${AH}" viewBox="0 0 ${AW} ${AH}" role="img" aria-label="Contributions per month over the last 12 months, ${yearTotal} in total">${style()}
  <defs><linearGradient id="bar" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent2)" stop-opacity=".55"/>
  </linearGradient></defs>
  ${frame(AW, AH)}${sheen(AW)}
  <g class="rise">
    <text x="${pl}" y="38" font-size="15" font-weight="600">Contributions per month</text>
    ${badge}
    <text x="${AW - pr}" y="38" font-size="13" class="muted" text-anchor="end">${num(yearTotal)} in the last 12 months · ${activeMonths} active months</text>
  </g>
  ${[0, 1, 2, 3, 4].map((k) => `<line x1="${pl}" x2="${AW - pr}" y1="${yv(k * step)}" y2="${yv(k * step)}" stroke="var(--grid)"${k ? ' stroke-dasharray="3 4"' : ''}/>
  <text x="${pl - 10}" y="${yv(k * step) + 4}" font-size="11" class="muted" text-anchor="end">${k * step}</text>`).join('\n  ')}
  ${bars}
</svg>
`;

// ---------- tech stack marquee ----------
// Two rows of pills scrolling in opposite directions, faded out at the edges.
const rowsOfTech = [
  [['PHP 8', '#777BB4'], ['JavaScript', '#F7DF1E'], ['TypeScript', '#3178C6'], ['Node.js', '#5FA04E'], ['React', '#61DAFB'],
   ['Next.js', 'var(--text)'], ['Astro', '#BC52EE'], ['Vite', '#646CFF'], ['Python', '#3776AB'], ['HTML / CSS', '#E34F26']],
  [['MySQL', '#4479A1'], ['MongoDB', '#47A248'], ['SQLite', '#0F80CC'], ['WordPress', '#21759B'], ['WooCommerce', '#96588A'],
   ['Docker', '#2496ED'], ['Nginx', '#009639'], ['Caddy', '#1F88C0'], ['GitHub Actions', '#2088FF'], ['Vercel', 'var(--text)'],
   ['Netlify', '#00C7B7'], ['REST APIs', 'var(--accent)'], ['Webhooks', 'var(--accent)']],
];
const MW = 800, MH = 116, pillH = 32, gapX = 10;
const pillRow = (items, y) => {
  let x = 0;
  const one = items.map(([name, color]) => {
    const w = r2(name.length * 7.6 + 42);
    const el = `<g transform="translate(${r2(x)} ${y})">
        <rect width="${w}" height="${pillH}" rx="${pillH / 2}" fill="var(--bg)" stroke="var(--border)"/>
        <circle cx="18" cy="${pillH / 2}" r="5" fill="${color}"/>
        <text x="30" y="${pillH / 2 + 5}" font-size="13" font-weight="600">${esc(name)}</text>
      </g>`;
    x += w + gapX;
    return el;
  }).join('');
  return { svg: one, width: r2(x) };
};
const marqueeRows = rowsOfTech.map((items, k) => {
  const { svg, width } = pillRow(items, 0);
  // The row is drawn twice side by side, so sliding it by one width loops seamlessly.
  const dir = k % 2 ? 'right' : 'left';
  return { svg: `<g class="m${dir}" style="--w:-${width}px; animation-duration:${r2(width / 28)}s">${svg}<g transform="translate(${width} 0)">${svg}</g></g>`, width };
});
const stack = `<svg xmlns="http://www.w3.org/2000/svg" width="${MW}" height="${MH}" viewBox="0 0 ${MW} ${MH}" role="img" aria-label="Tech stack: ${rowsOfTech.flat().map(([n]) => n).join(', ')}">${style(`
    .mleft { animation: mleft linear infinite; }
    .mright { animation: mright linear infinite; }
    @keyframes mleft { from { transform: translateX(0); } to { transform: translateX(var(--w)); } }
    @keyframes mright { from { transform: translateX(var(--w)); } to { transform: translateX(0); } }`)}
  <defs>
    <linearGradient id="fade" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".08" stop-color="#fff"/>
      <stop offset=".92" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <mask id="edges"><rect x="0" y="0" width="${MW}" height="${MH}" fill="url(#fade)"/></mask>
  </defs>
  ${frame(MW, MH)}${sheen(MW)}
  <g mask="url(#edges)">
    <g transform="translate(0 20)">${marqueeRows[0].svg}</g>
    <g transform="translate(0 ${20 + pillH + 12})">${marqueeRows[1].svg}</g>
  </g>
</svg>
`;

// ---------- consistency rings ----------
const activeDays = days.filter((d) => d.contributionCount > 0).length;
const activeWeeks = cal.weeks.filter((w) => w.contributionDays.some((d) => d.contributionCount > 0)).length;
const rings = [
  { n: activeDays, of: days.length, label: 'active days', sub: 'in the last year' },
  { n: activeWeeks, of: cal.weeks.length, label: 'active weeks', sub: 'in the last year' },
  { n: activeMonths, of: 12, label: 'active months', sub: 'in the last 12' },
];
const RW = 800, RH = 150, rcol = RW / 3, rr = 36, C = 2 * Math.PI * rr;
const ringsSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${RW}" height="${RH}" viewBox="0 0 ${RW} ${RH}" role="img" aria-label="${rings.map((g) => `${g.n} of ${g.of} ${g.label}`).join(', ')}">${style()}
  <defs><linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent2)"/>
  </linearGradient></defs>
  ${frame(RW, RH)}${sheen(RW)}
  ${rings.map((g, k) => {
    const cx = rcol * k + 70, cy = RH / 2 + 2, ratio = Math.min(1, g.n / g.of);
    const pct = Math.round(ratio * 100), delay = r2(0.3 + k * 0.2);
    return `<g class="rise" style="animation-delay:${r2(k * 0.12)}s">
    <circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="var(--grid)" stroke-width="9"/>
    <circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="url(#ring)" stroke-width="9" stroke-linecap="round"
      stroke-dasharray="${r2(C)}" stroke-dashoffset="${r2(C)}" transform="rotate(-90 ${cx} ${cy})">
      <animate attributeName="stroke-dashoffset" from="${r2(C)}" to="${r2(C * (1 - ratio))}" begin="${delay}s" dur="1.4s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".2 .7 .2 1"/>
    </circle>
    <text x="${cx}" y="${cy + 5}" font-size="14" font-weight="700" text-anchor="middle" class="accent">${pct}%</text>
    <text x="${cx + rr + 24}" y="${cy - 6}" font-size="26" font-weight="700">${num(g.n)}<tspan font-size="14" font-weight="400" class="muted"> / ${num(g.of)}</tspan></text>
    <text x="${cx + rr + 24}" y="${cy + 16}" font-size="13" font-weight="600">${esc(g.label)}</text>
    <text x="${cx + rr + 24}" y="${cy + 33}" font-size="12" class="muted">${esc(g.sub)}</text>
  </g>`;
  }).join('\n  ')}
</svg>
`;

// ---------- contribution calendar ----------
// GitHub-style year grid. Cells light up in a wave from left to right, then a soft
// highlight keeps sweeping across the filled cells.
const nonZero = days.map((d) => d.contributionCount).filter((c) => c > 0).sort((a, b) => a - b);
const q = (p) => nonZero[Math.min(nonZero.length - 1, Math.floor(p * nonZero.length))] ?? 1;
const cuts = [q(0.25), q(0.5), q(0.75)];
const level = (c) => (c === 0 ? 0 : c <= cuts[0] ? 1 : c <= cuts[1] ? 2 : c <= cuts[2] ? 3 : 4);
const CW = 800, CH = 196, cell = 11, cg = 3, cx0 = 44, cy0 = 54;
const calCells = [];
cal.weeks.forEach((w, wi) => w.contributionDays.forEach((d) => {
  const dow = new Date(d.date + 'T00:00:00Z').getUTCDay();
  calCells.push({ x: cx0 + wi * (cell + cg), y: cy0 + dow * (cell + cg), d, wi, dow });
}));
const monthLabels = [];
cal.weeks.forEach((w, wi) => {
  const first = w.contributionDays[0].date;
  const prevW = cal.weeks[wi - 1];
  if (wi > 0 && first.slice(5, 7) !== prevW.contributionDays[0].date.slice(5, 7)) {
    if (wi < cal.weeks.length - 2) monthLabels.push(`<text x="${cx0 + wi * (cell + cg)}" y="${cy0 - 10}" font-size="11" class="muted">${monthName(first.slice(0, 7))}</text>`);
  }
});
const sweepW = 160;
const calendarSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="Contribution calendar: ${cal.totalContributions} contributions in the last year">${style(`
    .l0 { fill: #ebedf0; } .l1 { fill: #9be9a8; } .l2 { fill: #40c463; } .l3 { fill: #30a14e; } .l4 { fill: #216e39; }
    @media (prefers-color-scheme: dark) { .l0 { fill: #161b22; } .l1 { fill: #0e4429; } .l2 { fill: #006d32; } .l3 { fill: #26a641; } .l4 { fill: #39d353; } }
    .c { opacity: 0; animation: pop .45s ease-out forwards; }
    @keyframes pop { from { opacity: 0; } to { opacity: 1; } }`)}
  <defs>
    <linearGradient id="sweep" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#56d364" stop-opacity="0"/><stop offset=".5" stop-color="#56d364" stop-opacity=".6"/><stop offset="1" stop-color="#56d364" stop-opacity="0"/>
    </linearGradient>
    <mask id="filled">${calCells.filter((c) => c.d.contributionCount > 0).map((c) => `<rect x="${c.x}" y="${c.y}" width="${cell}" height="${cell}" rx="2" fill="#fff"/>`).join('')}</mask>
  </defs>
  ${frame(CW, CH)}${sheen(CW)}
  <g class="rise">
    <text x="${cx0}" y="26" font-size="15" font-weight="600">${num(cal.totalContributions)} contributions in the last year</text>
  </g>
  ${monthLabels.join('')}
  ${[['Mon', 1], ['Wed', 3], ['Fri', 5]].map(([t, r]) => `<text x="${cx0 - 8}" y="${cy0 + r * (cell + cg) + 9}" font-size="10" class="muted" text-anchor="end">${t}</text>`).join('')}
  ${calCells.map((c) => `<rect x="${c.x}" y="${c.y}" width="${cell}" height="${cell}" rx="2" class="c l${level(c.d.contributionCount)}" style="animation-delay:${r2(0.2 + c.wi * 0.025 + c.dow * 0.012)}s"><title>${fmt(c.d.date, true)}: ${c.d.contributionCount}</title></rect>`).join('')}
  <g mask="url(#filled)">
    <rect x="-${sweepW}" y="${cy0}" width="${sweepW}" height="${7 * (cell + cg)}" fill="url(#sweep)">
      <animate attributeName="x" values="-${sweepW};${CW}" dur="5s" begin="2s" repeatCount="indefinite"/>
    </rect>
  </g>
  <g font-size="10" class="muted">
    <text x="${CW - 178}" y="${CH - 18}" class="muted">Less</text>
    ${[0, 1, 2, 3, 4].map((l) => `<rect x="${CW - 150 + l * 15}" y="${CH - 28}" width="${cell}" height="${cell}" rx="2" class="l${l}"/>`).join('')}
    <text x="${CW - 70}" y="${CH - 18}" class="muted">More</text>
  </g>
</svg>
`;

// ---------- "What I build" grid ----------
// Six cards, each with a small looping icon drawn in SVG.
const icons = {
  saas: `<g>${[0, 1, 2].map((k) => `<rect x="0" y="${k * 9}" width="30" height="7" rx="2" fill="var(--accent)" opacity="${1 - k * 0.25}"><animate attributeName="x" values="0;${k % 2 ? -3 : 3};0" dur="${2 + k * 0.4}s" repeatCount="indefinite"/></rect>`).join('')}</g>`,
  market: `<g><path d="M3 10 L27 10 L24 28 L6 28 Z" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 10 Q10 2 15 2 Q20 2 20 10" fill="none" stroke="var(--accent)" stroke-width="2.5"/>
      ${[0, 1, 2].map((k) => `<circle cx="${9 + k * 6}" cy="19" r="2" fill="var(--accent)"><animate attributeName="cy" values="19;15;19" dur="1.2s" begin="${k * 0.2}s" repeatCount="indefinite"/></circle>`).join('')}</g>`,
  tools: `<g transform="translate(15 15)"><g><path d="${Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4; return `M${r2(Math.cos(a) * 9)} ${r2(Math.sin(a) * 9)} L${r2(Math.cos(a) * 14)} ${r2(Math.sin(a) * 14)}`; }).join(' ')}" stroke="var(--accent)" stroke-width="5" stroke-linecap="round"/>
      <circle r="9" fill="none" stroke="var(--accent)" stroke-width="3"/><circle r="3.5" fill="var(--accent)"/>
      <animateTransform attributeName="transform" type="rotate" values="0;360" dur="6s" repeatCount="indefinite"/></g></g>`,
  learn: `<g><rect x="0" y="4" width="30" height="20" rx="3" fill="none" stroke="var(--accent)" stroke-width="2.5"/><path d="M12 9 L20 14 L12 19 Z" fill="var(--accent)"/>
      <rect x="0" y="27" width="30" height="3" rx="1.5" fill="var(--grid)"/><rect x="0" y="27" width="0" height="3" rx="1.5" fill="var(--accent)"><animate attributeName="width" values="0;30;30" keyTimes="0;.8;1" dur="2.6s" repeatCount="indefinite"/></rect></g>`,
  integrate: `<g><circle cx="4" cy="15" r="4" fill="var(--accent)"/><circle cx="28" cy="15" r="4" fill="var(--accent)"/><line x1="8" y1="15" x2="24" y2="15" stroke="var(--grid)" stroke-width="2.5"/>
      <circle cy="15" r="2.6" fill="var(--accent)"><animate attributeName="cx" values="8;24;8" dur="1.8s" repeatCount="indefinite"/></circle></g>`,
  audit: `<g><path d="M15 1 L28 6 V15 Q28 25 15 30 Q2 25 2 15 V6 Z" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M9 15 L13.5 19.5 L21 11" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="20" stroke-dashoffset="20">
      <animate attributeName="stroke-dashoffset" values="20;0;0;20" keyTimes="0;.35;.85;1" dur="3s" repeatCount="indefinite"/></path></g>`,
};
const buildCards = [
  ['saas', 'Multi-tenant SaaS', 'One codebase, many organisations,', 'strict tenant isolation'],
  ['market', 'Marketplaces & shops', 'Vendors, split orders, payouts,', 'stock reservation'],
  ['tools', 'Internal business tools', 'Stock, approvals, barcode', 'scanning, audit trails'],
  ['learn', 'Learning platforms', 'Courses, quizzes, progress', 'tracking, certificates'],
  ['integrate', 'Integrations', 'Payments, accounting, CRM,', 'webhooks that retry'],
  ['audit', 'Audits & maintenance', 'Performance, security,', 'deploys and backups'],
];
const BW = 800, pad = 16, bgap = 12, bcw = (BW - 2 * pad - 2 * bgap) / 3, bch = 104, BH = pad * 2 + bch * 2 + bgap;
const buildSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${BW}" height="${BH}" viewBox="0 0 ${BW} ${BH}" role="img" aria-label="What I build: ${esc(buildCards.map((c) => c[1]).join(', '))}">${style()}
  ${buildCards.map(([icon, title, l1, l2], k) => {
    const x = r2(pad + (k % 3) * (bcw + bgap)), y = r2(pad + Math.floor(k / 3) * (bch + bgap));
    return `<g class="rise" style="animation-delay:${r2(k * 0.12)}s">
    <g transform="translate(${x} ${y})">
      <rect x="0.5" y="0.5" width="${r2(bcw - 1)}" height="${bch - 1}" rx="10" fill="var(--bg)" stroke="var(--border)"/>
      <rect x="12" y="0.5" width="${r2(bcw - 24)}" height="2" rx="1" fill="var(--accent)" opacity=".5"/>
      <g transform="translate(18 20)">${icons[icon]}</g>
      <text x="62" y="36" font-size="14" font-weight="700">${esc(title)}</text>
      <text x="18" y="72" font-size="12" class="muted">${esc(l1)}</text>
      <text x="18" y="89" font-size="12" class="muted">${esc(l2)}</text>
    </g></g>`;
  }).join('\n  ')}
</svg>
`;

// ---------- get in touch ----------
const GW = 800, GH = 176;
const contact = `<svg xmlns="http://www.w3.org/2000/svg" width="${GW}" height="${GH}" viewBox="0 0 ${GW} ${GH}" role="img" aria-label="Have a project in mind? Start a project at horizen.ro/contact or write to hello@horizen.ro">${style(`
    .ring { transform-box: fill-box; transform-origin: center; animation: ring 2.2s ease-out infinite; }
    @keyframes ring { 0% { opacity: .55; transform: scale(1); } 100% { opacity: 0; transform: scale(1.18, 1.6); } }
    .nudge { animation: nudge 1.6s ease-in-out infinite; }
    @keyframes nudge { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(5px); } }`)}
  <defs><radialGradient id="blob"><stop offset="0" stop-color="var(--accent)" stop-opacity=".22"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></radialGradient></defs>
  ${frame(GW, GH)}${sheen(GW)}
  <circle cx="660" cy="90" r="150" fill="url(#blob)">
    <animate attributeName="cx" values="640;700;640" dur="9s" repeatCount="indefinite"/>
    <animate attributeName="cy" values="70;110;70" dur="7s" repeatCount="indefinite"/>
  </circle>
  <g class="rise">
    <text x="40" y="64" font-size="26" font-weight="700">Have a project in mind?</text>
    <text x="40" y="94" font-size="15" class="muted">You work directly with the person who writes the code.</text>
  </g>
  <g class="rise" style="animation-delay:.25s">
    <text x="40" y="136" font-size="14" class="muted">hello@horizen.ro  ·  horizen.ro  ·  LinkedIn</text>
  </g>
  <g class="rise" style="animation-delay:.4s"><g transform="translate(560 68)">
    <rect class="ring" x="0" y="0" width="200" height="44" rx="22" fill="none" stroke="var(--accent)" stroke-width="2"/>
    <rect x="0" y="0" width="200" height="44" rx="22" fill="var(--accent)"/>
    <text x="86" y="28" font-size="15" font-weight="700" text-anchor="middle" style="fill:var(--bg)">Start a project</text>
    <g class="nudge"><text x="166" y="28" font-size="17" font-weight="700" style="fill:var(--bg)">→</text></g>
  </g></g>
</svg>
`;

// ---------- section divider ----------
const DW = 800, DH = 14;
const divider = `<svg xmlns="http://www.w3.org/2000/svg" width="${DW}" height="${DH}" viewBox="0 0 ${DW} ${DH}" role="presentation">${style()}
  <defs><linearGradient id="dl" x1="0" x2="1"><stop offset="0" stop-color="var(--border)" stop-opacity="0"/><stop offset=".15" stop-color="var(--border)"/><stop offset=".85" stop-color="var(--border)"/><stop offset="1" stop-color="var(--border)" stop-opacity="0"/></linearGradient>
  <linearGradient id="glow" x1="0" x2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity="0"/><stop offset=".5" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
  <rect x="0" y="${DH / 2 - 0.5}" width="${DW}" height="1" fill="url(#dl)"/>
  <rect x="-200" y="${DH / 2 - 1}" width="200" height="2" rx="1" fill="url(#glow)">
    <animate attributeName="x" values="-200;${DW}" dur="4.5s" repeatCount="indefinite"/>
  </rect>
  <circle cx="${DW / 2}" cy="${DH / 2}" r="3" fill="var(--accent)"><animate attributeName="opacity" values=".35;1;.35" dur="2.4s" repeatCount="indefinite"/></circle>
</svg>
`;

mkdirSync('dist', { recursive: true });
writeFileSync('dist/calendar.svg', calendarSvg);
writeFileSync('dist/build.svg', buildSvg);
writeFileSync('dist/contact.svg', contact);
writeFileSync('dist/divider.svg', divider);
writeFileSync('dist/stack.svg', stack);
writeFileSync('dist/rings.svg', ringsSvg);
writeFileSync('dist/header.svg', header);
writeFileSync('dist/stats.svg', stats);
writeFileSync('dist/activity.svg', activity);
console.log(`total=${cal.totalContributions} month=${thisMonth.count} current=${current.len} longest=${longest.len} months=${months.map((m) => m.count).join(',')}`);
