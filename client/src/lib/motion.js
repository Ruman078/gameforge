import { useEffect, useRef, useState } from 'react';

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    if (mq.addEventListener) {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  return reduced;
}

export function useReveal({ threshold = 0.08, rootMargin = '0px 0px -4% 0px', staggerMs = 0 } = {}) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState('static');

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || typeof IntersectionObserver === 'undefined') {
      setPhase('revealed');
      return;
    }

    const isPastOrInView = () => el.getBoundingClientRect().top <= window.innerHeight * 0.96;

    if (isPastOrInView()) {
      setPhase('revealed');
      return;
    }

    setPhase('pending');
    let done = false;
    const unlock = () => {
      if (done) return;
      done = true;
      setPhase('revealed');
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight)) {
          unlock();
        }
      },
      { threshold, rootMargin }
    );

    const onScroll = () => {
      if (isPastOrInView()) unlock();
    };

    observer.observe(el);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      done = true;
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [reduced, threshold, rootMargin]);

  const style = !reduced && staggerMs > 0 ? { '--gf-stagger': `${staggerMs}ms` } : undefined;

  return {
    ref,
    revealed: phase === 'revealed' || phase === 'static',
    className:
      'gf-reveal' +
      (phase === 'pending' ? ' is-pending' : '') +
      (phase === 'revealed' ? ' is-revealed' : ''),
    style
  };
}
