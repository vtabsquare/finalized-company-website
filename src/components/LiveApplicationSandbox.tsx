import React, { useState } from 'react';
import {
  RotateCcw,
  ExternalLink,
  Loader2,
  Sparkles,
  Sun,
  Moon
} from 'lucide-react';

export interface LiveApplicationSandboxProps {
  embedUrl: string;
  productTitle?: string;
  subtitle?: string;
  themeColor?: 'cyan' | 'amber' | 'blue' | 'emerald';
  isLightMode?: boolean;
}

function isVtab365DemoUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  return (
    /\/demo(\?|$)/i.test(trimmed) &&
    /(vtab360\.vtabsquare\.com|office\.vtabsquare\.com|127\.0\.0\.1:8003)/i.test(trimmed)
  );
}

function normalizeSandboxEmbedUrl(url: string, theme: 'dark' | 'light'): string {
  if (!url) return url;
  const trimmed = url.trim();
  if (isVtab365DemoUrl(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      parsed.searchParams.set('theme', theme);
      return parsed.toString();
    } catch {
      const cleaned = trimmed.replace(/([?&])theme=[^&]*(&|$)/i, (_, p1, p2) => (p2 ? p1 : '')).replace(/[?&]$/, '');
      return `${cleaned}${cleaned.includes('?') ? '&' : '?'}theme=${theme}`;
    }
  }
  return trimmed;
}

export const LiveApplicationSandbox: React.FC<LiveApplicationSandboxProps> = ({
  embedUrl,
  productTitle = 'Application',
  subtitle,
  themeColor = 'cyan',
  isLightMode = false,
}) => {
  const [iframeLoading, setIframeLoading] = useState(true);
  const [iframeKey, setIframeKey] = useState(0);
  const [embedTheme, setEmbedTheme] = useState<'dark' | 'light'>('dark');

  if (!embedUrl) return null;

  const showThemeToggle = isVtab365DemoUrl(embedUrl);
  const resolvedEmbedUrl = normalizeSandboxEmbedUrl(embedUrl, embedTheme);

  const isAmber = themeColor === 'amber';

  return (
    <section id="interactive-sandbox" className="relative py-16 lg:py-24 bg-[#020716] border-t border-b border-white/10 overflow-hidden">
      {/* Background Ambient Glow */}
      <div 
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[550px] ${
          isAmber ? 'bg-amber-600/10' : 'bg-cyan-600/10'
        } blur-[160px] rounded-full pointer-events-none -z-10`} 
      />

      <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Header / Title Bar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl text-left space-y-3">
            <div className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${
              isAmber 
                ? 'bg-amber-950/70 text-amber-400 border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.25)]' 
                : 'bg-cyan-950/70 text-cyan-400 border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.25)]'
            } border shadow-sm`}>
              <span className={`w-2 h-2 rounded-full ${isAmber ? 'bg-amber-400' : 'bg-cyan-400'} animate-pulse`} />
              Live Interactive Sandbox
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
              Experience {productTitle} in Real Time
            </h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              {subtitle || `Direct live application telemetry deployed from our production cluster. Interact with ${productTitle} features and test the live environment below.`}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {showThemeToggle && (
              <div
                className="inline-flex items-center p-1 rounded-xl bg-slate-950/90 border border-white/10 shadow-lg"
                role="group"
                aria-label="Workspace theme"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (embedTheme !== 'light') {
                      setEmbedTheme('light');
                      setIframeLoading(true);
                      setIframeKey(k => k + 1);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    embedTheme === 'light'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Switch embedded workspace to Light theme"
                >
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (embedTheme !== 'dark') {
                      setEmbedTheme('dark');
                      setIframeLoading(true);
                      setIframeKey(k => k + 1);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    embedTheme === 'dark'
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Switch embedded workspace to Dark theme"
                >
                  <Moon className="w-3.5 h-3.5 text-cyan-200" />
                  <span>Dark</span>
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setIframeLoading(true);
                setIframeKey(k => k + 1);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-200 hover:text-white bg-slate-900/90 hover:bg-slate-800 border border-white/10 hover:border-amber-400/40 shadow-lg transition-all cursor-pointer active:scale-95"
              title="Reload sandbox"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isAmber ? 'text-amber-400' : 'text-cyan-400'}`} />
              <span>Refresh View</span>
            </button>

            <a
              href={resolvedEmbedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 px-4.5 py-2.5 rounded-xl text-xs font-bold text-white ${
                isAmber 
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 shadow-[0_0_20px_rgba(245,158,11,0.35)] border-amber-400/30' 
                  : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 shadow-[0_0_20px_rgba(6,182,212,0.35)] border-cyan-400/30'
              } border transition-all cursor-pointer active:scale-95`}
            >
              <span>Open Full Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Console Container with Iframe */}
        <div className={`relative rounded-2xl md:rounded-3xl border ${
          isAmber ? 'border-amber-500/35 shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_35px_rgba(245,158,11,0.15)]' : 'border-cyan-500/35 shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_35px_rgba(6,182,212,0.15)]'
        } bg-[#030919] overflow-hidden`}>
          
          {/* Top Chrome */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#051126] border-b border-white/10 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
              <span className="ml-2 text-slate-400 text-[11px] truncate max-w-xs sm:max-w-md">
                {resolvedEmbedUrl}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[10px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE APPLICATION
              </span>
            </div>
          </div>

          {/* Iframe Viewport */}
          <div className="relative w-full h-[750px] sm:h-[850px] lg:h-[920px] bg-black flex items-center justify-center">
            {iframeLoading && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#020717]/95 backdrop-blur-sm gap-3">
                <Loader2 className={`w-8 h-8 ${isAmber ? 'text-amber-400' : 'text-cyan-400'} animate-spin`} />
                <p className={`text-xs font-mono ${isAmber ? 'text-amber-300' : 'text-cyan-300'} tracking-wider uppercase`}>Connecting to live environment...</p>
              </div>
            )}
            <iframe
              key={iframeKey}
              src={resolvedEmbedUrl}
              title={`${productTitle} Live Interactive Sandbox`}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              loading="lazy"
              onLoad={() => setIframeLoading(false)}
            />
          </div>

        </div>

      </div>
    </section>
  );
};
