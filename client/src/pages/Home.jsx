import React, { lazy, Suspense, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { ArrowUpRight, Boxes, ChevronRight, Play } from 'lucide-react';
import { createProject } from '../../../shared/game.js';
import { templates } from '../lib/catalog.js';
import { LinkButton, Logo, Loading } from '../ui/Common.jsx';
import Header from '../ui/Header.jsx';
import TemplateCard from '../ui/TemplateCard.jsx';
import HeroLiveCanvas from '../ui/HeroLiveCanvas.jsx';
import {
  EditorShowcaseSection,
  EventsDeepDiveSection,
  FaqSection,
  FeaturesBentoSection,
  HowItWorksSection,
  MadeWithGallerySection
} from '../ui/LandingSections.jsx';

const Preview = lazy(() => import('../engine/Preview.jsx'));

function Reveal({ as = 'div', className = '', children, reduce = false, delay = 0, amount = 0.2, id }) {
  const ref = useRef(null);
  const visible = useInView(ref, { once: true, amount, margin: '-6% 0px -6% 0px' });
  const Component = motion[as];
  const variants = {
    hidden: { opacity: 0, y: 14 },
    show: { opacity: 1, y: 0, transition: { duration: 0.36, delay, ease: [0.22, 0.72, 0.2, 1] } }
  };
  return (
    <Component
      ref={ref}
      id={id}
      className={className}
      initial={reduce ? false : 'hidden'}
      animate={reduce || visible ? 'show' : 'hidden'}
      variants={variants}
    >
      {children}
    </Component>
  );
}

export function Footer() {
  return (
    <footer className="gf-footer" aria-label="Site footer">
      <div className="footer-brand">
        <Logo />
        <p>Imagine. Build. Play. A browser 2D game studio with visual events and standalone HTML5 export.</p>
      </div>
      <div className="footer-cols">
        <div>
          <h3>Product</h3>
          <Link to="/">Overview</Link>
          <Link to="/#features">Features</Link>
          <Link to="/templates">Templates</Link>
          <Link to="/editor/demo/platformer">Open editor</Link>
        </div>
        <div>
          <h3>Resources</h3>
          <Link to="/guide">Documentation</Link>
          <Link to="/guide#shortcuts">Shortcuts</Link>
          <Link to="/about#privacy">Privacy</Link>
          <Link to="/about#credits">Credits</Link>
        </div>
        <div>
          <h3>Source</h3>
          <a href="https://github.com/Ruman078/gameforge" target="_blank" rel="noreferrer">GitHub repository</a>
          <Link to="/signin">Sign in</Link>
          <Link to="/signup">Create account</Link>
        </div>
      </div>
    </footer>
  );
}

export default function Home({ user }) {
  const [preview, setPreview] = useState(null);
  const [active, setActive] = useState(templates[0]);
  const reduce = useReducedMotion();
  const tabRefs = useRef([]);
  const { scrollYProgress } = useScroll();
  const pageProgress = useSpring(scrollYProgress, { stiffness: 130, damping: 28, restDelta: 0.001 });

  const launchTemplate = (item = active, fullscreen = true) => {
    setPreview({ project: createProject({ template: item.key }), fullscreen });
  };

  const lineMotion = delay =>
    reduce
      ? {}
      : { initial: { y: '100%', opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { duration: 0.38, delay, ease: [0.22, 0.72, 0.2, 1] } };

  const onTabKeyDown = (index, event) => {
    const last = templates.length - 1;
    let nextIndex = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = index === 0 ? last : index - 1;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = last;
    else return;
    event.preventDefault();
    setActive(templates[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="gf-site">
      <motion.div className="gf-scroll-progress" aria-hidden="true" style={{ scaleX: pageProgress }} />
      <Header user={user} />
      <main className="site-main gf-home">
        <section className="hero gf-hero">
          <motion.div
            className="hero-copy"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.22, 0.72, 0.2, 1] }}
          >
            <div className="engine-label"><span className="pixel-star" />A 2D game studio in your browser</div>
            <h1 className="hero-title">
              <span className="hero-title-line">
                <motion.span className="hero-title-word" {...lineMotion(0.04)}>Build</motion.span>{' '}
                <motion.span className="hero-title-word" {...lineMotion(0.08)}>a</motion.span>{' '}
                <motion.span className="hero-title-word" {...lineMotion(0.12)}>world.</motion.span>
              </span>
              <span className="hero-title-line accent">
                <motion.span className="hero-title-word" {...lineMotion(0.18)}>Make</motion.span>{' '}
                <motion.span className="hero-title-word" {...lineMotion(0.22)}>it</motion.span>{' '}
                <motion.span className="hero-title-word" {...lineMotion(0.26)}>playable.</motion.span>
              </span>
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
          </motion.div>

          <motion.div
            className="hero-showcase"
            initial={reduce ? false : { opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.06, ease: [0.22, 0.72, 0.2, 1] }}
          >
            <div className="showcase-window">
              <button type="button" className="showcase-play" aria-label={'Play ' + active.title + ' in fullscreen preview'} onClick={() => launchTemplate(active, true)}>
                <Play size={15} fill="currentColor" />
              </button>
              <HeroLiveCanvas item={active} reducedMotion={reduce} />
              <div className="float-chip" aria-label="Edit this scene">
                <span className="float-icon"><Boxes size={14} /></span>
                <span>Every scene is editable</span>
              </div>
              <div className="showcase-label" style={{ '--showcase-accent': active.color }}>
                <span>{active.genre}</span>
                <b>{active.title}</b>
              </div>
              <div className="showcase-status"><i />{reduce ? 'Static preview' : 'Live engine'}</div>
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
                    onClick={() => setActive(item)}
                    onKeyDown={e => onTabKeyDown(index, e)}
                    style={{ '--picker-accent': item.color }}
                  >
                    <span aria-hidden="true" />
                    {item.title}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </section>

        <Reveal as="div" reduce={reduce}><EditorShowcaseSection activeTemplate={active} /></Reveal>
        <Reveal as="div" reduce={reduce}><EventsDeepDiveSection reducedMotion={reduce} /></Reveal>
        <Reveal as="div" reduce={reduce}><FeaturesBentoSection /></Reveal>

        <section className="template-section gf-template-section" id="templates">
          <Reveal as="div" className="section-bar" reduce={reduce}>
            <div>
              <div className="section-kicker"><span />Start somewhere</div>
              <h2>Pick a world to make yours<span>.</span></h2>
              <p>Each starter opens as a real, editable GameForge project.</p>
            </div>
            <Link className="text-action" to="/templates">Browse all templates<ChevronRight size={14} /></Link>
          </Reveal>
          <div className="template-grid">
            {templates.map((item, index) => (
              <Reveal key={item.key} className="template-reveal" reduce={reduce} delay={index * 0.06} amount={0.15}>
                <TemplateCard item={item} onPlay={t => launchTemplate(t, true)} />
              </Reveal>
            ))}
          </div>
        </section>

        <Reveal as="div" reduce={reduce}><HowItWorksSection /></Reveal>
        <Reveal as="div" reduce={reduce}><MadeWithGallerySection onPlay={item => launchTemplate(item, true)} /></Reveal>
        <Reveal as="div" reduce={reduce}><FaqSection /></Reveal>

        <Reveal as="section" className="closing-banner" reduce={reduce} amount={0.2}>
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
