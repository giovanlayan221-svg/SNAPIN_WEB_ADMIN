import admin from './api/admin.js';
import catalog from './api/catalog.js';
import filters from './api/filters.js';
import frames from './api/frames.js';
import image_frames from './api/image-frames.js';
import img from './api/img.js';
import qris_callback from './api/qris-callback.js';
import qris from './api/qris.js';
import redeem from './api/redeem.js';
import sticker_img from './api/sticker-img.js';
import stickers from './api/stickers.js';
import template_img from './api/template-img.js';
import templates from './api/templates.js';
import themes from './api/themes.js';

const ROUTES = {
  '/api/admin': admin,
  '/api/catalog': catalog,
  '/api/filters': filters,
  '/api/frames': frames,
  '/api/image-frames': image_frames,
  '/api/img': img,
  '/api/qris-callback': qris_callback,
  '/api/qris': qris,
  '/api/redeem': redeem,
  '/api/sticker-img': sticker_img,
  '/api/stickers': stickers,
  '/api/template-img': template_img,
  '/api/templates': templates,
  '/api/themes': themes,
};

// Menerjemahkan Request Cloudflare ke (req, res) seperti yang dipakai berkas di api/.
async function jalankan(handler, request, url) {
  const headers = Object.fromEntries(request.headers);
  headers.host = url.host;
  delete headers['x-forwarded-host'];
  let body;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const teks = await request.text();
    body = teks;
    if (teks && (headers['content-type'] || '').includes('json')) {
      try { body = JSON.parse(teks); } catch (e) { return new Response('JSON tidak valid', { status: 400 }); }
    }
  }
  const req = { method: request.method, url: url.pathname + url.search, headers, query: Object.fromEntries(url.searchParams), body };
  const out = new Headers();
  let status = 200, isi = null;
  const res = {
    setHeader(k, v) { out.set(k, v); return this; },
    status(c) { status = c; return this; },
    json(d) { if (!out.has('content-type')) out.set('content-type', 'application/json; charset=utf-8'); isi = JSON.stringify(d); return this; },
    send(d) { isi = d; return this; },
    end(d) { if (d !== undefined) isi = d; return this; },
  };
  await handler(req, res);
  return new Response(status === 204 || status === 304 ? null : isi, { status, headers: out });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const handler = ROUTES[url.pathname];
    if (!handler) return env.ASSETS.fetch(request);
    try { return await jalankan(handler, request, url); }
    catch (e) { console.error(e); return new Response('Error', { status: 500 }); }
  },
};
