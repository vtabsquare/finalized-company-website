import React from 'react';
import { Product } from '../types';
import { ScrollReveal } from './animations/ScrollReveal';
import { CatalogueGrid } from './CatalogueGrid';

interface BiDashboardsSectionProps {
  onSelectProduct: (product: Product) => void;
  onScheduleDemo: (productTitle?: string) => void;
  isLightMode?: boolean;
  products: Product[];
  loading: boolean;
}

export const BiDashboardsSection: React.FC<BiDashboardsSectionProps> = ({
  onSelectProduct, onScheduleDemo, isLightMode = false, products, loading,
}) => (
  <section
    id="bi-dashboards-section"
    className={`py-24 relative overflow-hidden transition-colors duration-300 border-t ${
      isLightMode ? 'bg-gradient-to-b from-white via-slate-50 to-blue-50/30 text-slate-900 border-slate-200' : 'bg-[#030712]/85 text-white border-white/10'
    }`}
  >
    <div className="absolute top-1/4 left-[-10%] w-[500px] h-[500px] rounded-full bg-blue-600/10 blur-[130px] pointer-events-none" />
    <div className="absolute bottom-10 right-[-5%] w-[600px] h-[600px] rounded-full bg-cyan-500/10 blur-[140px] pointer-events-none" />

    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
      <ScrollReveal animation="fade-up">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
          <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight">
            Reporting <span className={isLightMode ? 'text-blue-700' : 'hero-gradient-text'}>&amp; Analytics</span>
          </h2>
          <p className={`text-base sm:text-lg leading-relaxed ${isLightMode ? 'text-slate-600' : 'text-slate-300'}`}>
            Explore dashboards by business area. See how teams can track performance, spot changes and decide where to act.
          </p>
        </div>
      </ScrollReveal>

      {loading ? (
        <p className="py-20 text-center text-slate-400" role="status">Loading dashboards…</p>
      ) : (
        <CatalogueGrid
          products={products.filter(product => product.id !== 'ai-reporting-platform' && (product.category || '').toLowerCase().includes('bi dashboard'))}
          groupOf={product => product.subcategory || 'Other'}
          noun="dashboards"
          isLightMode={isLightMode}
          onSelectProduct={onSelectProduct}
          onScheduleDemo={onScheduleDemo}
        />
      )}
    </div>
  </section>
);
