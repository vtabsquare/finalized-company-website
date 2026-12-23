// The catalogue, not a model, supplies URLs and the figures used in estimates.
const aliases = [
  [
    'ai-migration-factory-databricks-control-plane',
    /\b(?:databricks|data bricks|lakehouse|migration factory|t-sql|sql server)\b/i,
  ],
  ['qlik-to-powerbi-migration', /\bqlik(?:view|sense)?\b/i],
  ['tableau2pbi-enterprise-bi-migration-workbench', /\b(?:tableau|twbx?)\b/i],
  ['ai-reporting-platform', /\b(?:reporting (?:studio|platform|tool)|vtab reporting|build reports)\b/i],
  [
    'power-bi-testing-services',
    /\b(?:power\s?bi|pbi)\b.{0,28}\b(?:qa|test\w*|validat\w*|regression)\b|\b(?:qa|test\w*|validat\w*)\b.{0,28}\b(?:power\s?bi|pbi)\b/i,
  ],
  ['qa-ai-autonomous-testing-platform', /\bqa[- ]ai\b|\b(?:web|windows|software) testing\b/i],
  ['postgresql-to-sqlserver-migration', /\bpostgres(?:ql)?\b/i],
  ['ai-l1-support-agent', /\bl1\b|service desk/i],
  ['ai-recruitment-agent', /recruitment/i],
  ['ai-marketing-agent-', /marketing agent/i],
  ['smart-invoice-management-system', /\binvoic(?:e|ing)\b/i],
  ['buildsmart-estimator', /buildsmart/i],
  ['vtab-office-suite-365-unified-enterprise-workspace-sso-hub', /vtab (office|365)/i],
];

export function matches(text, items) {
  const q = text.toLowerCase();
  const ids = aliases.filter(([, pattern]) => pattern.test(q)).map(([id]) => id);
  if (ids.includes('postgresql-to-sqlserver-migration') && !/databricks/i.test(q) && ids[0] === aliases[0][0])
    ids.shift();
  return items.filter((p) => ids.includes(p.id) || (p.title && q.includes(p.title.toLowerCase())));
}

export function intent(q) {
  if (/\b(compare|comparison|versus|vs|difference between)\b/i.test(q)) return 'compare';
  if (/\b(video|recording|recorded|play|watch|show me (?:a |the )?(?:.{1,50} )?demo)\b/i.test(q))
    return 'video';
  if (
    /\b(book|schedule|arrange|request|reserve)\b.{0,65}\b(call|demo|meeting|walkthrough|slot|appointment)\b|\b(live demo|book (?:it|one)|demo booking|(?:need|want|like) (?:a )?demo)\b|^demo$/i.test(
      q,
    )
  )
    return 'book';
  if (/\b(roi|save|saved|savings|opex|capex|payback)\b|reduce (?:my |our )?cost/i.test(q)) return 'roi';
  if (/\b(free consultation|talk to (a |an |your )?(person|expert|human|team)|contact me)\b/i.test(q))
    return 'consult';
  if (/^(explore|show|list|recommend|which|what).*(accelerator|product|solution)/i.test(q)) return 'explore';
  return 'ask';
}

export function media(raw, origin) {
  if (!raw) return;
  try {
    const url = new URL(raw, origin);
    if (url.username || url.password) return;
    if (url.origin !== origin && url.protocol !== 'https:') return;
    if (
      (url.origin === origin || url.hostname === 'pxkwgedplrygvqxbckxf.supabase.co') &&
      /\.(mp4|webm|m4v)$/i.test(url.pathname)
    )
      return { kind: 'clip', src: url.href };
    if (['youtu.be', 'www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com'].includes(url.hostname)) {
      const key =
        url.hostname === 'youtu.be'
          ? url.pathname.slice(1)
          : url.searchParams.get('v') || url.pathname.split('/embed/')[1];
      if (/^[\w-]{11}$/.test(key || ''))
        return { kind: 'embed', src: 'https://www.youtube-nocookie.com/embed/' + key };
    }
  } catch {
    /* No usable public recording */
  }
}

export function bookingLink(raw) {
  try {
    const u = new URL(raw);
    if (
      u.protocol === 'https:' &&
      !u.port &&
      !u.username &&
      !u.password &&
      [
        'outlook.office.com',
        'outlook.office365.com',
        'outlook.cloud.microsoft',
        'bookings.microsoft.com',
        'book.ms',
        'bookings.office.com',
      ].includes(u.hostname) &&
      u.pathname.length > 1
    )
      return u.href;
  } catch {
    /* A request can still be submitted for staff confirmation. */
  }
}

export function estimate({ hours, rate, reduction, opex, capex, setup, monthly, months }) {
  if (
    ![hours, rate, reduction, opex, capex, setup, monthly, months].every(
      (v) => Number.isFinite(v) && v >= 0 && v <= 1e10,
    ) ||
    reduction > 100 ||
    !Number.isInteger(months) ||
    months < 1 ||
    months > 120
  )
    return null;
  const time = (hours * months * reduction) / 100,
    labor = time * rate,
    operating = opex * months;
  const costs = setup + monthly * months,
    gross = labor + operating + capex,
    net = gross - costs;
  return { time, labor, operating, capex, costs, gross, net, roi: costs ? (100 * net) / costs : null };
}

export function safePath(path) {
  return typeof path === 'string' && /^\/(?![\/\\])[^\\\s]*$/.test(path);
}
