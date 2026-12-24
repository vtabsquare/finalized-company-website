import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Product } from '../types';
import { getValidImageUrl, handleImageError } from '../utils/imageFallback';
import { ServiceIcon } from './ServiceIcon';
import '../styles/catalogue-card.css';

interface ProductCardProps {
  product: Product;
  label: string;
  isLightMode?: boolean;
  onSelect: (product: Product) => void;
  onScheduleDemo: (interest?: string) => void;
}

/** Shared by the Accelerators and Reporting & Analytics catalogues. */
export const ProductCard: React.FC<ProductCardProps> = ({ product, label, isLightMode = false, onSelect, onScheduleDemo }) => (
  <article className="fx-card vt-catalogue-card" data-light={isLightMode}>
    <div className="vt-card-cover">
      <img
        src={getValidImageUrl(product.imageUrl, product.category, product.title, product.id)}
        onError={handleImageError(product.category, product.title, product.id)}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
      />
    </div>
    <div className="vt-card-content">
      <div className="vt-card-meta">
        <span className="vt-card-category">
          <ServiceIcon service={product.category} className="size-4 shrink-0" />
          {label}
        </span>
        {product.impactMetric && (
          <span className="vt-card-impact">
            <Sparkles size={12} aria-hidden="true" />
            {product.impactMetric}
          </span>
        )}
      </div>
      <h3>{product.title}</h3>
      <p>{product.shortDescription}</p>
      <div className="vt-card-actions">
        <button
          type="button"
          onClick={() => onSelect(product)}
          aria-label={`See details of ${product.title}`}
          id={`view-details-${product.id}`}
        >
          See Details <ArrowRight size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onScheduleDemo(product.title)}
          aria-label={`Book a Demo for ${product.title}`}
          id={`demo-${product.id}`}
        >
          Book a Demo
        </button>
      </div>
    </div>
  </article>
);
