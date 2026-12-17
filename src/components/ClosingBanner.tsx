import React from 'react';
import { Calendar, ArrowRight, ExternalLink, Sparkles } from 'lucide-react';
import { ScrollReveal } from './animations/ScrollReveal';

interface ClosingBannerProps {
  onScheduleDemo: (interest?: string) => void;
  isLightMode?: boolean;
}

const SALES_INTELLIGENCE_URL = 'https://sales.vtabsquare.com';

export const ClosingBanner: React.FC<ClosingBannerProps> = ({
  onScheduleDemo,
  isLightMode = false
}) => {
  const openSalesIntelligence = () => {
    window.open(SALES_INTELLIGENCE_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <section className={`py-24 relative overflow-hidden transition-colors duration-300 border-t ${isLightMode ? 'bg-gradient-to-b from-slate-50 via-white to-slate-50 border-slate-200' : 'bg-gradient-to-b from-slate-950/90 via-slate-900/70 to-slate-950/90 border-slate-800'}`}>
        <div className="glow-orb-blue top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-50" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-8">
          <ScrollReveal animation="fade-up" delay={0.2}>
            <h2 className={`text-4xl sm:text-6xl font-bold tracking-tight leading-tight ${isLightMode ? 'text-slate-900' : 'text-white'}`}>
              How Can We Support <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-300 to-purple-400">Your Business?</span>
            </h2>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={0.3}>
            <p className={`text-base sm:text-lg max-w-2xl mx-auto font-normal leading-relaxed ${isLightMode ? 'text-slate-600' : 'text-slate-400'}`}>
              Describe the report, system or task that is slowing you down. We will show you what we have built before and talk through what would suit you.
            </p>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={0.4}>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <button
                type="button"
                onClick={openSalesIntelligence}
                className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:via-indigo-500 hover:to-cyan-400 text-white font-semibold rounded-xl shadow-xl shadow-blue-900/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                id="open-sales-intelligence-btn"
              >
                <Sparkles className="w-5 h-5" />
                <span className="text-base">Try AI Sales Intelligence</span>
                <ExternalLink className="w-4 h-4 ml-1" />
              </button>

              <button
                type="button"
                onClick={() => onScheduleDemo('General Inquiry')}
                className={`w-full sm:w-auto px-8 py-4 font-semibold rounded-xl border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  isLightMode
                    ? 'bg-white border-slate-300 text-slate-900 hover:border-blue-400 hover:text-blue-700'
                    : 'bg-white/[0.04] border-white/15 text-white hover:bg-white/[0.08] hover:border-cyan-400/40'
                }`}
                id="closing-book-demo-btn"
              >
                <Calendar className="w-5 h-5" />
                <span className="text-base">Talk to Our Team</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
};
