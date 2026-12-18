import { seoGuides } from '../data/seoGuides.mjs';
import { seoServices, hrAnalyticsCaseStudy } from '../data/seoServices.mjs';
// Optional GA4. No Google analytics request before affirmative consent.
const measurementId = String(import.meta.env.VITE_GA4_MEASUREMENT_ID || '').trim();
export const ga4Configured = /^G-[A-Z0-9]+$/.test(measurementId);
const key = 'vtab_ga4_consent';
type Consent = 'granted' | 'denied' | null;
type Gtag = (...args: unknown[]) => void;
const browser = window as unknown as {dataLayer?: unknown[]; gtag?: Gtag; [key: string]: unknown};
let loaded = false;
let preference: Consent = null;
let previous = '';
try { const saved = localStorage.getItem(key); if (saved === 'granted' || saved === 'denied') preference = saved; } catch {}
export const getAnalyticsPreference = () => preference;
function gtag(...args: unknown[]) { browser.gtag?.(...args); }
// The app uses fixed public route paths; never transmit free-form identifiers or query strings.
function pageLocation() {
  const path = window.location.pathname;
  const known = new Set(['/', '/solutions', '/industries', '/lab', '/about', '/careers', '/contact', '/insights', '/case-studies/sql-server-to-databricks-migration-factory', '/'+hrAnalyticsCaseStudy.slug, ...Object.keys(seoServices).map(s=>'/'+s), ...Object.keys(seoGuides).map(s=>'/insights/'+s)]);
  const normalized = path.replace(/\/$/, '') || '/';
  const safePath = known.has(normalized) ? path : '/';
  return window.location.origin + safePath;
}
function initialize() {
  if (loaded || !ga4Configured || preference !== 'granted') return;
  loaded = true;
  browser.dataLayer = browser.dataLayer || [];
  browser.gtag = function () { browser.dataLayer?.push(arguments); };
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('js', new Date());
  gtag('config', measurementId, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, page_location: pageLocation(), page_title: 'VTAB Square' });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  document.head.appendChild(script);
}
export function setAnalyticsPreference(next: Exclude<Consent, null>) {
  preference = next;
  try { localStorage.setItem(key, next); } catch {}
  if (!ga4Configured) return;
  browser['ga-disable-' + measurementId] = next !== 'granted';
  if (next === 'granted') {
    initialize();
    gtag('consent', 'update', {analytics_storage: 'granted'});
    previous = '';
    trackGa4PageView();
  } else if (loaded) {
    gtag('consent', 'update', {analytics_storage: 'denied'});
    previous = '';
  }
}
export function trackGa4PageView() {
  if (!ga4Configured || preference !== 'granted') return;
  initialize();
  const location = pageLocation();
  if (location === previous) return;
  let referrer = '';
  try { if (document.referrer) referrer = new URL(document.referrer).origin; } catch {}
  gtag('event', 'page_view', {send_to: measurementId, page_location: location, page_title: 'VTAB Square', page_referrer: referrer});
  previous = location;
}
export function trackGa4Event(name: 'generate_lead' | 'demo_cta_click' | 'demo_submit_attempt' | 'demo_submit_error') {
  if (!ga4Configured || preference !== 'granted') return;
  initialize();
  // Only event name and a sanitized page location. Never pass form content, email or phone.
  gtag('event', name, {send_to: measurementId, page_location: pageLocation(), page_title: 'VTAB Square'});
}
