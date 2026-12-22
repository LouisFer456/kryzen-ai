"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let toastTimer;
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),3200)}
function esc(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

/* ---------- Tabs ---------- */
// Splash welcome: tampil sekali per sesi, ketuk untuk skip
(function(){
  const splash=$("#splash"); if(!splash) return;
  const hide=()=>{splash.classList.add("hide"); setTimeout(()=>splash.remove(),650)};
  if(sessionStorage.getItem("kryzenWelcome")){splash.remove(); return}
  sessionStorage.setItem("kryzenWelcome","1");
  splash.addEventListener("click",hide);
  setTimeout(hide,2400);
})();
let bmkgLoaded=false;
const TAB_TITLES={home:"Beranda",studio:"Studio Foto",chat:"Chat AI",generate:"Create Foto",video:"Create Video",osint:"OSINT QRIS",tools:"Tools AI",downloader:"Downloader",tourl:"ToURL",music:"Musik & Spotify",plat:"Cek Plat",bmkg:"BMKG",gps:"GPS",phishing:"Cek Phishing",gallery:"Galeri",wahd:"Story HD WA",developer:"Developer"};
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
else addMsg("ai","Halo! Aku KRYZEN AI ✨ Tanya apa saja — ide konten, bantuan coding, strategi bisnis, atau sekadar ngobrol. Mau mulai dari mana?");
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
$("#chatFile").onchange=()=>{
  const file=$("#chatFile").files[0];if(!file)return;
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
async function sendChat(){
  const input=$("#chatInput");let text=input.value.trim();
  if(!text&&!chatImage)return;
  if(!text)text="Jelaskan foto ini secara detail.";
  const image=chatImage;
  input.value="";chatImage=null;$("#chatFile").value="";$("#attachPreview").style.display="none";
  addMsg("user",text,"",image);
  chatHistory.push({role:"user",content:text});
  const payloadMessages=chatHistory.slice(-12).map((m,i,arr)=>
    image&&i===arr.length-1?{...m,image}:m);
  const typing=addMsg("ai",image?"KRYZEN AI sedang membaca fotomu… 👀":"KRYZEN AI sedang berpikir… 💭");$("#sendBtn").disabled=true;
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

/* ---------- Buat Gambar ---------- */
function seededRand(seed){let h=2166136261;for(const ch of seed){h^=ch.codePointAt(0);h=Math.imul(h,16777619)}
  return()=>{h=Math.imul(h^h>>>15,2246822519);h^=h>>>13;return(h>>>0)/4294967296}}
function proceduralArt(prompt,style,orient){
  const sizes={square:[1024,1024],landscape:[1536,1024],portrait:[1024,1536]};
  const[w,h]=sizes[orient]||sizes.square,cv=$("#genCanvas");cv.width=w;cv.height=h;
  const ctx=cv.getContext("2d"),rand=seededRand(prompt+style);
  const palettes={"Sinematik":["#0f0c29","#302b63","#f59e0b"],"Anime":["#1e1b4b","#7c3aed","#f9a8d4"],
    "Fotorealistik":["#082f49","#0ea5e9","#fef3c7"],"Cyberpunk Neon":["#0a0018","#7c3aed","#22d3ee"],
    "Cat Air":["#312e81","#a78bfa","#fbcfe8"],"3D Render":["#111827","#6366f1","#34d399"]};
  const[a,b,c]=palettes[style]||palettes.Sinematik;
  const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,a);g.addColorStop(.6,b);g.addColorStop(1,a);
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  for(let i=0;i<160;i++){ctx.fillStyle=`rgba(255,255,255,${rand()*.85+.1})`;
    ctx.beginPath();ctx.arc(rand()*w,rand()*h*.75,rand()*2.4+.4,0,7);ctx.fill()}
  const sunX=w*(.3+rand()*.4),sunY=h*(.28+rand()*.2),sunR=Math.min(w,h)*(.13+rand()*.08);
  const sg=ctx.createRadialGradient(sunX,sunY,0,sunX,sunY,sunR*2.6);
  sg.addColorStop(0,c);sg.addColorStop(.35,c+"cc");sg.addColorStop(1,"transparent");
  ctx.fillStyle=sg;ctx.beginPath();ctx.arc(sunX,sunY,sunR*2.6,0,7);ctx.fill();
  ctx.fillStyle=c;ctx.beginPath();ctx.arc(sunX,sunY,sunR,0,7);ctx.fill();
  for(let layer=0;layer<4;layer++){
    ctx.fillStyle=`rgba(5,3,20,${.35+layer*.18})`;ctx.beginPath();ctx.moveTo(0,h);
    const base=h*(.55+layer*.11);
    for(let x=0;x<=w;x+=w/24)ctx.lineTo(x,base-Math.abs(Math.sin(x/w*6+layer*2+rand()*2))*h*.14-rand()*h*.03);
    ctx.lineTo(w,h);ctx.closePath();ctx.fill();
  }
  ctx.strokeStyle=c+"55";ctx.lineWidth=2;
  for(let i=0;i<7;i++){ctx.beginPath();ctx.arc(sunX,sunY,sunR*(1.25+i*.22),rand()*3,rand()*3+2.4);ctx.stroke()}
  ctx.textAlign="center";ctx.fillStyle="rgba(255,255,255,.92)";ctx.font=`900 ${Math.round(w*.045)}px system-ui`;
  ctx.fillText("KRYZEN AI",w/2,h-w*.045);
  $("#genInfo").textContent=`⚠️ Server gambar AI sedang sibuk, ini karya cadangan (bukan hasil promptmu). Tekan Create Foto lagi untuk mencoba ulang: “${prompt}”`;
}
$("#genBtn").onclick=async()=>{
  const prompt=$("#genPrompt").value.trim();
  if(!prompt){toast("Tulis deskripsi gambarnya dulu ya ✨");return}
  const style=$("#genStyle").value,orient=$("#genOrient").value,btn=$("#genBtn");
  btn.disabled=true;btn.textContent="⏳ AI sedang membuat foto sesuai promptmu…";
  try{
    const r=await fetch("/api/generate",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({prompt,style,orientation:orient})});
    const d=await r.json();
    if(d.image){
      const img=new Image();img.crossOrigin="anonymous";
      img.onload=()=>{const cv=$("#genCanvas");cv.width=img.naturalWidth;cv.height=img.naturalHeight;
        cv.getContext("2d").drawImage(img,0,0);$("#genInfo").textContent="✅ Foto AI sesuai promptmu: “"+prompt+"” ("+style+")";toast("Foto AI selesai ✨")};
      img.onerror=()=>proceduralArt(prompt,style,orient);
      img.src=d.image;
    }else{proceduralArt(prompt,style,orient);toast("Gambar selesai ✨ (mode demo)")}
  }catch{proceduralArt(prompt,style,orient);toast("Gambar selesai ✨ (mode lokal)")}
  btn.disabled=false;btn.textContent="✨ Create Foto";
};
$("#genDownload").onclick=()=>download($("#genCanvas"),"kryzen-ai-gambar.png","image/png");
$("#genSave").onclick=()=>{const cv=$("#genCanvas"),t=document.createElement("canvas");
  const s=Math.min(1,1000/Math.max(cv.width,cv.height));t.width=cv.width*s;t.height=cv.height*s;
  t.getContext("2d").drawImage(cv,0,0,t.width,t.height);
  saveToGallery(t.toDataURL("image/jpeg",.88),"Gambar AI: "+($("#genPrompt").value.trim().slice(0,48)||"KRYZEN AI"))};
$("#genEdit").onclick=()=>{loadImage($("#genCanvas").toDataURL("image/png"),"Gambar dimuat ke Studio — siap diedit 🎨");openTab("studio")};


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

/* Gambar contoh awal di kanvas generate */
proceduralArt("kristal ungu cyan premium di langit malam","Cyberpunk Neon","square");
$("#genInfo").textContent="Contoh karya KRYZEN AI — tulis deskripsimu lalu tekan Buat Gambar.";
draw();

/* ---------- Create Foto: perbagus prompt pakai AI ---------- */
$("#genEnhance").onclick=async()=>{
  const inp=$("#genPrompt"), q=inp.value.trim();
  if(!q){toast("Tulis dulu deskripsi fotonya ✍️");return}
  const btn=$("#genEnhance"); btn.disabled=true; btn.textContent="🪄 Memperbagus…";
  try{
    const r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({mode:"Kreatif",messages:[{role:"user",content:"Perbagus prompt gambar AI berikut jadi satu paragraf deskripsi visual yang detail dan sinematik dalam Bahasa Indonesia, tanpa penjelasan tambahan, langsung promptnya saja: "+q}]})});
    const d=await r.json();
    if(d.reply){inp.value=d.reply.replace(/\*\*/g,"").trim();toast("Prompt diperbagus AI ✨")}
  }catch{toast("Gagal menghubungi AI, coba lagi ya")}
  btn.disabled=false; btn.textContent="🪄 Perbagus Prompt pakai AI";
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

/* ---------- Create Video ---------- */
const vid={img:null,url:null,anim:null};
const vidCanvas=$("#vidCanvas"),vctx=vidCanvas.getContext("2d");
const vidDrop=$("#vidDrop"),vidFile=$("#vidFile");
vidDrop.onclick=()=>vidFile.click();
vidDrop.ondragover=e=>{e.preventDefault();vidDrop.classList.add("over")};
vidDrop.ondragleave=()=>vidDrop.classList.remove("over");
vidDrop.ondrop=e=>{e.preventDefault();vidDrop.classList.remove("over");if(e.dataTransfer.files[0])loadVidImage(e.dataTransfer.files[0])};
vidFile.onchange=()=>{if(vidFile.files[0])loadVidImage(vidFile.files[0])};
function loadVidImage(file){
  const img=new Image();
  img.onload=()=>{vid.img=img;vid.fromUpload=true;toast("Foto video dimuat 🎬");drawVidFrame(0)};
  img.src=URL.createObjectURL(file);
}
function vidSize(){
  const r=$("#vidRatio").value;
  return r==="landscape"?[1280,720]:r==="square"?[960,960]:[720,1280];
}
function drawVidFrame(t){ // t 0..1
  const [W,H]=vidSize();
  if(vidCanvas.width!==W||vidCanvas.height!==H){vidCanvas.width=W;vidCanvas.height=H}
  const effect=$("#vidEffect").value;
  const prompt=($("#vidPrompt")?$("#vidPrompt").value:"").trim();
  if(!vid.img) drawScene(W,H,t,prompt||"galaksi ungu neon bintang");
  else { const g=vctx.createLinearGradient(0,0,W,H);
    g.addColorStop(0,"#17102e");g.addColorStop(.55,"#0b0b14");g.addColorStop(1,"#06202b");
    vctx.fillStyle=g;vctx.fillRect(0,0,W,H); }
  // orbs glow
  const pulse=effect==="glow"?0.75+0.25*Math.sin(t*Math.PI*4):1;
  [[W*.82,H*.12,240*pulse,"rgba(124,92,255,.5)"],[W*.1,H*.9,200*pulse,"rgba(56,225,255,.35)"]].forEach(([x,y,r,c])=>{
    const rg=vctx.createRadialGradient(x,y,0,x,y,r);rg.addColorStop(0,c);rg.addColorStop(1,"transparent");
    vctx.fillStyle=rg;vctx.beginPath();vctx.arc(x,y,r,0,7);vctx.fill();
  });
  if(vid.img){
    const scaleBase=Math.max(W/vid.img.width,H/vid.img.height);
    let scale=scaleBase,dx=0,dy=0;
    if(effect==="zoomin")scale=scaleBase*(1+0.28*t);
    else if(effect==="zoomout")scale=scaleBase*(1.28-0.28*t);
    else if(effect==="pan"){scale=scaleBase*1.18;dx=(0.5-t)*W*0.14}
    else scale=scaleBase*(1.05+0.04*Math.sin(t*Math.PI*2));
    const w=vid.img.width*scale,hh=vid.img.height*scale;
    vctx.save();
    vctx.globalAlpha=0.96;
    vctx.drawImage(vid.img,(W-w)/2+dx,(H-hh)/2+dy,w,hh);
    vctx.restore();
    const shade=vctx.createLinearGradient(0,H*.55,0,H);
    shade.addColorStop(0,"transparent");shade.addColorStop(1,"rgba(0,0,0,.72)");
    vctx.fillStyle=shade;vctx.fillRect(0,0,W,H);
    if(prompt)drawOverlay(W,H,t,prompt);
  }
  const text=($("#vidText").value||"").trim()||(prompt?prompt.split(/[,.]/)[0].slice(0,42):"KRYZEN AI");
  const appear=Math.min(1,t*3);
  vctx.save();
  vctx.globalAlpha=appear;
  vctx.textAlign="center";
  vctx.fillStyle="#fff";
  vctx.shadowColor="rgba(124,92,255,.9)";vctx.shadowBlur=26;
  const fs=Math.round(W*0.062);
  vctx.font="800 "+fs+"px Sora, Inter, sans-serif";
  const words=text.split(" ");let lines=[],line="";
  words.forEach(w=>{if((line+" "+w).trim().length>22){lines.push(line.trim());line=w}else line+=" "+w});
  if(line.trim())lines.push(line.trim());
  lines.slice(0,3).forEach((ln,i)=>vctx.fillText(ln,W/2,H*0.82+i*fs*1.25+(1-appear)*30));
  vctx.shadowBlur=0;
  vctx.font="600 "+Math.round(W*0.026)+"px Inter, sans-serif";
  vctx.fillStyle="rgba(255,255,255,.75)";
  vctx.fillText("MADE WITH KRYZEN AI · @kryzensz/LouisOffc",W/2,H*0.955);
  vctx.restore();
}
async function playVidPreview(){ await ensureVidImage();
  cancelAnimationFrame(vid.anim);
  const dur=Number($("#vidDur").value)*1000,start=performance.now();
  const step=now=>{const t=Math.min(1,(now-start)/dur);drawVidFrame(t);
    if(t<1)vid.anim=requestAnimationFrame(step)};
  vid.anim=requestAnimationFrame(step);
}
$("#vidPreviewBtn").onclick=playVidPreview;
$("#vidRatio").onchange=()=>drawVidFrame(0);
$("#vidEffect").onchange=()=>drawVidFrame(0);
drawVidFrame(0);
$("#vidRecordBtn").onclick=async()=>{
  const btn=$("#vidRecordBtn"),info=$("#vidInfo"),bar=$("#vidProgress");
  if(!("MediaRecorder" in window)||!vidCanvas.captureStream){
    info.textContent="Browser ini belum mendukung perekaman video. Coba Chrome/Edge terbaru ya.";return;
  }
  btn.disabled=true;await ensureVidImage();bar.style.display="block";
  const dur=Number($("#vidDur").value);
  info.textContent="Merekam video "+dur+" detik… jangan pindah tab ya 🎬";
  const stream=vidCanvas.captureStream(30);
  const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm","video/mp4"]
    .find(m=>{try{return MediaRecorder.isTypeSupported(m)}catch{return false}}) || "";
  const rec=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:8000000}:undefined);
  const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const done=new Promise(res=>rec.onstop=res);
  rec.start(200);
  const start=performance.now();
  await new Promise(res=>{
    const step=now=>{const t=Math.min(1,(now-start)/(dur*1000));drawVidFrame(t);
      bar.firstElementChild.style.width=(t*100)+"%";
      if(t<1)requestAnimationFrame(step);else res()};
    requestAnimationFrame(step);
  });
  rec.stop();await done;
  const type=mime.split(";")[0]||"video/webm";
  const blob=new Blob(chunks,{type});
  if(vid.url)URL.revokeObjectURL(vid.url);
  vid.url=URL.createObjectURL(blob);
  const prev=$("#vidPreview");prev.src=vid.url;prev.style.display="block";
  const dl=$("#vidDownload");dl.href=vid.url;
  dl.download="kryzen-video."+(type.includes("mp4")?"mp4":"webm");
  dl.style.display="inline-block";
  info.textContent="Video jadi! "+dur+" detik, "+(blob.size/1024/1024).toFixed(2)+" MB. Tekan Unduh Video di bawah pratinjau.";
  bar.style.display="none";bar.firstElementChild.style.width="0";
  btn.disabled=false;toast("Video berhasil dibuat 🎬");
};


/* ---------- Create Video dari prompt bebas: mesin adegan animasi ---------- */
function hashSeed(str){let x=2166136261;for(let i=0;i<str.length;i++){x^=str.charCodeAt(i);x=Math.imul(x,16777619)}return x>>>0}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function sceneFromPrompt(prompt){
  const s=(prompt||"").toLowerCase();
  const has=(...ws)=>ws.some(w=>s.includes(w));
  return {
    rain:has("hujan","rain","gerimis"), snow:has("salju","snow","dingin","winter"),
    stars:has("bintang","galaksi","angkasa","luar angkasa","nebula","star","space","alam semesta"),
    ocean:has("laut","pantai","ombak","samudra","ocean","beach","air terjun"),
    fire:has("api","lava","vulkanik","gunung berapi","fire","bara","neraka"),
    city:has("kota","cyberpunk","neon","gedung","city","urban","jakarta","tokyo"),
    forest:has("hutan","pohon","daun","forest","jungle"),
    sunset:has("sunset","senja","matahari terbenam","sunrise","fajar","pagi"),
    moon:has("bulan","moon","malam"),
    lightning:has("petir","kilat","badai","thunder","storm"),
    hearts:has("cinta","love","hati","romantis","valentine"),
    sakura:has("sakura","bunga","flower","taman"),
    aurora:has("aurora","kutub"),
    mountain:has("gunung","mountain","pegunungan"),
    desert:has("gurun","pasir","desert"),
    bubbles:has("gelembung","bawah laut","underwater","ikan"),
    gold:has("emas","gold","mewah","luxury","premium"),
    purple:has("ungu","purple","violet"), blue:has("biru","blue"), pink:has("pink","merah muda"),
    green:has("hijau","green"), red:has("merah","red"), orange:has("oranye","orange","jingga"),
  };
}
function drawScene(W,H,t,prompt){
  const sc=sceneFromPrompt(prompt);
  const R=rng(hashSeed(prompt||"kryzen"));
  // langit
  let top="#0b1026",mid="#17102e",bot="#06202b";
  if(sc.sunset){top="#2b1055";mid="#7597de";bot="#ff7e5f"}
  else if(sc.fire){top="#1a0505";mid="#3d0a0a";bot="#120202"}
  else if(sc.ocean){top="#062a4d";mid="#0a4d68";bot="#04263b"}
  else if(sc.forest){top="#06281a";mid="#0b3d26";bot="#04170f"}
  else if(sc.desert){top="#3a1c07";mid="#8a4b12";bot="#2a1404"}
  else if(sc.pink){top="#2b0a24";mid="#57113f";bot="#160612"}
  else if(sc.gold){top="#1c1503";mid="#3a2c07";bot="#120d02"}
  const sky=vctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,top);sky.addColorStop(.55,mid);sky.addColorStop(1,bot);
  vctx.fillStyle=sky;vctx.fillRect(0,0,W,H);
  // matahari / bulan
  if(sc.sunset||sc.moon||sc.stars){
    const sx=W*.72,sy=H*(0.30-0.05*t),sr=W*(sc.sunset?0.16:0.09);
    const sg=vctx.createRadialGradient(sx,sy,0,sx,sy,sr*2.6);
    sg.addColorStop(0,sc.sunset?"rgba(255,170,80,.95)":sc.moon?"rgba(230,235,255,.9)":"rgba(180,190,255,.5)");
    sg.addColorStop(.35,sc.sunset?"rgba(255,110,80,.55)":"rgba(170,180,255,.25)");
    sg.addColorStop(1,"transparent");
    vctx.fillStyle=sg;vctx.beginPath();vctx.arc(sx,sy,sr*2.6,0,7);vctx.fill();
    vctx.fillStyle=sc.sunset?"#ffd29b":"#eef1ff";
    vctx.beginPath();vctx.arc(sx,sy,sr,0,7);vctx.fill();
    if(sc.moon){vctx.fillStyle=top;vctx.beginPath();vctx.arc(sx+sr*.45,sy-sr*.25,sr*.85,0,7);vctx.fill()}
  }
  // bintang
  if(sc.stars||sc.moon||sc.city||sc.aurora){
    for(let i=0;i<130;i++){
      const x=R()*W,y=R()*H*.75,r=R()*2+.4,tw=.35+.65*Math.abs(Math.sin(t*6+R()*6));
      vctx.globalAlpha=tw;vctx.fillStyle="#fff";
      vctx.beginPath();vctx.arc(x,y,r,0,7);vctx.fill();
    }
    vctx.globalAlpha=1;
  }
  // aurora
  if(sc.aurora){
    for(let band=0;band<3;band++){
      vctx.beginPath();
      for(let x=0;x<=W;x+=16){
        const y=H*(.16+band*.07)+Math.sin(x/W*5+t*4+band)*H*.035;
        x===0?vctx.moveTo(x,y):vctx.lineTo(x,y);
      }
      vctx.strokeStyle=["rgba(61,220,151,.55)","rgba(56,225,255,.45)","rgba(124,92,255,.45)"][band];
      vctx.lineWidth=H*.045;vctx.lineCap="round";vctx.stroke();
    }
  }
  // gunung
  if(sc.mountain||sc.forest||sc.sunset){
    vctx.fillStyle="rgba(8,10,24,.85)";
    vctx.beginPath();vctx.moveTo(0,H);
    for(let i=0;i<=6;i++){const x=W*i/6,y=H*(.62+((i%2)?-.16:.02)-R()*.05);vctx.lineTo(x,y)}
    vctx.lineTo(W,H);vctx.closePath();vctx.fill();
  }
  // kota neon
  if(sc.city){
    const base=H*.94;
    for(let i=0;i<16;i++){
      const bw=W/13,bx=i*bw-bw*.2,bh=H*(.22+R()*.42);
      vctx.fillStyle="#0a0a16";vctx.fillRect(bx,base-bh,bw*.82,bh);
      for(let wy=base-bh+14;wy<base-12;wy+=20)for(let wx=bx+7;wx<bx+bw*.82-9;wx+=15){
        if(R()>.45){vctx.fillStyle=R()>.5?"rgba(56,225,255,.9)":"rgba(255,77,216,.85)";
          vctx.globalAlpha=.55+.45*Math.sin(t*8+R()*9);vctx.fillRect(wx,wy,7,10)}
      }
      vctx.globalAlpha=1;
      vctx.fillStyle="rgba(124,92,255,.9)";vctx.fillRect(bx,base-bh,bw*.82,3);
    }
    vctx.fillStyle="rgba(5,5,12,.92)";vctx.fillRect(0,base,W,H-base);
  }
  // laut / ombak
  if(sc.ocean||sc.bubbles){
    for(let layer=0;layer<4;layer++){
      vctx.beginPath();
      const yBase=H*(.66+layer*.085);
      for(let x=0;x<=W;x+=14){
        const y=yBase+Math.sin(x/W*7+t*7+layer*1.7)*H*.018;
        x===0?vctx.moveTo(x,y):vctx.lineTo(x,y);
      }
      vctx.lineTo(W,H);vctx.lineTo(0,H);vctx.closePath();
      vctx.fillStyle=["rgba(10,90,130,.55)","rgba(8,70,110,.65)","rgba(6,52,88,.78)","rgba(4,36,66,.92)"][layer];
      vctx.fill();
    }
  }
  // hutan siluet pohon
  if(sc.forest){
    vctx.fillStyle="rgba(3,14,8,.95)";
    for(let i=0;i<12;i++){
      const x=(i/11)*W+(R()-.5)*30,th=H*(.3+R()*.25),tw=W*.055,base=H;
      vctx.beginPath();vctx.moveTo(x-tw,base);vctx.lineTo(x,base-th);vctx.lineTo(x+tw,base);vctx.closePath();vctx.fill();
    }
  }
  // partikel: hujan / salju / api / sakura / daun / hati / gelembung / emas
  const particle=(n,fn)=>{for(let i=0;i<n;i++)fn(R(),R(),R())};
  if(sc.rain)particle(150,(a,b,c)=>{
    const x=((a+t*.25)%1)*W,y=((b+t*1.6)%1)*H;
    vctx.strokeStyle="rgba(160,210,255,.55)";vctx.lineWidth=1.6;
    vctx.beginPath();vctx.moveTo(x,y);vctx.lineTo(x-7,y+24+c*16);vctx.stroke();
  });
  if(sc.snow)particle(130,(a,b,c)=>{
    const x=((a+Math.sin(t*3+b*9)*.02)%1)*W,y=((b+t*.35)%1)*H;
    vctx.globalAlpha=.5+c*.5;vctx.fillStyle="#fff";
    vctx.beginPath();vctx.arc(x,y,2+c*4,0,7);vctx.fill();vctx.globalAlpha=1;
  });
  if(sc.fire)particle(130,(a,b,c)=>{
    const x=a*W+Math.sin(t*5+b*9)*18,y=H-((b+t*.8)%1)*H*.85;
    vctx.globalAlpha=.35+c*.6;vctx.fillStyle=c>.6?"#ffb347":c>.3?"#ff7b2f":"#ff4d2f";
    vctx.beginPath();vctx.arc(x,y,2+c*6,0,7);vctx.fill();vctx.globalAlpha=1;
  });
  if(sc.sakura||sc.forest)particle(70,(a,b,c)=>{
    const x=((a+t*.18)%1)*W,y=((b+t*.42)%1)*H;
    vctx.save();vctx.translate(x,y);vctx.rotate(t*4+b*9);
    vctx.globalAlpha=.55+c*.45;vctx.fillStyle=sc.sakura?"#ffb7d5":"#7dd87d";
    vctx.beginPath();vctx.ellipse(0,0,7+c*6,4+c*3,0,0,7);vctx.fill();vctx.restore();vctx.globalAlpha=1;
  });
  if(sc.hearts)particle(42,(a,b,c)=>{
    const x=a*W+Math.sin(t*3+b*8)*22,y=H-((b+t*.5)%1)*H*.9,s=8+c*16;
    vctx.save();vctx.translate(x,y);vctx.globalAlpha=.5+c*.5;vctx.fillStyle="#ff4d8d";
    vctx.beginPath();vctx.moveTo(0,s*.9);
    vctx.bezierCurveTo(-s*1.3,0,-s*.6,-s,0,-s*.35);
    vctx.bezierCurveTo(s*.6,-s,s*1.3,0,0,s*.9);vctx.fill();vctx.restore();vctx.globalAlpha=1;
  });
  if(sc.bubbles)particle(80,(a,b,c)=>{
    const x=a*W+Math.sin(t*4+b*8)*14,y=H-((b+t*.45)%1)*H;
    vctx.strokeStyle="rgba(170,230,255,.65)";vctx.lineWidth=1.6;
    vctx.beginPath();vctx.arc(x,y,3+c*11,0,7);vctx.stroke();
  });
  if(sc.gold||(!sc.rain&&!sc.snow&&!sc.fire&&!sc.sakura&&!sc.hearts&&!sc.bubbles))particle(90,(a,b,c)=>{
    const x=a*W,y=((b+t*.22)%1)*H;
    vctx.globalAlpha=.25+.75*Math.abs(Math.sin(t*5+b*10));
    vctx.fillStyle=sc.gold?"#ffd76a":sc.pink?"#ff9ad5":sc.blue?"#7dd7ff":sc.green?"#8dffb0":"#c4b2ff";
    vctx.beginPath();vctx.arc(x,y,1.5+c*3.5,0,7);vctx.fill();vctx.globalAlpha=1;
  });
  // petir
  if(sc.lightning&&Math.sin(t*22)>0.86){
    vctx.fillStyle="rgba(220,230,255,.28)";vctx.fillRect(0,0,W,H);
    let x=W*(.25+R()*.5),y=0;
    vctx.strokeStyle="#eaf2ff";vctx.lineWidth=4;vctx.beginPath();vctx.moveTo(x,y);
    while(y<H*.55){x+=(R()-.5)*90;y+=H*.09;vctx.lineTo(x,y)}
    vctx.stroke();
  }
  return sc;
}
$("#vidEnhance").onclick=async()=>{
  const inp=$("#vidPrompt"),q=inp.value.trim();
  if(!q){toast("Tulis dulu prompt videonya ✍️");return}
  const btn=$("#vidEnhance");btn.disabled=true;btn.textContent="🪄 Memperbagus…";
  try{
    const r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({mode:"Kreatif",messages:[{role:"user",content:"Perbagus prompt video berikut jadi satu kalimat deskripsi adegan visual yang detail dan sinematik dalam Bahasa Indonesia, tanpa penjelasan tambahan, langsung promptnya saja: "+q}]})});
    const d=await r.json();
    if(d.reply){inp.value=d.reply.replace(/\*\*/g,"").trim();drawVidFrame(0);toast("Prompt video diperbagus AI ✨")}
  }catch{toast("Gagal menghubungi AI, coba lagi ya")}
  btn.disabled=false;btn.textContent="🪄 Perbagus Prompt pakai AI";
};
$("#vidPrompt").addEventListener("input",()=>{if(!vid.fromUpload)vid.img=null;drawVidFrame(0.35)});


/* ---------- Developer ---------- */
$("#copyWa").onclick=async()=>{try{await navigator.clipboard.writeText("628990983660");toast("Nomor WA developer tersalin 📋")}catch{toast("Salin manual: 628990983660")}};
fetch("/api/health").then(r=>r.json()).then(d=>{
  $("#devApiStatus").textContent=d.aiConfigured?("AI penuh aktif · "+d.model):"Mode pintar bawaan";
}).catch(()=>{$("#devApiStatus").textContent="API tidak terjangkau"});


/* Video dari prompt: buat foto AI sesuai prompt, lalu animasikan */
vid.promptCache={prompt:"",img:null};
async function ensureVidImage(){
  const prompt=($("#vidPrompt").value||"").trim();
  if(!prompt||vid.img&&vid.fromUpload) return true;
  if(vid.promptCache.prompt===prompt&&vid.promptCache.img){vid.img=vid.promptCache.img;return true}
  $("#vidInfo").textContent="AI sedang membuat adegan sesuai promptmu: “"+prompt+"”…";
  try{
    const orient=$("#vidRatio").value==="landscape"?"landscape":$("#vidRatio").value==="square"?"square":"portrait";
    const r=await fetch("/api/generate",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({prompt,style:"Sinematik",orientation:orient})});
    const d=await r.json();
    if(d.image){
      await new Promise((res,rej)=>{const img=new Image();
        img.onload=()=>{vid.img=img;vid.fromUpload=false;vid.promptCache={prompt,img};res()};
        img.onerror=rej;img.src=d.image});
      $("#vidInfo").textContent="Adegan AI siap sesuai promptmu. Menganimasikan…";
      return true;
    }
  }catch{}
  $("#vidInfo").textContent="Server gambar AI sibuk — memakai adegan animasi bawaan dari promptmu.";
  vid.img=null;return false;
}
function drawOverlay(W,H,t,prompt){
  const sc=sceneFromPrompt(prompt);const R=rng(hashSeed(prompt||"kryzen"));
  const particle=(n,fn)=>{for(let i=0;i<n;i++)fn(R(),R(),R())};
  if(sc.rain)particle(150,(a,b,c)=>{const x=((a+t*.25)%1)*W,y=((b+t*1.6)%1)*H;
    vctx.strokeStyle="rgba(170,215,255,.6)";vctx.lineWidth=1.7;
    vctx.beginPath();vctx.moveTo(x,y);vctx.lineTo(x-7,y+26+c*16);vctx.stroke()});
  if(sc.snow)particle(130,(a,b,c)=>{const x=((a+Math.sin(t*3+b*9)*.02)%1)*W,y=((b+t*.35)%1)*H;
    vctx.globalAlpha=.5+c*.5;vctx.fillStyle="#fff";vctx.beginPath();vctx.arc(x,y,2+c*4,0,7);vctx.fill();vctx.globalAlpha=1});
  if(sc.fire)particle(120,(a,b,c)=>{const x=a*W+Math.sin(t*5+b*9)*18,y=H-((b+t*.8)%1)*H*.85;
    vctx.globalAlpha=.35+c*.6;vctx.fillStyle=c>.6?"#ffb347":"#ff7b2f";
    vctx.beginPath();vctx.arc(x,y,2+c*6,0,7);vctx.fill();vctx.globalAlpha=1});
  if(sc.sakura||sc.forest)particle(70,(a,b,c)=>{const x=((a+t*.18)%1)*W,y=((b+t*.42)%1)*H;
    vctx.save();vctx.translate(x,y);vctx.rotate(t*4+b*9);vctx.globalAlpha=.55+c*.45;
    vctx.fillStyle=sc.sakura?"#ffb7d5":"#7dd87d";vctx.beginPath();vctx.ellipse(0,0,7+c*6,4+c*3,0,0,7);vctx.fill();vctx.restore();vctx.globalAlpha=1});
  if(sc.hearts)particle(40,(a,b,c)=>{const x=a*W+Math.sin(t*3+b*8)*22,y=H-((b+t*.5)%1)*H*.9,s=8+c*16;
    vctx.save();vctx.translate(x,y);vctx.globalAlpha=.5+c*.5;vctx.fillStyle="#ff4d8d";
    vctx.beginPath();vctx.moveTo(0,s*.9);vctx.bezierCurveTo(-s*1.3,0,-s*.6,-s,0,-s*.35);
    vctx.bezierCurveTo(s*.6,-s,s*1.3,0,0,s*.9);vctx.fill();vctx.restore();vctx.globalAlpha=1});
  if(sc.bubbles)particle(80,(a,b,c)=>{const x=a*W+Math.sin(t*4+b*8)*14,y=H-((b+t*.45)%1)*H;
    vctx.strokeStyle="rgba(170,230,255,.65)";vctx.lineWidth=1.6;
    vctx.beginPath();vctx.arc(x,y,3+c*11,0,7);vctx.stroke()});
  if(sc.stars||sc.city||sc.gold)particle(90,(a,b,c)=>{const x=a*W,y=((b+t*.22)%1)*H;
    vctx.globalAlpha=.25+.75*Math.abs(Math.sin(t*5+b*10));
    vctx.fillStyle=sc.gold?"#ffd76a":"#cfe6ff";vctx.beginPath();vctx.arc(x,y,1.5+c*3.5,0,7);vctx.fill();vctx.globalAlpha=1});
  if(sc.lightning&&Math.sin(t*22)>0.86){vctx.fillStyle="rgba(220,230,255,.25)";vctx.fillRect(0,0,W,H)}
}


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
    $("#musicPlay").textContent="⏸️";$("#musicBar").classList.add("playing");
  }catch{$("#musicArtist").textContent="Ketuk ▶ untuk menyalakan lagu"}
}
function pauseMusic(){mAudio.pause();$("#musicPlay").textContent="▶️";$("#musicBar").classList.remove("playing")}
$("#musicPlay").onclick=async()=>{
  if(!music.list.length){await loadDefaultMusic()}
  if(mAudio.paused)playSong(music.idx);else pauseMusic();
};
$("#musicNext").onclick=()=>playSong(music.idx+1);
$("#musicClose").onclick=()=>{$("#musicBar").style.display="none";$("#musicFab").style.display="grid"};
$("#musicFab").onclick=()=>{$("#musicBar").style.display="flex";$("#musicFab").style.display="none"};
$("#musicPrev").onclick=()=>playSong(music.idx-1);
mAudio.addEventListener("ended",()=>playSong(music.idx+1));
mAudio.addEventListener("timeupdate",()=>{
  if(mAudio.duration)$("#musicProgress").firstElementChild.style.width=(mAudio.currentTime/mAudio.duration*100)+"%";
});
async function loadDefaultMusic(){
  try{
    music.list=await searchMusic("lofi chill beats instrumental",20);
    if(music.list.length)setMusicUI(music.list[0]);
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
    music.list=songs;music.idx=0;setMusicUI(songs[0]);
    box.innerHTML=songs.map((s,i)=>
      '<div class="songCard"><img src="'+s.cover+'" alt="">'+
      '<div style="min-width:0"><b>'+s.title.replace(/</g,"&lt;")+'</b><span>'+s.artist.replace(/</g,"&lt;")+'</span>'+
      '<div class="row"><button class="btn primary" data-play="'+i+'">▶️ Putar</button>'+
      '<a class="btn" style="text-decoration:none" target="_blank" rel="noopener" href="https://open.spotify.com/search/'+encodeURIComponent(s.title+" "+s.artist)+'">🟢 Spotify</a>'+
      '</div></div></div>').join("");
    box.querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>playSong(Number(b.dataset.play)));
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
