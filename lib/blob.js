// Pengganti @vercel/blob: menyimpan file di Cloudflare R2 lewat API S3-nya.
// Env yang dibutuhkan: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET,
// dan R2_PUBLIC_URL (domain publik bucket, mis. https://pub-xxxx.r2.dev, tanpa / di akhir).
import { S3Client, PutObjectCommand, ListObjectsV2Command, DeleteObjectCommand } from '@aws-sdk/client-s3';
import crypto from 'node:crypto';

let client = null;
function s3() {
  if (!client) {
    client = new S3Client({
      region: 'auto',
      endpoint: 'https://' + process.env.R2_ACCOUNT_ID + '.r2.cloudflarestorage.com',
      credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
    });
  }
  return client;
}
const bucket = () => process.env.R2_BUCKET;
const pub = () => String(process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');

export async function put(pathname, body, opts = {}) {
  let key = pathname;
  if (opts.addRandomSuffix) {
    const dot = pathname.lastIndexOf('.');
    const rnd = crypto.randomBytes(4).toString('hex');
    key = dot > 0 ? pathname.slice(0, dot) + '-' + rnd + pathname.slice(dot) : pathname + '-' + rnd;
  }
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : await new Response(body).arrayBuffer());
  await s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: buf, ContentType: opts.contentType || 'application/octet-stream' }));
  return { url: pub() + '/' + key, pathname: key, contentType: opts.contentType };
}

export async function list({ prefix, cursor } = {}) {
  const r = await s3().send(new ListObjectsV2Command({ Bucket: bucket(), Prefix: prefix || '', ContinuationToken: cursor || undefined, MaxKeys: 1000 }));
  const blobs = (r.Contents || []).map((o) => ({ url: pub() + '/' + o.Key, pathname: o.Key, size: o.Size, uploadedAt: o.LastModified }));
  return { blobs, hasMore: !!r.IsTruncated, cursor: r.NextContinuationToken };
}

export async function del(url) {
  const key = String(url).replace(pub() + '/', '');
  await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
}

export async function get(url) {
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) return { statusCode: r.status };
  return { statusCode: 200, stream: r.body, blob: { contentType: r.headers.get('content-type') } };
}
