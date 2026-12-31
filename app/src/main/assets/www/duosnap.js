/* Virtual Snap: photobooth berdua lewat PeerJS. Pembuat room = slot 1 (kiri/atas). */
(function(){
const PEER='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', COST=2, KEY='snapin_points';
const R={'9:16':[9,16],'3:4':[3,4],'1:1':[1,1],'4:3':[4,3],'16:9':[16,9],'1:1s':[1,1],'4:3s':[4,3],'16:9s':[16,9],'9:16h':[9,16],'3:4h':[3,4]};
const lbl=k=>k.replace('s',' Strip').replace('h',' Horizontal');
let N=2,my=0,list=[],conns={},calls={},streams={},zooms={},got={},joinNo=0,deco={text:'',items:[],f:'none'},myPick=false,otherPick=false,shots,frame='',zoom=1,zoomOther=1,flash=false,delay=0,face='user',counting=false,panel,label,ui,peer,conn,call,stream,host=false,ratio='3:4',mine,theirs,result,busy=false,paid=false,pos=0,me='',friend='',roomCode='';
const COL=['#8a4a1e','#4a8fe7','#e5484d','#eda900','#8e5bd9'];
const rowsFor=n=>{const [a,b]=R[ratio];if(ratio.endsWith('s'))return Array(n).fill(1);if(ratio.endsWith('h'))return [n];return (a<=b?{2:[2],3:[3],4:[2,2],5:[3,2]}:{2:[1,1],3:[1,1,1],4:[2,2],5:[2,2,1]})[n]};
const myAva=()=>{const a=localStorage.getItem('snapin_ava')||'';return a.startsWith('data:image/')?a:''};
function face_(el,name,ava,c){el.textContent='';el.style.background=COL[c||0];if(ava&&ava.startsWith('data:image/')){const i=new Image();i.src=ava;el.appendChild(i)}else el.textContent=(name||'?')[0].toUpperCase()}
function saveAva(m,w,h,mirror){const c=document.createElement('canvas'),k=Math.min(w,h),x=c.getContext('2d');c.width=c.height=160;if(mirror){x.translate(160,0);x.scale(-1,1)}x.drawImage(m,(w-k)/2,(h-k)/2,k,k,0,0,160,160);localStorage.setItem('snapin_ava',c.toDataURL('image/jpeg',.8))}
async function selfie(done){
 let cam;try{cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}})}catch(e){return msg('Kamera tidak bisa dibuka')}
 const b=document.createElement('div');b.id='duo-selfie';b.innerHTML='<div class="ring"><video autoplay playsinline muted></video></div><button class="snap" aria-label="Ambil foto"></button><button class="no">Batal</button>';document.body.appendChild(b);
 const v=b.querySelector('video');v.srcObject=cam;v.play().catch(()=>{});const stop=()=>{cam.getTracks().forEach(t=>t.stop());b.remove()};
 b.querySelector('.no').onclick=stop;b.querySelector('.snap').onclick=()=>{if(!v.videoWidth)return;saveAva(v,v.videoWidth,v.videoHeight,true);stop();done()};
}
function thumbs(){if(!window.duoFrames)return;const [a,b]=R[ratio],keep=ratio;
 panel.querySelectorAll('[data-r]').forEach(el=>{const [w,h]=R[el.dataset.r];ratio=el.dataset.r;
  const ph=Array.from({length:N},(_,i)=>{const c=document.createElement('canvas');c.width=300;c.height=Math.round(300*h/w);const x=c.getContext('2d');x.fillStyle=COL[i];x.fillRect(0,0,c.width,c.height);
   x.fillStyle='#fff';x.beginPath();x.arc(150,c.height*.4,48,0,7);x.fill();x.beginPath();x.ellipse(150,c.height*.86,92,c.height*.25,0,Math.PI,0);x.fill();return c});
  try{el.querySelector('img').src=duoFrames.render(ph,{w,h,m:el.dataset.r.slice(-1)},duoFrames.list()[0].id).toDataURL('image/jpeg',.8)}catch(e){console.warn(e)}});
 ratio=keep}
const points=()=>{const v=localStorage.getItem(KEY);return v===null?10:+v};
const $q=s=>(ui&&ui.isConnected&&ui.querySelector(s))||(panel&&panel.querySelector(s)), msg=t=>{const e=$q('#duo-msg');if(e)e.textContent=t};
const stacked=()=>R[ratio][0]>R[ratio][1];
const css=`#duo{position:fixed;inset:0;z-index:9999;overflow:auto;background:#fff5f8;color:#4a2a3a;padding:16px;text-align:center}
#duo button,#duo input{font:inherit;border:1px solid #e79ab5;border-radius:14px;padding:11px 14px;margin:4px;background:#fff;color:inherit}
#duo button.on{background:#d9477a;color:#fff}#duo .pts{display:flex;align-items:center;gap:10px;background:#fff;border-radius:18px;padding:14px;margin:10px 0}
#duo .stage{display:flex;gap:4px;margin:10px auto;max-width:520px}#duo .stage.v{flex-direction:column;max-width:340px}
#duo .slot{flex:1;background:#222;overflow:hidden}#duo video{width:100%;height:100%;object-fit:cover}
#duo img,#duo-res{max-width:100%;max-height:65vh}#duo [hidden]{display:none!important}#duo .code{font-size:30px;font-weight:700;letter-spacing:4px}
#duo.live>h2,#duo.live>#duo-x{display:none}#duo.lob>h2,#duo.lob>#duo-x{display:none}#duo .top{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
#duo .rnd{width:48px;height:48px;padding:0;border-radius:50%;border:0;box-shadow:0 2px 8px rgba(0,0,0,.12);display:grid;place-items:center}
#duo .frame{position:relative;background:#111;border-radius:24px;overflow:hidden;padding:66px 0 60px}#duo .frame .stage{margin:0 auto}
#duo .tools{position:absolute;top:10px;left:12px;right:12px;display:flex;justify-content:space-between}
#duo .tool{width:46px;height:46px;padding:0;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;display:grid;place-items:center;align-content:center}#duo .tool small{font-size:10px;line-height:10px}
#duo .tool.on,#duo .zoom button.on{background:var(--pink-deep);color:#fff}
#duo .zoom{position:absolute;bottom:8px;left:0;right:0}#duo .zoom button{border:0;background:rgba(255,255,255,.16);color:#fff;padding:8px 14px;border-radius:20px}
#duo .frame .big{position:absolute;top:35%;left:0;right:0;color:#fff;pointer-events:none}
#duo .shutter{width:78px;height:78px;border-radius:50%;background:var(--pink-deep);border:5px solid #fff;outline:3px solid var(--pink-deep);display:block;margin:18px auto 0!important;padding:0}#duo .shutter:disabled{opacity:.4}
#duo .pickf{display:flex;overflow-x:auto;gap:6px}#duo .pickf button{flex:0 0 76px;padding:4px}#duo .pickf img{width:100%;height:110px;object-fit:contain}#duo .pickf small{display:block;font-size:10px}#duo #duo-mic{display:inline-block}
#duo-lobby{max-width:420px;margin:0 auto}#duo-lobby .bar{display:grid;grid-template-columns:48px 1fr 48px;align-items:center;font-size:18px;margin-bottom:8px}
#duo-lobby .card{background:#fff;border-radius:22px;padding:14px;margin:10px 0;box-shadow:0 4px 18px rgba(217,71,122,.10)}#duo-lobby h4{margin:0 0 10px}
#duo-lobby .code{font-size:24px;margin:6px 0}#duo-share>div{padding:6px!important}#duo-pick button{display:inline-flex;gap:6px;align-items:center}
#duo-people{display:flex;justify-content:center;gap:18px;margin-top:10px}#duo-people span{display:flex;flex-direction:column;align-items:center;gap:4px;animation:pop .35s}
#duo-people i{font-style:normal;font-weight:700;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,var(--pink),var(--pink-deep));color:#fff}
#duo #duo-name{width:100%;box-sizing:border-box;margin:0;text-align:center}#duo-poscard.locked{opacity:.55}
#duo-pos{display:grid;grid-template-columns:1fr 1fr;gap:10px}#duo-pos.v{grid-template-columns:1fr}
#duo #duo-pos button{margin:0;min-height:96px;border:2px dashed #e79ab5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
#duo #duo-pos button.mine{border:2px solid #d9477a;background:#ffe3ee;animation:pop .35s}#duo #duo-pos button.taken{border:2px solid #b9a3d8;background:#f1eafb;animation:wig .5s}
#duo .mic{margin:6px auto;background:#fff}#duo .mic.off{background:#4a2a3a;color:#fff}#duo .tool.off{background:#e5484d}
#duo .go{display:block;width:100%;background:#171019;color:#fff;font-weight:700;padding:15px;border:0}#duo .go:disabled{opacity:.35}
#duo span.rnd{background:#fff}#duo .guest .hostonly{display:none}#duo-log{max-height:110px;overflow:auto;text-align:left}#duo-log p{margin:4px}#duo-chat{margin-top:10px}#duo-chat input{width:60%}
#duo.live.wide{inset:auto;top:0;left:100vw;width:100vh;height:100vw;transform:rotate(90deg);transform-origin:0 0;padding:8px}
#duo.wide #duo-cam:not([hidden]){display:grid;grid-template-columns:1fr 200px;grid-template-rows:auto 1fr auto;gap:6px}#duo.wide .top{grid-column:1/-1;margin:0}#duo.wide .frame{grid-column:1;grid-row:2/4}#duo.wide .stage.v{max-width:calc((100vw - 200px)*.85)}#duo.wide #duo-chat{grid-column:2;grid-row:2;margin:0}#duo.wide .shutter{grid-column:2;grid-row:3;margin:0 auto!important}
.prof input{flex:1}#duo-ava img,#duo-ava{width:52px;height:52px;border-radius:50%}
@keyframes pop{50%{transform:scale(1.07)}}@keyframes wig{25%{transform:rotate(-2deg)}75%{transform:rotate(2deg)}}
#duo .tools{justify-content:space-between}
#duo .flash{position:fixed;inset:0;background:#fff;z-index:10}#duo .big{font-size:56px;font-weight:700;min-height:66px}
#duo .wf{color:#4a2a3a}#duo .wf.ok{color:#1fa971}#duo .wf .x{stroke:#e5484d}#duo .wf:not(.ok) path:not(.x){animation:wf 1.2s infinite}#duo .wf:not(.ok) .a1{animation-delay:.2s}#duo .wf:not(.ok) .a2{animation-delay:.4s}#duo .wf:not(.ok) .a3{animation-delay:.6s}
@keyframes wf{0%,100%{opacity:.2}40%{opacity:1}}
#duo-people i{overflow:hidden;width:56px;height:56px;font-size:22px}#duo-people img{width:100%;height:100%;object-fit:cover}
#duo #duo-pos{display:flex;flex-direction:column;gap:6px;margin:0 auto;padding:10px;box-sizing:content-box;max-width:calc(100% - 20px);background:#ffc7da;border:3px dashed #fff;outline:4px solid #ffc7da;border-radius:18px}
#duo-pos>div{display:flex;flex:1;gap:6px;min-height:0}
#duo #duo-pos button{flex:1;min-width:0;min-height:0;margin:0;padding:4px;overflow:hidden;border-radius:12px;background:#fff;gap:6px}
#duo #duo-pos button.mine{border:3px solid;background:#fff}#duo #duo-pos button.taken{border:3px solid;background:#fff;opacity:1}
#duo-pos i{font-style:normal;font-weight:700;font-size:20px;width:44px;height:44px;flex:0 0 auto;border-radius:50%;display:grid;place-items:center;color:#fff;overflow:hidden}
#duo-pos button:not(.mine):not(.taken) i{background:#ffe3ee!important;color:#d9477a}#duo-pos i img{width:100%;height:100%;object-fit:cover}
#duo.live{background:linear-gradient(#ffe3ee,#fff5f8)}
#duo .frame{background:#231019;border:5px solid #fff;box-shadow:0 12px 30px -12px rgba(217,71,122,.55)}#duo .stage{padding:0 6px;box-sizing:border-box}#duo .slot{border-radius:12px;background:#3a2430}
#duo .zoom button{margin:0 3px;min-width:48px;font-weight:700}
#duo-chat{background:#fff;border-radius:22px;padding:10px}#duo-chat>div:last-child{display:flex;gap:6px}#duo #duo-say{flex:1;width:auto;min-width:0;margin:0;border-radius:99px}#duo #duo-sendchat{margin:0;border:0;border-radius:99px;background:#d9477a;color:#fff;font-weight:700}
#duo-res{border-radius:14px;box-shadow:0 12px 30px -14px rgba(74,42,58,.6)}
#duo-out .hostonly{background:#fff;border-radius:24px;padding:12px;margin:12px 0;box-shadow:0 4px 18px rgba(217,71,122,.12)}
#duo-out .pickf{padding:4px 0 8px}#duo #duo-out .pickf button{flex:0 0 92px;margin:0;border:2px solid #ffe3ee;background:#fff5f8;color:#4a2a3a}#duo #duo-out .pickf button.on{border-color:#d9477a;background:#ffe3ee}#duo .pickf small{font-weight:700;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#duo #duo-text{width:100%;box-sizing:border-box;margin:8px 0;border-radius:99px;text-align:center}#duo-fl{display:flex;gap:6px;overflow-x:auto}#duo #duo-fl button{margin:0;border-radius:99px;white-space:nowrap;font-size:13px}
#duo #duo-st button{border-radius:50%;width:48px;height:48px;padding:0;vertical-align:middle;margin:3px}#duo #duo-st button:last-child{width:auto;border-radius:99px;padding:0 16px}
#duo #duo-save{display:block;width:100%;margin:10px 0;border:0;border-radius:99px;padding:15px;background:#d9477a;color:#fff;font-weight:700}#duo #duo-again{width:100%;margin:0;border-radius:99px}
#duo-pos small{max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:700}`;
const coin='<svg width="30" height="30" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f5b700"/><circle cx="12" cy="12" r="6" fill="none" stroke="#fff" stroke-width="2"/></svg>';
function page(html){ui.innerHTML='<style>'+css+'</style><button id="duo-x">Tutup</button><h2>Virtual Snap</h2>'+html+'<p id="duo-msg"></p>';$q('#duo-x').onclick=close}
function close(){unbubble();Object.values(conns).forEach(c=>c.close());if(conn)conn.close();conns={};calls={};streams={};zooms={};list=[];if(peer)peer.destroy();if(stream)stream.getTracks().forEach(t=>t.stop());ui.remove();peer=conn=call=stream=null;busy=paid=false;counting=flash=false;zoom=zoomOther=1;delay=0;face='user';if(panel)menu()}
const sv=d=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
function menu(){
 const card=k=>`<button class="lay ${k===ratio?'on':''}" data-r="${k}"><img alt=""><b>Rasio ${lbl(k)}</b><small>${N} orang</small></button>`;
 panel.innerHTML=`<div class="prof"><button type="button" id="duo-ava" aria-label="Ubah foto profil"></button><input id="duo-pname" maxlength="14" placeholder="Tulis nama kamu">
 <div id="duo-src" hidden><label>${sv('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m4 18 5-5 4 4 3-3 4 4"/><circle cx="9" cy="9" r="1.500"/>')}Galeri<input type="file" accept="image/*" hidden class="pf"></label><button type="button" id="duo-selfbtn">${sv('<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.500"/>')}Foto langsung</button></div></div>
 <div class="pts">${coin}<b>Snap Points</b><b style="margin-left:auto">${points()} koin</b></div>
 <h4>Gabung room teman</h4><div class="join"><input id="duo-code" placeholder="Kode atau link"><button id="duo-join" aria-label="Gabung">${sv('<path d="M5 12h14M13 6l6 6-6 6"/>')}</button><button id="duo-scan" aria-label="Scan QR">${sv('<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h3v3H8zM13 13h3v3h-3z"/>')}</button></div>
 <p id="duo-msg"></p><h4>Jumlah orang</h4><div class="seg">${[2,3,4,5].map(n=>`<button data-n="${n}" class="${n===N?'on':''}">${n}</button>`).join('')}</div><h4>Pilih bentuk foto</h4><div class="grid2">${Object.keys(R).map(card).join('')}</div>`;
 thumbs();
 panel.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{ratio=b.dataset.r;menu()});
 $q('#duo-join').onclick=()=>join($q('#duo-code').value);
 $q('#duo-scan').onclick=scan;
 panel.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{N=+b.dataset.n;menu()});
 const av=()=>{const e=$q('#duo-ava');face_(e,localStorage.getItem('snapin_name'),myAva(),0);e.insertAdjacentHTML('beforeend','<i>'+sv('<path d="M4 20h4L19 9l-4-4L4 16z"/>')+'</i>')};av();
 $q('#duo-ava').onclick=()=>{$q('#duo-src').hidden=!$q('#duo-src').hidden};
 $q('#duo-selfbtn').onclick=()=>selfie(()=>{$q('#duo-src').hidden=true;av()});
 $q('#duo-pname').value=localStorage.getItem('snapin_name')||'';$q('#duo-pname').oninput=e=>{localStorage.setItem('snapin_name',e.target.value.trim());av()};
 panel.querySelectorAll('.pf').forEach(i=>i.onchange=async()=>{if(!i.files[0])return;const u=URL.createObjectURL(i.files[0]),m=await img(u),c=document.createElement('canvas'),k=Math.min(m.width,m.height);c.width=c.height=160;c.getContext('2d').drawImage(m,(m.width-k)/2,(m.height-k)/2,k,k,0,0,160,160);URL.revokeObjectURL(u);localStorage.setItem('snapin_ava',c.toDataURL('image/jpeg',.8));$q('#duo-src').hidden=true;av()});
}
function join(text){
 const c=String(text).trim().toUpperCase().split('/').pop();
 if(!/^[A-Z2-9]{5}$/.test(c))return msg('Kode atau link tidak dikenali');start(false,c);
}
const lib=(url,name)=>window[name]?Promise.resolve():new Promise((ok,no)=>{const e=document.createElement('script');e.src=url;e.onload=ok;e.onerror=no;document.head.appendChild(e)});
async function scan(){
 if(document.getElementById('duo-scanner'))return;
 const box=document.createElement('div');box.id='duo-scanner';box.innerHTML='<div class="hole"><video playsinline muted></video><i></i></div><h3>Scan QR Snapin</h3><p>Arahkan kamera ke kode QR milik temanmu</p><button aria-label="Tutup">'+sv('<path d="M6 6l12 12M18 6 6 18"/>')+'</button>';
 document.body.appendChild(box);let cam;const stop=()=>{if(cam)cam.getTracks().forEach(t=>t.stop());box.remove()};box.querySelector('button').onclick=stop;
 try{await lib('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js','jsQR');cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})}catch(e){stop();return msg('Kamera atau internet bermasalah')}
 if(!box.isConnected)return stop();
 const v=box.querySelector('video'),c=document.createElement('canvas'),x=c.getContext('2d');v.srcObject=cam;v.play();
 const tick=()=>{if(!box.isConnected)return stop();
  if(v.videoWidth){c.width=v.videoWidth;c.height=v.videoHeight;x.drawImage(v,0,0);const q=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);
   if(q&&q.data.startsWith('snapin://duo/')){stop();return join(q.data)}}
  setTimeout(tick,250)};tick();
}
function share(kind){
 const link='snapin://duo/'+roomCode,box=$q('#duo-share');box.innerHTML='';
 if(kind==='qr')return lib('https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js','QRCode').then(()=>{box.innerHTML='<div style="display:inline-block;background:#fff;padding:12px"></div>';new QRCode(box.firstChild,{text:link,width:180,height:180})}).catch(()=>msg('QR gagal dimuat'));
 box.innerHTML=`<input readonly value="${link}"><button>Salin</button>`;
 box.querySelector('button').onclick=()=>{box.querySelector('input').select();document.execCommand('copy');msg('Link disalin')};
}
async function start(h,code){
 if(!localStorage.getItem('snapin_name'))return msg('Isi nama dulu');if(!navigator.onLine)return msg('Butuh sinyal internet');
 frame='';shots=null;deco={text:'',items:[],f:'none'};
 if(busy)return;busy=true;host=h;
 ui=document.createElement('div');ui.id='duo';document.body.appendChild(ui);page('');msg('Menyiapkan kamera...');
 try{await lib(PEER,'Peer');
  const v={facingMode:'user',width:{ideal:1280}};
  stream=await navigator.mediaDevices.getUserMedia({video:v,audio:true}).catch(()=>navigator.mediaDevices.getUserMedia({video:v}));
 }catch(e){busy=false;return msg('Kamera atau internet bermasalah')}
 if(!ui.isConnected)return stream.getTracks().forEach(t=>t.stop());
 if(h)code=Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
 peer=h?new Peer('snapin-duo-'+code):new Peer();
 peer.on('disconnected',()=>setTimeout(()=>peer&&!peer.destroyed&&peer.reconnect(),1500));
 peer.on('error',e=>{net();if(!(conn&&conn.open))msg('Gagal tersambung: '+e.type)});
 roomCode=code;room(code);
 if(h)peer.once('open',()=>{if(!paid){paid=true;localStorage.setItem(KEY,points()-COST)}if($q('#duo-share')){$q('#duo-pick').hidden=false;share('qr')}});
 peer.on('call',c=>{c.answer(stream);hear(c)});
 if(h){peer.on('open',id=>{my=0;joinNo=0;list=Array(N).fill(null);list[0]={id,name:me,j:0,c:0,ava:myAva()};people()});peer.on('connection',accept)}
 else peer.on('open',()=>wire(peer.connect('snapin-duo-'+code,{reliable:true,metadata:{name:me}})));
}
function slim(c){setTimeout(()=>{const pc=c.peerConnection;if(!pc)return;pc.getSenders().filter(x=>x.track&&x.track.kind==='video').forEach(x=>{const q=x.getParameters();if(!q.encodings||!q.encodings.length)q.encodings=[{}];
 Object.assign(q.encodings[0],{scaleResolutionDownBy:N>2?3:2,maxBitrate:N>2?250000:600000});x.setParameters(q).catch(()=>{})})},1500)}
function hear(c){slim(c);calls[c.peer]=c;c.on('stream',st=>{streams[c.peer]=st;paint();net()})}
const cast=(d,not)=>Object.values(conns).forEach(c=>{if(c!==not&&c.open)c.send(d)});
const roster=()=>{cast({t:'roster',list});people();paint()};
function accept(c){
 c.on('open',()=>{const k=list.indexOf(null);if(k<0){c.send({t:'full'});return setTimeout(()=>c.close(),500)}
  conns[c.peer]=c;list[k]={id:c.peer,name:String(c.metadata&&c.metadata.name||'Teman'),j:++joinNo,c:[0,1,2,3,4].find(x=>!list.some(m=>m&&m.c===x)),ava:''};c.send({t:'setup',ratio,n:N,frame});roster()});
 c.on('data',d=>{if(d.t==='ava'){const m=list.find(m=>m&&m.id===c.peer);if(m&&typeof d.img==='string'&&d.img.length<60000){m.ava=d.img;roster()}return}if(d.t==='move'){const a=list.findIndex(m=>m&&m.id===c.peer);if(a>=0&&!list[d.to]){list[d.to]=list[a];list[a]=null;roster()}return}
  if(['chat','zoom','photo'].includes(d.t)){cast(d,c);on(d)}});
 c.on('close',()=>{if(!conns[c.peer])return;delete conns[c.peer];delete streams[c.peer];const k=list.findIndex(m=>m&&m.id===c.peer);if(k>=0)list[k]=null;roster();net();msg('Teman terputus');compose()});
}

const ic=d=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const I={back:ic('<path d="M19 12H5M12 5l-7 7 7 7"/>'),swap:ic('<path d="M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4"/>'),flash:ic('<path d="M13 2 4 14h7l-1 8 10-13h-7z"/>'),timer:ic('<circle cx="12" cy="13" r="8"/><path d="M12 9v4M9 2h6"/>')};
function room(code){
 list=[];got={};me=localStorage.getItem('snapin_name')||'';
 page(`<div id="duo-lobby"><div class="bar"><button class="rnd" id="duo-leave" aria-label="Keluar">${sv('<path d="M19 12H5M12 5l-7 7 7 7"/>')}</button><b>Ruang Virtual Snap</b>${wifi()}</div>
 ${host?'<div class="card qr"><small>Scan untuk bergabung</small><div id="duo-share"></div><p class="code">'+code+'</p><div id="duo-pick" hidden><button id="duo-link">'+sv('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5h10"/>')+' Salin link</button><button class="on" id="duo-send">'+sv('<path d="M12 4v12M7 9l5-5 5 5M5 20h14"/>')+' Bagikan</button></div></div>':'<div class="card"><small>Kamu masuk ke room</small><p class="code">'+code+'</p></div>'}
 <div class="card"><div id="duo-count-people"></div><div id="duo-people"></div></div>
 <div class="card" id="duo-poscard"><h4>Pilih tempatmu</h4><div id="duo-pos"></div></div>
 <button class="rnd mic" id="duo-mic" aria-label="Mikrofon"></button>
 ${host?'<button class="go" id="duo-go" disabled>Mulai foto</button>':'<p class="wait">Menunggu pembuat room memulai</p>'}</div>
 <div id="duo-cam" hidden><div class="top"><button class="rnd" id="duo-back" aria-label="Keluar">${I.back}</button>${wifi()}<button class="rnd" id="duo-swap" aria-label="Ganti kamera">${I.swap}</button></div>
 <div class="frame"><div class="tools"><button class="tool" id="duo-mic-cam" aria-label="Mikrofon"></button><button class="tool" id="duo-flash" aria-label="Flash">${I.flash}</button><button class="tool" id="duo-timer" aria-label="Timer">${I.timer}<small></small></button></div>
 <div class="stage"></div>
 <div class="big" id="duo-count"></div><div class="zoom">${[1,2,5].map(z=>`<button data-z="${z}">${z}×</button>`).join('')}</div></div>
 ${host?'<button class="shutter" id="duo-snap" aria-label="Foto berdua"></button>':''}<div id="duo-chat"><div id="duo-log"></div><div><input id="duo-say" maxlength="120" placeholder="Tulis chat"><button id="duo-sendchat">Kirim</button></div></div></div>`);
 ui.classList.add('lob');
 layout();
 $q('#duo-back').onclick=close;$q('#duo-sendchat').onclick=()=>{const t=$q('#duo-say').value.trim();if(!t||!linked())return;send({t:'chat',m:t,n:me});say(me,t);$q('#duo-say').value=''};$q('#duo-swap').onclick=swap;
 $q('#duo-flash').onclick=()=>{flash=!flash;tools()};
 $q('#duo-timer').onclick=()=>{delay=delay?0:3;send({t:'timer',delay});tools()};
 ui.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>{zoom=+b.dataset.z;send({t:'zoom',zoom,id:peer.id});tools()});
 $q('#duo-mic').onclick=micToggle;$q('#duo-mic-cam').onclick=micToggle;$q('#duo-leave').onclick=close;
 people();
 if(host){$q('#duo-link').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText('snapin://duo/'+roomCode);msg('Link disalin')};
  $q('#duo-send').onclick=()=>{const text='Gabung Virtual Snap: snapin://duo/'+roomCode;window.SnapinFiles&&SnapinFiles.shareText?SnapinFiles.shareText(text):navigator.share?navigator.share({text}).catch(()=>{}):location.href='https://wa.me/?text='+encodeURIComponent(text)};
  $q('#duo-go').onclick=()=>{send({t:'go'});live()};$q('#duo-snap').onclick=()=>{if(counting)return;send({t:'snap',delay});countdown()}}
 tools();
}
const send=d=>{if(host)cast(d);else if(conn&&conn.open)conn.send(d)};
const linked=()=>host?Object.values(conns).some(c=>c.open):!!(conn&&conn.open);
const wifi=()=>'<span class="rnd net">'+netIc(linked())+'</span>';
const netIc=on=>'<svg class="wf'+(on?' ok':'')+'" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path class="a3" d="M2 9a15 15 0 0 1 20 0"/><path class="a2" d="M5 12.5a10 10 0 0 1 14 0"/><path class="a1" d="M8.500 16a5 5 0 0 1 7 0"/><path d="M12 19.500h.01"/>'+(on?'':'<path class="x" d="M15.500 16.500l6 6M21.500 16.500l-6 6"/>')+'</svg>';
const net=()=>ui&&ui.querySelectorAll('.net').forEach(e=>e.innerHTML=netIc(linked()));
const micIc=on=>sv('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'+(on?'':'<path d="M4 4l16 16"/>'));
const micTrack=()=>stream&&stream.getAudioTracks()[0];
function micPaint(){const t=micTrack(),on=!!(t&&t.enabled);ui&&ui.querySelectorAll('#duo-mic,#duo-mic-cam,.bub-mic').forEach(b=>{b.innerHTML=micIc(on);b.classList.toggle('off',!on)});const bm=document.querySelector('#duo-bubble .bub-mic');if(bm)bm.innerHTML=micIc(on)}
function micToggle(){const t=micTrack();if(!t)return msg('Mikrofon belum diizinkan. Aktifkan di Pengaturan HP, lalu masuk lagi');t.enabled=!t.enabled;micPaint()}
function people(){
 const box=$q('#duo-pos');if(!box)return;const full=list.filter(Boolean);
 $q('#duo-count-people').textContent=full.length+' dari '+N+' orang sudah bergabung';
 const P=$q('#duo-people');P.innerHTML='';full.forEach(m=>{const d=document.createElement('span');d.innerHTML='<i></i><small></small>';face_(d.querySelector('i'),m.name,m.ava,m.c);d.querySelector('small').textContent=m.name;P.appendChild(d)});
 box.innerHTML='';const [a,b]=R[ratio],rows=rowsFor(N),cols=Math.max(...rows);box.style.aspectRatio=(a*cols)+'/'+(b*rows.length);box.style.width='min(100%,'+Math.round(330*a*cols/(b*rows.length))+'px)';let k=0;
 rows.forEach(n=>{const row=document.createElement('div');box.appendChild(row);for(let i=0;i<n;i++){const at=k++,m=list[at],mine=m&&peer&&m.id===peer.id,el=document.createElement('button');
  el.innerHTML='<i></i><small></small>';const f=el.querySelector('i');if(m){face_(f,m.name,m.ava,m.c);el.style.borderColor=COL[m.c||0]}else f.textContent='+';
  el.querySelector('small').textContent=mine?'Kamu':m?m.name:'Pindah sini';el.disabled=!!m&&!mine;el.className=mine?'mine':m?'taken':'';
  el.onclick=()=>{if(m)return;if(!host)return send({t:'move',to:at});list[at]=list[my];list[my]=null;my=at;roster()};row.appendChild(el)}});
 const go=$q('#duo-go');if(go)go.disabled=full.length<N;micPaint();
}
function paint(){
 const s=$q('.stage');if(!s||!peer)return;const k=list.findIndex(m=>m&&m.id===peer.id);if(k>=0)my=k;
 list.forEach((m,i)=>{const v=$q('#v'+i);if(!v)return;const mineOn=i===my&&m,st=m?(mineOn?stream:streams[m.id]):null;v.muted=!!mineOn;if(v.srcObject!==(st||null)){v.srcObject=st||null;if(st)v.play().catch(()=>{})}});
 const me1=list[my];if(!host&&me1)list.forEach(m=>{if(m&&m.j<me1.j&&!calls[m.id])hear(peer.call(m.id,stream))});
 const snap=$q('#duo-snap');if(snap)snap.disabled=!linked();tools();
}
function tools(){
 if(!$q('#duo-flash'))return;
 $q('#duo-flash').classList.toggle('on',flash);$q('#duo-timer').classList.toggle('on',!!delay);$q('#duo-timer small').textContent=delay?'3s':'';
 ui.querySelectorAll('[data-z]').forEach(b=>b.classList.toggle('on',+b.dataset.z===zoom));
 list.forEach((m,i)=>{const v=$q('#v'+i);if(v)v.style.transform=i===my?`scale(${face==='user'?-zoom:zoom},${zoom})`:`scale(${m&&zooms[m.id]||1})`});
}
async function swap(){
 const next=face==='user'?'environment':'user';
 try{const t=(await navigator.mediaDevices.getUserMedia({video:{facingMode:next,width:{ideal:1280}}})).getVideoTracks()[0];
  const old=stream.getVideoTracks()[0];stream.removeTrack(old);old.stop();stream.addTrack(t);face=next;
  for(const c of Object.values(calls)){const sn=c.peerConnection&&c.peerConnection.getSenders().find(x=>x.track&&x.track.kind==='video');if(sn)await sn.replaceTrack(t)}
  $q('#v'+my).srcObject=stream;tools();
 }catch(e){msg('Kamera tidak bisa diganti')}
}
function layout(){const s=$q('.stage'),rows=rowsFor(N),cols=Math.max(...rows),[a,b]=R[ratio];s.innerHTML=Array.from({length:N},(_,i)=>'<div class="slot"><video id="v'+i+'" autoplay playsinline></video></div>').join('');
 s.classList.toggle('v',stacked());s.style.display='grid';s.style.gridTemplateColumns='repeat(6,1fr)';let k=0;const e=s.querySelectorAll('.slot');
 rows.forEach(n=>{for(let i=0;i<n;i++){e[k].style.gridColumn='span '+6/n;e[k++].style.aspectRatio=(a*cols/n)+'/'+b}})}
function live(){unbubble();const o=$q('#duo-out');if(o)o.remove();const l=$q('#duo-lobby'),c=$q('#duo-cam');if(!l||!c.hidden)return;l.hidden=true;c.hidden=false;ui.classList.add('live');ui.classList.toggle('wide',stacked());tools()}
function wire(c){conn=c;
 c.on('data',on);c.on('open',()=>{net();if(myAva())c.send({t:'ava',img:myAva()})});
 c.on('close',()=>{net();msg('Room terputus')});
}
function on(d){
 if(d.t==='roster'){list=d.list;paint();people()}
 else if(d.t==='setup'){ratio=d.ratio;N=d.n;frame=d.frame||frame;layout()}
 else if(d.t==='full')msg('Room sudah penuh');
 else if(d.t==='chat')say(d.n||'Teman',d.m);
 else if(d.t==='zoom'){zooms[d.id]=d.zoom;tools()}
 else if(d.t==='photo'){got[d.slot]=d.img;compose()}
 else if(d.t==='deco'){deco=d;paintResult()}
 else if(d.t==='save'){const b=$q('#duo-save');if(b)b.click()}
 else if(d.t==='go')live();
 else if(d.t==='frame'){frame=d.frame;paintResult()}
 else if(d.t==='snap'){delay=d.delay;tools();countdown()}
 else if(d.t==='timer'){delay=d.delay;tools()}
}
function say(n,t){const l=$q('#duo-log');if(!l)return;const p=document.createElement('p');p.textContent=n+': '+t;l.appendChild(p);l.scrollTop=1e6}
function greet(){const e=$q('#duo-who');if(e)e.textContent=me+' & '+friend}
function countdown(){got={};let n=delay;const el=$q('#duo-count');if(!el)return;counting=true;
 const tick=()=>{el.textContent=n||'';if(n-->0)return setTimeout(tick,1000);
  let f;if(flash){f=document.createElement('div');f.className='flash';ui.appendChild(f)}
  setTimeout(()=>{const pic=shot();if(f)f.remove();counting=false;got[my]=pic;send({t:'photo',slot:my,img:pic});compose()},flash?350:0)};tick()}
function shot(){
 const v=$q('#v'+my),[a,b]=R[ratio];let src=v,w=v.videoWidth,h=v.videoHeight,g=0;
 try{let t=window.SnapinNative.getTilt();if(typeof t==='string')t=JSON.parse(t);g=t.gamma||0}catch(e){}
 if(a>b&&h>w&&Math.abs(g)>45){const r=document.createElement('canvas');r.width=h;r.height=w;const x=r.getContext('2d');x.translate(h/2,w/2);x.rotate((g>0?-1:1)*Math.PI/2);x.drawImage(v,-w/2,-h/2);src=r;[w,h]=[h,w]}
 let cw=w,ch=w*b/a;if(ch>h){ch=h;cw=h*a/b}
 const c=document.createElement('canvas');c.width=a>=b?1280:Math.round(1280*a/b);c.height=Math.round(c.width*b/a);
 cw/=zoom;ch/=zoom;const x2=c.getContext('2d');if(face==='user'){x2.translate(c.width,0);x2.scale(-1,1)}x2.drawImage(src,(w-cw)/2,(h-ch)/2,cw,ch,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.9)}
const img=s=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.src=s});
async function compose(){
 const need=list.filter(Boolean).length;if(need<2||Object.keys(got).length<need)return;
 shots=await Promise.all(Object.keys(got).sort().map(k=>img(got[k])));if(!frame)frame=duoFrames.list()[0].id;
 let o=$q('#duo-out');if(!o){o=document.createElement('div');o.id='duo-out';ui.appendChild(o)}
 o.innerHTML='<div class="top"><button class="rnd" id="duo-exit" aria-label="Keluar">'+I.back+'</button><b>Edit bingkai</b><span style="display:flex;gap:6px"><button class="rnd bub-mic" aria-label="Mikrofon"></button>'+wifi()+'</span></div><canvas id="duo-res" aria-label="Hasil Virtual Snap"></canvas><div class="hostonly"><div class="pickf"></div><div id="duo-fl"></div><input id="duo-text" maxlength="30" placeholder="Tulis teks"><div id="duo-st"></div></div><p><button class="on" id="duo-save">Simpan ke galeri</button><button id="duo-again">Ambil ulang</button><button id="duo-mic2"></button></p>';
 $q('#duo-cam').hidden=true;
 const row=o.querySelector('.pickf');
 $q('#duo-exit').onclick=close;o.querySelector('.bub-mic').onclick=micToggle;o.classList.toggle('guest',!host);let sel='';
 const push=()=>{send({...deco,t:'deco'});paintResult()};
 $q('#duo-text').value=deco.text;$q('#duo-text').oninput=e=>{deco.text=e.target.value;push()};
 Object.keys(ART).forEach(k=>{const b=document.createElement('button');b.setAttribute('aria-label',k);b.innerHTML='<svg viewBox="0 0 100 100" width="28" height="28"><path d="'+ART[k][0]+'" fill="'+ART[k][1]+'"/></svg>';
  b.onclick=()=>{const o={s:k,x:.5,y:.5,z:1};deco.items.push(o);pick=o;push();msg('Geser untuk memindah, cubit untuk memperbesar')};$q('#duo-st').appendChild(b)});
 [['Asli','none'],['Hitam putih','grayscale(1)'],['Retro','sepia(.55) contrast(1.05)'],['Cerah','brightness(1.15) saturate(1.2)']].forEach(([n,f])=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{deco.f=f;push()};$q('#duo-fl').appendChild(b)});
 const undo=document.createElement('button');undo.textContent='Hapus';undo.onclick=()=>{const i=deco.items.indexOf(pick);deco.items.splice(i<0?deco.items.length-1:i,1);pick=null;push()};$q('#duo-st').appendChild(undo);
 gestures($q('#duo-res'),push);
 duoFrames.list().forEach((f,i)=>{const t=document.createElement('button');t.dataset.f=f.id;t.innerHTML='<img alt=""><small></small>';t.querySelector('small').textContent=f.name;
  setTimeout(()=>{const [a,b]=R[ratio],sm=shots.map(m=>{const k=document.createElement('canvas');k.width=240;k.height=Math.round(240*m.height/m.width);k.getContext('2d').drawImage(m,0,0,k.width,k.height);return k});
   try{t.querySelector('img').src=duoFrames.render(sm,{w:a,h:b},f.id).toDataURL('image/jpeg',.75)}catch(e){t.querySelector('img').src=duoFrames.thumb(f.id)}},i*60);t.onclick=()=>{frame=f.id;send({t:'frame',frame});paintResult()};row.appendChild(t)});
 bubble();micPaint();
 $q('#duo-again').onclick=()=>{send({t:'go'});live()};
 $q('#duo-save').onclick=()=>{if(host)send({t:'save'});if(window.SnapinFiles){msg(SnapinFiles.saveImage(result.split(',')[1])?'Tersimpan':'Gagal menyimpan')}else{const a=document.createElement('a');a.href=result;a.download='duosnap.jpg';a.click()}};
 paintResult();
}
function bubble(){
 unbubble();let n=0;
 list.forEach(m=>{const st=m&&streams[m.id];if(!st)return;const b=document.createElement('div');b.className='duo-bub';b.innerHTML='<video autoplay playsinline></video><small></small>';b.style.top=(76+n++*92)+'px';
  b.querySelector('small').textContent=m.name;b.style.borderColor=COL[m.c||0];document.body.appendChild(b);const v=b.querySelector('video');v.srcObject=st;v.play().catch(()=>{});
  let dx,dy,drag=false;b.onpointerdown=e=>{drag=true;dx=e.clientX-b.offsetLeft;dy=e.clientY-b.offsetTop;b.setPointerCapture(e.pointerId)};
  b.onpointermove=e=>{if(!drag)return;b.style.right='auto';b.style.left=Math.max(0,Math.min(innerWidth-b.offsetWidth,e.clientX-dx))+'px';b.style.top=Math.max(0,Math.min(innerHeight-b.offsetHeight,e.clientY-dy))+'px'};b.onpointerup=()=>drag=false});
}
const unbubble=()=>document.querySelectorAll('.duo-bub').forEach(b=>b.remove());
const ART={
 hati:['M50 88C20 66 6 50 6 32C6 18 17 10 29 10C38 10 46 15 50 24C54 15 62 10 71 10C83 10 94 18 94 32C94 50 80 66 50 88Z','#ff6f9c'],
 bintang:['M50 5L62 36L95 38L69 59L78 92L50 73L22 92L31 59L5 38L38 36Z','#ffc83d'],
 kilau:['M50 4Q56 44 96 50Q56 56 50 96Q44 56 4 50Q44 44 50 4Z','#8fd3ff'],
 bunga:['M50 50C20 20 45 -5 50 25C55 -5 80 20 62 40C95 25 105 60 72 55C100 80 65 105 55 68C50 105 15 85 40 60C5 75 -5 40 32 45C5 20 35 10 50 50Z','#c79bff'],
 mahkota:['M10 80L6 25L30 48L50 14L70 48L94 25L90 80Z','#f5b72e'],
 pita:['M50 50L10 22Q2 50 10 78ZM50 50L90 22Q98 50 90 78ZM40 40H60V60H40Z','#ff4f81']};
let base,pick=null;
function box(o,c,x){
 if(o){const d=c.width*.13*o.z;return{cx:o.x*c.width,cy:o.y*c.height,w:d,h:d}}
 const f=c.width*.06*(deco.tz||1);x.font='700 '+f+'px sans-serif';
 return{cx:(deco.tx??.5)*c.width,cy:(deco.ty??.95)*c.height,w:x.measureText(deco.text).width,h:f*1.3}}
function drawDeco(){
 const c=$q('#duo-res'),x=c.getContext('2d');c.width=base.c.width;c.height=base.c.height;x.drawImage(base.c,0,0);
 x.textAlign='center';x.textBaseline='middle';
 deco.items.forEach(o=>{const b=box(o,c,x);x.save();x.translate(b.cx-b.w/2,b.cy-b.h/2);x.scale(b.w/100,b.h/100);
  const p=new Path2D(ART[o.s][0]);x.lineJoin='round';x.lineWidth=9;x.strokeStyle='#fff';x.stroke(p);x.fillStyle=ART[o.s][1];x.fill(p);x.restore()});
 if(deco.text){const b=box(null,c,x);x.lineWidth=b.h*.16;x.lineJoin='round';x.strokeStyle='#fff';x.fillStyle='#4a2a3a';x.strokeText(deco.text,b.cx,b.cy);x.fillText(deco.text,b.cx,b.cy)}}
function gestures(c,push){
 const pts=new Map();let t=null,last,dist=0;
 const pos=e=>{const r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height}};
 const hit=p=>{const x=c.getContext('2d'),m=c.width*.03,inside=o=>{const b=box(o,c,x);return Math.abs(p.x-b.cx)<b.w/2+m&&Math.abs(p.y-b.cy)<b.h/2+m};
  for(let i=deco.items.length-1;i>=0;i--)if(inside(deco.items[i]))return deco.items[i];
  return deco.text&&inside(null)?'text':null};
 const span=()=>{const [a,b]=[...pts.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 c.addEventListener('touchstart',e=>{if(host&&(t||hit(pos(e.touches[0]))))e.preventDefault()},{passive:false});
 c.onpointerdown=e=>{if(!host)return;const p=pos(e);if(!pts.size){t=hit(p);if(!t)return;pick=t==='text'?null:t;last=p}
  if(!t)return;pts.set(e.pointerId,p);c.setPointerCapture(e.pointerId);if(pts.size===2)dist=span()};
 c.onpointermove=e=>{if(!pts.has(e.pointerId))return;const p=pos(e);pts.set(e.pointerId,p);const clamp=v=>Math.max(0,Math.min(1,v));
  if(pts.size>1){const d=span(),k=d/(dist||d);dist=d;const z=v=>Math.max(.4,Math.min(4,v*k));if(t==='text')deco.tz=z(deco.tz||1);else t.z=z(t.z)}
  else{const dx=(p.x-last.x)/c.width,dy=(p.y-last.y)/c.height;last=p;
   if(t==='text'){deco.tx=clamp((deco.tx??.5)+dx);deco.ty=clamp((deco.ty??.95)+dy)}else{t.x=clamp(t.x+dx);t.y=clamp(t.y+dy)}}
  drawDeco()};
 c.onpointerup=c.onpointercancel=e=>{if(!pts.delete(e.pointerId))return;if(pts.size){last=[...pts.values()][0]}else{t=null;push()}};
}
function paintResult(){
 if(!shots||!$q('#duo-res'))return;const [a,b]=R[ratio];
 const key=frame+'|'+deco.f;
 if(!base||base.key!==key||base.shots!==shots){
  const tone=shots.map(m=>{const k=document.createElement('canvas');k.width=m.width;k.height=m.height;const g=k.getContext('2d');g.filter=deco.f||'none';g.drawImage(m,0,0);return k});
  base={key,shots,c:duoFrames.render(tone,{w:a,h:b,m:ratio.slice(-1)},frame)}}
 drawDeco();result=$q('#duo-res').toDataURL('image/jpeg',.92);
 ui.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x.dataset.f===frame));
}
window.duoRender=on=>{
 const go=document.getElementById('btn-to-camera'),row=document.getElementById('mode-grid'),mine=row.closest('.setup-block');
 mine.parentNode.querySelectorAll(':scope > .setup-block').forEach(e=>{if(e!==mine&&e.id!=='duo-panel')e.classList.toggle('duo-hide',on)});
 document.getElementById('btn-to-gallery').classList.toggle('duo-hide',on);
 if(!on){const old=document.getElementById('duo-cost');if(old)old.remove();go.classList.remove('duo-go');go.parentNode.classList.remove('duo-bar');if(panel){panel.remove();panel=null;go.innerHTML=label}return}
 if(!panel){label=go.innerHTML;panel=document.createElement('div');panel.id='duo-panel';panel.className='setup-block';mine.after(panel)}
 go.textContent='Mulai';go.classList.add('duo-go');go.parentNode.classList.add('duo-bar');
 let note=document.getElementById('duo-cost');if(!note){note=document.createElement('p');note.id='duo-cost';go.before(note)}
 note.textContent='Sesi Virtual Snap menggunakan '+COST+' Snap Points';
 menu();
};
document.addEventListener('click',e=>{
 if(!panel||!e.target.closest('#btn-to-camera'))return;
 e.stopImmediatePropagation();e.preventDefault();
 if(points()<COST)return msg('Koin tidak cukup');start(true);
},true);
const st=document.createElement('style');st.textContent=`#duo-scanner{position:fixed;inset:0;z-index:10000;background:#000;color:#fff;text-align:center}#duo-scanner video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#duo-scanner .hole{position:absolute;left:50%;top:42%;width:240px;height:240px;margin:-120px;border:4px solid var(--pink-deep);border-radius:28px;box-shadow:0 0 0 100vmax rgba(20,8,16,.6);overflow:hidden}#duo-scanner .hole i{position:absolute;left:10px;right:10px;height:3px;background:var(--pink-deep);animation:sc 1.8s infinite alternate}@keyframes sc{from{top:12px}to{top:220px}}
#duo-scanner h3,#duo-scanner p{position:relative;margin:0;top:64%}#duo-scanner h3{margin-bottom:6px}#duo-scanner button{position:absolute;top:18px;left:16px;width:48px;height:48px;border-radius:50%;border:0;background:rgba(255,255,255,.2);color:#fff}
#duo-bubble{position:fixed;right:12px;top:80px;z-index:10001;width:104px;height:104px;border-radius:50%;border:4px solid var(--pink-deep);box-shadow:0 8px 24px rgba(0,0,0,.35);touch-action:none;background:#222}#duo-bubble video{width:100%;height:100%;border-radius:50%;object-fit:cover}#duo-bubble button{position:absolute;bottom:-8px;right:-8px;width:38px;height:38px;border-radius:50%;border:0;background:#fff;color:#4a2a3a;padding:0;display:grid;place-items:center}
#duo-panel .prof{display:flex;flex-direction:column;align-items:center;gap:12px;padding:20px 16px;border-radius:24px;background:linear-gradient(#ffe3ee,#fff);border:1px solid #ffc7da}
#duo-panel #duo-ava{position:relative;width:92px;height:92px;margin:0;padding:0;border:4px solid #fff;border-radius:50%;color:#fff;font-size:38px;font-weight:700;box-shadow:0 8px 20px -8px #d9477a}
#duo-ava>img{position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:cover}
#duo-ava i{position:absolute;right:-6px;bottom:-4px;width:30px;height:30px;border-radius:50%;background:#fff;color:#d9477a;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.2)}#duo-ava i svg{width:16px;height:16px}
#duo-panel #duo-pname{text-align:center;margin:0;border-radius:99px;border:2px solid #9a5b2a;outline:0;font-weight:700}#duo-panel #duo-pname:focus{border-color:var(--pink-deep)}
#duo-src{display:flex;gap:8px}#duo-src[hidden]{display:none}#duo-panel #duo-src button,#duo-src label{display:flex;align-items:center;gap:6px;margin:0;padding:9px 14px;border:0;border-radius:99px;background:#d9477a;color:#fff;font-size:13px;font-weight:700}
#duo-panel .seg{display:flex;gap:6px;background:#ffe3ee;padding:6px;border-radius:99px}#duo-panel .seg button{flex:1;margin:0;border:0;border-radius:99px;background:none;font-weight:700}#duo-panel .seg button.on{background:#d9477a;color:#fff}
#duo-panel .lay img{width:100%;height:150px;object-fit:contain}
#duo-selfie{position:fixed;inset:0;z-index:10002;background:#231019;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px}
#duo-selfie .ring{width:260px;height:260px;border-radius:50%;overflow:hidden;border:5px solid var(--pink-deep)}#duo-selfie video{width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}
#duo-selfie .snap{width:74px;height:74px;border-radius:50%;background:var(--pink-deep);border:6px solid #fff}#duo-selfie .no{background:none;border:0;color:#fff;font:inherit}
#duo-scanner{background:#231019!important}#duo-scanner .hole{box-shadow:0 0 0 8px rgba(247,107,156,.18)!important}
.duo-bub{position:fixed;right:10px;z-index:10001;width:80px;height:80px;border-radius:50%;border:4px solid;background:#222;box-shadow:0 8px 20px rgba(0,0,0,.35);touch-action:none}.duo-bub video{width:100%;height:100%;border-radius:50%;object-fit:cover}
.duo-bub small{position:absolute;bottom:-8px;left:50%;transform:translateX(-50%);background:#fff;color:#4a2a3a;border-radius:99px;padding:0 8px;font-size:10px;font-weight:700;white-space:nowrap}
.duo-hide{display:none!important}
#duo-panel button,#duo-panel input{font:inherit;border:1px solid var(--line);border-radius:14px;padding:10px 14px;margin:0 6px 6px 0;background:var(--paper);color:var(--plum)}
#duo-panel input{width:100%;box-sizing:border-box}#duo-panel button.on{background:var(--plum);color:var(--paper)}
#duo-ava{display:grid;place-items:center}#duo-ava img{width:52px;height:52px;border-radius:50%}#duo-panel .pts{display:flex;align-items:center;gap:10px;background:var(--paper);border:1px solid var(--line);border-radius:18px;padding:14px}`;document.head.appendChild(st);
})();
