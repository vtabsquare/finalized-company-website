import { seoGuides, insightsSeo } from '../data/seoGuides.mjs';
import type { NavTab, Product } from '../types';
import { homeSeo, seoServices, hrAnalyticsCaseStudy } from '../data/seoServices.mjs';

const SITE_URL = 'https://www.vtabsquare.com';
const DEFAULT_DESCRIPTION = homeSeo.description;

type SeoDetails = { title: string; description: string; path: string };

const pageSeo: Partial<Record<NavTab, SeoDetails>> = {
  home: {
    title: homeSeo.title,
    description: DEFAULT_DESCRIPTION,
    path: '/',
  },
  solutions: {
    title: 'AI Solutions, Data Modernization & Automation | VTAB Square',
    description: 'Explore AI application development, enterprise analytics, legacy platform migration and automation services from VTAB Square.',
    path: '/solutions',
  },
  industries: {
    title: 'AI and Data Solutions by Industry | VTAB Square',
    description: 'Explore how VTAB Square approaches data engineering, analytics and AI application delivery for different industry use cases.',
    path: '/industries',
  },
  lab: {
    title: 'AI Innovation Lab & Product Demonstrations | VTAB Square',
    description: 'Explore VTAB Square AI application concepts, prototypes, technical demonstrations and software engineering work.',
    path: '/lab',
  },
  about: {
    title: 'About VTAB Square | AI & Data Engineering Company',
    description: 'Learn about VTAB Square, our engineering services and our approach to AI solutions, BI and data modernization.',
    path: '/about',
  },
  careers: {
    title: 'Careers at VTAB Square | AI & Data Engineering',
    description: 'Explore software engineering, AI, analytics and data engineering career opportunities at VTAB Square.',
    path: '/careers',
  },
  contact: {
    title: 'Contact VTAB Square | Discuss Your AI or Data Project',
    description: 'Contact VTAB Square about AI software, Databricks migration, Power BI development, data engineering and product demonstrations.',
    path: '/contact',
  },
};

function ensureMeta(selector: string, attributes: Record<string, string>, content: string): void {
  let meta = document.head.querySelector<HTMLMetaElement>(selector);
  if (!meta) {
    meta = document.createElement('meta');
    Object.entries(attributes).forEach(([key, value]) => meta!.setAttribute(key, value));
    document.head.appendChild(meta);
  }
  meta.content = content;
}

/**
 * Keep metadata in sync with SPA navigation. This improves client-rendered
 * metadata; server-rendering or prerendering is still recommended for reliable
 * previews and search indexing of distinct routes.
 */
export function updateSeo(tab: NavTab, product: Product | null): void {
  const detail: SeoDetails = product
    ? {
        title: `${product.title} | VTAB Square AI Products`,
        description: (product.shortDescription || DEFAULT_DESCRIPTION).slice(0, 200),
        path: `/architecture/${encodeURIComponent(product.id)}`,
      }
    : (pageSeo[tab] || pageSeo.home!);

  const canonical = `${SITE_URL}${detail.path}`;
  document.title = detail.title;
  ensureMeta('meta[name="description"]', { name: 'description' }, detail.description);
  ensureMeta('meta[property="og:title"]', { property: 'og:title' }, detail.title);
  ensureMeta('meta[property="og:description"]', { property: 'og:description' }, detail.description);
  ensureMeta('meta[property="og:url"]', { property: 'og:url' }, canonical);
  ensureMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, detail.title);
  ensureMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, detail.description);

  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = canonical;
}


function applyLandingPageSeo(title: string, description: string, canonical: string): void {
  document.title = title;
  ensureMeta('meta[name="description"]', { name: 'description' }, description);
  ensureMeta('meta[property="og:title"]', { property: 'og:title' }, title);
  ensureMeta('meta[property="og:description"]', { property: 'og:description' }, description);
  ensureMeta('meta[property="og:url"]', { property: 'og:url' }, canonical);
  ensureMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, title);
  ensureMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, description);
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
  link.href = canonical;
}

export function updateServiceSeo(slug: keyof typeof seoServices): void {
  const detail = seoServices[slug];
  applyLandingPageSeo(`${detail.title} | VTAB Square`, detail.description, `${SITE_URL}/${slug}/`);
}

export function updateHrCaseStudySeo(): void {
  applyLandingPageSeo(hrAnalyticsCaseStudy.title, hrAnalyticsCaseStudy.description, `${SITE_URL}/${hrAnalyticsCaseStudy.slug}/`);
}

export function updateGuideSeo(slug: keyof typeof seoGuides | null): void {
  const guide = slug ? seoGuides[slug] : null;
  applyLandingPageSeo(guide ? guide.title + ' | VTAB Square' : insightsSeo.title, guide ? guide.description : insightsSeo.description, SITE_URL + '/insights/' + (slug ? slug + '/' : ''));
}
