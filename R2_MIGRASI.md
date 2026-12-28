# Pindah penyimpanan ke R2

Penyimpanan sekarang lewat `lib/blob.js` (API S3 R2). Set environment variable:

- R2_ACCOUNT_ID: Account ID Cloudflare
- R2_ACCESS_KEY_ID dan R2_SECRET_ACCESS_KEY: dari R2 > Manage API tokens (Object Read & Write)
- R2_BUCKET: snapin-data
- R2_PUBLIC_URL: domain publik bucket (aktifkan Public access di bucket)

Catatan: data lama di Vercel Blob tidak ikut pindah otomatis. Halaman admin tetap sama.
Server ini berjalan di Vercel (atau host Node lain). Bukan Workers.
