import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Layers3 } from 'lucide-react';
import { createProject } from '../../../shared/game.js';
import { api } from '../lib/api.js';
import { templates } from '../lib/catalog.js';
import { Modal, Button, Feedback, BlankArt, CustomSelect } from '../ui/Common.jsx';

const RESOLUTION_PRESETS = [
  { value: '1280x720', label: '1280 × 720 (HD Landscape)', width: 1280, height: 720 },
  { value: '1920x1080', label: '1920 × 1080 (Full HD)', width: 1920, height: 1080 },
  { value: '800x600', label: '800 × 600 (Classic Arcade)', width: 800, height: 600 },
  { value: '1080x1920', label: '1080 × 1920 (Mobile Portrait)', width: 1080, height: 1920 },
  { value: 'custom', label: 'Custom size', width: null, height: null }
];

const GAME_TYPES = [
  { value: 'platformer', label: 'Platformer' },
  { value: 'top-down', label: 'Top-down adventure' },
  { value: 'arcade', label: 'Arcade shooter' },
  { value: 'runner', label: 'Endless runner' },
  { value: 'puzzle', label: 'Puzzle' },
  { value: 'empty', label: 'Empty 2D canvas' }
];

const PHYSICS_ENGINES = [
  { value: 'arcade', label: 'Arcade Physics' },
  { value: 'matter', label: 'Matter Physics' }
];

const TEMPLATE_DEFAULTS = {
  empty: { gameType: 'empty', physics: 'arcade', width: 1280, height: 720, background: '#28273a', genre: 'Blank', description: 'Clean empty canvas ready for custom scenes, assets, and rules.' },
  platformer: { gameType: 'platformer', physics: 'arcade', width: 1280, height: 720, background: '#1a1829' },
  arcade: { gameType: 'arcade', physics: 'arcade', width: 1280, height: 720, background: '#0e1121' },
  runner: { gameType: 'runner', physics: 'arcade', width: 1280, height: 720, background: '#231824' },
  'top-down': { gameType: 'top-down', physics: 'arcade', width: 1280, height: 720, background: '#172322' }
};

function nextDefaultName(existingNames = []) {
  const taken = new Set(existingNames.map(n => String(n).trim().toLowerCase()));
  let index = 1;
  while (taken.has(`untitled game ${index}`)) index += 1;
  return `Untitled game ${index}`;
}

export default function Wizard({ onClose, existingNames = [] }) {
  const navigate = useNavigate();
  const nameRef = useRef(null);
  const templateOptions = useMemo(() => [
    { key: 'empty', title: 'Blank project', genre: TEMPLATE_DEFAULTS.empty.genre, description: TEMPLATE_DEFAULTS.empty.description, color: '#b493ff' },
    ...templates
  ], []);

  const [template, setTemplate] = useState('empty');
  const [name, setName] = useState(() => nextDefaultName(existingNames));
  const [nameTouched, setNameTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [gameType, setGameType] = useState('empty');
  const [physics, setPhysics] = useState('arcade');
  const [preset, setPreset] = useState('1280x720');
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [background, setBackground] = useState('#28273a');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => nameRef.current?.select());
    return () => window.cancelAnimationFrame(id);
  }, []);

  const selectedMeta = templateOptions.find(t => t.key === template) || templateOptions[0];

  const normalizedExisting = useMemo(
    () => new Set(existingNames.map(n => String(n).trim().toLowerCase())),
    [existingNames]
  );

  const trimmedName = name.trim();
  const nameError = !trimmedName
    ? 'Please enter a project name.'
    : normalizedExisting.has(trimmedName.toLowerCase())
      ? `A project named “${trimmedName}” already exists.`
      : '';

  function selectTemplate(key) {
    setTemplate(key);
    const cfg = TEMPLATE_DEFAULTS[key] || TEMPLATE_DEFAULTS.empty;
    setGameType(cfg.gameType);
    setPhysics(cfg.physics);
    setWidth(cfg.width);
    setHeight(cfg.height);
    setPreset(`${cfg.width}x${cfg.height}`);
    setBackground(cfg.background);
  }

  function selectPreset(nextPreset) {
    setPreset(nextPreset);
    const matched = RESOLUTION_PRESETS.find(p => p.value === nextPreset);
    if (matched && matched.width && matched.height) {
      setWidth(matched.width);
      setHeight(matched.height);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setNameTouched(true);
    if (busy || nameError) return;
    setBusy(true);
    setError('');
    try {
      const safeHex = /^#[0-9a-fA-F]{6}$/.test(background) ? background : '#28273a';
      const document = createProject({
        name: trimmedName,
        template,
        width: Number(width) || 1280,
        height: Number(height) || 720,
        gameType,
        description: description.trim(),
        physics,
        background: safeHex
      });
      document.template = template;
      const result = await api.createProject(document);
      navigate('/editor/' + result.id);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Create a project" onClose={busy ? undefined : onClose} className="wizard">
      <form onSubmit={submit} className="gf-form" noValidate>
        <fieldset>
          <legend>Choose a starter template</legend>
          <div className="wizard-templates">
            {templateOptions.map(t => {
              const pressed = template === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => selectTemplate(t.key)}
                  style={{ '--card-accent': t.color }}
                >
                  <div className="wizard-thumb">
                    {t.image ? <img src={t.image} alt="" width={160} height={100} /> : <BlankArt />}
                    <span className="wizard-type-chip">{t.genre}</span>
                  </div>
                  <span className="wizard-tpl-title">{t.title}</span>
                </button>
              );
            })}
          </div>

          <div className="wizard-selected-preview" aria-live="polite">
            <div className="wizard-preview-media">
              {selectedMeta.image ? (
                <img src={selectedMeta.image} alt={selectedMeta.title} width={120} height={75} />
              ) : (
                <div className="wizard-preview-blank"><Layers3 size={22} /></div>
              )}
            </div>
            <div className="wizard-preview-copy">
              <div>
                <strong>{selectedMeta.title}</strong>
                <span className="wizard-type-inline">{selectedMeta.genre}</span>
              </div>
              <p>{selectedMeta.description}</p>
            </div>
          </div>
        </fieldset>

        <div className="gf-field-group">
          <label htmlFor="wizard-project-name">
            Project name
            <input
              ref={nameRef}
              id="wizard-project-name"
              placeholder="Untitled game 1"
              autoFocus
              data-autofocus
              value={name}
              onChange={e => {
                setName(e.target.value);
                if (!nameTouched) setNameTouched(true);
              }}
              aria-invalid={!!(nameTouched && nameError)}
              maxLength={100}
            />
          </label>
          {nameTouched && nameError && <p role="alert" className="gf-inline-error">{nameError}</p>}
        </div>

        <label htmlFor="wizard-project-desc">
          Description <span className="gf-optional">(optional)</span>
          <input
            id="wizard-project-desc"
            maxLength={500}
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="What is your game about?"
          />
        </label>

        <div className="wizard-res-block">
          <CustomSelect
            label="Resolution preset"
            value={preset}
            options={RESOLUTION_PRESETS}
            onChange={selectPreset}
          />
          {preset === 'custom' && (
            <div className="form-cols wizard-custom-size">
              <label>
                Width (px)
                <input
                  type="number"
                  value={width}
                  onChange={e => setWidth(e.target.value)}
                  required
                  min={160}
                  max={8192}
                />
              </label>
              <label>
                Height (px)
                <input
                  type="number"
                  value={height}
                  onChange={e => setHeight(e.target.value)}
                  required
                  min={120}
                  max={8192}
                />
              </label>
            </div>
          )}
        </div>

        <div className="wizard-advanced">
          <button
            type="button"
            className="wizard-adv-toggle"
            aria-expanded={advancedOpen}
            onClick={() => setAdvancedOpen(v => !v)}
          >
            <span>Advanced settings</span>
            <small>Game type, physics engine, background color</small>
            <ChevronDown size={16} className={advancedOpen ? 'is-rotated' : ''} aria-hidden="true" />
          </button>

          {advancedOpen && (
            <div className="wizard-adv-panel">
              <div className="form-cols">
                <CustomSelect
                  label="Game type"
                  value={gameType}
                  options={GAME_TYPES}
                  onChange={setGameType}
                  helper="Tailors default gravity and starter camera preset."
                />
                <CustomSelect
                  label="Physics engine"
                  value={physics}
                  options={PHYSICS_ENGINES}
                  onChange={setPhysics}
                  helper="Arcade is best for crisp 2D motion; Matter adds rigid bodies."
                />
              </div>
              <div className="wizard-color-field">
                <label htmlFor="wizard-bg-color">Scene background</label>
                <div className="wizard-swatch-row">
                  <input
                    id="wizard-bg-color"
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(background) ? background : '#28273a'}
                    onChange={e => setBackground(e.target.value)}
                    aria-label="Scene background color picker"
                  />
                  <span className="wizard-color-preview" style={{ backgroundColor: background }} aria-hidden="true" />
                  <input
                    type="text"
                    value={background}
                    onChange={e => setBackground(e.target.value)}
                    maxLength={7}
                    aria-label="Scene background hex code"
                    className="wizard-hex-input"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <Feedback error={error} />

        <div className="dialog-actions">
          <Button type="button" tone="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" disabled={busy || !!nameError}>
            {busy ? 'Creating…' : 'Create project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
