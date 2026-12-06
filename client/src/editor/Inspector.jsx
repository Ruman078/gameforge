import React from 'react';
import { ParticleFields } from './Effects.jsx';
import { HudInspector } from './Hud.jsx';
import {
  SlidersHorizontal,
  Scan,
  Move,
  Paintbrush,
  Orbit,
  ChevronDown,
  RotateCcw,
  Eye,
  Lock,
  LayoutTemplate,
  Volume2,
  Code2,
  Boxes,
  Clapperboard
} from 'lucide-react';
import { Field, NumberField } from './controls.jsx';
import { ObjectIcon } from './Hierarchy.jsx';
import { prefabFor } from '../../../shared/prefabs.js';

export function Section({ title, icon: Icon, children, startOpen = true }) {
  return (
    <details className="gf-section" open={startOpen || undefined}>
      <summary><Icon size={13} /><strong>{title}</strong><ChevronDown size={12} /></summary>
      <div className="gf-sectionbody">{children}</div>
    </details>
  );
}

const BACKDROPS = [
  ['', 'Solid background only'],
  ['hollow', 'Mosslight Forest'],
  ['orbit', 'Orbit Nebula'],
  ['ember', 'Ember Canyon'],
  ['vale', 'Willow Valley']
];

export default function Inspector({ doc, scene, selected, store, art, assetUrls, onSceneSettings, onOpenPrefabs }) {
  const cmd = store.getState();
  const o = scene.objects.find(v => v.id === selected.at(-1));
  const patch = values => cmd.patchObjects(selected, values, 'Edited ' + Object.keys(values)[0]);
  const num = (label, k, min, max, step) => (
    <NumberField label={label} value={o[k]} onChange={v => patch({ [k]: v })} min={min} max={max} step={step} />
  );
  const bodyObj = typeof o?.body === 'object' && o.body ? o.body : {};
  const bodyType = typeof o?.body === 'string' ? o.body : bodyObj.type || 'none';
  const setBody = changes => patch({ body: { ...bodyObj, type: bodyType, ...changes } });
  const linkedPrefab = o ? prefabFor(doc, o) : null;
  const audioAssets = (doc.assets || []).filter(a => a.mime?.startsWith('audio/'));

  const patchScene = (fn, label = 'Edited scene settings') => cmd.commit((_, s) => fn(s), label);

  return (
    <>
      <header className="gf-panelhead">
        <SlidersHorizontal size={14} />
        <strong>{o ? 'Inspector' : 'Scene settings'}</strong>
      </header>

      {!o ? (
        <div className="gf-inspectscroll">
          <div className="gf-inspectid">
            <i><Clapperboard size={18} /></i>
            <div>
              <input
                aria-label="Scene name"
                value={scene.name || ''}
                onChange={e => patchScene(s => { s.name = e.target.value; }, 'Renamed scene')}
              />
              <small>{scene.objects.length} objects · Click any object to inspect</small>
            </div>
          </div>

          <Section title="Scene canvas" icon={SlidersHorizontal}>
            <div className="gf-pair">
              <NumberField
                label="Width"
                value={scene.width || doc.width}
                min={160}
                max={16384}
                onChange={v => patchScene(s => { s.width = v; })}
              />
              <NumberField
                label="Height"
                value={scene.height || doc.height}
                min={120}
                max={16384}
                onChange={v => patchScene(s => { s.height = v; })}
              />
            </div>
            <NumberField
              label="Gravity (px/s²)"
              value={scene.gravity ?? 0}
              min={-5000}
              max={5000}
              step={25}
              onChange={v => patchScene(s => { s.gravity = v; })}
            />
            <Field label="Background color">
              <input
                type="color"
                value={scene.background || doc.background || '#252638'}
                onChange={e => patchScene(s => { s.background = e.target.value; })}
              />
            </Field>
            <Field label="Backdrop artwork">
              <select
                value={scene.backdrop || ''}
                onChange={e => patchScene(s => { s.backdrop = e.target.value || undefined; })}
              >
                {BACKDROPS.map(([val, label]) => (
                  <option key={val || 'none'} value={val}>{label}</option>
                ))}
              </select>
            </Field>
            <button type="button" className="gf-scene-manage-btn" onClick={onSceneSettings}>
              Manage all scenes
            </button>
          </Section>
        </div>
      ) : (
        <div className="gf-inspectscroll">
          <div className="gf-inspectid">
            <i><ObjectIcon object={o} size={20} /></i>
            <div>
              <input aria-label="Object name" value={o.name} disabled={!!o.locked} onChange={e => patch({ name: e.target.value })} />
              <small>{selected.length > 1 ? selected.length + ' objects selected' : (o.type === 'hud' && o.hud ? o.hud.kind + ' HUD' : o.type + ' object')}</small>
            </div>
          </div>
          <div className="gf-twocheck">
            <label><input type="checkbox" checked={o.visible !== false} onChange={e => patch({ visible: e.target.checked })} /><Eye size={13} />Visible</label>
            <label><input type="checkbox" checked={!!o.locked} onChange={e => patch({ locked: e.target.checked })} /><Lock size={13} />Locked</label>
          </div>
          {linkedPrefab && <div className="gf-inspectprefab"><Boxes size={13} /><span>Prefab: <strong>{linkedPrefab.name}</strong></span><button type="button" onClick={onOpenPrefabs}>Edit</button></div>}
          <fieldset style={{ border: 0, margin: 0, padding: 0, display: 'contents' }} disabled={!!o.locked}>
            <Section title="Transform" icon={Move}>
              <div className="gf-pair">{num('Position X', 'x')}{num('Position Y', 'y')}</div>
              <div className="gf-pair">{num('Width', 'width', 1, 16384)}{num('Height', 'height', 1, 16384)}</div>
              <div className="gf-pair">{num('Rotation °', 'rotation')}{num('Scale X', 'scaleX', 0.01, 100)}</div>
              <div className="gf-pair gf-pair-align-end">
                {num('Scale Y', 'scaleY', 0.01, 100)}
                <Field label="Transform">
                  <button type="button" title="Reset transform" aria-label="Reset transform" onClick={() => patch({ rotation: 0, scaleX: 1, scaleY: 1 })}>
                    <RotateCcw size={13} />Reset
                  </button>
                </Field>
              </div>
            </Section>
            {o.type === 'hud' && o.hud && <Section title="HUD & UI" icon={LayoutTemplate}><HudInspector o={o} doc={doc} scene={scene} patch={patch} art={art} /></Section>}
            {o.type === 'emitter' && <ParticleFields object={o} doc={doc} patch={patch} art={art} />}
            {o.type === 'audio' && (
              <Section title="Audio source" icon={Volume2}>
                <Field label="Audio asset">
                  <select value={o.assetId || ''} onChange={e => patch({ assetId: e.target.value || null })}>
                    <option value="">Select audio</option>
                    {audioAssets.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </Field>
                <NumberField label="Volume" value={o.audio?.volume ?? 1} min={0} max={1} step={0.05} onChange={v => patch({ audio: { ...(o.audio || {}), volume: v } })} />
                <label className="gf-inlinecheck"><input type="checkbox" checked={o.audio?.autoplay !== false} onChange={e => patch({ audio: { ...(o.audio || {}), autoplay: e.target.checked } })} />Autoplay on scene start</label>
                <label className="gf-inlinecheck"><input type="checkbox" checked={!!o.audio?.loop} onChange={e => patch({ audio: { ...(o.audio || {}), loop: e.target.checked } })} />Loop audio</label>
                <label className="gf-inlinecheck"><input type="checkbox" checked={!!o.audio?.mute} onChange={e => patch({ audio: { ...(o.audio || {}), mute: e.target.checked } })} />Muted</label>
              </Section>
            )}
            {!['empty', 'audio'].includes(o.type) && (
              <Section title="Appearance" icon={Paintbrush}>
                {o.type === 'sprite' && (
                  <>
                    <Field label="Texture">
                      <select
                        value={o.assetId || o.texture || ''}
                        onChange={e => {
                          const a = doc.assets.find(v => v.id === e.target.value);
                          patch(a ? { assetId: a.id, texture: null } : { texture: e.target.value, assetId: null });
                        }}
                      >
                        <option value="">Solid color</option>
                        {art.map(a => <option key={a.texture} value={a.texture}>{a.name}</option>)}
                        {doc.assets.filter(a => a.mime?.startsWith('image/')).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                      </select>
                    </Field>
                    <div className="gf-twocheck" style={{ padding: 0 }}>
                      <label><input type="checkbox" checked={!!o.flipX} onChange={e => patch({ flipX: e.target.checked })} />Flip X</label>
                      <label><input type="checkbox" checked={!!o.flipY} onChange={e => patch({ flipY: e.target.checked })} />Flip Y</label>
                    </div>
                    <Field label="Animation clip">
                      <select value={o.animationId || ''} onChange={e => patch({ animationId: e.target.value || null })}>
                        <option value="">None</option>
                        {(doc.animations || []).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                      </select>
                    </Field>
                  </>
                )}
                {o.type === 'text' && (
                  <>
                    <Field label="Text content"><textarea value={o.text || ''} onChange={e => patch({ text: e.target.value })} /></Field>
                    <div className="gf-pair">
                      {num('Font size', 'fontSize', 4, 512)}
                      <Field label="Font">
                        <select value={o.fontFamily || 'monospace'} onChange={e => patch({ fontFamily: e.target.value })}>
                          <option value="monospace">Monospace</option>
                          <option value="Inter, sans-serif">Sans-serif</option>
                          <option value="Georgia, serif">Serif</option>
                        </select>
                      </Field>
                    </div>
                    <Field label="Alignment">
                      <select value={o.align || 'center'} onChange={e => patch({ align: e.target.value })}>
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </Field>
                  </>
                )}
                <div className="gf-pair">
                  {(!o.texture && !o.assetId || o.type === 'text' || (o.type === 'hud' && o.hud?.kind !== 'image')) && (
                    <Field label="Color"><input type="color" value={o.color || '#b59ff0'} onChange={e => patch({ color: e.target.value })} /></Field>
                  )}
                  <NumberField label="Opacity" value={o.opacity ?? 1} min={0} max={1} step={0.05} onChange={v => patch({ opacity: v })} />
                </div>
                {o.type !== 'hud' && o.type !== 'emitter' && (
                  <label className="gf-inlinecheck"><input type="checkbox" checked={!!o.fixedToCamera} onChange={e => patch({ fixedToCamera: e.target.checked })} />Fixed to camera</label>
                )}
              </Section>
            )}
            {!['emitter', 'hud', 'empty', 'audio'].includes(o.type) && (
              <Section title="Physics body" icon={Orbit}>
                <Field label="Body type">
                  <select value={bodyType} onChange={e => patch({ body: typeof o.body === 'object' && o.body ? { ...o.body, type: e.target.value } : e.target.value })}>
                    {['none', 'dynamic', 'static', 'sensor'].map(k => <option key={k} value={k}>{k[0].toUpperCase() + k.slice(1)}</option>)}
                  </select>
                </Field>
                {bodyType === 'dynamic' && (
                  <>
                    <div className="gf-pair">
                      <NumberField label="Bounce" value={bodyObj.bounce || 0} min={0} max={1} step={0.05} onChange={v => setBody({ bounce: v })} />
                      {doc.physics === 'matter' && <NumberField label="Friction" value={bodyObj.friction ?? 0.1} min={0} max={1} step={0.05} onChange={v => setBody({ friction: v })} />}
                    </div>
                    <div className="gf-pair">{num('Velocity X', 'velocityX', -5000, 5000)}{num('Velocity Y', 'velocityY', -5000, 5000)}</div>
                    <label className="gf-inlinecheck"><input type="checkbox" checked={bodyObj.gravity !== false} onChange={e => setBody({ gravity: e.target.checked })} />Gravity enabled</label>
                    <label className="gf-inlinecheck"><input type="checkbox" checked={!!bodyObj.worldBounds} onChange={e => setBody({ worldBounds: e.target.checked })} />Collide with world bounds</label>
                  </>
                )}
                {bodyType === 'static' && doc.physics === 'matter' && (
                  <div className="gf-pair">
                    <NumberField label="Bounce" value={bodyObj.bounce || 0} min={0} max={1} step={0.05} onChange={v => setBody({ bounce: v })} />
                    <NumberField label="Friction" value={bodyObj.friction ?? 0.1} min={0} max={1} step={0.05} onChange={v => setBody({ friction: v })} />
                  </div>
                )}
              </Section>
            )}
            {!['hud', 'empty', 'audio'].includes(o.type) && (
              <Section title="Script" icon={Code2} startOpen={!!o.scriptId}>
                <Field label="Attached script">
                  <select value={o.scriptId || ''} onChange={e => patch({ scriptId: e.target.value || null })}>
                    <option value="">None</option>
                    {(doc.scripts || []).map(s => <option key={s.id} value={s.id}>{s.name}{s.enabled ? '' : ' (disabled)'}</option>)}
                  </select>
                </Field>
              </Section>
            )}
            <Section title="Object" icon={Scan}>
              <Field label="Tag"><input value={o.tag || ''} onChange={e => patch({ tag: e.target.value })} /></Field>
              <Field label="Parent">
                <select value={o.parentId || ''} onChange={e => cmd.reparent(o.id, e.target.value)}>
                  <option value="">Scene root</option>
                  {scene.objects.filter(v => v.id !== o.id).map(v => <option value={v.id} key={v.id}>{v.name}</option>)}
                </select>
              </Field>
              <div className="gf-pair">
                <button type="button" onClick={() => cmd.reorder(o.id, -1)}>Send backward</button>
                <button type="button" onClick={() => cmd.reorder(o.id, 1)}>Bring forward</button>
              </div>
            </Section>
          </fieldset>
        </div>
      )}
    </>
  );
}
