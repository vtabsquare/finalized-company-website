import React, { useEffect, useRef, useState } from 'react';
import { CirclePlay, Download, HeartHandshake, MousePointerClick, Pause, Play, Plug, Sparkles, TrendingUp, Users } from 'lucide-react';
import { iconsFor } from '../../utils/featureIcon';
import { isYouTubeUrl } from '../../utils/youtube';
import { useDesktopRelease } from '../../hooks/useDesktopRelease';
import { ScrollReveal } from '../animations/ScrollReveal';
import { ServiceIcon } from '../ServiceIcon';
import { SmartVideo } from '../SmartVideo';
import { AdVideo } from './AdVideo';
import { getValidImageUrl } from '../../utils/imageFallback';
import { BookButton, DetailProps, Features, Heading, LiveDemo, People, Savings, shotError, shotSrc, useInView } from './shared';

/** An application: advert and summary, live demo, how it works, features, who it helps. */
export const ApplicationDetail: React.FC<DetailProps> = ({ product, story, videoUrl, demoVideoUrl, demoUrl, onBookDemo, goTo }) => {
  const isReportingPlatform = product.id === 'ai-reporting-platform';
  const { version: releaseVersion, downloadUrl: releaseUrl } = useDesktopRelease(isReportingPlatform);
  const isExeDownload = releaseUrl.toLowerCase().endsWith('.exe');
  const shots = [story.hero, ...story.features.flatMap(feature => (feature.shot ? [feature.shot] : []))];
  const heroBgPicture = getValidImageUrl(product.imageUrl, product.category, product.title, product.id);
  const adPictures = Array.from(new Set([heroBgPicture, ...shots.map(shot => shotSrc(shot, product))].filter(Boolean)));
  const highlights = story.features.slice(0, 4);
  const icons = iconsFor(highlights);
  const [howVideoFailed, setHowVideoFailed] = useState(false);

  useEffect(() => {
    setHowVideoFailed(false);
  }, [demoVideoUrl, product.id]);

  return (
    <>
      <section className="ap-hero">
        <AdVideo title={product.title} videoUrl={videoUrl} pictures={adPictures} onImageError={shotError(product)} />
        <div className="ps-wrap">
          <div className="ap-hero-text">
            <div className="ap-name fx-enter">
              <span className="ps-icon"><ServiceIcon service={product.category} /></span>
              <div>
                <p className="ps-label">{product.category}</p>
                <h1>{product.title}</h1>
              </div>
            </div>
            <p className="ps-lead fx-enter" style={{ animationDelay: '.1s' }}>{story.about[0] ?? story.headline}</p>
            <ul className="ap-points fx-enter" style={{ animationDelay: '.2s' }}>
              {highlights.map((feature, index) => {
                const Icon = icons[index];
                return <li key={feature.title}><Icon aria-hidden="true" />{feature.title}</li>;
              })}
            </ul>
            <dl className="ap-facts fx-enter" style={{ animationDelay: '.3s' }}>
              {product.impactMetric && <div data-strong><dt><TrendingUp aria-hidden="true" /> Impact Delivered</dt><dd>{product.impactMetric}</dd></div>}
              {story.madeFor.length > 0 && <div><dt><Users aria-hidden="true" /> Made For</dt><dd>{story.madeFor.join(', ')}</dd></div>}
            </dl>
            <div className="ps-actions fx-enter" style={{ animationDelay: '.4s' }}>
              <BookButton onClick={onBookDemo} />
              <button type="button" className="ps-btn ps-btn-line" onClick={() => goTo(demoUrl ? 'ps-demo' : 'ps-how')}>
                {demoUrl ? <><MousePointerClick aria-hidden="true" /> Try It Live</> : <><CirclePlay aria-hidden="true" /> See How It Works</>}
              </button>
              {isReportingPlatform && (
                <a
                  href={releaseUrl}
                  download={isExeDownload ? '' : undefined}
                  target={isExeDownload ? undefined : '_blank'}
                  rel="noopener noreferrer"
                  className="ps-btn ps-btn-download"
                >
                  <Download aria-hidden="true" />
                  <span>Download Desktop{releaseVersion ? ` ${releaseVersion}` : ''}</span>
                  <span className="ps-btn-badge">Win 64-bit</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {demoUrl && (
        <section id="ps-demo">
          <div className="ps-wrap">
            <Heading icon={MousePointerClick} note="This is the real application. If it has been resting, it needs up to a minute to wake up.">Try It Yourself</Heading>
            <LiveDemo title={product.title} url={demoUrl} picture={shotSrc(story.hero, product)} onImageError={shotError(product)} />
          </div>
        </section>
      )}

      {(story.steps.length > 0 || (demoVideoUrl && !howVideoFailed)) && (
        <section id="ps-how" className="ps-band">
          <div className="ps-wrap">
            <Heading icon={CirclePlay}>How It Works</Heading>
            <div className="ap-how">
              {demoVideoUrl && !howVideoFailed
                ? <HowItWorksVideo src={demoVideoUrl} title={`How ${product.title} works`} onError={() => setHowVideoFailed(true)} />
                : (
                  <div className="ps-stage">
                    <img
                      src={heroBgPicture}
                      alt={product.title}
                      loading="lazy"
                      onError={shotError(product)}
                      className="ps-frame"
                    />
                  </div>
                )}
              <ol className="ap-steps">
                {story.steps.map(step => <li key={step.title}><h3>{step.title}</h3><p>{step.text}</p></li>)}
              </ol>
            </div>
            {story.worksWith.length > 0 && (
              <p className="ps-works"><Plug aria-hidden="true" /><b>Works With</b>{story.worksWith.map(item => <span key={item}>{item}</span>)}</p>
            )}
          </div>
        </section>
      )}

      {story.features.length > 0 && (
        <section id="ps-features">
          <div className="ps-wrap">
            <Heading icon={Sparkles}>What It Can Do</Heading>
            <ScrollReveal><Features items={story.features} /></ScrollReveal>
          </div>
        </section>
      )}

      {story.daily.length > 0 && (
        <section id="ps-helps" className="ps-band">
          <div className="ps-wrap">
            <Heading icon={HeartHandshake}>Who It Helps</Heading>
            <ScrollReveal><div className="ps-pair"><People story={story} title="On a Normal Working Day" /><Savings story={story} /></div></ScrollReveal>
          </div>
        </section>
      )}
    </>
  );
};

/** Stills from an advert do not explain the application, so they are left out when there are real screens. */
const HowItWorksVideo: React.FC<{ src: string; title: string; onError: () => void }> = ({ src, title, onError }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const userPausedRef = useRef(false);
  const inView = useInView(stageRef);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    userPausedRef.current = false;
  }, [src]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (inView) {
      if (!userPausedRef.current) {
        vid.play().catch(() => undefined);
      }
    } else if (!vid.paused) {
      vid.pause();
    }
  }, [inView, src]);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      userPausedRef.current = false;
      vid.play().catch(() => undefined);
    } else {
      userPausedRef.current = true;
      vid.pause();
    }
  };

  if (isYouTubeUrl(src)) {
    return (
      <div className="ps-stage ap-video-stage" ref={stageRef}>
        <SmartVideo src={src} title={title} autoPlay loop muted controls className="ps-frame" onError={onError} />
      </div>
    );
  }

  return (
    <div className="ps-stage ap-video-stage" ref={stageRef}>
      <video
        ref={videoRef}
        src={src}
        title={title}
        autoPlay
        muted
        loop
        controls
        playsInline
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={onError}
        className="ps-frame"
      />
      <button
        type="button"
        className="ap-video-toggle"
        data-playing={playing}
        onClick={togglePlay}
        aria-label={playing ? 'Pause video' : 'Play video'}
      >
        {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </button>
    </div>
  );
};
