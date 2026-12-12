const $ = (id) => document.getElementById(id);
const HISTORY_KEY = "speedtest_pro_history_v1";
const SETTINGS_KEY = "speedtest_pro_settings_v1";
const ADMIN_USER = "admin";
const ADMIN_PASS = "speed1234";
const TEST_BASE = "https://speed.cloudflare.com";
let testing = false;
let currentResults = null;
let toastTimer;

function readHistory(){try{return JSON.parse(localStorage.getItem(HISTORY_KEY)||"[]")}catch{return []}}
function saveHistory(items){localStorage.setItem(HISTORY_KEY,JSON.stringify(items.slice(0,50)))}
function readSettings(){try{return JSON.parse(localStorage.getItem(SETTINGS_KEY)||"{}")}catch{return {}}}
function showToast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
function fmt(value,digits=1){return Number.isFinite(value)?Number(value).toFixed(digits):"—"}
function formatDate(iso){return new Date(iso).toLocaleString("uz-UZ",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})}
function setStatus(message){$("testStatus").textContent=message}
function setPhase(active,done=[]){["Ping","Download","Upload"].forEach(name=>{const el=$("phase"+name);el.classList.toggle("active",name===active);el.classList.toggle("done",done.includes(name))})}
function updateGauge(value,max=1000){const ratio=Math.max(0,Math.min(value/max,1));$("gaugeProgress").style.strokeDashoffset=String(434-(434*ratio));$("gaugeNeedle").style.transform=`rotate(${-90+180*ratio}deg)`;$("speedValue").textContent=fmt(value,1)}
function setMetric(id,value,unit){$(id).innerHTML=`${fmt(value,1)}<small>${unit}</small>`}
function setHero(id,value,unit){$(id).innerHTML=`${fmt(value,1)} <em>${unit}</em>`}
function setLive(isLive){$("downloadLive").style.display=isLive?"block":"none"}
function updateConnection(){
  const c=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
  $("connectionType").textContent=c?.type||"Brauzer tarmog‘i";
  $("effectiveType").textContent=c?.effectiveType?c.effectiveType.toUpperCase():"Mavjud emas";
  $("deviceType").textContent=/Mobi|Android/i.test(navigator.userAgent)?"Mobil qurilma":"Kompyuter";
}
function sleep(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
async function timedFetch(url,options={}){
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);
  const started=performance.now();
  try{const response=await fetch(url,{...options,signal:controller.signal,cache:"no-store",mode:"cors"});if(!response.ok)throw new Error(`Server javobi: ${response.status}`);return {response,elapsed:performance.now()-started}}
  finally{clearTimeout(timer)}
}
async function measurePing(){
  const samples=[];
  for(let i=0;i<5;i++){
    const {response,elapsed}=await timedFetch(`${TEST_BASE}/__down?bytes=0&cacheBust=${Date.now()}_${i}`);
    await response.arrayBuffer();samples.push(elapsed);setStatus(`Ping o‘lchanmoqda… ${i+1}/5`);await sleep(120);
  }
  const sorted=[...samples].sort((a,b)=>a-b);const ping=sorted[Math.floor(sorted.length/2)];
  const jitter=samples.slice(1).reduce((sum,v,i)=>sum+Math.abs(v-samples[i]),0)/(samples.length-1);
  return {ping,jitter};
}
async function measureDownload(){
  const sizes=[1_000_000,5_000_000,10_000_000];let totalBytes=0;let totalSeconds=0;let best=0;
  for(let i=0;i<sizes.length;i++){
    const bytes=sizes[i];setStatus(`Download o‘lchanmoqda… ${i+1}/${sizes.length}`);
    const started=performance.now();
    const {response}=await timedFetch(`${TEST_BASE}/__down?bytes=${bytes}&cacheBust=${Date.now()}_${i}`);
    const blob=await response.arrayBuffer();const elapsed=performance.now()-started;
    const actualBytes=blob.byteLength||bytes;const mbps=(actualBytes*8)/(elapsed/1000)/1_000_000;
    totalBytes+=actualBytes;totalSeconds+=elapsed/1000;best=Math.max(best,mbps);
    updateGauge(mbps,1000);setMetric("downloadValue",mbps,"Mbps");setHero("heroDownload",mbps,"Mbps");await sleep(160);
  }
  return totalSeconds>0?(totalBytes*8/totalSeconds/1_000_000):best;
}
async function measureUpload(){
  const sizes=[1_000_000,3_000_000];let totalBytes=0;let totalSeconds=0;let best=0;
  for(let i=0;i<sizes.length;i++){
    const bytes=sizes[i];setStatus(`Upload o‘lchanmoqda… ${i+1}/${sizes.length}`);
    const payload=new Uint8Array(bytes);if(window.crypto?.getRandomValues){for(let j=0;j<payload.length;j+=65536){window.crypto.getRandomValues(payload.subarray(j,Math.min(j+65536,payload.length)))}} 
    const started=performance.now();
    const {response}=await timedFetch(`${TEST_BASE}/__up?cacheBust=${Date.now()}_${i}`,{method:"POST",headers:{"Content-Type":"application/octet-stream"},body:payload});
    await response.text();const elapsed=performance.now()-started;const mbps=(bytes*8)/(elapsed/1000)/1_000_000;
    totalBytes+=bytes;totalSeconds+=elapsed/1000;best=Math.max(best,mbps);updateGauge(mbps,1000);setMetric("uploadValue",mbps,"Mbps");setHero("heroUpload",mbps,"Mbps");await sleep(160);
  }
  return totalSeconds>0?(totalBytes*8/totalSeconds/1_000_000):best;
}
async function runTest(){
  if(testing)return;testing=true;currentResults=null;$("startTest").disabled=true;$("startText").textContent="TEST BAJARILMOQDA";$("speedLabel").textContent="PING TEKSHIRILMOQDA";setLive(true);setPhase("Ping");updateGauge(0);
  ["downloadValue","uploadValue","pingValue","jitterValue"].forEach(id=>$(id).innerHTML=`—<small>${id==="pingValue"||id==="jitterValue"?"ms":"Mbps"}</small>`);
  ["heroDownload","heroUpload","heroPing"].forEach(id=>$(id).innerHTML="— <em>"+(id==="heroPing"?"ms":"Mbps")+"</em>");
  try{
    const {ping,jitter}=await measurePing();setMetric("pingValue",ping,"ms");setMetric("jitterValue",jitter,"ms");setHero("heroPing",ping,"ms");$("phasePingValue").textContent=`${fmt(ping,1)} ms`;$("speedLabel").textContent="DOWNLOAD TEST";setPhase("Download",["Ping"]);
    const download=await measureDownload();$("phaseDownloadValue").textContent=`${fmt(download,1)} Mbps`;$("speedLabel").textContent="UPLOAD TEST";setPhase("Upload",["Ping","Download"]);
    const upload=await measureUpload();$("phaseUploadValue").textContent=`${fmt(upload,1)} Mbps`;$("speedLabel").textContent="TEST YAKUNLANDI";updateGauge(download,1000);setPhase(null,["Ping","Download","Upload"]);setStatus("Test muvaffaqiyatli yakunlandi.");
    const result={id:Date.now(),date:new Date().toISOString(),download,upload,ping,jitter};currentResults=result;const history=readHistory();history.unshift(result);saveHistory(history);renderHistory();showToast("Test natijalari saqlandi.");
  }catch(error){
    console.error(error);$("speedLabel").textContent="TEST BAJARILMADI";setStatus("Test serveriga ulanib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.");showToast("Ulanish xatosi: test serveriga kirib bo‘lmadi.");
  }finally{testing=false;$("startTest").disabled=false;$("startText").textContent="QAYTA TEST QILISH";setLive(false)}
}
function renderHistory(){
  const items=readHistory();const recent=$("recentList");
  if(!items.length){recent.innerHTML='<div class="empty-state">Hozircha testlar mavjud emas.<br> Birinchi testingizni boshlang.</div>'}
  else recent.innerHTML=items.slice(0,3).map(x=>`<div class="recent-item"><span class="recent-date">${formatDate(x.date)}</span><span class="recent-speed"><b>${fmt(x.download)}</b> Mbps</span><span class="recent-ping">${fmt(x.ping)} ms ping</span></div>`).join("");
  $("historyTable").innerHTML=items.length?items.map(x=>`<tr><td>${formatDate(x.date)}</td><td>${fmt(x.download)} Mbps</td><td>${fmt(x.upload)} Mbps</td><td>${fmt(x.ping)} ms</td><td>${fmt(x.jitter)} ms</td></tr>`).join(""):'<tr><td colspan="5" style="text-align:center;color:#777">Hali testlar yo‘q</td></tr>';
  $("historyCount").textContent=`${items.length} ta test`;renderAdminStats();
}
function clearHistory(){if(!readHistory().length){showToast("Tarix allaqachon bo‘sh.");return}if(confirm("Barcha testlar tarixini o‘chirishni xohlaysizmi?")){saveHistory([]);renderHistory();showToast("Testlar tarixi tozalandi.")}}
function renderAdminStats(){const h=readHistory();$("adminTotal").textContent=h.length;const avg=h.length?h.reduce((s,x)=>s+x.download,0)/h.length:0;const best=h.length?Math.max(...h.map(x=>x.download)):0;$("adminAverage").innerHTML=`${fmt(avg)} <em>Mbps</em>`;$("adminBest").innerHTML=`${fmt(best)} <em>Mbps</em>`}
function openModal(id){$(id).classList.add("open");$(id).setAttribute("aria-hidden","false")}
function closeModal(id){$(id).classList.remove("open");$(id).setAttribute("aria-hidden","true")}
function adminLogin(){
  const user=$("adminUsername").value.trim(),pass=$("adminPassword").value;
  if(user===ADMIN_USER&&pass===ADMIN_PASS){sessionStorage.setItem("speedtest_admin_session","1");$("adminLogin").classList.add("hidden");$("adminDashboard").classList.remove("hidden");$("loginError").textContent="";renderAdminStats();$("siteNameInput").value=readSettings().siteName||"SPEEDTEST PRO"}
  else $("loginError").textContent="Login yoki parol noto‘g‘ri.";
}
function adminLogout(){sessionStorage.removeItem("speedtest_admin_session");$("adminDashboard").classList.add("hidden");$("adminLogin").classList.remove("hidden");$("adminPassword").value="";showToast("Admin paneldan chiqildi.")}
function initAdmin(){if(sessionStorage.getItem("speedtest_admin_session")==="1"){$("adminLogin").classList.add("hidden");$("adminDashboard").classList.remove("hidden")}renderAdminStats()}
function saveSiteName(){const settings=readSettings();settings.siteName=$("siteNameInput").value.trim()||"SPEEDTEST PRO";localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings));showToast("Sayt nomi sozlamasi saqlandi.")}
$("startTest").addEventListener("click",runTest);
$("viewHistory").addEventListener("click",()=>openModal("historyModal"));
$("adminOpen").addEventListener("click",()=>{initAdmin();openModal("adminModal")});
$("adminLoginButton").addEventListener("click",adminLogin);
$("adminPassword").addEventListener("keydown",e=>{if(e.key==="Enter")adminLogin()});
$("adminUsername").addEventListener("keydown",e=>{if(e.key==="Enter")adminLogin()});
$("adminLogout").addEventListener("click",adminLogout);
$("clearHistory").addEventListener("click",clearHistory);
$("adminClearHistory").addEventListener("click",clearHistory);
$("siteNameInput").addEventListener("change",saveSiteName);
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",()=>closeModal(btn.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach(backdrop=>backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeModal(backdrop.id)}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".modal-backdrop.open").forEach(m=>closeModal(m.id))});
$("year").textContent=new Date().getFullYear();updateConnection();renderHistory();initAdmin();
