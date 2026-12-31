/* Marketplace kayu + Carousel (v97). Unduhan dan koin tersimpan di HP. */
window.snapinMarket=function(A){
const LS=localStorage, P=Math.PI*2;
const owned=()=>{try{return JSON.parse(LS.getItem('snapin_market')||'{}')}catch(e){return{}}};
const coins=()=>{const v=LS.getItem('snapin_points');return v===null?10:+v};
const el=(h)=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild};
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rr=(x,a,b,w,h,r)=>{x.beginPath();x.roundRect?x.roundRect(a,b,w,h,r):x.rect(a,b,w,h)};
const ic=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const I={kolase:'<path d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z"/>',wallpaper:'<circle cx="12" cy="12" r="9"/><circle cx="14.5" cy="9" r="1.8"/><path d="M4 16c3-5 5-4 8-1s5 1 7.5-1"/>',bingkai:'<rect x="4" y="3" width="16" height="18" rx="2"/><rect x="8" y="7" width="8" height="10"/>',animasi:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M10 9l5 3-5 3z"/>',carousel:'<rect x="7" y="5" width="10" height="14" rx="1.5"/><path d="M3 8v8M21 8v8"/>',stiker:'<path d="M4 4h16v10l-6 6H4z"/><path d="M14 20v-6h6"/>',shop:'<path d="M4 9l2-5h12l2 5M5 9v11h14V9M4 9h16M10 20v-6h4v6"/>',coin:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>'};

/* tekstur wooden dibuat di HP */
function wood(base,line,k0=1){const c=cv(512,256),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,512,256);let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;
 for(let i=0;i<130;i++){const y=r()*256,a=3+r()*9;x.strokeStyle=line;x.globalAlpha=(.08+r()*.3)*k0;x.lineWidth=.5+r()*2.5;x.beginPath();for(let k=0;k<=512;k+=16){const yy=y+Math.sin(k/512*P*(1+i%3)+i)*a;k?x.lineTo(k,yy):x.moveTo(k,yy)}x.stroke()}return c.toDataURL('image/jpeg',.85)}
const DARK=wood('#8a4a22','#3f1c08'), LIGHT=wood('#d99a5b','#8a4a1c');
document.head.appendChild(el(`<style>
.wsearch{flex:1;min-width:0;display:flex;align-items:center;gap:8px;height:48px;padding:0 8px 0 14px;background:var(--paper);border:1.5px solid var(--line);border-radius:99px;color:var(--plum)}
.wd .wsearch input,html[data-theme] .wd .wsearch input{flex:1;min-width:0;border:0!important;box-shadow:none!important;background:transparent!important;padding:0;outline:0;font-weight:500}
.wd .wsearch [data-clear]{width:32px;height:32px;padding:5px;border:0!important;border-radius:50%!important;flex:none}.wd [hidden]{display:none!important}
.wd .wfbtn{height:48px;display:flex;align-items:center;gap:6px;border-radius:99px}.wd .wfbtn.act{background:var(--pink-deep)!important;color:#fff!important}
.wd .wgrid .wwide{grid-column:1/-1}.wd .wgrid .wwide canvas{height:auto}
.wfil p{font-size:13px;text-align:center;margin:18px 10px}.wfil h4{margin:22px 0 10px;font-size:16px}
.wd .wchips{display:flex;flex-wrap:wrap;gap:10px}.wd .wchips button{border-radius:99px;padding:11px 20px}.wd .wfoot{display:flex;flex-direction:column;gap:10px;margin-top:34px}
.wd .wfoot .wapply{background:var(--pink-deep)!important;color:#fff!important;border-radius:99px;padding:15px}.wd .wfoot .wreset{background:transparent!important;border:0!important}
.wd.ced{padding-left:0;padding-right:0;padding-bottom:16px}.ced .whead{padding:0 14px}.ced .cstage{overflow-x:auto;margin:12px 0}.ced .cstage canvas{height:44vh;touch-action:none;display:block;margin:0 auto}
.wd.ced .wp-dock button{border-radius:12px}.wd.ced .wp-tabs button{border:0;background:transparent}.wd.ced .wp-tabs button.sel{background:var(--pink-deep)!important;color:#fff!important}
.ced .cchint{font-size:12px;text-align:center;margin:0 14px 8px}.wd .cgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.wd .cgrid button{aspect-ratio:1;padding:6px}.cgrid img{width:100%;height:100%;object-fit:contain}
.wd .csw{width:52px;height:52px;flex:none;padding:0;background-size:cover!important}.wd .cdot{width:34px;height:34px;border-radius:50%;padding:0;flex:none}
.wd.ctext input{width:100%;box-sizing:border-box;height:52px;margin:16px 0}
.wd{position:fixed;inset:0;z-index:900;overflow:auto;background:var(--cream);color:var(--plum);padding:calc(env(safe-area-inset-top,0px) + 14px) 14px 40px;box-sizing:border-box}
.wd button,.wd input,.wd select,.wplank,.wbtn{background:var(--paper);color:var(--plum);border:1.5px solid var(--line);border-radius:14px;font:700 14px inherit;padding:9px 13px}
.wd button.on{background:var(--pink-deep);color:#fff}
.whead{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px}.whead h2{margin:0;font-size:17px}.whead>button{justify-self:start}.whead>.wbtn{justify-self:end}
.wd .wx{flex-wrap:wrap;overflow:visible;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:0 0 14px}
.wd .wcat{min-width:0;width:100%;height:62px;justify-content:center;white-space:nowrap;padding:6px 2px}
.wd .wgrid{gap:10px;align-items:stretch}
.wd .wcard{display:flex;flex-direction:column;min-width:0}
.wd .wcard canvas{width:100%;height:210px;object-fit:contain}
.wd .wgrid.one .wcard canvas{height:auto}
.wd .wmeta{flex-direction:column;gap:2px;margin-top:8px}.wd .wmeta span:last-child{font-weight:500;opacity:.8}
.wsub{margin:22px 0 8px;text-align:center;font-size:13px}.wup button{flex:1}
.wboard{display:none!important}
html[data-theme="wood"] .wd .wboard{display:block!important;width:100%!important;max-width:360px;height:auto!important;margin:8px auto 0;flex:none;filter:drop-shadow(0 8px 10px rgba(46,21,5,.35))}
html[data-theme="wood"] .wmk .whead h2{visibility:hidden}
.wd .wadd{align-items:center;justify-content:center;gap:8px;min-height:210px;text-align:center;border-style:dashed!important}.wd .wadd small{font-weight:500}
.wd .wcard img{width:100%;height:170px;object-fit:contain;background:#c9bfd6;border-radius:8px}.wd .whead .wbtn{white-space:nowrap}
.wd{animation:win .25s ease}@keyframes win{from{transform:translateX(24px);opacity:0}}
.wd.searching .wx{display:none}
.wd .wtag{align-self:flex-start;font-size:10px;font-weight:700;padding:2px 8px;margin-top:6px;border-radius:99px;background:var(--pink-deep);color:#fff}
.wd .wname{font-size:13px;margin-top:4px}.wd .wprice{font-size:15px;font-weight:800;color:var(--pink-deep)}
.wstage{display:flex;justify-content:center;margin:10px -14px;padding:16px;background:var(--paper)}.wstage canvas{max-width:100%;max-height:46vh;border-radius:10px}
.wbox{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:12px;margin-bottom:10px}.wbox h3,.wbox h4{margin:4px 0}.wbox p{margin:4px 0}
.wbox dl{display:grid;grid-template-columns:90px 1fr;gap:6px;margin:6px 0 0;font-size:13px}.wbox dd{margin:0}
.wbig{font-size:24px;font-weight:800;color:var(--pink-deep)}
.wdet{padding-bottom:96px}.wbar{position:fixed;left:0;right:0;bottom:0;padding:10px 14px calc(env(safe-area-inset-bottom,0px) + 10px);background:var(--paper);border-top:1px solid var(--line)}
.wd .wbar button{width:100%;background:var(--pink-deep);color:#fff}
.wd .wpack{align-items:center;gap:3px;padding:14px 8px!important}.wd .wpack .wtag{align-self:center;margin:0 0 6px}
.toast{top:calc(env(safe-area-inset-top,0px) + 10px)!important;bottom:auto!important;left:12px!important;right:12px!important;width:auto!important;max-width:none!important;transform:none!important;text-align:left!important;border-radius:18px!important;padding:14px 16px!important;background:#fff!important;color:#1d1420!important;box-shadow:0 10px 30px rgba(0,0,0,.25)!important}
.wbtn{display:flex;align-items:center;gap:6px}
.wd svg,.wbtn svg{width:22px;height:22px;flex:none}
.wsign{display:block;width:max-content;margin:8px auto;text-align:center;padding:9px 34px!important;position:relative}
.toast{z-index:9500!important}
.wrow{display:flex;gap:8px;align-items:center}.wx{overflow-x:auto;padding:4px 0 10px}
.wcat{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:82px;font-size:12px!important}
.wgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.wgrid.one{grid-template-columns:1fr}
.wcard{padding:8px!important;text-align:left}.wcard canvas{width:100%;height:auto;border-radius:8px;display:block}
.wmeta{display:flex;justify-content:space-between;gap:6px;margin-top:7px;font-size:12px}
.wd .wx{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important;gap:8px;margin:0 -14px;padding:2px 14px 14px;scrollbar-width:none}
.wd .wx::-webkit-scrollbar{display:none}.wd.searching .wx{display:none!important}
.wd .wcat{flex:0 0 auto;flex-direction:row;width:auto;height:46px;gap:8px;padding:0 16px;border-radius:99px!important;font-size:13px!important}
.wd .wcard{padding:7px 7px 10px!important;border-radius:22px!important;box-shadow:0 5px 0 #8a4f22;overflow:hidden}
.wd .wcard:active{transform:translateY(3px);box-shadow:0 2px 0 #8a4f22}
.wd .wshot{position:relative;display:block;padding:14px 10px;border-radius:16px;background:radial-gradient(circle at 50% 35%,#fff3df,#e3b57c)}
.wd .wcard .wshot canvas{width:100%;height:186px;object-fit:contain;filter:drop-shadow(0 6px 5px rgba(46,21,5,.35))}
.wd .wgrid.one .wcard .wshot canvas{height:auto}
.wd .wcard .wname{font-size:14px;line-height:1.25;margin:10px 4px 8px;flex:1}
.wd .wcard .wprice{align-self:stretch;margin:0 2px;padding:7px 0;border-radius:12px;text-align:center;font-size:13px;background:#5a2a0e;color:#fff3e0}
</style>`));

/* unggahan sendiri: satu kartu per kategori. Kotak foto = warna hijau polos (#00FF00) atau transparan */
const UP={bingkai:['Unggah bingkai','image/*','Gambar dengan area foto hijau'],animasi:['Unggah animasi','video/*','Video layar hijau, 1 area foto'],kolase:['Unggah kolase','image/*','Gambar dengan area foto hijau'],wallpaper:['Unggah wallpaper','image/*','Gambar dengan area foto hijau'],stiker:['Unggah stiker','image/*','PNG transparan']};
const read=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});
const img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
const firstFrame=u=>new Promise((ok,no)=>{const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';const t=setTimeout(no,10000);v.onloadeddata=()=>{v.currentTime=Math.min(.3,(v.duration||1)/2)};v.onseeked=()=>{clearTimeout(t);const c=cv(v.videoWidth,v.videoHeight);c.getContext('2d').drawImage(v,0,0);ok(c.toDataURL('image/png'))};v.onerror=no;v.src=u});
const addTpl=r=>{if(!A.TPL.some(t=>t.id===r.id))A.TPL.unshift({id:r.id,name:r.name,kind:r.kind,W:r.W,H:r.H,set:'mine',setName:'Buatanku',bg:{grad:['#ffffff','#ffffff']},slots:r.slots,overlay:r.dataURL,_bi:false})};
A.AssetStore.all('tpl').then(l=>l.forEach(addTpl)).catch(()=>{});
async function upload(k,file){
 const id='a_up_'+Date.now(),name=file.name.replace(/\.[^.]+$/,'').slice(0,30),base={id,name,nameCustom:true,createdAt:Date.now()};
 if(file.size>(k==='animasi'?20:15)*1048576)return A.toast('File terlalu besar');
 let url=await read(file);
 if(k==='stiker'){await A.AssetStore.add(Object.assign(base,{type:'sticker',dataURL:url}));await A.loadCustomAssets();return true}
 const video=k==='animasi'?url:null;if(video)url=await firstFrame(url);
 if(k==='wallpaper'){const i=await img(url),c=cv(1080,2340),q=Math.max(1080/i.width,2340/i.height);c.getContext('2d').drawImage(i,(1080-i.width*q)/2,(2340-i.height*q)/2,i.width*q,i.height*q);url=c.toDataURL('image/png')}
 const r=await A.FrameDetect.process(url),n=r.areas?r.areas.length:0;
 if(r.tooMany||!n)return A.toast(r.tooMany?'Area foto maksimal 6':'Area hijau tidak ditemukan');
 if(video&&n!==1)return A.toast('Bingkai animasi harus 1 area foto');
 if(k==='bingkai'||video)await A.AssetStore.add(Object.assign(base,{type:'frame',kind:video?'video':'photo',video,dataURL:r.dataURL,width:r.width,height:r.height,areas:r.areas,ratio:'any'}));
 else{const t=Object.assign(base,{type:'tpl',kind:k,dataURL:r.dataURL,W:r.width,H:r.height,slots:r.areas.map(a=>({x:a.x/r.width-.004,y:a.y/r.height-.004,w:a.width/r.width+.008,h:a.height/r.height+.008,r:0}))});await A.AssetStore.add(t);addTpl(t)}
 await A.loadCustomAssets();return true}
async function mine(k,grid,refresh,token){
 const type=k==='stiker'?'sticker':k==='bingkai'||k==='animasi'?'frame':'tpl';
 const list=(await A.AssetStore.all(type)).filter(a=>!String(a.id).startsWith('a_mk_')&&(type!=='frame'||(a.kind==='video')===(k==='animasi'))&&(type!=='tpl'||a.kind===k));
 if(k!==cat||!grid.isConnected)return;
 grid.querySelectorAll('[data-mine]').forEach(e=>e.remove());
 const card=el(`<button class="wcard wadd" data-mine>${ic('<path d="M12 5v14M5 12h14"/>')}<b>${UP[k][0]}</b><small>${UP[k][2]}</small></button>`);
 const inp=el(`<input type="file" accept="${UP[k][1]}" hidden>`);
 card.onclick=()=>inp.click();
 inp.onchange=async()=>{const f=inp.files[0];if(!f)return;card.disabled=true;A.toast('Memproses…');try{if(await upload(k,f)){A.toast('Berhasil diunggah');refresh()}}catch(e){A.toast('Gagal mengunggah')}card.disabled=false;inp.value=''};
 const cards=[card].concat(list.map(a=>{const c=el('<div class="wcard wplank" data-mine><img alt=""><div class="wmeta"><span></span></div><button>Hapus</button></div>');c.querySelector('img').src=a.dataURL;c.querySelector('span').textContent=a.name||'Unggahan';let sure=false;
  c.querySelector('button').onclick=async e=>{if(!sure){sure=true;e.target.textContent='Ketuk lagi';return}await A.AssetStore.remove(a.id);const i=A.TPL.findIndex(t=>t.id===a.id);if(i>=0)A.TPL.splice(i,1);await A.loadCustomAssets();refresh()};return c}));
 grid.querySelectorAll(':scope>p').forEach(p=>p.remove());grid.prepend(...cards);grid.appendChild(inp);inp.setAttribute('data-mine','')}

/* aset stiker Snapin sebagai ornamen */
const ART=(A.BUILTIN_STICKERS||[]).filter(x=>String(x.id).startsWith('el-')&&!String(x.id).startsWith('el-3d'));
const pics=ART.filter((_,i)=>i%Math.max(1,Math.floor(ART.length/24))===0).map(a=>{const im=new Image();im.src=a.src;return im});
function orn(x,seed,W,H,size){[[.08,.07],[.92,.1],[.06,.93],[.93,.9],[.5,.04]].forEach(([u,v],i)=>{const im=pics[(seed+i*5)%pics.length];if(!im||!im.complete||!im.width)return;const q=size/Math.max(im.width,im.height);x.drawImage(im,u*W-im.width*q/2,v*H-im.height*q/2,im.width*q,im.height*q)})}
/* template baru: wallpaper, kolase, bingkai */
const SETS=[['Ceri Manis',{pat:{type:'gingham',c1:'#fff6f6',c2:'#e06377',size:2.4,line:2}},['cherry','bow','glitter','cherry']],['Mawar Krem',{pat:{type:'linen',c1:'#f6e7d3',c2:'#ffffff',size:2,line:2}},['rose','leaf','pearl','rose']],['Denim Bintang',{pat:{type:'denim',c1:'#35618f',c2:'#a9c8ee',size:2,line:2}},['glitter','ruby','washi','bow']],['Renda Ungu',{pat:{type:'dots',c1:'#8d78b8',c2:'#f3ecff',size:2.2,line:2}},['lace','bow','pearl','strand']],['Kebun Sage',{pat:{type:'linen',c1:'#b9cba6',c2:'#ffffff',size:2.2,line:2}},['leaf','rose','leaf','pearl']],['Langit Pagi',{pat:{type:'gingham',c1:'#f4faff',c2:'#6fa8dc',size:2.2,line:2}},['bow','glitter','pearl','glitter']],['Peach Soda',{pat:{type:'dots',c1:'#f4a27e',c2:'#fff1e6',size:2.2,line:2}},['cherry','washi','ruby','bow']],['Malam Pesta',{pat:{type:'denim',c1:'#2b2440',c2:'#7a6aa8',size:2.2,line:2}},['glitter','strand','ruby','glitter']]];
const AT=[[.16,.1],[.84,.12],[.14,.92],[.85,.9]];
const slot=(x,y,w,h,r)=>({x,y,w,h,rot:r,polaroid:true});
SETS.forEach(([n,bg,d],k)=>{const decor=d.map((rl,i)=>({rl,x:AT[i][0],y:AT[i][1],w:.26,rot:i%2?10:-10}));
 A.TPL.unshift({id:'n-w'+k,name:n,kind:'wallpaper',set:'baru',setName:'Terbaru',bg,slots:[slot(.16,.28,.68,.46,k%2?2:-2)],decor,_bi:false},
  {id:'n-k'+k,name:n,kind:'kolase',set:'baru',setName:'Terbaru',W:1080,H:1920,bg,slots:[slot(.1,.09,.62,.23,-3),slot(.28,.39,.62,.23,3),slot(.1,.69,.62,.23,-2)],decor})});

/* produk */
const tpl=(set)=>A.TPL.find(t=>t.set===set&&t.n===3);
function drawTpl(set,c){const t=tpl(set),b=cv(1080,1920);A.tplDraw(b.getContext('2d'),1080,1920,t,[],{bg:true,placeholder:true});c.width=300;c.height=533;c.getContext('2d').drawImage(b,0,0,300,533)}
const cherry=(x,a,b,s)=>{x.strokeStyle='#4f7a35';x.lineWidth=s/8;x.beginPath();x.moveTo(a-s/2,b);x.lineTo(a,b-s);x.lineTo(a+s/2,b);x.stroke();x.fillStyle='#b81f36';[-1,1].forEach(k=>{x.beginPath();x.arc(a+k*s/2,b,s*.38,0,P);x.fill()})};
const star=(x,a,b,r,col)=>{x.beginPath();for(let i=0;i<10;i++){const g=i*Math.PI/5-Math.PI/2,q=i%2?r*.45:r;x.lineTo(a+Math.cos(g)*q,b+Math.sin(g)*q)}x.closePath();x.fillStyle=col;x.fill()};
const THEMES={polos:{bg:'#fff8ef',dot:null},biru:{bg:'#cfe3f7',dot:'#fff'},maroon:{bg:'#8e1c2c',dot:'#fbeee6'},jati:{wood:1},hijau:{bg:'#b9cba6',dot:'#f5f7ee'},peach:{bg:'#f7b79a',dot:'#fff1e6'}};
const CAR=window.SNAPIN_CAR;
let woodImg=new Image();woodImg.src=DARK;
function paintTheme(x,k,W,H){paintBase(x,k,W,H);if(W<=H*.9)return;const n=Math.max(1,Math.round(W/(H*.8))),u=W/n;for(let i=0;i<n;i++){x.save();x.translate(i*u,0);orn(x,k.length*3+i*3,u,H,H*.13);x.restore()}}
function paintBase(x,k,W,H){const t=THEMES[k];if(t.wood){x.fillStyle=x.createPattern(woodImg,'repeat')||'#8a4a22';x.fillRect(0,0,W,H);return}x.fillStyle=t.bg;x.fillRect(0,0,W,H);if(t.dot){x.fillStyle=t.dot;for(let j=40,r=0;j<H;j+=110,r++)for(let i=r%2*60;i<W;i+=120){x.beginPath();x.arc(i,j,15,0,P);x.fill()}}}
function carPrev(k){return c=>{c.width=720;c.height=300;const d=()=>{const x=c.getContext('2d');x.setTransform(300/1350,0,0,300/1350,0,0);CAR.paint(x,k,3,{},false)};d();CAR.ready(k).then(d)}}
function frameArt(kind){const c=cv(600,1800),x=c.getContext('2d');if(kind==='malam'){const g=x.createLinearGradient(0,0,0,1800);g.addColorStop(0,'#141a3c');g.addColorStop(1,'#5b3a72');x.fillStyle=g;x.fillRect(0,0,600,1800);for(let i=0;i<70;i++)star(x,(i*193)%580+10,(i*479)%1780+10,i%9?4:13,'#ffe9a8');[0,1,2].forEach(i=>{const y=60+i*520;x.strokeStyle='#e8c46a';x.lineWidth=6;x.strokeRect(46,y-14,508,478);x.clearRect(60,y,480,450)});x.font='700 70px "Dancing Script",cursive';x.textAlign='center';x.fillStyle='#ffe9a8';x.fillText('snapin night',300,1715);return c}if(kind==='jati'){x.drawImage(woodImg,0,0,1200,1800)}else{const [bg,ln]={langit:['#f4faff','rgba(80,140,210,.4)'],sage:['#f5f7ee','rgba(110,145,90,.42)']}[kind]||['#fff4f6','rgba(235,110,150,.35)'];x.fillStyle=bg;x.fillRect(0,0,600,1800);x.fillStyle=ln;for(let i=0;i<600;i+=80)x.fillRect(i,0,40,1800);for(let j=0;j<1800;j+=80)x.fillRect(0,j,600,40)}
 [0,1,2].forEach(i=>{const y=60+i*520;x.fillStyle='#fff3dd';x.fillRect(48,y-12,504,474);x.clearRect(60,y,480,450)});cherry(x,100,1700,60);cherry(x,500,1700,60);x.font='700 56px "Dancing Script",cursive';x.textAlign='center';x.fillStyle=kind==='jati'?'#ffe2bd':'#8a3558';x.fillText('snapin',300,1715);return c}
const dieCut=draw=>{const art=cv(300,300),g=art.getContext('2d');g.translate(150,150);draw(g);const w=cv(300,300),h=w.getContext('2d');h.drawImage(art,0,0);h.globalCompositeOperation='source-in';h.fillStyle='#fff';h.fillRect(0,0,300,300);const c=cv(300,300),x=c.getContext('2d');x.shadowColor='rgba(46,21,5,.3)';x.shadowBlur=8;x.shadowOffsetY=4;for(let i=0;i<16;i++)x.drawImage(w,Math.cos(i*P/16)*11,Math.sin(i*P/16)*11);x.shadowColor='transparent';x.drawImage(art,0,0);return c};
const dot=(g,a,b,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(a,b,r,0,P);g.fill()};
const face=(g,y)=>{dot(g,-28,y,9,'#2e1505');dot(g,28,y,9,'#2e1505');dot(g,-52,y+18,11,'#ff8fa8');dot(g,52,y+18,11,'#ff8fa8');g.strokeStyle='#2e1505';g.lineWidth=6;g.lineCap='round';g.beginPath();g.arc(0,y+10,14,.2,Math.PI-.2);g.stroke()};
const bow=(g,c,d)=>{g.fillStyle=c;[-1,1].forEach(k=>{g.beginPath();g.moveTo(0,0);g.bezierCurveTo(k*70,-100,k*150,-60,k*118,0);g.bezierCurveTo(k*150,70,k*70,90,0,0);g.fill();g.beginPath();g.moveTo(k*8,10);g.lineTo(k*80,115);g.lineTo(k*40,105);g.lineTo(k*22,130);g.fill()});dot(g,0,0,30,d)};
const word=(t,c)=>g=>{g.rotate(-.1);g.fillStyle=c;rr(g,-125,-58,250,116,58);g.fill();g.fillStyle='#fff3dd';g.font='700 '+(t.length>7?46:58)+'px "Dancing Script",cursive';g.textAlign='center';g.textBaseline='middle';g.fillText(t,0,4)};
function stickArt(kind){const D={ceri:[g=>{cherry(g,0,50,150);face(g,45)},g=>bow(g,'#e0607a','#b83a5c'),g=>{g.fillStyle='#e8455f';g.beginPath();g.moveTo(0,110);g.bezierCurveTo(-190,-10,-80,-150,0,-55);g.bezierCurveTo(80,-150,190,-10,0,110);g.fill();face(g,-20)},g=>bow(g,'#6fa8dc','#3f74ad')],
 star:['#ffd93d','#f4a27e','#b9cba6','#d99a5b'].map(c=>g=>{star(g,0,0,125,c);face(g,-8)}),
 kata:[word('bestie','#e0607a'),word('lucu banget','#5a2a0e'),word('our day','#3f74ad'),word('cheese','#6e9155')]};return (D[kind]||D.ceri).map(dieCut)}
const WALL={jati:{f:'#c9713d',line:'#8a4f22',ink:'#5a2a0e',star:'#f2b441'},maroon:{f:'#d9848c',line:'#8e1c2c',ink:'#8e1c2c',star:'#f6d9a8'},hijau:{f:'#7f9a68',line:'#5f7a4b',ink:'#3f5436',star:'#fffaf0'},peach:{f:'#ee8a68',line:'#c4603f',ink:'#8a3a22',star:'#fff1e6'}};
function wallPaint(x,k,W,H){const c=WALL[k]||WALL.jati;x.save();x.scale(W/1080,H/2160);
 paintBg(x,{jati:11,maroon:1,hijau:6,peach:12}[k]??11,1080,2160);
 x.save();x.shadowColor='rgba(60,20,5,.3)';x.shadowBlur=36;x.shadowOffsetY=16;x.fillStyle='#fffaf0';x.beginPath();x.moveTo(75,1010);x.arc(540,1010,465,Math.PI,0);x.lineTo(1005,1735);x.lineTo(75,1735);x.closePath();x.fill();x.restore();
 for(let a=0;a<=14;a++){const t=Math.PI+a*Math.PI/14;x.fillStyle='#fffaf0';x.beginPath();x.arc(540+465*Math.cos(t),1010+465*Math.sin(t),34,0,7);x.fill()}
 const put=(px,py,q,r,fn)=>{x.save();x.translate(px,py);x.rotate(r);x.scale(q,q);fn();x.restore()};
 put(540,540,1.25,0,()=>bow(x,c.f,c.ink));put(135,1760,.9,-.25,()=>cherry(x,0,0,150));put(950,1750,.75,.25,()=>cherry(x,0,0,150));
 x.fillStyle='#fffaf0';x.beginPath();x.roundRect?x.roundRect(230,1800,620,200,40):x.rect(230,1800,620,200);x.fill();
 x.textAlign='center';x.textBaseline='alphabetic';x.fillStyle=c.ink;x.font='700 120px "Dancing Script",cursive';x.fillText('hari manis',540,1925);x.font='600 30px sans-serif';x.fillText('SNAPIN MEMORIES',540,1975);x.restore()}
const ITEMS=[
 ['carousel','pik','Piknik Stroberi',0,'pik','Carousel 3 slide dengan ornamen.'],
 ['carousel','pnk','Pink Manis',5,'pnk','Carousel 3 slide dengan ornamen.'],
 ['carousel','vtg','Vintage Cokelat',5,'vtg','Carousel 3 slide dengan ornamen.'],
 ['carousel','lgt','Langit Ceria',5,'lgt','Carousel 3 slide dengan ornamen.'],
 ['bingkai','f5','Malam Bintang',4,'malam','Bingkai strip 3 foto bertema langit malam.'],['carousel','c7','Malam Berbintang',5,'malam','Navy dan emas dengan bintang. 11 bingkai foto.'],
 ['kolase','k1','Ceri Perangko',0,'v96ceri','5 susunan kolase, 2 sampai 8 foto.'],['kolase','k2','Polkadot Label',3,'v96polka','4 susunan, 1 sampai 4 foto.'],['kolase','k3','Scrapbook Manis',5,'v96manis','4 susunan, 1 sampai 4 foto.'],
 ['wallpaper','w1','Kayu Hangat',0,'w97jati','Wallpaper wooden dengan satu foto.'],['wallpaper','w2','Polkadot Maroon',3,'w97maroon','Wallpaper polkadot dengan satu foto.'],
 ['wallpaper','w3','Sage Ceri',0,'w97hijau','Wallpaper sage dengan jendela foto lengkung.'],['wallpaper','w4','Peach Ceri',3,'w97peach','Wallpaper peach dengan jendela foto lengkung.'],
 ['bingkai','f1','Gingham Pink',0,'pink','Bingkai strip 3 foto.'],['bingkai','f2','Wooden',5,'jati','Bingkai strip 3 foto bertema kayu.'],
 ['bingkai','f3','Gingham Langit',0,'langit','Bingkai strip 3 foto biru.'],['bingkai','f4','Gingham Sage',3,'sage','Bingkai strip 3 foto hijau sage.'],
 ['carousel','c5','Sage Dots',0,'hijau','Gingham sage dengan daisy dan daun. 11 bingkai foto.'],['carousel','c6','Peach Dots',3,'peach','Pink manis dengan pita dan lily. 11 bingkai foto.'],
 ['carousel','c1','Garis Biru',0,'biru','Denim biru dengan saku dan bintang. 11 bingkai foto.'],['carousel','c2','Maroon Dots',4,'maroon','Merah scrapbook dengan kamera dan vinyl. 11 bingkai foto.'],['carousel','c3','Wooden',6,'jati','Wooden hangat dengan kamera jadul. 11 bingkai foto.'],
 ['stiker','s3','Kata Manis',0,'kata','4 stiker tulisan.'],['stiker','s1','Ceri dan Pita',0,'ceri','4 stiker.'],['stiker','s2','Bintang Kayu',3,'star','4 stiker.']].map(a=>({cat:a[0],id:a[1],name:a[2],price:a[3],key:a[4],desc:a[5]}));
['jati','maroon','hijau','peach'].forEach(k=>A.TPL.push({id:'w97-'+k,set:'w97'+k,setName:'Marketplace',name:{jati:'Kayu Hangat',maroon:'Polkadot Maroon',hijau:'Sage Ceri',peach:'Peach Ceri'}[k],kind:'wallpaper',n:1,bg:{paint:(x,W,H)=>wallPaint(x,k,W,H)},slots:[{x:.12,y:.2778,w:.76,h:.5,shape:'arch',border:WALL[k].line,borderW:.008}]}));
A.locked=t=>ITEMS.some(p=>p.key===t.set&&!owned()[p.id]);
function preview(p,c,k=0){if(p.images){const i=new Image();i.onload=()=>{c.width=300;c.height=Math.round(300*i.height/i.width);const x=c.getContext('2d');x.drawImage(i,0,0,c.width,c.height);try{const d=x.getImageData(0,0,c.width,c.height),q=d.data;for(let n=0;n<q.length;n+=4)if(q[n+1]>150&&q[n]<130&&q[n+2]<130&&q[n+1]-Math.max(q[n],q[n+2])>60){q[n]=236;q[n+1]=231;q[n+2]=241}x.putImageData(d,0,0)}catch(e){}};i.src=p.images[k];return}if(p.cat==='kolase')return drawTpl(p.key,c);const x=()=>c.getContext('2d');
 if(p.cat==='wallpaper'){c.width=300;c.height=600;const g=x();g.scale(300/1080,600/2160);wallPaint(g,p.key.slice(3),1080,2160);g.fillStyle='#e9dccb';g.beginPath();g.moveTo(129.6,1010.4);g.arc(540,1010.4,410.4,P,0);g.lineTo(950.4,1680);g.lineTo(129.6,1680);g.fill();return}
 if(p.cat==='carousel')return carPrev(p.key)(c);
 if(p.cat==='bingkai'){c.width=300;c.height=600;x().fillStyle='#c9bfd6';x().fillRect(0,0,300,600);x().drawImage(framed(p.key),50,0,200,600);return}
 c.width=c.height=300;stickers(p).forEach((s,i)=>x().drawImage(s,i%2*150,(i>>1)*150,150,150))}
const stickers=p=>stickArt(p.key);
const framed=k=>{const c=frameArt(k);orn(c.getContext('2d'),k.length,600,1800,130);return c};
let paketAda=false;
setTimeout(()=>A.AssetStore.all('car').then(l=>(l||[]).forEach(r=>CAR.add(r.key,r))).catch(()=>{}),0);
(window.SNAPIN_PK||[]).slice().reverse().forEach(p=>{if(!ITEMS.some(o=>o.id===p.id))ITEMS.unshift(p)});
async function loadPaket(){if(paketAda||!A.apiBase())return;try{const j=await(await fetch(A.apiBase()+'/api/catalog?paket=1',{cache:'no-store'})).json();(j.items||[]).forEach(p=>{if(!ITEMS.some(o=>o.id===p.id))ITEMS.unshift(Object.assign(p,{key:p.id,desc:p.images.length+' desain dalam satu paket.'}))});paketAda=true}catch(e){}}
async function pasangPaket(p){let i=0;
 if(p.count){const full=await Promise.all(Array.from({length:p.count},async(_,n)=>{const r=await fetch(A.apiBase()+'/api/catalog?paket=1&id='+p.id+'&i='+n);if(!r.ok)throw Error('jaringan');return(await r.json()).data}));p=Object.assign({},p,{images:full})}if(p.cat==='carousel'){window.__holes=24;let r;try{r=await A.FrameDetect.process(p.images[0])}finally{window.__holes=0}if(!r.areas||!r.areas.length)throw Error('area');
  const rec={id:'a_mk_'+p.id+'_0',type:'car',key:p.id,name:p.name,createdAt:Date.now(),dataURL:r.dataURL,W:r.width,H:r.height,areas:r.areas};await A.AssetStore.add(rec);CAR.add(p.id,rec);return}
 for(const src of p.images){if(p.cat==='stiker'){await A.AssetStore.add({id:'a_mk_'+p.id+'_'+i++,type:'sticker',name:p.name+' '+i,nameCustom:true,createdAt:Date.now(),dataURL:src});continue}const r=await A.FrameDetect.process(src);if(!r.areas||!r.areas.length)throw Error('area');const base={id:'a_mk_'+p.id+'_'+i++,name:p.name+' '+i,nameCustom:true,createdAt:Date.now(),dataURL:r.dataURL};
  if(p.cat==='bingkai')await A.AssetStore.add(Object.assign(base,{type:'frame',kind:'photo',width:r.width,height:r.height,areas:r.areas,ratio:'any'}));
  else{const t=Object.assign(base,{type:'tpl',kind:p.cat,set:'paket'+p.id,W:r.width,H:r.height,n:r.areas.length,slots:r.areas.map(a=>({x:a.x/r.width-.004,y:a.y/r.height-.004,w:a.width/r.width+.008,h:a.height/r.height+.008,r:0}))});await A.AssetStore.add(t);addTpl(t)}}}
async function persen(btn,job){let v=0;const set=()=>btn.textContent='Mengunduh '+v+'%';set();
 const t=setInterval(()=>{if(v<95){v+=1+Math.floor(Math.random()*4);v=Math.min(v,95);set()}},40);
 try{const ok=await job;clearInterval(t);if(ok)while(v<100){v++;set();await new Promise(r=>setTimeout(r,25))}return ok}finally{clearInterval(t)}}
async function install(p){
 const free=owned()[p.id];if(!free&&window.snapBeli){try{await window.snapBeli(p.id)}catch(e){A.toast(e.message==='Koin tidak cukup'?'Koin tidak cukup':'Gagal membeli, coba lagi saat ada sinyal');return false}}else if(!free&&coins()<p.price){A.toast('Koin tidak cukup');return false}
 const add=o=>A.AssetStore.add(Object.assign({createdAt:Date.now()},o));
 if(p.images)await pasangPaket(p);else
 if(p.cat==='bingkai'){const fr=await A.FrameDetect.process(framed(p.key).toDataURL('image/png'));await add({id:'a_mk_'+p.id,type:'frame',name:p.name,nameCustom:true,dataURL:fr.dataURL,width:fr.width,height:fr.height,areas:fr.areas,ratio:'any',kind:'photo'})}
 if(p.cat==='stiker')for(const[i,s]of stickers(p).entries())await add({id:'a_mk_'+p.id+i,type:'sticker',name:p.name+' '+(i+1),dataURL:s.toDataURL()});
 if(!free&&!window.snapBeli)LS.setItem('snapin_points',coins()-p.price);const o=owned();o[p.id]=Date.now();LS.setItem('snapin_market',JSON.stringify(o));await A.loadCustomAssets();return true}

const missing=async p=>(p.cat==='bingkai'||p.cat==='stiker')&&!(await A.AssetStore.all(p.cat==='bingkai'?'frame':'sticker')).some(a=>String(a.id).startsWith('a_mk_'+p.id));
ITEMS.push({cat:'carousel',id:'c4',name:'Pesta Stiker',price:0,key:'chrome',desc:'Chrome perak dengan bintang. 11 bingkai foto.'});
const stack=[];
function open(node){document.body.appendChild(node);stack.push(node)}
const close=()=>{const n=stack.pop();if(n){window.snapGhost&&snapGhost.node(n);n.remove()}return !!n};
const closeAll=()=>{while(close());};
const back=window.__snapinBack;window.__snapinBack=()=>close()||back();

let PACKS=[[10,'Rp5.000','Coba dulu'],[25,'Rp10.000','Hemat'],[60,'Rp20.000','Paling laris'],[150,'Rp45.000','Paling untung']];
const BASE=ITEMS.slice();
function applyCatalog(c){if(!c)return;ITEMS.length=0;const h=c.products||[];BASE.forEach(p=>{const o=h.find(x=>x.id===p.id);if(!o)ITEMS.push(p);else if(!o.hidden)ITEMS.push(Object.assign({},p,{name:o.name||p.name,price:o.price??p.price,desc:o.desc||p.desc}))});if(c.packs&&c.packs.length)PACKS=c.packs.map(q=>[q.coins,q.price,q.label])}
try{applyCatalog(JSON.parse(LS.getItem('snapin_catalog')))}catch(e){}
fetch(A.apiBase()+'/api/catalog').then(r=>r.json()).then(c=>{LS.setItem('snapin_catalog',JSON.stringify(c));applyCatalog(c)}).catch(()=>{});
let cat='kolase',q='',flt='all',fcat='all';
const SEARCH='<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',FILT='<path d="M4 6h16M7 12h10M10 18h4"/>',XI='<path d="M6 6l12 12M18 6L6 18"/>';
function market(){closeAll();
 const m=el(`<div class="wd wmk"><div class="whead"><button data-a="x">Kembali</button><h2>Marketplace</h2><div class="wbtn"><img src="koin.png" alt="koin" style="width:22px;height:22px"><b data-c></b></div></div>
 <img class="wboard" src="papan.webp" alt="Snapin Marketplace">
 <div class="wrow" style="margin:12px 0 10px"><label class="wsearch">${ic(SEARCH)}<input placeholder="Cari produk" value="" enterkeyhint="search"><button type="button" data-clear aria-label="Hapus pencarian" hidden>${ic(XI)}</button></label><button class="wfbtn" data-filter aria-label="Filter">${ic(FILT)}<span>Filter</span></button></div>
 <div class="wrow wx" data-cats></div><div class="wgrid"></div></div>`);
 const grid=m.querySelector('.wgrid');let run=0;
 function fill(){m.querySelector('[data-c]').textContent=coins()+' koin';const o=owned();grid.innerHTML='';grid.classList.toggle('one',cat==='carousel');
  const ok=p=>flt==='all'||(flt==='free'&&!p.price)||(flt==='paid'&&p.price)||(flt==='own'&&o[p.id]);
  if(q)grid.classList.remove('one');
  const L=(q?search(q).filter(p=>fcat==='all'||p.cat===fcat):ITEMS.filter(p=>cat==='all'||p.cat===cat)).filter(ok);
  if(!q)L.sort((a,b)=>(o[b.id]||0)-(o[a.id]||0)||fresh(b.id)-fresh(a.id));
  m.querySelector('[data-filter]').classList.toggle('act',flt!=='all'||fcat!=='all');
  L.forEach(p=>grid.appendChild(card(p,fill)));
  if(q){m.classList.add('searching');if(!L.length)grid.innerHTML='<p>Tidak ada hasil. Coba kata lain.</p>';return}
  m.classList.remove('searching');
  if(!L.length)grid.innerHTML='<p>'+'Belum ada produk yang cocok.</p>';
  if(cat==='animasi'&&!L.length)grid.innerHTML='';
  if(!q&&UP[cat]&&(flt==='all'||flt==='own')){grid.style.visibility='hidden';mine(cat,grid,fill,++run).finally(()=>grid.style.visibility='')}else grid.style.visibility=''}
 [['kolase','Kolase'],['wallpaper','Wallpaper'],['bingkai','Bingkai'],['animasi','Animasi'],['carousel','Carousel'],['stiker','Stiker']].forEach(([k,n])=>{const b=el(`<button class="wcat${k===cat?' on':''}">${ic(I[k])}<span>${n}</span></button>`);b.onclick=()=>{cat=k;fcat='all';m.querySelectorAll('.wcat').forEach(z=>z.classList.toggle('on',z===b));fill()};m.querySelector('[data-cats]').appendChild(b)});
 const chip=m.querySelector('[data-c]').parentElement;chip.style.cursor='pointer';chip.onclick=topup;
 if(window.snapAkun){}
 m.querySelector('[data-a=x]').onclick=close;loadPaket().then(()=>{if(m.isConnected)fill()});
 const inp=m.querySelector('.wsearch input'),clr=m.querySelector('[data-clear]');inp.value=q;clr.hidden=!q;
 inp.oninput=()=>{q=inp.value.trim().toLowerCase();clr.hidden=!inp.value;fill()};clr.onclick=e=>{e.preventDefault();inp.value=q='';clr.hidden=true;fill();inp.focus()};
 m.querySelector('[data-filter]').onclick=()=>filterPage(fcat,flt,(c,f)=>{fcat=c;flt=f;cat=c;m.querySelectorAll('.wcat').forEach((z,i)=>z.classList.toggle('on',Object.keys(CAT)[i]===c));fill()});
 fill();open(m)}
function filterPage(c0,f0,apply){let c=c0,f=f0;const d=el(`<div class="wd wfil"><div class="whead"><button data-a="x">Kembali</button><h2>Filter</h2><span></span></div><p>Pilih kategori dan jenis produk yang mau ditampilkan.</p><h4>Kategori</h4><div class="wchips" data-c></div><h4>Jenis</h4><div class="wchips" data-f></div><div class="wfoot"><button class="wapply">Terapkan filter</button><button class="wreset">Reset filter</button></div></div>`);
 const draw=()=>{[['[data-c]',[['all','Semua kategori']].concat(Object.entries(CAT)),c,v=>c=v],['[data-f]',[['all','Semua'],['free','Gratis'],['paid','Berbayar'],['own','Diunduh']],f,v=>f=v]].forEach(([q,list,cur,set])=>{const h=d.querySelector(q);h.innerHTML='';list.forEach(([k,n])=>{const b=el(`<button class="${k===cur?'on':''}">${n}</button>`);b.onclick=()=>{set(k);draw()};h.appendChild(b)})})};
 d.querySelector('[data-a=x]').onclick=close;d.querySelector('.wapply').onclick=()=>{close();apply(c,f)};d.querySelector('.wreset').onclick=()=>{c=f='all';draw()};draw();open(d)}
const CAT={kolase:'Kolase',wallpaper:'Wallpaper',bingkai:'Bingkai',animasi:'Animasi',carousel:'Carousel',stiker:'Stiker'};
const priceText=p=>owned()[p.id]?'Diunduh':p.price?p.price+' koin':'Gratis';
const fresh=id=>{let s=null;try{s=JSON.parse(LS.getItem('snapin_seen'))}catch(e){}const first=!s;s=s||{};if(first)ITEMS.forEach(i=>s[i.id]=0);if(!(id in s))s[id]=Date.now();LS.setItem('snapin_seen',JSON.stringify(s));return Date.now()-s[id]<7*864e5};
function card(p,refresh){const b=el(`<button class="wcard ${p.cat==='carousel'?'wwide':''}"><span class="wshot"><canvas></canvas></span><b class="wname">${p.name}</b><span class="wprice">${priceText(p)}</span></button>`);preview(p,b.querySelector('canvas'));const ns=p.cat==='kolase'?A.TPL.filter(t=>t.set===p.key).map(t=>t.n):[];const ra={kolase:'9:16',wallpaper:'1:2',bingkai:'1:3',carousel:'4:5'}[p.cat];
 if(ra){b.style.position='relative';b.insertAdjacentHTML('beforeend','<i style="position:absolute;top:8px;left:8px;background:#3a1c08cc;color:#fff;font:700 10px sans-serif;padding:3px 7px;border-radius:9px">'+ra+'</i>')}
 if(ns.length)b.querySelector('.wname').insertAdjacentHTML('afterend','<small>'+Math.min(...ns)+' - '+Math.max(...ns)+' foto</small>');if(Date.now()-(owned()[p.id]||0)<3*864e5){b.style.position='relative';b.insertAdjacentHTML('beforeend','<i style="position:absolute;top:8px;right:8px;background:#c8283c;color:#fff;font:700 10px sans-serif;padding:3px 8px;border-radius:9px">Baru diunduh</i>')}
 if(fresh(p.id)&&!owned()[p.id]){b.style.position='relative';b.insertAdjacentHTML('beforeend','<i style="position:absolute;top:8px;right:8px;background:#2f7d4f;color:#fff;font:700 10px sans-serif;padding:3px 8px;border-radius:9px">Produk baru</i>')}
 b.onclick=()=>detail(p,refresh);return b}
/* pencarian: semua kategori, tiap kata harus cocok, judul diutamakan, toleran salah ketik ringan */
const near=(w,t)=>{if(t.includes(w))return true;if(w.length<4)return false;for(let i=0;i<w.length;i++){if(t.includes(w.slice(0,i)+w.slice(i+1)))return true}return false};
function search(q){const W=q.split(/\s+/).filter(Boolean);return ITEMS.map(p=>{const n=p.name.toLowerCase(),all=n+' '+CAT[p.cat].toLowerCase()+' '+p.desc.toLowerCase();return{p,sc:W.every(w=>near(w,all))?W.reduce((t,w)=>t+(n.startsWith(w)?5:n.includes(w)?3:1),0):0}}).filter(x=>x.sc).sort((a,b)=>b.sc-a.sc).map(x=>x.p)}
function related(p){const w=p.name.toLowerCase().split(' ');return ITEMS.filter(o=>o.id!==p.id).map(o=>({o,sc:(o.cat===p.cat?3:0)+w.filter(k=>o.name.toLowerCase().includes(k)).length*4+(!o.price===!p.price?1:0)})).sort((a,b)=>b.sc-a.sc).slice(0,6).map(x=>x.o)}
function detail(p,refresh){const swipe=step=>{const st=d.querySelector('.wstage');let x0=null;st.style.touchAction='pan-y';st.onpointerdown=e=>{x0=e.clientX;st.setPointerCapture(e.pointerId)};st.onpointerup=e=>{if(x0!==null&&Math.abs(e.clientX-x0)>40){const n=e.clientX<x0?1:-1;step(n);const c=st.querySelector('canvas,img,video');if(c&&c.animate)c.animate([{transform:`translateX(${n*100}%)`,opacity:.3},{transform:'none',opacity:1}],{duration:280,easing:'ease-out'})}x0=null};st.onpointercancel=()=>x0=null};const d=el(`<div class="wd wdet"><div class="whead"><button data-a="x">Kembali</button><h2>Detail produk</h2><span></span></div>
 <div class="wstage"><canvas></canvas></div>
 <div class="wbox"><div class="wbig"></div><h3>${p.name}</h3><span class="wtag">${CAT[p.cat]}</span></div>
 <div class="wbox"><h4>Rincian produk</h4><dl><dt>Kategori</dt><dd>${CAT[p.cat]}</dd><dt>Harga</dt><dd>${p.price?p.price+' koin':'Gratis'}</dd><dt>Dipakai</dt><dd>Bisa offline setelah diunduh</dd></dl></div>
 <div class="wbox"><h4>Deskripsi</h4><p>${p.desc}</p></div>
 <h4>Rekomendasi buat kamu</h4><div class="wgrid"></div><div class="wbar"><button data-a="go"></button></div></div>`);
 preview(p,d.querySelector('canvas'));
 if(p.images&&p.images.length>1){let k=0;const c1=d.querySelector('.wstage canvas'),dt=el('<div style="text-align:center;font-size:22px;letter-spacing:4px"></div>'),sh=()=>{preview(p,c1,k);dt.textContent=p.images.map((_,j)=>j===k?'\u25cf':'\u25cb').join('')};d.querySelector('.wstage').after(dt);sh();const tm=setInterval(()=>{if(!d.isConnected)return clearInterval(tm);k=(k+1)%p.images.length;sh()},5000)}
 if(p.images&&p.images.length>1){const c2=d.querySelector('.wstage canvas');let j=0;swipe(v=>{j=(j+v+p.images.length)%p.images.length;preview(p,c2,j)})}
 const vs=p.cat==='kolase'&&!p.images?A.TPL.filter(t=>t.set===p.key).sort((a,b)=>a.n-b.n):[];
 if(vs.length>1){const cv0=d.querySelector('.wstage canvas'),dots=el('<div style="display:flex;gap:8px;justify-content:center;margin:8px"></div>');let i=0,tm;
  const show=k=>{i=k;cv0.width=360;cv0.height=640;A.tplDraw(cv0.getContext('2d'),360,640,vs[k],[],{bg:true,placeholder:true});[...dots.children].forEach((x,j)=>x.style.opacity=j===k?1:.3)};
  const play=()=>{clearInterval(tm);tm=setInterval(()=>d.isConnected?show((i+1)%vs.length):clearInterval(tm),5000)};
  vs.forEach((_,k)=>{const x=el('<button style="width:9px;height:9px;padding:0;border:0;border-radius:9px;background:#5a2a0e"></button>');x.onclick=()=>{show(k);play()};dots.appendChild(x)});
  d.querySelector('.wstage').after(dots);show(0);play();swipe(k=>{show((i+k+vs.length)%vs.length);play()})}
 const go=d.querySelector('[data-a=go]');
 const lab=()=>{go.textContent=owned()[p.id]?'Pakai':p.price?'Unduh - '+p.price+' koin':'Unduh gratis';d.querySelector('.wbig').textContent=priceText(p)};lab();
 related(p).forEach(o=>d.querySelector('.wgrid').appendChild(card(o,refresh)));
 go.onclick=async()=>{if(!owned()[p.id]||await missing(p)){go.disabled=true;try{if(await persen(go,install(p))){A.toast('Berhasil diunduh');refresh()}}catch(e){A.toast('Gagal mengunduh')}go.disabled=false;return lab()}
  closeAll();if(p.cat==='carousel')return carousel([],p.key);if(p.cat==='kolase'||p.cat==='wallpaper')return A.openTemplatePicker(p.cat,{photos:[]},'home');A.toast(p.cat==='stiker'?'Ada di Stiker Saya pada halaman hasil':'Ada di Aset Saya dan pilihan bingkai')};
 d.querySelector('[data-a=x]').onclick=close;open(d)}
function topup(){const d=el(`<div class="wd"><div class="whead"><button data-a="x">Kembali</button><h2>Top up koin</h2><span></span></div>
 <div class="wbox wsaldo"><span>Saldo kamu</span><div class="wbig">${coins()} koin</div></div><div class="wgrid"></div></div>`);
 PACKS.forEach(([n,h,t])=>{const b=el(`<button class="wcard wpack"><span class="wtag">${t}</span><img src="koin.png" alt="koin" style="width:22px;height:22px"><b class="wbig">${n}</b><span>koin</span><span class="wprice">${h}</span></button>`);b.onclick=()=>{A.startPay('coin',String(n),n+' koin')};d.querySelector('.wgrid').appendChild(b)});
 d.querySelector('[data-a=x]').onclick=close;open(d)}


/* ---------- Editor Carousel: kanvas panjang N x 1080x1350 ---------- */
const load=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=s});
/* latar buatan kode: [nama, jenis, warna dasar, warna motif] */
const BGS=[['Polkadot Pink','dot','#ffd3e0','#ffffff'],['Polkadot Merah','dot','#a3121f','#fff1e6'],['Polkadot Biru','dot','#cfe3f7','#ffffff'],['Polkadot Hitam','dot','#141416','#f4f4f6'],
 ['Gingham Pink','gingham','#fff6f8','#f08fab'],['Gingham Biru','gingham','#f4faff','#6fa8dc'],['Gingham Sage','gingham','#f6f8ee','#8fa878'],['Gingham Merah','gingham','#fff6f4','#c8283c'],
 ['Garis Peach','stripe','#fff1e6','#f7b79a'],['Garis Lilac','stripe','#f4eefc','#c3aee8'],['Kotak Kertas','grid','#fffdf6','#b9cbe0'],['Catur Krem','check','#f7ead2','#c99c6b'],
 ['Hati Manis','heart','#ffe3ec','#ee6f9d'],['Bintang Malam','star','#232046','#ffe39a'],['Krem Polos','solid','#fff8ef'],['Putih','solid','#ffffff'],['Hitam','solid','#111113']];
function paintBg(g,i,W,H){const[,k,a,b]=BGS[i];g.fillStyle=a;g.fillRect(0,0,W,H);g.save();g.fillStyle=b;g.strokeStyle=b;
 if(k==='dot')for(let y=40,r=0;y<H+40;y+=108,r++)for(let x=r%2*60;x<W+60;x+=120){g.beginPath();g.arc(x,y,19,0,P);g.fill()}
 if(k==='gingham'){g.globalAlpha=.45;for(let x=0;x<W;x+=120)g.fillRect(x,0,60,H);for(let y=0;y<H;y+=120)g.fillRect(0,y,W,60)}
 if(k==='stripe')for(let x=0;x<W;x+=120)g.fillRect(x,0,60,H);
 if(k==='grid'){g.lineWidth=3;for(let x=0;x<W;x+=72){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=0;y<H;y+=72){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}}
 if(k==='check')for(let y=0,r=0;y<H;y+=135,r++)for(let x=r%2*135;x<W;x+=270)g.fillRect(x,y,135,135);
 if(k==='heart'||k==='star')for(let y=70,r=0;y<H+60;y+=150,r++)for(let x=r%2*90+40;x<W+60;x+=180){if(k==='star')star(g,x,y,24,b);else{g.beginPath();g.moveTo(x,y+26);g.bezierCurveTo(x-48,y-6,x-20,y-38,x,y-12);g.bezierCurveTo(x+20,y-38,x+48,y-6,x,y+26);g.fill()}}
 g.restore()}
const FONTS=[['Poppins','700 F "Poppins",sans-serif'],['Bulat','700 F "Fredoka",sans-serif'],['Sambung','700 F "Dancing Script",cursive'],['Klasik','700 F Georgia,serif']];
const INK=['#1f0d02','#ffffff','#e0436f','#c8283c','#2f5a94','#5f7a4b','#8a4f22','#f2b441','#7a55b8'];
function textImg(t,f,col){const c=cv(10,10),x=c.getContext('2d'),font=FONTS[f][1].replace('F','140px');x.font=font;c.width=Math.ceil(x.measureText(t).width)+60;c.height=220;x.font=font;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=22;x.strokeStyle=col==='#ffffff'?'#1f0d02':'#ffffff';x.strokeText(t,c.width/2,112);x.fillStyle=col;x.fillText(t,c.width/2,112);return c}
async function carousel(photos,theme){
 let items=[],fills={},th=theme||'polos',bgi=th==='polos'?14:-1,N=CAR.pages(th)||3,sel=null,target=null,tab='add',bgs={};
 const d=el(`<div class="wd ced"><div class="whead"><button data-a="x">Kembali</button><h2>Carousel</h2><button class="wbtn" data-a="save">Simpan</button></div>
 <div class="cstage"><canvas></canvas></div><p class="cchint">Ketuk bingkai kosong untuk isi foto. Garis merah hanya panduan geser.</p>
 <div class="wp-dock"><div class="wp-tabs"><button data-t="add" class="sel">Tambah</button><button data-t="bg">Latar</button><button data-t="layer">Lapisan</button><button data-t="slide">Slide</button></div><div data-panel></div></div><input type="file" accept="image/*" multiple hidden></div>`);
 const c=d.querySelector('canvas'),x=c.getContext('2d'),wrap=d.querySelector('.cstage'),file=d.querySelector('input'),panel=d.querySelector('[data-panel]');
 const slots=()=>CAR.slots(th,N), slotKey=o=>Object.keys(fills).find(j=>fills[j]===o);
 const view=()=>Math.max(0,Math.min(N-1,Math.floor((wrap.scrollLeft+wrap.clientWidth/2)/(wrap.scrollWidth/N))));
 const hOf=o=>o.w*o.img.height/o.img.width;
 const layer=(img,type,w,i)=>{const o={img,type,w,x:540+i*1080,y:675,rot:type==='photo'?-3:0};items.push(o);sel=o;return o};
 const addPhoto=img=>{let n=target;target=null;const L=slots();if(n===null&&L.length){const free=()=>{const S=slots(),v=view(),a=S.findIndex((s,j)=>!fills[j]&&s.page===v);return a>=0?a:S.findIndex((_,j)=>!fills[j])};n=free();while(n<0&&N<20&&!CAR.pages(th)){N++;n=free()}}
  if(n===null||n<0)return layer(img,'photo',760,view());fills[n]={img,z:1,ox:0,oy:0,turn:0};sel=fills[n]};
 function paint(g,guides){const W=N*1080,bg=!Object.keys(bgs).length&&(bgi<0||th==='polos')?null:q=>{for(let p=0;p<N;p++){const b=bgs[p];q.save();q.beginPath();q.rect(p*1080,0,1080,1350);q.clip();
   if(b&&b.k)CAR.bgOnly(q,b.k,p+1);else if(b&&b.i>=0)paintBg(q,b.i,W,1350);else if(th==='polos')paintBg(q,14,W,1350);else CAR.page(q,th,p);q.restore()}};
  if(th==='polos')bg?bg(g,W,1350):paintBg(g,14,W,1350);else CAR.paint(g,th,N,fills,guides,bg);
  items.forEach(o=>{const h=hOf(o);g.save();g.translate(o.x,o.y);g.rotate(o.rot*Math.PI/180);
   if(o.type!=='text'){g.shadowColor='rgba(0,0,0,.3)';g.shadowBlur=20}if(o.type==='photo'){g.fillStyle='#fffdf8';g.fillRect(-o.w/2-22,-h/2-22,o.w+44,h+44);g.shadowColor='transparent'}g.drawImage(o.img,-o.w/2,-h/2,o.w,h);g.restore()});
  if(!guides)return;
  if(sel){const j=slotKey(sel),s=j===undefined?null:slots()[j];g.save();g.translate(s?s.x+s.w/2:sel.x,s?s.y+s.h/2:sel.y);g.rotate((s?s.rot:sel.rot)*Math.PI/180);const w=s?s.w:sel.w,h=s?s.h:hOf(sel);g.strokeStyle='#2f80ff';g.lineWidth=10;g.setLineDash([22,14]);g.strokeRect(-w/2,-h/2,w,h);g.restore()}
  g.fillStyle='#ff2d55';for(let i=1;i<N;i++)g.fillRect(i*1080-4,0,8,1350)}
 function draw(){const k=Math.min(.5,8000/(N*1080));c.width=N*1080*k;c.height=1350*k;c.style.width='calc(44vh * '+(N*.8)+')';x.setTransform(k,0,0,k,0,0);paint(x,true)}
 const btn=(icon,label,fn)=>{const b=el(`<button class="wp-tile">${ic(icon)}<span>${label}</span></button>`);b.onclick=()=>{fn();draw()};return b};
 const row=(cls,list)=>{const r=el(`<div class="${cls}"></div>`);list.forEach(b=>r.appendChild(b));panel.appendChild(r);return r};
 const scale=k=>{if(!sel)return A.toast('Pilih foto, stiker, atau teks dulu');if(sel.w)sel.w=Math.max(80,Math.min(3000,sel.w*k));else sel.z=Math.max(1,Math.min(4,sel.z*k))};
 function show(){panel.innerHTML='';d.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('sel',b.dataset.t===tab));
  if(tab==='add')row('wp-tiles',[btn('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4 4 3 3-3 4 4"/>','Foto',()=>{target=null;file.click()}),
   btn('<path d="M12 3l2.6 5.5 6 .8-4.4 4.1 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.3l6-.8z"/>','Stiker',stickerPage),btn('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8v9H8z"/>','Kreasi',creationPage),btn('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>','Teks',textPage)]);
  if(tab==='bg'){const list=[];if(th!=='polos'){const b=el('<button class="csw">Asli</button>');b.onclick=()=>askBg(null);list.push(b)}
   BGS.forEach((q,i)=>{const s=cv(400,400);paintBg(s.getContext('2d'),i,400,400);const b=el(`<button class="csw" aria-label="${q[0]}"></button>`);b.style.setProperty('background',`url(${s.toDataURL('image/jpeg',.8)}) center/cover`,'important');b.onclick=()=>askBg({i});list.push(b)});row('wp-chips',list);
   const tp=el('<div class="wp-chips"></div>');panel.appendChild(tp);A.carThemes().filter(([k])=>k!=='polos'&&!(CAR.pages(k))).forEach(([k,n])=>{const b=el(`<button class="${bgs[view()]&&bgs[view()].k===k?'sel':''}">${n}</button>`);b.onclick=()=>askBg({k});tp.appendChild(b)})}
  if(tab==='layer')row('wp-tiles',[btn('<path d="M5 12h14"/>','Kecilkan',()=>scale(.88)),btn('<path d="M5 12h14M12 5v14"/>','Besarkan',()=>scale(1.12)),
   btn('<path d="M19 12a7 7 0 1 1-2-5M19 3v5h-5"/>','Putar',()=>{if(!sel)return;if(sel.w)sel.rot+=15;else sel.turn=(sel.turn+90)%360}),
   btn('<path d="M12 19V5M6 11l6-6 6 6"/>','Ke depan',()=>{const i=items.indexOf(sel);if(i>=0)items.push(items.splice(i,1)[0])}),
   btn('<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/>','Hapus',()=>{items=items.filter(o=>o!==sel);const j=slotKey(sel);if(j!==undefined)delete fills[j];sel=null})]);
  if(tab==='slide')row('wp-tiles',[btn('<path d="M5 12h14"/>','Kurangi',()=>{if(N<=2||CAR.pages(th))return;N--;items.forEach(o=>o.x=Math.min(o.x,N*1080-200));const L=slots().length;Object.keys(fills).filter(j=>j>=L).forEach(j=>{layer(fills[j].img,'photo',700,N-1);delete fills[j]});sel=null}),
   btn('<path d="M5 12h14M12 5v14"/>','Tambah',()=>{if(CAR.pages(th))return;N=Math.min(20,N+1)}),el(`<span style="align-self:center;font-weight:700" data-n>${N} slide</span>`)]);
  if(tab==='slide')panel.querySelectorAll('button').forEach(b=>{const f=b.onclick;b.onclick=()=>{f();show()}})}
 async function stickerPage(){const p=el(`<div class="wd"><div class="whead"><button data-a="x">Kembali</button><h2>Stiker</h2><span></span></div><div class="cgrid" style="margin-top:14px"></div></div>`);p.querySelector('[data-a=x]').onclick=close;open(p);
  let mine=[];try{mine=await A.AssetStore.all('sticker')}catch(e){}
  mine.map(a=>a.dataURL).concat((A.BUILTIN_STICKERS||[]).filter(a=>String(a.id).startsWith('el-')&&!String(a.id).startsWith('el-3d')).map(a=>a.src)).filter(Boolean).forEach(src=>{const b=el('<button><img alt="" loading="lazy"></button>');b.firstChild.src=src;b.onclick=async()=>{const i=await load(src);close();layer(i,'sticker',300,view());tab='layer';show();draw()};p.querySelector('.cgrid').appendChild(b)})}
 function askBg(v){const at=view(),p=el(`<div class="wd ctext"><div class="whead"><button data-a="x">Batal</button><h2>Latar</h2><span></span></div><p style="text-align:center;margin:24px 0">Pasang latar ini di semua slide?</p><button class="wbtn" data-y style="width:100%;margin-bottom:12px">Ya, semua slide</button><button class="wbtn" data-n style="width:100%">Tidak, slide ${at+1} saja</button></div>`);
  const set=all=>{for(let s=all?0:at;s<(all?20:at+1);s++){if(v)bgs[s]=v;else delete bgs[s]}close();show();draw();if(v&&v.k)CAR.ready(v.k).then(draw)};
  p.querySelector('[data-a=x]').onclick=close;p.querySelector('[data-y]').onclick=()=>set(true);p.querySelector('[data-n]').onclick=()=>set(false);open(p)}
 async function creationPage(){const p=el(`<div class="wd"><div class="whead"><button data-a="x">Kembali</button><h2>Kreasi</h2><span></span></div><div class="cgrid" style="margin-top:14px"></div></div>`);p.querySelector('[data-a=x]').onclick=close;open(p);
  let list=[];try{list=await A.listCreations()}catch(e){}
  const G=p.querySelector('.cgrid');if(!list.length)G.textContent='Belum ada kreasi tersimpan.';
  list.forEach(m=>{const b=el('<button><img alt=""></button>');b.firstChild.src=m.thumb;b.onclick=async()=>{if(p.dataset.busy)return;p.dataset.busy=1;A.toast('Memuat kreasi…');try{const i=await load(await A.loadCreation(m.id));close();layer(i,'sticker',Math.min(700,1100*i.width/i.height),view());tab='layer';show();draw()}catch(e){delete p.dataset.busy;A.toast('Kreasi gagal dimuat')}};G.appendChild(b)})}
 function textPage(){let f=2,col=INK[0];const p=el(`<div class="wd ctext"><div class="whead"><button data-a="x">Kembali</button><h2>Teks</h2><button class="wbtn" data-ok>Pasang</button></div><input maxlength="40" placeholder="Tulis teksnya di sini"><div class="wchips" data-f></div><div class="wchips" data-k style="margin-top:16px"></div></div>`);
  FONTS.forEach(([n],i)=>{const b=el(`<button class="${i===f?'on':''}">${n}</button>`);b.onclick=()=>{f=i;p.querySelectorAll('[data-f] button').forEach(z=>z.classList.toggle('on',z===b))};p.querySelector('[data-f]').appendChild(b)});
  INK.forEach(k=>{const b=el('<button class="cdot"></button>');b.style.setProperty('background',k,'important');b.onclick=()=>{col=k;p.querySelectorAll('.cdot').forEach(z=>z.style.outline=z===b?'3px solid #2f80ff':'')};p.querySelector('[data-k]').appendChild(b)});
  p.querySelector('[data-a=x]').onclick=close;p.querySelector('[data-ok]').onclick=async()=>{const t=p.querySelector('input').value.trim();if(!t)return A.toast('Teksnya masih kosong');try{await document.fonts.load(FONTS[f][1].replace('F','140px'))}catch(e){}const im=textImg(t,f,col);close();layer(im,'text',Math.min(900,im.width*.8),view());tab='layer';show();draw()};open(p)}
 function retheme(k){const keep=Object.keys(fills).map(j=>fills[j].img);fills={};sel=null;th=k;N=CAR.pages(k)||N;bgi=k==='polos'?14:-1;keep.forEach(im=>{target=null;addPhoto(im)});sel=null;show();CAR.ready(k).then(draw);draw()}
 const pos=(e)=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*N*1080/r.width,(e.clientY-r.top)*1350/r.height]};
 const inside=(a,b,cx,cy,w,h,rot)=>{const r=-rot*Math.PI/180,dx=a-cx,dy=b-cy;return Math.abs(dx*Math.cos(r)-dy*Math.sin(r))<w/2&&Math.abs(dx*Math.sin(r)+dy*Math.cos(r))<h/2};
 const slotAt=(a,b)=>{const L=slots();for(let i=L.length-1;i>=0;i--){const s=L[i];if(inside(a,b,s.x+s.w/2,s.y+s.h/2,s.w,s.h,s.rot))return i}return -1};
 const pts=new Map();let drag=null,pinch=null;
 const two=()=>{const[p,q]=[...pts.values()];return[Math.hypot(q[0]-p[0],q[1]-p[1]),Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI]};
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){if(sel){const[dist,ang]=two();pinch={dist,ang,w:sel.w,z:sel.z,rot:sel.rot}}drag=null;return}
  const[a,b]=pos(e);let o=[...items].reverse().find(o=>inside(a,b,o.x,o.y,Math.max(o.w,140),Math.max(hOf(o),140),o.rot))||null;const n=o?-1:slotAt(a,b);if(n>=0)o=fills[n]||null;sel=o;
  drag={n,moved:0,px:e.clientX,py:e.clientY,a,b,sl:wrap.scrollLeft,x:o?(o.w?o.x:o.ox):0,y:o?(o.w?o.y:o.oy):0};draw()};
 c.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch&&pts.size===2){const[dist,ang]=two(),k=dist/pinch.dist;if(sel.w){sel.w=Math.max(80,Math.min(3000,pinch.w*k));sel.rot=pinch.rot+ang-pinch.ang}else sel.z=Math.max(1,Math.min(4,pinch.z*k));return draw()}
  if(!drag)return;drag.moved=Math.max(drag.moved,Math.hypot(e.clientX-drag.px,e.clientY-drag.py));if(!sel){wrap.scrollLeft=drag.sl-(e.clientX-drag.px);return}const[a,b]=pos(e);
  if(sel.w){sel.x=drag.x+a-drag.a;sel.y=drag.y+b-drag.b}else{const r=-slots()[drag.n].rot*Math.PI/180,dx=a-drag.a,dy=b-drag.b;sel.ox=drag.x+dx*Math.cos(r)-dy*Math.sin(r);sel.oy=drag.y+dx*Math.sin(r)+dy*Math.cos(r)}draw()};
 c.onpointerup=c.onpointercancel=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(e.type==='pointerup'&&drag&&drag.n>=0&&!fills[drag.n]&&drag.moved<8){target=drag.n;file.click()}drag=null};
 file.onchange=async()=>{for(const f of file.files){try{const u=URL.createObjectURL(f),i=await load(u),q=Math.min(1,1600/Math.max(i.width,i.height)),k=cv(Math.round(i.width*q),Math.round(i.height*q));k.getContext('2d').drawImage(i,0,0,k.width,k.height);URL.revokeObjectURL(u);addPhoto(await load(k.toDataURL('image/jpeg',.9)))}catch(e){A.toast('Foto tidak bisa dibuka')}}file.value='';draw()};
 d.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;show()});
 d.querySelector('[data-a=x]').onclick=close;
 d.querySelector('[data-a=save]').onclick=async e=>{const b=e.currentTarget;b.disabled=true;for(let i=0;i<N;i++){const s=cv(1080,1350),g=s.getContext('2d');g.translate(-i*1080,0);paint(g,false);A.save(s.toDataURL('image/png'),'snapin-carousel-'+(i+1)+'.png');await new Promise(r=>setTimeout(r,700))}b.disabled=false;A.toast(N+' slide disimpan berurutan')};
 show();open(d);
 for(const s of photos){try{target=null;addPhoto(await load(s))}catch(e){}}
 sel=null;draw();CAR.ready(th).then(draw)}

/* ---- seluruh halaman web jadi wooden ---- */
const MID=wood('#e4bf92','#9a5b2a',.2), PALE=wood('#f3dcb9','#9a5b2a',.2), TEAK=wood('#6b3312','#2a1003');
const rgb=v=>{const m=/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/.exec(v);return m&&(m[4]===undefined||+m[4]>.5)?[+m[1],+m[2],+m[3]]:null};
const rosy=c=>c&&c[0]>225&&c[0]-c[1]>25&&c[2]>c[1]; const light=c=>c&&c[0]>225&&c[1]>200&&c[2]>195, pinky=c=>c&&c[0]>190&&c[1]<170&&c[2]>110&&c[0]-c[1]>60;
const seen=new WeakSet();
function restyle(rules){for(const r of rules){if(r.cssRules&&!r.style){restyle(r.cssRules);continue}const t=r.style;if(!t||/\.wd|\.wbtn|\.wplank|#print-ov/.test(r.selectorText||''))continue;
 const bg=rgb(t.backgroundColor), img=t.backgroundImage||'', sw=/swatch|chip-color|dot/.test(r.selectorText||'');
 const cols=(img.match(/rgba?\([^)]*\)/g)||[]).map(rgb);
 if(!sw){if(light(bg)){t.setProperty('background-color','#fff5e4',t.getPropertyPriority('background-color'));t.backgroundImage='none'}
  else if(pinky(bg))t.backgroundColor='#6b3312';
  if(img.includes('gradient')&&cols.length&&cols.some(c=>light(c)||pinky(c)))t.backgroundImage=cols.some(pinky)?`url(${TEAK})`:'none';}
 for(const k of ['color','border-top-color','border-right-color','border-bottom-color','border-left-color','stroke','fill'])if(pinky(rgb(t.getPropertyValue(k)))||rosy(rgb(t.getPropertyValue(k))))t.setProperty(k,rosy(rgb(t.getPropertyValue(k)))?'#9a5b2a':'#6b3312',t.getPropertyPriority(k));}}
const sweep=()=>{if(document.documentElement.dataset.theme!=='wood')return;for(const sh of document.styleSheets){if(seen.has(sh))continue;seen.add(sh);try{restyle(sh.cssRules)}catch(e){}}};
sweep();
const vars='--cream:#e4bf92;--paper:#e8bd88;--pink:#e0ac72;--pink-deep:#6b3312;--pink-ink:#3a1a06;--plum:#2e1505;--plum-soft:#42230c;--lavender:#d9a066;--mint:#e3b57c;--peach:#dca26a;--line:#9a5b2a;--shadow-pink:0 10px 24px -12px rgba(46,21,5,.6)';
document.head.appendChild(el(`<style id="jati">
html:root[data-theme="wood"]{--cream:#e4bf92;--paper:#fff5e4;--pink:#e0ac72;--pink-deep:#5a2a0e;--pink-ink:#2a1204;--plum:#1f0d02;--plum-soft:#2e1505;--lavender:#d9a066;--mint:#e3b57c;--peach:#dca26a;--line:#8a4f22;--shadow-pink:0 10px 24px -12px rgba(46,21,5,.6)}
html[data-theme="wood"] body,html[data-theme="wood"] #duo{background:#e4bf92 url(${MID})!important}
html[data-theme="wood"] .page{background-image:url(${MID})}
html[data-theme="wood"] :is(.btn,.iconbtn,.asset-tab,.card,.cr-card,.home-hero,.wd button,.wbtn,.wplank,.wd input,.wd select){background:#fff5e4!important;color:#1f0d02!important;border:2px solid #8a4f22!important}
html[data-theme="wood"] :is(.btn-primary,.btn-pink,.asset-tab.on,.wd button.on,#duo-save,#duo-go){background:#5a2a0e!important;color:#fff3e0!important}
html[data-theme="wood"] .wd{background:#e4bf92 url(${MID})}
html[data-theme="wood"] .home-hero h1 span{color:#5a2a0e!important}
html[data-theme="wood"] :is(.sel,.selected,[aria-pressed="true"]){outline:3px solid #3a1704!important;outline-offset:-3px}
html[data-theme="wood"] #modal-root{background:rgba(35,16,3,.66)!important}
html[data-theme="wood"] .modal{background:#fff5e4!important;color:#1f0d02}
html[data-theme="wood"] :is(.desc,.tp-sub,.cr-top,.section-title .sub,.wp-hint,.app-ver,p,small){color:#3b1d08!important;opacity:1}
html[data-theme="wood"] :is(.btn-primary,.btn-pink,#duo-go,#duo-save,.wd button.on) :is(small,span,p){color:#fff3e0!important}
html[data-theme="wood"] :is(.choice-card,.layout-card,.mini-card,.chip-count,.wp-dock,.wp-tile,.tp-card,.asset-tab,.tp-own,.pose-how){background:#fff5e4!important;border:1.5px solid #9a5b2a!important;color:#1f0d02!important}
html[data-theme="wood"] :is(.sel,.tp-card.sel,.choice-card.sel,.layout-card.sel,.chip-count.sel){border:3px solid #5a2a0e!important;background:#f7dfb9!important}
html[data-theme="wood"] :is(.wp-tabs button.sel,.wp-chips button.sel,.tp-sets button.sel){background:#5a2a0e!important;color:#fff3e0!important;border-color:#5a2a0e!important}
html[data-theme="wood"] :is(.wp-chips button,.tp-sets button,.wp-tabs button){color:#2e1505}
</style>`));
new MutationObserver(sweep).observe(document.head,{childList:true});
addEventListener('load',sweep);

const home=document.querySelector('#page-home [data-nav="assets"]');
if(home){const b=el(`<button type="button" class="wbtn" style="cursor:pointer">${ic(I.shop)}Marketplace</button>`);b.onclick=market;home.replaceWith(b);const k=el('<button type="button" id="btn-home-key" class="wbtn" aria-label="Kode pemulihan" style="cursor:pointer;margin-left:auto;margin-right:8px;width:44px;height:44px;padding:0;display:grid;place-items:center;flex:none"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/></svg></button>');k.onclick=()=>window.snapAkun?window.snapAkun():A.toast('Kode pemulihan belum tersedia');const pal=b.previousElementSibling;(pal||b).before(k)}
A.carousel=carousel;A.carPreview=(k,c)=>{if(k!=='polos')return carPrev(k)(c);const g=c.getContext('2d');g.fillStyle='#fff8ef';g.fillRect(0,0,720,300);g.strokeStyle='#c9b79c';g.setLineDash([8,8]);g.lineWidth=3;[240,480].forEach(a=>{g.beginPath();g.moveTo(a,0);g.lineTo(a,300);g.stroke()})};A.carThemes=()=>[['polos','Polos']].concat(ITEMS.filter(p=>p.cat==='carousel'&&CAR.has(p.key)&&(!p.price||owned()[p.id])).map(p=>[p.key,p.name]));
};
