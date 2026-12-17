import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Product } from '../types';
import { getValidImageUrl, handleImageError } from '../utils/imageFallback';
import { ServiceIcon } from './ServiceIcon';

interface ProductCardProps {
  product: Product;
  label: string;
  isLightMode?: boolean;
  onSelect: (product: Product) => void;
  onScheduleDemo: (interest?: string) => void;
}

/** Card used for both products and dashboards. */
export const ProductCard: React.FC<ProductCardProps> = ({ product, label, isLightMode = false, onSelect, onScheduleDemo }) => (
  <article
    className={`fx-card h-full rounded-2xl shadow-2xl flex flex-col group relative overflow-hidden border ${
      isLightMode
        ? 'bg-white/95 border-slate-200/90 hover:border-blue-500/80 shadow-slate-200/60'
        : 'bg-[#060D1E]/90 border-white/10 hover:border-cyan-500/50 shadow-black/60'
    }`}
  >
    <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20" />

    <div className="relative h-52 w-full overflow-hidden shrink-0 bg-[#02040a]">
      <img
        src={getValidImageUrl(product.imageUrl, product.category, product.title, product.id)}
        onError={handleImageError(product.category, product.title, product.id)}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-top group-hover:scale-110 transition-transform duration-700 opacity-90 group-hover:opacity-100"
      />
      <div className={`absolute inset-0 bg-gradient-to-t via-transparent to-transparent ${isLightMode ? 'from-black/40' : 'from-[#060D1E]'}`} />
    </div>

    <div className="p-5 sm:p-6 flex-1 flex flex-col relative z-10">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className={`p-2 rounded-lg border shadow-sm ${isLightMode ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-black/50 border-white/10 text-cyan-400'}`}>
          <ServiceIcon service={product.category} className="w-5 h-5" />
        </div>
        {product.impactMetric && (
          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 border ${
            isLightMode ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-black/50 text-cyan-300 border-cyan-500/30'
          }`}>
            <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
            {product.impactMetric}
          </span>
        )}
      </div>

      <span className={`text-xs font-bold mb-1.5 ${isLightMode ? 'text-blue-700' : 'text-cyan-400'}`}>{label}</span>
      <h3 className={`text-xl font-black transition-colors mb-2 ${isLightMode ? 'text-slate-900 group-hover:text-blue-700' : 'text-white group-hover:text-cyan-300'}`}>
        {product.title}
      </h3>
      <p className={`text-sm leading-relaxed mb-5 ${isLightMode ? 'text-slate-600' : 'text-slate-300'}`}>{product.shortDescription}</p>

      <div className={`mt-auto pt-4 border-t flex items-center justify-between gap-2 ${isLightMode ? 'border-slate-200' : 'border-white/10'}`}>
        <button
          type="button"
          onClick={() => onSelect(product)}
          className={`text-sm font-extrabold min-h-10 flex items-center gap-1.5 transition-colors cursor-pointer group/btn ${isLightMode ? 'text-blue-700 hover:text-blue-900' : 'text-cyan-400 hover:text-cyan-300'}`}
          aria-label={`See details of ${product.title}`}
          id={`view-details-${product.id}`}
        >
          <span>See Details</span>
          <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1.5 transition-transform" />
        </button>
        <button
          type="button"
          onClick={() => onScheduleDemo(product.title)}
          className="px-4 min-h-10 text-sm font-bold text-white bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:via-blue-500 hover:to-indigo-500 rounded-lg transition-all cursor-pointer shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 hover:scale-105"
          id={`demo-${product.id}`}
        >
          Book a Demo
        </button>
      </div>
    </div>
  </article>
);
