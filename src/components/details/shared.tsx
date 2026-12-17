import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ExternalLink, LucideIcon, Moon, MousePointerClick, PiggyBank, Sun, User, X } from 'lucide-react';
import { Product } from '../../types';
import { ProductStory, Shot } from '../../data/productStories';
import { iconsFor } from '../../utils/featureIcon';
import { getValidImageUrl, handleImageError } from '../../utils/imageFallback';
import { isVtab365DemoUrl, Vtab365EmbedTheme, withVtab365EmbedTheme } from '../../utils/vtab365Theme';

/** Everything both page designs need. */
export interface DetailProps {
  product: Product;
  story: ProductStory;
  videoUrl: string;
  demoVideoUrl: string;
  demoUrl: string;
  onBookDemo: () => void;
  goTo: (id: string) => void;
}

export const shotSrc = (shot: Shot, product: Product) => getValidImageUrl(shot.src, product.category, product.title, product.id);
export const shotError = (product: Product) => handleImageError(product.category, product.title, product.id);
export const shotNote = (shot: Shot) => `${shot.note}${shot.sample ? ' (sample view with example figures)' : ''}`;

export const BookButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button type="button" className="ps-btn" onClick={onClick}>Book a Demo <ArrowUpRight aria-hidden="true" /></button>
);

export const Heading: React.FC<{ icon: LucideIcon; children: React.ReactNode; note?: string }> = ({ icon: Icon, children, note }) => (
  <div className="ps-heading">
    <span className="ps-icon"><Icon aria-hidden="true" /></span>
    <div><h2>{children}</h2>{note && <p>{note}</p>}</div>
  </div>
);

export const Features: React.FC<{ items: ProductStory['features'] }> = ({ items }) => {
  const icons = iconsFor(items);
  return (
    <ul className="ps-features">
      {items.map((feature, index) => {
        const Icon = icons[index];
        return (
          <li key={feature.title} className="fx-card ps-card">
            <span className="ps-icon"><Icon aria-hidden="true" /></span>
            <div><h3>{feature.title}</h3>{feature.text && <p>{feature.text}</p>}</div>
          </li>
        );
      })}
    </ul>
  );
};

export const People: React.FC<{ story: ProductStory; title: string }> = ({ story, title }) => (
  <div className="fx-card ps-card ps-people">
    <h3>{title}</h3>
    <ul>
      {story.daily.map(person => (
        <li key={person.who}>
          <span className="ps-icon"><User aria-hidden="true" /></span>
          <p><b>{person.who}</b> {person.text.charAt(0).toLowerCase() + person.text.slice(1)}</p>
        </li>
      ))}
    </ul>
  </div>
);

export const Savings: React.FC<{ story: ProductStory }> = ({ story }) => {
  const icons = iconsFor(story.savings);
  return (
    <div className="fx-card ps-save">
      <h3><PiggyBank aria-hidden="true" /> Where It Saves Time and Money</h3>
      <ul>
        {story.savings.map((item, index) => {
          const Icon = icons[index];
          return <li key={item.title}><Icon aria-hidden="true" /><p><b>{item.title}</b> {item.text}</p></li>;
        })}
      </ul>
    </div>
  );
};

/** A picture or video shown large, over the page. */
export const Enlarged: React.FC<{ label: string; onClose: () => void; children: React.ReactNode }> = ({ label, onClose, children }) => {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="ps-zoom" aria-label={label} onClose={onClose} onClick={() => ref.current?.close()}>
      {children}
      <button type="button" aria-label="Close"><X aria-hidden="true" /></button>
    </dialog>
  );
};

/** True while the element is on screen (or within `margin` of it). */
export function useInView(ref: React.RefObject<Element | null>, margin = '0px') {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: margin });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, margin]);
  return inView;
}

export const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const LiveDemo: React.FC<{ title: string; url: string; picture: string; onImageError: React.ReactEventHandler<HTMLImageElement> }> = ({ title, url, picture, onImageError }) => {
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, '500px');
  const [started, setStarted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [inUse, setInUse] = useState(false);
  const [embedTheme, setEmbedTheme] = useState<Vtab365EmbedTheme>('dark');
  const [iframeKey, setIframeKey] = useState(0);

  const showThemeToggle = isVtab365DemoUrl(url);
  const resolvedUrl = showThemeToggle ? withVtab365EmbedTheme(url, embedTheme) : url;

  const switchTheme = (next: Vtab365EmbedTheme) => {
    if (embedTheme === next) return;
    setEmbedTheme(next);
    setStarted(true);
    setLoaded(false);
    setIframeKey(k => k + 1);
  };

  // Started early, because a sleeping demo can need a minute. On a phone it waits for a tap.
  useEffect(() => {
    if (near && window.matchMedia('(min-width: 721px)').matches) setStarted(true);
  }, [near]);

  return (
    <div className="ps-window" ref={box}>
      <div className="ps-window-bar">
        <i /><i /><i />
        <b>{title}</b>
        <span className="ps-live" data-on={loaded}>{loaded ? 'Live' : started ? 'Starting' : 'Ready'}</span>
        <div className="ps-window-actions">
          {showThemeToggle && (
            <div className="ps-theme-switch" role="group" aria-label="Workspace theme">
              <button
                type="button"
                data-theme="light"
                data-active={embedTheme === 'light'}
                aria-pressed={embedTheme === 'light'}
                onClick={() => switchTheme('light')}
                title="Switch embedded workspace to Light theme"
              >
                <Sun aria-hidden="true" />
                <span>Light</span>
              </button>
              <button
                type="button"
                data-theme="dark"
                data-active={embedTheme === 'dark'}
                aria-pressed={embedTheme === 'dark'}
                onClick={() => switchTheme('dark')}
                title="Switch embedded workspace to Dark theme"
              >
                <Moon aria-hidden="true" />
                <span>Dark</span>
              </button>
            </div>
          )}
          <a href={resolvedUrl} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" /> <span>Open Full Screen</span></a>
        </div>
      </div>
      <div className="ps-stage" data-view="demo">
        {started && <iframe key={iframeKey} src={resolvedUrl} title={`${title} live demo`} className="ps-frame" allow="fullscreen" tabIndex={inUse ? 0 : -1} onLoad={() => setLoaded(true)} />}
        {/* The cover lets visitors scroll past the demo without getting caught inside it. */}
        {!inUse && (
          <button type="button" className="ps-start" data-clear={loaded} onClick={() => { setStarted(true); setInUse(true); }}>
            {!loaded && <img src={picture} alt="" onError={onImageError} />}
            <span><MousePointerClick aria-hidden="true" /> Use the Live Demo</span>
          </button>
        )}
        {inUse && !loaded && <p className="ps-wait" role="status">Starting the demo. This can take up to a minute.</p>}
      </div>
    </div>
  );
};
