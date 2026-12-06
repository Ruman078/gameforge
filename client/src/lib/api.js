import { assertHostedAssetSize, assertHostedImportSize } from './uploads.js';

const base = (import.meta.env.VITE_API_BASE || '/api').replace(/\/$/, '');
let accessToken = '';
let refreshTask;
let sessionUser = null;
const listeners = new Set();
const refreshLeaseKey = 'gameforge:auth-refresh-lease';
const refreshLockName = 'gameforge:auth-refresh';
const refreshChannel = typeof window !== 'undefined' && typeof BroadcastChannel === 'function' ? new BroadcastChannel('gameforge:auth-refresh') : null;
const refreshWaiters = new Set();
const tabId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

function session(data) {
  accessToken = data?.accessToken || '';
  sessionUser = data?.user || null;
  listeners.forEach(fn => fn(sessionUser));
  return sessionUser;
}

function receiveRefresh(data) {
  if (data?.type !== 'complete') return;
  const value = data.session || null;
  session(value);
  for (const resolve of refreshWaiters) resolve({ received: true, data: value });
  refreshWaiters.clear();
}

refreshChannel?.addEventListener('message', event => receiveRefresh(event.data));

function waitForRefresh(timeoutMs) {
  return new Promise(resolve => {
    let done = false;
    const finish = result => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      refreshWaiters.delete(finish);
      resolve(result);
    };
    const timer = setTimeout(() => finish({ received: false }), timeoutMs);
    refreshWaiters.add(finish);
  });
}

async function requestRefresh() {
  const response = await fetch(base + '/auth/refresh', {method: 'POST', credentials: 'include', headers: {'X-GameForge-Request':'1'}});
  if (response.status === 204) return null;
  if (response.status === 401 || response.status === 403) return null;
  return parse(response);
}

async function publishRefreshResult(data) {
  session(data);
  refreshChannel?.postMessage({ type: 'complete', session: data || null });
  return data;
}

async function refreshWithLocalLease() {
  if (typeof localStorage === 'undefined') return publishRefreshResult(await requestRefresh());
  for (let attempt = 0; attempt < 50; attempt += 1) {
    let current;
    try { current = JSON.parse(localStorage.getItem(refreshLeaseKey) || 'null'); } catch { current = null; }
    if (current?.expiresAt > Date.now() && current.id !== tabId) {
      const result = await waitForRefresh(Math.min(current.expiresAt - Date.now() + 40, 1500));
      if (result.received) return result.data;
      continue;
    }
    const lease = { id: tabId, expiresAt: Date.now() + 15000 };
    try { localStorage.setItem(refreshLeaseKey, JSON.stringify(lease)); } catch { return publishRefreshResult(await requestRefresh()); }
    await new Promise(resolve => setTimeout(resolve, 30));
    try { current = JSON.parse(localStorage.getItem(refreshLeaseKey) || 'null'); } catch { current = null; }
    if (current?.id !== tabId) continue;
    try {
      return await publishRefreshResult(await requestRefresh());
    } finally {
      try {
        const latest = JSON.parse(localStorage.getItem(refreshLeaseKey) || 'null');
        if (latest?.id === tabId) localStorage.removeItem(refreshLeaseKey);
      } catch {/* Another tab may have cleared or replaced the lease already. */}
    }
  }
  // A browser with neither a usable local storage lease nor a successful peer
  // completion still gets one normal refresh attempt.
  return publishRefreshResult(await requestRefresh());
}

async function parse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error?.message || data.message || (typeof data.error === 'string' ? data.error : 'Request failed (' + response.status + ')'));
    error.status = response.status;
    error.code = data.error?.code || data.code;
    throw error;
  }
  return data;
}

async function refresh(failedAccessToken) {
  if (failedAccessToken && accessToken && accessToken !== failedAccessToken) {
    return { user: sessionUser, accessToken };
  }
  if (!refreshTask) refreshTask = (async () => {
    const run = async () => {
      if (failedAccessToken && accessToken && accessToken !== failedAccessToken) {
        return { user: sessionUser, accessToken };
      }
      const data = await requestRefresh();
      if (!data) session(null);
      return publishRefreshResult(data);
    };
    if (globalThis.navigator?.locks?.request) {
      return navigator.locks.request(refreshLockName, { mode: 'exclusive' }, run);
    }
    return refreshWithLocalLease();
  })().finally(() => {refreshTask = null;});
  return refreshTask;
}
async function request(path, method = 'GET', payload, options = {}) {
  const headers = {'X-GameForge-Request': '1'};
  const requestAccessToken = accessToken;
  if (requestAccessToken) headers.Authorization = 'Bearer ' + requestAccessToken;
  let body = payload;
  if (options.raw && payload !== undefined) {
    headers['Content-Type'] = payload.type || options.contentType || 'application/octet-stream';
  } else if (payload !== undefined && !(payload instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(payload);
  }
  const response = await fetch(base + path, {method, body, headers, credentials:'include'});
  if (response.status === 401 && options.retry !== false && requestAccessToken) {
    if (await refresh(requestAccessToken)) return request(path,method,payload,{...options,retry:false});
  }
  if (options.blob && response.ok) return response.blob();
  return parse(response);
}
export const api = {
  get user() {return sessionUser;},
  subscribe(fn) {listeners.add(fn);return () => listeners.delete(fn);},
  async restore(){return (await refresh())?.user || null;},
  async login(email,password){return session(await request('/auth/login','POST',{email,password},{retry:false}));},
  async register(username,email,password){return session(await request('/auth/register','POST',{username,email,password},{retry:false}));},
  async googleSignIn(credential){return session(await request('/auth/google','POST',{credential},{retry:false}));},
  passwordResetStatus(){return request('/auth/password-reset/status');},
  requestPasswordReset(email){return request('/auth/password-reset','POST',{email},{retry:false});},
  resetPassword(token,password,confirmPassword){return request('/auth/password-reset/confirm','POST',{token,password,confirmPassword},{retry:false});},
  async logout(){await request('/auth/logout','POST',{});session(null);},
  async listProjects(){return (await request('/projects?limit=100')).projects;},
  getProject(id){return request('/projects/'+id);},
  getPublishedGame(id){return request('/projects/'+id+'/publish');},
  publishGame(id,html){return request('/projects/'+id+'/publish','PUT',html,{raw:true});},
  unpublishGame(id){return request('/projects/'+id+'/publish','DELETE');},
  getPublicGame(id){return request('/public/games/'+id);},
  createProject(document){return request('/projects','POST',{document});},
  saveProject(id,document,revision){return request('/projects/'+id,'PUT',{document,revision});},
  duplicateProject(id){return request('/projects/'+id+'/duplicate','POST',{});},
  deleteProject(id){return request('/projects/'+id,'DELETE');},
  async uploadAsset(id,file){assertHostedAssetSize(file);const data = new FormData();data.append('file',file);return request('/projects/'+id+'/assets','POST',data);},
  async assetUrl(id,assetId){return URL.createObjectURL(await request('/projects/'+id+'/assets/'+assetId+'/file','GET',undefined,{blob:true}));},
  deleteAsset(id,assetId){return request('/projects/'+id+'/assets/'+assetId,'DELETE');},
  async importProject(document,files=[]){assertHostedImportSize(document,files);const data=new FormData();data.append('document',JSON.stringify(document));for(const {assetId,file} of files)data.append('files',file,assetId);return request('/projects/import','POST',data);},
  async getPrefs(){return (await request('/auth/preferences')).preferences || {};},
  async setPrefs(preferences){return (await request('/auth/preferences','PATCH',{preferences})).preferences;},
  listVersions(id){return request('/projects/'+id+'/versions');},
  createVersion(id,name){return request('/projects/'+id+'/versions','POST',{name});},
  restoreVersion(id,versionId,revision){return request('/projects/'+id+'/versions/'+versionId+'/restore','POST',{revision});},
  deleteVersion(id,versionId){return request('/projects/'+id+'/versions/'+versionId,'DELETE');},
  async changePassword(currentPassword,newPassword){return session(await request('/auth/password','PATCH',{currentPassword,newPassword}));},
  async deleteAccount(password){await request('/auth/account','DELETE',{password,confirm:'DELETE'});session(null);}
};
export async function resolveAssetUrls(id, doc) {
  const urls = {};
  try {
    // Limit concurrent BYTEA downloads and share resolved object URLs across views.
    const assets = [...(doc.assets || [])];
    await Promise.all(Array.from({length: Math.min(4,assets.length)},async () => {
      while(assets.length) {const asset=assets.pop();urls[asset.id]=await api.assetUrl(id,asset.id);}
    }));
    return urls;
  } catch (error) {Object.values(urls).forEach(URL.revokeObjectURL);throw error;}
}


