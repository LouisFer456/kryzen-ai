"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let toastTimer;
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),4000)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
try{const tg=window.Telegram.WebApp;if(tg.initData){document.documentElement.classList.add("telegram-miniapp");tg.ready();tg.expand();tg.setHeaderColor("#0b0714");tg.BackButton.onClick(()=>history.back());addEventListener("hashchange",()=>location.hash&&location.hash!="#beranda"?tg.BackButton.show():tg.BackButton.hide())}}catch(e){}
/* ---------- Tabs ---------- */
// Splash welcome: tampil setiap buka/refresh, ketuk untuk skip
(function(){
  const splash=$("#splash"); if(!splash) return;
  const hide=()=>{splash.classList.add("hide"); setTimeout(()=>splash.remove(),650)};
  splash.addEventListener("click",hide);
  setTimeout(hide,window.Telegram&&window.Telegram.WebApp&&window.Telegram.WebApp.initData?600:3400);
})();
/* ---------- Splash: partikel + bintang jatuh ---------- */
(function(){
  const cv=document.getElementById("splashCanvas");
  const splash=document.getElementById("splash");
  if(!cv||!splash)return;
  const ctx=cv.getContext("2d");
  let W,H,raf;
  const COLORS=["#a78bfa","#38e1ff","#ff4dd8","#ffffff","#61dc97"];
  function resize(){W=cv.width=innerWidth;H=cv.height=innerHeight}
  resize();addEventListener("resize",resize);
  const dots=Array.from({length:90},()=>({
    x:Math.random()*innerWidth,y:Math.random()*innerHeight,
    vx:(Math.random()-.5)*.7,vy:(Math.random()-.5)*.7,
    r:Math.random()*2.2+.6,c:COLORS[Math.floor(Math.random()*COLORS.length)],
    tw:Math.random()*Math.PI*2
  }));
  let meteors=[];
  function spawnMeteor(){
    meteors.push({x:Math.random()*W*.8+W*.2,y:-20,vx:-(6+Math.random()*5),vy:5+Math.random()*4,life:1});
    setTimeout(spawnMeteor,900+Math.random()*1800);
  }
  spawnMeteor();
  function frame(){
    if(!document.body.contains(splash))return;
    ctx.clearRect(0,0,W,H);
    for(const d of dots){
      d.x+=d.vx;d.y+=d.vy;d.tw+=.06;
      if(d.x<0||d.x>W)d.vx*=-1;
      if(d.y<0||d.y>H)d.vy*=-1;
      ctx.globalAlpha=.45+Math.abs(Math.sin(d.tw))*.55;
      ctx.fillStyle=d.c;
      ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,7);ctx.fill();
    }
    ctx.globalAlpha=1;
    for(let i=0;i<dots.length;i++)for(let k=i+1;k<dots.length;k++){
      const a=dots[i],b=dots[k];
      const dx=a.x-b.x,dy=a.y-b.y,dist=dx*dx+dy*dy;
      if(dist<110*110){
        ctx.strokeStyle="rgba(167,139,250,"+(0.16*(1-dist/12100))+")";
        ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      }
    }
    meteors=meteors.filter(m=>m.life>0&&m.y<H+60);
    for(const m of meteors){
      m.x+=m.vx;m.y+=m.vy;m.life-=.012;
      const grad=ctx.createLinearGradient(m.x,m.y,m.x-m.vx*12,m.y-m.vy*12);
      grad.addColorStop(0,"rgba(255,255,255,"+Math.max(m.life,0)+")");
      grad.addColorStop(1,"rgba(56,225,255,0)");
      ctx.strokeStyle=grad;ctx.lineWidth=2.4;ctx.lineCap="round";
      ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.x-m.vx*12,m.y-m.vy*12);ctx.stroke();
    }
    raf=requestAnimationFrame(frame);
  }
  frame();
})();

/* ---------- Web to APK / PWA ---------- */
if("serviceWorker" in navigator){
  navigator.serviceWorker.register("/sw.js").catch(()=>{});
}
let deferredInstall=null;
addEventListener("beforeinstallprompt",e=>{
  e.preventDefault();deferredInstall=e;
});
$("#apkInstall").onclick=async()=>{
  const msg=$("#apkInstallMsg");
  if(matchMedia("(display-mode: standalone)").matches){
    msg.textContent="KRYZEN AI sudah terinstall dan sedang kamu buka sebagai aplikasi. Mantap! 🎉";
    return;
  }
  if(deferredInstall){
    deferredInstall.prompt();
    const choice=await deferredInstall.userChoice;
    msg.textContent=choice.outcome==="accepted"
      ?"Berhasil! Ikon KRYZEN AI sekarang ada di layar utama HP kamu. 🎉"
      :"Instalasi dibatalkan. Kamu bisa coba lagi kapan saja.";
    deferredInstall=null;
    return;
  }
  msg.innerHTML="Kalau tombol install otomatis belum muncul: ketuk menu <b>⋮</b> di Chrome → <b>Install aplikasi</b> / <b>Tambahkan ke layar utama</b>. Di iPhone: tombol Bagikan → <b>Tambahkan ke Layar Utama</b>.";
};
$("#apkBuild").onclick=()=>{
  const box=$("#apkResult");
  let url=$("#apkUrl").value.trim();
  const name=$("#apkName").value.trim()||"Aplikasi Saya";
  if(!url){box.innerHTML="<p class='sub'>Isi alamat websitenya dulu ya.</p>";return}
  if(!/^https?:\/\//i.test(url))url="https://"+url;
  let host;
  try{host=new URL(url).hostname}catch(e){box.innerHTML="<p class='sub'>Alamat website tidak valid.</p>";return}
  const manifest={
    name:name,short_name:name.slice(0,12),
    start_url:url,scope:new URL(url).origin+"/",
    display:"standalone",background_color:"#07070c",theme_color:"#7c5cff",
    icons:[
      {src:new URL(url).origin+"/icon-192.png",sizes:"192x192",type:"image/png",purpose:"any maskable"},
      {src:new URL(url).origin+"/icon-512.png",sizes:"512x512",type:"image/png",purpose:"any maskable"}
    ]
  };
  const manifestUrl=URL.createObjectURL(new Blob([JSON.stringify(manifest,null,2)],{type:"application/json"}));
  const builder="https://www.pwabuilder.com/reportcard?site="+encodeURIComponent(url);
  box.innerHTML='<p class="gcName">'+esc(name)+'</p>'+
    '<p class="sub" style="margin-top:8px">Paket untuk <b>'+esc(host)+'</b> siap dibuat. Langkah terakhir di PWABuilder: tunggu pemeriksaan selesai → <b>Package for stores</b> → <b>Android</b> → <b>Generate Package</b> → unduh ZIP berisi APK + AAB.</p>'+
    '<div class="row" style="margin-top:14px;flex-wrap:wrap">'+
    '<a class="btn primary" style="text-decoration:none" href="'+builder+'" target="_blank" rel="noopener">Lanjut Buat APK di PWABuilder</a>'+
    '<a class="btn" style="text-decoration:none" href="'+manifestUrl+'" download="manifest.webmanifest">Unduh manifest.webmanifest</a>'+
    '</div>'+
    '<p class="sub" style="margin-top:12px">Kalau website tujuan belum punya manifest, unggah berkas manifest ini ke folder utama website tersebut dan pasang ikon icon-192.png + icon-512.png, lalu ulangi.</p>';
};
let bmkgLoaded=false;
let animeLoaded=false,animeItems=[];
let nfLoaded=false,nfItems=[];
const TAB_TITLES={home:"Beranda",studio:"Studio Foto",chat:"Chat AI",igstalk:"IG Stalk",ttstalk:"TT Stalk",osint:"OSINT QRIS",tools:"Tools AI",downloader:"Downloader",tourl:"ToURL",music:"Musik & Spotify",plat:"Cek Plat",bmkg:"BMKG",gps:"GPS",phishing:"Cek Phishing",gallery:"Galeri",wahd:"Story HD WA",resi:"Cek Resi",removebg:"Hapus Background",berita:"Berita Terkini",getcontact:"Get Contact",provider:"Cek Provider",umur:"Kalkulator Umur",ssweb:"SS Web",game:"Game Mini",translate:"Translate",webapk:"Web to APK",anime:"Nonton Anime",netflix:"Netflix",sekolah:"Data Sekolah",emas:"Emas & Crypto",cv:"Pembuat CV",cicilan:"Kalkulator Cicilan",webzip:"Web to ZIP",developer:"Developer"};
function showTab(name,push){
  const btn=document.querySelector('nav button[data-tab="'+name+'"]');
  if(!btn)return;
  $$("nav button").forEach(x=>x.classList.toggle("active",x===btn));
  $$("main section").forEach(s=>s.classList.toggle("active",s.id==="tab-"+name));
  document.body.classList.toggle("chat-active",name==="chat");
  document.title=(name==="home"?"KRYZEN AI":TAB_TITLES[name]+" · KRYZEN AI");
  if(push!==false&&location.hash!=="#"+name)history.pushState({tab:name},"","#"+name);
  window.scrollTo({top:0,behavior:"instant"});
  btn.scrollIntoView({block:"nearest",inline:"center",behavior:"smooth"});
  if(name==="gallery")renderGallery();
  if(name==="berita"&&!beritaLoaded.detik&&typeof loadBerita==="function")loadBerita("detik");
  if(name==="anime"&&!animeLoaded&&typeof loadAnime==="function")loadAnime("");
  if(name==="netflix"&&!nfLoaded&&typeof loadNetflix==="function")loadNetflix("");
  if(name==="emas"&&typeof loadEmas==="function")loadEmas();
  if(typeof pingActivity==="function")pingActivity(name);
  if(name==="bmkg"&&!bmkgLoaded){bmkgLoaded=true;loadBMKG()}
}
$$("nav button").forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
window.addEventListener("popstate",()=>{
  const name=(location.hash||"#home").slice(1);
  showTab(TAB_TITLES[name]?name:"home",false);
});
(function(){
  const name=(location.hash||"").slice(1);
  if(TAB_TITLES[name]&&name!=="home")showTab(name,false);
})();
function openTab(name){document.querySelector(`nav button[data-tab="${name}"]`).click()}

/* ---------- API status ---------- */
fetch("/api/health").then(r=>r.json()).then(d=>{
  if(d.aiConfigured){$("#apiDot").classList.add("on");$("#apiStatus").textContent="API AI terhubung — mode AI penuh aktif"}
  else $("#apiStatus").textContent="Chat pintar aktif — pasang GROQ_API_KEY gratis untuk AI penuh";
}).catch(()=>{$("#apiStatus").textContent="Mode lokal — API tidak terjangkau, fitur tetap berfungsi"});

/* ---------- Studio Foto ---------- */
const state={img:null,rotation:0,flipH:false,flipV:false,ratio:0,frame:false,showOriginal:false,
  adj:{brightness:100,contrast:100,saturate:100,hue:0,blur:0,sepia:0,grayscale:0,vignette:0}};
const SLIDERS=[["brightness","Kecerahan",50,150],["contrast","Kontras",50,150],["saturate","Saturasi",0,220],
  ["hue","Hue",-180,180],["blur","Blur",0,10],["sepia","Sepia",0,100],["grayscale","Hitam-Putih",0,100],["vignette","Vignette",0,100]];
const PRESETS={"Normal":{},"Sinematik":{contrast:118,saturate:82,sepia:22,vignette:45},
  "Vivid":{saturate:165,contrast:112,brightness:104},"HDR":{contrast:128,saturate:135,brightness:106,vignette:25},
  "Mono":{grayscale:100,contrast:122},"Hangat":{sepia:42,saturate:118,brightness:105,hue:-8},
  "Dingin":{hue:18,saturate:92,brightness:102,contrast:108},"Vintage":{sepia:65,contrast:88,brightness:108,saturate:72,vignette:55},
  "Neon":{saturate:210,contrast:125,hue:24,brightness:104}};
const RATIOS=[["Asli",0],["1:1",1],["4:5",4/5],["16:9",16/9],["9:16",9/16]];

const slidersEl=$("#sliders");
SLIDERS.forEach(([key,label,min,max])=>{
  const row=document.createElement("div");row.className="sliderRow";
  row.innerHTML=`<span>${label}</span><input type="range" id="sl-${key}" min="${min}" max="${max}" value="${state.adj[key]}"><output id="out-${key}">${state.adj[key]}</output>`;
  slidersEl.appendChild(row);
  row.querySelector("input").addEventListener("input",e=>{state.adj[key]=+e.target.value;$("#out-"+key).textContent=e.target.value;draw()});
});
function syncSliders(){SLIDERS.forEach(([key])=>{$("#sl-"+key).value=state.adj[key];$("#out-"+key).textContent=state.adj[key]})}

Object.keys(PRESETS).forEach((name,i)=>{
  const c=document.createElement("button");c.className="chip"+(i===0?" active":"");c.textContent=name;
  c.onclick=()=>{$$("#presets .chip").forEach(x=>x.classList.toggle("active",x===c));
    SLIDERS.forEach(([key])=>state.adj[key]={brightness:100,contrast:100,saturate:100,hue:0,blur:0,sepia:0,grayscale:0,vignette:0}[key]);
    Object.assign(state.adj,PRESETS[name]);syncSliders();draw();toast("Filter "+name+" diterapkan")};
  $("#presets").appendChild(c);
});
RATIOS.forEach(([label,val],i)=>{
  const c=document.createElement("button");c.className="chip"+(i===0?" active":"");c.textContent=label;
  c.onclick=()=>{$$("#ratios .chip").forEach(x=>x.classList.toggle("active",x===c));state.ratio=val;draw()};
  $("#ratios").appendChild(c);
});

function placeholder(){
  const cv=$("#preview"),ctx=cv.getContext("2d");cv.width=1200;cv.height=800;
  const g=ctx.createLinearGradient(0,0,1200,800);g.addColorStop(0,"#2e1065");g.addColorStop(.55,"#1e3a8a");g.addColorStop(1,"#083344");
  ctx.fillStyle=g;ctx.fillRect(0,0,1200,800);
  for(let i=0;i<90;i++){ctx.fillStyle=`rgba(255,255,255,${Math.random()*.8+.1})`;ctx.beginPath();ctx.arc(Math.random()*1200,Math.random()*800,Math.random()*2.2+.4,0,7);ctx.fill()}
  ctx.textAlign="center";ctx.fillStyle="#fff";ctx.font="900 92px system-ui";ctx.fillText("KRYZEN AI",600,385);
  ctx.font="400 34px system-ui";ctx.fillStyle="#c4b5fd";ctx.fillText("Unggah foto untuk mulai mengedit ✨",600,455);
}
function cropRect(w,h,ratio){
  if(!ratio)return{x:0,y:0,w,h};
  let cw=w,ch=w/ratio;if(ch>h){ch=h;cw=h*ratio}
  return{x:(w-cw)/2,y:(h-ch)/2,w:cw,h:ch};
}
function renderTo(cv,maxDim){
  const img=state.img;if(!img)return false;
  const src=cropRect(img.naturalWidth,img.naturalHeight,state.ratio);
  const rot=((state.rotation%360)+360)%360, swap=rot===90||rot===270;
  let outW=swap?src.h:src.w, outH=swap?src.w:src.h;
  if(maxDim&&Math.max(outW,outH)>maxDim){const s=maxDim/Math.max(outW,outH);outW=Math.round(outW*s);outH=Math.round(outH*s)}
  cv.width=outW;cv.height=outH;
  const ctx=cv.getContext("2d");
  ctx.save();ctx.translate(outW/2,outH/2);ctx.rotate(rot*Math.PI/180);
  ctx.scale((state.flipH?-1:1)*(swap?outH/src.w:outW/src.w),(state.flipV?-1:1)*(swap?outW/src.h:outH/src.h));
  if(!state.showOriginal){const a=state.adj;
    ctx.filter=`brightness(${a.brightness}%) contrast(${a.contrast}%) saturate(${a.saturate}%) hue-rotate(${a.hue}deg) blur(${a.blur}px) sepia(${a.sepia}%) grayscale(${a.grayscale}%)`;}
  ctx.drawImage(img,src.x,src.y,src.w,src.h,-src.w/2,-src.h/2,src.w,src.h);
  ctx.restore();ctx.filter="none";
  if(!state.showOriginal){
    if(state.adj.vignette>0){const r=Math.hypot(outW,outH)/2,vg=ctx.createRadialGradient(outW/2,outH/2,r*.45,outW/2,outH/2,r);
      vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,`rgba(0,0,0,${state.adj.vignette/130})`);ctx.fillStyle=vg;ctx.fillRect(0,0,outW,outH)}
    const text=$("#overlayText").value.trim();
    if(text){const size=outW*$("#textSize").value/100;ctx.font=`900 ${size}px system-ui`;ctx.textAlign="center";
      ctx.shadowColor="rgba(0,0,0,.75)";ctx.shadowBlur=size*.18;ctx.fillStyle=$("#textColor").value;
      ctx.fillText(text,outW/2,outH-size*.7);ctx.shadowBlur=0}
    if(state.frame){const lw=Math.max(6,outW*.012),fg=ctx.createLinearGradient(0,0,outW,outH);
      fg.addColorStop(0,"#8b5cf6");fg.addColorStop(.5,"#22d3ee");fg.addColorStop(1,"#ec4899");
      ctx.strokeStyle=fg;ctx.lineWidth=lw;ctx.strokeRect(lw/2,lw/2,outW-lw,outH-lw)}
  }
  return true;
}
function draw(){if(state.img)renderTo($("#preview"),1400);else placeholder()}
function loadImage(src,label){
  const img=new Image();
  img.onload=()=>{state.img=img;draw();toast(label||"Foto dimuat — siap diedit 🎨")};
  img.onerror=()=>toast("Gagal memuat gambar, coba file lain ya");
  img.src=src;
}
const drop=$("#drop"),fileInput=$("#fileInput");
drop.onclick=()=>fileInput.click();
fileInput.onchange=()=>{const f=fileInput.files[0];if(f)loadImage(URL.createObjectURL(f))};
["dragover","dragenter"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("over")}));
["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove("over")}));
drop.addEventListener("drop",e=>{const f=e.dataTransfer.files[0];if(f&&f.type.startsWith("image/"))loadImage(URL.createObjectURL(f))});

$("#rotL").onclick=()=>{state.rotation-=90;draw()};
$("#rotR").onclick=()=>{state.rotation+=90;draw()};
$("#flipH").onclick=()=>{state.flipH=!state.flipH;draw()};
$("#flipV").onclick=()=>{state.flipV=!state.flipV;draw()};
$("#overlayText").addEventListener("input",draw);
$("#textColor").addEventListener("input",draw);
$("#textSize").addEventListener("input",e=>{$("#textSizeOut").textContent=e.target.value;draw()});
$("#frameBtn").onclick=e=>{state.frame=!state.frame;e.target.textContent="🖼️ Bingkai Premium: "+(state.frame?"Nyala":"Mati");draw()};
$("#resetBtn").onclick=()=>{Object.assign(state.adj,{brightness:100,contrast:100,saturate:100,hue:0,blur:0,sepia:0,grayscale:0,vignette:0});
  state.rotation=0;state.flipH=state.flipV=false;syncSliders();draw();toast("Semua pengaturan direset")};
const beforeBtn=$("#beforeBtn");
["pointerdown"].forEach(ev=>beforeBtn.addEventListener(ev,()=>{state.showOriginal=true;draw()}));
["pointerup","pointerleave","pointercancel"].forEach(ev=>beforeBtn.addEventListener(ev,()=>{state.showOriginal=false;draw()}));

function exportCanvas(maxDim){const cv=document.createElement("canvas");if(!renderTo(cv,maxDim||0))return null;return cv}
function download(cv,name,type){cv.toBlob(b=>{const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast("Unduhan dimulai ⬇️")},type,.95)}
$("#downloadPng").onclick=()=>{const cv=exportCanvas();if(cv)download(cv,"kryzen-ai-hd.png","image/png");else toast("Unggah foto dulu ya 📸")};
$("#downloadJpg").onclick=()=>{const cv=exportCanvas();if(cv)download(cv,"kryzen-ai-hd.jpg","image/jpeg");else toast("Unggah foto dulu ya 📸")};
$("#saveBtn").onclick=()=>{const cv=exportCanvas(1000);if(cv)saveToGallery(cv.toDataURL("image/jpeg",.88),"Edit foto Studio");else toast("Unggah foto dulu ya 📸")};

$("#analyzeBtn").onclick=()=>{
  if(!state.img){toast("Unggah foto dulu ya 📸");return}
  const cv=document.createElement("canvas");cv.width=cv.height=60;const ctx=cv.getContext("2d");
  ctx.drawImage(state.img,0,0,60,60);const d=ctx.getImageData(0,0,60,60).data;
  let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=16){r+=d[i];g+=d[i+1];b+=d[i+2];n++}
  r/=n;g/=n;b/=n;const bright=Math.round((r+g+b)/3/255*100);
  const mood=bright>62?"cerah dan ceria ☀️":bright>38?"seimbang dan natural 🌤️":"moody dan dramatis 🌙";
  const dom=r>g&&r>b?"merah/hangat 🔴":g>r&&g>b?"hijau/segar 🟢":"biru/tenang 🔵";
  const saran=bright<38?"Filter <b>Sinematik</b> atau naikkan Kecerahan +15":bright>68?"Filter <b>Vintage</b> atau turunkan Kecerahan sedikit":"Filter <b>Vivid</b> atau <b>HDR</b> akan membuat warnanya makin hidup";
  const box=$("#analysis");box.style.display="block";
  box.innerHTML=`🔍 <b>Analisis Foto KRYZEN</b><br>Resolusi: ${state.img.naturalWidth}×${state.img.naturalHeight}px &bull; Kecerahan rata-rata: ${bright}%<br>
  Suasana: ${mood} &bull; Warna dominan: ${dom}<br>Saran edit: ${saran}.<br>
  Caption siap pakai: <i>“Momen terbaik, diedit dengan KRYZEN AI ✨ #KryzenAI #FotoHD”</i>`;
};

/* ---------- Galeri ---------- */
function getGallery(){try{return JSON.parse(localStorage.getItem("kryzen-gallery")||"[]")}catch{return[]}}
function saveToGallery(src,label){
  const items=getGallery();items.unshift({id:Date.now(),src,label,date:new Date().toLocaleString("id-ID")});
  try{localStorage.setItem("kryzen-gallery",JSON.stringify(items.slice(0,24)));toast("Tersimpan di Galeri 💾")}
  catch{toast("Galeri penuh — hapus beberapa kreasi dulu ya")}
}
function renderGallery(){
  const grid=$("#galleryGrid"),items=getGallery();
  if(!items.length){grid.innerHTML='<div class="empty">Galeri masih kosong 🌌<br>Edit foto di Studio atau buat gambar AI, lalu tekan “Simpan ke Galeri”.</div>';return}
  grid.innerHTML="";
  items.forEach(it=>{
    const div=document.createElement("div");div.className="gItem";
    div.innerHTML=`<img src="${it.src}" alt="Kreasi KRYZEN AI"><div class="meta"><b>${esc(it.label||"Kreasi")}</b><br>${esc(it.date||"")}</div>
    <div class="row"><button class="btn" data-act="edit">🎨 Edit</button><button class="btn" data-act="dl">⬇️ Unduh</button><button class="btn" data-act="del">🗑️</button></div>`;
    div.querySelector('[data-act="edit"]').onclick=()=>{loadImage(it.src,"Foto dari Galeri dimuat ke Studio 🎨");openTab("studio")};
    div.querySelector('[data-act="dl"]').onclick=()=>{const a=document.createElement("a");a.href=it.src;a.download="kryzen-ai-kreasi.jpg";a.click()};
    div.querySelector('[data-act="del"]').onclick=()=>{localStorage.setItem("kryzen-gallery",JSON.stringify(getGallery().filter(x=>x.id!==it.id)));renderGallery();toast("Kreasi dihapus")};
    grid.appendChild(div);
  });
}
$("#clearGallery").onclick=()=>{localStorage.removeItem("kryzen-gallery");renderGallery();toast("Galeri dikosongkan")};

/* ---------- Chat AI ---------- */
const MODES=["Umum","Kreatif","Coding","Bisnis"];let chatMode="Umum";
let chatHistory=[];try{chatHistory=JSON.parse(localStorage.getItem("kryzen-chat")||"[]")}catch{chatHistory=[]}
MODES.forEach((m,i)=>{const c=document.createElement("button");c.className="chip"+(i===0?" active":"");c.textContent=m;
  c.onclick=()=>{$$("#modes .chip").forEach(x=>x.classList.toggle("active",x===c));chatMode=m;toast("Mode chat: "+m)};
  $("#modes").appendChild(c)});
function addMsg(role,text,note,image){
  const box=$("#chatBox"),div=document.createElement("div");div.className="msg "+role;
  div.innerHTML=(image?'<img class="chatPhoto" src="'+image+'" alt="Foto yang dikirim">':"")+esc(text).replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/`([^`]+)`/g,"<code>$1</code>")+(note?`<small>${esc(note)}</small>`:"");
  box.appendChild(div);box.scrollTop=box.scrollHeight;return div;
}
if(chatHistory.length)chatHistory.forEach(m=>addMsg(m.role==="user"?"user":"ai",m.content));
else addMsg("ai","Halo! Aku KRYZEN AI ✨ Tanya apa saja, kirim foto untuk kubaca, atau suruh aku membuat foto/video — contoh: buatkan foto kucing oranye di pantai, atau bikin video kota neon saat hujan. Mau mulai dari mana?");
function localReply(q){
  const s=q.toLowerCase();
  if(/halo|hai|hello|hi\b/.test(s))return"Halo juga! 👋 Aku KRYZEN AI. Mau kubantu apa hari ini — edit foto, ide kreatif, coding, atau bisnis?";
  if(/siapa|namamu|kamu/.test(s))return"Aku KRYZEN AI, asisten premium untuk edit foto HD, buat gambar, dan chat AI. Tanya apa saja, aku siap membantu!";
  if(/foto|edit|filter/.test(s))return"Untuk edit foto: buka tab 🎨 Studio Foto, unggah fotomu, coba filter Sinematik atau HDR, atur slider, lalu unduh HD PNG. Tombol Analisis Foto juga memberi saran edit otomatis!";
  if(/gambar|generate|buat.*ai/.test(s))return"Buka tab ✨ Buat Gambar AI, tulis deskripsinya sedetail mungkin (subjek + suasana + gaya), pilih orientasi, lalu tekan Buat Gambar.";
  if(/terima kasih|makasih|thanks/.test(s))return"Sama-sama! Senang bisa membantu 💜 Ada lagi yang mau dibuat?";
  return`Pertanyaan bagus tentang “${q.slice(0,80)}”! Coba tanya dengan kata lain, atau manfaatkan menu lain: edit foto, buat gambar, cek plat, BMKG, dan lainnya.`;
}
let chatImage=null;
$("#attachBtn").onclick=()=>$("#chatFile").click();
$("#attachRemove").onclick=()=>{chatImage=null;$("#chatFile").value="";$("#attachPreview").style.display="none"};
let chatVideoFrames=[];let chatFileObj=null;
$("#chatFile").onchange=async()=>{
  const file=$("#chatFile").files[0];if(!file)return;
  chatFileObj=file;
  chatVideoFrames=[];
  if(file.type.startsWith("video/")){
    toast("Membaca videomu… 🎬");
    try{
      const v=document.createElement("video");
      v.muted=true;v.playsInline=true;v.preload="auto";
      v.src=URL.createObjectURL(file);
      await new Promise((res,rej)=>{v.onloadedmetadata=res;v.onerror=rej});
      const dur=v.duration||0;
      const times=[0.08,0.35,0.62,0.9].map(f=>Math.max(0.05,dur*f));
      for(const t of times){
        await new Promise(res=>{v.onseeked=res;v.currentTime=Math.min(t,Math.max(0,dur-0.05))});
        const scale=Math.min(1,768/Math.max(v.videoWidth,v.videoHeight));
        const c=document.createElement("canvas");
        c.width=Math.round(v.videoWidth*scale);c.height=Math.round(v.videoHeight*scale);
        c.getContext("2d").drawImage(v,0,0,c.width,c.height);
        chatVideoFrames.push(c.toDataURL("image/jpeg",.82));
      }
      chatImage=chatVideoFrames[0];
      $("#attachThumb").src=chatImage;
      $("#attachPreview").style.display="flex";
      toast("Video terlampir 🎬 tulis pertanyaanmu lalu Kirim");
      URL.revokeObjectURL(v.src);
    }catch(e){toast("Video ini tidak bisa dibaca, coba format MP4 ya")}
    return;
  }
  const img=new Image();
  img.onload=()=>{
    const scale=Math.min(1,1024/Math.max(img.width,img.height));
    const c=document.createElement("canvas");
    c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    chatImage=c.toDataURL("image/jpeg",.85);
    $("#attachThumb").src=chatImage;
    $("#attachPreview").style.display="flex";
    toast("Foto terlampir 📷 tulis pertanyaanmu lalu Kirim");
    URL.revokeObjectURL(img.src);
  };
  img.src=URL.createObjectURL(file);
};
/* ---------- Chat AI: buat foto & video dari perintah chat ---------- */
function chatMediaIntent(text){
  const s=text.toLowerCase();
  const mediaVideo=/\b(video|vidio|klip|animasi|reels?)\b/.test(s);
  const mediaImage=/\b(foto|gambar|image|ilustrasi|poster|wallpaper|lukisan|potret|selfie)\b/.test(s);
  if(!mediaVideo&&!mediaImage)return null;
  const ask=/\b(buat|buatkan|bikin|bikinkan|generate|ciptakan|lukis|gambarkan|gambar|mau|pengen|ingin|tolong|coba|create|draw|make|edit|ubah|jadikan|kasih|beri|minta|request|prompt)\b/.test(s)
    ||/^(foto|gambar|video|vidio)\b/.test(s.trim());
  if(!ask)return null;
  return mediaVideo?"video":"image";
}
async function chatGenerateImage(prompt,typing){
  const orient=/portrait|vertikal|story|9:16|hp/.test(prompt.toLowerCase())?"portrait"
    :/landscape|horizontal|16:9|lebar/.test(prompt.toLowerCase())?"landscape":"square";
  const r=await fetch("/api/generate",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({prompt,style:"Fotorealistik",orientation:orient})});
  const d=await r.json();
  if(!d.image)throw new Error("Server gambar sedang sibuk, coba perintah yang sama sekali lagi ya");
  return d.image;
}
async function chatMakeVideo(prompt,typing){
  typing.innerHTML="KRYZEN AI sedang membuat adegan videomu… 🎬";
  const imageUrl=await chatGenerateImage(prompt,typing);
  const img=await new Promise((res,rej)=>{const i=new Image();i.crossOrigin="anonymous";i.onload=()=>res(i);i.onerror=rej;i.src=imageUrl});
  const W=720,H=1280,c=document.createElement("canvas");c.width=W;c.height=H;
  const ctx=c.getContext("2d");
  const stream=c.captureStream(30);
  const mime=["video/mp4;codecs=avc1","video/mp4","video/webm;codecs=vp9","video/webm"]
    .find(m=>{try{return MediaRecorder.isTypeSupported(m)}catch{return false}});
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8000000});
  const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const done=new Promise(r=>rec.onstop=r);
  typing.innerHTML="Menganimasikan videomu… 🎥";
  rec.start(200);
  const start=performance.now(),dur=5000;
  await new Promise(resolve=>{
    function frame(now){
      const t=Math.min(1,(now-start)/dur);
      const scale=Math.max(W/img.width,H/img.height)*(1.02+t*0.14);
      const w=img.width*scale,h=img.height*scale;
      ctx.fillStyle="#000";ctx.fillRect(0,0,W,H);
      ctx.drawImage(img,(W-w)/2,(H-h)/2,w,h);
      const grad=ctx.createLinearGradient(0,H*0.72,0,H);
      grad.addColorStop(0,"rgba(0,0,0,0)");grad.addColorStop(1,"rgba(0,0,0,.55)");
      ctx.fillStyle=grad;ctx.fillRect(0,H*0.72,W,H*0.28);
      ctx.fillStyle="rgba(255,255,255,.92)";ctx.font="700 26px Inter, sans-serif";ctx.textAlign="center";
      ctx.fillText("Made with KRYZEN AI · @kryzensz/LouisOffc",W/2,H-42);
      if(t<1)requestAnimationFrame(frame);else resolve();
    }
    requestAnimationFrame(frame);
  });
  rec.stop();await done;
  const blob=new Blob(chunks,{type:mime||"video/webm"});
  return {url:URL.createObjectURL(blob),ext:(mime||"").includes("mp4")?"mp4":"webm"};
}

/* ---------- Chat AI: edit foto/video yang dikirim ---------- */
function editFilterFromText(text){
  const s=text.toLowerCase();
  if(/hitam putih|hitam-putih|monokrom|\bbw\b|grayscale/.test(s))return "grayscale(1) contrast(1.12)";
  if(/vintage|retro|jadul|film lama/.test(s))return "sepia(.55) contrast(1.05) brightness(1.03) saturate(.85)";
  if(/neon|cyberpunk/.test(s))return "saturate(1.7) contrast(1.18) hue-rotate(-12deg)";
  if(/sinematik|cinematic|film/.test(s))return "contrast(1.16) saturate(.88) brightness(.97) sepia(.14)";
  if(/cerah|terang|bright/.test(s))return "brightness(1.22) saturate(1.18) contrast(1.05)";
  if(/gelap|dark|moody|malam/.test(s))return "brightness(.82) contrast(1.2) saturate(.9)";
  if(/hangat|warm|senja|sunset/.test(s))return "sepia(.32) saturate(1.25) brightness(1.05)";
  if(/dingin|cool|biru/.test(s))return "hue-rotate(14deg) saturate(1.1) brightness(1.02)";
  if(/tajam|hd|jernih|detail/.test(s))return "contrast(1.22) saturate(1.22) brightness(1.04)";
  if(/blur|bokeh/.test(s))return "blur(1.6px) saturate(1.15)";
  return "contrast(1.12) saturate(1.22) brightness(1.04)";
}
async function chatEditPhoto(file,text){
  const bmp=await createImageBitmap(file);
  const scale=Math.min(1,1600/Math.max(bmp.width,bmp.height));
  const c=document.createElement("canvas");
  c.width=Math.round(bmp.width*scale);c.height=Math.round(bmp.height*scale);
  const ctx=c.getContext("2d");
  ctx.filter=editFilterFromText(text);
  ctx.drawImage(bmp,0,0,c.width,c.height);
  ctx.filter="none";
  const quote=text.match(/["“]([^"”]{2,60})["”]/);
  if(quote){
    ctx.font="800 "+Math.round(c.width*0.055)+"px Inter, sans-serif";
    ctx.textAlign="center";
    ctx.shadowColor="rgba(0,0,0,.75)";ctx.shadowBlur=14;
    ctx.fillStyle="#fff";
    ctx.fillText(quote[1],c.width/2,c.height-Math.round(c.height*0.06));
  }
  const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",0.94));
  return URL.createObjectURL(blob);
}
async function chatEditVideo(file,text,typing){
  const s=text.toLowerCase();
  const v=document.createElement("video");
  v.playsInline=true;v.preload="auto";v.src=URL.createObjectURL(file);
  await new Promise((res,rej)=>{v.onloadedmetadata=res;v.onerror=rej});
  const scale=Math.min(1,854/Math.max(v.videoWidth,v.videoHeight));
  const W=Math.round(v.videoWidth*scale/2)*2,H=Math.round(v.videoHeight*scale/2)*2;
  const c=document.createElement("canvas");c.width=W;c.height=H;
  const ctx=c.getContext("2d");
  const stream=c.captureStream(30);
  const out=new MediaStream(stream.getVideoTracks());
  try{
    const src=v.captureStream?v.captureStream():(v.mozCaptureStream?v.mozCaptureStream():null);
    if(src)src.getAudioTracks().forEach(t=>out.addTrack(t));
  }catch(e){}
  const mime=["video/mp4;codecs=avc1,mp4a.40.2","video/mp4","video/webm;codecs=vp9,opus","video/webm"]
    .find(m=>{try{return MediaRecorder.isTypeSupported(m)}catch{return false}});
  const rec=new MediaRecorder(out,{mimeType:mime,videoBitsPerSecond:8000000,audioBitsPerSecond:160000});
  const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const done=new Promise(r=>rec.onstop=r);
  v.playbackRate=/slow|slowmo|lambat|pelan/.test(s)?0.5:/cepat|speed|ngebut|2x/.test(s)?1.75:1;
  v.volume=0.0001;
  const quote=text.match(/["“]([^"”]{2,60})["”]/);
  const filter=editFilterFromText(text);
  typing.innerHTML="KRYZEN AI sedang mengedit videomu… 🎬 (video diputar sekali, jangan tutup halaman)";
  rec.start(200);
  let raf;
  const draw=()=>{
    ctx.filter=filter;
    ctx.drawImage(v,0,0,W,H);
    ctx.filter="none";
    if(quote){
      ctx.font="800 "+Math.round(W*0.055)+"px Inter, sans-serif";
      ctx.textAlign="center";
      ctx.shadowColor="rgba(0,0,0,.75)";ctx.shadowBlur=12;
      ctx.fillStyle="#fff";
      ctx.fillText(quote[1],W/2,H-Math.round(H*0.06));
      ctx.shadowBlur=0;
    }
    if(!v.ended)raf=requestAnimationFrame(draw);
  };
  await v.play();draw();
  await new Promise(r=>{v.onended=r});
  cancelAnimationFrame(raf);
  await new Promise(r=>setTimeout(r,200));
  rec.stop();await done;
  URL.revokeObjectURL(v.src);
  const blob=new Blob(chunks,{type:mime||"video/webm"});
  return {url:URL.createObjectURL(blob),ext:(mime||"").includes("mp4")?"mp4":"webm"};
}
async function sendChat(){
  const input=$("#chatInput");let text=input.value.trim();
  if(!text&&!chatImage)return;
  if(!text)text="Jelaskan foto ini secara detail.";
  const image=chatImage;
  input.value="";chatImage=null;$("#chatFile").value="";$("#attachPreview").style.display="none";
  addMsg("user",text,"",image);
  chatHistory.push({role:"user",content:text});
  let payloadMessages=chatHistory.slice(-12).map((m,i,arr)=>
    image&&i===arr.length-1?{...m,image}:m);
  if(chatVideoFrames.length>1){
    const frames=chatVideoFrames.slice(1);
    payloadMessages=[...payloadMessages.slice(0,-1),
      ...frames.map((f,i)=>({role:"user",content:"Frame video ke-"+(i+2)+" dari video yang sama:",image:f})),
      payloadMessages[payloadMessages.length-1]];
  }
  chatVideoFrames=[];
  const typing=addMsg("ai",image?"KRYZEN AI sedang membaca kirimanmu… 👀":"KRYZEN AI sedang berpikir… 💭");$("#sendBtn").disabled=true;
  const editKind=image&&chatFileObj&&/\b(edit|ubah|jadikan|filter|efek|slow|slowmo|cepat|cerah|gelap|hitam|vintage|neon|sinematik|cinematic|tajam|hd|jernih|hangat|dingin|blur|tambah|kasih|beri|tulis|teks)\b/i.test(text)
    ?(chatFileObj.type.startsWith("video/")?"editVideo":"editPhoto"):null;
  if(editKind){
    const file=chatFileObj;chatFileObj=null;chatVideoFrames=[];
    try{
      if(editKind==="editPhoto"){
        typing.innerHTML="KRYZEN AI sedang mengedit fotomu… 🎨";
        const url=await chatEditPhoto(file,text);
        typing.remove();
        const div=addMsg("ai","","","");
        div.innerHTML='<img class="chatPhoto" src="'+url+'" alt="Foto hasil edit">'+
          'Sudah kuedit sesuai perintahmu ✨<div style="margin-top:10px"><a class="btn primary" style="text-decoration:none;padding:10px 18px" href="'+url+'" download="kryzen-edit.jpg">Unduh Hasil Edit</a></div>';
        chatHistory.push({role:"assistant",content:"[Foto diedit: "+text.slice(0,80)+"]"});
      }else{
        const vid=await chatEditVideo(file,text,typing);
        typing.remove();
        const div=addMsg("ai","","","");
        div.innerHTML='<video class="chatPhoto" src="'+vid.url+'" controls playsinline style="width:100%;border-radius:14px;background:#000"></video>'+
          'Sudah kuedit videomu sesuai perintahmu 🎬<div style="margin-top:10px"><a class="btn primary" style="text-decoration:none;padding:10px 18px" href="'+vid.url+'" download="kryzen-edit-video.'+vid.ext+'">Unduh Hasil Edit</a></div>';
        chatHistory.push({role:"assistant",content:"[Video diedit: "+text.slice(0,80)+"]"});
      }
    }catch(e){
      typing.remove();addMsg("ai","Gagal mengedit file ini. Coba file lain atau format MP4/JPG ya.");
      chatHistory.push({role:"assistant",content:"Gagal mengedit"});
    }
    try{localStorage.setItem("kryzen-chat",JSON.stringify(chatHistory.slice(-60)))}catch{}
    $("#sendBtn").disabled=false;input.focus();
    return;
  }
  const mediaKind=!image?chatMediaIntent(text):null;
  if(mediaKind){
    try{
      if(mediaKind==="image"){
        typing.innerHTML="KRYZEN AI sedang membuat fotomu… 🎨";
        const imgUrl=await chatGenerateImage(text,typing);
        typing.remove();
        const div=addMsg("ai","Ini fotomu, sesuai perintahmu ✨","","");
        div.innerHTML='<img class="chatPhoto" src="'+imgUrl+'" alt="Foto buatan KRYZEN AI">'+
          'Ini fotomu, sesuai perintahmu ✨<div style="margin-top:10px"><a class="btn primary" style="text-decoration:none;padding:10px 18px" href="'+imgUrl+'" download="kryzen-foto.png">Unduh Foto</a></div>';
        chatHistory.push({role:"assistant",content:"[Foto dibuat: "+text.slice(0,80)+"]"});
      }else{
        const vid=await chatMakeVideo(text,typing);
        typing.remove();
        const div=addMsg("ai","","","");
        div.innerHTML='<video class="chatPhoto" src="'+vid.url+'" controls playsinline style="width:100%;border-radius:14px;background:#000"></video>'+
          'Ini videomu, sesuai perintahmu 🎬<div style="margin-top:10px"><a class="btn primary" style="text-decoration:none;padding:10px 18px" href="'+vid.url+'" download="kryzen-video.'+vid.ext+'">Unduh Video</a></div>';
        chatHistory.push({role:"assistant",content:"[Video dibuat: "+text.slice(0,80)+"]"});
      }
    }catch(e){
      typing.remove();addMsg("ai",e.message||"Gagal membuat media, coba lagi ya");
      chatHistory.push({role:"assistant",content:"Gagal membuat media"});
    }
    try{localStorage.setItem("kryzen-chat",JSON.stringify(chatHistory.slice(-60)))}catch{}
    $("#sendBtn").disabled=false;input.focus();
    return;
  }
  let reply,note="";
  try{
    const r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({mode:chatMode,messages:payloadMessages})});
    const d=await r.json();reply=d.reply||localReply(text);
    note=d.provider==="demo"?"Mode pintar bawaan — pasang GROQ_API_KEY gratis untuk AI penuh":d.provider==="wikipedia"?"Sumber: Wikipedia":"";
  }catch{reply=localReply(text);note="Mode lokal (API tidak terjangkau)"}
  typing.remove();addMsg("ai",reply,note);
  chatHistory.push({role:"assistant",content:reply});
  try{localStorage.setItem("kryzen-chat",JSON.stringify(chatHistory.slice(-60)))}catch{}
  $("#sendBtn").disabled=false;input.focus();
}
$("#sendBtn").onclick=sendChat;
$("#chatInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendChat()}});
$("#clearChat").onclick=()=>{chatHistory=[];localStorage.removeItem("kryzen-chat");$("#chatBox").innerHTML="";
  addMsg("ai","Riwayat dihapus. Kita mulai lembaran baru ✨ Mau bahas apa?")};

/* ---------- Tools AI + quick prompts ---------- */
["berapa 15 x 4 + 10","ide konten dong","buatkan caption","pantun dong","tips bisnis","tanggal berapa sekarang"].forEach(q=>{
  const c=document.createElement("button");c.className="chip";c.textContent=q;
  c.onclick=()=>{$("#chatInput").value=q;sendChat()};
  $("#quickPrompts").appendChild(c);
});
$("#toolBtn").onclick=async()=>{
  const type=$("#toolType").value,input=$("#toolInput").value.trim(),mood=$("#toolMood").value;
  const box=$("#toolResults");box.innerHTML='<p class="sub">Membuat…</p>';
  let results=[];
  try{
    const r=await fetch("/api/tools",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({type,input,mood})});
    const d=await r.json();results=d.results||[];
  }catch{results=[]}
  if(!results.length){box.innerHTML='<p class="sub">API tidak terjangkau, coba lagi ya.</p>';return}
  box.innerHTML="";
  results.forEach(text=>{
    const div=document.createElement("div");
    div.style.cssText="border:1px solid var(--line);border-radius:14px;padding:16px;background:var(--surface2);line-height:1.65;white-space:pre-wrap";
    div.textContent=text;
    const btn=document.createElement("button");btn.className="btn";btn.textContent="Salin";
    btn.style.cssText="margin-top:12px;padding:8px 14px;font-size:13px;display:block";
    btn.onclick=async()=>{try{await navigator.clipboard.writeText(text);toast("Tersalin 📋")}catch{toast("Gagal menyalin, salin manual ya")}};
    div.appendChild(btn);box.appendChild(div);
  });
  toast("Selesai — "+results.length+" hasil dibuat ✨");
};

/* ---------- OSINT QRIS (parser EMVCo) ---------- */
function parseTLV(s){
  const out={}; let i=0;
  while(i+4<=s.length){
    const tag=s.slice(i,i+2), len=parseInt(s.slice(i+2,i+4),10);
    if(isNaN(len)||i+4+len>s.length) break;
    out[tag]=s.slice(i+4,i+4+len); i+=4+len;
  }
  return out;
}
function crc16(str){
  let crc=0xFFFF;
  for(let i=0;i<str.length;i++){
    crc^=str.charCodeAt(i)<<8;
    for(let j=0;j<8;j++) crc=(crc&0x8000)?((crc<<1)^0x1021):(crc<<1), crc&=0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4,"0");
}
const MCC={"5411":"Minimarket / Toko Kelontong","5812":"Restoran / Rumah Makan","5814":"Fast Food","5499":"Toko Makanan","5912":"Apotek","7230":"Salon / Barbershop","7299":"Jasa Lainnya","5999":"Retail Lainnya","5311":"Department Store","5541":"SPBU","4111":"Transportasi","7011":"Hotel / Penginapan","8299":"Pendidikan","8398":"Donasi / Amal","4900":"Utilitas (listrik/air)","4814":"Telekomunikasi","6011":"Perbankan / ATM"};
function analyzeQRIS(payload){
  payload=(payload||"").trim();
  if(!payload.startsWith("000201")) return {error:"Payload tidak diawali 000201 — ini bukan kode QRIS/EMVCo yang valid."};
  const t=parseTLV(payload);
  const crcTag=payload.slice(-4).toUpperCase();
  const crcValid=payload.length>8 && crc16(payload.slice(0,-4))===crcTag;
  let acquirer="",mpan="",merchantId="",gui="";
  for(let tag=26;tag<=51;tag++){
    const v=t[String(tag).padStart(2,"0")];
    if(v){const sub=parseTLV(v); gui=sub["00"]||gui; acquirer=sub["01"]||acquirer; mpan=sub["02"]||mpan; merchantId=sub["03"]||merchantId; if(gui)break;}
  }
  const amount=t["54"]?Number(t["54"]):null;
  return {
    valid:true,crcValid,
    type:t["01"]==="12"?"Dinamis (sekali pakai, nominal terkunci)":t["01"]==="11"?"Statis (bisa dipakai berulang)":"-",
    merchant:t["59"]||"-", city:t["60"]||"-", postal:t["61"]||"-",
    country:t["58"]==="ID"?"Indonesia (ID)":(t["58"]||"-"),
    mcc:t["52"]?t["52"]+(MCC[t["52"]]?" — "+MCC[t["52"]]:""):"-",
    currency:t["53"]==="360"?"Rupiah (IDR)":(t["53"]||"-"),
    amount:amount!==null&&!isNaN(amount)?"Rp"+amount.toLocaleString("id-ID"):"Tidak terkunci (pengguna isi nominal)",
    gui:gui||"-", acquirer:acquirer||"-", mpan:mpan||"-", merchantId:merchantId||"-",
    tip:t["55"]?"Ada kolom tip":"Tidak ada tip",
  };
}
function renderQRIS(payload){
  const box=$("#qrisResult"); box.style.display="block";
  const r=analyzeQRIS(payload);
  if(r.error){box.innerHTML='<div class="qrisWarn">❌ '+r.error+'</div>';return}
  const item=(k,v)=>'<div class="qrisItem"><small>'+k+'</small><b>'+String(v).replace(/</g,"&lt;")+'</b></div>';
  box.innerHTML=
    '<div class="qrisWarn '+(r.crcValid?"qrisOk":"")+'">'+(r.crcValid
      ?"✅ <b>Checksum CRC valid</b> — kode QRIS utuh, tidak diubah/dipalsukan di tengah jalan."
      :"⚠️ <b>Checksum CRC TIDAK cocok</b> — kode mungkin rusak, terpotong, atau dimodifikasi. Hati-hati sebelum membayar!")+'</div>'+
    '<div class="qrisGrid">'+
    item("Nama Merchant",r.merchant)+item("Kota",r.city)+item("Kode Pos",r.postal)+
    item("Negara",r.country)+item("Jenis QRIS",r.type)+item("Nominal",r.amount)+
    item("Kategori Usaha (MCC)",r.mcc)+item("Mata Uang",r.currency)+
    item("Acquirer / Penerbit (ID)",r.acquirer)+item("MPAN",r.mpan)+
    item("ID Merchant",r.merchantId)+item("Jaringan",r.gui)+item("Tip",r.tip)+
    '</div>'+
    (r.merchant!=="-"?'<a class="btn primary" style="text-decoration:none;display:inline-block;margin:10px 0" target="_blank" rel="noopener" href="https://www.google.com/maps/search/'+encodeURIComponent(r.merchant+" "+(r.city!=="-"?r.city:""))+'">📍 Buka di Google Maps</a>':"")+
    '<div class="qrisWarn">🔎 <b>Cek sebelum bayar:</b> nama merchant harus sama dengan toko/orang tujuan, dan nominal (kalau terkunci) harus sesuai harga. Kalau nama tidak dikenal, jangan lanjutkan pembayaran.</div>';
}
$("#qrisBtn").onclick=()=>renderQRIS($("#qrisPayload").value);
$("#qrisSample").onclick=()=>{
  const tlv=(t,v)=>t+String(v.length).padStart(2,"0")+v;
  const acct=tlv("00","ID.CO.QRIS.WWW")+tlv("01","936009153101234567")+tlv("02","ID1023456789012")+tlv("03","UMI");
  let s="000201"+"010212"+tlv("26",acct)+tlv("51",tlv("00","ID.CO.QRIS.WWW")+tlv("02","ID1023456789012")+tlv("03","UMI"))
    +tlv("52","5411")+tlv("53","360")+tlv("54","50000")+tlv("58","ID")
    +tlv("59","TOKO KRYZEN")+tlv("60","JAKARTA")+tlv("61","10110")+tlv("62",tlv("07","A01"))+"6304";
  s+=crc16(s);
  $("#qrisPayload").value=s; renderQRIS(s);
};
const qrisDrop=$("#qrisDrop"),qrisFile=$("#qrisFile");
qrisDrop.onclick=()=>qrisFile.click();
qrisDrop.ondragover=e=>{e.preventDefault();qrisDrop.classList.add("over")};
qrisDrop.ondragleave=()=>qrisDrop.classList.remove("over");
qrisDrop.ondrop=e=>{e.preventDefault();qrisDrop.classList.remove("over");if(e.dataTransfer.files[0])decodeQRISFile(e.dataTransfer.files[0])};
qrisFile.onchange=()=>{if(qrisFile.files[0])decodeQRISFile(qrisFile.files[0])};
async function decodeQRISFile(file){
  toast("Membaca kode QRIS… 🔍");
  try{
    const bmp=await createImageBitmap(file);
    const c=document.createElement("canvas");c.width=bmp.width;c.height=bmp.height;
    const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(bmp,0,0);
    let text=null;
    if("BarcodeDetector" in window){
      try{const det=new BarcodeDetector({formats:["qr_code"]});
        const codes=await det.detect(c);
        if(codes.length)text=codes[0].rawValue;}catch{}
    }
    if(!text){
      if(!window.jsQR)await new Promise((res,rej)=>{const sc=document.createElement("script");
        sc.src="https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js";sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)});
      const img=x.getImageData(0,0,c.width,c.height);
      const code=window.jsQR(img.data,img.width,img.height);
      if(code)text=code.data;
    }
    if(text){$("#qrisPayload").value=text;renderQRIS(text);toast("QRIS terbaca ✅")}
    else toast("Kode QR tidak terbaca — coba foto lebih jelas / tempel payload manual");
  }catch{toast("Gagal membaca gambar, coba tempel payload manual ya")}
}

/* ---------- Developer ---------- */
$("#copyWa").onclick=async()=>{try{await navigator.clipboard.writeText("628990983660");toast("Nomor WA developer tersalin 📋")}catch{toast("Salin manual: 628990983660")}};
fetch("/api/health").then(r=>r.json()).then(d=>{
  $("#devApiStatus").textContent=d.aiConfigured?("AI penuh aktif · "+d.model):"Mode pintar bawaan";
}).catch(()=>{$("#devApiStatus").textContent="API tidak terjangkau"});


/* ---------- Downloader TikTok & Instagram ---------- */
$("#dlPaste").onclick=async()=>{try{$("#dlUrl").value=await navigator.clipboard.readText();toast("Link ditempel 📋")}catch{toast("Tempel manual ya (tekan lama → Tempel)")}};
$("#dlBtn").onclick=async()=>{
  const url=$("#dlUrl").value.trim(),box=$("#dlResult"),btn=$("#dlBtn");
  if(!url){toast("Tempel link TikTok/Instagram dulu ya 🔗");return}
  btn.disabled=true;btn.textContent="⏳ Mengambil media…";
  box.style.display="block";box.innerHTML='<p class="sub">Menghubungi server downloader…</p>';
  try{
    const r=await fetch("/api/download",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url})});
    const d=await r.json();
    if(!d.ok){box.innerHTML='<div class="qrisWarn">❌ '+(d.error||"Gagal mengambil media")+'</div>'}
    else{
      const ext=m=>m.type==="video"?"mp4":m.type==="audio"?"mp3":"jpg";
      const icon=m=>m.type==="video"?"🎬":m.type==="audio"?"🎵":"🖼️";
      box.innerHTML=
        '<div class="dlHead">'+(d.cover?'<img src="'+d.cover+'" alt="cover">':'')+
        '<div style="flex:1;min-width:220px"><b style="font-size:18px">'+d.platform+'</b>'+
        (d.author?' <span style="color:var(--muted)">'+d.author.replace(/</g,"&lt;")+'</span>':'')+
        '<p style="color:var(--muted);line-height:1.65;margin-top:8px">'+String(d.title||"").replace(/</g,"&lt;").slice(0,240)+'</p></div></div>'+
        (d.note?'<div class="qrisWarn">'+d.note+'</div>':'')+
        '<div class="dlMedia">'+d.media.map(m=>
          '<div class="dlItem"><span>'+icon(m)+' <b>'+m.label+'</b></span>'+
          '<span style="display:flex;gap:8px;flex-wrap:wrap">'+
          '<a class="btn primary" style="text-decoration:none" href="/api/download?proxy='+encodeURIComponent(m.url)+'&name='+encodeURIComponent("kryzen-"+d.platform.toLowerCase()+"."+ext(m))+'">⬇️ Unduh</a>'+
          '<a class="btn" style="text-decoration:none" href="'+m.url+'" target="_blank" rel="noopener">▶️ Buka</a>'+
          '</span></div>').join("")+'</div>';
      toast("Media ditemukan ✅");
    }
  }catch{box.innerHTML='<div class="qrisWarn">❌ Gagal menghubungi server, coba lagi ya</div>'}
  btn.disabled=false;btn.textContent="⬇️ Ambil Media";
};

/* ---------- ToURL ---------- */
const tourlDrop=$("#tourlDrop"),tourlFile=$("#tourlFile");
tourlDrop.onclick=()=>tourlFile.click();
tourlDrop.ondragover=e=>{e.preventDefault();tourlDrop.classList.add("over")};
tourlDrop.ondragleave=()=>tourlDrop.classList.remove("over");
tourlDrop.ondrop=e=>{e.preventDefault();tourlDrop.classList.remove("over");if(e.dataTransfer.files[0])uploadToUrl(e.dataTransfer.files[0])};
tourlFile.onchange=()=>{if(tourlFile.files[0])uploadToUrl(tourlFile.files[0])};
async function uploadToUrl(file){
  const box=$("#tourlResult");
  if(file.size>3.5*1024*1024){box.innerHTML='<div class="qrisWarn">❌ File terlalu besar (maks ±3,5 MB). Kompres dulu ya.</div>';return}
  box.innerHTML='<p class="sub" style="margin-top:16px">Mengunggah '+file.name.replace(/</g,"&lt;")+' ('+(file.size/1024).toFixed(0)+' KB)…</p>';
  try{
    const dataBase64=await new Promise((res,rej)=>{const fr=new FileReader();
      fr.onload=()=>res(String(fr.result).split(",")[1]);fr.onerror=rej;fr.readAsDataURL(file)});
    const r=await fetch("/api/tourl",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name:file.name,type:file.type||"application/octet-stream",dataBase64})});
    const d=await r.json();
    if(!d.ok){box.innerHTML='<div class="qrisWarn">❌ '+(d.error||"Gagal mengunggah")+'</div>';return}
    box.innerHTML='<div class="urlBox">✅ <b>Link kamu jadi!</b> ('+d.host+')<br>'+
      '<a href="'+d.directUrl+'" target="_blank" rel="noopener">'+d.directUrl+'</a>'+
      '<div class="row"><button class="btn primary" id="copyTourl">📋 Salin Link</button>'+
      '<a class="btn" style="text-decoration:none" href="'+d.directUrl+'" target="_blank" rel="noopener">▶️ Buka Link</a></div></div>';
    $("#copyTourl").onclick=async()=>{try{await navigator.clipboard.writeText(d.directUrl);toast("Link tersalin 📋")}catch{toast("Salin manual ya")}};
    toast("ToURL berhasil 🔗");
  }catch{box.innerHTML='<div class="qrisWarn">❌ Gagal mengunggah, coba lagi ya</div>'}
}


/* ---------- Musik & Spotify ---------- */
const music={list:[],idx:0,started:false};
const mAudio=$("#musicAudio");
async function searchMusic(q,limit){
  const url="https://itunes.apple.com/search?term="+encodeURIComponent(q)+"&media=music&entity=song&limit="+(limit||24)+"&country=ID";
  const r=await fetch(url);const d=await r.json();
  const seen=new Set();
  return (d.results||[]).filter(x=>x.previewUrl).filter(x=>{
    const key=(x.trackName+"|"+x.artistName).toLowerCase();
    if(seen.has(key))return false;seen.add(key);return true;
  }).map(x=>({
    title:x.trackName,artist:x.artistName,cover:(x.artworkUrl100||"").replace("100x100","300x300"),
    preview:x.previewUrl,album:x.collectionName||""}));
}
function setMusicUI(song){
  if(!song)return;
  $("#musicTitle").textContent=song.title;
  $("#musicArtist").textContent=song.artist;
  $("#musicCover").src=song.cover;
}
async function playSong(i){
  if(!music.list.length)return;
  music.idx=(i+music.list.length)%music.list.length;
  const song=music.list[music.idx];
  setMusicUI(song);
  if(mAudio.src!==song.preview)mAudio.src=song.preview;
  try{await mAudio.play();music.started=true;
    $("#musicPlay").textContent="❚❚";$("#musicBar").classList.add("playing");syncSongCards();
  }catch{$("#musicArtist").textContent="Ketuk ▶ untuk menyalakan lagu"}
}
function syncSongCards(){
  document.querySelectorAll("[data-play]").forEach(b=>{
    const active=+b.dataset.play===music.idx&&!mAudio.paused;
    b.textContent=active?"❚❚ Jeda":"▶ Putar";
    const card=b.closest(".songCard");
    if(card)card.classList.toggle("playing",+b.dataset.play===music.idx&&music.started);
  });
}
function pauseMusic(){mAudio.pause();$("#musicPlay").textContent="▶";$("#musicBar").classList.remove("playing");syncSongCards()}
$("#musicPlay").onclick=async()=>{
  if(!music.list.length){await loadDefaultMusic()}
  if(mAudio.paused)playSong(music.idx);else pauseMusic();
};
$("#musicNext").onclick=()=>playSong(music.idx+1);
$("#musicClose").onclick=()=>{$("#musicBar").style.display="none";$("#musicFab").style.display="grid"};
$("#musicFab").onclick=()=>{$("#musicBar").style.display="flex";$("#musicFab").style.display="none"};
$("#musicPrev").onclick=()=>playSong(music.idx-1);
mAudio.addEventListener("ended",()=>playSong(music.idx+1));
const fmtTime=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
mAudio.addEventListener("timeupdate",()=>{
  if(mAudio.duration)$("#musicProgress").firstElementChild.style.width=(mAudio.currentTime/mAudio.duration*100)+"%";
  const t=$("#musicTime");
  if(t)t.textContent=fmtTime(mAudio.currentTime)+" / "+fmtTime(mAudio.duration);
});
mAudio.addEventListener("loadedmetadata",()=>{
  const t=$("#musicTime");
  if(t)t.textContent=fmtTime(mAudio.currentTime)+" / "+fmtTime(mAudio.duration);
});
$("#musicProgress").onclick=e=>{
  if(!mAudio.duration)return;
  const r=e.currentTarget.getBoundingClientRect();
  mAudio.currentTime=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))*mAudio.duration;
};
async function loadDefaultMusic(){
  try{
    music.list=await searchMusic("lofi chill beats instrumental",20);
    if(music.list.length){setMusicUI(music.list[0]);if(!mAudio.src)mAudio.src=music.list[0].preview}
    
  }catch{}
}
loadDefaultMusic();
// Musik menyala saat user mengetuk layar welcome (aturan browser: audio butuh interaksi)
document.addEventListener("click",function welcomeMusic(e){
  if(e.target.closest("#splash")){
    document.removeEventListener("click",welcomeMusic);
    setTimeout(async()=>{if(!music.list.length)await loadDefaultMusic();playSong(0)},350);
  }
});
async function renderMusicSearch(q){
  const box=$("#songResults");
  box.innerHTML='<p class="sub">Mencari lagu…</p>';
  try{
    const songs=await searchMusic(q,24);
    if(!songs.length){box.innerHTML='<p class="sub">Lagu tidak ditemukan, coba kata kunci lain ya.</p>';return}
    music.list=songs;music.idx=0;
    box.innerHTML=songs.map((s,i)=>
      '<div class="songCard"><img src="'+s.cover+'" alt="">'+
      '<div style="min-width:0"><b>'+s.title.replace(/</g,"&lt;")+'</b><span>'+s.artist.replace(/</g,"&lt;")+'</span>'+
      '<div class="row"><button class="btn primary" data-play=\"'+i+'\">▶ Putar</button>'+
      '<a class="btn" style="text-decoration:none" target="_blank" rel="noopener" href="https://open.spotify.com/search/'+encodeURIComponent(s.title+" "+s.artist)+'">🟢 Spotify</a>'+
      '</div></div></div>').join("");
    box.querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>{const i=Number(b.dataset.play);if(i===music.idx&&music.started&&!mAudio.paused)pauseMusic();else playSong(i)});
  }catch{box.innerHTML='<p class="sub">Gagal mencari lagu, periksa koneksi lalu coba lagi.</p>'}
}
$("#musicSearchBtn").onclick=()=>{
  const q=$("#musicQuery").value.trim();
  if(!q){toast("Tulis nama lagu/artis dulu 🎵");return}
  renderMusicSearch(q);
};
$("#musicQuery").addEventListener("keydown",e=>{if(e.key==="Enter")$("#musicSearchBtn").click()});
["Lofi Chill","Hindia","Tulus","Dangdut Koplo","Pop Indonesia","Jazz Santai"].forEach(q=>{
  const c=document.createElement("button");c.className="chip";c.textContent=q;
  c.onclick=()=>{$("#musicQuery").value=q;renderMusicSearch(q)};
  $("#musicChips").appendChild(c);
});
renderMusicSearch("lofi chill");
$("#spotifyEmbedBtn").onclick=()=>{
  const link=$("#spotifyLink").value.trim();
  const m=link.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist|episode|show)\/([A-Za-z0-9]+)/);
  const frame=$("#spotifyEmbed");
  if(!m){toast("Link Spotify tidak valid — tempel link track/album/playlist ya");return}
  pauseMusic();
  frame.src="https://open.spotify.com/embed/"+m[1]+"/"+m[2]+"?utm_source=generator&theme=0";
  frame.style.display="block";
  toast("Spotify dimuat 🟢 tekan play di player-nya");
};


/* ---------- Cek Plat ---------- */
const PLAT={
A:"Banten (Serang, Cilegon, Tangerang Raya, Lebak, Pandeglang)",B:"DKI Jakarta & sekitarnya (Depok, Bekasi, Tangerang Kota)",
D:"Kota Bandung & Kota Cimahi",E:"Cirebon, Indramayu, Majalengka, Kuningan",F:"Bogor, Sukabumi, Cianjur",
G:"Pekalongan, Tegal, Brebes, Batang, Pemalang",H:"Semarang, Salatiga, Kendal, Demak",K:"Pati, Kudus, Jepara, Rembang, Blora, Grobogan",
L:"Kota Surabaya",M:"Madura (Bangkalan, Sampang, Pamekasan, Sumenep)",N:"Malang, Pasuruan, Probolinggo, Lumajang, Batu",
P:"Besuki (Jember, Banyuwangi, Bondowoso, Situbondo)",R:"Banyumas (Purwokerto, Cilacap, Purbalingga, Banjarnegara)",
S:"Bojonegoro, Tuban, Lamongan, Mojokerto, Jombang",T:"Karawang, Purwakarta, Subang",
W:"Sidoarjo & Gresik",Z:"Priangan Timur (Garut, Tasikmalaya, Ciamis, Banjar, Sumedang)",
AA:"Kedu (Magelang, Purworejo, Kebumen, Wonosobo, Temanggung)",AB:"DI Yogyakarta",AD:"Surakarta (Solo, Boyolali, Klaten, Sukoharjo, Wonogiri, Karanganyar, Sragen)",
AE:"Madiun, Ngawi, Magetan, Ponorogo, Pacitan",AG:"Kediri, Blitar, Tulungagung, Trenggalek, Nganjuk",
BA:"Sumatera Barat",BB:"Tapanuli (Sumatera Utara bagian selatan)",BD:"Bengkulu",BE:"Lampung",
BG:"Sumatera Selatan",BH:"Jambi",BK:"Sumatera Utara (Medan & sekitarnya)",BL:"Aceh",BM:"Riau",
BN:"Kepulauan Bangka Belitung",BP:"Kepulauan Riau (Batam, Tanjungpinang)",
DA:"Kalimantan Selatan",DB:"Sulawesi Utara (Manado, Bitung)",DC:"Sulawesi Barat",DD:"Sulawesi Selatan (Makassar)",
DE:"Maluku",DG:"Maluku Utara",DH:"Kupang & Timor (NTT)",DK:"Bali",DL:"Kepulauan Sangihe & Talaud",
DM:"Gorontalo",DN:"Sulawesi Tengah",DR:"Lombok (NTB)",DS:"Papua",DT:"Sulawesi Tenggara",
EA:"Sumbawa (NTB)",EB:"Flores (NTT)",ED:"Sumba (NTT)",KB:"Kalimantan Barat",KH:"Kalimantan Tengah",
KT:"Kalimantan Timur",KU:"Kalimantan Utara",PA:"Papua (wilayah baru)",PB:"Papua Barat"};
function cekPlat(){
  const raw=$("#platInput").value.toUpperCase().replace(/[^A-Z0-9]/g,"");
  const box=$("#platResult");box.style.display="block";
  const m=raw.match(/^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/);
  if(!m){box.innerHTML="<h3>Format plat tidak dikenali</h3><p>Contoh format yang benar: <b>B 1234 ABC</b> atau <b>DK 5678 XY</b>.</p>";return}
  const kode=m[1],nomor=m[2],seri=m[3]||"—";
  const daerah=PLAT[kode];
  const platFmt=kode+" "+nomor+(m[3]?" "+m[3]:"");
  box.innerHTML='<div class="plateBig">'+platFmt+'</div>'+
    (daerah?'<h3>📍 '+daerah+'</h3>':'<h3>⚠️ Kode wilayah "'+kode+'" tidak ditemukan</h3><p>Kode ini bukan kode wilayah plat Indonesia yang umum — periksa lagi penulisan platnya.</p>')+
    '<div class="infoGrid">'+
    '<div class="infoItem"><small>Kode wilayah</small><b>'+kode+'</b></div>'+
    '<div class="infoItem"><small>Nomor registrasi</small><b>'+nomor+'</b></div>'+
    '<div class="infoItem"><small>Seri belakang</small><b>'+seri+'</b></div>'+
    '<div class="infoItem"><small>Negara</small><b>Indonesia 🇮🇩</b></div></div>';
}
$("#platBtn").onclick=cekPlat;
$("#platInput").addEventListener("keydown",e=>{if(e.key==="Enter")cekPlat()});

/* ---------- BMKG ---------- */
async function loadBMKG(){
  const cuacaBox=$("#bmkgCuaca"),gempaBox=$("#bmkgGempa");
  cuacaBox.style.display="block";gempaBox.style.display="block";
  cuacaBox.innerHTML="<p>Memuat prakiraan cuaca BMKG…</p>";
  gempaBox.innerHTML="<p>Memuat info gempa BMKG…</p>";
  const adm4=$("#bmkgCity").value;
  try{
    const r=await fetch("https://www.bmkg.go.id/publik/cuaca/"+adm4);
    const d=await r.json();
    const lok=d.lokasi||{};
    const slots=((d.data&&d.data[0]&&d.data[0].cuaca)||[]).flat().slice(0,8);
    const now=Date.now();
    const upcoming=slots.filter(s=>new Date(s.datetime).getTime()>=now-3*3600*1000).slice(0,6);
    const list=(upcoming.length?upcoming:slots.slice(0,6));
    cuacaBox.innerHTML="<h3>🌦️ Cuaca "+(lok.kotkab||"")+"</h3><p>"+(lok.kecamatan||"")+", "+(lok.provinsi||"")+" · sumber BMKG</p>"+
      '<div class="infoGrid">'+list.map(s=>{
        const dt=new Date(s.datetime);
        const jam=dt.toLocaleString("id-ID",{weekday:"short",hour:"2-digit",minute:"2-digit",timeZone:lok.timezone&&lok.timezone.startsWith("Asia")?lok.timezone:"Asia/Jakarta"});
        return '<div class="infoItem"><small>'+jam+'</small><b>'+s.weather_desc+'</b><br>🌡️ '+s.t+'°C · 💧 '+s.hu+'%<br>💨 '+s.ws+' km/j</div>';
      }).join("")+"</div>";
  }catch{cuacaBox.innerHTML="<h3>Cuaca BMKG belum bisa dimuat</h3><p>Server BMKG sedang sibuk — tekan Muat Data lagi ya.</p>"}
  try{
    const r=await fetch("https://www.bmkg.go.id/publik/gempa");
    const d=await r.json();
    const g=d.Infogempa&&d.Infogempa.gempa;
    if(!g)throw new Error("kosong");
    gempaBox.innerHTML="<h3>🌍 Gempa Terkini (BMKG)</h3>"+
      '<div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div class="gempaMag">M '+g.Magnitude+'</div>'+
      "<div><b>"+g.Wilayah+"</b><br>"+g.Tanggal+" · "+g.Jam+"<br>Kedalaman "+g.Kedalaman+" · "+g.Lintang+", "+g.Bujur+"</div></div>"+
      '<div class="infoGrid">'+
      '<div class="infoItem"><small>Potensi</small><b>'+g.Potensi+'</b></div>'+
      '<div class="infoItem"><small>Dirasakan di</small><b>'+(g.Dirasakan||"—")+'</b></div>'+
      '<div class="infoItem"><small>Koordinat</small><b>'+g.Coordinates+'</b></div></div>'+
      '<div class="row" style="margin-top:14px"><a class="btn" style="text-decoration:none" target="_blank" rel="noopener" href="https://www.google.com/maps?q='+g.Coordinates+'">🗺️ Lihat di Peta</a></div>';
  }catch{gempaBox.innerHTML="<h3>Info gempa BMKG belum bisa dimuat</h3><p>Tekan Muat Data lagi ya.</p>"}
}
$("#bmkgBtn").onclick=loadBMKG;
$("#bmkgCity").onchange=loadBMKG;


/* ---------- GPS ---------- */
let gpsWatchId=null;
async function showGPS(pos){
  const c=pos.coords,box=$("#gpsResult");box.style.display="block";
  const lat=c.latitude,lng=c.longitude;
  let alamat="Mencari alamat…";
  box.innerHTML="<h3>📍 Lokasimu terdeteksi</h3><p>"+alamat+"</p>";
  try{
    const r=await fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?latitude="+lat+"&longitude="+lng+"&localityLanguage=id");
    const d=await r.json();
    alamat=[d.locality,d.city,d.principalSubdivision,d.countryName].filter(Boolean).join(", ")||"Alamat tidak diketahui";
  }catch{alamat="Alamat tidak bisa dimuat (koordinat tetap akurat)"}
  const maps="https://www.google.com/maps?q="+lat+","+lng;
  box.innerHTML="<h3>📍 "+alamat+"</h3>"+
    '<div class="infoGrid">'+
    '<div class="infoItem"><small>Latitude</small><b>'+lat.toFixed(6)+'</b></div>'+
    '<div class="infoItem"><small>Longitude</small><b>'+lng.toFixed(6)+'</b></div>'+
    '<div class="infoItem"><small>Akurasi</small><b>± '+Math.round(c.accuracy)+' meter</b></div>'+
    '<div class="infoItem"><small>Kecepatan</small><b>'+(c.speed!=null?Math.round(c.speed*3.6)+" km/jam":"—")+'</b></div>'+
    '<div class="infoItem"><small>Ketinggian</small><b>'+(c.altitude!=null?Math.round(c.altitude)+" m":"—")+'</b></div>'+
    '<div class="infoItem"><small>Arah hadap</small><b>'+(c.heading!=null&&!isNaN(c.heading)?Math.round(c.heading)+"°":"—")+'</b></div></div>'+
    '<div class="row" style="margin-top:16px">'+
    '<a class="btn primary" style="text-decoration:none" target="_blank" rel="noopener" href="'+maps+'">🗺️ Buka di Google Maps</a>'+
    '<button class="btn" id="gpsCopy">📋 Salin Koordinat</button>'+
    '<a class="btn" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent("Lokasiku: "+maps)+'">💬 Bagikan via WA</a></div>';
  $("#gpsCopy").onclick=async()=>{
    try{await navigator.clipboard.writeText(lat.toFixed(6)+", "+lng.toFixed(6));toast("Koordinat tersalin 📋")}
    catch{toast("Gagal menyalin, catat manual ya")}
  };
}
function gpsError(err){
  const box=$("#gpsResult");box.style.display="block";
  const msg=err.code===1?"Izin lokasi ditolak. Aktifkan izin lokasi untuk browser ini di pengaturan HP, lalu coba lagi."
    :err.code===2?"Lokasi tidak tersedia — nyalakan GPS/layanan lokasi HP kamu."
    :"Deteksi lokasi terlalu lama — coba lagi di tempat terbuka.";
  box.innerHTML="<h3>📍 GPS belum bisa dibaca</h3><p>"+msg+"</p>";
}
$("#gpsBtn").onclick=()=>{
  if(!navigator.geolocation){gpsError({code:2});return}
  const box=$("#gpsResult");box.style.display="block";box.innerHTML="<p>Mendeteksi lokasimu… izinkan akses lokasi bila diminta 📍</p>";
  navigator.geolocation.getCurrentPosition(showGPS,gpsError,{enableHighAccuracy:true,timeout:15000,maximumAge:0});
};
$("#gpsWatchBtn").onclick=()=>{
  if(!navigator.geolocation){gpsError({code:2});return}
  $("#gpsWatchBtn").style.display="none";$("#gpsStopBtn").style.display="";
  toast("Mode lacak live aktif 🧭 lokasi diperbarui terus");
  gpsWatchId=navigator.geolocation.watchPosition(showGPS,gpsError,{enableHighAccuracy:true,timeout:20000,maximumAge:0});
};
$("#gpsStopBtn").onclick=()=>{
  if(gpsWatchId!==null)navigator.geolocation.clearWatch(gpsWatchId);
  gpsWatchId=null;$("#gpsWatchBtn").style.display="";$("#gpsStopBtn").style.display="none";
  toast("Lacak live berhenti ⏹️");
};

/* ---------- Cek Phishing ---------- */
async function cekPhishing(){
  const url=$("#phishInput").value.trim();
  const box=$("#phishResult");box.style.display="block";
  if(!url){box.innerHTML="<p>Tempel link-nya dulu ya 🛡️</p>";return}
  box.innerHTML="<p>Menganalisis link… memeriksa domain, umur situs, dan tanda penipuan 🔍</p>";
  $("#phishBtn").disabled=true;
  try{
    const r=await fetch("/api/phishing",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url})});
    const d=await r.json();
    if(!d.ok){box.innerHTML="<h3>⚠️ "+(d.error||"Gagal mengecek")+"</h3>";return}
    const cls=d.verdict==="AMAN"?"aman":d.verdict==="BAHAYA"?"bahaya":"hati";
    const icon=d.verdict==="AMAN"?"✅":d.verdict==="BAHAYA"?"🚨":"⚠️";
    const barColor=d.score>=55?"#ff5c5c":d.score>=28?"#f5b544":"#3ddc97";
    box.innerHTML="<h3>"+icon+" Hasil Cek Link</h3>"+
      '<span class="verdict '+cls+'">'+d.verdict+" · skor risiko "+d.score+"/100</span>"+
      '<div class="scoreBar"><i style="width:'+d.score+'%;background:'+barColor+'"></i></div>'+
      "<p style='word-break:break-all'><b>"+d.host+"</b></p>"+
      d.checks.map(c=>'<div class="checkRow"><span class="ic">'+(c.ok?"✅":"❌")+'</span><div><b>'+c.label+'</b><span>'+c.detail+"</span></div></div>").join("")+
      (d.pattern?'<p style="margin-top:12px"><b>🚨 '+d.pattern+'</b></p>':"")+
      (d.reportUrl?'<a class="btn primary" style="text-decoration:none;display:inline-block;margin:10px 0" target="_blank" rel="noopener" href="'+d.reportUrl+'">📣 Laporkan nomor/link di aduannomor.id</a>':"")+
      '<p class="sub" style="margin-top:14px">'+d.note+"</p>";
  }catch{box.innerHTML="<h3>⚠️ Gagal mengecek link</h3><p>Periksa koneksi lalu coba lagi ya.</p>"}
  $("#phishBtn").disabled=false;
}
$("#phishBtn").onclick=cekPhishing;
$("#phishInput").addEventListener("keydown",e=>{if(e.key==="Enter")cekPhishing()});

/* ---------- Clean Story HD WhatsApp ---------- */
let waFileObj=null,waMode="cover",waOutUrl=null,waOutBlob=null,waOutName="story-hd-wa.jpg";
$$("#waModes .chip").forEach(c=>c.onclick=()=>{
  $$("#waModes .chip").forEach(x=>x.classList.toggle("active",x===c));
  waMode=c.dataset.mode;
});
$("#waPaste").onclick=async()=>{
  try{
    const text=await navigator.clipboard.readText();
    if(text){$("#waLink").value=text.trim();toast("Link tertempel")}
    else toast("Clipboard kosong");
  }catch(e){toast("Tidak bisa membaca clipboard, tempel manual ya")}
};
async function waFetchFromLink(){
  const link=$("#waLink").value.trim();
  if(!link)throw new Error("Tempel link foto/video dulu ya");
  if(!/^https?:\/\//i.test(link))throw new Error("Link harus diawali http:// atau https://");
  $("#waStatus").textContent="Mengambil media dari link…";
  const r=await fetch("/api/media?url="+encodeURIComponent(link));
  if(!r.ok){
    let msg="Gagal mengambil media dari link itu";
    try{const d=await r.json();if(d.error)msg=d.error}catch(e){}
    throw new Error(msg);
  }
  const blob=await r.blob();
  const ext=blob.type.includes("png")?"png":blob.type.includes("mp4")?"mp4":blob.type.includes("webm")?"webm":"jpg";
  waFileObj=new File([blob],"dari-link."+ext,{type:blob.type});
  const info=$("#waInfo");info.style.display="block";
  const isVideo=blob.type.startsWith("video/");
  info.innerHTML="<h3>"+(isVideo?"Video":"Foto")+" dari link siap dibuat HD</h3>"+
    '<div class="infoGrid">'+
    '<div class="infoItem"><small>Sumber</small><b style="word-break:break-all">'+esc(link.slice(0,80))+'</b></div>'+
    '<div class="infoItem"><small>Ukuran</small><b>'+(blob.size/1048576).toFixed(1)+' MB</b></div>'+
    '<div class="infoItem"><small>Target</small><b>1080×1920 (9:16)</b></div></div>';
  return waFileObj;
}
function waDraw(ctx,src,sw,sh){
  const W=1080,H=1920;
  ctx.filter="contrast(1.06) saturate(1.12) brightness(1.02)";
  if(waMode==="blur"){
    // latar blur memenuhi layar
    const bs=Math.max(W/sw,H/sh);
    ctx.save();
    ctx.filter="blur(38px) brightness(.72) saturate(1.2)";
    ctx.drawImage(src,(W-sw*bs)/2,(H-sh*bs)/2,sw*bs,sh*bs);
    ctx.restore();
    ctx.filter="contrast(1.06) saturate(1.12) brightness(1.02)";
    const s=Math.min(W/sw,H/sh);
    ctx.drawImage(src,(W-sw*s)/2,(H-sh*s)/2,sw*s,sh*s);
  }else{
    const s=Math.max(W/sw,H/sh);
    ctx.drawImage(src,(W-sw*s)/2,(H-sh*s)/2,sw*s,sh*s);
  }
  ctx.filter="none";
}
function waSharpen(ctx,W,H,amount){
  try{
    const img=ctx.getImageData(0,0,W,H);
    const src=new Uint8ClampedArray(img.data);
    const d=img.data;
    const k=[0,-amount,0,-amount,1+4*amount,-amount,0,-amount,0];
    for(let y=1;y<H-1;y++){
      for(let x=1;x<W-1;x++){
        const i=(y*W+x)*4;
        for(let c=0;c<3;c++){
          let v=0,ki=0;
          for(let ky=-1;ky<=1;ky++)for(let kx=-1;kx<=1;kx++){
            v+=src[((y+ky)*W+(x+kx))*4+c]*k[ki++];
          }
          d[i+c]=v;
        }
      }
    }
    ctx.putImageData(img,0,0);
  }catch(e){}
}
$("#waBtn").onclick=async()=>{
  try{await waFetchFromLink()}catch(e){toast(e.message);$("#waStatus").textContent=e.message;return}
  const btn=$("#waBtn");btn.disabled=true;
  pauseMusic();
  const canvas=$("#waCanvas"),ctx=canvas.getContext("2d",{alpha:false});
  const status=$("#waStatus");
  $("#waActions").style.display="none";
  $("#waOutImg").style.display="none";$("#waOutVideo").style.display="none";
  try{
    if(waFileObj.type.startsWith("image/")){
      status.textContent="Membersihkan & menajamkan foto ke 1080×1920…";
      const bmp=await createImageBitmap(waFileObj);
      canvas.style.display="block";
      waDraw(ctx,bmp,bmp.width,bmp.height);
      waSharpen(ctx,1080,1920,0.55);
      waOutBlob=await new Promise(r=>canvas.toBlob(r,"image/jpeg",0.94));
      waOutName="story-hd-wa.jpg";
      if(waOutUrl)URL.revokeObjectURL(waOutUrl);
      waOutUrl=URL.createObjectURL(waOutBlob);
      const img=$("#waOutImg");img.src=waOutUrl;img.style.display="block";
      canvas.style.display="none";
      status.textContent="Selesai — foto Story HD 1080×1920 ("+(waOutBlob.size/1048576).toFixed(1)+" MB), jernih dan siap upload ke WhatsApp.";
    }else{
      status.textContent="Menyiapkan video Story HD 1080×1920…";
      const v=document.createElement("video");
      v.playsInline=true;v.muted=false;v.volume=0.0001;v.preload="auto";
      v.src=URL.createObjectURL(waFileObj);
      await new Promise((res,rej)=>{v.onloadedmetadata=res;v.onerror=rej});
      canvas.style.display="block";
      const stream=canvas.captureStream(0);
      const vTrack=stream.getVideoTracks()[0];
      const outStream=new MediaStream([vTrack]);
      try{
        const srcStream=v.captureStream?v.captureStream():(v.mozCaptureStream?v.mozCaptureStream():null);
        if(srcStream)srcStream.getAudioTracks().forEach(t=>outStream.addTrack(t));
      }catch(e){}
      const mime=["video/mp4;codecs=avc1,mp4a.40.2","video/mp4","video/webm;codecs=vp9,opus","video/webm"]
        .find(m=>{try{return MediaRecorder.isTypeSupported(m)}catch{return false}});
      const rec=new MediaRecorder(outStream,{mimeType:mime,videoBitsPerSecond:10000000,audioBitsPerSecond:160000});
      const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      const done=new Promise(r=>rec.onstop=r);
      $("#waProgressWrap").style.display="block";
      rec.start(250);
      const timer=setInterval(()=>{
        if(v.ended)return;
        waDraw(ctx,v,v.videoWidth,v.videoHeight);
        if(vTrack.requestFrame)vTrack.requestFrame();
        const pct=v.duration?Math.min(100,v.currentTime/v.duration*100):0;
        $("#waProgress").style.width=pct+"%";
        status.textContent="Memproses video Story HD… "+Math.round(pct)+"% (video diputar sekali, jangan tutup halaman)";
      },1000/30);
      await v.play();
      await new Promise(r=>{v.onended=r});
      clearInterval(timer);
      await new Promise(r=>setTimeout(r,200));
      rec.stop();await done;
      waOutBlob=new Blob(chunks,{type:mime||"video/webm"});
      waOutName="story-hd-wa."+((mime||"").includes("mp4")?"mp4":"webm");
      if(waOutUrl)URL.revokeObjectURL(waOutUrl);
      waOutUrl=URL.createObjectURL(waOutBlob);
      const out=$("#waOutVideo");out.src=waOutUrl;out.style.display="block";
      canvas.style.display="none";
      $("#waProgress").style.width="100%";
      status.textContent="Selesai — video Story HD 1080×1920 ("+(waOutBlob.size/1048576).toFixed(1)+" MB), suara asli dipertahankan, siap upload ke WhatsApp.";
    }
    const dl=$("#waDownload");dl.href=waOutUrl;dl.download=waOutName;
    $("#waActions").style.display="flex";
    toast("Story HD selesai");
  }catch(err){
    status.textContent="Gagal memproses file ini. Coba file lain atau format JPG/MP4 ya.";
    toast("Gagal memproses");
  }
  btn.disabled=false;
};
$("#waShare").onclick=async()=>{
  if(!waOutBlob){toast("Buat Story HD dulu ya");return}
  const file=new File([waOutBlob],waOutName,{type:waOutBlob.type});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:"Story HD KRYZEN AI"})}catch(e){}
  }else{
    toast("Browser ini tidak bisa bagikan file — pakai tombol Unduh ya");
  }
};

/* ---------- Login / Sign Up ---------- */
let authMode="login";
function authToken(){return localStorage.getItem("kryzen-token")||""}
function showAuthGate(show){$("#authGate").classList.toggle("show",!!show)}
function refreshUserChip(){
  const name=localStorage.getItem("kryzen-user")||"";
  const chip=$("#userChip");
  if(chip){chip.style.display=name?"inline-flex":"none";$("#userChipName").textContent=name?"@"+name:""}
}
$("#authToggle").onclick=()=>{
  authMode=authMode==="login"?"signup":"login";
  $("#authTitle").textContent=authMode==="login"?"KRYZEN AI LOGIN":"KRYZEN AI SIGN UP";
  $("#authBtn").textContent=authMode==="login"?"Login":"Buat Akun";
  $("#authSwitch").innerHTML=authMode==="login"
    ?'Belum punya akun? <button id="authToggle">Sign Up</button>'
    :'Sudah punya akun? <button id="authToggle">Login</button>';
  $("#authToggle").onclick=$("#authToggle").onclick||arguments.callee;
  location.hash=location.hash; // no-op jaga fokus
  bindAuthToggle();
};
function bindAuthToggle(){
  const t=$("#authToggle");if(!t)return;
  t.onclick=()=>{
    authMode=authMode==="login"?"signup":"login";
    $("#authTitle").textContent=authMode==="login"?"KRYZEN AI LOGIN":"KRYZEN AI SIGN UP";
    $("#authBtn").textContent=authMode==="login"?"Login":"Buat Akun";
    $("#authSwitch").innerHTML=authMode==="login"
      ?'Belum punya akun? <button id="authToggle">Sign Up</button>'
      :'Sudah punya akun? <button id="authToggle">Login</button>';
    bindAuthToggle();
  };
}
bindAuthToggle();
async function doAuth(){
  const username=$("#authUser").value.trim(),password=$("#authPass").value;
  const err=$("#authError");err.style.display="none";
  if(!username||!password){err.textContent="Isi username dan password dulu ya";err.style.display="block";return}
  $("#authBtn").disabled=true;
  try{
    const r=await fetch("/api/auth",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action:authMode,username,password})});
    const d=await r.json();
    if(!r.ok||!d.ok)throw new Error(d.error||"Gagal, coba lagi ya");
    localStorage.setItem("kryzen-token",d.token);
    localStorage.setItem("kryzen-user",d.username);
    showAuthGate(false);refreshUserChip();
    toast("Selamat datang, @"+d.username);
    pingActivity("login");
  }catch(e){
    err.textContent=e.message;err.style.display="block";
  }
  $("#authBtn").disabled=false;
}
$("#authBtn").onclick=doAuth;
$("#authPass").addEventListener("keydown",e=>{if(e.key==="Enter")doAuth()});
const logoutBtn=$("#logoutBtn");
if(logoutBtn)logoutBtn.onclick=()=>{
  localStorage.removeItem("kryzen-token");localStorage.removeItem("kryzen-user");
  refreshUserChip();showAuthGate(true);
};
async function pingActivity(feature){
  const token=authToken();if(!token)return;
  try{
    await fetch("/api/auth",{method:"POST",
      headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
      body:JSON.stringify({action:"activity",feature})});
  }catch(e){}
}
(function initAuth(){
  refreshUserChip();
  if(!authToken()){showAuthGate(true);return}
  fetch("/api/auth",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+authToken()},
    body:JSON.stringify({action:"me"})})
    .then(r=>{if(!r.ok){localStorage.removeItem("kryzen-token");localStorage.removeItem("kryzen-user");refreshUserChip();showAuthGate(true)}})
    .catch(()=>{});
})();

/* ---------- Panel Developer (tersembunyi) ---------- */
let logoTaps=0,logoTapTimer=null;
document.querySelector(".brand")?.addEventListener("click",()=>{
  logoTaps++;clearTimeout(logoTapTimer);
  logoTapTimer=setTimeout(()=>logoTaps=0,1600);
  if(logoTaps>=7){logoTaps=0;$("#devPanel").classList.add("show");$("#devPin").focus()}
});
if(location.hash==="#devpanel")$("#devPanel").classList.add("show");
$("#devClose").onclick=()=>$("#devPanel").classList.remove("show");
$("#devPinBtn").onclick=async()=>{
  const box=$("#devResult");
  box.innerHTML="<p class='sub'>Memuat data pengguna…</p>";
  try{
    const r=await fetch("/api/auth",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action:"admin",pin:$("#devPin").value.trim()})});
    const d=await r.json();
    if(!r.ok||!d.ok)throw new Error(d.error||"Gagal memuat");
    const fmt=ts=>ts?new Date(ts).toLocaleString("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"-";
    box.innerHTML="<h3 style='margin-top:18px'>"+d.users.length+" pengguna terdaftar</h3>"+
      (d.users.length?
      "<table><tr><th>Username</th><th>Daftar</th><th>Login terakhir</th><th>Terakhir aktif</th><th>Fitur terakhir</th><th>Login</th><th>IP</th></tr>"+
      d.users.map(u=>"<tr><td><b>@"+esc(u.username)+"</b></td><td>"+fmt(u.createdAt)+"</td><td>"+fmt(u.lastLoginAt)+"</td><td>"+fmt(u.lastSeenAt)+"</td><td>"+esc(u.lastFeature||"-")+"</td><td>"+u.loginCount+"x</td><td>"+esc(u.lastIp||"-")+"</td></tr>").join("")+"</table>"
      :"<p class='sub'>Belum ada pengguna terdaftar.</p>")+
      "<h3 style='margin-top:22px'>Aktivitas terakhir</h3>"+
      (d.activity.length?"<table><tr><th>Waktu</th><th>Pengguna</th><th>Aktivitas</th></tr>"+
      d.activity.slice(0,30).map(a=>"<tr><td>"+fmt(a.at)+"</td><td>@"+esc(a.u)+"</td><td>"+esc(a.f)+"</td></tr>").join("")+"</table>"
      :"<p class='sub'>Belum ada aktivitas.</p>");
  }catch(e){box.innerHTML="<p class='sub'>"+esc(e.message)+"</p>"}
};
$("#authEye").onclick=()=>{
  const f=$("#authPass");
  f.type=f.type==="password"?"text":"password";
  f.focus();
};

/* ---------- IG Stalk & TT Stalk ---------- */
function fmtNum(n){
  if(n===null||n===undefined)return "-";
  return Number(n).toLocaleString("id-ID");
}
async function doStalk(platform){
  const input=$("#"+platform+"stalkUser"),box=$("#"+platform+"stalkResult"),btn=$("#"+platform+"stalkBtn");
  const username=input.value.trim();
  if(!username){toast("Tulis usernamenya dulu ya");return}
  btn.disabled=true;btn.textContent="Mencari…";
  box.innerHTML="<p class='sub'>Mengambil profil @"+esc(username.replace(/^@/,""))+"…</p>";
  try{
    const r=await fetch("/api/stalk",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({platform,username})});
    const d=await r.json();
    if(!r.ok||!d.ok)throw new Error(d.error||"Gagal mengambil profil");
    const stats=[
      ["Followers",d.followersText||fmtNum(d.followers)],
      ["Following",d.followingText||fmtNum(d.following)],
      [platform==="tt"?"Video":"Postingan",d.postsText||fmtNum(d.posts)],
    ];
    if(platform==="tt")stats.push(["Total Likes",fmtNum(d.likes)]);
    box.innerHTML=
      '<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">'+
      (d.avatar?'<img src="'+esc(d.avatar)+'" alt="Foto profil" style="width:104px;height:104px;border-radius:50%;object-fit:cover;border:3px solid var(--accent)">':"")+
      '<div><h3 style="font-size:22px;margin:0">'+esc(d.name||d.username)+
      (d.verified?' <span title="Terverifikasi" style="color:var(--cyan)">✔</span>':"")+'</h3>'+
      '<p class="sub" style="margin:4px 0">@'+esc(d.username)+
      (d.private===true?' · <b>Akun Privat</b>':d.private===false?' · Akun Publik':"")+'</p>'+
      (d.bio?'<p style="white-space:pre-line;margin:6px 0">'+esc(d.bio)+'</p>':"")+
      (d.externalUrl?'<p style="margin:4px 0"><a href="'+esc(d.externalUrl)+'" target="_blank" rel="noopener" style="color:var(--cyan)">'+esc(d.externalUrl)+'</a></p>':"")+
      '</div></div>'+
      '<div class="infoGrid" style="margin-top:18px">'+
      stats.map(s=>'<div class="infoItem"><small>'+s[0]+'</small><b>'+esc(String(s[1]))+'</b></div>').join("")+
      '</div>'+
      '<div class="row" style="margin-top:16px"><a class="btn primary" style="text-decoration:none" href="'+esc(d.url)+'" target="_blank" rel="noopener">Buka Profil Asli</a>'+
      (d.avatar?'<a class="btn" style="text-decoration:none" href="'+esc(d.avatar)+'" target="_blank" rel="noopener">Lihat Foto Profil HD</a>':"")+'</div>'+
      (d.note?'<p class="sub" style="margin-top:14px">'+esc(d.note)+'</p>':"");
  }catch(e){
    box.innerHTML="<p class='sub'>"+esc(e.message)+"</p>";
  }
  btn.disabled=false;btn.textContent="Stalk";
}
$("#igstalkBtn").onclick=()=>doStalk("ig");
$("#ttstalkBtn").onclick=()=>doStalk("tt");
$("#igstalkUser").addEventListener("keydown",e=>{if(e.key==="Enter")doStalk("ig")});
$("#ttstalkUser").addEventListener("keydown",e=>{if(e.key==="Enter")doStalk("tt")});

/* ---------- Cek Resi ---------- */
$("#resiBtn").onclick=async()=>{
  const courier=$("#resiCourier").value,resi=$("#resiNumber").value.trim();
  const box=$("#resiResult"),btn=$("#resiBtn");
  if(!resi){toast("Isi nomor resinya dulu ya");return}
  btn.disabled=true;btn.textContent="Melacak…";
  box.innerHTML="<p class='sub'>Melacak paket "+esc(resi)+"…</p>";
  try{
    const r=await fetch("/api/resi",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({courier,resi})});
    const d=await r.json();
    if(!r.ok||!d.ok)throw new Error(d.error||"Resi tidak ditemukan");
    const x=d.data||{};
    const history=x.history||x.histories||x.tracking||[];
    box.innerHTML=
      '<div class="infoGrid">'+
      '<div class="infoItem"><small>Status</small><b>'+esc(x.status||x.currentStatus||"-")+'</b></div>'+
      '<div class="infoItem"><small>Ekspedisi</small><b>'+esc(x.courier||$("#resiCourier").selectedOptions[0].textContent)+'</b></div>'+
      '<div class="infoItem"><small>Pengirim</small><b>'+esc(x.sender||x.shipper||"-")+'</b></div>'+
      '<div class="infoItem"><small>Tujuan</small><b>'+esc(x.destination||x.receiver||x.recipient||"-")+'</b></div>'+
      '</div>'+
      (history.length?'<h3 style="margin:20px 0 10px">Riwayat Perjalanan</h3>'+
        history.map(hh=>{
          const when=hh.date||hh.datetime||hh.time||hh.timestamp||"";
          const what=hh.description||hh.desc||hh.status||hh.note||"";
          const where=hh.location||hh.city||"";
          return '<div style="display:flex;gap:12px;padding:11px 0;border-bottom:1px solid var(--line)">'+
            '<span style="color:var(--accent)">●</span><div><b>'+esc(what)+'</b>'+
            '<div class="sub" style="margin:2px 0 0">'+esc(when)+(where?" · "+esc(where):"")+'</div></div></div>';
        }).join("")
      :'<p class="sub" style="margin-top:14px">Riwayat perjalanan belum tersedia dari ekspedisi.</p>');
  }catch(e){box.innerHTML="<p class='sub'>"+esc(e.message)+"</p>"}
  btn.disabled=false;btn.textContent="Lacak";
};
$("#resiNumber").addEventListener("keydown",e=>{if(e.key==="Enter")$("#resiBtn").click()});

/* ---------- Hapus Background ---------- */
let bgFileObj=null,bgOutBlob=null,bgOutUrl=null;
$("#bgDrop").onclick=()=>$("#bgFile").click();
$("#bgFile").onchange=()=>{
  const f=$("#bgFile").files[0];if(!f)return;
  bgFileObj=f;
  const img=$("#bgBefore");img.src=URL.createObjectURL(f);img.style.display="block";
  $("#bgAfter").style.display="none";$("#bgActions").style.display="none";
  $("#bgStatus").textContent="Foto siap. Tekan Hapus Background.";
};
let bgSegmenter=null;
async function bgDownscale(file,maxSide){
  const bmp=await createImageBitmap(file);
  const scale=Math.min(1,maxSide/Math.max(bmp.width,bmp.height));
  if(scale>=1)return file;
  const c=document.createElement("canvas");
  c.width=Math.round(bmp.width*scale);c.height=Math.round(bmp.height*scale);
  c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
  return await new Promise(r=>c.toBlob(r,"image/jpeg",0.92));
}
$("#bgBtn").onclick=async()=>{
  if(!bgFileObj){toast("Upload foto dulu ya");return}
  const btn=$("#bgBtn");btn.disabled=true;
  const status=$("#bgStatus");
  try{
    status.textContent="Menyiapkan foto…";
    const small=await bgDownscale(bgFileObj,1280);
    if(!bgSegmenter){
      status.textContent="Mengunduh model AI ringan (sekali saja, sekitar 25 MB)…";
      const {pipeline,env}=await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/+esm");
      env.allowLocalModels=false;
      bgSegmenter=await pipeline("background-removal","briaai/RMBG-1.4",{
        dtype:"q8",
        progress_callback:(p)=>{
          if(p.status==="progress"&&p.total){
            status.textContent="Mengunduh model AI… "+Math.round(p.loaded/p.total*100)+"%";
          }
        }
      });
    }
    status.textContent="AI sedang menghapus background…";
    await new Promise(r=>setTimeout(r,60));
    const url=URL.createObjectURL(small);
    const output=await bgSegmenter(url);
    URL.revokeObjectURL(url);
    const img=Array.isArray(output)?output[0]:output;
    if(img.toBlob){
      bgOutBlob=await img.toBlob();
    }else{
      const c=img.toCanvas?img.toCanvas():document.createElement("canvas");
      if(!img.toCanvas){
        c.width=img.width;c.height=img.height;
        const ctx=c.getContext("2d");
        const data=new ImageData(new Uint8ClampedArray(img.data),img.width,img.height);
        ctx.putImageData(data,0,0);
      }
      bgOutBlob=await new Promise(r=>c.toBlob(r,"image/png"));
    }
    if(bgOutUrl)URL.revokeObjectURL(bgOutUrl);
    bgOutUrl=URL.createObjectURL(bgOutBlob);
    const el=$("#bgAfter");el.src=bgOutUrl;el.style.display="block";
    $("#bgDownload").href=bgOutUrl;
    $("#bgActions").style.display="flex";
    status.textContent="Selesai — background terhapus, hasil PNG transparan siap diunduh.";
    toast("Background terhapus");
  }catch(e){
    bgSegmenter=null;
    status.textContent="Gagal memproses foto ini. Periksa koneksi internetmu lalu coba lagi ya — model AI perlu diunduh sekali.";
  }
  btn.disabled=false;
};
$("#bgShare").onclick=async()=>{
  if(!bgOutBlob){toast("Hapus background dulu ya");return}
  const file=new File([bgOutBlob],"kryzen-tanpa-background.png",{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:"Tanpa Background KRYZEN AI"})}catch(e){}
  }else toast("Browser ini tidak bisa bagikan file — pakai tombol Unduh ya");
};

/* ---------- Berita Terkini ---------- */
let beritaLoaded={};
async function loadBerita(source){
  const box=$("#beritaList");
  box.innerHTML="<p class='sub'>Memuat berita terbaru…</p>";
  try{
    const r=await fetch("/api/berita?source="+encodeURIComponent(source));
    const d=await r.json();
    if(!r.ok||!d.ok)throw new Error(d.error||"Gagal memuat berita");
    beritaLoaded[source]=true;
    box.innerHTML=d.items.map(it=>{
      const when=it.date?new Date(it.date).toLocaleString("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"";
      return '<a href="'+esc(it.link)+'" target="_blank" rel="noopener" style="display:flex;gap:14px;text-decoration:none;color:inherit;background:var(--surface2);border:1px solid var(--line);border-radius:16px;padding:14px">'+
        (it.image?'<img src="'+esc(it.image)+'" alt="" loading="lazy" style="width:104px;height:78px;object-fit:cover;border-radius:12px;flex:none">':"")+
        '<div><b style="line-height:1.4">'+esc(it.title)+'</b>'+
        '<div class="sub" style="margin:5px 0 0;font-size:13px">'+esc(d.source)+(when?" · "+esc(when):"")+'</div></div></a>';
    }).join("");
  }catch(e){box.innerHTML="<p class='sub'>"+esc(e.message)+"</p>"}
}
$$("#beritaSources .chip").forEach(c=>c.onclick=()=>{
  $$("#beritaSources .chip").forEach(x=>x.classList.toggle("active",x===c));
  loadBerita(c.dataset.source);
});

/* ---------- Pencarian menu ---------- */
const MENU_INDEX=[
  ["home","Beranda","Halaman utama semua menu"],
  ["studio","Studio Foto","Edit foto HD filter crop teks bingkai"],
  ["chat","Chat AI","Ngobrol tanya AI kirim foto"],
  ["igstalk","IG Stalk","Info profil Instagram followers"],
  ["ttstalk","TT Stalk","Info profil TikTok followers likes"],
  ["osint","OSINT QRIS","Baca data merchant dari kode QRIS"],
  ["tools","Tools AI","Caption hashtag pantun bio username quote"],
  ["gallery","Galeri","Foto hasil edit tersimpan"],
  ["downloader","Downloader","Unduh video TikTok Instagram tanpa watermark"],
  ["tourl","ToURL","Upload file jadi link"],
  ["music","Musik & Spotify","Dengar lagu cari lagu Spotify"],
  ["plat","Cek Plat","Daerah asal plat nomor kendaraan"],
  ["bmkg","BMKG","Cuaca dan gempa terkini"],
  ["gps","GPS","Deteksi lokasi koordinat"],
  ["phishing","Cek Phishing","Periksa link aman atau penipuan"],
  ["wahd","Clean Story HD WhatsApp","Foto video jernih story WA 1080x1920 link"],
  ["resi","Cek Resi Paket","Lacak paket JNE J&T SiCepat AnterAja Lion"],
  ["removebg","Hapus Background Foto","Foto transparan PNG AI"],
  ["berita","Berita Terkini","Detik CNN ANTARA Tempo headline"],
  ["getcontact","Get Contact","Cek nomor HP provider WhatsApp kontak"],
  ["provider","Cek Provider Nomor","Telkomsel Indosat XL Tri Smartfren operator"],
  ["umur","Kalkulator Umur & Zodiak","Umur zodiak shio ulang tahun tanggal lahir"],
  ["ssweb","SS Web","Screenshot website tangkap layar web"],
  ["game","Game Mini","Main ular tebak kata batu gunting kertas"],
  ["translate","Translate","Terjemahan bahasa Inggris Arab Jepang Korea"],
  ["webapk","Web to APK","Website jadi aplikasi Android install PWA"],
  ["anime","Nonton Anime","Cari anime trailer streaming One Piece Naruto"],
  ["netflix","Netflix","Film serial nonton Stranger Things Wednesday"],
  ["sekolah","Dump Data Sekolah","NPSN Dapodik alamat akreditasi sekolah"],
  ["emas","Harga Emas & Crypto","Emas Antam Bitcoin BTC Ethereum USDT harga"],
  ["cv","Pembuat CV","CV lamaran kerja PDF resume"],
  ["cicilan","Kalkulator Cicilan","Kredit cicilan bunga tenor DP"],
  ["webzip","Web to ZIP","Unduh website jadi zip html"],
  ["developer","Developer","Pembuat KRYZEN AI WhatsApp"],
];
const msInput=$("#menuSearchInput"),msBox=$("#menuSearchResults"),msClear=$("#menuSearchClear");
function renderMenuSearch(q){
  q=q.trim().toLowerCase();
  msClear.style.display=q?"block":"none";
  if(!q){msBox.classList.remove("show");msBox.innerHTML="";return}
  const hits=MENU_INDEX.filter(m=>(m[1]+" "+m[2]+" "+m[0]).toLowerCase().includes(q));
  msBox.innerHTML=hits.length
    ?hits.map(m=>'<button class="menuSearchItem" data-goto="'+m[0]+'"><div><b>'+esc(m[1])+'</b><span>'+esc(m[2])+'</span></div></button>').join("")
    :'<div class="menuSearchEmpty">Menu "'+esc(q)+'" tidak ditemukan. Coba kata lain ya.</div>';
  msBox.classList.add("show");
  $$("#menuSearchResults .menuSearchItem").forEach(b=>b.onclick=()=>{
    openTab(b.dataset.goto);
    msInput.value="";renderMenuSearch("");msInput.blur();
  });
}
msInput.addEventListener("input",()=>renderMenuSearch(msInput.value));
msInput.addEventListener("focus",()=>renderMenuSearch(msInput.value));
msInput.addEventListener("keydown",e=>{
  if(e.key==="Enter"){
    const first=$("#menuSearchResults .menuSearchItem");
    if(first)first.click();
  }
  if(e.key==="Escape"){msInput.value="";renderMenuSearch("");msInput.blur()}
});
msClear.onclick=()=>{msInput.value="";renderMenuSearch("");msInput.focus()};
document.addEventListener("click",e=>{
  if(!e.target.closest(".menuSearch"))msBox.classList.remove("show");
});

/* ---------- Get Contact ---------- */
const GC_PROVIDERS=[
  [/^0811|^0812|^0813|^0821|^0822|^0823|^0851|^0852|^0853/,"Telkomsel"],
  [/^0814|^0815|^0816|^0855|^0856|^0857|^0858/,"Indosat Ooredoo Hutchison"],
  [/^0817|^0818|^0819|^0859|^0877|^0878/,"XL Axiata"],
  [/^0831|^0832|^0833|^0838/,"AXIS"],
  [/^0895|^0896|^0897|^0898|^0899/,"Tri (3)"],
  [/^0881|^0882|^0883|^0884|^0885|^0886|^0887|^0888|^0889/,"Smartfren"],
  [/^0828/,"Ceria / Net1"],
];
$("#gcBtn").onclick=()=>{
  const raw=$("#gcNumber").value.replace(/[^\d+]/g,"");
  const box=$("#gcResult");
  let digits=raw.replace(/\D/g,"");
  if(digits.startsWith("62"))digits="0"+digits.slice(2);
  if(!/^08\d{8,12}$/.test(digits)){
    box.innerHTML="<p class='sub'>Nomor tidak valid. Tulis nomor HP Indonesia yang benar, contoh 081234567890.</p>";
    return;
  }
  const intl="62"+digits.slice(1);
  const provider=(GC_PROVIDERS.find(([re])=>re.test(digits))||[])[1]||"Tidak terdeteksi (mungkin sudah pindah provider)";
  const pretty=digits.replace(/(\d{4})(\d{4})(\d+)/,"$1-$2-$3");
  const vcard="BEGIN:VCARD\nVERSION:3.0\nFN:Kontak "+pretty+"\nTEL;TYPE=CELL:+"+intl+"\nEND:VCARD";
  const vcardUrl=URL.createObjectURL(new Blob([vcard],{type:"text/vcard"}));
  box.innerHTML=
    '<div class="infoGrid">'+
    '<div class="infoItem"><small>Nomor</small><b>'+esc(pretty)+'</b></div>'+
    '<div class="infoItem"><small>Format Internasional</small><b>+'+esc(intl)+'</b></div>'+
    '<div class="infoItem"><small>Provider Awal</small><b>'+esc(provider)+'</b></div>'+
    '<div class="infoItem"><small>Negara</small><b>Indonesia (+62)</b></div>'+
    '</div>'+
    '<div class="row" style="margin-top:16px;flex-wrap:wrap">'+
    '<a class="btn primary" style="text-decoration:none" href="https://wa.me/'+intl+'" target="_blank" rel="noopener">Chat WhatsApp</a>'+
    '<a class="btn" style="text-decoration:none" href="https://t.me/+'+intl+'" target="_blank" rel="noopener">Telegram</a>'+
    '<a class="btn" style="text-decoration:none" href="tel:+'+intl+'">Telepon</a>'+
    '<a class="btn" style="text-decoration:none" href="'+vcardUrl+'" download="kontak-'+digits+'.vcf">Simpan Kontak</a>'+
    '<button class="btn" id="gcCopy">Salin Nomor</button>'+
    '</div>'+
    '<p class="sub" style="margin-top:14px">Tombol WhatsApp membuka chat ke nomor ini tanpa perlu menyimpan kontak dulu. Provider adalah provider awal dari awalan nomor; nomor bisa saja sudah pindah provider.</p>';
  const tagBox=document.createElement("div");
  tagBox.innerHTML="<h3 style='margin:24px 0 12px;font-size:19px'>Nama yang Disimpan Orang Lain</h3><p class='sub'>Mencari nama tag…</p>";
  box.appendChild(tagBox);
  fetch("/api/stalk",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({action:"lookup",number:digits})})
    .then(r=>r.json()).then(d=>{
      if(!d.ok)throw new Error(d.error||"Gagal mengambil nama tag");
      tagBox.innerHTML="<h3 style='margin:24px 0 12px;font-size:19px'>Nama yang Disimpan Orang Lain</h3>"+
        (d.displayName||d.name?'<p class="gcName">'+esc(d.displayName||((d.name+" "+(d.surname||"")).trim()))+"</p>":"")+
        (d.tags&&d.tags.length
          ?d.tags.map(t=>'<div class="gcTag"><b>'+esc(t.tag)+'</b><span>'+t.count+'x</span></div>').join("")
          :"<p class='sub'>Belum ada nama tag untuk nomor ini.</p>");
    }).catch(e=>{
      tagBox.innerHTML="<h3 style='margin:24px 0 12px;font-size:19px'>Nama yang Disimpan Orang Lain</h3><p class='sub'>"+esc(e.message)+"</p>";
    });
  $("#gcCopy").onclick=async()=>{
    try{await navigator.clipboard.writeText("+"+intl);toast("Nomor tersalin")}catch(e){toast("Salin manual: +"+intl)}
  };
};
$("#gcNumber").addEventListener("keydown",e=>{if(e.key==="Enter")$("#gcBtn").click()});

$("#gcVerifyStart").onclick=async()=>{
  const box=$("#gcVerifyResult");
  box.innerHTML="<p class='sub'>Menyiapkan verifikasi WhatsApp…</p>";
  try{
    const r=await fetch("/api/stalk",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action:"verify-start",phone:$("#gcDevPhone").value.trim(),pin:$("#gcDevPin").value.trim()})});
    const d=await r.json();
    if(!r.ok||!d.ok)throw new Error(d.error||"Gagal memulai verifikasi");
    box.innerHTML='<p class="sub">Buka link ini, kirim pesan verifikasinya lewat WhatsApp, lalu tekan <b>Sudah Terkirim, Cek</b>.</p>'+
      '<a class="btn primary" style="text-decoration:none;display:inline-block;margin-top:10px" href="'+esc(d.deeplink)+'" target="_blank" rel="noopener">Buka WhatsApp Verifikasi</a>';
  }catch(e){box.innerHTML="<p class='sub'>"+esc(e.message)+"</p>"}
};
$("#gcVerifyCheck").onclick=async()=>{
  const box=$("#gcVerifyResult");
  box.innerHTML="<p class='sub'>Memeriksa verifikasi…</p>";
  try{
    const r=await fetch("/api/stalk",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action:"verify-check",pin:$("#gcDevPin").value.trim()})});
    const d=await r.json();
    if(!r.ok||!d.ok)throw new Error(d.error||"Gagal memeriksa");
    box.innerHTML="<p class='sub'>"+(d.verified?"✅ Nama tag GetContact sudah AKTIF. Sekarang cek nomor apa pun di atas.":esc(d.message))+"</p>";
  }catch(e){box.innerHTML="<p class='sub'>"+esc(e.message)+"</p>"}
};

/* ---------- Cek Provider Nomor ---------- */
const PROVIDER_DETAIL=[
  [/^0811/,"Telkomsel","Halo (pascabayar)"],
  [/^0812|^0813|^0821|^0822|^0823|^0852|^0853/,"Telkomsel","simPATI / by.U"],
  [/^0851/,"Telkomsel","Kartu As / by.U"],
  [/^0814|^0815|^0816|^0855|^0856|^0857|^0858/,"Indosat Ooredoo Hutchison","IM3 / Mentari"],
  [/^0817|^0818|^0819|^0859|^0877|^0878/,"XL Axiata","XL"],
  [/^0831|^0832|^0833|^0838/,"XL Axiata","AXIS"],
  [/^0895|^0896|^0897|^0898|^0899/,"Indosat Ooredoo Hutchison","Tri (3)"],
  [/^0881|^0882|^0883|^0884|^0885|^0886|^0887|^0888|^0889/,"Smartfren","Smartfren"],
  [/^0828/,"Net1 / Ceria","Ceria"],
  [/^0868/,"Telkomsel","Kartu As (lama)"],
];
$("#provBtn").onclick=()=>{
  const box=$("#provResult");
  let digits=$("#provNumber").value.replace(/\D/g,"");
  if(digits.startsWith("62"))digits="0"+digits.slice(2);
  if(!/^08\d{8,12}$/.test(digits)){
    box.innerHTML="<p class='sub'>Nomor tidak valid. Tulis nomor HP Indonesia yang benar, contoh 081234567890.</p>";
    return;
  }
  const found=PROVIDER_DETAIL.find(([re])=>re.test(digits));
  const pretty=digits.replace(/(\d{4})(\d{4})(\d+)/,"$1-$2-$3");
  box.innerHTML='<p class="gcName">'+esc(found?found[1]:"Provider tidak terdeteksi")+'</p>'+
    '<div class="infoGrid" style="margin-top:14px">'+
    '<div class="infoItem"><small>Nomor</small><b>'+esc(pretty)+'</b></div>'+
    '<div class="infoItem"><small>Awalan</small><b>'+esc(digits.slice(0,4))+'</b></div>'+
    '<div class="infoItem"><small>Provider</small><b>'+esc(found?found[1]:"-")+'</b></div>'+
    '<div class="infoItem"><small>Kartu / Layanan</small><b>'+esc(found?found[2]:"-")+'</b></div>'+
    '</div>';
};
$("#provNumber").addEventListener("keydown",e=>{if(e.key==="Enter")$("#provBtn").click()});

/* ---------- Kalkulator Umur & Zodiak ---------- */
const ZODIAC=[
  [1,19,"Capricorn","Ambisius, disiplin, pekerja keras."],
  [2,18,"Aquarius","Kreatif, mandiri, suka hal baru."],
  [3,20,"Pisces","Peka, imajinatif, penyayang."],
  [4,19,"Aries","Berani, energik, suka tantangan."],
  [5,20,"Taurus","Sabar, setia, suka kenyamanan."],
  [6,20,"Gemini","Cerdas, komunikatif, mudah bosan."],
  [7,22,"Cancer","Perhatian, intuitif, sayang keluarga."],
  [8,22,"Leo","Percaya diri, hangat, suka jadi pusat perhatian."],
  [9,22,"Virgo","Teliti, rapi, analitis."],
  [10,22,"Libra","Adil, ramah, suka keharmonisan."],
  [11,21,"Scorpio","Fokus, misterius, penuh semangat."],
  [12,21,"Sagitarius","Optimis, petualang, blak-blakan."],
  [12,31,"Capricorn","Ambisius, disiplin, pekerja keras."],
];
const SHIO=["Tikus","Kerbau","Macan","Kelinci","Naga","Ular","Kuda","Kambing","Monyet","Ayam","Anjing","Babi"];
$("#umurBtn").onclick=()=>{
  const box=$("#umurResult");
  const val=$("#umurDate").value;
  if(!val){box.innerHTML="<p class='sub'>Pilih tanggal lahir dulu ya.</p>";return}
  const birth=new Date(val+"T00:00:00");
  const now=new Date();now.setHours(0,0,0,0);
  if(birth>now){box.innerHTML="<p class='sub'>Tanggal lahirnya di masa depan nih, cek lagi ya.</p>";return}
  let years=now.getFullYear()-birth.getFullYear();
  let months=now.getMonth()-birth.getMonth();
  let days=now.getDate()-birth.getDate();
  if(days<0){months--;days+=new Date(now.getFullYear(),now.getMonth(),0).getDate()}
  if(months<0){years--;months+=12}
  const totalDays=Math.floor((now-birth)/86400000);
  let next=new Date(now.getFullYear(),birth.getMonth(),birth.getDate());
  if(next<now)next=new Date(now.getFullYear()+1,birth.getMonth(),birth.getDate());
  const toBirthday=Math.round((next-now)/86400000);
  const zod=ZODIAC.find(([m,d])=>birth.getMonth()+1<m||(birth.getMonth()+1===m&&birth.getDate()<=d));
  const shio=SHIO[((birth.getFullYear()-4)%12+12)%12];
  const hariLahir=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"][birth.getDay()];
  box.innerHTML='<p class="gcName">'+years+' tahun '+months+' bulan '+days+' hari</p>'+
    '<div class="infoGrid" style="margin-top:14px">'+
    '<div class="infoItem"><small>Zodiak</small><b>'+esc(zod[2])+'</b></div>'+
    '<div class="infoItem"><small>Shio</small><b>'+esc(shio)+'</b></div>'+
    '<div class="infoItem"><small>Hari Lahir</small><b>'+hariLahir+'</b></div>'+
    '<div class="infoItem"><small>Total Hari Hidup</small><b>'+totalDays.toLocaleString("id-ID")+' hari</b></div>'+
    '<div class="infoItem"><small>Ulang Tahun Berikutnya</small><b>'+(toBirthday===0?"Hari ini! Selamat ulang tahun 🎉":toBirthday+" hari lagi (umur "+(years+1)+")")+'</b></div>'+
    '<div class="infoItem"><small>Sifat Zodiak</small><b>'+esc(zod[3])+'</b></div>'+
    '</div>';
};

/* ---------- SS Web ---------- */
let ssMode="desktop";
document.querySelectorAll("[data-ssmode]").forEach(b=>b.onclick=()=>{
  document.querySelectorAll("[data-ssmode]").forEach(x=>x.classList.remove("active"));
  b.classList.add("active");ssMode=b.dataset.ssmode;
});
$("#ssBtn").onclick=()=>{
  const box=$("#ssResult");
  let url=$("#ssUrl").value.trim();
  if(!url){box.innerHTML="<p class='sub'>Isi link websitenya dulu ya.</p>";return}
  if(!/^https?:\/\//i.test(url))url="https://"+url;
  let host;
  try{host=new URL(url).hostname}catch(e){box.innerHTML="<p class='sub'>Link tidak valid.</p>";return}
  const opt=ssMode==="mobile"?"width/390/":ssMode==="full"?"width/1200/fullpage/":"width/1200/";
  const shot="https://image.thum.io/get/"+opt+url;
  box.innerHTML="<p class='sub'>Mengambil screenshot "+esc(host)+"… bisa sampai 20 detik, tunggu ya 📸</p>";
  const img=new Image();
  img.onload=()=>{
    box.innerHTML='<img src="'+shot+'" alt="Screenshot '+esc(host)+'" style="width:100%;border-radius:16px;border:1px solid var(--line)">'+
      '<div class="row" style="margin-top:14px;flex-wrap:wrap">'+
      '<button class="btn primary" id="ssDownload">Unduh Screenshot</button>'+
      '<a class="btn" style="text-decoration:none" href="'+shot+'" target="_blank" rel="noopener">Buka Ukuran Penuh</a></div>';
    $("#ssDownload").onclick=async()=>{
      try{
        const r=await fetch(shot);const blob=await r.blob();
        const a=document.createElement("a");
        a.href=URL.createObjectURL(blob);
        a.download="ss-"+host+".png";a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),4000);
      }catch(e){window.open(shot,"_blank")}
    };
  };
  img.onerror=()=>{box.innerHTML="<p class='sub'>Gagal mengambil screenshot. Website mungkin memblokir atau sedang lambat — coba lagi sebentar lagi.</p>"};
  img.src=shot;
};
$("#ssUrl").addEventListener("keydown",e=>{if(e.key==="Enter")$("#ssBtn").click()});

/* ---------- Game Mini ---------- */
document.querySelectorAll("[data-game]").forEach(b=>b.onclick=()=>{
  document.querySelectorAll("[data-game]").forEach(x=>x.classList.remove("active"));
  b.classList.add("active");
  ["blast","snake","word","rps"].forEach(g=>$("#game-"+g).style.display=g===b.dataset.game?"block":"none");
  if(b.dataset.game!=="snake")snakeStop();
});
/* Ular */
const snakeCv=$("#snakeCanvas"),sctx=snakeCv.getContext("2d");
let snake=[],snakeDir={x:1,y:0},snakeNext={x:1,y:0},snakeFood={x:14,y:9},snakeTimer=null,snakeScore=0;
let snakeBest=+(localStorage.getItem("kryzen-snake-best")||0);
$("#snakeBest").textContent=snakeBest;
function snakeDraw(){
  const cell=snakeCv.width/18;
  sctx.fillStyle="#0b0e1a";sctx.fillRect(0,0,snakeCv.width,snakeCv.height);
  sctx.fillStyle="#ec4899";
  sctx.beginPath();sctx.arc(snakeFood.x*cell+cell/2,snakeFood.y*cell+cell/2,cell/2.4,0,7);sctx.fill();
  snake.forEach((s,i)=>{
    sctx.fillStyle=i===0?"#a78bfa":"#7c3aed";
    sctx.beginPath();sctx.roundRect(s.x*cell+1.5,s.y*cell+1.5,cell-3,cell-3,6);sctx.fill();
  });
}
function snakeStop(){if(snakeTimer){clearInterval(snakeTimer);snakeTimer=null}}
function snakeStep(){
  snakeDir=snakeNext;
  const head={x:snake[0].x+snakeDir.x,y:snake[0].y+snakeDir.y};
  if(head.x<0||head.y<0||head.x>=18||head.y>=18||snake.some(s=>s.x===head.x&&s.y===head.y)){
    snakeStop();
    if(snakeScore>snakeBest){snakeBest=snakeScore;localStorage.setItem("kryzen-snake-best",snakeBest);$("#snakeBest").textContent=snakeBest}
    $("#snakeStart").textContent="Game Over! Skor "+snakeScore+" — Main Lagi";
    return;
  }
  snake.unshift(head);
  if(head.x===snakeFood.x&&head.y===snakeFood.y){
    snakeScore+=10;$("#snakeScore").textContent=snakeScore;
    do{snakeFood={x:Math.floor(Math.random()*18),y:Math.floor(Math.random()*18)}}
    while(snake.some(s=>s.x===snakeFood.x&&s.y===snakeFood.y));
  }else snake.pop();
  snakeDraw();
}
$("#snakeStart").onclick=()=>{
  snake=[{x:8,y:9},{x:7,y:9},{x:6,y:9}];
  snakeDir={x:1,y:0};snakeNext={x:1,y:0};snakeScore=0;
  $("#snakeScore").textContent=0;
  snakeFood={x:14,y:9};
  snakeDraw();snakeStop();
  snakeTimer=setInterval(snakeStep,150);
  $("#snakeStart").textContent="Ulang dari Awal";
};
const SNAKE_DIRS={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
function snakeTurn(name){
  const d=SNAKE_DIRS[name];
  if(d&&!(d.x===-snakeDir.x&&d.y===-snakeDir.y))snakeNext=d;
}
document.querySelectorAll("[data-dir]").forEach(b=>b.onclick=()=>snakeTurn(b.dataset.dir));
let touchX=0,touchY=0;
snakeCv.addEventListener("touchstart",e=>{touchX=e.touches[0].clientX;touchY=e.touches[0].clientY},{passive:true});
snakeCv.addEventListener("touchmove",e=>{
  e.preventDefault();
  const dx=e.touches[0].clientX-touchX,dy=e.touches[0].clientY-touchY;
  if(Math.abs(dx)<24&&Math.abs(dy)<24)return;
  snakeTurn(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"));
  touchX=e.touches[0].clientX;touchY=e.touches[0].clientY;
},{passive:false});
snake=[{x:8,y:9},{x:7,y:9},{x:6,y:9}];snakeDraw();
/* Tebak Kata */
const WORDS=[
  ["KUCING","Hewan peliharaan yang mengeong"],["MOTOR","Kendaraan roda dua"],["PISANG","Buah kuning melengkung"],
  ["SEKOLAH","Tempat belajar"],["HUJAN","Air turun dari langit"],["GUNUNG","Tanah tinggi menjulang"],
  ["PESAWAT","Kendaraan terbang"],["SUNGAI","Aliran air panjang"],["BINTANG","Bersinar di langit malam"],
  ["KOPI","Minuman hitam pahit"],["SEPAKBOLA","Olahraga paling populer"],["JAKARTA","Ibu kota Indonesia"],
  ["KELINCI","Hewan bertelinga panjang suka wortel"],["PELANGI","Warna-warni setelah hujan"],["BUKU","Dibaca untuk ilmu"],
];
let word="",wordGuessed=new Set(),wordLives=6,wordScore=0;
function wordRender(){
  $("#wordDisplay").textContent=word.split("").map(c=>wordGuessed.has(c)?c:"_").join("");
  $("#wordLives").textContent=wordLives;
  $("#wordScore").textContent=wordScore;
}
function wordStart(){
  const pick=WORDS[Math.floor(Math.random()*WORDS.length)];
  word=pick[0];wordGuessed=new Set();wordLives=6;
  $("#wordHint").innerHTML="Petunjuk: <b>"+esc(pick[1])+"</b> ("+word.length+" huruf)";
  $("#wordMsg").textContent="";
  const keys=$("#wordKeys");keys.innerHTML="";
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(ch=>{
    const b=document.createElement("button");
    b.className="btn";b.textContent=ch;b.style.cssText="padding:11px 0;width:42px;font-weight:800";
    b.onclick=()=>{
      b.disabled=true;b.style.opacity=.35;
      if(word.includes(ch)){
        wordGuessed.add(ch);
        if(word.split("").every(c=>wordGuessed.has(c))){
          wordScore+=wordLives*10;
          $("#wordMsg").innerHTML="🎉 Betul! Kata-nya <b>"+word+"</b>. Tekan Kata Baru untuk lanjut.";
        }
      }else{
        wordLives--;
        if(wordLives<=0)$("#wordMsg").innerHTML="😅 Kesempatan habis. Kata-nya <b>"+word+"</b>. Tekan Kata Baru untuk coba lagi.";
      }
      wordRender();
    };
    keys.appendChild(b);
  });
  wordRender();
}
$("#wordNew").onclick=wordStart;
wordStart();
/* Batu Gunting Kertas */
let rpsYou=0,rpsAi=0;
const RPS_ICON={batu:"✊",gunting:"✌️",kertas:"✋"};
const RPS_BEATS={batu:"gunting",gunting:"kertas",kertas:"batu"};
document.querySelectorAll("[data-rps]").forEach(b=>b.onclick=()=>{
  const you=b.dataset.rps;
  const ai=["batu","gunting","kertas"][Math.floor(Math.random()*3)];
  let msg;
  if(you===ai)msg="Seri! Sama-sama "+RPS_ICON[you];
  else if(RPS_BEATS[you]===ai){rpsYou++;msg="Kamu menang! "+RPS_ICON[you]+" mengalahkan "+RPS_ICON[ai]}
  else{rpsAi++;msg="AI menang. "+RPS_ICON[ai]+" mengalahkan "+RPS_ICON[you]}
  $("#rpsMsg").textContent=msg;
  $("#rpsYou").textContent=rpsYou;$("#rpsAi").textContent=rpsAi;
});

/* ---------- Translate ---------- */
const TR_LANGS=[["id","Indonesia"],["en","Inggris"],["ar","Arab"],["ja","Jepang"],["ko","Korea"],["zh-CN","Mandarin"],["ms","Melayu"],["es","Spanyol"],["fr","Prancis"],["de","Jerman"],["ru","Rusia"],["hi","Hindi"],["th","Thailand"],["vi","Vietnam"],["nl","Belanda"],["pt","Portugis"],["it","Italia"],["tr","Turki"],["auto","Deteksi Otomatis"]];
TR_LANGS.forEach(([code,name])=>{
  $("#trFrom").insertAdjacentHTML("beforeend",'<option value="'+code+'">'+name+'</option>');
  if(code!=="auto")$("#trTo").insertAdjacentHTML("beforeend",'<option value="'+code+'">'+name+'</option>');
});
$("#trFrom").value="id";$("#trTo").value="en";
$("#trSwap").onclick=()=>{
  if($("#trFrom").value==="auto")return;
  const t=$("#trFrom").value;$("#trFrom").value=$("#trTo").value;$("#trTo").value=t;
  const inp=$("#trInput");const out=$("#trOutputText");
  if(out)inp.value=out.textContent;
};
$("#trBtn").onclick=async()=>{
  const box=$("#trResult");
  const text=$("#trInput").value.trim();
  if(!text){box.innerHTML="<p class='sub'>Tulis teksnya dulu ya.</p>";return}
  box.innerHTML="<p class='sub'>Menerjemahkan…</p>";
  try{
    const url="https://translate.googleapis.com/translate_a/single?client=gtx&sl="+$("#trFrom").value+
      "&tl="+$("#trTo").value+"&dt=t&q="+encodeURIComponent(text);
    const r=await fetch(url);
    const d=await r.json();
    const result=(d[0]||[]).map(part=>part[0]).join("");
    if(!result)throw new Error("kosong");
    box.innerHTML='<label>Hasil Terjemahan</label>'+
      '<div id="trOutputText" style="padding:18px;border-radius:16px;background:var(--surface2);border:1px solid var(--line);font-size:18px;line-height:1.6;white-space:pre-wrap">'+esc(result)+'</div>'+
      '<div class="row" style="margin-top:12px;flex-wrap:wrap">'+
      '<button class="btn primary" id="trCopy">Salin Hasil</button>'+
      '<button class="btn" id="trSpeak">🔊 Dengarkan</button></div>';
    $("#trCopy").onclick=async()=>{
      try{await navigator.clipboard.writeText(result);toast("Hasil tersalin")}catch(e){toast("Gagal menyalin")}
    };
    $("#trSpeak").onclick=()=>{
      const u=new SpeechSynthesisUtterance(result);
      u.lang=$("#trTo").value==="zh-CN"?"zh-CN":$("#trTo").value;
      speechSynthesis.cancel();speechSynthesis.speak(u);
    };
  }catch(e){
    box.innerHTML="<p class='sub'>Gagal menerjemahkan. Cek koneksi lalu coba lagi ya.</p>";
  }
};

/* ---------- Nonton Anime ---------- */
async function loadAnime(q){
  const grid=$("#animeGrid"),msg=$("#animeMsg");
  msg.textContent="Memuat katalog anime…";
  try{
    const r=await fetch("/api/berita?source=anime"+(q?"&q="+encodeURIComponent(q):""));
    const d=await r.json();
    if(!r.ok||!d.ok)throw new Error(d.error||"Gagal memuat");
    animeLoaded=true;animeItems=d.items;
    $("#animeListTitle").textContent=q?("Hasil untuk “"+q+"”"):"Sedang Trending";
    grid.innerHTML=d.items.map((a,i)=>
      '<button class="animeCard" data-anime="'+i+'">'+
      (a.cover?'<img src="'+esc(a.cover)+'" alt="'+esc(a.title)+'" loading="lazy">':"")+
      '<div><b>'+esc(a.title)+'</b><span>⭐ '+esc(a.score)+' · '+esc(a.year)+' · '+esc(a.episodes)+' eps</span></div></button>'
    ).join("");
    msg.textContent=d.items.length?"":"Tidak ditemukan. Coba judul lain ya.";
    grid.querySelectorAll("[data-anime]").forEach(b=>b.onclick=()=>showAnime(animeItems[+b.dataset.anime]));
  }catch(e){msg.textContent=e.message}
}
function showAnime(a){
  const box=$("#animeDetail");
  box.innerHTML=
    (a.trailer
      ?'<div style="position:relative;padding-top:56.25%;border-radius:16px;overflow:hidden;background:#000"><iframe src="https://www.youtube-nocookie.com/embed/'+esc(a.trailer)+'?rel=0" title="Trailer '+esc(a.title)+'" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>'
      :(a.banner?'<img src="'+esc(a.banner)+'" alt="" style="width:100%;border-radius:16px">':""))+
    '<h3 style="margin:16px 0 6px;font-size:23px">'+esc(a.title)+'</h3>'+
    '<p class="sub">⭐ '+esc(a.score)+' · '+esc(a.year)+' · '+esc(a.episodes)+' episode · '+esc((a.genres||[]).join(", "))+'</p>'+
    (a.synopsis?'<p class="sub" style="margin-top:10px">'+esc(a.synopsis)+'</p>':"")+
    '<div class="row" style="margin-top:14px;flex-wrap:wrap">'+
    (a.links&&a.links.length
      ?a.links.map(l=>'<a class="btn primary" style="text-decoration:none" href="'+esc(l.url)+'" target="_blank" rel="noopener">▶ Nonton di '+esc(l.site)+'</a>').join("")
      :'<a class="btn primary" style="text-decoration:none" href="https://www.youtube.com/results?search_query='+encodeURIComponent(a.title+" Muse Asia")+'" target="_blank" rel="noopener">▶ Cari Episode Gratis Resmi</a>')+
    '<a class="btn" style="text-decoration:none" href="'+esc(a.siteUrl)+'" target="_blank" rel="noopener">Detail AniList</a>'+
    '</div>';
  box.scrollIntoView({behavior:"smooth",block:"start"});
}
$("#animeBtn").onclick=()=>loadAnime($("#animeQ").value.trim());
$("#animeQ").addEventListener("keydown",e=>{if(e.key==="Enter")$("#animeBtn").click()});

/* ---------- Netflix ---------- */
const NF_POPULAR=["Stranger Things","Wednesday","Squid Game","Money Heist","The Witcher","Bridgerton","Lupin","You","Cobra Kai","Outer Banks","Emily in Paris","The Night Agent"];
function nfCard(show,i){
  const img=show.image&&(show.image.medium||show.image.original);
  return '<button class="animeCard" data-nf="'+i+'">'+
    (img?'<img src="'+esc(img)+'" alt="'+esc(show.name)+'" loading="lazy">':"")+
    '<div><b>'+esc(show.name)+'</b><span>⭐ '+esc(show.rating&&show.rating.average?show.rating.average:"-")+
    ' · '+esc((show.premiered||"").slice(0,4)||"-")+'</span></div></button>';
}
async function nfSearch(q){
  const r=await fetch("https://api.tvmaze.com/search/shows?q="+encodeURIComponent(q));
  if(!r.ok)throw new Error("Katalog sedang tidak bisa diakses");
  const d=await r.json();
  return d.map(x=>x.show).filter(s=>s.image);
}
async function loadNetflix(q){
  const grid=$("#nfGrid"),msg=$("#nfMsg");
  msg.textContent="Memuat katalog…";
  try{
    let shows;
    if(q){
      shows=await nfSearch(q);
      shows.sort((a,b)=>((b.webChannel&&b.webChannel.name==="Netflix")?1:0)-((a.webChannel&&a.webChannel.name==="Netflix")?1:0));
      $("#nfListTitle").textContent="Hasil untuk “"+q+"”";
    }else{
      const results=await Promise.all(NF_POPULAR.map(t=>nfSearch(t).then(r=>r[0]).catch(()=>null)));
      shows=results.filter(Boolean);
      $("#nfListTitle").textContent="Populer di Netflix";
    }
    nfLoaded=true;nfItems=shows;
    grid.innerHTML=shows.map(nfCard).join("");
    msg.textContent=shows.length?"":"Tidak ditemukan. Coba judul lain ya.";
    grid.querySelectorAll("[data-nf]").forEach(b=>b.onclick=()=>showNetflix(nfItems[+b.dataset.nf]));
  }catch(e){msg.textContent=e.message}
}
function showNetflix(s){
  const box=$("#nfDetail");
  const img=s.image&&(s.image.original||s.image.medium);
  const summary=String(s.summary||"").replace(/<[^>]+>/g,"");
  const netflixUrl=(s.officialSite&&s.officialSite.includes("netflix.com"))
    ?s.officialSite
    :"https://www.netflix.com/search?q="+encodeURIComponent(s.name);
  box.innerHTML=
    (img?'<img src="'+esc(img)+'" alt="'+esc(s.name)+'" style="width:min(100%,340px);border-radius:16px;display:block;margin:0 auto">':"")+
    '<h3 style="margin:16px 0 6px;font-size:23px">'+esc(s.name)+'</h3>'+
    '<p class="sub">⭐ '+esc(s.rating&&s.rating.average?s.rating.average:"-")+' · '+esc((s.premiered||"").slice(0,4)||"-")+
    ' · '+esc((s.genres||[]).join(", "))+(s.webChannel?' · '+esc(s.webChannel.name):"")+'</p>'+
    (summary?'<p class="sub" style="margin-top:10px">'+esc(summary)+'</p>':"")+
    '<div class="row" style="margin-top:14px;flex-wrap:wrap">'+
    '<a class="btn" style="text-decoration:none;background:#e50914;color:#fff;border:0" href="'+esc(netflixUrl)+'" target="_blank" rel="noopener">▶ Tonton di Netflix</a>'+
    '<a class="btn" style="text-decoration:none" href="https://www.youtube.com/results?search_query='+encodeURIComponent(s.name+" official trailer Netflix")+'" target="_blank" rel="noopener">Lihat Trailer</a>'+
    '</div>';
  box.scrollIntoView({behavior:"smooth",block:"start"});
}
$("#nfBtn").onclick=()=>loadNetflix($("#nfQ").value.trim());
$("#nfQ").addEventListener("keydown",e=>{if(e.key==="Enter")$("#nfBtn").click()});

/* ---------- Dump Data Sekolah ---------- */
const SCH_API="https://api-data-sekolah-indonesia.vercel.app/api/sekolah";
let schCurrent=null;
async function schFetch(params){
  const r=await fetch(SCH_API+"?"+params+"&case=title");
  if(!r.ok)throw new Error("Server data sekolah error ("+r.status+")");
  return r.json();
}
$("#schBtn").onclick=async()=>{
  const q=$("#schQ").value.trim();
  const list=$("#schList"),msg=$("#schMsg");
  if(!q){msg.textContent="Isi nama sekolah atau NPSN dulu ya.";return}
  msg.textContent="Mencari data sekolah…";list.innerHTML="";
  try{
    if(/^\d{8}$/.test(q)){
      const d=await schFetch("npsn="+q);
      if(!d.satuanPendidikan)throw new Error("NPSN tidak ditemukan");
      showSchool(d.satuanPendidikan);
      msg.textContent="";
      return;
    }
    const d=await schFetch("keyword="+encodeURIComponent(q));
    const items=d.data||[];
    if(!items.length){msg.textContent="Tidak ditemukan. Coba kata kunci lain, misalnya nama sekolah + kota.";return}
    msg.textContent="Ditemukan "+(d.meta&&d.meta.total?d.meta.total:items.length)+" sekolah. Ketuk untuk data lengkap:";
    list.innerHTML=items.map((s,i)=>
      '<button class="gcTag" data-sch="'+i+'" style="width:100%;text-align:left;cursor:pointer;font:inherit;color:var(--text)">'+
      '<b>'+esc(s.nama)+'</b><span>'+esc(s.npsn)+'</span></button>'
    ).join("");
    list.querySelectorAll("[data-sch]").forEach(b=>b.onclick=async()=>{
      msg.textContent="Mengambil data lengkap…";
      try{
        const d2=await schFetch("npsn="+items[+b.dataset.sch].npsn);
        showSchool(d2.satuanPendidikan);
        msg.textContent="";
      }catch(e){msg.textContent=e.message}
    });
  }catch(e){msg.textContent=e.message}
};
$("#schQ").addEventListener("keydown",e=>{if(e.key==="Enter")$("#schBtn").click()});
function showSchool(s){
  schCurrent=s;
  const box=$("#schDetail");
  const rows=[
    ["NPSN",s.npsn],["Nama Sekolah",s.nama],["Jenjang",s.bentukPendidikan],
    ["Status",s.statusSatuanPendidikan],["Akreditasi",s.akreditasi||"-"],
    ["Alamat",[s.alamatJalan,s.namaDesa,s.namaKecamatan,s.namaKabupaten,s.namaProvinsi].filter(Boolean).join(", ")],
    ["Telepon",s.nomorTelepon||"-"],["Email",s.email||"-"],["Website",s.website||"-"],
    ["Kepala / Yayasan",s.namaYayasan||"-"],
    ["Tanggal Berdiri",(s.tanggalSkPendirian||"").slice(0,10)||"-"],
    ["Luas Tanah",s.luasTanahMilik?s.luasTanahMilik+" m²":"-"],
    ["Listrik / Internet",[s.sumberListrik,s.aksesInternet].filter(Boolean).join(" / ")||"-"],
    ["Koordinat",(s.lintang&&s.bujur)?s.lintang+", "+s.bujur:"-"],
  ];
  box.innerHTML='<p class="gcName">'+esc(s.nama)+'</p>'+
    '<div class="infoGrid" style="margin-top:14px">'+
    rows.map(([k,v])=>'<div class="infoItem"><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join("")+
    '</div>'+
    '<div class="row" style="margin-top:14px;flex-wrap:wrap">'+
    ((s.lintang&&s.bujur)?'<a class="btn primary" style="text-decoration:none" href="https://www.google.com/maps?q='+s.lintang+','+s.bujur+'" target="_blank" rel="noopener">Buka di Google Maps</a>':"")+
    '<button class="btn" id="schJson">Unduh JSON</button>'+
    '<button class="btn" id="schCsv">Unduh CSV</button>'+
    '<button class="btn" id="schCopy">Salin Data</button>'+
    '</div>';
  const download=(content,name,type)=>{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([content],{type}));
    a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  };
  $("#schJson").onclick=()=>download(JSON.stringify(s,null,2),"sekolah-"+s.npsn+".json","application/json");
  $("#schCsv").onclick=()=>{
    const keys=Object.keys(s);
    const csv=keys.join(",")+"\n"+keys.map(k=>'"'+String(s[k]??"").replace(/"/g,'""')+'"').join(",");
    download(csv,"sekolah-"+s.npsn+".csv","text/csv");
  };
  $("#schCopy").onclick=async()=>{
    try{await navigator.clipboard.writeText(rows.map(([k,v])=>k+": "+v).join("\n"));toast("Data sekolah tersalin")}
    catch(e){toast("Gagal menyalin")}
  };
  box.scrollIntoView({behavior:"smooth",block:"start"});
}

/* ---------- Premium: sapaan + terakhir dibuka ---------- */
(function(){
  const hour=new Date().getHours();
  const salam=hour<11?"Selamat pagi":hour<15?"Selamat siang":hour<19?"Selamat sore":"Selamat malam";
  const user=localStorage.getItem("kryzen-user");
  const g=$("#greeting");
  if(g)g.innerHTML=salam+(user?', <span>@'+esc(user)+'</span>':"")+" 👋";
  function renderRecent(){
    const wrap=$("#recentWrap");
    if(!wrap)return;
    let recent=[];
    try{recent=JSON.parse(localStorage.getItem("kryzen-recent")||"[]")}catch(e){}
    recent=recent.filter(t=>TAB_TITLES[t]&&t!=="home");
    if(!recent.length){wrap.innerHTML="";return}
    wrap.innerHTML="<h3>Terakhir Dibuka</h3><div class='recentChips'>"+
      recent.map(t=>"<button data-recent='"+t+"'>"+esc(TAB_TITLES[t])+"</button>").join("")+"</div>";
    wrap.querySelectorAll("[data-recent]").forEach(b=>b.onclick=()=>openTab(b.dataset.recent));
  }
  renderRecent();
  const origShowTab=showTab;
  showTab=function(name,push){
    origShowTab(name,push);
    if(name!=="home"&&TAB_TITLES[name]){
      let recent=[];
      try{recent=JSON.parse(localStorage.getItem("kryzen-recent")||"[]")}catch(e){}
      recent=[name,...recent.filter(t=>t!==name)].slice(0,6);
      localStorage.setItem("kryzen-recent",JSON.stringify(recent));
    }
    if(name==="home")renderRecent();
  };
})();

/* ---------- Jam live ---------- */
(function(){
  const el=$("#liveClock");
  if(!el)return;
  const days=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
  const months=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  function tick(){
    const d=new Date();
    const pad=n=>String(n).padStart(2,"0");
    el.innerHTML=pad(d.getHours())+":"+pad(d.getMinutes())+":"+pad(d.getSeconds())+
      "<small>"+days[d.getDay()]+", "+d.getDate()+" "+months[d.getMonth()]+" "+d.getFullYear()+"</small>";
  }
  tick();
  setInterval(tick,1000);
})();

/* ---------- Block Blast ---------- */
(function(){
  const COLORS=["#f472b6","#a78bfa","#38bdf8","#34d399","#fbbf24","#fb7185","#818cf8","#2dd4bf"];
  const SHAPES=[
    [[0,0]],[[0,0],[0,1]],[[0,0],[1,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[2,0]],
    [[0,0],[0,1],[0,2],[0,3]],[[0,0],[1,0],[2,0],[3,0]],
    [[0,0],[0,1],[1,0],[1,1]],
    [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]],
    [[0,0],[1,0],[1,1]],[[0,1],[1,0],[1,1]],[[0,0],[0,1],[1,1]],[[0,0],[0,1],[1,0]],
    [[0,0],[0,1],[0,2],[1,1]],[[0,1],[1,0],[1,1],[1,2]],[[0,0],[1,0],[1,1],[2,0]],[[0,1],[1,0],[1,1],[2,1]],
    [[0,0],[0,1],[1,1],[1,2]],[[0,1],[0,2],[1,0],[1,1]],[[0,0],[1,0],[1,1],[2,1]],[[0,1],[1,0],[1,1],[2,0]],
    [[0,0],[0,1],[0,2],[1,0]],[[0,0],[0,1],[0,2],[1,2]],[[0,0],[1,0],[2,0],[2,1]],[[0,1],[1,1],[2,0],[2,1]],
    [[0,0],[0,1],[0,2],[0,3],[0,4]],[[0,0],[1,0],[2,0],[3,0],[4,0]],
    [[0,0],[0,1],[1,0],[1,1],[2,0],[2,1]],[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]],
  ];
  let board,pieces,score,combo,selected,over;
  const boardEl=$("#blastBoard"),trayEl=$("#blastTray");
  if(!boardEl)return;
  const best=()=>+(localStorage.getItem("kryzen-blast-best")||0);
  function newGame(){
    board=Array.from({length:8},()=>Array(8).fill(null));
    score=0;combo=0;selected=-1;over=false;
    deal();render();
    $("#blastMsg").textContent="Seret balok ke papan (atau ketuk balok lalu ketuk kotaknya). Penuhi satu baris atau kolom untuk meledakkannya!";
  }
  function deal(){
    pieces=[0,1,2].map(()=>({
      cells:SHAPES[Math.floor(Math.random()*SHAPES.length)],
      color:COLORS[Math.floor(Math.random()*COLORS.length)],
      used:false
    }));
  }
  function canPlace(piece,r,c){
    return piece.cells.every(([dr,dc])=>{
      const rr=r+dr,cc=c+dc;
      return rr>=0&&rr<8&&cc>=0&&cc<8&&!board[rr][cc];
    });
  }
  function anyMove(){
    return pieces.some(p=>!p.used&&board.some((row,r)=>row.some((_,c)=>canPlace(p,r,c))));
  }
  function render(ghost){
    boardEl.innerHTML="";
    for(let r=0;r<8;r++)for(let c=0;c<8;c++){
      const d=document.createElement("div");
      d.className="blastCell"+(board[r][c]?" filled":"");
      if(board[r][c])d.style.background=board[r][c];
      d.dataset.r=r;d.dataset.c=c;
      if(ghost&&ghost.cells.some(([dr,dc])=>ghost.r+dr===r&&ghost.c+dc===c))
        d.classList.add(ghost.ok?"ghostOk":"ghostBad");
      d.onclick=()=>{if(selected>=0)tryPlace(selected,r,c)};
      boardEl.appendChild(d);
    }
    trayEl.innerHTML="";
    pieces.forEach((p,i)=>{
      const maxR=Math.max(...p.cells.map(x=>x[0]))+1;
      const maxC=Math.max(...p.cells.map(x=>x[1]))+1;
      const el=document.createElement("div");
      el.className="blastPiece"+(p.used?" used":"")+(selected===i?" selected":"");
      el.style.gridTemplateColumns="repeat("+maxC+",20px)";
      for(let r=0;r<maxR;r++)for(let c=0;c<maxC;c++){
        const b=document.createElement("div");
        if(p.cells.some(([dr,dc])=>dr===r&&dc===c)){b.className="blastBlock";b.style.background=p.color}
        el.appendChild(b);
      }
      el.addEventListener("pointerdown",e=>startDrag(e,i));
      trayEl.appendChild(el);
    });
    $("#blastScore").textContent=score;
    $("#blastBest").textContent=Math.max(best(),score);
    $("#blastCombo").textContent=combo>1?"🔥 Combo x"+combo:"";
  }
  function tryPlace(i,r,c){
    const p=pieces[i];
    if(over||!p||p.used)return false;
    if(!canPlace(p,r,c)){
      $("#blastMsg").textContent="Baloknya nggak muat di situ, coba posisi lain.";
      render();return false;
    }
    p.cells.forEach(([dr,dc])=>board[r+dr][c+dc]=p.color);
    p.used=true;selected=-1;
    score+=p.cells.length;
    const fullRows=[],fullCols=[];
    for(let rr=0;rr<8;rr++)if(board[rr].every(v=>v))fullRows.push(rr);
    for(let cc=0;cc<8;cc++)if(board.every(row=>row[cc]))fullCols.push(cc);
    const lines=fullRows.length+fullCols.length;
    if(lines){
      combo++;
      fullRows.forEach(rr=>board[rr]=Array(8).fill(null));
      fullCols.forEach(cc=>board.forEach(row=>row[cc]=null));
      const bonus=lines*10+(lines>1?(lines-1)*20:0)+(combo>1?(combo-1)*10:0);
      score+=bonus;
      $("#blastMsg").textContent="💥 "+lines+" garis meledak! +"+bonus+" poin"+(combo>1?" (combo x"+combo+")":"");
    }else combo=0;
    if(pieces.every(x=>x.used))deal();
    if(score>best())localStorage.setItem("kryzen-blast-best",score);
    render();
    if(!anyMove()){
      over=true;
      $("#blastMsg").innerHTML="Game over! Skor akhir <b>"+score+"</b>"+(score>=best()&&score>0?" — rekor baru! 🏆":"")+" Tekan Game Baru untuk main lagi.";
    }
    return true;
  }
  function cellFromPoint(x,y){
    const rect=boardEl.getBoundingClientRect();
    const pad=8,gap=4;
    const cell=(rect.width-pad*2-gap*7)/8;
    const c=Math.floor((x-rect.left-pad)/(cell+gap));
    const r=Math.floor((y-rect.top-pad)/(cell+gap));
    return {r,c,cell};
  }
  function startDrag(e,i){
    if(over||pieces[i].used)return;
    e.preventDefault();
    const p=pieces[i];
    const maxR=Math.max(...p.cells.map(x=>x[0]))+1;
    const maxC=Math.max(...p.cells.map(x=>x[1]))+1;
    let dragEl=null,moved=false;
    const startX=e.clientX,startY=e.clientY;
    function move(ev){
      if(!moved&&Math.hypot(ev.clientX-startX,ev.clientY-startY)<8)return;
      if(!dragEl){
        moved=true;selected=-1;
        const {cell}=cellFromPoint(ev.clientX,ev.clientY);
        dragEl=document.createElement("div");
        dragEl.className="blastDrag";
        dragEl.style.gridTemplateColumns="repeat("+maxC+","+cell+"px)";
        dragEl.dataset.cell=cell;
        for(let r=0;r<maxR;r++)for(let c=0;c<maxC;c++){
          const b=document.createElement("div");
          if(p.cells.some(([dr,dc])=>dr===r&&dc===c)){
            b.style.width=cell+"px";b.style.height=cell+"px";
            b.style.borderRadius="6px";b.style.background=p.color;
            b.style.boxShadow="inset 0 -3px 0 rgba(0,0,0,.28),inset 0 2px 0 rgba(255,255,255,.25)";
          }
          dragEl.appendChild(b);
        }
        document.body.appendChild(dragEl);
      }
      const cell=+dragEl.dataset.cell;
      dragEl.style.left=(ev.clientX-cell/2)+"px";
      dragEl.style.top=(ev.clientY-cell*1.6)+"px";
      const pos=cellFromPoint(ev.clientX,ev.clientY-cell*1.1);
      render({cells:p.cells,r:pos.r,c:pos.c,ok:canPlace(p,pos.r,pos.c)});
    }
    function up(ev){
      document.removeEventListener("pointermove",move);
      document.removeEventListener("pointerup",up);
      if(dragEl)dragEl.remove();
      if(!moved){
        selected=selected===i?-1:i;
        render();
        if(selected>=0)$("#blastMsg").textContent="Balok dipilih. Ketuk kotak di papan untuk menaruhnya.";
        return;
      }
      const {cell}=cellFromPoint(ev.clientX,ev.clientY);
      const pos=cellFromPoint(ev.clientX,ev.clientY-cell*1.1);
      if(!tryPlace(i,pos.r,pos.c))render();
    }
    document.addEventListener("pointermove",move);
    document.addEventListener("pointerup",up);
  }
  $("#blastNew").onclick=newGame;
  newGame();
})();

/* ---------- Harga Emas & Crypto ---------- */
const rp=n=>"Rp"+Math.round(n).toLocaleString("id-ID");
async function loadEmas(){
  const grid=$("#emasGrid"),msg=$("#emasMsg");
  if(!grid)return;
  msg.textContent="Memuat harga live…";
  try{
    const [cryptoRes,goldRes]=await Promise.all([
      fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether,solana&vs_currencies=idr&include_24hr_change=true"),
      fetch("https://api.gold-api.com/price/XAU")
    ]);
    const c=await cryptoRes.json(),g=await goldRes.json();
    const usdIdr=c.tether.idr;
    const goldGram=g.price*usdIdr/31.1035;
    const item=(name,price,change,sub)=>
      '<div class="infoItem"><small>'+esc(name)+'</small><b>'+esc(price)+'</b>'+
      '<span style="display:block;font-size:13px;color:'+(change>=0?"#3ddc97":"#f87171")+'">'+
      (change===null?esc(sub):(change>=0?"▲ ":"▼ ")+Math.abs(change).toFixed(2)+"% (24 jam)")+'</span></div>';
    grid.innerHTML=
      item("Emas per Gram",rp(goldGram),null,"Harga dunia XAU")+
      item("Emas per Troy Ons","$"+Number(g.price).toLocaleString("en-US",{maximumFractionDigits:0}),null,"XAU/USD live")+
      item("Bitcoin (BTC)",rp(c.bitcoin.idr),c.bitcoin.idr_24h_change)+
      item("Ethereum (ETH)",rp(c.ethereum.idr),c.ethereum.idr_24h_change)+
      item("Solana (SOL)",rp(c.solana.idr),c.solana.idr_24h_change)+
      item("USDT / Dolar",rp(c.tether.idr),c.tether.idr_24h_change);
    msg.textContent="Terakhir diperbarui "+new Date().toLocaleTimeString("id-ID")+". Harga emas batangan Antam di toko bisa berbeda karena biaya cetak dan margin.";
  }catch(e){msg.textContent="Gagal memuat harga, periksa koneksi lalu tekan Perbarui Harga."}
}
$("#emasRefresh").onclick=loadEmas;

/* ---------- Pembuat CV ---------- */
function cvHTML(){
  const v=id=>esc($("#"+id).value.trim());
  const lines=id=>$("#"+id).value.split("\n").map(s=>s.trim()).filter(Boolean);
  const skills=$("#cvSkills").value.split(",").map(s=>s.trim()).filter(Boolean);
  return '<h1 style="margin:0;font-size:28px">'+(v("cvName")||"Nama Kamu")+'</h1>'+
    '<p style="margin:2px 0;color:#555;font-weight:700">'+(v("cvRole")||"Posisi")+'</p>'+
    '<p style="margin:0;color:#555;font-size:14px">'+[v("cvEmail"),v("cvPhone"),v("cvCity")].filter(Boolean).join(" · ")+'</p>'+
    (v("cvAbout")?'<h3 style="margin:20px 0 6px;border-bottom:2px solid #8b5cf6;padding-bottom:4px">Tentang Saya</h3><p style="margin:0">'+v("cvAbout")+'</p>':"")+
    (lines("cvExp").length?'<h3 style="margin:20px 0 6px;border-bottom:2px solid #8b5cf6;padding-bottom:4px">Pengalaman Kerja</h3><ul style="margin:0;padding-left:20px">'+lines("cvExp").map(x=>"<li>"+esc(x)+"</li>").join("")+"</ul>":"")+
    (lines("cvEdu").length?'<h3 style="margin:20px 0 6px;border-bottom:2px solid #8b5cf6;padding-bottom:4px">Pendidikan</h3><ul style="margin:0;padding-left:20px">'+lines("cvEdu").map(x=>"<li>"+esc(x)+"</li>").join("")+"</ul>":"")+
    (skills.length?'<h3 style="margin:20px 0 6px;border-bottom:2px solid #8b5cf6;padding-bottom:4px">Keahlian</h3><p style="margin:0">'+skills.map(esc).join(" · ")+"</p>":"");
}
function renderCV(){$("#cvPreview").innerHTML=cvHTML()}
["cvName","cvRole","cvEmail","cvPhone","cvCity","cvAbout","cvExp","cvEdu","cvSkills"].forEach(id=>{
  $("#"+id).addEventListener("input",renderCV);
});
renderCV();
$("#cvDownload").onclick=()=>{
  const doc="<!DOCTYPE html><html lang='id'><head><meta charset='UTF-8'><title>CV "+esc($("#cvName").value||"")+"</title></head>"+
    "<body style='font-family:Arial,sans-serif;max-width:760px;margin:40px auto;padding:0 24px;color:#111;line-height:1.6'>"+cvHTML()+"</body></html>";
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([doc],{type:"text/html"}));
  a.download="CV-"+($("#cvName").value.trim()||"KRYZEN").replace(/\s+/g,"-")+".html";
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast("CV terunduh 📄");
};
$("#cvPrint").onclick=()=>{
  const w=window.open("","_blank");
  w.document.write("<!DOCTYPE html><html><head><title>CV</title></head><body style='font-family:Arial,sans-serif;max-width:760px;margin:40px auto;padding:0 24px;color:#111;line-height:1.6'>"+cvHTML()+"</body></html>");
  w.document.close();w.focus();setTimeout(()=>w.print(),350);
};

/* ---------- Kalkulator Cicilan ---------- */
$("#loanBtn").onclick=()=>{
  const price=+$("#loanPrice").value||0,dp=+$("#loanDp").value||0;
  const rate=(+$("#loanRate").value||0)/100/12,months=Math.max(1,+$("#loanMonths").value||0);
  const principal=Math.max(0,price-dp);
  if(!price||!months){toast("Isi harga dan tenor dulu");return}
  const monthly=rate>0?principal*rate/(1-Math.pow(1+rate,-months)):principal/months;
  const total=monthly*months,interest=total-principal;
  const item=(k,val)=>'<div class="infoItem"><small>'+k+'</small><b>'+val+'</b></div>';
  $("#loanResult").innerHTML=
    item("Cicilan per Bulan",rp(monthly))+
    item("Jumlah Pinjaman",rp(principal))+
    item("Total Bunga",rp(interest))+
    item("Total Bayar",rp(total+dp))+
    item("Tenor",months+" bulan")+
    item("Uang Muka",rp(dp));
};

/* ---------- Web to ZIP ---------- */
let zipLib=null;
function loadZipLib(){
  if(zipLib)return zipLib;
  zipLib=new Promise((resolve,reject)=>{
    const s=document.createElement("script");
    s.src="https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js";
    s.onload=resolve;s.onerror=reject;
    document.head.appendChild(s);
  });
  return zipLib;
}
$("#zipBtn").onclick=async()=>{
  const raw=$("#zipUrl").value.trim();
  const msg=$("#zipMsg"),btn=$("#zipBtn");
  if(!raw){msg.textContent="Tempel link website dulu ya.";return}
  let base;
  try{base=new URL(/^https?:\/\//i.test(raw)?raw:"https://"+raw)}
  catch(e){msg.textContent="Link tidak valid.";return}
  btn.disabled=true;btn.textContent="Mengambil website…";
  try{
    await loadZipLib();
    const fetchWeb=async url=>{
      const r=await fetch("/api/media?mode=web&url="+encodeURIComponent(url));
      if(!r.ok)throw new Error("HTTP "+r.status);
      return r;
    };
    const html=await (await fetchWeb(base.href)).text();
    const zip=new JSZip();
    const doc=new DOMParser().parseFromString(html,"text/html");
    const assets=new Map();
    doc.querySelectorAll("link[href],script[src],img[src]").forEach(el=>{
      const attr=el.tagName==="LINK"?"href":"src";
      const val=el.getAttribute(attr);
      if(!val||val.startsWith("data:")||val.startsWith("#"))return;
      try{
        const abs=new URL(val,base.href);
        if(abs.origin!==base.origin)return;
        const name=abs.pathname.replace(/^\//,"")||"index.html";
        if(!assets.has(abs.href))assets.set(abs.href,name);
        el.setAttribute(attr,name);
      }catch(e){}
    });
    zip.file("index.html","<!DOCTYPE html>\n"+doc.documentElement.outerHTML);
    let done=0;
    for(const [url,name] of assets){
      if(done>=40)break;
      msg.textContent="Mengambil aset "+(done+1)+"/"+Math.min(assets.size,40)+"…";
      try{
        const buf=await (await fetchWeb(url)).arrayBuffer();
        zip.file(name,buf);done++;
      }catch(e){}
    }
    msg.textContent="Membungkus ZIP…";
    const blob=await zip.generateAsync({type:"blob",compression:"DEFLATE"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download=base.hostname.replace(/^www\./,"")+".zip";
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    msg.textContent="Selesai! ZIP berisi index.html + "+done+" aset ("+Math.round(blob.size/1024)+" KB). Website yang butuh login/server tidak bisa dibungkus utuh.";
  }catch(e){
    msg.textContent="Gagal mengambil website itu. Pastikan link-nya publik dan bisa dibuka tanpa login.";
  }
  btn.disabled=false;btn.textContent="Buat ZIP Website";
};
