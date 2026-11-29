// Generates dist/stats.svg (contributions + streaks) and dist/activity.svg (last 31 days)
// from the GitHub contribution calendar. Private contributions are counted when
// "Private contributions" is enabled in the profile settings. No dependencies.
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

// ---- streaks ----
let longest = { len: 0, start: null, end: null };
let run = { len: 0, start: null };
for (const d of days) {
  if (d.contributionCount > 0) {
    run = run.len ? { len: run.len + 1, start: run.start } : { len: 1, start: d.date };
    if (run.len > longest.len) longest = { len: run.len, start: run.start, end: d.date };
  } else run = { len: 0, start: null };
}
// Current streak: today may still be empty, so start from yesterday in that case.
let i = days.length - 1;
if (days[i].contributionCount === 0) i--;
let current = { len: 0, start: null, end: i >= 0 ? days[i].date : null };
for (; i >= 0 && days[i].contributionCount > 0; i--) {
  current.len++;
  current.start = days[i].date;
}

const fmt = (iso, withYear = false) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC',
  });
const range = (a, b) => (a && b ? (a === b ? fmt(a, true) : `${fmt(a)} – ${fmt(b, true)}`) : 'No streak yet');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const style = `
  <style>
    :root { --bg:#ffffff; --border:#d0d7de; --text:#1f2328; --muted:#59636e; --accent:#1a7f37; --fill:#2da44e; --grid:#eaeef2; }
    @media (prefers-color-scheme: dark) {
      :root { --bg:#0d1117; --border:#30363d; --text:#e6edf3; --muted:#9198a1; --accent:#3fb950; --fill:#2ea043; --grid:#21262d; }
    }
    text { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; fill: var(--text); }
    .muted { fill: var(--muted); }
    .big { font-size: 30px; font-weight: 600; }
    .label { font-size: 14px; font-weight: 600; }
    .small { font-size: 12px; }
    .accent { fill: var(--accent); }
    .fade { opacity: 0; animation: in .6s ease-out forwards; }
    @keyframes in { to { opacity: 1; } }
  </style>`;

// ---- stats card ----
const W = 800, H = 170, col = W / 3;
const cells = [
  { value: cal.totalContributions.toLocaleString('en-US'), label: 'Contributions', sub: `${fmt(days[0].date)} – ${fmt(days.at(-1).date, true)}` },
  { value: `${current.len}`, label: 'Current streak', sub: current.len ? range(current.start, current.end) : 'Start one today', accent: true },
  { value: `${longest.len}`, label: 'Longest streak', sub: range(longest.start, longest.end) },
];
const stats = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${cal.totalContributions} contributions in the last year, current streak ${current.len} days, longest streak ${longest.len} days">${style}
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="6" fill="var(--bg)" stroke="var(--border)"/>
  <line x1="${col}" y1="30" x2="${col}" y2="${H - 30}" stroke="var(--border)"/>
  <line x1="${col * 2}" y1="30" x2="${col * 2}" y2="${H - 30}" stroke="var(--border)"/>
  ${cells.map((c, k) => `<g class="fade" style="animation-delay:${k * 0.15}s" text-anchor="middle">
    <text x="${col * k + col / 2}" y="72" class="big${c.accent ? ' accent' : ''}">${esc(c.value)}</text>
    <text x="${col * k + col / 2}" y="102" class="label">${esc(c.label)}</text>
    <text x="${col * k + col / 2}" y="126" class="small muted">${esc(c.sub)}</text>
  </g>`).join('\n  ')}
</svg>
`;

// ---- activity graph (last 31 days) ----
const last = days.slice(-31);
const GW = 800, GH = 280, pl = 48, pr = 20, pt = 48, pb = 40;
const iw = GW - pl - pr, ih = GH - pt - pb;
const max = Math.max(4, ...last.map((d) => d.contributionCount));
const step = Math.max(1, Math.ceil(max / 4));
const top = step * 4;
const x = (k) => pl + (iw * k) / (last.length - 1);
const y = (v) => pt + ih - (ih * v) / top;
const pts = last.map((d, k) => [x(k), y(d.contributionCount)]);
const line = pts.map(([px, py], k) => `${k ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
const area = `${line} L${x(last.length - 1).toFixed(1)} ${y(0)} L${x(0).toFixed(1)} ${y(0)} Z`;
const sum = last.reduce((s, d) => s + d.contributionCount, 0);
const activity = `<svg xmlns="http://www.w3.org/2000/svg" width="${GW}" height="${GH}" viewBox="0 0 ${GW} ${GH}" role="img" aria-label="${sum} contributions in the last 31 days">${style}
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="var(--fill)" stop-opacity=".35"/><stop offset="1" stop-color="var(--fill)" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="reveal"><rect x="0" y="0" width="0" height="${GH}"><animate attributeName="width" from="0" to="${GW}" dur="1.6s" fill="freeze"/></rect></clipPath></defs>
  <rect x="0.5" y="0.5" width="${GW - 1}" height="${GH - 1}" rx="6" fill="var(--bg)" stroke="var(--border)"/>
  <text x="${pl}" y="30" class="label">Contributions · last 31 days</text>
  <text x="${GW - pr}" y="30" class="small muted" text-anchor="end">${sum.toLocaleString('en-US')} total</text>
  ${[0, 1, 2, 3, 4].map((t) => `<line x1="${pl}" x2="${GW - pr}" y1="${y(t * step)}" y2="${y(t * step)}" stroke="var(--grid)"/>
  <text x="${pl - 8}" y="${y(t * step) + 4}" class="small muted" text-anchor="end">${t * step}</text>`).join('\n  ')}
  ${last.map((d, k) => (k % 5 === 0 || k === last.length - 1)
    ? `<text x="${x(k)}" y="${GH - 14}" class="small muted" text-anchor="middle">${fmt(d.date)}</text>` : '').join('')}
  <g clip-path="url(#reveal)">
    <path d="${area}" fill="url(#g)"/>
    <path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map(([px, py], k) => `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.5" fill="var(--bg)" stroke="var(--accent)" stroke-width="2"><title>${fmt(last[k].date, true)}: ${last[k].contributionCount}</title></circle>`).join('')}
  </g>
</svg>
`;

mkdirSync('dist', { recursive: true });
writeFileSync('dist/stats.svg', stats);
writeFileSync('dist/activity.svg', activity);
console.log(`total=${cal.totalContributions} current=${current.len} longest=${longest.len} last31=${sum}`);
