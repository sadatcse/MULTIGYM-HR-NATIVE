import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { storage } from './storage';

// Thin fetch client for the HR backend. The token lives in SecureStore
// (Keychain / Keystore) on phones, localStorage in the web preview; the server URL defaults to app.json → extra.apiUrl
// and can be overridden from the login screen (useful for a local server).

const TOKEN_KEY = 'mg_token';
const SERVER_KEY = 'mg_server';

let token = null;
// Default server: EXPO_PUBLIC_API_URL from .env, else app.json extra.apiUrl.
export const DEFAULT_SERVER = (process.env.EXPO_PUBLIC_API_URL || Constants.expoConfig?.extra?.apiUrl || '').replace(/\/$/, '');
let baseUrl = DEFAULT_SERVER;
let onUnauthorized = () => {};

export const normalizeServer = (url) => {
  let u = String(url || '').trim().replace(/\/+$/, '');
  if (!u) return u;
  // Bare LAN / localhost addresses are plain http; anything else https.
  if (!/^https?:\/\//.test(u)) u = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u) ? `http://${u}` : `https://${u}`;
  return u.endsWith('/api') ? u : `${u}/api`;
};

export async function loadSession() {
  const [t, s] = await Promise.all([storage.getItem(TOKEN_KEY), storage.getItem(SERVER_KEY)]);
  token = t;
  if (s) baseUrl = s;
  return { token: t, server: baseUrl };
}

export async function setSession(newToken) {
  token = newToken;
  if (newToken) await storage.setItem(TOKEN_KEY, newToken);
  else await storage.removeItem(TOKEN_KEY);
}

export async function setServer(url) {
  const next = normalizeServer(url);
  // Choosing the .env default again clears the override, so later .env
  // changes take effect without reinstalling the app.
  if (!next || next === DEFAULT_SERVER) {
    baseUrl = DEFAULT_SERVER;
    await storage.removeItem(SERVER_KEY);
    return;
  }
  baseUrl = next;
  await storage.setItem(SERVER_KEY, baseUrl);
}

export const getServer = () => baseUrl;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body, query, form } = {}) {
  const qs = query
    ? '?' +
      Object.entries(query)
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        .join('&')
    : '';
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !form) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${baseUrl}${path}${qs}`, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  } catch {
    throw new ApiError(
      Platform.OS === 'web'
        ? `Cannot reach ${baseUrl}. The server is offline or does not allow this browser address (CORS). Use the phone app, or a local backend under Server settings.`
        : 'Cannot reach the server. Check your internet connection.',
      0,
    );
  }
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }
  if (!res.ok) {
    if ((res.status === 401 || res.status === 403) && token && path !== '/employee/login') {
      // Expired / invalid session (the backend answers 403 for a bad token).
      if (res.status === 401 || /token/i.test(data?.message || '')) onUnauthorized();
    }
    const msg = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
    throw new ApiError(msg || `Request failed (${res.status})`, res.status);
  }
  return data;
}

// Upload a picked file (expo-document-picker asset) to the S3 upload endpoint.
export async function uploadFile(asset, folder = 'leave-attachments') {
  const isImage = /^image\/(jpeg|jpg|png|webp)$/.test(asset.mimeType || '');
  const form = new FormData();
  form.append(isImage ? 'image' : 'document', { uri: asset.uri, name: asset.name || 'file', type: asset.mimeType || 'application/octet-stream' });
  const res = await api(`/upload/${isImage ? 'image' : 'document'}`, { method: 'POST', form, query: { folder } });
  return { name: asset.name, url: res?.data?.url };
}
