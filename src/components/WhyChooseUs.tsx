import React from 'react';
import { Sparkles, ShieldCheck, Building2, Trophy, MousePointerClick, Target } from 'lucide-react';
import { ACHIEVEMENTS, REASONS, WHO_WE_ARE } from '../data/contentData';
import { ScrollReveal } from './animations/ScrollReveal';

interface WhyItem {
  icon: string;
  title: string;
  description: string;
  achievements?: typeof ACHIEVEMENTS;
}

const ITEMS: WhyItem[] = [
  { icon: 'Building', title: 'Who We Are', description: WHO_WE_ARE },
  { icon: 'Trophy', title: 'What We Have Built', description: 'Counted from the work you can open on this website.', achievements: ACHIEVEMENTS },
  ...REASONS.map((reason, index) => ({ ...reason, icon: ['Demo', 'Target', 'Check'][index] })),
];

interface WhyChooseUsProps {
  isLightMode?: boolean;
}

export const WhyChooseUs: React.FC<WhyChooseUsProps> = ({ isLightMode = false }) => {
  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case 'Building':
        return <Building2 className="w-6 h-6" />;
      case 'Trophy':
        return <Trophy className="w-6 h-6" />;
      case 'Demo':
        return <MousePointerClick className="w-6 h-6" />;
      case 'Target':
        return <Target className="w-6 h-6" />;
      case 'Check':
        return <ShieldCheck className="w-6 h-6" />;
      default:
        return <Sparkles className="w-6 h-6" />;
    }
  };

  const getBentoClasses = (idx: number) => {
    switch (idx) {
      case 0:
        return 'md:col-span-2 md:row-span-1 h-full';
      case 1:
        return 'md:col-span-1 md:row-span-2 h-full';
      case 4:
        return 'md:col-span-3 h-full';
      default:
        return 'md:col-span-1 h-full';
    }
  };

  return (
    <section className={`py-24 lg:py-32 relative overflow-hidden transition-colors duration-300 border-t ${isLightMode ? 'bg-slate-50 border-slate-200' : 'bg-[#030712]/85 border-white/5'}`}>
      {/* Background Ambience */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-[1400px] mx-auto px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <ScrollReveal animation="fade-up">
          <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
            <h2 className={`text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight ${isLightMode ? 'text-slate-900' : 'text-white'}`}>
              Why Choose <span className="hero-gradient-text">VTAB Square</span>
            </h2>

            <p className={`text-base sm:text-lg leading-relaxed max-w-2xl mx-auto font-medium ${isLightMode ? 'text-slate-600' : 'text-slate-400'}`}>
              Who we are, what we have built, and how we work with you.
            </p>
          </div>
        </ScrollReveal>

        {/* Asymmetric Bento Box Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6 auto-rows-auto md:auto-rows-[minmax(220px,auto)] mb-4 lg:mb-6">
          
          {ITEMS.map((item, idx) => (
            <ScrollReveal key={idx} animation="fade-up" delay={0.05 * idx} className={getBentoClasses(idx)}>
              <div
                className={`fx-card group relative overflow-hidden rounded-3xl border backdrop-blur-2xl p-5 sm:p-8 shadow-2xl h-full w-full flex ${
                  idx === 0 ? `flex-col sm:flex-row items-start sm:items-center gap-6 ${isLightMode ? 'bg-gradient-to-br from-blue-50 to-white hover:border-blue-300 border-slate-200 shadow-sm' : 'bg-gradient-to-br from-blue-900/20 to-black/40 hover:border-blue-500/30 border-white/5'}` :
                  idx === 1 ? `flex-col justify-between ${isLightMode ? 'bg-gradient-to-b from-emerald-50 to-white hover:border-emerald-300 border-slate-200 shadow-sm' : 'bg-gradient-to-b from-emerald-900/20 to-black/40 hover:border-blue-500/30 border-white/5'}` :
                  idx === 4 ? `flex-col sm:flex-row items-start sm:items-center gap-6 ${isLightMode ? 'bg-gradient-to-tr from-purple-50 to-white hover:border-purple-300 border-slate-200 shadow-sm' : 'bg-gradient-to-tr from-purple-900/20 to-black/40 hover:border-blue-500/30 border-white/5'}` :
                  idx === 5 ? `flex-col sm:flex-row-reverse items-start sm:items-center gap-6 ${isLightMode ? 'bg-gradient-to-bl from-rose-50 to-white hover:border-rose-300 border-slate-200 shadow-sm' : 'bg-gradient-to-bl from-rose-900/20 to-black/40 hover:border-blue-500/30 border-white/5'}` :
                  `flex-col ${isLightMode ? 'bg-white hover:border-slate-300 border-slate-200 shadow-sm' : 'bg-black/40 hover:border-blue-500/30 border-white/5'}`
                }`}
              >
                {/* Subtle hover gradient follow */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/[0.05] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <div className={`shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3 ${
                  idx === 0 ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/25 sm:mr-2' :
                  idx === 1 ? (isLightMode ? 'bg-emerald-100 text-emerald-600 border border-emerald-200 mb-6' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-6') :
                  idx === 2 ? (isLightMode ? 'bg-amber-100 text-amber-600 border border-amber-200 mb-6' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20 mb-6') :
                  idx === 3 ? (isLightMode ? 'bg-cyan-100 text-cyan-600 border border-cyan-200 mb-6' : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 mb-6') :
                  idx === 4 ? (isLightMode ? 'bg-purple-100 text-purple-600 border border-purple-200' : 'bg-purple-500/10 text-purple-400 border border-purple-500/20') :
                  (isLightMode ? 'bg-rose-100 text-rose-600 border border-rose-200 sm:ml-2' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20 sm:ml-2')
                }`}>
                  {renderIcon(item.icon)}
                </div>

                <div className="relative z-10 flex-1">
                  <h3 className={`text-xl lg:text-2xl font-bold mb-3 tracking-tight ${isLightMode ? 'text-slate-900' : 'text-white'}`}>
                    {item.title}
                  </h3>
                  <p className={`text-sm lg:text-base leading-relaxed font-medium ${isLightMode ? 'text-slate-600' : 'text-slate-400'}`}>
                    {item.description}
                  </p>
                  {item.achievements && (
                    <ul className="mt-6 space-y-5">
                      {item.achievements.map((achievement) => (
                        <li key={achievement.label} className="flex items-center gap-4">
                          <span className={`w-12 shrink-0 text-6xl font-extrabold tracking-tight ${isLightMode ? 'text-emerald-600' : 'text-emerald-400'}`}>
                            {achievement.value}
                          </span>
                          <span className={`text-sm lg:text-base leading-snug font-medium ${isLightMode ? 'text-slate-700' : 'text-slate-300'}`}>
                            {achievement.label}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Decorative background element for the tall card (achievements) */}
                {idx === 1 && (
                  <div className="absolute -bottom-10 -right-10 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity duration-700 pointer-events-none">
                    <ShieldCheck className="w-64 h-64" />
                  </div>
                )}
                {/* Decorative background element for the first card */}
                {idx === 0 && (
                  <div className="absolute top-1/2 -translate-y-1/2 right-10 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity duration-700 pointer-events-none">
                    <Sparkles className="w-48 h-48" />
                  </div>
                )}
              </div>
            </ScrollReveal>
          ))}

        </div>

      </div>
    </section>
  );
};
