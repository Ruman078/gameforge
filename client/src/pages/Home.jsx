import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Boxes, ChevronRight, Play } from 'lucide-react';
import { templates } from '../lib/catalog.js';
import { useReducedMotion, useReveal } from '../lib/motion.js';
import { LinkButton, Logo, Loading } from '../ui/Common.jsx';
import Header from '../ui/Header.jsx';
import Footer from '../ui/Footer.jsx';
import TemplateCard from '../ui/TemplateCard.jsx';
import HeroLiveCanvas from '../ui/HeroLiveCanvas.jsx';
import {
  EditorShowcaseSection,
  EventsDeepDiveSection,
  FaqSection,
  FeaturesBentoSection,
  HowItWorksSection
} from '../ui/LandingSections.jsx';

const Preview = lazy(() => import('../engine/Preview.jsx'));

function ScrollProgressBar({ reduce }) {
  const barRef = useRef(null);

  useEffect(() => {
    if (reduce || typeof window === 'undefined') return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const total = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / total));
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [reduce]);

  if (reduce) return null;
  return <div ref={barRef} className="gf-scroll-progress" aria-hidden="true" />;
}

function Reveal({ as: Component = 'div', className = '', children, staggerMs = 0, id }) {
  const reveal = useReveal({ staggerMs });
  return (
    <Component
      ref={reveal.ref}
      id={id}
      className={className ? `${className} ${reveal.className}` : reveal.className}
      style={reveal.style}
    >
      {children}
    </Component>
  );
}


export default function Home({ user }) {
  const [preview, setPreview] = useState(null);
  const [active, setActive] = useState(templates[0]);
  const [showcaseTransitioning, setShowcaseTransitioning] = useState(false);
  const reduce = useReducedMotion();
  const tabRefs = useRef([]);
  const showcaseTimer = useRef(0);

  const transitionTemplate = useCallback(target => {
    window.clearTimeout(showcaseTimer.current);
    setShowcaseTransitioning(true);
    showcaseTimer.current = window.setTimeout(() => {
      setActive(current => (typeof target === 'function' ? target(current) : target));
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => setShowcaseTransitioning(false)));
    }, 220);
  }, []);

  const advanceShowcase = useCallback(() => {
    if (reduce) return;
    transitionTemplate(current => {
      const index = templates.findIndex(item => item.key === current.key);
      return templates[(index + 1) % templates.length];
    });
  }, [reduce, transitionTemplate]);

  const selectTemplate = item => {
    if (item.key === active.key) return;
    transitionTemplate(item);
  };

  useEffect(() => () => window.clearTimeout(showcaseTimer.current), []);

  const launchTemplate = async (item = active, fullscreen = true) => {
    const { createProject } = await import('../../../shared/game.js');
    setPreview({ project: createProject({ template: item.key }), fullscreen });
  };

  const onTabKeyDown = (index, event) => {
    const last = templates.length - 1;
    let nextIndex;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = index === 0 ? last : index - 1;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = last;
    else return;
    event.preventDefault();
    selectTemplate(templates[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="gf-site">
      <ScrollProgressBar reduce={reduce} />
      <Header user={user} />
      <main className="site-main gf-home">
        <section className="hero gf-hero">
          <div className="hero-copy">
            <div className="engine-label"><span className="pixel-star" />A 2D game studio in your browser</div>
            <h1 className="hero-title">
              <span className="hero-title-line">Build a world.</span>
              <span className="hero-title-line accent">Make it playable.</span>
            </h1>
            <p>Shape scenes, connect visual events, and playtest inside a real browser engine. Open a live starter or build from an empty canvas.</p>
            <div className="hero-actions">
              <LinkButton to={'/editor/demo/' + active.key} title={'Edit ' + active.title + ' in editor'} aria-label={'Start creating — Edit ' + active.title + ' scene'}>
                <Boxes size={16} />Start creating<ArrowUpRight size={15} />
              </LinkButton>
              <button type="button" className="gf-button ghost" onClick={() => launchTemplate(active, true)}>
                <Play size={15} fill="currentColor" />Play it
              </button>
            </div>
            <div className="hero-proof">
              <span><i />Runs in your browser</span>
              <b aria-hidden="true" />
              <span>Exports one HTML5 file</span>
              <b aria-hidden="true" />
              <span>No install</span>
            </div>
          </div>

          <div className="hero-showcase">
            <div className={`showcase-window${showcaseTransitioning ? ' is-transitioning' : ''}`}>
              <button type="button" className="showcase-play" aria-label={'Play ' + active.title + ' in fullscreen preview'} onClick={() => launchTemplate(active, true)}>
                <Play size={15} fill="currentColor" />
              </button>
              <HeroLiveCanvas item={active} reducedMotion={reduce} onComplete={advanceShowcase} />
              <div className="float-chip" aria-label="Edit this scene">
                <span className="float-icon"><Boxes size={14} /></span>
                <span>Every scene is editable</span>
              </div>
              <div className="showcase-label" style={{ '--showcase-accent': active.color }}>
                <span>{active.genre}</span>
                <b>{active.title}</b>
              </div>
              <div className="showcase-status"><i />{reduce ? 'Static preview' : (active.key === 'platformer' ? 'Editor footage' : 'Live engine')}</div>
            </div>
            <div className="hero-picker" role="tablist" aria-label="Starter game scenes">
              {templates.map((item, index) => {
                const selected = item.key === active.key;
                return (
                  <button
                    key={item.key}
                    ref={el => { tabRefs.current[index] = el; }}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => selectTemplate(item)}
                    onKeyDown={e => onTabKeyDown(index, e)}
                    style={{ '--picker-accent': item.color }}
                  >
                    <span aria-hidden="true" />
                    {item.title}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <Reveal><EditorShowcaseSection activeTemplate={active} /></Reveal>
        <Reveal><EventsDeepDiveSection reducedMotion={reduce} /></Reveal>
        <FeaturesBentoSection />

        <section className="template-section gf-template-section" id="templates" aria-labelledby="templates-heading">
          <Reveal className="section-bar">
            <div>
              <div className="section-kicker"><span />Playable starters</div>
              <h2 id="templates-heading">Start from a world<span>.</span></h2>
              <p>Four complete starter games built strictly with GameForge scenes, events, and assets — play right away or open in the editor.</p>
            </div>
            <Link className="text-action" to="/templates">Browse all templates<ChevronRight size={14} /></Link>
          </Reveal>
          <div className="template-grid template-grid-featured">
            {templates.map((item, index) => (
              <Reveal key={item.key} className="template-reveal" staggerMs={index * 70}>
                <TemplateCard item={item} onPlay={t => launchTemplate(t, true)} />
              </Reveal>
            ))}
          </div>
        </section>

        <HowItWorksSection />
        <FaqSection />

        <Reveal as="section" className="closing-banner">
          <div>
            <div className="section-kicker"><span />Ready when you are</div>
            <h2>Make the game you want to play.</h2>
            <p>Jump straight into an editable scene or sign in to save projects and assets across devices.</p>
          </div>
          <div>
            <LinkButton to={user ? '/projects/new' : '/editor/demo/' + active.key}>Start creating<ArrowUpRight size={16} /></LinkButton>
            <LinkButton to="/templates" tone="secondary">Try a starter world<ChevronRight size={15} /></LinkButton>
          </div>
        </Reveal>
      </main>
      <Footer />
      {preview && (
        <Suspense fallback={<Loading>Starting game…</Loading>}>
          <Preview project={preview.project} fullscreen={preview.fullscreen} assetUrls={{}} onClose={() => setPreview(null)} onLog={() => {}} />
        </Suspense>
      )}
    </div>
  );
}
