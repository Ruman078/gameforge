import React from 'react';
import { AlertCircle, Check, HardDrive, LoaderCircle, RotateCw } from 'lucide-react';

export default function SavedIndicator({ status, isDirty, projectId, onRetry, compact = false }) {
  const isError = status === 'Save failed' || status === 'Save conflict';
  const isSaving = status === 'Saving…';
  const isLocal = !projectId;

  let tone = 'saved';
  let label = 'Saved';
  let tip = 'All changes saved to your workspace';
  let Icon = Check;

  if (isLocal) {
    tone = isDirty ? 'local-dirty' : 'local';
    label = isDirty ? 'Unsaved draft' : 'Local draft';
    tip = 'Guest workspace in browser memory — export HTML5 or sign in to save';
    Icon = HardDrive;
  } else if (isError) {
    tone = 'error';
    label = status === 'Save conflict' ? 'Error (conflict)' : 'Error';
    tip = status === 'Save conflict'
      ? 'Conflict: another tab saved newer changes. Click to retry or export a backup.'
      : 'Could not save changes. Click to retry.';
    Icon = AlertCircle;
  } else if (isSaving) {
    tone = 'saving';
    label = 'Saving…';
    tip = 'Saving changes to your workspace…';
    Icon = LoaderCircle;
  } else if (isDirty || status === 'Unsaved') {
    tone = 'saving';
    label = 'Saving…';
    tip = 'Changes queued for autosave…';
    Icon = LoaderCircle;
  }

  if (isError && onRetry) {
    return (
      <button
        type="button"
        className={'gf-saved-pill is-' + tone + (compact ? ' is-compact' : '')}
        title={tip}
        onClick={onRetry}
      >
        <Icon size={12} aria-hidden="true" />
        <span>{label}</span>
        <RotateCw size={11} aria-hidden="true" />
      </button>
    );
  }

  return (
    <span
      className={'gf-saved-pill is-' + tone + (compact ? ' is-compact' : '')}
      title={tip}
      aria-live="polite"
    >
      <Icon size={12} className={tone === 'saving' ? 'gf-spin' : ''} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
