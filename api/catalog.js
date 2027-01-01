import { list, del } from '../lib/blob.js';
import { cors, putAuto, readBlob, blobToken, friendlyError } from '../lib/store.js';
const PRE = 'snapin/catalog-';
export default async function handler(req, res) {
  cors(res);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-password');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const token = blobToken();
    const opt = token ? { token } : {};
    if (req.query && req.query.bundel) {
      const all = (await list({ prefix: 'snapin/bundel-', ...opt })).blobs;
      if (req.method === 'POST') {
        const pw = process.env.ADMIN_PASSWORD;
        if (!pw || req.headers['x-admin-password'] !== pw) return res.status(401).json({ error: 'Password salah' });
        const { del: hapus, cat, name, price, items } = req.body || {};
        if (hapus) {
          const b = all.filter((x) => x.pathname === 'snapin/bundel-' + hapus + '.json');
          if (b.length) await del(b.map((x) => x.url), opt);
          return res.status(200).json({ ok: true });
        }
        if (!String(name || '').trim() || !Array.isArray(items) || items.length < 2) return res.status(400).json({ error: 'Data tidak lengkap' });
        const id = 'bd' + Date.now();
        await putAuto('snapin/bundel-' + id + '.json', JSON.stringify({ id, cat: ['kolase', 'bingkai', 'wallpaper', 'animasi', 'carousel', 'stiker'].includes(cat) ? cat : undefined, name: String(name).trim().slice(0, 60), price: Math.max(0, Number(price) || 0), items: items.map(String) }), { contentType: 'application/json' });
        return res.status(200).json({ ok: true });
      }
      const data = await Promise.all(all.map(async (b) => JSON.parse((await readBlob(b.url)).buffer.toString())));
      return res.status(200).json({ items: data });
    }
    if (req.query && req.query.paket) {
      const all = (await list({ prefix: 'snapin/paket-', ...opt })).blobs;
      if (req.method === 'POST') {
        const pw = process.env.ADMIN_PASSWORD;
        if (!pw || req.headers['x-admin-password'] !== pw) return res.status(401).json({ error: 'Password salah' });
        const { del: hapus, cat, name, price, images, id: pid, part, data, count } = req.body || {};
        const okId = typeof pid === 'string' && /^pk\d+$/.test(pid);
        if (req.body && req.body.edit) {
          const lama = all.filter((x) => okId && x.pathname.startsWith('snapin/paket-' + pid));
          if (!lama.length || !String(name || '').trim()) return res.status(400).json({ error: 'Produk tidak ditemukan atau nama kosong' });
          const isi = JSON.parse((await readBlob(lama[0].url)).buffer.toString());
          Object.assign(isi, { name: String(name).trim(), price: Math.max(0, Number(price) || 0), desc: String(req.body.desc || '').slice(0, 200) });
          if (Array.isArray(images) && images.length) {
            isi.images = images; isi.count = images.length;
            const sisa = (await list({ prefix: 'snapin/paketimg-' + pid + '_', ...opt })).blobs
              .filter((x) => Number(x.pathname.split('_')[1]) >= images.length);
            if (sisa.length) await del(sisa.map((x) => x.url), opt);
          }
          await putAuto('snapin/paket-' + pid + '.json', JSON.stringify(isi), { contentType: 'application/json' });
          return res.status(200).json({ ok: true });
        }
        if (part !== undefined) {
          if (!okId || !(Number.isInteger(part) && part >= 0 && part < 2000) || !String(data).startsWith('data:image/')) return res.status(400).json({ error: 'Gambar tidak valid' });
          await putAuto('snapin/paketimg-' + pid + '_' + Number(part) + '_', data, { contentType: 'text/plain' });
          return res.status(200).json({ ok: true });
        }
        if (hapus) { const img = (await list({ prefix: 'snapin/paketimg-' + hapus + '_', ...opt })).blobs; const b = all.filter((x) => x.pathname.includes(hapus)).concat(img); if (b.length) await del(b.map((x) => x.url), opt); return res.status(200).json({ ok: true }); }
        if (!['bingkai', 'kolase', 'wallpaper', 'carousel', 'stiker'].includes(cat) || !name || !Array.isArray(images) || !images.length) return res.status(400).json({ error: 'Data tidak lengkap' });
        const id = okId ? pid : 'pk' + Date.now();
        await putAuto('snapin/paket-' + id + '.json', JSON.stringify({ id, cat, name, price: Math.max(0, Number(price) || 0), desc: String(req.body.desc || '').slice(0, 200), images, count, bundle: Array.isArray(req.body.bundle) ? req.body.bundle.map((x) => String(x).slice(0, 80)) : undefined }), { contentType: 'application/json' });
        return res.status(200).json({ ok: true });
      }
      if (req.query.id) {
        if (!/^pk\d+$/.test(req.query.id)) return res.status(400).json({ error: 'ID salah' });
        const f = (await list({ prefix: 'snapin/paketimg-' + req.query.id + '_' + Number(req.query.i) + '_', ...opt })).blobs[0];
        if (!f) return res.status(404).json({ error: 'Tidak ada' });
        return res.status(200).json({ data: (await readBlob(f.url)).buffer.toString() });
      }
      const items = await Promise.all(all.map(async (b) => JSON.parse((await readBlob(b.url)).buffer.toString())));
      return res.status(200).json({ items });
    }
    const { blobs } = await list({ prefix: PRE, ...(token ? { token } : {}) });
    blobs.sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
    if (req.method === 'POST') {
      const pw = process.env.ADMIN_PASSWORD;
      if (!pw || req.headers['x-admin-password'] !== pw) return res.status(401).json({ error: 'Password salah' });
      const { products = [], packs = [] } = req.body || {};
      await putAuto(PRE + Date.now() + '.json', JSON.stringify({ products, packs }), { contentType: 'application/json' });
      if (blobs.length) await del(blobs.map((b) => b.url), token ? { token } : {});
      return res.status(200).json({ ok: true });
    }
    if (!blobs.length) return res.status(200).json({ products: [], packs: [] });
    const { buffer } = await readBlob(blobs[0].url);
    return res.status(200).json(JSON.parse(buffer.toString()));
  } catch (e) {
    return res.status(500).json({ error: friendlyError(e) });
  }
}
