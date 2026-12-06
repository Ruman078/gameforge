import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Check, ChevronDown, X, LoaderCircle, Layers3 } from 'lucide-react';

export function Logo() {
  return (
    <Link className="gf-logo" to="/" aria-label="GameForge home">
      <img src="/favicon.svg" alt="" width={30} height={30} />
      <span>GameForge</span>
    </Link>
  );
}

export function Button({ children, tone = 'primary', className = '', ...props }) {
  return <button className={'gf-button ' + tone + ' ' + className} {...props}>{children}</button>;
}

export function LinkButton({ children, tone = 'primary', className = '', ...props }) {
  return <Link className={'gf-button ' + tone + ' ' + className} {...props}>{children}</Link>;
}

export function Loading({ children = 'Opening workspace…' }) {
  return <div role="status" className="gf-loading"><LoaderCircle size={20} className="gf-spin" />{children}</div>;
}

export function EditorLoading() {
  return (
    <div className="gf-editor-boot" role="status" aria-label="Preparing the editor">
      <span className="sr-only">Opening your scene editor…</span>
      <div className="gf-editor-bootbar" aria-hidden="true">
        <i className="gf-editor-boot-mark" />
        <i className="gf-editor-boot-line short" />
        <i className="gf-editor-boot-line" />
        <i className="gf-editor-boot-line medium" />
        <i className="gf-editor-boot-spacer" />
        <i className="gf-editor-boot-action" />
        <i className="gf-editor-boot-action" />
      </div>
      <div className="gf-editor-boot-workspace" aria-hidden="true">
        <aside><i /><i /><i /><i /></aside>
        <main><div><i /></div><i className="gf-editor-boot-caption" /></main>
        <aside><i /><i /><i /></aside>
      </div>
      <p>Opening your scene…</p>
      <div className="gf-desktop-notice" role="note" aria-label="Screen size notice">
        <div><strong>Best on desktop</strong><span>On mobile, use Play for a fullscreen view.</span></div>
      </div>
    </div>
  );
}

export function Feedback({ error }) {
  return error ? <div className="gf-error" role="alert">{String(error.message || error)}</div> : null;
}

export function BlankArt({ width = 1280, height = 720, compact = false }) {
  return (
    <div className={'blank-art' + (compact ? ' is-compact' : '')} aria-hidden="true">
      <div className="blank-art-frame">
        <span className="blank-art-crosshair" />
        {!compact && <small>{width} × {height} · Canvas</small>}
      </div>
    </div>
  );
}

export function CustomSelect({ label, value, options, onChange, helper, id }) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => Math.max(0, options.findIndex(o => o.value === value)));
  const wrapRef = useRef(null);
  const triggerRef = useRef(null);
  const listId = useId();
  const labelId = useId();
  const helperId = useId();
  const current = options.find(o => o.value === value) || options[0];

  useEffect(() => {
    const idx = options.findIndex(o => o.value === value);
    if (idx >= 0) setActiveIndex(idx);
  }, [value, options]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = e => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  function onTriggerKeyDown(e) {
    if (e.key === 'Tab') {
      if (open) setOpen(false);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const next = e.key === 'ArrowDown'
        ? (activeIndex + 1) % options.length
        : (activeIndex - 1 + options.length) % options.length;
      setActiveIndex(next);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (open && options[activeIndex]) {
        onChange(options[activeIndex].value);
        setOpen(false);
      } else {
        setOpen(true);
      }
    }
  }

  return (
    <div ref={wrapRef} className="gf-cselect-field">
      <span id={labelId} className="gf-cselect-label">{label}</span>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-option-${activeIndex}` : undefined}
        aria-describedby={helper ? helperId : undefined}
        className={'gf-cselect-trigger' + (open ? ' is-open' : '')}
        onClick={() => setOpen(v => !v)}
        onKeyDown={onTriggerKeyDown}
      >
        <span>{current?.label}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <ul id={listId} role="listbox" aria-labelledby={labelId} className="gf-cselect-list">
          {options.map((opt, idx) => {
            const selected = opt.value === value;
            const focused = idx === activeIndex;
            return (
              <li
                key={opt.value}
                id={`${listId}-option-${idx}`}
                role="option"
                aria-selected={selected}
                className={(selected ? 'is-selected ' : '') + (focused ? 'is-active' : '')}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <span>{opt.label}</span>
                {selected && <Check size={15} aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
      )}
      {helper && <small id={helperId} className="gf-field-help">{helper}</small>}
    </div>
  );
}

export function Modal({ title, children, onClose, className = '' }) {
  const ref = useRef(null);
  const returnFocusRef = useRef(null);
  if (returnFocusRef.current === null && typeof document !== 'undefined') {
    returnFocusRef.current = document.activeElement;
  }
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const el = ref.current;
    const previous = returnFocusRef.current;
    el.showModal();
    el.querySelector('[data-autofocus]')?.focus();

    const onCancel = event => {
      event.preventDefault();
      closeRef.current?.();
    };

    const onKeyDown = event => {
      if (event.key === 'Tab' && el) {
        const focusables = [...el.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])')]
          .filter(node => node.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    el.addEventListener('cancel', onCancel);
    el.addEventListener('keydown', onKeyDown);
    return () => {
      el.removeEventListener('cancel', onCancel);
      el.removeEventListener('keydown', onKeyDown);
      if (el.open) el.close();
      previous?.focus?.();
    };
  }, []);

  return createPortal(
    <dialog
      ref={ref}
      className={'gf-modal ' + className}
      aria-label={title}
      onClick={e => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
            onClose?.();
          }
        }
      }}
    >
      <div className="modal-header">
        <h2>{title}</h2>
        <button type="button" className="gf-icon" aria-label="Close dialog" onClick={onClose}>
          <X size={19} />
        </button>
      </div>
      {children}
    </dialog>,
    document.body
  );
}
