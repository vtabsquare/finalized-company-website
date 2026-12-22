import React, { useState, useEffect, useRef } from 'react';
import { Menu, X, ArrowUpRight, ArrowRight, Sparkle, Sun, Moon, LockKeyhole, ChevronDown, Building2, Briefcase, Mail } from 'lucide-react';
import { NavTab, Product } from '../types';
import { SITE_PRODUCTS } from '../data/plainSummaries';
import { trackClick } from '../lib/analyticsService';

// Labels are shared across breakpoints. Tab IDs also drive section scrolling and analytics.
const primaryNavItems: { id: NavTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'products', label: 'Accelerators' },
  { id: 'bi-dashboards', label: 'Reporting & Analytics' },
];

const moreNavItems = [
  { id: 'about', label: 'Company', detail: 'Meet VTAB Square and our team', icon: Building2 },
  { id: 'careers', label: 'Opportunity', detail: 'Explore careers at VTAB Square', icon: Briefcase },
  { id: 'contact', label: 'Reach Us', detail: 'Discuss your project with our team', icon: Mail },
] as const;

interface NavbarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  onOpenDemoModal: (interestArea?: string) => void;
  onSelectProduct?: (product: Product) => void;
  isLightMode?: boolean;
  onToggleTheme?: () => void;
  isOverHero?: boolean;
  showReportingPill?: boolean;
  isPillDockedPulse?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenDemoModal,
  onSelectProduct,
  isLightMode = false,
  onToggleTheme,
  isOverHero = false,
  showReportingPill = true,
  isPillDockedPulse = false
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const morePanel = useRef<HTMLDivElement>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  const useHeroNav = isOverHero && !scrolled;

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen && !moreOpen) return;
    const desktop = window.matchMedia('(min-width: 64rem)');
    const close = () => {
      setMoreOpen(false);
      setMobileMenuOpen(false);
    };
    const outside = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) close();
      else if (!morePanel.current?.contains(event.target as Node)) setMoreOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (moreOpen) {
        setMoreOpen(false);
        moreButton.current?.focus();
      } else {
        close();
        menuButton.current?.focus();
      }
    };
    desktop.addEventListener('change', close);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      desktop.removeEventListener('change', close);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [mobileMenuOpen, moreOpen]);

  const handleNavClick = (tabId: NavTab) => {
    setMoreOpen(false);
    setActiveTab(tabId);
    setMobileMenuOpen(false);
    trackClick('Nav Bar Link', { target_tab: tabId });

    // App coordinates scrolling after the destination route has rendered.
  };

  const handleReportingClick = () => {
    trackClick('Navbar: VTAB Reporting Button');
    if (onSelectProduct) {
      const prod = SITE_PRODUCTS.find(p => p.id === 'ai-reporting-platform');
      if (prod) {
        onSelectProduct(prod);
        return;
      }
    }
    window.location.href = '/architecture/ai-reporting-platform';
  };

  const navActiveClass = useHeroNav && !isLightMode
    ? 'text-white'
    : isLightMode ? 'text-slate-950' : 'text-white';

  const navInactiveClass = useHeroNav && !isLightMode
    ? 'text-slate-300 hover:text-white'
    : isLightMode ? 'text-slate-600 hover:text-slate-950' : 'text-slate-400 hover:text-white';

  const navUnderlineClass = !isLightMode ? 'bg-white' : 'bg-slate-950';

  const logoTitleClass = useHeroNav && !isLightMode
    ? 'text-white group-hover:text-cyan-100'
    : isLightMode ? 'text-slate-950 group-hover:text-blue-700' : 'text-white group-hover:text-amber-300';

  const logoAccentClass = useHeroNav && !isLightMode
    ? 'text-cyan-400 font-extrabold'
    : isLightMode ? 'text-blue-700 font-extrabold' : 'text-amber-400 font-extrabold';

  const themeToggleClass = useHeroNav && !isLightMode
    ? 'text-slate-300 hover:text-white'
    : isLightMode ? 'text-slate-500 hover:text-slate-950' : 'text-slate-500 hover:text-white';

  const headerCtaClass = useHeroNav && !isLightMode
    ? 'bg-white/95 text-slate-950 hover:bg-white border border-white/20'
    : isLightMode ? 'bg-slate-950 text-white hover:bg-slate-800 border-transparent shadow-md' : 'bg-white text-slate-950 hover:bg-slate-200';

  const mobileMenuBtnClass = useHeroNav && !isLightMode
    ? 'text-white hover:bg-white/10'
    : isLightMode ? 'text-slate-700 hover:bg-slate-100' : 'text-slate-300 hover:bg-white/[0.06]';

  const mobileThemeClass = useHeroNav && !isLightMode
    ? 'text-slate-300 hover:bg-white/10'
    : isLightMode ? 'text-slate-500 hover:bg-slate-100' : 'text-slate-400 hover:bg-white/[0.06]';

  const moreActive = moreNavItems.some(item => item.id === activeTab);
  const renderMore = (mobile: boolean) => {
    const id = mobile ? 'mobile-more' : 'more-dropdown';
    // Only the current disclosure owns the focus and outside-click refs.
    const current = mobile === mobileMenuOpen;
    const expanded = current && moreOpen;
    return (
      <div ref={current ? morePanel : undefined} className="relative">
        <button
          ref={current ? moreButton : undefined}
          id={`${id}-btn`}
          type="button"
          aria-expanded={expanded}
          aria-controls={expanded ? id : undefined}
          onClick={() => setMoreOpen(open => !open)}
          className={`group relative flex items-center gap-1 cursor-pointer focus-visible:outline-offset-2 ${mobile
            ? 'w-full justify-between p-3 text-sm font-semibold rounded-lg ' + (isLightMode ? 'bg-slate-100' : 'bg-white/5')
            : 'h-11 text-[13px] min-[99rem]:text-sm font-medium'
          } ${expanded || moreActive ? navActiveClass : navInactiveClass}`}
        >
          More
          <ChevronDown aria-hidden="true" className={`size-4 motion-safe:transition-transform ${expanded ? 'rotate-180' : ''}`} />
          {!mobile && <span aria-hidden="true" className={`absolute bottom-0 left-0 h-px motion-safe:transition-all ${navUnderlineClass} ${expanded || moreActive ? 'w-full' : 'w-0 group-hover:w-full'}`} />}
        </button>
        {expanded && (
          <div id={id} className={`mt-2 p-1.5 rounded-2xl border ${mobile ? '' : 'absolute right-0 top-full w-80 shadow-2xl backdrop-blur-xl'} ${isLightMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-950/95 border-white/15 text-white'}`}>
            {moreNavItems.map(({ id, label, detail, icon: Icon }) => (
              <button
                key={id}
                id={`${mobile ? 'mobile-' : ''}nav-link-${id}`}
                type="button"
                aria-current={activeTab === id ? 'page' : undefined}
                onClick={() => handleNavClick(id)}
                className={`flex w-full items-center gap-3 p-3 rounded-xl text-left cursor-pointer transition-colors focus-visible:outline-offset-[-2px] ${isLightMode ? 'hover:bg-slate-50 aria-[current=page]:bg-blue-50' : 'hover:bg-white/10 aria-[current=page]:bg-cyan-400/10'}`}
              >
                <Icon aria-hidden="true" className={`size-9 shrink-0 p-2 rounded-xl ${isLightMode ? 'bg-blue-50 text-blue-700' : 'bg-cyan-400/10 text-cyan-300'}`} />
                <span className="text-sm font-semibold">{label}
                  <span className={`block text-xs mt-0.5 font-normal ${isLightMode ? 'text-slate-600' : 'text-slate-300'}`}>{detail}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const adminLogin = (
    <a
      href="/seo-intelligence/"
      aria-label="Admin login"
      title="Admin login"
      className={`inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-full border sm:px-3 lg:max-[82rem]:px-0 text-[13px] font-semibold whitespace-nowrap transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
        isLightMode
          ? 'border-slate-300 text-slate-800 hover:bg-slate-100'
          : 'border-white/20 text-slate-100 hover:bg-white/10'
      }`}
    >
      <LockKeyhole aria-hidden="true" className="hidden h-4 w-4 sm:block" />
      <span className="hidden sm:inline lg:max-[82rem]:hidden">Admin login</span>
      <span className="px-1.5 text-xs sm:hidden">Login</span>
    </a>
  );

  return (
    <header
      ref={header}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 py-3 ${
        isLightMode
          ? scrolled 
            ? 'bg-white/95 backdrop-blur-xl border-b border-slate-200 shadow-sm'
            : 'bg-white/90 backdrop-blur-md border-b border-slate-200/60 shadow-sm'
          : scrolled
            ? 'bg-[#030712]/80 backdrop-blur-xl border-b border-white/10 shadow-lg'
            : 'bg-[#030712]/40 backdrop-blur-md border-b border-white/5'
      }`}
    >
      <div className="w-full max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1600px] mx-auto px-3 min-[25rem]:px-4 sm:px-6 2xl:px-8">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <button
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-1 min-[25rem]:gap-2 sm:gap-3.5 lg:max-[86rem]:gap-2 group text-left cursor-pointer focus-visible:outline-offset-4 shrink-0"
            id="vtab-logo-button"
          >
            <div className="flex items-center justify-center relative w-8 h-8 sm:w-11 sm:h-11 lg:max-[86rem]:w-9 lg:max-[86rem]:h-9 shrink-0">
              <img src="/logo.png" alt="Logo" className="relative z-10 w-full h-full object-contain transition-transform duration-500 group-hover:scale-105" />
            </div>
            
            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-2">
                <span 
                  className={`text-[13px] min-[25rem]:text-[17px] sm:text-[22px] lg:max-[86rem]:text-[18px] font-bold tracking-[0.1em] leading-none transition-colors ${logoTitleClass}`}
                  style={{ fontFamily: "'Cinzel', serif" }}
                >
                  VTAB <span className={logoAccentClass}>SQUARE</span>
                </span>
              </div>
              <span className={`hidden min-[25rem]:block text-[9px] tracking-[0.25em] lg:max-[86rem]:tracking-[0.16em] font-semibold uppercase leading-none mt-1.5 ${useHeroNav ? 'text-slate-400' : 'text-slate-400'}`}>
                IT Service Provider
              </span>
            </div>
          </button>

          <nav aria-label="Main" className="hidden lg:flex flex-1 items-center justify-center gap-3 xl:gap-4 min-[90rem]:gap-5 2xl:gap-6 px-3">
            {primaryNavItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative h-11 whitespace-nowrap text-[13px] min-[99rem]:text-sm font-medium transition-colors cursor-pointer focus-visible:outline-offset-2 ${
                    isActive ? navActiveClass : navInactiveClass
                  }`}
                  id={`nav-link-${item.id}`}
                >
                  {item.label}
                  <span aria-hidden="true" className={`absolute bottom-0 left-0 h-px transition-all motion-reduce:transition-none ${navUnderlineClass} ${isActive ? 'w-full' : 'w-0 group-hover:w-full'}`} />
                </button>
              );
            })}
            {renderMore(false)}
          </nav>

          {/* Action CTAs */}
          <div className="hidden lg:flex shrink-0 items-center gap-2 2xl:gap-3">
            {/* Dark/Light Mode Switch */}
            {onToggleTheme && (
              <button
                onClick={onToggleTheme}
                className={`grid size-9 place-items-center rounded-full transition-colors duration-300 cursor-pointer ${themeToggleClass}`}
                title={isLightMode ? "Switch to Dark Mode" : "Switch to Light Mode"}
                id="theme-toggle-btn"
              >
                {isLightMode ? <Moon className="w-[18px] h-[18px]" /> : <Sun className="w-[18px] h-[18px]" />}
              </button>
            )}

            {/* Shortcut to the newest product, shown once the announcement banner has gone */}
            {showReportingPill && (
              <button
                onClick={handleReportingClick}
                className={`group relative hidden xl:inline-flex items-center gap-2.5 h-[36px] pl-3 pr-3.5 rounded-full border border-[#007cd6]/70 hover:border-[#00c8ff] bg-gradient-to-r from-[#03122c] via-[#05234d] to-[#0080c6] hover:to-[#0092dd] shadow-[0_0_16px_rgba(0,140,255,0.28)] hover:shadow-[0_0_24px_rgba(0,180,255,0.48)] transition-all duration-300 cursor-pointer text-left whitespace-nowrap active:scale-[0.98] animate-in fade-in zoom-in-95 duration-300 ${
                  isPillDockedPulse ? 'ring-2 ring-cyan-300 shadow-[0_0_28px_rgba(0,242,254,0.7)] scale-105' : ''
                }`}
                id="navbar-reporting-tool-btn"
                title="Explore VTAB Reporting Application"
              >
                <Sparkle className={`w-3.5 h-3.5 text-[#00f2fe] shrink-0 transition-transform duration-300 ${isPillDockedPulse ? 'rotate-45 scale-125' : ''}`} strokeWidth={2.2} />
                <span className="hidden min-[99rem]:inline px-2 py-0.5 rounded-full border border-[#00c8ff]/60 bg-[#03152d] text-[9.5px] font-bold tracking-wider text-[#00e5ff] uppercase leading-none">
                  NEW
                </span>
                <span className="text-[12.5px] font-semibold text-white tracking-wide">
                  VTAB Reporting
                </span>
                <ArrowRight className="hidden min-[99rem]:block w-3.5 h-3.5 text-white/90 transition-transform duration-300 group-hover:translate-x-0.5 shrink-0" />
              </button>
            )}

            {adminLogin}

            {/* Primary CTA — solid monochrome */}
            <button
              onClick={() => onOpenDemoModal('General Inquiry')}
              className={`group inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors duration-300 cursor-pointer ${headerCtaClass}`}
              id="book-demo-header-btn"
            >
              <span>Talk to Us</span>
              <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="lg:hidden flex items-center gap-1 sm:gap-2">
            {adminLogin}
            {onToggleTheme && (
              <button
                onClick={onToggleTheme}
                className={`p-2 rounded-full transition-colors ${mobileThemeClass}`}
                aria-label={isLightMode ? "Switch to dark mode" : "Switch to light mode"}
                id="theme-toggle-mobile-btn"
              >
                {isLightMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
              </button>
            )}

            <button
              onClick={() => { setMoreOpen(false); setMobileMenuOpen(false); onOpenDemoModal('General Inquiry'); }}
              className={`hidden min-[43rem]:block whitespace-nowrap px-4 h-10 text-[13px] font-semibold rounded-lg transition-colors ${
                isLightMode ? 'bg-slate-950 text-white' : 'bg-white text-slate-950'
              }`}
            >
              Talk to Us
            </button>

            <button
              ref={menuButton}
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileMenuOpen ? 'mobile-navigation' : undefined}
              onClick={() => { setMoreOpen(false); setMobileMenuOpen(open => !open); }}
              className={`p-2 rounded-full transition-colors ${mobileMenuBtnClass}`}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              id="mobile-menu-toggle"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <nav aria-label="Mobile" id="mobile-navigation" className={`lg:hidden max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain backdrop-blur-2xl border-b px-4 pt-4 pb-6 mt-3 space-y-3 shadow-2xl animate-in slide-in-from-top-2 ${
          isLightMode ? 'bg-white/95 border-slate-200 text-slate-900' : 'bg-slate-950/95 border-slate-800 text-white'
        }`}>
          <div className="grid grid-cols-1 gap-2 pb-2">
            {primaryNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={activeTab === item.id ? 'page' : undefined}
                onClick={() => handleNavClick(item.id)}
                className={`p-3 text-sm font-semibold rounded-lg text-left flex items-center justify-between cursor-pointer ${
                  activeTab === item.id
                    ? isLightMode
                      ? 'bg-slate-950 text-white'
                      : 'bg-white text-slate-950'
                    : isLightMode
                      ? 'bg-slate-100 text-slate-800 border border-slate-200'
                      : 'bg-white/[0.04] text-slate-300 border border-white/[0.08]'
                }`}
              >
                <span>{item.label}</span>
              </button>
            ))}
            {renderMore(true)}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-2">
            <button
              onClick={() => {
                setMoreOpen(false);
                setMobileMenuOpen(false);
                onOpenDemoModal('General Inquiry');
              }}
              id="book-demo-mobile-btn"
              className={`w-full py-3 text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors ${
                isLightMode ? 'bg-slate-950 text-white hover:bg-slate-700' : 'bg-white text-slate-950 hover:bg-slate-200'
              }`}
            >
              <span>Talk to Us</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </nav>
      )}
    </header>
  );
};
