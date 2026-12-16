import React, { useState } from 'react';
import {
  RotateCcw,
  ExternalLink,
  Loader2,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import { ScrollReveal } from './animations/ScrollReveal';
import { getVtab365DemoUrl } from './Vtab365DetailPage';

interface Vtab365HomeSectionProps {
  isLightMode?: boolean;
}

function withEmbedTheme(url: string, theme: 'dark' | 'light'): string {
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('theme', theme);
    return parsed.toString();
  } catch {
    const cleaned = url.replace(/([?&])theme=[^&]*(&|$)/i, (_, p1, p2) => (p2 ? p1 : '')).replace(/[?&]$/, '');
    return `${cleaned}${cleaned.includes('?') ? '&' : '?'}theme=${theme}`;
  }
}

export const Vtab365HomeSection: React.FC<Vtab365HomeSectionProps> = ({
  isLightMode = false,
}) => {
  const [iframeLoading, setIframeLoading] = useState(true);
  const [iframeKey, setIframeKey] = useState(0);
  const [embedTheme, setEmbedTheme] = useState<'dark' | 'light'>('dark');
  const embedUrl = withEmbedTheme(getVtab365DemoUrl(), embedTheme);

  return (
    <section id="interactive-sandbox" className="relative py-20 lg:py-28 bg-[#020716] border-t border-b border-white/10 overflow-hidden">
      <style>{`
        @keyframes vtabTextShimmer {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes vtabHeadlineFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-4px); }
        }
        @keyframes vtabOrbitSlow {
          0% { transform: translateX(-50%) rotate(0deg); }
          100% { transform: translateX(-50%) rotate(360deg); }
        }
        @keyframes vtabConduitPulse {
          0% { opacity: 0.35; transform: translateY(-6px); }
          50% { opacity: 1; transform: translateY(0px); }
          100% { opacity: 0.35; transform: translateY(6px); }
        }
        @keyframes vtabWordWave {
          0%, 100% {
            transform: translateY(0px) scale(1);
            filter: brightness(1) drop-shadow(0 6px 24px rgba(56, 189, 248, 0.25));
          }
          18% {
            transform: translateY(-7px) scale(1.05);
            filter: brightness(1.35) drop-shadow(0 12px 34px rgba(56, 189, 248, 0.75));
          }
          36% {
            transform: translateY(0px) scale(1);
            filter: brightness(1) drop-shadow(0 6px 24px rgba(56, 189, 248, 0.25));
          }
        }
        .vtab-word-primary {
          display: inline-block;
          background-size: 220% auto;
          animation:
            vtabWordWave 3.6s cubic-bezier(0.22, 1, 0.36, 1) infinite,
            vtabTextShimmer 5s ease-in-out infinite;
        }
        .vtab-word-accent {
          display: inline-block;
          background-size: 240% auto;
          animation:
            vtabWordWave 3.6s cubic-bezier(0.22, 1, 0.36, 1) infinite,
            vtabTextShimmer 4.2s ease-in-out infinite reverse;
        }
        .vtab-headline-float {
          animation: vtabHeadlineFloat 6s ease-in-out infinite;
        }
        .vtab-orbit-ring {
          animation: vtabOrbitSlow 42s linear infinite;
        }
        .vtab-conduit-beam {
          animation: vtabConduitPulse 2.2s ease-in-out infinite;
        }
      `}</style>

      {/* Subtle Cyber Grid */}
      <div
        className="absolute inset-0 opacity-[0.045] pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(56,189,248,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.6) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Grand Ambient Animated Orbs & Spotlight */}
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[1180px] h-[520px] bg-gradient-to-b from-cyan-500/20 via-indigo-600/25 to-transparent blur-[140px] rounded-full pointer-events-none animate-pulse" />
      <div className="vtab-orbit-ring absolute top-12 left-1/2 w-[620px] h-[620px] rounded-full border border-dashed border-cyan-400/15 pointer-events-none" />
      <div className="vtab-orbit-ring absolute -top-6 left-1/2 w-[860px] h-[860px] rounded-full border border-indigo-400/10 pointer-events-none" style={{ animationDirection: 'reverse', animationDuration: '58s' }} />
      <div className="absolute top-20 left-1/4 w-[400px] h-[400px] bg-cyan-500/15 blur-[130px] rounded-full pointer-events-none" />
      <div className="absolute top-20 right-1/4 w-[400px] h-[400px] bg-violet-600/20 blur-[130px] rounded-full pointer-events-none" />

      <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Grand Animated Header */}
        <ScrollReveal>
          <div className="text-center max-w-5xl mx-auto space-y-6 mb-4">
            <div className="inline-flex items-center gap-3 px-6 py-2.5 rounded-full text-xs font-extrabold uppercase tracking-[0.24em] bg-gradient-to-r from-indigo-950/90 via-cyan-950/85 to-violet-950/90 text-cyan-200 border border-cyan-400/50 shadow-[0_0_40px_rgba(6,182,212,0.45)] backdrop-blur-md">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-90" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,1)]" />
              </span>
              <Sparkles className="w-4 h-4 text-cyan-300 animate-pulse" />
              <span>Vtab 365 • Unified Office Ecosystem</span>
            </div>

            <h2 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.08]">
              <span className="inline-flex flex-wrap justify-center gap-x-[0.26em]">
                {['One', 'Unified', 'Hub.'].map((word, idx) => (
                  <span
                    key={word}
                    className="vtab-word-primary bg-gradient-to-r from-white via-cyan-200 to-indigo-200 bg-clip-text text-transparent"
                    style={{ animationDelay: `${idx * 0.28}s, 0s` }}
                  >
                    {word}
                  </span>
                ))}
              </span>
              <br className="hidden sm:block" />
              <span className="inline-flex flex-wrap justify-center gap-x-[0.26em]">
                {['Infinite', 'Enterprise', 'Power.'].map((word, idx) => (
                  <span
                    key={word}
                    className="vtab-word-accent bg-gradient-to-r from-cyan-300 via-sky-300 via-indigo-400 to-violet-400 bg-clip-text text-transparent"
                    style={{ animationDelay: `${(idx + 3) * 0.28}s, 0s` }}
                  >
                    {word}
                  </span>
                ))}
              </span>
            </h2>

            <p className="text-sm sm:text-base lg:text-lg text-slate-300/90 max-w-2xl mx-auto font-medium tracking-wide">
              Launch, govern, and experience every mission-critical application from one intelligent command plane.
            </p>

            {/* Luminous Energy Conduit Connecting Header to Live Portal */}
            <div className="flex flex-col items-center pt-2">
              <div className="flex items-center justify-center gap-3">
                <span className="h-[1px] w-28 bg-gradient-to-r from-transparent via-cyan-400/60 to-cyan-300" />
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-300 shadow-[0_0_16px_rgba(56,189,248,1)] animate-pulse" />
                <span className="h-[1px] w-28 bg-gradient-to-l from-transparent via-indigo-400/60 to-cyan-300" />
              </div>
              <div className="vtab-conduit-beam w-[2px] h-8 bg-gradient-to-b from-cyan-300 via-indigo-500 to-transparent shadow-[0_0_14px_rgba(56,189,248,0.85)]" />
            </div>
          </div>
        </ScrollReveal>

        {/* Live Embedded Portal Frame with Glowing Border Halo */}
        <ScrollReveal delay={0.12}>
          <div className="relative group">
            <div className="absolute -inset-[1.5px] rounded-[20px] bg-gradient-to-r from-cyan-500/40 via-indigo-500/45 to-violet-500/40 blur-[2px] opacity-80 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
            <div className={`relative rounded-[18px] overflow-hidden border border-white/15 shadow-[0_30px_100px_-15px_rgba(6,182,212,0.28)] ${
              isLightMode ? 'bg-white' : 'bg-[#030712]'
            }`}>
              {/* Top Bar Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#090F24] border-b border-white/10 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-rose-500/85" />
                    <span className="w-3 h-3 rounded-full bg-amber-400/85" />
                    <span className="w-3 h-3 rounded-full bg-emerald-400/85" />
                  </div>
                  <span className="hidden sm:inline-block px-3 py-1 rounded-lg bg-slate-950/80 border border-white/10 text-slate-300 font-mono text-[11px] truncate max-w-[340px]">
                    {embedUrl}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <div
                    className="inline-flex items-center p-0.5 rounded-lg bg-slate-950/90 border border-white/10"
                    role="group"
                    aria-label="Workspace theme"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (embedTheme !== 'light') {
                          setEmbedTheme('light');
                          setIframeLoading(true);
                          setIframeKey((k) => k + 1);
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                        embedTheme === 'light'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                      title="Switch embedded workspace to Light theme"
                    >
                      <Sun className="w-3 h-3 text-amber-400" />
                      <span>Light</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (embedTheme !== 'dark') {
                          setEmbedTheme('dark');
                          setIframeLoading(true);
                          setIframeKey((k) => k + 1);
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                        embedTheme === 'dark'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                      title="Switch embedded workspace to Dark theme"
                    >
                      <Moon className="w-3 h-3 text-cyan-300" />
                      <span>Dark</span>
                    </button>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-bold text-[10px] tracking-wider uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    LIVE WORKSPACE
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIframeLoading(true);
                      setIframeKey((k) => k + 1);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 hover:text-white font-semibold transition-colors cursor-pointer"
                    title="Reload workspace"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Refresh</span>
                  </button>
                  <a
                    href={embedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-bold shadow-md transition-all"
                  >
                    <span>Open Full Portal</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Iframe Viewport */}
              <div className="relative w-full h-[640px] sm:h-[720px] bg-[#020716]">
                {iframeLoading && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#020716]/90 backdrop-blur-md">
                    <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
                    <div className="text-xs font-bold text-slate-200 tracking-wider uppercase flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Connecting to Vtab 365 Workspace...</span>
                    </div>
                  </div>
                )}
                <iframe
                  key={iframeKey}
                  src={embedUrl}
                  title="Vtab 365 Office Suite - Live Interactive Workspace"
                  className="w-full h-full border-0"
                  onLoad={() => setIframeLoading(false)}
                  allow="clipboard-read; clipboard-write; fullscreen"
                />
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
