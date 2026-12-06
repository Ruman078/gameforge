import React, { lazy, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createProject, templateKinds } from '../../../shared/game.js';
import { api, resolveAssetUrls } from '../lib/api.js';
import { EditorLoading, Feedback, LinkButton } from '../ui/Common.jsx';

const Editor = lazy(() => import('../editor/Editor.jsx'));

export default function EditorRoute({ guest, handleSaveGuest, user }) {
  const { id, template } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let owned = {};
    setData(null);
    setError('');
    (async () => {
      try {
        if (guest) {
          if (!templateKinds.includes(template || 'platformer')) {
            throw Error('This template could not be found.');
          }
          const key = template || 'platformer';
          const document = createProject({ template: key });
          document.template = key;
          if (active) setData({ document, urls: {} });
        } else {
          const item = await api.getProject(id);
          owned = await resolveAssetUrls(id, item.document);
          if (active) setData({ ...item, urls: owned });
          else Object.values(owned).forEach(URL.revokeObjectURL);
        }
      } catch (e) {
        if (active) setError(e.message);
      }
    })();
    return () => {
      active = false;
      Object.values(owned).forEach(URL.revokeObjectURL);
    };
  }, [guest, id, template]);

  if (error) {
    return (
      <div className="route-error">
        <h1>Couldn’t open this project</h1>
        <Feedback error={error} />
        <LinkButton to={user ? '/projects' : '/'}>Return to {user ? 'library' : 'home'}</LinkButton>
      </div>
    );
  }
  if (!data) return <EditorLoading />;
  return (
    <Editor
      key={id || template || 'guest'}
      user={user}
      initialProject={data.document}
      projectId={guest ? null : id}
      initialRevision={data.revision || 0}
      assetUrls={data.urls}
      api={api}
      onExit={() => nav(user ? '/projects' : '/')}
      onAuthRequired={handleSaveGuest}
      onSaved={() => {}}
    />
  );
}
