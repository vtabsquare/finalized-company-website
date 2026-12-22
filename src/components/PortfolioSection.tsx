import React from 'react';
import { Sparkles } from 'lucide-react';
import { Product } from '../types';
import { serviceOrder } from '../data/services';
import { ScrollReveal } from './animations/ScrollReveal';
import { ProductSlideshow } from './ProductSlideshow';
import { CatalogueGrid } from './CatalogueGrid';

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
