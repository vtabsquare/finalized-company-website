import React, { useState, useEffect, useRef, Suspense, lazy, useSyncExternalStore } from 'react';
import { initSession, trackPageView, trackEvent, stopHeartbeat, initScrollTracking, trackSectionTime, trackClick, trackBusinessEvent } from './lib/analyticsService';
import { NavTab, Product } from './types';
import { Navbar } from './components/Navbar';
import { NeuralBackground } from './components/NeuralBackground';
import { PageEffects } from './components/PageEffects';
import { HeroSection } from './components/HeroSection';
import { AiChatBot } from './components/AiChatBot';
import { SITE_PRODUCTS } from './data/plainSummaries';
import { updateSeo, updateServiceSeo, updateHrCaseStudySeo, updateGuideSeo } from './lib/seo';
import { SeoServicePage, SeoServiceSlug } from './components/SeoServicePage';
import { SeoGuidePage, type GuideSlug } from './components/SeoGuidePage';
import { seoGuides } from './data/seoGuides.mjs';
import { migrationFactoryStudy } from './data/organicGrowthContent.mjs';
import './lib/consultation.css';
import { AnalyticsConsent } from './components/AnalyticsConsent';
import { trackGa4Event } from './lib/ga4';
import { seoServices, hrAnalyticsCaseStudy } from './data/seoServices.mjs';
import { MigrationFactoryCaseStudy } from './components/MigrationFactoryCaseStudy';
import { HrAnalyticsCaseStudy } from './components/HrAnalyticsCaseStudy';
import { useProjects } from './hooks/useProjects';
import { ServicesSection } from './components/ServicesSection';
import { getSitePath, subscribeToSitePath, pushSitePath } from './lib/siteNavigation.mjs';

const Vtab365HomeSection = lazy(() => import('./components/Vtab365HomeSection').then(m => ({ default: m.Vtab365HomeSection })));
const DemoModal = lazy(() => import('./components/DemoModal').then(m => ({ default: m.DemoModal })));
const InteractiveAiSandboxModal = lazy(() => import('./components/InteractiveAiSandboxModal').then(m => ({ default: m.InteractiveAiSandboxModal })));
const AiEmployeesBanner = lazy(() => import('./components/AiEmployeesBanner').then(m => ({ default: m.AiEmployeesBanner })));
const PortfolioSection = lazy(() => import('./components/PortfolioSection').then(m => ({ default: m.PortfolioSection })));
const BiDashboardsSection = lazy(() => import('./components/BiDashboardsSection').then(m => ({ default: m.BiDashboardsSection })));
const AiAgentsSection = lazy(() => import('./components/AiAgentsSection').then(m => ({ default: m.AiAgentsSection })));
const IoTSection = lazy(() => import('./components/IoTSection').then(m => ({ default: m.IoTSection })));
const WhyChooseUs = lazy(() => import('./components/WhyChooseUs').then(m => ({ default: m.WhyChooseUs })));
const ClosingBanner = lazy(() => import('./components/ClosingBanner').then(m => ({ default: m.ClosingBanner })));
const Footer = lazy(() => import('./components/Footer').then(m => ({ default: m.Footer })));
const ProductDetailPage = lazy(() => import('./components/ProductDetailPage').then(m => ({ default: m.ProductDetailPage })));
const PageViews = lazy(() => import('./components/PageViews').then(m => ({ default: m.PageViews })));

export default function App() {
  const tabRoutes: Partial<Record<NavTab, string>> = {
    home: '/',
    products: '/',
    'bi-dashboards': '/#section-bi-dashboards',
    agents: '/#ai-agents-section',
    iot: '/',
    solutions: '/solutions',
    industries: '/industries',
    lab: '/lab',
    about: '/about',
    careers: '/careers',
    contact: '/contact',
  };

  // The live product list, so Back and Forward find products that are not in the bundled list.
  const liveProductsRef = useRef<Product[]>([]);

  const readRoute = () => {
    const path = window.location.pathname.replace(/\/$/, '') || '/';
    const architectureMatch = path.match(/^\/architecture\/([^/]+)$/);
    if (architectureMatch) {
      const productId = decodeURIComponent(architectureMatch[1]);
      const matched = liveProductsRef.current.find(product => product.id === productId) || SITE_PRODUCTS.find(product => product.id === productId);
      const fallbackProduct: Product = {
        id: productId,
        title: productId.replace(/[-_]+/g, ' ').replace(/\b\w+/g, w => /^(hr|hva|ai|qa|sql|bi|vtab|l1|pdf|it)$/i.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)),
        shortDescription: 'Enterprise architecture and system specification overview.',
        fullDescription: 'Comprehensive system architecture, capabilities, and deployment specifications.',
        category: 'Enterprise Automation',
        tags: ['Architecture', 'Enterprise', 'AI'],
        impactMetric: '10x Faster Deployment',
        keyFeatures: ['Architecture Deep Dive', 'Pipeline Stages', 'Studio Capabilities'],
        techStack: ['React', 'Node.js', 'TypeScript'],
        iconName: 'Cpu',
        featured: true,
        imageUrl: '/src/assets/images/ai_reporting_dashboard_1784778548313.jpg'
      };

      return {
        tab: 'products' as NavTab,
        product: matched || fallbackProduct,
      };
    }

    if (path === '/') {
      const hash = window.location.hash;
      if (hash === '#industrial-iot' || hash === '#section-iot') return { tab: 'iot' as NavTab, product: null };
      if (hash === '#section-bi-dashboards') return { tab: 'bi-dashboards' as NavTab, product: null };
      if (hash === '#ai-agents-section') return { tab: 'agents' as NavTab, product: null };
    }

    const matchedTab = (Object.entries(tabRoutes).find(([, route]) => route !== '/' && route === path)?.[0] || 'home') as NavTab;
    return { tab: matchedTab, product: null };
  };

  const serviceSlugs = Object.keys(seoServices) as SeoServiceSlug[];
  // A pathname is a reactive input, including when the selected tab does not change.
  const normalizedPath = useSyncExternalStore(subscribeToSitePath, getSitePath);
  const currentServiceSlug = serviceSlugs.find(slug => normalizedPath === `/${slug}`) || null;
  const guideSlug = (Object.keys(seoGuides) as GuideSlug[]).find(slug => normalizedPath === '/insights/'+slug) || null;
  const isInsights = normalizedPath === '/insights' || Boolean(guideSlug);
  const isMigrationCaseStudy = normalizedPath === '/case-studies/sql-server-to-databricks-migration-factory';
  const isHrAnalyticsCaseStudy = normalizedPath === `/${hrAnalyticsCaseStudy.slug}`;
  const caseStudyAttribution = isMigrationCaseStudy ? 'migration-factory-case-study' : isHrAnalyticsCaseStudy ? 'hr-analytics-case-study' : null;
  const isSeoLanding = Boolean(currentServiceSlug || isMigrationCaseStudy || isHrAnalyticsCaseStudy || isInsights);
  const sectionScrollVersion = useRef(0);

  const initialRoute = readRoute();
  const [activeTab, setActiveTab] = useState<NavTab>(initialRoute.tab);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(initialRoute.product);
  const [contactAdminAppName, setContactAdminAppName] = useState<string | null>(null);

  // Single shared products subscription – prevents duplicate Supabase Realtime channels
  const { projects: allProducts, loading: productsLoading } = useProjects();
  liveProductsRef.current = productsLoading ? [] : allProducts;
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);
  const [demoInterest, setDemoInterest] = useState('');
  const [demoSource, setDemoSource] = useState('website');
  const [isSandboxModalOpen, setIsSandboxModalOpen] = useState(false);
  const [demoMounted, setDemoMounted] = useState(false);
  const [sandboxMounted, setSandboxMounted] = useState(false);
  useEffect(() => { if (isDemoModalOpen) setDemoMounted(true); }, [isDemoModalOpen]);
  useEffect(() => { if (isSandboxModalOpen) setSandboxMounted(true); }, [isSandboxModalOpen]);
  // Dark is the standard look. A visitor's own choice is remembered.
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try { return localStorage.getItem('vtab_theme') === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
  });

  const isLightMode = theme === 'light';

  // Synchronize selectedProduct with full live Supabase product details whenever allProducts updates
  useEffect(() => {
    if (!allProducts || allProducts.length === 0) return;

    const architectureMatch = window.location.pathname.match(/^\/architecture\/([^/]+)/);
    const targetId = architectureMatch
      ? decodeURIComponent(architectureMatch[1])
      : selectedProduct?.id;

    if (targetId) {
      const liveProduct = allProducts.find(
        p => p.id === targetId || p.id.toLowerCase() === targetId.toLowerCase()
      );
      if (liveProduct) {
        setSelectedProduct(liveProduct);
      }
    }
  }, [allProducts]);

  // ── Analytics: init once on mount ──────────────────────────────────────
  useEffect(() => {
    initSession(currentServiceSlug || caseStudyAttribution || activeTab);
    return () => stopHeartbeat();
  }, []);

  // Allow external demo applications to send prospects into one secure VTAB enquiry flow.
  // Example: /?demo=1&product=sql-server-databricks-migration-platform&source=demo-app
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wantsDemo = params.get('demo') === '1' || params.get('contact') === 'demo';
    if (!wantsDemo) return;

    const productId = params.get('product')?.trim() || '';
    const matchedProduct = productId ? SITE_PRODUCTS.find(product => product.id === productId) : undefined;
    const interest = matchedProduct?.title || productId.replace(/[-_]+/g, ' ').replace(/\b\w/g, char => char.toUpperCase()) || 'General Inquiry';

    setDemoInterest(interest);
    setDemoSource(params.get('source')?.trim().slice(0,120) || 'external-demo');
    setIsDemoModalOpen(true);
    trackBusinessEvent('demo_referral');
    void trackEvent('demo_referral_open', { product_id: productId || null, source: params.get('source') || 'external-demo' });

    // Keep the product context in state, but remove query data from the visible URL after it is consumed.
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.hash);
  }, []);

  // Keep app state synchronized with browser Back/Forward navigation.
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      sectionScrollVersion.current++;
      const route = readRoute();
      const historyProduct = event.state?.product as Product | undefined;
      setActiveTab(route.tab);
      setSelectedProduct(historyProduct || route.product);

      if (!historyProduct && !route.product) {
        const savedScrollY = sessionStorage.getItem('last_scroll_y');
        requestAnimationFrame(() => {
          if (savedScrollY && route.tab === 'home' && getSitePath() === '/') {
            window.scrollTo({ top: Number(savedScrollY), behavior: 'instant' });
          } else {
            window.scrollTo({ top: 0, behavior: 'instant' });
          }
        });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (isMigrationCaseStudy) {
      document.title = migrationFactoryStudy.title;
      const description = migrationFactoryStudy.description;
      let meta = document.head.querySelector<HTMLMetaElement>('meta[name="description"]'); if (meta) meta.content = description;
      let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]'); if (canonical) canonical.href = 'https://www.vtabsquare.com/case-studies/sql-server-to-databricks-migration-factory/';
    } else if (isHrAnalyticsCaseStudy) updateHrCaseStudySeo();
    else if (currentServiceSlug) updateServiceSeo(currentServiceSlug);
    else if (isInsights) updateGuideSeo(guideSlug);
    else updateSeo(activeTab, selectedProduct);
  }, [activeTab, selectedProduct, currentServiceSlug, isMigrationCaseStudy, isHrAnalyticsCaseStudy, isInsights, guideSlug]);

  // ── Analytics: scroll depth (fires at 25/50/75/90/100%) ────────────────
  useEffect(() => {
    const cleanup = initScrollTracking();
    return cleanup;
  }, []);

  // ── Analytics: section time tracking ───────────────────────────────────
  useEffect(() => {
    if (isSeoLanding || selectedProduct || (activeTab !== 'home' && activeTab !== 'products' && activeTab !== 'bi-dashboards' && activeTab !== 'agents' && activeTab !== 'iot')) return;
    const sections = [
      ['section-hero',          'Hero'],
      ['section-services',      'Services'],
      ['section-vision',        'VTAB 365'],
      ['section-portfolio',     'AI Portfolio'],
      ['section-bi-dashboards', 'BI Dashboards'],
      ['section-why',         'Why Choose Us'],
      ['section-closing',     'Closing CTA'],
    ];
    const cleanups = sections.map(([id, label]) => trackSectionTime(id, label));
    return () => cleanups.forEach(fn => fn());
  }, [activeTab, isSeoLanding, selectedProduct]);

  // ── Analytics: track every tab change ──────────────────────────────────
  useEffect(() => {
    trackPageView(currentServiceSlug || caseStudyAttribution || (isInsights ? guideSlug || 'insights' : activeTab));
  }, [activeTab, currentServiceSlug, caseStudyAttribution, isInsights, guideSlug]);

  // Visitors retain access to every public route. Start account and device
  // prompts only from an explicit action in the optional consultation form.
  useEffect(() => {
    const topics: Record<string, string> = {
      'sql-server-to-databricks-migration':'SQL Server to Databricks',
      'power-bi-consulting-services':'Power BI consulting',
      'power-bi-testing-services':'Power BI testing',
      'qlik-to-power-bi-migration':'Qlik to Power BI',
      'tableau-to-power-bi-migration':'Tableau to Power BI',
      'ai-application-development':'AI applications',
      'custom-software-development':'Custom software',
    };
    const topic = topics[currentServiceSlug || ''] || '';
    const success = () => trackGa4Event('generate_lead');
    let gone = false;
    const open = (e: Event) => {
      void import('./lib/consultation.mjs').then(m => {
        m.openConsultation({topic, success, withdraw: e.type === 'vtab:withdraw'});
      });
    };
    window.addEventListener('vtab:consult', open);
    window.addEventListener('vtab:withdraw', open);
    let seconds = 0;
    let timer: number | undefined;
    if (!isDemoModalOpen && !isSandboxModalOpen && !selectedProduct && (currentServiceSlug || (activeTab === 'home' && normalizedPath === '/'))) {
      timer = window.setInterval(() => {
        if (document.hidden || document.querySelector('[role="dialog"],dialog[open]')) return;
        if (++seconds < 30) return;
        if (document.querySelector('section[aria-label="Optional Google Analytics preferences"]')) return;
        window.clearInterval(timer);
        void import('./lib/consultation.mjs').then(m => { if (!gone) m.offer(topic, success); });
      }, 1000);
    }
    return () => {
      gone = true;
      window.clearInterval(timer);
      document.getElementById('vt-offer')?.remove();
      window.removeEventListener('vtab:consult', open);
      window.removeEventListener('vtab:withdraw', open);
    };
  }, [activeTab, normalizedPath, currentServiceSlug, isDemoModalOpen, isSandboxModalOpen, selectedProduct]);

  // Service routes reached through React history don't issue an HTML request.
  // Send only a fixed event name, without the URL, query or form contents.
  const previousServicePath = useRef(normalizedPath);
  useEffect(() => {
    if (previousServicePath.current === normalizedPath) return;
    previousServicePath.current = normalizedPath;
    const signal = new Map([
      ['/sql-server-to-databricks-migration', 'interest_databricks'],
      ['/power-bi-consulting-services', 'interest_powerbi'],
      ['/power-bi-testing-services', 'interest_biqa'],
      ['/qlik-to-power-bi-migration', 'interest_qlik'],
      ['/tableau-to-power-bi-migration', 'interest_tableau'],
    ]).get(normalizedPath);
    if (signal) trackBusinessEvent(signal);
  }, [normalizedPath]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('vtab_theme', next); } catch {}
    setTheme(next);
  };

  const handleOpenDemoModal = (interestArea?: string) => {
    setDemoSource(currentServiceSlug ? `service-page:${currentServiceSlug}` : caseStudyAttribution || (isInsights ? 'insights:'+(guideSlug || 'index') : 'website'));
    trackGa4Event('demo_cta_click');
    if (currentServiceSlug) void trackEvent('service_enquiry_open', { service_slug: currentServiceSlug });
    if (interestArea) {
      setDemoInterest(interestArea);
    } else {
      setDemoInterest('General Inquiry');
    }
    setIsDemoModalOpen(true);
    trackEvent('demo_modal_open', { interest: interestArea || 'General enquiry' });
    trackBusinessEvent('demo_open');
    trackClick('Schedule Demo', { interest: interestArea || 'General enquiry' });
  };

  // VTAB Reporting banner collapse & docking state
  const [isReportingBannerDismissed, setIsReportingBannerDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('vtab_reporting_banner_dismissed') === 'true';
    } catch {
      return false;
    }
  });
  const [isScrolledPastHero, setIsScrolledPastHero] = useState(false);
  const [pillDockedPulse, setPillDockedPulse] = useState(false);

  useEffect(() => {
    const handleScrollDocking = () => {
      const scrolled = window.scrollY > 90;
      if (scrolled !== isScrolledPastHero) {
        setIsScrolledPastHero(scrolled);
        if (scrolled && !isReportingBannerDismissed) {
          setPillDockedPulse(true);
          setTimeout(() => setPillDockedPulse(false), 1200);
        }
      }
    };
    window.addEventListener('scroll', handleScrollDocking, { passive: true });
    return () => window.removeEventListener('scroll', handleScrollDocking);
  }, [isScrolledPastHero, isReportingBannerDismissed]);

  const handleDismissReportingBanner = () => {
    try {
      sessionStorage.setItem('vtab_reporting_banner_dismissed', 'true');
    } catch {}
    setIsReportingBannerDismissed(true);
    setPillDockedPulse(true);
    setTimeout(() => setPillDockedPulse(false), 1400);
  };

  const showReportingPill = isSeoLanding || isReportingBannerDismissed || isScrolledPastHero || activeTab !== 'home';
  const isBannerVisible = !isReportingBannerDismissed && !isScrolledPastHero && activeTab === 'home';

  const handleExploreServices = () => {
    trackClick('Hero CTA: See our services');
    document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectProduct = (prod: Product) => {
    sessionStorage.setItem('last_selected_product_id', prod.id);
    sessionStorage.setItem('last_scroll_y', window.scrollY.toString());
    sectionScrollVersion.current++;
    pushSitePath(`/architecture/${encodeURIComponent(prod.id)}`, { view: 'architecture', product: prod });
    setSelectedProduct(prod);
    window.scrollTo({ top: 0, behavior: 'instant' });
    trackEvent('product_detail_open', { product_id: prod.id, product_title: prod.title });
    trackBusinessEvent('product_view');
    trackClick('Explore Architecture', { product: prod.title });
  };

  useEffect(() => {
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const handleEmbedMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.type !== 'VTAB365_OPEN_PRODUCT') return;
      const pid = String(data.productId || '').trim();
      const slug = String(data.slug || '').trim();
      const appName = String(data.appName || '').trim();
      const pool = [...allProducts, ...SITE_PRODUCTS];
      const isOfficeHub = norm(appName).includes('officehub') || norm(slug).includes('officehub');

      const matched = isOfficeHub
        ? pool.find(p => norm(p.id).includes('officehub') || norm(p.title).includes('officehub'))
        : (pid && pool.find(p => p.id.toLowerCase() === pid.toLowerCase())) ||
          (slug && pool.find(p => p.id.toLowerCase() === slug.toLowerCase())) ||
          (slug && pool.find(p => norm(p.id) === norm(slug))) ||
          (appName && pool.find(p => p.title.toLowerCase() === appName.toLowerCase())) ||
          (appName && appName.length >= 4 && pool.find(p => norm(p.title) === norm(appName))) ||
          (slug && slug.length >= 4 && pool.find(p => norm(p.id).includes(norm(slug)) || norm(slug).includes(norm(p.id))));

      if (!matched) {
        setContactAdminAppName(appName || slug || 'this application');
        return;
      }

      handleSelectProduct(matched);
      let attempts = 0;
      const alignToTarget = (el: Element) => {
        const y = el.getBoundingClientRect().top + window.scrollY - 76;
        window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
      };
      const scrollToEmbed = () => {
        const target =
          document.querySelector('#ps-demo .ps-window, #ps-demo iframe, #interactive-sandbox iframe, #dashboards iframe') ||
          document.getElementById('ps-demo') ||
          document.getElementById('interactive-sandbox') ||
          document.getElementById('dashboards');
        if (target) {
          alignToTarget(target);
          setTimeout(() => alignToTarget(target), 250);
          return;
        }
        if (attempts < 50) {
          attempts += 1;
          setTimeout(scrollToEmbed, 80);
        }
      };
      setTimeout(scrollToEmbed, 60);
    };
    window.addEventListener('message', handleEmbedMessage);
    return () => window.removeEventListener('message', handleEmbedMessage);
  }, [allProducts]);

  const handleBackFromDetail = () => {
    if (window.history.state?.view === 'architecture') {
      window.history.back();
      return;
    }

    sectionScrollVersion.current++;
    pushSitePath('/', { view: 'landing' });
    setSelectedProduct(null);
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  /**
   * Scrolls to the first of these sections once it is on the page. Home sections load lazily,
   * so when arriving from another page they can take a moment to appear.
   */
  const scrollWhenReady = (ids: string[], onFound?: () => void) => {
    const started = Date.now();
    const version = sectionScrollVersion.current;
    const attempt = () => {
      // Do not pull the visitor back to a previous section after they navigate away.
      if (version !== sectionScrollVersion.current) return;
      const el = ids.map(id => document.getElementById(id)).find(Boolean);
      if (el) {
        onFound?.();
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (Date.now() - started < 4000) {
        setTimeout(attempt, 100);
      }
    };
    setTimeout(attempt, 80);
  };

  const handleNavigateTab = (tab: NavTab) => {
    sectionScrollVersion.current++;
    const targetPath = tab === 'iot' ? '/#section-iot' : (tabRoutes[tab] || '/');
    const currentPath = `${window.location.pathname}${window.location.hash}`;
    if (currentPath !== targetPath || selectedProduct) {
      pushSitePath(targetPath, { view: 'tab', tab });
    }
    setSelectedProduct(null);
    setActiveTab(tab);

    if (tab === 'home' || !['products', 'agents', 'bi-dashboards', 'iot'].includes(tab)) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (tab === 'products') {
      scrollWhenReady(['ai-portfolio', 'section-portfolio']);
    }

    if (tab === 'agents') {
      // The agents are listed in the portfolio catalogue; open it on its "AI Agents" filter.
      scrollWhenReady(['ai-agents-section', 'ai-portfolio-catalogue', 'ai-portfolio'], () => {
        window.dispatchEvent(new CustomEvent('vtab:catalogue-filter', { detail: 'AI Agents' }));
      });
    }

    if (tab === 'bi-dashboards') {
      scrollWhenReady(['bi-dashboards-section', 'section-bi-dashboards']);
    }

    if (tab === 'iot') {
      scrollWhenReady(['section-iot', 'industrial-iot']);
    }
  };

  // Keep crawlable links as real anchors; intercept only unmodified clicks on known
  // first-party SEO pages so users do not download and initialize the whole app again.
  useEffect(() => {
    const handleSiteLink = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.search || url.hash) return;
      const path = url.pathname.replace(/\/$/, '') || '/';
      const isSeoLink = serviceSlugs.some(slug => path === `/${slug}`) ||
        path === '/case-studies/sql-server-to-databricks-migration-factory' ||
        path === `/${hrAnalyticsCaseStudy.slug}` || path === '/insights' || Object.keys(seoGuides).some(slug => path === '/insights/'+slug);
      if (!isSeoLink && path !== '/' && path !== '/solutions') return;
      event.preventDefault();
      if (!isSeoLink) {
        handleNavigateTab(path === '/' ? 'home' : 'solutions');
        return;
      }
      sectionScrollVersion.current++;
      if (window.location.pathname !== url.pathname) pushSitePath(url.pathname, { view: 'seo' });
      setSelectedProduct(null);
      setActiveTab('home');
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    document.addEventListener('click', handleSiteLink);
    return () => document.removeEventListener('click', handleSiteLink);
  }, [selectedProduct, activeTab, normalizedPath]);

  return (
    <div className={`min-h-screen selection:bg-blue-500 selection:text-white relative transition-colors duration-300 ${
      isLightMode ? 'light-mode bg-slate-50 text-slate-900' : 'dark-mode bg-slate-950 text-slate-100'
    }`}>
      
      {/* Animated Neural Network Canvas Background */}
      <NeuralBackground isLightMode={isLightMode} />
      <PageEffects />

      {/* Glassmorphism Header Bar */}
      {!selectedProduct && (
        <Navbar
          activeTab={isSeoLanding ? 'solutions' : activeTab}
          setActiveTab={handleNavigateTab}
          onOpenDemoModal={handleOpenDemoModal}
          onSelectProduct={handleSelectProduct}
          isLightMode={isLightMode}
          onToggleTheme={toggleTheme}
          isOverHero={!isSeoLanding && (activeTab === 'home' || activeTab === 'products' || activeTab === 'bi-dashboards') && !selectedProduct}
          showReportingPill={showReportingPill}
          isPillDockedPulse={pillDockedPulse}
        />
      )}

      {/* Main Content Area */}
      <main className="relative z-10">
        
        {/* Search-focused service landing pages */}
        {isInsights ? (
          <SeoGuidePage slug={guideSlug} onScheduleDemo={handleOpenDemoModal} />
        ) : isMigrationCaseStudy ? (
          <MigrationFactoryCaseStudy onScheduleDemo={handleOpenDemoModal} />
        ) : isHrAnalyticsCaseStudy ? (
          <HrAnalyticsCaseStudy onScheduleDemo={handleOpenDemoModal} />
        ) : currentServiceSlug ? (
          <SeoServicePage slug={currentServiceSlug} onScheduleDemo={handleOpenDemoModal} />
        ) : selectedProduct && productsLoading && !allProducts.some(p => p.id === selectedProduct.id) ? (
          // A product added after this build: wait for the live list rather than show placeholder text.
          <div className="h-screen w-full flex items-center justify-center text-slate-400">Loading...</div>
        ) : selectedProduct ? (
          <Suspense fallback={<div className="h-screen w-full flex items-center justify-center text-white">Loading...</div>}>
            <ProductDetailPage
              product={selectedProduct}
              products={allProducts}
              onBack={handleBackFromDetail}
              onSelectProduct={handleSelectProduct}
              onScheduleDemo={handleOpenDemoModal}
            />
          </Suspense>
        ) : activeTab !== 'home' && activeTab !== 'products' && activeTab !== 'bi-dashboards' && activeTab !== 'agents' && activeTab !== 'iot' ? (
          <Suspense fallback={<div className="h-screen w-full flex items-center justify-center text-white">Loading...</div>}>
            <PageViews
              activeTab={activeTab}
              setActiveTab={handleNavigateTab}
              onScheduleDemo={handleOpenDemoModal}
              onOpenSandbox={() => setIsSandboxModalOpen(true)}
              onSelectProduct={handleSelectProduct}
              products={allProducts}
              isLightMode={isLightMode}
            />
          </Suspense>
        ) : (
          <>
            {/* Hero Section */}
            <div id="section-hero">
            <HeroSection
              onExploreServices={handleExploreServices}
              onScheduleDemo={handleOpenDemoModal}
              onSelectProduct={handleSelectProduct}
              products={allProducts}
              isLightMode={isLightMode}
              isBannerVisible={isBannerVisible}
              onDismissBanner={handleDismissReportingBanner}
            />
            </div>

            <div id="section-services">
              <ServicesSection products={allProducts} onSelectProduct={handleSelectProduct} onScheduleDemo={handleOpenDemoModal} />
            </div>

            <Suspense fallback={<div className="min-h-screen"></div>}>
              <div id="section-vision">
                <Vtab365HomeSection isLightMode={isLightMode} />
              </div>

              {/* AI Portfolio (Accelerators) */}
              <div id="section-portfolio">
              <PortfolioSection
                onSelectProduct={handleSelectProduct}
                onScheduleDemo={handleOpenDemoModal}
                isLightMode={isLightMode}
                products={allProducts}
                loading={productsLoading}
              />
              </div>

              {/* Our Solutions • Enterprise BI Dashboards */}
              <div id="section-bi-dashboards">
              <BiDashboardsSection
                onSelectProduct={handleSelectProduct}
                onScheduleDemo={handleOpenDemoModal}
                isLightMode={isLightMode}
                products={allProducts}
                loading={productsLoading}
              />
              </div>

              {/* Temporarily commented out: Innovating Beyond Software (AI Employees Banner) & IoT & Edge AI
              <div id="section-employees">
              <AiEmployeesBanner
                onScheduleDemo={handleOpenDemoModal}
                onOpenSandbox={() => { setIsSandboxModalOpen(true); trackClick('Open Sandbox (Employees)'); }}
                isLightMode={isLightMode}
              />
              </div>

              <div id="section-iot">
              <IoTSection onScheduleDemo={handleOpenDemoModal} isLightMode={isLightMode} />
              </div>
              */}

              {/* Why Choose Us */}
              <div id="section-why"><WhyChooseUs isLightMode={isLightMode} /></div>

              {/* Closing Call to Action */}
              <div id="section-closing">
              <ClosingBanner onScheduleDemo={handleOpenDemoModal} isLightMode={isLightMode} />
              </div>
            </Suspense>
          </>
        )}

      </main>

      {/* Footer must not suspend rendering of the header or page content. */}
      <Suspense fallback={null}>
        <Footer
          setActiveTab={handleNavigateTab}
          onOpenDemoModal={handleOpenDemoModal}
          onSelectProduct={handleSelectProduct}
          isLightMode={isLightMode}
        />
      </Suspense>

      {/* Website assistant (answers from /api/chat; see server/chat/) */}
      {(
        <AiChatBot
          products={allProducts}
          onScheduleDemo={handleOpenDemoModal}
          onOpenSandbox={() => setIsSandboxModalOpen(true)}
          onSelectProduct={handleSelectProduct}
          onNavigateTab={(tab) => {
            handleNavigateTab(tab);
          }}
          isLightMode={isLightMode}
        />
      )}

      <AnalyticsConsent path={normalizedPath} />

      {/* Modals & Dialogs */}
      {(isDemoModalOpen || demoMounted) && <Suspense fallback={<div role="status" className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/75 text-white">Loading…</div>}>
      <DemoModal
        isOpen={isDemoModalOpen}
        onClose={() => setIsDemoModalOpen(false)}
        initialInterest={demoInterest}
        referralSource={demoSource}
      /></Suspense>}

      {(isSandboxModalOpen || sandboxMounted) && <Suspense fallback={<div role="status" className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/75 text-white">Loading…</div>}>
      <InteractiveAiSandboxModal
        isOpen={isSandboxModalOpen}
        onClose={() => setIsSandboxModalOpen(false)}
        onScheduleDemo={handleOpenDemoModal}
      /></Suspense>}

      {contactAdminAppName && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-admin-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setContactAdminAppName(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-cyan-500/30 bg-[#081024] p-6 text-center shadow-[0_24px_80px_rgba(6,182,212,0.28)]">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <h3 id="contact-admin-modal-title" className="text-lg font-bold text-white mb-2">
              Contact Admin
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              <span className="font-semibold text-cyan-300">{contactAdminAppName}</span> is not listed in this live preview yet. Please contact your administrator to request access.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const app = contactAdminAppName;
                  setContactAdminAppName(null);
                  handleOpenDemoModal(app);
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:brightness-110 text-xs font-bold text-white shadow-lg transition-all cursor-pointer"
              >
                Contact Admin
              </button>
              <button
                type="button"
                onClick={() => setContactAdminAppName(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-bold text-slate-300 hover:text-white transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
