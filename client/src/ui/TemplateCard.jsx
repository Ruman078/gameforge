import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Pencil, Play } from 'lucide-react';
import { Loading } from './Common.jsx';

const Preview = lazy(() => import('../engine/Preview.jsx'));

export default function TemplateCard({ item, onPlay, priority = false }) {
  const [loaded, setLoaded] = useState(false);
  const [localPreview, setLocalPreview] = useState(null);
  const imgRef = useRef(null);

  useEffect(() => {
    setLoaded(false);
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [item.image]);

  const handlePlay = async event => {
    event.preventDefault();
    event.stopPropagation();
    if (onPlay) onPlay(item);
    else {
      const { createProject } = await import('../../../shared/game.js');
      setLocalPreview(createProject({ template: item.key }));
    }
  };

  const editorPath = '/editor/demo/' + item.key;

  return (
    <>
      <article className="template-card" style={{ '--card-accent': item.color }}>
        <div className="template-art">
          {!loaded && <span className="template-skeleton" aria-hidden="true" />}
          <picture>
            {item.webp && <source srcSet={item.webp} type="image/webp" />}
            <img
              ref={imgRef}
              src={item.image}
              alt={`${item.title} game scene`}
              width={960}
              height={600}
              loading={priority ? 'eager' : 'lazy'}
              fetchpriority={priority ? 'high' : 'auto'}
              decoding="async"
              className={loaded ? 'is-loaded' : ''}
              onLoad={() => setLoaded(true)}
              onError={() => setLoaded(true)}
            />
          </picture>
          <span className="genre-tag"><span aria-hidden="true" />{item.genre}</span>
          <div className="template-hover-actions">
            <button type="button" className="gf-button primary template-action-btn" onClick={handlePlay} aria-label={`Play ${item.title}`}>
              <Play size={14} fill="currentColor" /> Play
            </button>
            <Link to={editorPath} className="gf-button secondary template-action-btn" aria-label={`Edit ${item.title} in editor`}>
              <Pencil size={14} /> Edit
            </Link>
          </div>
        </div>

        <Link to={editorPath} className="template-info template-card-link">
          <div>
            <h2>{item.title}</h2>
            <p>{item.description}</p>
          </div>
          <span className="template-open" aria-hidden="true"><ChevronRight size={18} /></span>
        </Link>
      </article>

      {localPreview && (
        <Suspense fallback={<Loading>Starting game…</Loading>}>
          <Preview project={localPreview} fullscreen assetUrls={{}} onClose={() => setLocalPreview(null)} onLog={() => {}} />
        </Suspense>
      )}
    </>
  );
}
