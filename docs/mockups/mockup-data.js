// Sample data and small drawing helpers shared by the three mockups.
// Today is fixed so every mockup shows the same figures.

const TODAY = new Date(2026, 10, 23);
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

const STAGES = [
  { key: 'new', name: 'New', p: 10, color: '#06D6A0', tint: '#DAF9F1', ink: '#037658', on: '#073B4C' },
  { key: 'qualified', name: 'Qualified', p: 25, color: '#FFC145', tint: '#FFF6E3', ink: '#8C6A26', on: '#073B4C' },
  { key: 'proposal', name: 'Proposal', p: 50, color: '#F78C6B', tint: '#FEEEE9', ink: '#A15B46', on: '#073B4C' },
  { key: 'negotiation', name: 'Negotiation', p: 75, color: '#118AB2', tint: '#DBEDF3', ink: '#0E6E8E', on: '#FFFFFF' },
  { key: 'won', name: 'Won', p: 100, color: '#073B4C', tint: '#E1E8EA', ink: '#073B4C', on: '#FFFFFF' },
  { key: 'lost', name: 'Lost', p: 0, color: '#8FA7AE', tint: '#E6EBED', ink: '#456C79', on: '#073B4C' },
];
const STAGE = Object.fromEntries(STAGES.map(s => [s.key, s]));
const OPEN = ['new', 'qualified', 'proposal', 'negotiation'];

const DEALS = [
  { name: 'Multi-site rollout', org: 'Lakeside Hotels', contact: 'Chloe Adams', stage: 'new', value: 92000, close: '2027-03-31' },
  { name: 'Starter subscription', org: 'Meadow Grocers', contact: 'Priya Nair', stage: 'new', value: 8500, close: '2027-02-15' },
  { name: 'Website chat add-on', org: 'Pinnacle Media', contact: 'Jonas Berg', stage: 'new', value: 6000, close: '2027-01-29' },
  { name: 'Fleet tracking rollout', org: 'Northwind Logistics', contact: 'Sam Whitaker', stage: 'qualified', value: 64000, close: '2027-01-15' },
  { name: 'Inventory sync', org: 'Bluebell Retail Group', contact: 'Aisha Khan', stage: 'qualified', value: 22000, close: '2026-11-10' },
  { name: 'Patient portal setup', org: 'Harbor Health Clinics', contact: 'Grace Liu', stage: 'qualified', value: 38500, close: '2026-12-18' },
  { name: 'Claims workflow', org: 'Keystone Insurance', contact: 'Omar Haddad', stage: 'proposal', value: 120000, probability: 40, close: '2027-02-26' },
  { name: 'Case management suite', org: 'Cedar & Pine Legal', contact: 'Rosa Martinez', stage: 'proposal', value: 57000, close: '2027-01-08' },
  { name: 'Annual subscription renewal', org: 'Summit Credit Union', contact: 'Dana Reyes', stage: 'proposal', value: 45000, close: '2026-12-11' },
  { name: 'Classroom licenses', org: 'Brightpath Academy', contact: 'Ben Carter', stage: 'proposal', value: 18000, close: '2026-11-13' },
  { name: 'District-wide rollout', org: 'Willow Creek Schools', contact: 'Lena Fischer', stage: 'negotiation', value: 140000, close: '2026-12-31' },
  { name: 'Plant floor dashboards', org: 'Ironwood Manufacturing', contact: 'Tom Okafor', stage: 'negotiation', value: 86000, probability: 80, close: '2026-12-04' },
  { name: 'Site scheduling', org: 'Granite Build Co.', contact: 'Marcus Bell', stage: 'negotiation', value: 29500, close: '2026-11-18' },
  { name: 'Reporting add-on', org: 'Redwood Dental Partners', contact: 'Nina Patel', stage: 'won', value: 41000, close: '2026-11-20' },
  { name: 'Policy admin setup', org: 'Keystone Insurance', contact: 'Omar Haddad', stage: 'won', value: 76000, close: '2026-10-15' },
  { name: 'Patient reminders', org: 'Harbor Health Clinics', contact: 'Grace Liu', stage: 'won', value: 15500, close: '2026-09-29' },
  { name: 'Newsroom planning tool', org: 'Pinnacle Media', contact: 'Jonas Berg', stage: 'won', value: 40000, close: '2026-09-03' },
  { name: 'Quality tracking suite', org: 'Ironwood Manufacturing', contact: 'Tom Okafor', stage: 'won', value: 104000, close: '2026-08-12' },
  { name: 'Teacher portal', org: 'Brightpath Academy', contact: 'Ben Carter', stage: 'won', value: 27000, close: '2026-07-16' },
  { name: 'Reporting add-on', org: 'Meadow Grocers', contact: 'Hugo Silva', stage: 'won', value: 16000, close: '2026-06-25' },
  { name: 'Warehouse scanners setup', org: 'Northwind Logistics', contact: 'Sam Whitaker', stage: 'won', value: 72000, close: '2026-06-04' },
  { name: 'Booking system upgrade', org: 'Lakeside Hotels', contact: 'Chloe Adams', stage: 'won', value: 36500, close: '2026-05-14' },
  { name: 'Annual subscription', org: 'Cedar & Pine Legal', contact: 'Rosa Martinez', stage: 'won', value: 31000, close: '2026-03-27' },
  { name: 'Member app', org: 'Summit Credit Union', contact: 'Dana Reyes', stage: 'won', value: 31000, close: '2026-03-06' },
  { name: 'Store analytics', org: 'Bluebell Retail Group', contact: 'Aisha Khan', stage: 'won', value: 48000, close: '2026-02-17' },
  { name: 'Front desk suite', org: 'Redwood Dental Partners', contact: 'Nina Patel', stage: 'won', value: 15500, close: '2026-01-21' },
  { name: 'Payroll module', org: 'Atlas Freight', contact: 'Victor Huang', stage: 'won', value: 24000, close: '2025-12-09' },
  { name: 'Document archive', org: 'Cedar & Pine Legal', contact: 'Rosa Martinez', stage: 'lost', value: 26000, close: '2026-10-28' },
  { name: 'Guest wifi portal', org: 'Lakeside Hotels', contact: 'Chloe Adams', stage: 'lost', value: 9000, close: '2026-09-17' },
  { name: 'Equipment tracking', org: 'Granite Build Co.', contact: 'Marcus Bell', stage: 'lost', value: 18500, close: '2026-07-30' },
  { name: 'Loyalty program', org: 'Bluebell Retail Group', contact: 'Aisha Khan', stage: 'lost', value: 34000, close: '2026-05-29' },
  { name: 'Site licenses', org: 'Willow Creek Schools', contact: 'Lena Fischer', stage: 'lost', value: 55000, close: '2026-04-08' },
  { name: 'Route planning pilot', org: 'Atlas Freight', contact: 'Victor Huang', stage: 'lost', value: 12000, close: '2026-01-12' },
].map(d => {
  const probability = d.probability ?? STAGE[d.stage].p;
  const closeDate = toDate(d.close);
  return { ...d, probability, closeDate, expected: Math.round(d.value * probability / 100), late: OPEN.includes(d.stage) && closeDate < TODAY };
});

const sum = (list, f) => list.reduce((t, x) => t + f(x), 0);
const dealsIn = key => DEALS.filter(d => d.stage === key);
const COLUMNS = STAGES.map(s => {
  const deals = dealsIn(s.key);
  return { ...s, deals, count: deals.length, total: sum(deals, d => d.value), expected: sum(deals, d => d.expected) };
});
const openDeals = DEALS.filter(d => OPEN.includes(d.stage));
const OPEN_TOTAL = sum(openDeals, d => d.value);
const OPEN_EXPECTED = sum(openDeals, d => d.expected);
const OPEN_COUNT = openDeals.length;

const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2025, 11 + i, 1));
const monthKey = d => `${d.getFullYear()}-${d.getMonth()}`;
const won = dealsIn('won');
const lost = dealsIn('lost');
const WON_BY_MONTH = MONTHS.map(m => {
  const inMonth = won.filter(d => monthKey(d.closeDate) === monthKey(m));
  return { month: m, label: m.toLocaleString('en-US', { month: 'short' }), revenue: sum(inMonth, d => d.value), count: inMonth.length };
});
const WON_TOTAL = sum(won, d => d.value);
const WON_COUNT = won.length;
const WIN_RATE = Math.round(100 * won.length / (won.length + lost.length));

const FUNNEL = ['new', 'qualified', 'proposal', 'negotiation', 'won'].map((key, i, keys) => {
  const reached = DEALS.filter(d => keys.indexOf(d.stage) >= i);
  return { ...STAGE[key], count: reached.length, total: sum(reached, d => d.value) };
});

const FOLLOW_UPS = {
  overdue: [
    { text: 'Check in after the demo', on: 'Marcus Bell', kind: 'contact', due: '2026-11-16' },
    { text: 'Send revised pricing', on: 'Site scheduling', kind: 'deal', due: '2026-11-18' },
    { text: 'Call about the renewal terms', on: 'Dana Reyes', kind: 'contact', due: '2026-11-20' },
    { text: 'Chase the signed order form', on: 'Classroom licenses', kind: 'deal', due: '2026-11-21' },
  ],
  upcoming: [
    { text: 'Prepare the demo for their IT team', on: 'District-wide rollout', kind: 'deal', due: '2026-11-23' },
    { text: 'Email the grocery case study', on: 'Priya Nair', kind: 'contact', due: '2026-11-24' },
    { text: 'Confirm the portal timeline', on: 'Patient portal setup', kind: 'deal', due: '2026-11-25' },
    { text: 'Send the contract draft', on: 'Plant floor dashboards', kind: 'deal', due: '2026-11-27' },
    { text: 'Book an onsite visit', on: 'Fleet tracking rollout', kind: 'deal', due: '2026-11-30' },
  ],
};

const RECENT = [
  { type: 'stage', text: 'Moved from Proposal to Negotiation', on: 'District-wide rollout', ago: '2 hours ago' },
  { type: 'call', text: 'Talked through pricing with Tom. They want a three-year term.', on: 'Plant floor dashboards', ago: '4 hours ago' },
  { type: 'email', text: 'Sent back the security questionnaire', on: 'Claims workflow', ago: 'Yesterday' },
  { type: 'note', text: 'Budget approved for Q1. Waiting on their legal team.', on: 'Annual subscription renewal', ago: 'Yesterday' },
  { type: 'stage', text: 'Moved from Negotiation to Won', on: 'Reporting add-on', ago: '3 days ago' },
  { type: 'call', text: 'Intro call. Four stores, all on spreadsheets today.', on: 'Priya Nair', ago: '3 days ago' },
  { type: 'stage', text: 'Moved from New to Qualified', on: 'Patient portal setup', ago: '4 days ago' },
  { type: 'email', text: 'Shared the rollout plan with their IT team', on: 'District-wide rollout', ago: '5 days ago' },
  { type: 'note', text: 'Prefers email to calls before 10am', on: 'Lena Fischer', ago: '6 days ago' },
  { type: 'call', text: 'Walked their claims team through the demo', on: 'Claims workflow', ago: '6 days ago' },
];

// Formatting

const money = v => '$' + Math.round(v).toLocaleString('en-US');
const moneyShort = v => v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : v >= 1e5 ? `$${Math.round(v / 1e3)}K` : v >= 1e3 ? `$${+(v / 1e3).toFixed(1)}K` : money(v);
const shortDate = d => (typeof d === 'string' ? toDate(d) : d).toLocaleString('en-US', { month: 'short', day: 'numeric' });
const longToday = TODAY.toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const daysLate = s => Math.round((TODAY - toDate(s)) / 864e5);
const daysUntil = s => Math.round((toDate(s) - TODAY) / 864e5);
const dueLabel = s => { const n = daysUntil(s); return n === 0 ? 'Due today' : n === 1 ? 'Tomorrow' : shortDate(s); };
const initials = name => name.split(' ').map(w => w[0]).join('').slice(0, 2);

// Icons, drawn from the lucide set

const ICON_PATHS = {
  dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  organizations: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
  contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  deals: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
  pipeline: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 7v7"/><path d="M12 7v4"/><path d="M16 7v9"/>',
  call: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  email: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  note: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  stage: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
};
const icon = (name, size = 18, stroke = 2) =>
  `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;

const NAV = [
  { key: 'dashboard', name: 'Dashboard' },
  { key: 'organizations', name: 'Organizations' },
  { key: 'contacts', name: 'Contacts' },
  { key: 'deals', name: 'Deals' },
  { key: 'pipeline', name: 'Pipeline' },
];

// Charts. Each returns an SVG string. Text uses ink colors, never the series color.

function lineChart({ values, labels, w, h, color, grid = '#E6EBED', axis = '#456C79', surface = '#FFFFFF', yMax, ticks, fill = true, id = 'line' }) {
  const pad = { l: 52, r: 24, t: 24, b: 30 };
  const x = i => pad.l + i * (w - pad.l - pad.r) / (values.length - 1);
  const y = v => pad.t + (1 - v / yMax) * (h - pad.t - pad.b);
  const pts = values.map((v, i) => [x(i), y(v)]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  const area = `${line}L${x(values.length - 1)},${y(0)}L${x(0)},${y(0)}Z`;
  const last = pts[pts.length - 1];
  const peak = values.indexOf(Math.max(...values));
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Revenue won each month">
    <defs><linearGradient id="${id}-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0.28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    ${ticks.map(t => `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(t)}" y2="${y(t)}" stroke="${grid}" stroke-width="1"/>
      <text x="${pad.l - 10}" y="${y(t) + 4}" text-anchor="end" class="axis" fill="${axis}">${moneyShort(t).replace('$0.0K', '$0')}</text>`).join('')}
    ${fill ? `<path d="${area}" fill="url(#${id}-fill)"/>` : ''}
    <path d="${line}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${labels.map((l, i) => `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" class="axis" fill="${axis}">${l}</text>`).join('')}
    <circle cx="${pts[peak][0]}" cy="${pts[peak][1]}" r="4.5" fill="${color}" stroke="${surface}" stroke-width="2"/>
    <text x="${pts[peak][0]}" y="${pts[peak][1] - 12}" text-anchor="middle" class="value-label">${moneyShort(values[peak])}</text>
    <circle cx="${last[0]}" cy="${last[1]}" r="4.5" fill="${color}" stroke="${surface}" stroke-width="2"/>
    ${values.map((v, i) => `<rect x="${x(i) - 20}" y="${pad.t}" width="40" height="${h - pad.t - pad.b}" fill="transparent"><title>${labels[i]}: ${money(v)}</title></rect>`).join('')}
  </svg>`;
}

function barChart({ values, labels, w, h, color, grid = '#E6EBED', axis = '#456C79', yMax, ticks, barWidth = 0.5 }) {
  const pad = { l: 36, r: 12, t: 16, b: 30 };
  const slot = (w - pad.l - pad.r) / values.length;
  const bw = slot * barWidth;
  const y = v => pad.t + (1 - v / yMax) * (h - pad.t - pad.b);
  const base = y(0);
  const bar = (i, v) => {
    if (!v) return `<rect x="${pad.l + i * slot + (slot - bw) / 2}" y="${base - 2}" width="${bw}" height="2" rx="1" fill="${grid}"/>`;
    const x0 = pad.l + i * slot + (slot - bw) / 2, x1 = x0 + bw, top = y(v), r = Math.min(4, bw / 2);
    return `<path d="M${x0},${base}V${top + r}Q${x0},${top} ${x0 + r},${top}H${x1 - r}Q${x1},${top} ${x1},${top + r}V${base}Z" fill="${color}"/>`;
  };
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Deals won each month">
    ${ticks.map(t => `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(t)}" y2="${y(t)}" stroke="${grid}" stroke-width="1"/>
      <text x="${pad.l - 10}" y="${y(t) + 4}" text-anchor="end" class="axis" fill="${axis}">${t}</text>`).join('')}
    ${values.map((v, i) => bar(i, v)).join('')}
    ${labels.map((l, i) => `<text x="${pad.l + i * slot + slot / 2}" y="${h - 8}" text-anchor="middle" class="axis" fill="${axis}">${l}</text>`).join('')}
    ${values.map((v, i) => `<rect x="${pad.l + i * slot}" y="${pad.t}" width="${slot}" height="${h - pad.t - pad.b}" fill="transparent"><title>${labels[i]}: ${v} won</title></rect>`).join('')}
  </svg>`;
}
