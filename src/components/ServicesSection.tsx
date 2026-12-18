import { guideLinks } from '../data/seoGuides.mjs';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Product } from '../types';
import { SERVICES } from '../data/services';
import { serviceLinks } from '../data/seoServices.mjs';
import { getValidImageUrl, handleImageError } from '../utils/imageFallback';
import { ScrollReveal } from './animations/ScrollReveal';
import { ServiceIcon } from './ServiceIcon';

interface ServicesSectionProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onScheduleDemo: (interest?: string) => void;
}

const STEP = 360 / SERVICES.length;
const ROTATE_EVERY_MS = 6000;

/** The five services orbit the company logo. The chosen one turns to face its details. */
export const ServicesSection: React.FC<ServicesSectionProps> = ({ products, onSelectProduct, onScheduleDemo }) => {
  // Each service's position on the ring, in steps. Never wrapped, so the ring turns smoothly.
  const [turn, setTurn] = useState(0);
  const [isAutomatic, setIsAutomatic] = useState(true);
  const [isInView, setIsInView] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  const count = SERVICES.length;
  const activeIndex = ((turn % count) + count) % count;
  const service = SERVICES[activeIndex];

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting), { threshold: 0.3 });
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  // Turns by itself until the visitor takes over.
  useEffect(() => {
    if (!isAutomatic || !isInView || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(() => setTurn(value => value + 1), ROTATE_EVERY_MS);
    return () => clearTimeout(timer);
  }, [turn, isAutomatic, isInView]);

  const choose = (index: number) => {
    setIsAutomatic(false);
    let distance = (index - activeIndex + count) % count;
    if (distance > count / 2) distance -= count;
    setTurn(turn + distance);
  };

  const examples = service.productIds
    .map(id => products.find(product => product.id === id))
    .filter((product): product is Product => Boolean(product));

  return (
    <section
      id="services"
      ref={sectionRef}
      className="svc"
      onPointerDown={() => setIsAutomatic(false)}
      onFocus={() => setIsAutomatic(false)}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <ScrollReveal animation="fade-up">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight">
              Our Expertise. <span className="hero-gradient-text">Your Advantage.</span>
            </h2>
            <p className="svc-muted text-base sm:text-lg">
              Five services, from data migration and Power BI reporting to QA testing and root-cause analysis. Choose one to see what it includes.
            </p>
          </div>
        </ScrollReveal>

        <div className="svc-layout">
          <div className="svc-orbit" role="group" aria-label="Choose a service">
            <span className="svc-ring svc-ring-outer" aria-hidden="true" />
            <span className="svc-ring svc-ring-track" aria-hidden="true" />
            <span className="svc-ring svc-ring-inner" aria-hidden="true" />
            <span className="svc-sweep" aria-hidden="true" />
            <span className="svc-beam" aria-hidden="true" />
            <div className="svc-core" aria-hidden="true"><img src="/logo.png" alt="" /></div>

            {SERVICES.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className="svc-node"
                aria-pressed={index === activeIndex}
                aria-label={item.name}
                style={{ '--angle': `${(index - turn) * STEP}deg` } as React.CSSProperties}
                onClick={() => choose(index)}
              >
                <span className="svc-node-icon"><ServiceIcon service={item.id} /></span>
                <span className="svc-node-label">{item.shortName}</span>
              </button>
            ))}
          </div>

          <div className="svc-panel">
            <div key={service.id} className="svc-panel-body">
              <h3>{service.name}</h3>
              <p className="svc-summary">{service.summary}</p>
              <ul className="svc-checks">
                {service.includes.map(item => (
                  <li key={item}><Check aria-hidden="true" />{item}</li>
                ))}
              </ul>

              {examples.length > 0 && (
                <ul className="svc-work" aria-label="Examples of our work">
                  {examples.map(product => (
                    <li key={product.id}>
                      <button type="button" onClick={() => onSelectProduct(product)}>
                        <img
                          src={getValidImageUrl(product.imageUrl, product.category, product.title, product.id)}
                          onError={handleImageError(product.category, product.title, product.id)}
                          alt=""
                          referrerPolicy="no-referrer"
                        />
                        <span>{product.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="svc-actions">
                <button type="button" className="hero-btn-primary" onClick={() => onScheduleDemo(service.name)}>
                  <span className="relative z-10">Ask About This Service</span>
                  <ArrowRight className="relative z-10 w-4 h-4" aria-hidden="true" />
                </button>
                {service.link && <a href={service.link.href}>{service.link.label}</a>}
              </div>
            </div>
          </div>
        </div>
        <section aria-labelledby="service-guide-heading" className="mt-12">
          <h2 id="service-guide-heading" className="text-2xl sm:text-3xl font-bold mb-5">Explore Our Consulting & Engineering Services</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {serviceLinks.map(link => <a key={link.href} href={link.href} className="group rounded-xl border border-slate-500/25 p-5 hover:border-cyan-400/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 transition-colors">
              <h3 className="font-bold text-base flex items-start justify-between gap-2">{link.label}<ArrowRight className="w-4 h-4 shrink-0 text-cyan-500 group-hover:translate-x-1 transition-transform" aria-hidden="true" /></h3>
              <p className="svc-muted text-sm mt-2 leading-relaxed">{link.description}</p>
            </a>)}
          </div>
        </section>
        <section aria-labelledby="technical-insights-heading" className="mt-10">
          <h2 id="technical-insights-heading" className="text-2xl font-bold mb-4"><a href="/insights/" className="hover:text-cyan-400">Technical insights</a></h2>
          <div className="grid sm:grid-cols-2 gap-4">{guideLinks.map(link => <a key={link.href} href={link.href} className="rounded-xl p-4 border border-slate-500/25 hover:border-cyan-400/70"><h3 className="font-semibold">{link.label}</h3><p className="svc-muted text-sm mt-2">{link.description}</p></a>)}</div>
        </section>
      </div>
    </section>
  );
};
