import React, { useEffect, useRef } from 'react';

/**
 * Effects shared by the whole site: the progress beam at the top of the page, the soft
 * light that follows the pointer, and the tilt and spotlight on every ".fx-card".
 */
export const PageEffects: React.FC = () => {
  const beamRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateBeam = () => {
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      beamRef.current?.style.setProperty('transform', `scaleX(${distance > 0 ? window.scrollY / distance : 0})`);
    };
    updateBeam();
    window.addEventListener('scroll', updateBeam, { passive: true });

    // Touch screens and visitors who asked for less motion do not get the pointer effects.
    const allowsPointerEffects = window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches;
    let frame = 0;

    const handlePointer = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (lightRef.current) {
          lightRef.current.style.opacity = '1';
          lightRef.current.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
        }
        const card = (event.target as Element | null)?.closest?.<HTMLElement>('.fx-card');
        if (!card) return;
        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        card.style.setProperty('--fx-x', `${x * 100}%`);
        card.style.setProperty('--fx-y', `${y * 100}%`);
        card.style.setProperty('--fx-tilt-x', `${(0.5 - y) * 7}deg`);
        card.style.setProperty('--fx-tilt-y', `${(x - 0.5) * 7}deg`);
      });
    };
    if (allowsPointerEffects) window.addEventListener('pointermove', handlePointer, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', updateBeam);
      window.removeEventListener('pointermove', handlePointer);
    };
  }, []);

  return (
    <>
      <div ref={beamRef} className="fx-progress" aria-hidden="true" />
      <div ref={lightRef} className="fx-pointer-light" aria-hidden="true" />
    </>
  );
};
