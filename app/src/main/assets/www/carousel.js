/* Template Carousel: tiap tema punya latar, bingkai foto, dan ornamen satu keluarga warna. */
(function(){
const PW=1080,PH=1350,TAU=Math.PI*2;
const cache={};
function img(src){if(!src)return null;if(!cache[src]){const i=new Image();i.done=new Promise(r=>{i.onload=i.onerror=r});i.src=src;cache[src]=i}return cache[src]}
const bgImg=k=>img((window.SNAPIN_BG||{})[k]), elImg=k=>img((window.SNAPIN_EL2||{})[k]);
const CARIMG={};Object.entries(window.SNAPIN_CARBG||{}).forEach(([k,v])=>{const i=new Image();i.src=v;CARIMG[k]=i});
const T={
 pik:{base:'#5c803e',draw:'img',rim:'#fffaf0',film:'#30521f',band:'#f7edd0',stitch:'#30521f',ink:'#30521f',label:'#fff3cf',el:['@star','@daisy','@star','@leaf','@star']},
 pnk:{base:'#e878a0',draw:'img',rim:'#fffaf0',film:'#a82c60',band:'#f7edd0',stitch:'#a82c60',ink:'#a82c60',label:'#fff3cf',el:['@star','@daisy','@star','@leaf','@star']},
 vtg:{base:'#5c3a26',draw:'img',rim:'#fffaf0',film:'#4a2a18',band:'#f7edd0',stitch:'#4a2a18',ink:'#4a2a18',label:'#fff3cf',el:['@star','@daisy','@star','@leaf','@star']},
 lgt:{base:'#7eaadc',draw:'img',rim:'#fffaf0',film:'#1e3e78',band:'#f7edd0',stitch:'#1e3e78',ink:'#1e3e78',label:'#fff3cf',el:['@star','@daisy','@star','@leaf','@star']},
 malam:{base:'#141a3c',draw:'malam',rim:'#fff6dc',film:'#0b0f26',band:'#f7edd0',stitch:'#c9a24e',ink:'#1b2250',label:'#fff3cf',el:['@star','@daisy','@star','@leaf','@star']},
 biru:{base:'#1f3a63',bg:['blue-gingham','denim-stars','denim-patch'],rim:'#f3f7ff',film:'#16294a',band:'#dbe7f7',stitch:'#2f5a94',ink:'#1f3a63',label:'#eef4ff',
  el:['j-pocket','b-denimstar','b-camera','j-bow','b-cassette','j-heart','b-ticket','j-flower','b-star','b-button','b-vinyl']},
 maroon:{base:'#8f0f16',bg:['red-polka','red-locker','red-polka'],rim:'#fbf3e8',film:'#3d060b',band:'#fbf3e8',stitch:'#a3141f',ink:'#8f0f16',label:'#fbf3e8',
  el:['r-leica','r-star','r-vinyl','r-ticket','r-notebook','r-dice','r-disco','r-guitar','r-exclaim','r-megaphone','r-star']},
 peach:{base:'#f6c4cd',bg:['pink-gingham','pink-swirl','pink-gingham'],rim:'#fffafb',film:'#8d3f57',band:'#fff1f4',stitch:'#d9738e',ink:'#8d3f57',label:'#fff5f7',
  el:['p-lily1','p-halfbow','p-sony','p-ticket','p-envelope','p-star3d','p-wax','p-roses','p-star','p-pin','p-stars2']},
 hijau:{base:'#b7c8a5',draw:'sage',rim:'#fbfaf2',film:'#3f5436',band:'#f3f1e2',stitch:'#6f8a5c',ink:'#3f5436',label:'#fbfaf2',
  el:['@daisy','@leaf','@daisy','@leaf','@daisy','@leaf','@daisy','@leaf','@daisy','@leaf','@daisy']},
 jati:{base:'#6a3815',draw:'jati',rim:'#f8e6c8',film:'#2b1406',band:'#e9c896',stitch:'#8a4f22',ink:'#4a2208',label:'#f8e6c8',
  el:['r-leica','@leaf2','r-ticket','@daisy','r-notebook','@leaf2','p-cat2','@daisy','@leaf2','@daisy','@leaf2']},
 chrome:{base:'#d9d9de',bg:['chrome-stars','chrome-jelly','chrome-stars'],rim:'#ffffff',film:'#1c1c21',band:'#f4f4f6',stitch:'#77777f',ink:'#1c1c21',label:'#ffffff',
  el:['@star','@star','@star','@star','@star','@star','@star','@star','@star','@star','@star']}
};
/* posisi dalam satu slide: [x,y,w,h,putar,jenis] */
const PAGES=[
 [[95,150,560,700,-3,'pol'],[725,170,285,380,4,'oval'],[640,680,350,370,5,'pol'],[120,1000,390,250,-3,'pol']],
 [[115,225,370,325,0,'film'],[115,580,370,325,0,'film'],[115,935,370,325,0,'film'],[595,350,400,520,4,'pol']],
 [[85,140,430,500,-4,'pol'],[575,230,420,500,4,'pol'],[220,820,600,400,-2,'pol']]];
const ALT=[
 [[[90,90,900,720,-2,'pol'],[90,860,430,420,4,'pol'],[560,880,430,400,-4,'oval']],[[120,120,840,520,3,'pol'],[120,720,840,520,-3,'pol']],[[190,130,700,880,0,'oval'],[90,1040,420,270,-5,'pol'],[570,1040,420,270,5,'pol']]],
 [[[80,100,450,560,0,'film'],[550,100,450,560,0,'film'],[80,690,450,560,0,'film'],[550,690,450,560,0,'film']],[[140,100,800,1140,0,'oval']],[[100,110,880,380,-2,'pol'],[100,510,880,380,2,'pol'],[100,910,880,380,-2,'pol']]]];
/* ornamen: [x,y,ukuran,putar] per slide */
const ORN=[
 [[850,1185,310,-7],[100,105,190,-14],[610,1185,165,10],[680,110,140,12]],
 [[790,1125,310,6],[960,215,160,12],[570,990,130,-12]],
 [[950,1010,240,9],[105,1160,250,-12],[545,95,165,0],[1000,745,135,-8]]];
const WORDS=[null,['our day',770,190],['sweet memories',330,720]];
function slots(k,N){if(!T[k])return[];if(T[k].sl)return T[k].sl;const out=[];for(let p=0;p<N;p++)((t,h)=>t.draw==='img'||h===0?PAGES:ALT[h-1])(T[k],Object.keys(T).indexOf(k)%3)[p%3].forEach(s=>out.push({x:p*PW+s[0],y:s[1],w:s[2],h:s[3],rot:s[4],type:s[5],page:p}));return out}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function shadow(g,on){g.shadowColor=on?'rgba(20,8,4,.34)':'transparent';g.shadowBlur=on?22:0;g.shadowOffsetY=on?10:0}
function cover(g,i,x,y,w,h){const q=Math.max(w/i.width,h/i.height),sw=w/q,sh=h/q;g.drawImage(i,(i.width-sw)/2,(i.height-sh)/2,sw,sh,x,y,w,h)}
function page(g,t,p){if(t.draw==='img'){const k=Object.keys(T).find(x=>T[x]===t),im=CARIMG[k];if(im&&im.complete)g.drawImage(im,0,0,PW*3,PH);return}if(t.draw==='malam'){const q=g.createLinearGradient(0,0,0,PH);q.addColorStop(0,'#141a3c');q.addColorStop(1,'#5b3a72');g.fillStyle=q;g.fillRect(p*PW,0,PW,PH);g.fillStyle='#ffe9a8';for(let i=0;i<60;i++){g.beginPath();g.arc(p*PW+(i*397)%PW,(i*733)%PH,i%8?3:8,0,TAU);g.fill()}return}const x=p*PW;g.fillStyle=t.base;g.fillRect(x,0,PW,PH);
 const b=t.bg&&bgImg(t.bg[p%3]);if(b&&b.width){cover(g,b,x,0,PW,PH);return}
 if(t.draw==='sage'){g.fillStyle='rgba(255,255,255,.22)';for(let i=0;i<PW;i+=120)g.fillRect(x+i,0,60,PH);for(let j=0;j<PH;j+=120)g.fillRect(x,j,PW,60)}
 if(t.draw==='jati'){for(let j=0;j<PH;j+=150){g.fillStyle=(j/150)%2?'#754019':'#673614';g.fillRect(x,j,PW,148);g.strokeStyle='rgba(30,12,2,.28)';g.lineWidth=3;for(let n=0;n<4;n++){g.beginPath();g.moveTo(x,j+22+n*33);g.bezierCurveTo(x+320,j+n*33,x+700,j+52+n*33,x+PW,j+22+n*33);g.stroke()}}}}
function seam(g,t,x){g.save();shadow(g,true);g.fillStyle=t.band;g.fillRect(x-24,-30,48,PH+60);shadow(g,false);
 for(let y=10;y<PH;y+=34){g.beginPath();g.arc(x-24,y,13,0,TAU);g.arc(x+24,y,13,0,TAU);g.fill()}
 g.strokeStyle=t.stitch;g.lineWidth=5;g.lineCap='round';g.setLineDash([14,16]);[-12,12].forEach(d=>{g.beginPath();g.moveTo(x+d,8);g.lineTo(x+d,PH-8);g.stroke()});g.restore()}
function path(g,s){if(s.type==='oval'){g.beginPath();g.ellipse(0,0,s.w/2,s.h/2,0,0,TAU)}else rr(g,-s.w/2,-s.h/2,s.w,s.h,8)}
function filmBase(g,t,p){const x=p*PW+75;g.save();shadow(g,true);g.fillStyle=t.film;rr(g,x,190,450,1105,18);g.fill();shadow(g,false);g.fillStyle=t.rim;for(let y=210;y<1270;y+=62){rr(g,x+10,y,20,30,6);g.fill();rr(g,x+420,y,20,30,6);g.fill()}g.restore()}
function frame(g,t,s,fill,guides){g.save();g.translate(s.x+s.w/2,s.y+s.h/2);g.rotate(s.rot*Math.PI/180);
 if(s.type==='pol'){shadow(g,true);g.fillStyle=t.rim;rr(g,-s.w/2-20,-s.h/2-20,s.w+40,s.h+76,10);g.fill();shadow(g,false)}
 if(s.type==='oval'){shadow(g,true);g.fillStyle=t.rim;g.beginPath();g.ellipse(0,0,s.w/2+22,s.h/2+22,0,0,TAU);g.fill();shadow(g,false);g.strokeStyle=t.stitch;g.lineWidth=5;g.setLineDash([5,14]);g.lineCap='round';g.beginPath();g.ellipse(0,0,s.w/2+11,s.h/2+11,0,0,TAU);g.stroke();g.setLineDash([])}
 g.save();path(g,s);g.clip();g.fillStyle='#ece6ea';g.fillRect(-s.w/2,-s.h/2,s.w,s.h);
 if(fill){const i=fill.img,side=(fill.turn||0)%180!==0,iw=side?i.height:i.width,ih=side?i.width:i.height,q=Math.max(s.w/iw,s.h/ih)*(fill.z||1),mx=(iw*q-s.w)/2,my=(ih*q-s.h)/2;
  fill.ox=Math.max(-mx,Math.min(mx,fill.ox||0));fill.oy=Math.max(-my,Math.min(my,fill.oy||0));
  g.translate(fill.ox,fill.oy);g.rotate((fill.turn||0)*Math.PI/180);g.drawImage(i,-i.width*q/2,-i.height*q/2,i.width*q,i.height*q)}
 else if(guides){g.strokeStyle='#a89aa4';g.lineWidth=10;g.lineCap='round';g.beginPath();g.moveTo(-36,0);g.lineTo(36,0);g.moveTo(0,-36);g.lineTo(0,36);g.stroke()}
 g.restore();g.restore()}
function doodle(g,kind,sz){const r=sz/2;shadow(g,true);
 if(kind==='@daisy'){g.fillStyle='#fffaf0';for(let i=0;i<8;i++){g.save();g.rotate(i*TAU/8);g.beginPath();g.ellipse(0,-r*.55,r*.21,r*.43,0,0,TAU);g.fill();g.restore()}g.fillStyle='#e8b53a';g.beginPath();g.arc(0,0,r*.27,0,TAU);g.fill()}
 else if(kind[1]==='l'){const c=kind==='@leaf2'?['#8d9a4c','#b3ae5c']:['#5f7a4b','#7f9a68'];[-1,0,1].forEach(k=>{g.save();g.rotate(k*.75);g.fillStyle=c[k?1:0];g.beginPath();g.moveTo(0,r*.5);g.quadraticCurveTo(-r*.42,-r*.15,0,-r);g.quadraticCurveTo(r*.42,-r*.15,0,r*.5);g.fill();g.restore()})}
 else{const gr=g.createLinearGradient(-r,-r,r,r);[[0,'#ffffff'],[.4,'#8d8d98'],[.62,'#eeeef2'],[1,'#55555e']].forEach(s=>gr.addColorStop(s[0],s[1]));g.fillStyle=gr;g.beginPath();for(let i=0;i<8;i++){const a=i*TAU/8-TAU/4,q=i%2?r*.24:r;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.closePath();g.fill()}}
function sticker(g,name,x,y,sz,rot){g.save();g.translate(x,y);g.rotate(rot*Math.PI/180);
 if(name[0]==='@')doodle(g,name,sz);else{const i=elImg(name);if(i&&i.width){const q=sz/Math.max(i.width,i.height);shadow(g,true);g.drawImage(i,-i.width*q/2,-i.height*q/2,i.width*q,i.height*q)}}g.restore()}
/* fills: {nomorSlot: {img,z,ox,oy,turn}} */
function paint(g,k,N,fills,guides,bg){const t=T[k]||T.chrome;fills=fills||{};
 if(t.sl){if(bg)bg(g,N*PW,PH);else{g.fillStyle='#fff';g.fillRect(0,0,N*PW,PH)}slots(k,N).forEach((s,i)=>frame(g,t,s,fills[i],guides));if(t.im.complete)g.drawImage(t.im,0,0,t.n*PW,PH);return}
 if(bg)bg(g,N*PW,PH);else{for(let p=0;p<N;p++){g.save();g.beginPath();g.rect(p*PW,0,PW,PH);g.clip();page(g,t,p);g.restore()}
 for(let p=1;p<N;p++)seam(g,t,p*PW)}
 for(let p=0;p<N;p++)if(p%3===1)filmBase(g,t,p);
 slots(k,N).forEach((s,i)=>frame(g,t,s,fills[i],guides));
 let n=0;for(let p=0;p<N;p++){ORN[p%3].forEach(o=>sticker(g,t.el[n++%t.el.length],p*PW+o[0],o[1],o[2],o[3]));
  const w=WORDS[p%3];if(w){g.save();g.translate(p*PW+w[1],w[2]);g.rotate(-.07);g.font='700 66px "Dancing Script",cursive';const W=g.measureText(w[0]).width+56;shadow(g,true);g.fillStyle=t.label;rr(g,-W/2,-48,W,96,48);g.fill();shadow(g,false);g.fillStyle=t.ink;g.textAlign='center';g.textBaseline='middle';g.fillText(w[0],0,2);g.restore()}}}
function add(k,r){const im=new Image();im.src=r.dataURL;const n=Math.max(1,Math.round(r.W/(r.H*.8))),fx=n*PW/r.W,fy=PH/r.H;T[k]={n,sl:r.areas.map(a=>{const x=a.x*fx-5,w=a.width*fx+10;return{x,y:a.y*fy-5,w,h:a.height*fy+10,rot:0,type:'x',page:Math.max(0,Math.min(n-1,Math.floor((x+w/2)/PW)))}}).sort((a,b)=>a.page-b.page||a.y-b.y||a.x-b.x),im,el:[]}}
function ready(k){const t=T[k];if(!t)return Promise.resolve();if(t.sl)return t.im.decode().catch(()=>{});const L=(t.bg||[]).map(bgImg).concat(t.el.filter(e=>e[0]!=='@').map(elImg)).filter(Boolean).map(i=>i.done);
 if(document.fonts)L.push(document.fonts.load('700 66px "Dancing Script"').catch(()=>{}));return Promise.all(L)}
function bgOnly(g,k,N){const t=T[k],gc={pik:'#5c803e',pnk:'#e878a0',vtg:'#8a5a3c',lgt:'#7eaadc'}[k];
 for(let p=0;p<N;p++){g.save();g.beginPath();g.rect(p*PW,0,PW,PH);g.clip();
  if(gc){g.fillStyle='#fbf3e6';g.fillRect(p*PW,0,PW,PH);g.fillStyle=gc;g.globalAlpha=.42;for(let i=0;i<PW;i+=108)g.fillRect(p*PW+i,0,54,PH);for(let j=0;j<PH;j+=108)g.fillRect(p*PW,j,PW,54)}
  else page(g,t,p);g.restore()}}
window.SNAPIN_CAR={bgOnly,page:(g,k,p)=>page(g,T[k],p),has:k=>!!T[k],slots,paint,ready,add,pages:k=>T[k]&&T[k].n};
})();
