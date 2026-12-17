import React, { useRef, useState } from 'react';
import { BarChart3, Expand, LayoutDashboard, MousePointerClick, Play, Plug, Route, Search, Users, Wrench } from 'lucide-react';
import { Shot } from '../../data/productStories';
import { ScrollReveal } from '../animations/ScrollReveal';
import { ServiceIcon } from '../ServiceIcon';
import { SmartVideo } from '../SmartVideo';
import { BookButton, DetailProps, Enlarged, Features, Heading, LiveDemo, People, Savings, shotError, shotNote, shotSrc } from './shared';

/** Power BI and its languages are how a report is built, not where its data comes from. */
const isBuildTool = (item: string) => /^(Power BI|DAX|Power Query)$/.test(item);

/** A Power BI report we have built: the report itself comes first, page by page. */
export const DashboardDetail: React.FC<DetailProps> = ({ product, story, videoUrl, demoUrl, onBookDemo, goTo }) => {
  const pages = [
    { title: story.hero.note || 'Overview', text: `${story.hero.alt}.`, shot: story.hero },
    ...story.features.flatMap(({ title, text, shot }) => (shot ? [{ title, text, shot }] : [])),
  ];
  const more = story.features.filter(feature => !feature.shot);

  return (
    <>
      <section className="db-head">
        <div className="ps-wrap">
          <div>
            <p className="ps-label fx-enter"><ServiceIcon service={product.category} /> Power BI Report{product.subcategory ? ` · ${product.subcategory}` : ''}</p>
            <h1 className="fx-enter" style={{ animationDelay: '.08s' }}>{product.title}</h1>
            <p className="ps-lead fx-enter" style={{ animationDelay: '.16s' }}>{story.about[0] ?? story.headline}</p>
          </div>
          <div className="db-side fx-enter" style={{ animationDelay: '.24s' }}>
            {story.madeFor.length > 0 && <p><Users aria-hidden="true" /><span><b>Made For</b> {story.madeFor.join(', ')}</span></p>}
            {story.worksWith.some(isBuildTool) && <p><Wrench aria-hidden="true" /><span><b>Built With</b> {story.worksWith.filter(isBuildTool).join(', ')}</span></p>}
            {story.worksWith.some(item => !isBuildTool(item)) && <p><Plug aria-hidden="true" /><span><b>Reads Data From</b> {story.worksWith.filter(item => !isBuildTool(item)).join(', ')}</span></p>}
            <div className="ps-actions">
              <BookButton onClick={onBookDemo} />
              {demoUrl ? (
                <button type="button" className="ps-btn ps-btn-line" onClick={() => goTo('ps-demo')}><MousePointerClick aria-hidden="true" /> Try Live Report</button>
              ) : (
                <button type="button" className="ps-btn ps-btn-line" onClick={() => goTo('ps-steps')}><Route aria-hidden="true" /> How We Build Yours</button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section id="ps-report" className="db-report" aria-label="Look inside the report">
        <div className="ps-wrap">
          <ReportViewer title={product.title} pages={pages} videoUrl={videoUrl} src={shot => shotSrc(shot, product)} onImageError={shotError(product)} />
        </div>
      </section>

      {demoUrl && (
        <section id="ps-demo">
          <div className="ps-wrap">
            <Heading icon={MousePointerClick} note="Interact directly with the live embedded report below.">Try the Live Report</Heading>
            <LiveDemo title={product.title} url={demoUrl} picture={shotSrc(story.hero, product)} onImageError={shotError(product)} />
          </div>
        </section>
      )}

      {more.length > 0 && (
        <section id="ps-features">
          <div className="ps-wrap">
            <Heading icon={BarChart3}>What Else It Shows You</Heading>
            <ScrollReveal><Features items={more} /></ScrollReveal>
          </div>
        </section>
      )}

      {story.daily.length > 0 && (
        <section id="ps-helps" className="ps-band">
          <div className="ps-wrap">
            <Heading icon={Users}>Who Uses It and What They Gain</Heading>
            <ScrollReveal><div className="ps-pair"><People story={story} title="On a Normal Working Day" /><Savings story={story} /></div></ScrollReveal>
          </div>
        </section>
      )}

      {story.steps.length > 0 && (
        <section id="ps-steps">
          <div className="ps-wrap">
            <Heading icon={Route}>How We Build Yours</Heading>
            <ol className="db-steps">
              {story.steps.map(step => <li key={step.title}><h3>{step.title}</h3><p>{step.text}</p></li>)}
            </ol>
          </div>
        </section>
      )}
    </>
  );
};

interface ReportViewerProps {
  title: string;
  pages: { title: string; text: string; shot: Shot }[];
  videoUrl: string;
  src: (shot: Shot) => string;
  onImageError: React.ReactEventHandler<HTMLImageElement>;
}

/** Laid out like a report window: pages on the left, the open page beside them. */
const ReportViewer: React.FC<ReportViewerProps> = ({ title, pages, videoUrl, src, onImageError }) => {
  const [open, setOpen] = useState<number | 'video'>(0);
  const [zoomed, setZoomed] = useState(false);
  const lens = useRef<HTMLSpanElement>(null);
  const page = open === 'video' ? undefined : pages[open];

  const moveLens = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== 'mouse' || !lens.current) return;
    const area = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - area.left;
    const y = event.clientY - area.top;
    const { style } = lens.current;
    const size = lens.current.offsetWidth;
    style.left = `${x}px`;
    style.top = `${y}px`;
    style.backgroundSize = `${area.width * 1.9}px auto`;
    style.backgroundPosition = `${size / 2 - x * 1.9}px ${size / 2 - y * 1.9}px`;
  };

  return (
    <div className="ps-window db-window fx-enter" style={{ animationDelay: '.3s' }}>
      <div className="ps-window-bar">
        <LayoutDashboard aria-hidden="true" />
        <b>{title}</b>
        {page && <button type="button" onClick={() => setZoomed(true)}><Expand aria-hidden="true" /> <span>Enlarge</span></button>}
      </div>
      <div className="db-body">
        <div className="db-pages" role="group" aria-label="Report pages">
          {pages.map((item, index) => (
            <button key={item.title} type="button" aria-pressed={open === index} onClick={() => setOpen(index)}>
              <img src={src(item.shot)} alt="" onError={onImageError} /><span>{item.title}</span>
            </button>
          ))}
          {videoUrl && (
            <button type="button" aria-pressed={open === 'video'} onClick={() => setOpen('video')}>
              <i><Play aria-hidden="true" /></i><span>Watch the Report in Use</span>
            </button>
          )}
        </div>
        {page ? (
          <div className="db-page" key={page.title}>
            <button type="button" className="db-canvas" onClick={() => setZoomed(true)} onPointerMove={moveLens} aria-label={`Enlarge picture: ${page.shot.alt}`}>
              <img src={src(page.shot)} alt={page.shot.alt} onError={onImageError} />
              <span ref={lens} className="db-lens" style={{ backgroundImage: `url("${src(page.shot)}")` }} />
            </button>
            <div className="db-caption">
              <div><h2>{page.title}</h2><p>{page.text}</p></div>
              <p data-tip={!page.shot.sample}><Search aria-hidden="true" /> {page.shot.sample ? 'Sample view with example figures' : 'Point at the report to read it up close'}</p>
            </div>
          </div>
        ) : (
          <div className="db-page">
            <div className="ps-stage"><SmartVideo src={videoUrl} title={`${title} video`} controls loop={false} className="ps-frame" /></div>
            <div className="db-caption"><div><h2>Watch the Report in Use</h2><p>See how a click on one chart changes the others.</p></div></div>
          </div>
        )}
      </div>
      {zoomed && page && <Enlarged label={page.shot.alt} onClose={() => setZoomed(false)}><img src={src(page.shot)} alt={shotNote(page.shot)} /></Enlarged>}
    </div>
  );
};
