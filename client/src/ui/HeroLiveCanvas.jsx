import React, { useEffect, useRef, useState } from 'react';
import { createProject } from '../../../shared/game.js';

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
    const threat = snap.entities.find(e => e.tag === 'cactus' && e.x > player.x + 12 && e.x < player.x + 175);
    if (threat && state.timer - state.jumpAt > 0.45) {
      state.jumpAt = state.timer;
      runtime.pulseInput('SPACE');
    }
    if (state.timer > 15) {
      state.timer = 0;
      runtime.restartBoot();
    }
  } else if (template === 'top-down') {
    const target = snap.entities.find(e => e.tag === 'lantern') || snap.entities.find(e => e.tag === 'beacon');
    if (target) {
      const dx = target.x - player.x;
      const dy = target.y - player.y;
      const crossRiver = player.x < 710 && target.x > 780;
      const goalY = crossRiver ? 515 : target.y;
      const effDy = goalY - player.y;
      runtime.setInput('RIGHT', dx > 16);
      runtime.setInput('LEFT', dx < -16);
      runtime.setInput('DOWN', effDy > 16);
      runtime.setInput('UP', effDy < -16);
    }
    if (state.timer > 16) {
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
        const [{ loadPhaser, mediaMap }, { createRuntime }] = await Promise.all([
          import('../engine/media.js'),
          import('../engine/runtime.js')
        ]);
        if (cancelled || !hostRef.current) return;
        const Phaser = await loadPhaser();
        if (cancelled || !hostRef.current) return;
        const project = createProject({ template: item.key });
        const urls = mediaMap(project, {});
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

    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(entries => {
          const entry = entries[0];
          inView = !!entry?.isIntersecting;
          if (inView && !started) {
            if ('requestIdleCallback' in window) {
              window.requestIdleCallback(() => startEngine(), { timeout: 350 });
            } else {
              window.setTimeout(startEngine, 120);
            }
          }
          syncPlayback();
        }, { threshold: 0.1 })
      : null;

    if (wrapRef.current && observer) observer.observe(wrapRef.current);
    else startEngine();

    document.addEventListener('visibilitychange', syncPlayback);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', syncPlayback);
      observer?.disconnect();
      runtimeRef.current?.destroy();
      runtimeRef.current = null;
    };
  }, [item.key, reducedMotion]);

  return (
    <div ref={wrapRef} className="showcase-art" style={{ '--showcase-accent': item.color }}>
      <img
        src={item.image}
        alt={`${item.title} live gameplay scene`}
        width={1280}
        height={720}
        fetchPriority="high"
        loading="eager"
      />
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
