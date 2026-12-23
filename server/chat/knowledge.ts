/**
 * The assistant's knowledge: built from the same content the website shows.
 *
 * - Products and dashboards come live from the Supabase `products` table, with the
 *   site's own wording applied (applySiteCopy) and the "See details" story (storyFor),
 *   so an edit made for the website reaches the assistant within minutes.
 * - Services, company facts and careers come from the site's data files.
 * - Answers the team has approved (Supabase `chat_learned_answers`) are added on top.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Product } from '../../src/types';
import { agentProducts } from '../../src/data/agentProducts';
import { WHO_WE_ARE, ACHIEVEMENTS, REASONS, CAREER_ROLES } from '../../src/data/contentData';
import { applySiteCopy } from '../../src/data/plainSummaries';
import { storyFor } from '../../src/data/productStories';
import { SERVICES } from '../../src/data/services';
import { COMPANY, COMPANY_FAQ, PRODUCT_PURPOSE, SERVICE_PURPOSE, SITE_PAGES } from './companyFacts';
import { SemanticIndex } from './semantic';

export interface KnowledgeDoc {
  id: string;
  kind: 'product' | 'dashboard' | 'service' | 'company' | 'faq' | 'career' | 'learned';
  title: string;
  url?: string;
  text: string;
  /** Product id, for "open product" actions. */
  productId?: string;
}

export interface CatalogEntry {
  id: string;
  title: string;
  group: string;
  summary: string;
  url: string;
  isDashboard: boolean;
  media: ProductMedia;
}

/** What a product's See Details page shows, so the assistant can point to it. */
export interface ProductMedia {
  /** Overview video at the top of the page. */
  video: boolean;
  /** "How it works" demo video (section ps-how). */
  demoVideo: boolean;
  /** Live, working demo (section ps-demo). */
  liveDemo: boolean;
  /** Presentation (PPT) link at the top of the page. */
  slides: boolean;
}

export interface ChatConfig {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  supabaseServiceKey?: string;
  cacheDir?: string;
  productRefreshMs?: number;
  learnedRefreshMs?: number;
  /** Search by meaning with a local model (default on). */
  semanticSearch?: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Same exclusions as the website (src/hooks/useProjects.ts). */
function isShownOnSite(item: { id?: string; title?: string }): boolean {
  const id = (item.id || '').toLowerCase();
  const title = (item.title || '').toLowerCase();
  if (id.includes('sentinel') || title.includes('sentinel')) return false;
  if (id === 'insight-ai' || title.includes('vtab reporting tool')) return false;
  return true;
}

const parseMaybe = (v: unknown) => {
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return v; }
};
const asList = (v: unknown): string[] => {
  const parsed = parseMaybe(v);
  return Array.isArray(parsed) ? parsed.filter(x => typeof x === 'string') : [];
};

/** Mirror of formatSupabaseProduct in src/hooks/useProjects.ts, without browser-only parts. */
function fromDatabaseRow(item: any): Product {
  let demoSnippet: any = parseMaybe(item.demo_snippet ?? item.demoSnippet);
  let detailContent: any = parseMaybe(item.detail_content ?? item.detailContent);
  if (!detailContent && demoSnippet && demoSnippet.type === 'detailContent') {
    detailContent = { ...demoSnippet };
    delete detailContent.type;
    demoSnippet = undefined;
  }
  return applySiteCopy({
    id: item.id,
    title: item.title,
    shortDescription: item.short_description || item.shortDescription || '',
    fullDescription: item.full_description || item.fullDescription || '',
    category: item.category,
    subcategory: item.subcategory,
    tags: asList(item.tags),
    impactMetric: item.impact_metric || item.impactMetric || '',
    keyFeatures: asList(item.key_features ?? item.keyFeatures),
    techStack: asList(item.tech_stack ?? item.techStack),
    iconName: item.icon_name || 'Package',
    featured: item.featured ?? true,
    imageUrl: '',
    embedUrl: item.embed_url || detailContent?.embedUrl || demoSnippet?.embedUrl || '',
    demoSnippet,
    detailContent,
  } as Product);
}

/** Mirror of the media rules in src/components/ProductDetailPage.tsx. */
export function productMedia(p: Product): ProductMedia {
  const story: any = storyFor(p);
  const detail = Object.fromEntries(Object.entries((p as any).detailContent || {}).filter(([, v]) => v !== '' && v != null));
  const saved: Record<string, any> = { ...((p as any).demoSnippet || {}), ...detail };
  return {
    video: Boolean((story.showVideo === false ? '' : saved.videoUrl) || story.videoUrl),
    demoVideo: Boolean(saved.demoVideoUrl || story.demoVideoUrl),
    liveDemo: Boolean(p.embedUrl || saved.embedUrl || story.demoUrl),
    slides: Boolean(story.showSlides === false ? '' : saved.pptUrl),
  };
}

function mediaLine(m: ProductMedia): string {
  const have = [
    m.video && 'an overview video at the top',
    m.demoVideo && 'a "How It Works" demo video',
    m.liveDemo && 'a live, working demo you can try',
    m.slides && 'a presentation (PPT) to view',
  ].filter(Boolean);
  return have.length
    ? `On its See Details page: ${have.join('; ')}.`
    : 'Its See Details page has no video, live demo or presentation yet; the team can share material or arrange a demo on request.';
}

const isDashboard = (p: Product) => /dashboard/i.test(p.category || '') || /dashboard|report$/i.test(p.id);

function serviceNameFor(product: Product): string {
  const service = SERVICES.find(s => s.productIds.includes(product.id));
  if (service) return service.name;
  if (isDashboard(product)) return 'Power BI Dashboards';
  return product.category || 'Products';
}

function productDoc(p: Product): KnowledgeDoc {
  const story = storyFor(p);
  const lines: string[] = [];
  lines.push(`${p.title} (${serviceNameFor(p)}).`);
  if (PRODUCT_PURPOSE[p.id]) lines.push(`What it is for: ${PRODUCT_PURPOSE[p.id]}`);
  if (p.shortDescription) lines.push(p.shortDescription);
  if (story.headline && story.headline !== p.shortDescription) lines.push(story.headline);
  if (story.about?.length) lines.push(...story.about);
  if (p.impactMetric) lines.push(`Headline result shown on the site: ${p.impactMetric}.`);
  if (story.madeFor?.length) lines.push(`Made for: ${story.madeFor.join('; ')}.`);
  if (story.features?.length) lines.push('Features: ' + story.features.map(f => `${f.title}: ${f.text}`).join(' | '));
  if (story.savings?.length) lines.push('Where it saves time or money: ' + story.savings.map(s => `${s.title}: ${s.text}`).join(' | '));
  if (story.steps?.length) lines.push('How it works: ' + story.steps.map((s, i) => `${i + 1}. ${s.title}: ${s.text}`).join(' '));
  if (story.daily?.length) lines.push('In a working day: ' + story.daily.map(d => `${d.who}: ${d.text}`).join(' | '));
  if (story.worksWith?.length) lines.push(`Works with: ${story.worksWith.join(', ')}.`);
  if (p.techStack?.length) lines.push(`Technology: ${p.techStack.join(', ')}.`);
  lines.push(mediaLine(productMedia(p)));
  return {
    id: `product:${p.id}`,
    kind: isDashboard(p) ? 'dashboard' : 'product',
    title: p.title,
    url: `/architecture/${p.id}`,
    text: lines.join('\n'),
    productId: p.id,
  };
}

/** The page that best shows each service; the rest open the Services page. */
const SERVICE_PAGE: Record<string, string> = {
  agents: '/#ai-agents-section',
  reporting: '/#section-bi-dashboards',
};

function staticDocs(): KnowledgeDoc[] {
  const docs: KnowledgeDoc[] = [];
  for (const s of SERVICES) {
    docs.push({
      id: `service:${s.id}`,
      kind: 'service',
      title: s.name,
      url: SERVICE_PAGE[s.id] || '/solutions',
      text: [`Service: ${s.name}.`, s.summary, SERVICE_PURPOSE[s.id] || '', 'Includes: ' + s.includes.join('; ') + '.'].join('\n'),
    });
  }
  docs.push({
    id: 'company:about',
    kind: 'company',
    title: 'About VTAB Square, offices and contact',
    url: '/about',
    text: [
      WHO_WE_ARE,
      'Work shown on the website: ' + ACHIEVEMENTS.map(a => `${a.value} ${a.label}`).join('; ') + '.',
      ...REASONS.map(r => `${r.title}: ${r.description}`),
      `Offices: ${COMPANY.offices.map(o => o.address).join(' | ')}.`,
      `Email ${COMPANY.email}; phone ${COMPANY.phone}.`,
    ].join('\n'),
  });
  for (const f of COMPANY_FAQ) docs.push({ id: f.id, kind: 'faq', title: f.title, url: f.url, text: f.text });
  docs.push({
    id: 'career:roles',
    kind: 'career',
    title: 'Careers and open roles at VTAB Square',
    url: '/careers',
    text: 'Careers: VTAB Square is hiring for these open roles; candidates apply on the Careers page with a resume.\n' + CAREER_ROLES.map(r => `${r.title} (${r.department}, ${r.location}, ${r.type}, ${r.experience}): ${r.description}`).join('\n'),
  });
  return docs;
}

// ---------------------------------------------------------------- retrieval

// Words that say nothing about what the visitor needs: "application", "tool" or "software" appear in many product names.
const STOP = new Set('a an and are as at be by can could do does for from have how i in is it me my of on or our please should so tell that the their them there these they this to us we what when where which who why will with would you your about any some get give application applications app apps tool tools software system systems solution solutions sell selling kindly show suits suit looking want need'.split(' '));
const SYNONYMS: Record<string, string[]> = {
  pbi: ['power', 'bi'], powerbi: ['power', 'bi'], dashboards: ['dashboard'], reports: ['report', 'reporting'],
  qlik: ['qlikview'], qlikview: ['qlik'], tableau: ['tableau'], databricks: ['lakehouse', 'databricks'],
  postgres: ['postgresql'], mssql: ['sql', 'server'], price: ['pricing', 'cost', 'quote'], prices: ['pricing', 'cost'],
  cost: ['pricing', 'quote'], hiring: ['recruitment', 'onboarding', 'career'], developer: ['career', 'role'], engineer: ['career', 'role'], vacancie: ['career'], apply: ['career'], recruit: ['recruitment', 'onboarding'],
  attendance: ['faceauth', 'face'], invoice: ['invoicing', 'invoice'], gst: ['invoice'], ticket: ['l1', 'support'],
  helpdesk: ['l1', 'support'], testing: ['qa', 'test'], qa: ['testing'], office: ['offices', 'location'],
  located: ['offices', 'location'], human: ['contact', 'person'], call: ['contact', 'phone'], job: ['careers', 'role'],
  jobs: ['careers', 'role'], vacancy: ['careers'], estimate: ['estimating', 'boq'], construction: ['builders', 'boq'],
  // Problem-first words visitors use without naming a product.
  password: ['l1', 'support', 'ticket'], vpn: ['l1', 'support'], unlock: ['l1', 'support'], servicenow: ['l1'], jira: ['l1'],
  resume: ['recruitment', 'onboarding', 'screening'], cv: ['recruitment', 'screening'], interview: ['recruitment', 'onboarding'], candidate: ['recruitment', 'screening'], recruitment: ['onboarding'],
  marketing: ['campaign', 'marketing'], social: ['marketing', 'campaign', 'instagram'], instagram: ['marketing'], facebook: ['marketing'], whatsapp: ['marketing'], campaign: ['marketing'],
  punch: ['attendance', 'faceauth'], clock: ['attendance', 'faceauth'], biometric: ['faceauth', 'face'], face: ['faceauth'],
  billing: ['invoice'], invoicing: ['invoice'], boq: ['estimator', 'buildsmart'], house: ['builder', 'boq'],
  box: ['packaging', 'carton'], carton: ['packaging'], freight: ['packaging', 'load'], shipping: ['packaging', 'freight'],
  bug: ['testing', 'qa'], bugs: ['testing', 'qa'], regression: ['testing', 'qa'], automation: ['automated'],
  sso: ['sign', 'office', 'suite'], payroll: ['office', 'suite', 'hr'], appraisal: ['office', 'suite', 'hr'],
  migrate: ['migration'], migrating: ['migration'], cloud: ['databricks', 'migration'], agent: ['agents'], agents: ['agent'],
  ecommerce: ['commerce', 'marketplace', 'amazon', 'seller'], 'e-commerce': ['commerce', 'marketplace'], amazon: ['marketplace', 'commerce'], analytic: ['analytics'], analytics: ['analytics', 'reporting'], bi: ['reporting'], kpi: ['kpis', 'reporting'],
  test: ['testing', 'qa', 'regression'], tests: ['testing', 'qa'], tested: ['testing'], number: ['figure'], numbers: ['figure'], figures: ['figure'],
  wrong: ['rca', 'root', 'cause', 'figure'], incorrect: ['rca', 'root', 'cause'], mismatch: ['rca', 'reconcil'], prepare: ['manual', 'spreadsheet'], excel: ['spreadsheet', 'manual'], spreadsheet: ['manual'], manual: ['spreadsheet'],
  popular: ['main', 'flagship'], best: ['main', 'flagship'], top: ['main', 'flagship'], selling: ['main', 'flagship'],
  deployment: ['support', 'hand', 'over'], deploy: ['support'], maintenance: ['support', 'change'], aftercare: ['support'], amc: ['support'], warranty: ['support'], training: ['support', 'training'],
  long: ['timeline'], duration: ['timeline'], weeks: ['timeline'], trial: ['trial', 'demo'], free: ['trial'],
  iso: ['certification'], soc: ['certification'], certified: ['certification'], nda: ['certification'], gdpr: ['compliance'], hipaa: ['compliance'], premise: ['hosting'],
};

export function tokenize(text: string): string[] {
  const raw = text.toLowerCase().replace(/[^a-z0-9+#.\s-]/g, ' ').split(/[\s\-./]+/).filter(Boolean);
  const out: string[] = [];
  for (let t of raw) {
    if (STOP.has(t) || t.length < 2) continue;
    if (t.length > 4 && t.endsWith('s') && !t.endsWith('ss')) t = t.slice(0, -1);
    out.push(t);
    for (const s of SYNONYMS[t] || []) out.push(s);
  }
  return out;
}

class Index {
  private docs: KnowledgeDoc[] = [];
  private tf: Map<string, number>[] = [];
  private lens: number[] = [];
  private df = new Map<string, number>();
  private avg = 1;
  constructor(docs: KnowledgeDoc[]) {
    this.docs = docs;
    for (const d of docs) {
      // Titles count three times: a question naming a product should find it first.
      const toks = [...tokenize(d.title), ...tokenize(d.title), ...tokenize(d.title), ...tokenize(d.text)];
      const m = new Map<string, number>();
      for (const t of toks) m.set(t, (m.get(t) || 0) + 1);
      this.tf.push(m);
      this.lens.push(toks.length);
      for (const t of m.keys()) this.df.set(t, (this.df.get(t) || 0) + 1);
    }
    this.avg = this.lens.reduce((a, b) => a + b, 0) / Math.max(1, docs.length);
  }
  search(query: string, k: number): { doc: KnowledgeDoc; score: number }[] {
    const q = [...new Set(tokenize(query))];
    const N = this.docs.length;
    const scored = this.docs.map((doc, i) => {
      let s = 0;
      for (const t of q) {
        const f = this.tf[i].get(t);
        if (!f) continue;
        const idf = Math.log(1 + (N - (this.df.get(t) || 0) + 0.5) / ((this.df.get(t) || 0) + 0.5));
        s += idf * ((f * 2.2) / (f + 1.2 * (0.25 + 0.75 * (this.lens[i] / this.avg))));
      }
      if (doc.kind === 'learned') s *= 1.3;
      if (doc.kind === 'faq') s *= 1.2;
      return { doc, score: s };
    });
    return scored.filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, k);
  }
}

const PRODUCT_COLUMNS = [
  'id', 'title', 'short_description', 'full_description', 'category', 'subcategory', 'tags', 'impact_metric',
  'key_features', 'tech_stack', 'icon_name', 'featured', 'detail_content',
  'ds_type:demo_snippet->>type', 'ds_video:demo_snippet->>videoUrl', 'ds_demo_video:demo_snippet->>demoVideoUrl',
  'ds_embed:demo_snippet->>embedUrl', 'ds_ppt:demo_snippet->>pptUrl', 'ds_story:demo_snippet->storyData',
].join(',');

/** Rebuilds a small demo_snippet from the fields fetched out of it. */
function withSlimSnippet(row: any) {
  const { ds_type, ds_video, ds_demo_video, ds_embed, ds_ppt, ds_story, ...rest } = row;
  const snippet = Object.fromEntries(Object.entries({
    type: ds_type, videoUrl: ds_video, demoVideoUrl: ds_demo_video, embedUrl: ds_embed, pptUrl: ds_ppt, storyData: ds_story,
  }).filter(([, v]) => v != null && v !== ''));
  return { ...rest, demo_snippet: Object.keys(snippet).length ? snippet : null };
}

// ---------------------------------------------------------------- the store

export class KnowledgeStore {
  private cfg: ChatConfig;
  private products: Product[] = [];
  private productsSource: 'live' | 'cache' | 'bundled' = 'bundled';
  private productsAt = 0;
  private learned: KnowledgeDoc[] = [];
  private learnedAt = 0;
  private index: Index | null = null;
  private loading: Promise<void> | null = null;
  private semantic: SemanticIndex;

  constructor(cfg: ChatConfig) {
    this.cfg = { productRefreshMs: 10 * 60 * 1000, learnedRefreshMs: 5 * 60 * 1000, ...cfg };
    this.semantic = new SemanticIndex(cfg.semanticSearch === false ? undefined : cfg.cacheDir);
    if (cfg.semanticSearch === false) (this.semantic as any).failed = true;
  }

  get status() {
    return {
      productSource: this.productsSource,
      productCount: this.products.length,
      productsLoadedAt: this.productsAt ? new Date(this.productsAt).toISOString() : null,
      learnedAnswers: this.learned.length,
      semanticSearch: this.semantic.status,
    };
  }

  private cacheFile() {
    return this.cfg.cacheDir ? path.join(this.cfg.cacheDir, 'live-products.json') : null;
  }

  private async fetchJson(url: string, key: string) {
    const res = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Supabase ${res.status}`);
    return res.json();
  }

  private async loadProducts() {
    const { supabaseUrl, supabaseAnonKey } = this.cfg;
    if (supabaseUrl && supabaseAnonKey) {
      try {
        // Only the columns the assistant reads. demo_snippet also holds the architecture pages
        // (about 600 KB in all), so just its links and saved story are taken: about 30 KB instead of 660 KB.
        const raw = await this.fetchJson(`${supabaseUrl}/rest/v1/products?select=${PRODUCT_COLUMNS}&order=id.asc`, supabaseAnonKey);
        const rows = Array.isArray(raw) ? raw.map(withSlimSnippet) : raw;
        if (Array.isArray(rows) && rows.length) {
          this.products = rows.filter(isShownOnSite).map(fromDatabaseRow);
          this.productsSource = 'live';
          this.productsAt = Date.now();
          const file = this.cacheFile();
          if (file) {
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, JSON.stringify(rows));
          }
          return;
        }
      } catch (e) {
        console.error('Chat knowledge: live products unavailable:', (e as Error).message);
      }
    }
    const file = this.cacheFile();
    if (file && fs.existsSync(file) && Date.now() - fs.statSync(file).mtimeMs < 30 * DAY_MS) {
      const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
      this.products = rows.filter(isShownOnSite).map(fromDatabaseRow);
      this.productsSource = 'cache';
    } else {
      this.products = agentProducts().filter(isShownOnSite);
      this.productsSource = 'bundled';
    }
    // Retry sooner than the normal refresh.
    this.productsAt = Date.now() - (this.cfg.productRefreshMs! - 60_000);
  }

  private async loadLearned() {
    const { supabaseUrl, supabaseServiceKey } = this.cfg;
    this.learnedAt = Date.now();
    if (!supabaseUrl || !supabaseServiceKey) return;
    try {
      const rows = await this.fetchJson(
        `${supabaseUrl}/rest/v1/chat_learned_answers?select=id,question,answer,url&status=eq.approved&limit=500`,
        supabaseServiceKey,
      );
      if (Array.isArray(rows)) {
        this.learned = rows.map((r: any) => ({
          id: `learned:${r.id}`,
          kind: 'learned' as const,
          title: String(r.question || '').slice(0, 200),
          url: r.url || undefined,
          text: `Approved answer from the VTAB Square team. Question: ${r.question}\nAnswer: ${r.answer}`,
        }));
      }
    } catch (e) {
      // The table may not exist yet; the assistant works without it.
      if (!/404/.test((e as Error).message)) console.error('Chat knowledge: learned answers unavailable:', (e as Error).message);
    }
  }

  /** Refresh anything that is due, then rebuild the index. Safe to call on every request. */
  async ensureFresh() {
    const now = Date.now();
    const productsDue = !this.productsAt || now - this.productsAt > this.cfg.productRefreshMs!;
    const learnedDue = !this.learnedAt || now - this.learnedAt > this.cfg.learnedRefreshMs!;
    if (!productsDue && !learnedDue && this.index) return;
    if (!this.loading) {
      this.loading = (async () => {
        if (productsDue) await this.loadProducts();
        if (learnedDue) await this.loadLearned();
        const docs = [...this.products.map(productDoc), ...staticDocs(), ...this.learned];
        this.index = new Index(docs);
        await this.semantic.index(docs.map(d => ({ id: d.id, text: `${d.title}. ${d.text}`.slice(0, 1200) })));
      })().finally(() => { this.loading = null; });
    }
    // The first request waits; later ones use the current index while a refresh runs.
    if (!this.index) await this.loading;
  }

  /** Keyword search only. */
  search(query: string, k = 8) {
    return this.index ? this.index.search(query, k) : [];
  }

  /**
   * Keywords and meaning together. Keywords are best when the visitor names a product or a
   * technology; meaning finds the right content when they describe what they need in their own
   * words. Scores are on the scale the keyword search uses (above 1.5 is a real match).
   */
  async smartSearch(query: string, k = 8): Promise<{ doc: KnowledgeDoc; score: number }[]> {
    const keyword = this.search(query, 40);
    const meaning = await this.semantic.search(query, 40);
    if (!meaning.length) return keyword.slice(0, k);
    const byId = new Map<string, { doc: KnowledgeDoc; kw: number; sem: number }>();
    const maxKw = keyword[0]?.score || 0;
    for (const h of keyword) byId.set(h.doc.id, { doc: h.doc, kw: maxKw ? h.score / maxKw : 0, sem: 0 });
    const docs = (this.index as any)?.docs as KnowledgeDoc[] | undefined;
    for (const m of meaning) {
      // Below about 0.25 similarity the meaning is unrelated; 0.65 and above is a strong match.
      const sem = Math.max(0, Math.min(1, (m.score - 0.25) / 0.4));
      const entry = byId.get(m.id);
      if (entry) entry.sem = sem;
      else {
        const doc = docs?.find(d => d.id === m.id);
        if (doc && sem > 0) byId.set(m.id, { doc, kw: 0, sem });
      }
    }
    // "An analytics application", "a reporting tool", "do you sell...": a product to use, not a dashboard built for a client.
    const wantsProduct = /\b(app|apps|application|applications|tool|tools|software|platform|product|products|sell|buy|purchase|license|licence)\b/i.test(query);
    const weight = (d: KnowledgeDoc) =>
      (d.kind === 'learned' ? 1.2 : 1) * (wantsProduct && d.kind === 'product' ? 1.3 : wantsProduct && d.kind === 'dashboard' ? 0.85 : 1);
    return [...byId.values()]
      .map(e => ({ doc: e.doc, score: 10 * (0.4 * e.kw + 0.6 * e.sem) * weight(e.doc) }))
      .filter(e => e.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
  }

  /** One line per product and dashboard, so the assistant can always list the full range. */
  catalog(): CatalogEntry[] {
    return this.products.map(p => ({
      id: p.id,
      title: p.title,
      group: serviceNameFor(p),
      summary: PRODUCT_PURPOSE[p.id] ? `${p.shortDescription} Used for: ${PRODUCT_PURPOSE[p.id].split(':')[0].trim()}.` : p.shortDescription,
      url: `/architecture/${p.id}`,
      isDashboard: isDashboard(p),
      media: productMedia(p),
    }));
  }

  docById(id: string): KnowledgeDoc | undefined {
    return staticDocs().find(d => d.id === id);
  }

  media(id: string): ProductMedia | null {
    const p = this.products.find(x => x.id === id);
    return p ? productMedia(p) : null;
  }

  hasProduct(id: string) {
    return this.products.some(p => p.id === id);
  }

  servicesOverview() {
    return SERVICES.map(s => `- ${s.name}: ${s.summary}`).join('\n');
  }

  pages() {
    return SITE_PAGES;
  }
}
