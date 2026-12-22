import React from 'react';
import { Sparkles, Workflow, ShieldCheck, Clock, Wallet, Server } from 'lucide-react';
import { Product } from '../types';
import { serviceOrder } from '../data/services';
import { ScrollReveal } from './animations/ScrollReveal';
import { ProductSlideshow } from './ProductSlideshow';
import { CatalogueGrid } from './CatalogueGrid';

const benefits = [
  { icon: Workflow, title: 'Process automation', text: 'Capture invoice details once and route each invoice to the right approver.' },
  { icon: ShieldCheck, title: 'Quality checks', text: 'Compare source and target totals to catch missing data before a migration goes live.' },
  { icon: Clock, title: 'Time savings', text: 'Reuse Power BI tests so analysts can investigate exceptions without rechecking every report.' },
  { icon: Wallet, title: 'OpEx savings', text: 'Schedule cloud jobs around demand to cut the cost of idle computing time.' },
  { icon: Server, title: 'CapEx savings', text: 'Use spare capacity on your existing platform to defer new server purchases.' },
];

interface PortfolioSectionProps {
  onSelectProduct: (product: Product) => void;
  onScheduleDemo: (productTitle?: string) => void;
  isLightMode?: boolean;
  products: Product[];
  loading: boolean;
}

export const PortfolioSection: React.FC<PortfolioSectionProps> = ({
  onSelectProduct, onScheduleDemo, isLightMode = false, products, loading,
}) => {
  // Dashboards have their own section below.
  const applications = products
    .filter(product => product.id === 'ai-reporting-platform' || !(product.category || '').toLowerCase().includes('bi dashboard'))
    .sort((a, b) => serviceOrder(a.category) - serviceOrder(b.category));

  return (
    <section
      id="ai-portfolio"
      className={`py-24 relative overflow-hidden transition-colors duration-300 ${
        isLightMode ? 'bg-gradient-to-b from-slate-50 via-blue-50/50 to-indigo-50/30 text-slate-900' : 'bg-slate-950/80 text-white'
      }`}
      style={{ overflowAnchor: 'none' }}
    >
      <div className="glow-orb-purple top-20 right-10 opacity-30" />
      <div className="glow-orb-blue bottom-10 left-10 opacity-30" />

      <ScrollReveal animation="fade-up">
        <div className="text-center max-w-3xl mx-auto mb-12 px-4 space-y-4 relative z-10">
          <h2 className={`text-4xl sm:text-6xl font-extrabold tracking-tight ${isLightMode ? 'text-slate-900' : 'text-white'}`}>
            <span className={isLightMode ? 'text-blue-700' : 'hero-gradient-text'}>Accelerators</span>
          </h2>
          <p className={`text-base sm:text-lg leading-relaxed ${isLightMode ? 'text-slate-600' : 'text-slate-300'}`}>
            Automate routine work, check data quality and save time with tools built for reporting, migration and everyday operations.
          </p>
        </div>
      </ScrollReveal>

      <div className="relative z-10 mb-16">
        {loading ? (
          <div className="min-h-[500px] flex flex-col items-center justify-center gap-4 text-cyan-400" role="status">
            <Sparkles className="w-8 h-8 animate-pulse" aria-hidden="true" />
            <span className="text-sm font-semibold">Loading accelerators…</span>
          </div>
        ) : (
          <ProductSlideshow products={products} onSelectProduct={onSelectProduct} onScheduleDemo={onScheduleDemo} isLightMode={isLightMode} />
        )}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <dl className={`mb-12 grid gap-x-6 gap-y-6 rounded-2xl border p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-5 ${isLightMode ? 'border-blue-100 bg-white/90' : 'border-cyan-200/15 bg-slate-900/70'}`}>
          {benefits.map(({ icon: Icon, title, text }) => (
            <div key={title} className="sm:last:col-span-2 xl:last:col-span-1">
              <dt className="flex items-center gap-2 text-base font-bold">
                <Icon aria-hidden="true" className={`size-5 shrink-0 ${isLightMode ? 'text-blue-700' : 'text-cyan-300'}`} />
                {title}
              </dt>
              <dd className={`mt-2 text-sm leading-relaxed ${isLightMode ? 'text-slate-600' : 'text-slate-300'}`}>{text}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div id="ai-portfolio-catalogue" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 scroll-mt-24">
        <CatalogueGrid
          products={applications}
          groupOf={product => product.category}
          noun="accelerators"
          isLightMode={isLightMode}
          onSelectProduct={onSelectProduct}
          onScheduleDemo={onScheduleDemo}
        />
      </div>
    </section>
  );
};
