import React, { useEffect, useRef, useState } from 'react';

function driveDemo(runtime, template, state, dt) {
  const snap = runtime.inspect();
  if (!snap) return;
  const bootName = {
    platformer: 'Forest Approach',
    arcade: 'Orbital Patrol',
    runner: 'Sunset Pass',
    'top-down': 'Willow Crossing'
  }[template];

  // Loop smoothly when reaching victory/defeat scenes
  if (snap.entities.some(e => e.name === 'Shade' || e.name === 'Title')) {
    state.endWait += dt;
    runtime.setInput('LEFT', false);
    runtime.setInput('RIGHT', false);
    runtime.setInput('UP', false);
    runtime.setInput('DOWN', false);
    if (state.endWait > 1.35) {
      state.endWait = 0;
      state.timer = 0;
      state.jumpAt = 0;
      runtime.restartBoot();
    }
    return;
  }
  state.endWait = 0;
  state.timer += dt;

  const player = snap.entities.find(e => e.tag === 'player');
  if (!player) return;

  if (template === 'platformer') {
    const enemy = snap.entities.find(e => e.tag === 'enemy');
    const nearEnemy = enemy && enemy.x > player.x && enemy.x - player.x < 120 && Math.abs(enemy.y - player.y) < 85;
    const gapHop = (player.x > 265 && player.x < 330) || (player.x > 620 && player.x < 695) || (player.x > 985 && player.x < 1035);
    const shelfHop = (player.x > 290 && player.x < 355 && player.y > 460) || (player.x > 495 && player.x < 560 && player.y > 400) || (player.x > 730 && player.x < 790 && player.y > 430) || (player.x > 925 && player.x < 975 && player.y > 380);
    runtime.setInput('RIGHT', true);
    if ((nearEnemy || gapHop || shelfHop) && state.timer - state.jumpAt > 0.42) {
      state.jumpAt = state.timer;
      runtime.pulseInput('SPACE');
    }
    if (state.timer > 14) {
      state.timer = 0;
      runtime.restartBoot();
    }
  } else if (template === 'arcade') {
    const drones = snap.entities.filter(e => e.tag === 'drone').sort((a, b) => b.y - a.y);
    const targetX = drones[0]?.x ?? (640 + Math.sin(state.timer * 1.4) * 340);
    const dx = targetX - player.x;
    runtime.setInput('LEFT', dx < -18);
    runtime.setInput('RIGHT', dx > 18);
    if (state.timer - state.fireAt > 0.28) {
      state.fireAt = state.timer;
      runtime.pulseInput('SPACE');
    }
    if (state.timer > 15) {
      state.timer = 0;
      runtime.restartBoot();
    }
  } else if (template === 'runner') {
    const ahead = snap.entities
      .filter(e => e.tag === 'cactus' && e.x > player.x + 8 && e.x < player.x + 215)
      .sort((a, b) => a.x - b.x);
    const front = ahead[0];
    const shouldCrouch = front && front.y <= 510;
    if (shouldCrouch) {
      runtime.setInput('SPACE', false);
      runtime.setInput('DOWN', true);
    } else {
      runtime.setInput('DOWN', false);
      if (front && front.x < player.x + 175 && state.timer - state.jumpAt > 0.5) {
        state.jumpAt = state.timer;
        runtime.pulseInput('SPACE');
      } else if (state.timer - state.jumpAt > 0.28) {
        runtime.setInput('SPACE', false);
      }
    }
    if (state.timer > 15) {
      state.timer = 0;
      runtime.setInput('DOWN', false);
      runtime.setInput('SPACE', false);
      runtime.restartBoot();
    }
  } else if (template === 'top-down') {
    const target = snap.entities.find(e => e.tag === 'lantern') || snap.entities.find(e => e.tag === 'beacon');
    if (target) {
      const dx = target.x - player.x;
      const crossRiver = (player.x < 710 && target.x > 790) || (player.x > 790 && target.x < 710);
      let goalY = crossRiver ? 525 : target.y;
      const nearbyEnemy = snap.entities.find(e => e.tag === 'enemy' && Math.hypot(e.x - player.x, e.y - player.y) < 120);
      if (nearbyEnemy) {
        goalY = player.y < nearbyEnemy.y ? Math.max(130, player.y - 90) : Math.min(760, player.y + 90);
      }
      const effDy = goalY - player.y;
      runtime.setInput('RIGHT', dx > 16);
      runtime.setInput('LEFT', dx < -16);
      runtime.setInput('DOWN', effDy > 16);
      runtime.setInput('UP', effDy < -16);
    }
    if (state.timer > 18) {
      state.timer = 0;
      runtime.restartBoot();
    }
  }

  void bootName;
}

export default function HeroLiveCanvas({ item, reducedMotion }) {
  const wrapRef = useRef(null);
  const hostRef = useRef(null);
  const runtimeRef = useRef(null);
  const [liveReady, setLiveReady] = useState(false);

  useEffect(() => {
    setLiveReady(false);
    if (reducedMotion) return undefined;

    let cancelled = false;
    let rafId = 0;
    let timerId = 0;
    let idleId = 0;
    let inView = true;
    let started = false;
    const aiState = { timer: 0, jumpAt: -1, fireAt: -1, endWait: 0, lastTs: 0 };

    const syncPlayback = () => {
      const rt = runtimeRef.current;
      if (!rt) return;
      if (inView && !document.hidden) rt.resume();
      else rt.pause();
    };

    const startEngine = async () => {
      if (started || cancelled || !hostRef.current) return;
      started = true;
      try {
        const [{ createProject }, { loadPhaser, mediaMap }, { createRuntime }] = await Promise.all([
          import('../../../shared/game.js'),
          import('../engine/media.js'),
          import('../engine/runtime.js')
        ]);
        if (cancelled || !hostRef.current) return;
        const Phaser = await loadPhaser();
        if (cancelled || !hostRef.current) return;
        const project = createProject({ template: item.key });
        for (const s of project.scenes || []) {
          s.objects = (s.objects || []).filter(o => o.type !== 'text');
        }
        const urls = mediaMap(project, {});
        if (urls['texture:hollow']) urls['texture:hollow'] = '/art/hollow.webp';
        if (urls['texture:orbit']) urls['texture:orbit'] = '/art/orbit-sky.webp';
        if (urls['texture:ember']) urls['texture:ember'] = '/art/ember-sky.webp';
        if (urls['texture:vale']) urls['texture:vale'] = '/art/vale.webp';
        const rt = createRuntime(Phaser, hostRef.current, project, urls, {
          embed: true,
          muted: true,
          onReady: () => {
            if (cancelled) return;
            setLiveReady(true);
            syncPlayback();
          }
        });
        runtimeRef.current = rt;
        const loop = ts => {
          if (cancelled) return;
          if (!aiState.lastTs) aiState.lastTs = ts;
          const dt = Math.min(0.05, (ts - aiState.lastTs) / 1000);
          aiState.lastTs = ts;
          if (inView && !document.hidden && runtimeRef.current) {
            driveDemo(runtimeRef.current, item.key, aiState, dt);
          }
          rafId = window.requestAnimationFrame(loop);
        };
        rafId = window.requestAnimationFrame(loop);
      } catch {
        // Fallback silently to poster image if WebGL/canvas fails
      }
    };

    const isDesktopFine = window.matchMedia('(pointer: fine) and (min-width: 768px)').matches;
    const scheduleBoot = immediate => {
      if (started || cancelled) return;
      if (immediate) {
        startEngine();
        return;
      }
      if (!isDesktopFine) return;
      if ('requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(() => startEngine(), { timeout: 1200 });
      } else {
        timerId = window.setTimeout(startEngine, 750);
      }
    };

    const onInteract = () => scheduleBoot(true);
    const wrapEl = wrapRef.current;
    wrapEl?.addEventListener('pointerenter', onInteract, { once: true, passive: true });
    wrapEl?.addEventListener('pointerdown', onInteract, { once: true, passive: true });
    window.addEventListener('pointerdown', onInteract, { once: true, passive: true });
    window.addEventListener('scroll', onInteract, { once: true, passive: true });
    window.addEventListener('keydown', onInteract, { once: true, passive: true });

    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(entries => {
          const entry = entries[0];
          inView = !!entry?.isIntersecting;
          if (inView && !started && !navigator.connection?.saveData) {
            scheduleBoot(false);
          }
          syncPlayback();
        }, { threshold: 0.1 })
      : null;

    if (wrapEl && observer) observer.observe(wrapEl);
    else if (!navigator.connection?.saveData) scheduleBoot(false);

    document.addEventListener('visibilitychange', syncPlayback);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      if (idleId && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
      wrapEl?.removeEventListener('pointerenter', onInteract);
      wrapEl?.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('scroll', onInteract);
      window.removeEventListener('keydown', onInteract);
      document.removeEventListener('visibilitychange', syncPlayback);
      observer?.disconnect();
      runtimeRef.current?.destroy();
      runtimeRef.current = null;
    };
  }, [item.key, reducedMotion]);

  return (
    <div ref={wrapRef} className="showcase-art" style={{ '--showcase-accent': item.color }}>
      <picture>
        {item.webp && <source srcSet={item.webp} type="image/webp" />}
        <img
          src={item.image}
          alt={`${item.title} live gameplay scene`}
          width={960}
          height={540}
          fetchpriority="high"
          loading="eager"
          decoding="async"
        />
      </picture>
      {!reducedMotion && (
        <div
          ref={hostRef}
          className={`hero-canvas-host${liveReady ? ' is-ready' : ''}`}
          aria-hidden="true"
        />
      )}
      <div className="showcase-shade" />
    </div>
  );
}
