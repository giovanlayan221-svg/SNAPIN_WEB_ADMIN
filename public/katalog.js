// Menu "Katalog" di halaman admin. produk.json dan pv/ dibuat dari data aplikasi.
(()=>{const $=i=>document.getElementById(i),app=$('app'),P=$('kat-produk'),T=$('kat-packs'),M=$('kat-msg'),S=$('kat-simpan');
const CAT={kolase:'Kolase',wallpaper:'Wallpaper',bingkai:'Bingkai',animasi:'Animasi',carousel:'Carousel',stiker:'Stiker'};
let DEF=null,LAMA=[],dimuat=false;
const el=(t,a={},...c)=>{const e=Object.assign(document.createElement(t),a);e.append(...c);return e};
const isian=(label,e)=>el('label',{},label,e);
const json=async u=>{const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw Error('Gagal memuat ('+r.status+')');return r.json()};
function kartu(p,o){const img=el('img',{src:'/pv/'+p.id+'.webp',alt:p.name,loading:'lazy'}),
  nama=el('input',{value:o.name||p.name}),harga=el('input',{type:'number',min:0,value:o.price??p.price}),
  desk=el('textarea',{value:o.desc||p.desc}),sembunyi=el('input',{type:'checkbox',checked:!!o.hidden});
  const c=el('div',{className:'pc'},img,el('small',{},CAT[p.cat]+' \u00b7 '+p.id),isian('Nama',nama),isian('Harga koin',harga),isian('Deskripsi',desk),el('label',{className:'hd'},sembunyi,'Sembunyikan'));
  c.ambil=()=>{const r={id:p.id},n=nama.value.trim(),d=desk.value.trim(),h=harga.value;
    if(n&&n!==p.name)r.name=n;if(d&&d!==p.desc)r.desc=d;if(h!==''&&+h!==p.price)r.price=Math.max(0,+h);if(sembunyi.checked)r.hidden=true;return r};
  return c}
const pass=()=>{let p='';try{p=localStorage.getItem('snapin_admin_pw')||''}catch(e){}return p||$('pw').value};
async function kirim(body){const r=await fetch('/api/catalog?paket=1',{method:'POST',headers:{'Content-Type':'application/json','x-admin-password':pass()},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({error:'Server gagal ('+r.status+')'}));if(!r.ok)throw Error(j.error);return j}
function lihat(src){const o=el('div',{},el('img',{src,alt:'Preview'}));o.className='zoom';o.onclick=()=>o.remove();document.body.append(o)}
function ubin(src,hapus){const i=el('img',{src,alt:'Foto produk'});i.onclick=()=>lihat(src);const d=el('div',{className:'ubin'},i);
  if(hapus){const x=el('button',{type:'button',textContent:'\u00d7',title:'Hapus foto'});x.onclick=hapus;d.append(x)}return d}
function kartuUnggahan(p){const nama=el('input',{value:p.name}),harga=el('input',{type:'number',min:0,value:p.price}),desk=el('textarea',{value:p.desc||''}),
  simpan=el('button',{type:'button',className:'btn',textContent:'Simpan'}),hapus=el('button',{type:'button',className:'btn del',textContent:'Hapus produk'}),info=el('small',{}),
  jml=el('b',{}),grid=el('div',{className:'isi'}),tambah=el('input',{type:'file',accept:'image/*',multiple:true});
  let foto=[...(p.images||[])],sibuk=false;
  const data=()=>({edit:true,id:p.id,name:nama.value,price:harga.value,desc:desk.value,images:foto});
  async function kerja(fn){if(sibuk)return;sibuk=true;try{await fn();info.textContent='Tersimpan'}catch(e){info.textContent=e.message+'. Muat ulang halaman lalu cek isinya.'}sibuk=false;gambar()}
  function gambar(){jml.textContent=(foto.length>1?'Bundling \u00b7 ':'')+foto.length+' foto';
    grid.replaceChildren(...foto.map((src,i)=>ubin(src,foto.length>1?e=>{const x=e.target;if(!x.dataset.y){x.dataset.y=1;x.textContent='?';return}
      kerja(async()=>{for(let j=i+1;j<foto.length;j++){info.textContent='Merapikan '+(j-i)+'/'+(foto.length-i-1);
          const r=await json('/api/catalog?paket=1&id='+p.id+'&i='+j);await kirim({id:p.id,part:j-1,data:r.data})}
        foto.splice(i,1);await kirim(data())})}:null)))}
  tambah.onchange=()=>kerja(async()=>{const files=[...tambah.files],hasil=[];info.textContent='Memeriksa gambar...';
    for(const f of files)hasil.push(await olah(f,p.cat));
    for(let n=0;n<hasil.length;n++){info.textContent='Mengunggah '+(n+1)+'/'+hasil.length;await kirim({id:p.id,part:foto.length+n,data:hasil[n].d})}
    foto.push(...hasil.map(h=>h.t));await kirim(data());tambah.value=''});
  simpan.onclick=()=>kerja(async()=>{info.textContent='Menyimpan...';await kirim(data())});
  hapus.onclick=async()=>{if(!hapus.dataset.y){hapus.dataset.y=1;hapus.textContent='Ketuk lagi';return}try{await kirim({del:p.id});muat()}catch(e){info.textContent=e.message}};
  gambar();
  return el('div',{className:'pc lebar'},el('small',{},CAT[p.cat]+' \u00b7 unggahan'),jml,grid,el('label',{},'Tambah foto',tambah),isian('Nama',nama),isian('Harga koin',harga),isian('Deskripsi',desk),simpan,hapus,info,
    p.bundle?el('small',{},'Isi '+p.bundle.length+' produk: '+p.bundle.join(', ')):'')}
/* upload: perkecil gambar, pastikan ada area foto, kirim satu per satu */
async function olah(f,cat){const i=await createImageBitmap(f),car=cat==='carousel';let q=Math.min(1,car?1350/i.height:1080/i.width),mutu=.9,d,c;
  for(let n=0;n<6;n++){c=el('canvas',{width:Math.round(i.width*q),height:Math.round(i.height*q)});c.getContext('2d').drawImage(i,0,0,c.width,c.height);d=c.toDataURL('image/webp',mutu);
    if(d.length<=1500000)break;if(mutu>.75)mutu-=.07;else q*=.85}
  if(d.length>4000000)throw Error(f.name+' terlalu besar');
  const k=Math.min(1,(car?1200:360)/c.width),t=el('canvas',{width:Math.round(c.width*k),height:Math.round(c.height*k)}),x=t.getContext('2d');x.drawImage(c,0,0,t.width,t.height);
  if(cat!=='stiker'){const px=x.getImageData(0,0,t.width,t.height).data;let n=0;for(let a=0;a<px.length;a+=4)if(px[a+3]<20||(px[a+1]>150&&px[a]<130&&px[a+2]<130))n++;
    if(n<px.length/4*.03)throw Error(f.name+': area foto hijau atau transparan tidak ditemukan')}
  return{d,t:t.toDataURL('image/webp',.8)}}
let pilihan=[];
function pratinjau(){const u=$('u-prev');u.replaceChildren(...pilihan.map((f,i)=>ubin(URL.createObjectURL(f),()=>{pilihan.splice(i,1);pratinjau()})));
  $('u-jml').textContent=pilihan.length?(pilihan.length>1?'Bundling \u00b7 ':'')+pilihan.length+' foto dipilih':''}
$('u-file').onchange=()=>{pilihan.push(...$('u-file').files);$('u-file').value='';pratinjau()};
$('u-kirim').onclick=async()=>{const m=$('u-msg'),b=$('u-kirim'),files=[...pilihan],cat=$('u-cat').value,name=$('u-nama').value.trim();m.className='msg';b.disabled=true;
  try{if(!name||!files.length)throw Error('Isi judul dan pilih gambar');
    m.textContent='Memeriksa gambar...';const hasil=[];for(const f of files)hasil.push(await olah(f,cat));
    const id='pk'+Date.now();for(let n=0;n<hasil.length;n++){m.textContent='Mengunggah '+(n+1)+'/'+hasil.length;await kirim({id,part:n,data:hasil[n].d})}
    await kirim({id,cat,name,price:$('u-harga').value,desc:$('u-desk').value,images:hasil.map(h=>h.t),count:hasil.length});
    m.textContent='Berhasil. Produk ada di menu Katalog.';m.className='msg ok';dimuat=false;$('u-nama').value=$('u-desk').value='';pilihan=[];pratinjau()}
  catch(e){m.textContent=e.message;m.className='msg err'}b.disabled=false};
function paket(q){const koin=el('input',{type:'number',min:1,value:q.coins||''}),harga=el('input',{type:'number',min:1000,value:String(q.price||'').replace(/\D/g,'')}),label=el('input',{value:q.label||''}),
  hapus=el('button',{type:'button',className:'btn del',textContent:'Hapus'});
  const c=el('div',{className:'pc'},isian('Koin',koin),isian('Harga Rp',harga),isian('Label',label),hapus);
  hapus.onclick=()=>c.remove();
  c.ambil=()=>({coins:+koin.value,price:'Rp'+(+harga.value).toLocaleString('id-ID'),label:label.value.trim()});return c}
$('kat-tambah').onclick=()=>T.append(paket({}));
let dipilih=[];
const bundelApi=async body=>{const r=await fetch('/api/catalog?bundel=1',{method:'POST',headers:{'Content-Type':'application/json','x-admin-password':pass()},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({error:'Server gagal ('+r.status+')'}));if(!r.ok)throw Error(j.error)};
function daftarBundel(semua,bundel){$('b-cat').onchange=()=>daftarBundel(semua,bundel);dipilih=[];$('b-info').textContent='';
  $('b-pilih').replaceChildren(...semua.filter(p=>p.cat===$('b-cat').value).map(p=>{const cek=el('input',{type:'checkbox'});
    cek.onchange=()=>{dipilih=cek.checked?[...dipilih,p]:dipilih.filter(x=>x!==p);$('b-info').textContent=dipilih.length?dipilih.length+' produk dipilih':''};
    const img=el('img',{src:p.gambar,alt:p.name,loading:'lazy'});img.onclick=()=>lihat(p.gambar);
    return el('div',{className:'pilih'},img,el('label',{},cek,' '+p.name),el('small',{},CAT[p.cat]))}));
  $('b-ada').replaceChildren(...bundel.map(b=>{const isi=b.items.map(id=>semua.find(p=>p.id===id)).filter(Boolean),hapus=el('button',{type:'button',className:'btn del',textContent:'Hapus bundling'}),info=el('small',{});
    hapus.onclick=async()=>{if(!hapus.dataset.y){hapus.dataset.y=1;hapus.textContent='Ketuk lagi';return}try{await bundelApi({del:b.id});muat()}catch(e){info.textContent=e.message}};
    return el('div',{className:'pc'},el('b',{},b.name),el('small',{},(b.price?b.price+' koin':'Gratis')+' \u00b7 '+isi.length+' produk: '+isi.map(p=>p.name).join(', ')),el('div',{className:'isi'},...isi.map(p=>ubin(p.gambar))),hapus,info)}))}
$('b-buat').onclick=async()=>{const m=$('b-msg'),b=$('b-buat'),name=$('b-nama').value.trim();m.className='msg';b.disabled=true;
  try{if(dipilih.length<2||!name)throw Error('Centang minimal 2 produk dan isi nama bundling');m.textContent='Menyimpan...';
    await bundelApi({cat:$('b-cat').value,name,price:$('b-harga').value,items:dipilih.map(p=>p.id)});
    $('b-nama').value='';await muat();m.textContent='Bundling jadi.';m.className='msg ok'}
  catch(e){m.textContent=e.message;m.className='msg err'}b.disabled=false};
async function muat(){M.textContent='Memuat...';M.className='msg';S.disabled=$('kat-tambah').disabled=true;
  try{const[d,c,pk]=await Promise.all([json('/produk.json'),json('/api/catalog'),json('/api/catalog?paket=1').catch(()=>({items:[]}))]);
    DEF=d;LAMA=c.products||[];
    const unggahan=(pk.items||[]).map(kartuUnggahan);let bdErr='';const bd=await json('/api/catalog?bundel=1').catch(e=>{bdErr=e.message;return{items:[]}});daftarBundel([...(pk.items||[]).map(p=>Object.assign({},p,{gambar:(p.images||[])[0]||''})),...d.items.map(p=>Object.assign({},p,{gambar:'/pv/'+p.id+'.webp',name:(LAMA.find(x=>x.id===p.id)||{}).name||p.name}))],bd.items||[]);if(bdErr){$('b-msg').textContent='Daftar bundling gagal dimuat: '+bdErr;$('b-msg').className='msg err'}
    P.replaceChildren(...unggahan,...d.items.map(p=>kartu(p,LAMA.find(x=>x.id===p.id)||{})));
    const ada=c.packs&&c.packs.length?c.packs:d.packs.map(q=>({coins:q[0],price:q[1],label:q[2]}));
    T.replaceChildren(...ada.map(paket));M.textContent='';S.disabled=$('kat-tambah').disabled=false;dimuat=true}
  catch(e){M.textContent=e.message;M.className='msg err'}}
S.onclick=async()=>{const packs=[...T.children].map(c=>c.ambil());
  if(packs.some(q=>!(q.coins>0)||+q.price.replace(/\D/g,'')<1000)){M.textContent='Isi koin dan harga paket (minimal Rp1.000).';M.className='msg err';return}
  if(new Set(packs.map(q=>q.coins)).size<packs.length){M.textContent='Jumlah koin tiap paket harus beda.';M.className='msg err';return}
  const products=[...P.children].filter(c=>c.ambil).map(c=>c.ambil()).filter(r=>Object.keys(r).length>1)
    .concat(LAMA.filter(o=>!DEF.items.some(p=>p.id===o.id)));
  S.disabled=true;M.textContent='Menyimpan...';M.className='msg';
  try{let pw='';try{pw=localStorage.getItem('snapin_admin_pw')||''}catch(e){}
    const r=await fetch('/api/catalog',{method:'POST',headers:{'Content-Type':'application/json','x-admin-password':pw||$('pw').value},body:JSON.stringify({products,packs})});
    const j=await r.json();if(!r.ok)throw Error(j.error);LAMA=products;M.textContent='Tersimpan. Buka ulang aplikasi untuk melihat perubahan.';M.className='msg ok'}
  catch(e){M.textContent=e.message;M.className='msg err'}S.disabled=false};
function buka(m){app.classList.toggle('kat',m==='katalog');app.classList.toggle('unggah',m==='unggah');document.querySelectorAll('#menu [data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===m));
  if(m==='katalog'&&!dimuat)muat()}
document.querySelectorAll('#menu [data-m]').forEach(b=>b.onclick=()=>buka(b.dataset.m));
if(location.hash==='#katalog')buka('katalog');if(location.hash==='#unggah')buka('unggah');
})();
