// Penyimpanan file di Supabase Storage (bucket privat "snapin").
// File hanya keluar lewat /api/*. Kunci service_role disimpan sebagai secret Worker.
import { env } from 'cloudflare:workers';
import crypto from 'node:crypto';

const SKEMA = 'sb://';
const BUCKET = 'snapin';
const kunci = (url) => String(url).replace(SKEMA, '');
const jalur = (key) => key.split('/').map(encodeURIComponent).join('/');

function panggil(path, opts = {}) {
  const k = env.SUPABASE_SERVICE_KEY;
  if (!env.SUPABASE_URL || !k) throw new Error('SUPABASE_URL atau SUPABASE_SERVICE_KEY belum diisi');
  return fetch(env.SUPABASE_URL.replace(/\/+$/, '') + '/storage/v1' + path, {
    ...opts,
    headers: { apikey: k, authorization: 'Bearer ' + k, ...opts.headers },
  });
}

async function gagal(r, aksi) {
  throw new Error('Supabase ' + aksi + ' gagal (' + r.status + '): ' + (await r.text()).slice(0, 200));
}

export async function put(pathname, body, opts = {}) {
  let key = pathname;
  if (opts.addRandomSuffix) {
    const dot = pathname.lastIndexOf('.');
    const rnd = crypto.randomBytes(4).toString('hex');
    key = dot > 0 ? pathname.slice(0, dot) + '-' + rnd + pathname.slice(dot) : pathname + '-' + rnd;
  }
  const r = await panggil('/object/' + BUCKET + '/' + jalur(key), {
    method: 'POST',
    body,
    headers: { 'content-type': opts.contentType || 'application/octet-stream', 'x-upsert': 'true' },
  });
  if (!r.ok) await gagal(r, 'simpan');
  return { url: SKEMA + key, pathname: key, contentType: opts.contentType };
}

// Supabase mendaftar per folder, jadi awalan dipecah menjadi folder + awalan nama.
export async function list({ prefix = '' } = {}) {
  const blobs = [];
  async function telusuri(folder) {
    for (let offset = 0; ; offset += 1000) {
      const r = await panggil('/object/list/' + BUCKET, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prefix: folder, limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } }),
      });
      if (!r.ok) await gagal(r, 'daftar');
      const isi = await r.json();
      for (const o of isi) {
        const key = folder ? folder + '/' + o.name : o.name;
        if (o.id === null) {
          if (key.startsWith(prefix) || prefix.startsWith(key + '/')) await telusuri(key);
        } else if (key.startsWith(prefix)) {
          blobs.push({ url: SKEMA + key, pathname: key, size: o.metadata && o.metadata.size, uploadedAt: new Date(o.created_at) });
        }
      }
      if (isi.length < 1000) break;
    }
  }
  await telusuri(prefix.includes('/') ? prefix.slice(0, prefix.lastIndexOf('/')) : '');
  return { blobs, hasMore: false, cursor: undefined };
}

export async function del(url) {
  const prefixes = (Array.isArray(url) ? url : [url]).map(kunci);
  if (!prefixes.length) return;
  const r = await panggil('/object/' + BUCKET, {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prefixes }),
  });
  if (!r.ok) await gagal(r, 'hapus');
}

export async function get(url) {
  const r = await panggil('/object/' + BUCKET + '/' + jalur(kunci(url)));
  if (r.status === 400 || r.status === 404) return { statusCode: 404 };
  if (!r.ok) await gagal(r, 'baca');
  return { statusCode: 200, stream: r.body, blob: { contentType: r.headers.get('content-type') } };
}
