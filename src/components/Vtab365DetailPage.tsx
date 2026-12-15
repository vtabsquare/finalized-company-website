import React, { useEffect } from 'react';
import { ArrowLeft, Sparkles, ShieldCheck } from 'lucide-react';
import { LiveApplicationSandbox } from './LiveApplicationSandbox';

interface Vtab365DetailPageProps {
  onBack: () => void;
  onScheduleDemo: (interestArea?: string) => void;
  embedUrl?: string;
  isLightMode?: boolean;
}

export function getVtab365DemoUrl(customUrl?: string): string {
  if (customUrl) return customUrl;
  const envUrl = (import.meta as any).env?.VITE_VTAB365_EMBED_URL;
  if (envUrl) return envUrl;
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://127.0.0.1:8003/demo?theme=dark';
    }
  }
  return 'https://vtab360.vtabsquare.com/demo?theme=dark';
}

export const Vtab365DetailPage: React.FC<Vtab365DetailPageProps> = ({
  onBack,
  onScheduleDemo,
  embedUrl,
  isLightMode = false,
}) => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.title = 'Vtab 365 Office Suite | Live Unified Application Launcher';
  }, []);

  const resolvedUrl = getVtab365DemoUrl(embedUrl);

  return (
    <div className="min-h-screen bg-[#020716] text-slate-100 font-sans">
      <nav className="sticky top-0 z-40 backdrop-blur-xl bg-[#030712]/85 border-b border-white/10 py-3 px-4 sm:px-8">
        <div className="max-w-[1520px] mx-auto flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Website</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Pilot Session: demo@vtaboffice365.com</span>
          </div>

          <button
            type="button"
            onClick={() => onScheduleDemo('Vtab 365 Office Suite')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Request Enterprise Access</span>
          </button>
        </div>
      </nav>

      <LiveApplicationSandbox
        embedUrl={resolvedUrl}
        productTitle="Vtab 365 Office Suite"
        subtitle="Pre-authenticated Pilot Workspace (demo@vtaboffice365.com). Click any integrated application below—such as Reporting Tool, FaceAuth / OfficeHub 360, Postgres to SQL Server, or Qlik to Power BI—to open its interactive showcase directly."
        themeColor="blue"
        isLightMode={isLightMode}
      />
    </div>
  );
};
