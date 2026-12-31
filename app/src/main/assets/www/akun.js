/* Akun koin tanpa login. Isi AKUN_URL dengan alamat Worker; selama kosong fitur ini diam. */
(()=>{const AKUN_URL='https://snapin-akun.giovanlayan221.workers.dev';
if(!AKUN_URL||!window.SnapinId)return;
let data=null;
const panggil=async(p,b)=>{const r=await fetch(AKUN_URL+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(Object.assign({dev:SnapinId.id()},b))});const j=await r.json();if(!r.ok)throw Error(j.error);return j};
function simpanGambar(kode){const c=document.createElement('canvas');c.width=900;c.height=500;const x=c.getContext('2d');x.fillStyle='#fff6e6';x.fillRect(0,0,900,500);x.fillStyle='#3a1c08';x.textAlign='center';
  x.font='700 44px sans-serif';x.fillText('Kode pemulihan Snapin',450,110);x.font='700 58px monospace';x.fillText(kode,450,260);x.font='30px sans-serif';x.fillText('Rahasia. Jangan kirim ke siapa pun.',450,380);
  return !!(window.SnapinFiles&&SnapinFiles.saveImage(c.toDataURL('image/png').split(',')[1]))}
function layar(baru){const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:99999;background:#fff6e6;color:#3a1c08;padding:28px;text-align:center;overflow:auto;font-family:sans-serif';
  d.innerHTML='<h2>Kode pemulihan</h2><p style="font:700 20px monospace" data-k></p><p>Simpan kode ini dan jangan beri tahu siapa pun. Siapa yang punya kode ini bisa mengambil koinmu.</p><p data-s></p><p>Saldo: <b data-c></b> koin</p><button data-g>Simpan gambar ke galeri</button><p><input data-i placeholder="SNAP-XXXX-XXXX-XXXX" style="width:100%;padding:10px"></p><button data-p>Pulihkan dengan kode</button><p><button data-x>Saya sudah simpan</button></p>';
  const q=s=>d.querySelector('[data-'+s+']'),isi=()=>{q('k').textContent=data.kode;q('c').textContent=data.koin};isi();
  const simpan=()=>{q('s').textContent=simpanGambar(data.kode)?'Gambar kode sudah disimpan di galeri. Jaga supaya tidak dilihat orang lain.':'Gagal menyimpan, catat kodenya.'};
  q('g').onclick=simpan;q('x').onclick=()=>d.remove();
  q('p').onclick=async()=>{try{data=await panggil('/pulihkan',{kode:q('i').value});isi();q('s').textContent='Akun dipulihkan'}catch(e){q('s').textContent=e.message}};
  document.body.appendChild(d);if(baru)simpan()}
const masuk=async()=>{data=await panggil('/masuk');localStorage.setItem('snapin_points',String(data.koin));if(data.punya&&data.punya.length){const o=JSON.parse(localStorage.getItem('snapin_market')||'{}');data.punya.forEach(id=>{if(!o[id])o[id]=Date.now()});localStorage.setItem('snapin_market',JSON.stringify(o))};if(!localStorage.getItem('snapin_kode_lihat')){localStorage.setItem('snapin_kode_lihat','1');layar(true)}};
window.snapBeli=async(produk)=>{if(!data)await masuk();const j=await panggil('/beli',{produk});data=j;localStorage.setItem('snapin_points',String(j.koin));return j};
window.snapAkun=async()=>{try{if(!data)await masuk();layar(false)}catch(e){alert('Butuh koneksi internet')}};
masuk().catch(()=>{});})();
