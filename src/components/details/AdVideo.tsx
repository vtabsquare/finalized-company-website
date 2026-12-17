import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { getYouTubeEmbedUrl, isYouTubeUrl } from '../../utils/youtube';
import { SmartVideo } from '../SmartVideo';
import { Enlarged, prefersStill, useInView } from './shared';

interface AdVideoProps {
  title: string;
  videoUrl: string;
  /** Shown while the video loads, and as a slow slideshow when there is no video. */
  pictures: string[];
  onImageError: React.ReactEventHandler<HTMLImageElement>;
}

/** The product's advert playing behind the opening text. */
export const AdVideo: React.FC<AdVideoProps> = ({ title, videoUrl, pictures, onImageError }) => {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const inView = useInView(box);
  const [playing, setPlaying] = useState(() => !prefersStill());
  const [muted, setMuted] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [ytPlaying, setYtPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [large, setLarge] = useState(false);
  const [current, setCurrent] = useState(0);
  const activeVideoUrl = failed ? '' : videoUrl;
  const youTube = isYouTubeUrl(activeVideoUrl);
  const running = playing && inView && !large;

  useEffect(() => {
    setLoaded(false);
    setYtPlaying(false);
    setReady(false);
    setFailed(false);
  }, [videoUrl]);

  useEffect(() => {
    const tell = (func: string, args: string[] = []) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube.com');
    if (youTube) {
      tell(running ? 'playVideo' : 'pauseVideo');
      tell(muted ? 'mute' : 'unMute');
      tell('unloadModule', ['captions']);
    } else if (video.current && activeVideoUrl) {
      video.current.muted = muted;
      if (running) video.current.play().catch(() => undefined);
      else video.current.pause();
    }
  }, [running, muted, loaded, ready, youTube, activeVideoUrl]);

  // Confirm YouTube playback via postMessage so unavailable/errored videos stay hidden behind the background image
  useEffect(() => {
    if (!youTube || !activeVideoUrl) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      if (typeof event.data !== 'string') return;
      try {
        const msg = JSON.parse(event.data);
        if (msg.event === 'onError' || msg.info?.videoData?.errorCode) {
          setFailed(true);
          setReady(false);
          setYtPlaying(false);
          return;
        }
        const state = msg.event === 'onStateChange' ? msg.info : msg.event === 'infoDelivery' ? msg.info?.playerState : undefined;
        if (state === 1) setYtPlaying(true);
        else if (state === 2 || state === 0) setYtPlaying(false);
      } catch {
        // Ignore non-JSON messages
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [youTube, activeVideoUrl]);

  // YouTube draws its own title and buttons whenever it starts, so the picture covers it until they are gone.
  useEffect(() => {
    if (!youTube) return;
    setReady(false);
    if (!loaded || !running || !ytPlaying) return;
    const timer = window.setTimeout(() => setReady(true), 2200);
    return () => window.clearTimeout(timer);
  }, [youTube, loaded, running, ytPlaying]);

  // If a video fails to start within 8 seconds while running, fall back cleanly to the background image
  useEffect(() => {
    if (!activeVideoUrl || !running || ready || failed || ytPlaying) return;
    const timer = window.setTimeout(() => {
      setFailed(true);
      setReady(false);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [activeVideoUrl, running, ready, failed, ytPlaying]);

  useEffect(() => {
    if (activeVideoUrl || !running || pictures.length < 2) return;
    const timer = window.setInterval(() => setCurrent(index => (index + 1) % pictures.length), 5000);
    return () => window.clearInterval(timer);
  }, [activeVideoUrl, running, pictures.length]);

  return (
    <div className="ad" ref={box}>
      <div className="ad-media" data-video={Boolean(activeVideoUrl)} data-still={!running}>
        {activeVideoUrl && youTube && (
          <iframe
            ref={frame}
            src={getYouTubeEmbedUrl(activeVideoUrl, { autoplay: !prefersStill(), mute: true, loop: true, controls: false }) ?? ''}
            title={`${title} advert`}
            tabIndex={-1}
            allow="autoplay; encrypted-media"
            onLoad={() => {
              setLoaded(true);
              const sendListen = () =>
                frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), 'https://www.youtube.com');
              sendListen();
              window.setTimeout(sendListen, 450);
            }}
            onError={() => {
              setFailed(true);
              setReady(false);
            }}
          />
        )}
        {activeVideoUrl && !youTube && (
          <video
            ref={video}
            src={activeVideoUrl}
            muted
            loop
            playsInline
            preload="auto"
            onPlaying={() => setReady(true)}
            onError={() => {
              setFailed(true);
              setReady(false);
            }}
            aria-label={`${title} advert`}
          />
        )}
        {(activeVideoUrl ? pictures.slice(0, 1) : pictures).map((src, index) => (
          <img key={src} src={src} alt="" onError={onImageError} data-on={activeVideoUrl ? !ready : index === current} />
        ))}
      </div>
      <div className="ad-tools">
        <button type="button" onClick={() => setPlaying(value => !value)}>
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}<span>{playing ? 'Pause' : 'Play'}</span>
        </button>
        {activeVideoUrl && (
          <>
            <button type="button" onClick={() => setMuted(value => !value)}>
              {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}<span>{muted ? 'Sound on' : 'Sound off'}</span>
            </button>
            <button type="button" onClick={() => setLarge(true)}><Maximize2 aria-hidden="true" /><span>Full Video</span></button>
          </>
        )}
      </div>
      {large && activeVideoUrl && (
        <Enlarged label={`${title} video`} onClose={() => setLarge(false)}>
          <div className="ps-zoom-video"><SmartVideo src={activeVideoUrl} title={`${title} video`} controls loop={false} muted={false} className="ps-frame" /></div>
        </Enlarged>
      )}
    </div>
  );
};
