import React, { useState, useEffect, useRef } from 'react';
import { Menu, X, ArrowUpRight, ArrowRight, Sparkle, Sun, Moon, ChevronDown, Building2, Briefcase, Mail, ChartNoAxesCombined, Search } from 'lucide-react';
import { NavTab, Product } from '../types';
import { SITE_PRODUCTS } from '../data/plainSummaries';
import { trackClick } from '../lib/analyticsService';

const GOOGLE_SEARCH_CONSOLE_URL = 'https://accounts.google.com/AccountChooser?continue=https%3A%2F%2Fsearch.google.com%2Fsearch-console%2Fperformance%2Fsearch-analytics%3Fresource_id%3Dsc-domain%253Avtabsquare.com';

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
  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const useHeroNav = isOverHero && !scrolled;

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMoreDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const primaryNavItems: { id: NavTab; label: string; badge?: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'solutions', label: 'Services' },
    { id: 'products', label: 'Products' },
    { id: 'bi-dashboards', label: 'BI Showcase' },
  ];

  const secondaryNavItems: { id: NavTab; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      id: 'about',
      label: 'Company',
      desc: 'About VTAB Square & our team',
      icon: <Building2 className="w-4 h-4 text-blue-400" />,
    },
    {
      id: 'careers',
      label: 'Careers',
      desc: 'Join our AI & data engineering team',
      icon: <Briefcase className="w-4 h-4 text-emerald-400" />,
    },
    {
      id: 'contact',
      label: 'Contact',
      desc: 'Talk with our solution architects',
      icon: <Mail className="w-4 h-4 text-amber-400" />,
    },
  ];

  const isSecondaryActive = secondaryNavItems.some(item => item.id === activeTab);

  const handleNavClick = (tabId: NavTab) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
    setMoreDropdownOpen(false);

    trackClick('Nav Bar Link', { target_tab: tabId });

    if (tabId === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tabId === 'products') {
      setTimeout(() => document.getElementById('ai-portfolio')?.scrollIntoView({ behavior: 'smooth' }), 80);
    } else if (tabId === 'solutions' || tabId === 'about' || tabId === 'careers' || tabId === 'contact') {
      window.scrollTo({ top: 0 });
    } else if (tabId === 'bi-dashboards') {
      setTimeout(() => {
        const el = document.getElementById('bi-dashboards-section') || document.getElementById('section-bi-dashboards');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    } else if (tabId === 'agents') {
      setTimeout(() => {
        document.getElementById('ai-agents-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } else if (tabId === 'iot') {
      setTimeout(() => {
        document.getElementById('industrial-iot')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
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

  return (
    <header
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
      <div className="w-full max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <button
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-3.5 group text-left cursor-pointer focus:outline-none shrink-0"
            id="vtab-logo-button"
          >
            <div className="flex items-center justify-center relative w-11 h-11 shrink-0">
              <img src="/logo.png" alt="Logo" className="relative z-10 w-full h-full object-contain transition-transform duration-500 group-hover:scale-105" />
            </div>
            
            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-2">
                <span 
                  className={`text-[22px] font-bold tracking-[0.1em] leading-none transition-colors ${logoTitleClass}`}
                  style={{ fontFamily: "'Cinzel', serif" }}
                >
                  VTAB <span className={logoAccentClass}>SQUARE</span>
                </span>
              </div>
              <span className={`text-[9px] tracking-[0.25em] font-semibold uppercase leading-none mt-1.5 ${useHeroNav ? 'text-slate-400' : 'text-slate-400'}`}>
                IT Service Provider
              </span>
            </div>
          </button>

          {/* Editorial Desktop Nav */}
          <nav className="hidden lg:flex items-center justify-center gap-6 xl:gap-8 flex-1 px-4">
            {primaryNavItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`group relative py-2 text-[13px] font-medium tracking-[0.02em] transition-colors duration-300 cursor-pointer flex items-baseline gap-1 ${
                    isActive ? navActiveClass : navInactiveClass
                  }`}
                  id={`nav-link-${item.id}`}
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className={`text-[10px] font-semibold leading-none ${isLightMode ? 'text-blue-600' : 'text-cyan-400'}`}>
                      {item.badge.replace(' Live', '')}
                    </span>
                  )}
                  <span className={`absolute -bottom-0.5 left-0 h-px transition-all duration-300 ${navUnderlineClass} ${isActive ? 'w-full' : 'w-0 group-hover:w-full'}`} />
                </button>
              );
            })}

            {/* 'More' Dropdown (Company, Careers, Contact) */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMoreDropdownOpen(!moreDropdownOpen)}
                className={`group relative py-2 text-[13px] font-medium tracking-[0.02em] transition-colors duration-300 cursor-pointer flex items-center gap-1.5 ${
                  isSecondaryActive || moreDropdownOpen ? navActiveClass : navInactiveClass
                }`}
                aria-expanded={moreDropdownOpen}
                aria-haspopup="menu"
                id="more-dropdown-btn"
              >
                <span>More</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 opacity-75 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    moreDropdownOpen ? 'rotate-180 text-cyan-400 opacity-100' : ''
                  }`}
                />
                <span
                  className={`absolute -bottom-0.5 left-0 h-px transition-all duration-300 ${navUnderlineClass} ${
                    isSecondaryActive || moreDropdownOpen ? 'w-full' : 'w-0 group-hover:w-full'
                  }`}
                />
              </button>

              <div
                role="menu"
                aria-hidden={!moreDropdownOpen}
                className={`absolute top-full left-1/2 -translate-x-1/2 mt-3.5 w-[328px] rounded-2xl p-2 overflow-hidden backdrop-blur-2xl backdrop-saturate-150 origin-top transition-[opacity,transform,visibility] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] z-50 ${
                  moreDropdownOpen
                    ? 'opacity-100 translate-y-0 scale-100 visible pointer-events-auto'
                    : 'opacity-0 -translate-y-2.5 scale-[0.96] invisible pointer-events-none'
                } ${
                  isLightMode
                    ? 'bg-white/75 border border-slate-900/[0.08] text-slate-900 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.18),inset_0_1px_0_0_rgba(255,255,255,0.9)]'
                    : 'bg-slate-950/60 border border-white/[0.16] text-white shadow-[0_24px_64px_-12px_rgba(0,0,0,0.75),inset_0_1px_0_0_rgba(255,255,255,0.22),inset_0_0_0_1px_rgba(255,255,255,0.04)]'
                }`}
              >
                {/* Specular glass hairline & soft ambient glow */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent ${
                    isLightMode ? 'via-blue-500/45' : 'via-cyan-400/65'
                  } to-transparent`}
                />
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full blur-2xl ${
                    isLightMode ? 'bg-blue-400/20' : 'bg-cyan-500/20'
                  }`}
                />

                <div className="relative flex flex-col gap-1">
                  {secondaryNavItems.map((item, idx) => {
                    const isItemActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        tabIndex={moreDropdownOpen ? 0 : -1}
                        onClick={() => handleNavClick(item.id)}
                        style={{ transitionDelay: moreDropdownOpen ? `${idx * 45}ms` : '0ms' }}
                        className={`relative w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-3.5 cursor-pointer group border transition-[opacity,transform,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          moreDropdownOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
                        } ${
                          isItemActive
                            ? isLightMode
                              ? 'bg-slate-900/[0.06] border-slate-900/[0.1] text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]'
                              : 'bg-white/[0.11] border-white/[0.18] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                            : isLightMode
                              ? 'border-transparent hover:bg-slate-900/[0.04] hover:border-slate-900/[0.07] text-slate-700 hover:text-slate-950'
                              : 'border-transparent hover:bg-white/[0.08] hover:border-white/[0.14] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] text-slate-200 hover:text-white'
                        }`}
                        id={`nav-link-${item.id}`}
                      >
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-all duration-300 group-hover:scale-105 ${
                            isItemActive
                              ? isLightMode
                                ? 'bg-white border-blue-500/25 shadow-sm'
                                : 'bg-white/[0.14] border-cyan-400/35 shadow-[0_0_16px_rgba(34,211,238,0.18)]'
                              : isLightMode
                                ? 'bg-white/80 border-slate-900/[0.06] shadow-xs group-hover:bg-white'
                                : 'bg-white/[0.07] border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] group-hover:bg-white/[0.12] group-hover:border-white/20'
                          }`}
                        >
                          {item.icon}
                        </div>

                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="text-[13px] font-semibold tracking-tight leading-tight">
                            {item.label}
                          </span>
                          <span
                            className={`text-[11px] leading-snug mt-0.5 ${
                              isLightMode ? 'text-slate-500' : 'text-slate-300/75'
                            }`}
                          >
                            {item.desc}
                          </span>
                        </div>

                        <ArrowUpRight
                          className={`w-3.5 h-3.5 shrink-0 transition-all duration-300 ${
                            isItemActive
                              ? isLightMode
                                ? 'opacity-70 text-blue-600 translate-x-0'
                                : 'opacity-80 text-cyan-400 translate-x-0'
                              : isLightMode
                                ? 'opacity-0 -translate-x-1.5 text-slate-500 group-hover:opacity-70 group-hover:translate-x-0'
                                : 'opacity-0 -translate-x-1.5 text-cyan-400 group-hover:opacity-85 group-hover:translate-x-0'
                          }`}
                        />
                      </button>
                    );
                  })}

                  <a
                    id="nav-link-seo-intelligence"
                    href="/seo-intelligence/auth/start"
                    target="_blank"
                    rel="noopener noreferrer"
                    role="menuitem"
                    tabIndex={moreDropdownOpen ? 0 : -1}
                    onClick={() => setMoreDropdownOpen(false)}
                    className={`relative w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-3.5 cursor-pointer group border border-transparent transition-colors ${
                      isLightMode
                        ? 'hover:bg-slate-900/[0.04] hover:border-slate-900/[0.07] text-slate-700 hover:text-slate-950'
                        : 'hover:bg-white/[0.08] hover:border-white/[0.14] text-slate-200 hover:text-white'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      isLightMode ? 'bg-white/80 border-slate-900/[0.06]' : 'bg-white/[0.07] border-white/[0.1]'
                    }`}>
                      <ChartNoAxesCombined className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="text-[13px] font-semibold tracking-tight leading-tight">SEO Intelligence</span>
                      <span className={`text-[11px] leading-snug mt-0.5 ${isLightMode ? 'text-slate-500' : 'text-slate-300/75'}`}>Administrator access only</span>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-70" aria-hidden="true" />
                  </a>

                  <a
                    id="nav-link-google-search-console"
                    href={GOOGLE_SEARCH_CONSOLE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    role="menuitem"
                    tabIndex={moreDropdownOpen ? 0 : -1}
                    onClick={() => setMoreDropdownOpen(false)}
                    className={`relative w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-3.5 cursor-pointer group border border-transparent transition-colors ${
                      isLightMode
                        ? 'hover:bg-slate-900/[0.04] hover:border-slate-900/[0.07] text-slate-700 hover:text-slate-950'
                        : 'hover:bg-white/[0.08] hover:border-white/[0.14] text-slate-200 hover:text-white'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      isLightMode ? 'bg-white/80 border-slate-900/[0.06]' : 'bg-white/[0.07] border-white/[0.1]'
                    }`}>
                      <Search className="w-4 h-4 text-blue-400" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="text-[13px] font-semibold tracking-tight leading-tight">Google Search Console</span>
                      <span className={`text-[11px] leading-snug mt-0.5 ${isLightMode ? 'text-slate-500' : 'text-slate-300/75'}`}>Choose your Google account</span>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-70" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </nav>

          {/* Action CTAs */}
          <div className="hidden lg:flex items-center gap-3.5 lg:gap-4 xl:gap-5">
            {/* Dark/Light Mode Switch */}
            {onToggleTheme && (
              <button
                onClick={onToggleTheme}
                className={`transition-colors duration-300 cursor-pointer ${themeToggleClass}`}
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
                <span className="px-2 py-0.5 rounded-full border border-[#00c8ff]/60 bg-[#03152d] text-[9.5px] font-bold tracking-wider text-[#00e5ff] uppercase leading-none">
                  NEW
                </span>
                <span className="text-[12.5px] font-semibold text-white tracking-wide">
                  VTAB Reporting
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-white/90 transition-transform duration-300 group-hover:translate-x-0.5 shrink-0" />
              </button>
            )}

            {/* Primary CTA — solid monochrome */}
            <button
              onClick={() => onOpenDemoModal('General Inquiry')}
              className={`group inline-flex items-center gap-2 pl-5 pr-4 py-2.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors duration-300 cursor-pointer ${headerCtaClass}`}
              id="book-demo-header-btn"
            >
              <span>Talk to Us</span>
              <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="lg:hidden flex items-center gap-2">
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
              onClick={() => onOpenDemoModal('General Inquiry')}
              className={`hidden sm:block whitespace-nowrap px-4 h-10 text-[13px] font-semibold rounded-lg transition-colors ${
                isLightMode ? 'bg-slate-950 text-white' : 'bg-white text-slate-950'
              }`}
            >
              Talk to Us
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`p-2 rounded-full transition-colors ${mobileMenuBtnClass}`}
              aria-label="Toggle menu"
              id="mobile-menu-toggle"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className={`lg:hidden backdrop-blur-2xl border-b px-4 pt-4 pb-6 mt-3 space-y-3 shadow-2xl animate-in slide-in-from-top-2 ${
          isLightMode ? 'bg-white/95 border-slate-200 text-slate-900' : 'bg-slate-950/95 border-slate-800 text-white'
        }`}>
          <div className="grid grid-cols-2 gap-2 pb-2">
            {primaryNavItems.concat(secondaryNavItems.map(s => ({ id: s.id, label: s.label, badge: undefined }))).map((item) => (
              <button
                key={item.id}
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
                {item.badge && (
                  <span className={`text-[10px] font-semibold ${activeTab === item.id ? (isLightMode ? 'text-blue-300' : 'text-blue-600') : 'text-blue-500'}`}>
                    {item.badge.replace(' Live', '')}
                  </span>
                )}
              </button>
            ))}
            <a
              id="nav-link-seo-intelligence-mobile"
              href="/seo-intelligence/auth/start"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className={`col-span-2 p-3 text-sm font-semibold rounded-lg flex items-center gap-2 ${
                isLightMode ? 'bg-slate-100 text-slate-800 border border-slate-200' : 'bg-white/[0.04] text-slate-300 border border-white/[0.08]'
              }`}
            >
              <ChartNoAxesCombined className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
              <span className="flex-1">SEO Intelligence <span className="block text-xs font-normal opacity-75">Administrator access only</span></span>
              <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
            <a
              id="nav-link-google-search-console-mobile"
              href={GOOGLE_SEARCH_CONSOLE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className={`col-span-2 p-3 text-sm font-semibold rounded-lg flex items-center gap-2 ${
                isLightMode ? 'bg-slate-100 text-slate-800 border border-slate-200' : 'bg-white/[0.04] text-slate-300 border border-white/[0.08]'
              }`}
            >
              <Search className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
              <span className="flex-1">Google Search Console <span className="block text-xs font-normal opacity-75">Choose your Google account</span></span>
              <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-2">
            <button
              onClick={() => {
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
        </div>
      )}
    </header>
  );
};
