import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Product } from '../types';
import { ProductCard } from './ProductCard';
import { ScrollReveal } from './animations/ScrollReveal';

interface CatalogueGridProps {
  products: Product[];
  /** The value products are grouped and labelled by. */
  groupOf: (product: Product) => string;
  noun: string;
  isLightMode?: boolean;
  onSelectProduct: (product: Product) => void;
  onScheduleDemo: (interest?: string) => void;
}

/** Filter bar, search and cards, shared by the portfolio and the dashboards. */
export const CatalogueGrid: React.FC<CatalogueGridProps> = ({
  products, groupOf, noun, isLightMode = false, onSelectProduct, onScheduleDemo,
}) => {
  const [group, setGroup] = useState('All');
  const [query, setQuery] = useState('');

  const groups: string[] = ['All', ...new Set<string>(products.map(groupOf))];

  // Other parts of the site (the menu, the assistant) can ask for one group, e.g. "AI Agents".
  useEffect(() => {
    const onFilter = (e: Event) => {
      const wanted = String((e as CustomEvent).detail || '').toLowerCase();
      const match = groups.find(g => g.toLowerCase() === wanted);
      if (match) { setGroup(match); setQuery(''); }
    };
    window.addEventListener('vtab:catalogue-filter', onFilter);
    return () => window.removeEventListener('vtab:catalogue-filter', onFilter);
  }, [groups.join('|')]);
  const search = query.trim().toLowerCase();
  const visible = products.filter(product =>
    (group === 'All' || groupOf(product) === group) &&
    [product.title, product.shortDescription, groupOf(product)].some(text => text.toLowerCase().includes(search))
  );

  return (
    <>
      <ScrollReveal animation="fade-up">
        <div className={`p-3 mb-8 rounded-2xl border backdrop-blur-md flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
          isLightMode ? 'bg-white/80 border-slate-200 shadow-sm' : 'bg-slate-900/60 border-white/10 shadow-xl'
        }`}>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`Filter ${noun}`}>
            {groups.map(option => (
              <button
                key={option}
                type="button"
                aria-pressed={option === group}
                onClick={() => setGroup(option)}
                className={`px-4 min-h-10 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer border ${
                  option === group
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white border-transparent shadow-lg shadow-blue-600/30'
                    : isLightMode
                      ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                      : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                }`}
              >
                {option}
              </button>
            ))}
          </div>

          <label className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <span className="sr-only">Search {noun.charAt(0).toUpperCase()}{noun.slice(1)}</span>
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder={`Search ${noun.charAt(0).toUpperCase()}${noun.slice(1)}`}
              className={`w-full pl-10 pr-4 min-h-10 rounded-xl text-sm outline-none transition-all border ${
                isLightMode
                  ? 'bg-white border-slate-300 text-slate-900 placeholder-slate-500 focus:border-blue-600'
                  : 'bg-black/40 border-white/10 text-white placeholder-slate-400 focus:border-cyan-400/60'
              }`}
            />
          </label>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((product, index) => (
          <React.Fragment key={product.id}>
            <ScrollReveal animation="fade-up" delay={0.06 * (index % 3)} className="h-full">
              <ProductCard
                product={product}
                label={groupOf(product)}
                isLightMode={isLightMode}
                onSelect={onSelectProduct}
                onScheduleDemo={onScheduleDemo}
              />
            </ScrollReveal>
          </React.Fragment>
        ))}
      </div>

      {visible.length === 0 && (
        <div className={`text-center py-12 rounded-2xl border ${isLightMode ? 'border-slate-200 text-slate-600' : 'border-white/10 bg-slate-900/40 text-slate-300'}`}>
          <p>No {noun} match your search.</p>
          <button type="button" onClick={() => { setGroup('All'); setQuery(''); }} className="mt-3 text-sm font-semibold text-cyan-500 underline cursor-pointer">
            Show All {noun.charAt(0).toUpperCase()}{noun.slice(1)}
          </button>
        </div>
      )}
    </>
  );
};
