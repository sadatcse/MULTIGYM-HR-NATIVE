import { Platform } from 'react-native';
import { storage } from './storage';

// Thin fetch client for the HR backend. The backend URL comes only from
// EXPO_PUBLIC_API_URL in .env (restart `npx expo start` after changing it).
// The token lives in SecureStore (Keychain / Keystore) on phones,
// localStorage in the web preview — but only when "Remember me" is ticked;
// otherwise it is kept in memory and the session ends when the app closes.

const TOKEN_KEY = 'mg_token';
const LEGACY_SERVER_KEY = 'mg_server'; // old login-screen override, now removed
const EMAIL_KEY = 'mg_remember_email';

let token = null;
const baseUrl = String(process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
if (!baseUrl) console.warn('EXPO_PUBLIC_API_URL is not set in .env — the app cannot reach the backend.');
let onUnauthorized = () => {};

export async function loadSession() {
  const t = await storage.getItem(TOKEN_KEY);
  storage.removeItem(LEGACY_SERVER_KEY).catch(() => {});
  token = t;
  return { token: t, server: baseUrl };
}

export async function setSession(newToken, { remember = true } = {}) {
  token = newToken;
  if (newToken && remember) await storage.setItem(TOKEN_KEY, newToken);
  else await storage.removeItem(TOKEN_KEY);
}

// Email pre-filled on the login screen when "Remember me" was ticked.
export const getRememberedEmail = () => storage.getItem(EMAIL_KEY);
export async function setRememberedEmail(email) {
  if (email) await storage.setItem(EMAIL_KEY, email);
  else await storage.removeItem(EMAIL_KEY);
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

  const url = `${baseUrl}${path}${qs}`;
  let res;
  try {
    // On phones, multipart uploads go through XMLHttpRequest: Expo SDK 57
    // replaces the global fetch with expo/fetch, which cannot send React
    // Native's { uri, name, type } file parts ("Unsupported FormDataPart
    // implementation") — so every photo / file upload failed on phones.
    res = form && Platform.OS !== 'web' ? await xhrSend(method, url, headers, form) : await fetchSend(method, url, headers, form || (body ? JSON.stringify(body) : undefined));
  } catch {
    throw new ApiError(
      Platform.OS === 'web'
        ? `Cannot reach ${baseUrl}. The server is offline or does not allow this browser address (CORS). Use the phone app, or check EXPO_PUBLIC_API_URL in .env.`
        : form
          ? 'The upload did not go through. Check your internet connection and try again.'
          : 'Cannot reach the server. Check your internet connection.',
      0,
    );
  }
  let data = null;
  try {
    data = res.text ? JSON.parse(res.text) : null;
  } catch {
    data = { message: res.text };
  }
  if (!res.ok) {
    if ((res.status === 401 || res.status === 403) && token && !path.startsWith('/employee/login')) {
      // Expired / invalid session (the backend answers 403 for a bad token).
      if (res.status === 401 || /token/i.test(data?.message || '')) onUnauthorized();
    }
    const msg = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
    throw new ApiError(msg || (res.status === 413 ? 'The file is too large.' : `Request failed (${res.status})`), res.status);
  }
  return data;
}

async function fetchSend(method, url, headers, body) {
  const r = await fetch(url, { method, headers, body });
  return { ok: r.ok, status: r.status, text: await r.text() };
}

// React Native's XHR reads { uri } FormData parts straight from the file and
// sets the multipart Content-Type (with boundary) itself.
function xhrSend(method, url, headers, form) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.timeout = 120000;
    xhr.onload = () => resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, text: xhr.responseText || '' });
    xhr.onerror = () => reject(new Error('network'));
    xhr.ontimeout = () => reject(new Error('timeout'));
    xhr.send(form);
  });
}

// Photos are resized to at most 1600px and saved as JPEG before upload: phone
// photos are often 5–10 MB or HEIC, which the server's image endpoint refuses.
// Document-picker assets carry no width/height, so the real size is read from
// the loaded image (before, every photo was forced to 1600px wide).
async function toUploadableImage(asset) {
  const { ImageManipulator, SaveFormat } = await import('expo-image-manipulator');
  const original = await ImageManipulator.manipulate(asset.uri).renderAsync();
  const { width, height } = original;
  let image = original;
  if (Math.max(width, height) > 1600) {
    const ctx = ImageManipulator.manipulate(asset.uri);
    ctx.resize(width >= height ? { width: 1600 } : { height: 1600 });
    image = await ctx.renderAsync();
  }
  const out = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
  const base = (asset.name || 'photo').replace(/\.[^.]+$/, '') || 'photo';
  return { uri: out.uri, name: `${base}.jpg`, mimeType: 'image/jpeg' };
}

// Upload a picked file (expo-document-picker asset) to the S3 upload endpoint.
export async function uploadFile(asset, folder = 'leave-attachments') {
  let file = asset;
  if (/^image\//.test(asset.mimeType || '')) {
    try {
      file = await toUploadableImage(asset);
    } catch {
      file = asset; // keep the original if it can't be converted
    }
  }
  const isImage = /^image\/(jpeg|jpg|png|webp)$/.test(file.mimeType || '');
  if (!isImage && /^image\//.test(file.mimeType || '')) {
    throw new ApiError('This photo format cannot be uploaded. Please choose a JPG, PNG or WEBP image.', 0);
  }
  const field = isImage ? 'image' : 'document';
  const name = file.name || (isImage ? 'photo.jpg' : 'file');
  const form = new FormData();
  if (Platform.OS === 'web') {
    // Browsers need a real Blob/File; the { uri, name, type } object only works on phones.
    const blob = file === asset && asset.file ? asset.file : await (await fetch(file.uri)).blob();
    form.append(field, blob, name);
  } else {
    form.append(field, { uri: file.uri, name, type: file.mimeType || 'application/octet-stream' });
  }
  const res = await api(`/upload/${field}`, { method: 'POST', form, query: { folder } });
  return { name: asset.name || name, url: res?.data?.url };
}
