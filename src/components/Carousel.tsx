/*
 * Horizontal card rail: a scroll-snap list that works by swipe, trackpad and keyboard
 * (Left/Right arrows on the focused track), with previous/next buttons in the heading row
 * that switch off at either end. Smooth scrolling is dropped under prefers-reduced-motion,
 * and the buttons hide when every card already fits.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { prefersReducedMotion } from '../lib/hooks';
import { t, type Locale } from '../lib/i18n';
import { Icon } from './Icon';

export function Carousel({
  locale,
  label,
  children,
  wide = false,
}: {
  locale: Locale;
  label: string;
  children: ComponentChildren;
  wide?: boolean;
}) {
  const track = useRef<HTMLUListElement | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false, fits: false });

  function measure() {
    const node = track.current;
    if (!node) return;
    const max = node.scrollWidth - node.clientWidth;
    setEdges({ start: node.scrollLeft <= 2, end: node.scrollLeft >= max - 2, fits: max <= 2 });
  }

  useEffect(() => {
    const node = track.current;
    if (!node) return undefined;
    measure();
    node.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      node.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, []);

  function step(direction: 1 | -1) {
    const node = track.current;
    if (!node) return;
    const card = node.querySelector<HTMLElement>(':scope > li');
    const gap = parseFloat(getComputedStyle(node).columnGap) || 0;
    const distance = card ? card.offsetWidth + gap : node.clientWidth * 0.8;
    node.scrollBy({
      left: direction * distance,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }

  function onKey(event: KeyboardEvent) {
    if (event.target !== track.current) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      step(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      step(-1);
    }
  }

  return (
    <div class={`carousel${edges.fits ? ' is-static' : ''}${wide ? ' carousel-wide' : ''}`}>
      <div class="carousel-bar">
        <p class="carousel-hint">{t(locale, 'carousel.hint')}</p>
        <div class="carousel-buttons">
          <button
            type="button"
            class="carousel-btn"
            aria-label={t(locale, 'carousel.previous')}
            disabled={edges.start}
            onClick={() => step(-1)}
          >
            <span class="icon-flip">
              <Icon name="arrow" size={18} />
            </span>
          </button>
          <button
            type="button"
            class="carousel-btn"
            aria-label={t(locale, 'carousel.next')}
            disabled={edges.end}
            onClick={() => step(1)}
          >
            <Icon name="arrow" size={18} />
          </button>
        </div>
      </div>
      <ul class="carousel-track" ref={track} tabIndex={0} aria-label={label} onKeyDown={onKey}>
        {children}
      </ul>
    </div>
  );
}
