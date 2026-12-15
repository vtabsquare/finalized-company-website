import React, { useState, useEffect, Suspense, lazy } from 'react';
import { initSession, trackPageView, trackEvent, stopHeartbeat, initScrollTracking, trackSectionTime, trackClick, trackBusinessEvent } from './lib/analyticsService';
import { NavTab, Product } from './types';
import { NeuralBackground } from './components/NeuralBackground';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { DemoModal } from './components/DemoModal';
import { InteractiveAiSandboxModal } from './components/InteractiveAiSandboxModal';
import { AiChatBot } from './components/AiChatBot';
import { PRODUCTS_DATA } from './data/contentData';
import { updateSeo, updateServiceSeo } from './lib/seo';
import { SeoServicePage, SeoServiceSlug } from './components/SeoServicePage';
import { MigrationFactoryCaseStudy } from './components/MigrationFactoryCaseStudy';
import { useProjects } from './hooks/useProjects';

const Vtab365HomeSection = lazy(() => import('./components/Vtab365HomeSection').then(m => ({ default: m.Vtab365HomeSection })));
const AiEmployeesBanner = lazy(() => import('./components/AiEmployeesBanner').then(m => ({ default: m.AiEmployeesBanner })));
const PortfolioSection = lazy(() => import('./components/PortfolioSection').then(m => ({ default: m.PortfolioSection })));
const BiDashboardsSection = lazy(() => import('./components/BiDashboardsSection').then(m => ({ default: m.BiDashboardsSection })));
const AiAgentsSection = lazy(() => import('./components/AiAgentsSection').then(m => ({ default: m.AiAgentsSection })));
const IoTSection = lazy(() => import('./components/IoTSection').then(m => ({ default: m.IoTSection })));
const FutureInnovations = lazy(() => import('./components/FutureInnovations').then(m => ({ default: m.FutureInnovations })));
const WhyChooseUs = lazy(() => import('./components/WhyChooseUs').then(m => ({ default: m.WhyChooseUs })));
const ImpactStats = lazy(() => import('./components/ImpactStats').then(m => ({ default: m.ImpactStats })));
const ClosingBanner = lazy(() => import('./components/ClosingBanner').then(m => ({ default: m.ClosingBanner })));
const Footer = lazy(() => import('./components/Footer').then(m => ({ default: m.Footer })));
const ProductDetailPage = lazy(() => import('./components/ProductDetailPage').then(m => ({ default: m.ProductDetailPage })));
const PageViews = lazy(() => import('./components/PageViews').then(m => ({ default: m.PageViews })));
const DemoShowcaseSection = lazy(() => import('./components/DemoShowcaseSection').then(m => ({ default: m.DemoShowcaseSection })));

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

  const readRoute = () => {
    const path = window.location.pathname.replace(/\/$/, '') || '/';
    const architectureMatch = path.match(/^\/architecture\/([^/]+)$/);
    if (architectureMatch) {
      const productId = decodeURIComponent(architectureMatch[1]);
      const matched = PRODUCTS_DATA.find(product => product.id === productId);
      const fallbackProduct: Product = {
        id: productId,
        title: productId.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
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

    if (path === '/' && window.location.hash === '#industrial-iot') {
      return { tab: 'iot' as NavTab, product: null };
    }

    const matchedTab = (Object.entries(tabRoutes).find(([, route]) => route !== '/' && route === path)?.[0] || 'home') as NavTab;
    return { tab: matchedTab, product: null };
  };

  const serviceSlugs: SeoServiceSlug[] = ['sql-server-to-databricks-migration', 'power-bi-consulting-services', 'ai-application-development'];
  const normalizedPath = window.location.pathname.replace(/\/$/, '') || '/';
  const currentServiceSlug = serviceSlugs.find(slug => normalizedPath === `/${slug}`) || null;
  const isMigrationCaseStudy = normalizedPath === '/case-studies/sql-server-to-databricks-migration-factory';

  const initialRoute = readRoute();
  const [activeTab, setActiveTab] = useState<NavTab>(initialRoute.tab);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(initialRoute.product);

  // Single shared products subscription – prevents duplicate Supabase Realtime channels
  const { projects: allProducts, loading: productsLoading } = useProjects();
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);
  const [demoInterest, setDemoInterest] = useState('');
  const [demoSource, setDemoSource] = useState('website');
  const [isSandboxModalOpen, setIsSandboxModalOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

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
    initSession('home');
    return () => stopHeartbeat();
  }, []);

  // Allow external demo applications to send prospects into one secure VTAB enquiry flow.
  // Example: /?demo=1&product=sql-server-databricks-migration-platform&source=demo-app
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wantsDemo = params.get('demo') === '1' || params.get('contact') === 'demo';
    if (!wantsDemo) return;

    const productId = params.get('product')?.trim() || '';
    const matchedProduct = productId ? PRODUCTS_DATA.find(product => product.id === productId) : undefined;
    const interest = matchedProduct?.title || productId.replace(/[-_]+/g, ' ').replace(/\b\w/g, char => char.toUpperCase()) || 'AI Reporting Platform';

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
      const route = readRoute();
      const historyProduct = event.state?.product as Product | undefined;
      setActiveTab(route.tab);
      setSelectedProduct(historyProduct || route.product);

      if (!historyProduct && !route.product) {
        const savedScrollY = sessionStorage.getItem('last_scroll_y');
        requestAnimationFrame(() => {
          if (savedScrollY && route.tab === 'home') {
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
      document.title = 'SQL Server to Databricks AI Migration Factory Case Study | VTAB Square';
      const description = 'Explore VTAB Square’s SQL Server to Databricks migration factory approach for discovery, conversion, deployment, reconciliation and controlled promotion.';
      let meta = document.head.querySelector<HTMLMetaElement>('meta[name="description"]'); if (meta) meta.content = description;
      let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]'); if (canonical) canonical.href = 'https://www.vtabsquare.com/case-studies/sql-server-to-databricks-migration-factory/';
    } else if (currentServiceSlug) updateServiceSeo(currentServiceSlug);
    else updateSeo(activeTab, selectedProduct);
  }, [activeTab, selectedProduct, currentServiceSlug, isMigrationCaseStudy]);

  // ── Analytics: scroll depth (fires at 25/50/75/90/100%) ────────────────
  useEffect(() => {
    const cleanup = initScrollTracking();
    return cleanup;
  }, []);

  // ── Analytics: section time tracking ───────────────────────────────────
  useEffect(() => {
    if (activeTab !== 'home' && activeTab !== 'products' && activeTab !== 'bi-dashboards' && activeTab !== 'agents' && activeTab !== 'iot') return;
    const sections = [
      ['section-hero',          'Hero'],
      ['section-vision',        'Vision & Mission'],
      ['section-portfolio',     'AI Portfolio'],
      ['section-bi-dashboards', 'BI Dashboards'],
      ['section-demos',         'Live Demos'],
      ['section-innovations', 'Future Innovations'],
      ['section-why',         'Why Choose Us'],
      ['section-stats',       'Impact Stats'],
      ['section-closing',     'Closing CTA'],
    ];
    const cleanups = sections.map(([id, label]) => trackSectionTime(id, label));
    return () => cleanups.forEach(fn => fn());
  }, [activeTab]);

  // ── Analytics: track every tab change ──────────────────────────────────
  useEffect(() => {
    trackPageView(activeTab);
  }, [activeTab]);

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

  const showReportingPill = isReportingBannerDismissed || isScrolledPastHero || activeTab !== 'home';
  const isBannerVisible = !isReportingBannerDismissed && !isScrolledPastHero && activeTab === 'home';

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleOpenDemoModal = (interestArea?: string) => {
    setDemoSource('website');
    if (interestArea) {
      setDemoInterest(interestArea);
    } else {
      setDemoInterest('AI Reporting Platform');
    }
    setIsDemoModalOpen(true);
    trackEvent('demo_modal_open', { interest: interestArea || 'AI Reporting Platform' });
    trackBusinessEvent('demo_open');
    trackClick('Schedule Demo', { interest: interestArea || 'AI Reporting Platform' });
  };

  const handleExploreProducts = () => {
    setActiveTab('products');
    trackClick('Hero CTA: Explore Accelerators');
    trackEvent('explore_products_click');
    const el = document.getElementById('ai-portfolio');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectProduct = (prod: Product) => {
    sessionStorage.setItem('last_selected_product_id', prod.id);
    sessionStorage.setItem('last_scroll_y', window.scrollY.toString());
    window.history.pushState(
      { view: 'architecture', product: prod },
      '',
      `/architecture/${encodeURIComponent(prod.id)}`
    );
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
      const pool = [...allProducts, ...PRODUCTS_DATA];

      const matched =
        (pid && pool.find(p => p.id.toLowerCase() === pid.toLowerCase())) ||
        (slug && pool.find(p => p.id.toLowerCase() === slug.toLowerCase())) ||
        (slug && pool.find(p => norm(p.id) === norm(slug))) ||
        (appName && pool.find(p => p.title.toLowerCase() === appName.toLowerCase())) ||
        (appName && appName.length >= 4 && pool.find(p => norm(p.title) === norm(appName))) ||
        (slug && slug.length >= 4 && pool.find(p => norm(p.id).includes(norm(slug)) || norm(slug).includes(norm(p.id))));

      if (!matched) {
        if (event.source && 'postMessage' in event.source) {
          (event.source as Window).postMessage({ type: 'VTAB365_SHOW_DEMO_MODAL', appName }, '*');
        }
        return;
      }

      handleSelectProduct(matched);
      let attempts = 0;
      const scrollToEmbed = () => {
        const target =
          document.querySelector('#interactive-sandbox iframe, #dashboards iframe, main iframe') ||
          document.getElementById('interactive-sandbox') ||
          document.getElementById('dashboards');
        if (target) {
          const y = target.getBoundingClientRect().top + window.scrollY - 76;
          window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
          return;
        }
        if (attempts < 30) {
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

    window.history.pushState({ view: 'landing' }, '', '/');
    setSelectedProduct(null);
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleNavigateTab = (tab: NavTab) => {
    const targetPath = tab === 'iot' ? '/#section-iot' : (tabRoutes[tab] || '/');
    const currentPath = `${window.location.pathname}${window.location.hash}`;
    if (currentPath !== targetPath || selectedProduct) {
      window.history.pushState({ view: 'tab', tab }, '', targetPath);
    }
    setSelectedProduct(null);
    setActiveTab(tab);

    if (tab === 'agents') {
      setTimeout(() => {
        document.getElementById('ai-agents-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }

    if (tab === 'bi-dashboards') {
      setTimeout(() => {
        const el = document.getElementById('bi-dashboards-section') || document.getElementById('section-bi-dashboards');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }

    if (tab === 'iot') {
      setTimeout(() => {
        document.getElementById('section-iot')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  };

  return (
    <div className={`min-h-screen selection:bg-blue-500 selection:text-white relative transition-colors duration-300 ${
      isLightMode ? 'light-mode bg-slate-50 text-slate-900' : 'bg-slate-950 text-slate-100'
    }`}>
      
      {/* Animated Neural Network Canvas Background */}
      <NeuralBackground isLightMode={isLightMode} />

      {/* Glassmorphism Header Bar */}
      {!selectedProduct && (
        <Navbar
          activeTab={activeTab}
          setActiveTab={handleNavigateTab}
          onOpenDemoModal={handleOpenDemoModal}
          onOpenSandboxModal={() => setIsSandboxModalOpen(true)}
          onSelectProduct={handleSelectProduct}
          isLightMode={isLightMode}
          onToggleTheme={toggleTheme}
          isOverHero={(activeTab === 'home' || activeTab === 'products' || activeTab === 'bi-dashboards') && !selectedProduct}
          showReportingPill={showReportingPill}
          isPillDockedPulse={pillDockedPulse}
        />
      )}

      {/* Main Content Area */}
      <main className="relative z-10">
        
        {/* Search-focused service landing pages */}
        {isMigrationCaseStudy ? (
          <MigrationFactoryCaseStudy onScheduleDemo={handleOpenDemoModal} />
        ) : currentServiceSlug ? (
          <SeoServicePage slug={currentServiceSlug} onScheduleDemo={handleOpenDemoModal} />
        ) : selectedProduct ? (
          <Suspense fallback={<div className="h-screen w-full flex items-center justify-center text-white">Loading...</div>}>
            <ProductDetailPage
              product={selectedProduct}
              onBack={handleBackFromDetail}
              onScheduleDemo={handleOpenDemoModal}
              isLightMode={isLightMode}
            />
          </Suspense>
        ) : activeTab !== 'home' && activeTab !== 'products' && activeTab !== 'bi-dashboards' && activeTab !== 'iot' ? (
          <Suspense fallback={<div className="h-screen w-full flex items-center justify-center text-white">Loading...</div>}>
            <PageViews
              activeTab={activeTab}
              setActiveTab={handleNavigateTab}
              onScheduleDemo={handleOpenDemoModal}
              onOpenSandbox={() => setIsSandboxModalOpen(true)}
              onSelectProduct={handleSelectProduct}
            />
          </Suspense>
        ) : (
          <>
            {/* Hero Section */}
            <div id="section-hero">
            <HeroSection
              onExploreProducts={handleExploreProducts}
              onScheduleDemo={handleOpenDemoModal}
              onOpenSandbox={() => { setIsSandboxModalOpen(true); trackClick('Open Sandbox (Hero)'); }}
              onSelectProduct={handleSelectProduct}
              products={allProducts}
              isLightMode={isLightMode}
              isBannerVisible={isBannerVisible}
              onDismissBanner={handleDismissReportingBanner}
            />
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

              {/* Live Demo Showcase */}
              <div id="section-demos">
                <DemoShowcaseSection isLightMode={isLightMode} />
              </div>

              {/* Future Innovations (Coming Soon) */}
              <div id="section-innovations"><FutureInnovations onScheduleDemo={handleOpenDemoModal} isLightMode={isLightMode} /></div>

              {/* Why Choose Us */}
              <div id="section-why"><WhyChooseUs onScheduleDemo={handleOpenDemoModal} isLightMode={isLightMode} /></div>

              {/* Impact Statistics */}
              <div id="section-stats"><ImpactStats isLightMode={isLightMode} /></div>

              {/* Closing Call to Action */}
              <div id="section-closing">
              <ClosingBanner
                onScheduleDemo={handleOpenDemoModal}
                onOpenSandbox={() => { setIsSandboxModalOpen(true); trackClick('Open Sandbox (Closing)'); }}
                isLightMode={isLightMode}
              />
              </div>
            </Suspense>
          </>
        )}

      </main>

      {/* Footer */}
      <Footer
        setActiveTab={handleNavigateTab}
        onOpenDemoModal={handleOpenDemoModal}
        onSelectProduct={handleSelectProduct}
        isLightMode={isLightMode}
      />

      {/* Integrated Floating AI Assistant Bot */}
      {!selectedProduct && (
        <AiChatBot
          onScheduleDemo={handleOpenDemoModal}
          onOpenSandbox={() => setIsSandboxModalOpen(true)}
          onSelectProduct={handleSelectProduct}
          onNavigateTab={(tab) => {
            handleNavigateTab(tab);
            if (tab === 'products') {
              setTimeout(() => {
                const el = document.getElementById('ai-portfolio');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }, 100);
            }
          }}
          isLightMode={isLightMode}
        />
      )}

      {/* Modals & Dialogs */}
      <DemoModal
        isOpen={isDemoModalOpen}
        onClose={() => setIsDemoModalOpen(false)}
        initialInterest={demoInterest}
        referralSource={demoSource}
      />

      <InteractiveAiSandboxModal
        isOpen={isSandboxModalOpen}
        onClose={() => setIsSandboxModalOpen(false)}
        onScheduleDemo={handleOpenDemoModal}
      />

    </div>
  );
}
