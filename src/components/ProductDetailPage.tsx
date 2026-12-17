import React from 'react';
import { ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import { Product } from '../types';
import { storyFor } from '../data/productStories';
import { getValidImageUrl, handleImageError } from '../utils/imageFallback';
import { ApplicationDetail } from './details/ApplicationDetail';
import { DashboardDetail } from './details/DashboardDetail';
import { BookButton } from './details/shared';

interface ProductDetailPageProps {
  product: Product;
  products: Product[];
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
  onScheduleDemo: (productTitle: string) => void;
}

const LEGACY_DEMO_URLS: Record<string, string> = {
  'vtab-meetscribe-ai': 'https://ai-meetscribewebsite-frontend.onrender.com/',
};

/**
 * The "See Details" page. Applications and Power BI dashboards each have their own design;
 * the bar at the top and the closing part are shared. Words and pictures: data/productStories.ts.
 */
export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ product, products, onBack, onSelectProduct, onScheduleDemo }) => {
  const story = storyFor(product);
  const saved = { ...(product.demoSnippet ?? {}), ...withoutEmpty(product.detailContent) } as Record<string, string | undefined>;
  const videoUrl = (story.showVideo === false ? '' : saved.videoUrl) || story.videoUrl || '';
  const demoVideoUrl = saved.demoVideoUrl || story.demoVideoUrl || '';
  const demoUrl = product.embedUrl || saved.embedUrl || story.demoUrl || LEGACY_DEMO_URLS[product.id] || '';
  const slidesUrl = story.showSlides === false ? '' : saved.pptUrl || '';

  const isDashboard = (item: Product) =>
    item.id !== 'ai-reporting-platform' &&
    (item.category || '').toLowerCase().includes('bi dashboard');
  const dashboard = isDashboard(product);
  const others = products
    .filter(item => item.id !== product.id && isDashboard(item) === dashboard)
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
    .slice(0, 4);

  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const bookDemo = () => onScheduleDemo(product.title);
  const hasSteps = story.steps.length > 0;
  const links = (dashboard
    ? [['ps-report', 'The Report', true], ['ps-demo', 'Live Report', Boolean(demoUrl)], ['ps-features', 'What It Shows', story.features.some(item => !item.shot)], ['ps-helps', 'Who Uses It', story.daily.length > 0], ['ps-steps', 'How We Build It', hasSteps]]
    : [['ps-demo', 'Live Demo', Boolean(demoUrl)], ['ps-how', 'How It Works', hasSteps || Boolean(demoVideoUrl)], ['ps-features', 'Features', story.features.length > 0], ['ps-helps', 'Who It Helps', story.daily.length > 0]]
  ).filter(([, , show]) => show) as [string, string, boolean][];

  const details = { product, story, videoUrl, demoVideoUrl, demoUrl, onBookDemo: bookDemo, goTo };

  return (
    <div className="ps" data-kind={dashboard ? 'dashboard' : 'application'} key={product.id}>
      <header className="ps-bar">
        <div className="ps-wrap">
          <button type="button" className="ps-back" onClick={onBack}><ArrowLeft aria-hidden="true" /> Back</button>
          <nav aria-label="On this page">
            {links.map(([id, label]) => <button key={id} type="button" onClick={() => goTo(id)}>{label}</button>)}
          </nav>
          <button type="button" className="ps-btn ps-btn-small" onClick={bookDemo}>Book a Demo</button>
        </div>
      </header>

      {dashboard ? <DashboardDetail {...details} /> : <ApplicationDetail {...details} />}

      <section className="ps-end">
        <div className="ps-wrap">
          <div className="ps-call">
            <div>
              <h2>{dashboard ? 'Want a Report Like This for Your Business?' : 'Would This Help Your Team?'}</h2>
              <p>{dashboard ? 'Tell us where your figures are kept today, and we will show you what is possible.' : `Tell us how you work today, and we will show you ${product.title}.`}</p>
            </div>
            <div className="ps-actions">
              <BookButton onClick={bookDemo} />
              {slidesUrl && <a className="ps-btn ps-btn-line" href={slidesUrl} target="_blank" rel="noopener noreferrer"><FileText aria-hidden="true" /> View the Presentation</a>}
            </div>
          </div>
          {others.length > 0 && (
            <>
              <div className="ps-more-head">
                <h2>{dashboard ? 'More Reports' : 'More Applications'}</h2>
                <button type="button" onClick={onBack}>All Products <ArrowRight aria-hidden="true" /></button>
              </div>
              <ul className="ps-others">
                {others.map(item => (
                  <li key={item.id}>
                    <button type="button" className="fx-card" onClick={() => onSelectProduct(item)}>
                      <img src={getValidImageUrl(item.imageUrl, item.category, item.title, item.id)} alt="" loading="lazy" onError={handleImageError(item.category, item.title, item.id)} />
                      <span>{item.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
    </div>
  );
};

/** Drop empty values so they do not hide a link saved elsewhere on the record. */
function withoutEmpty(record?: object): object {
  return Object.fromEntries(Object.entries(record ?? {}).filter(([, value]) => value));
}
