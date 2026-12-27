const R=`04:00|Wake up and get on the ground|Cindy, walk, post, plank. Loud alarm and read monthly action items
04:30|Bare Minimum + Sprints|Brain-dump all thoughts
05:00|Bare Minimum + Sprints|Delegate all distractions
05:30|Bare Minimum + Sprints|The only way to survive is to be happy
06:00|Meditate and read constraints|No consumption; stay in the moment. It is only pain, just pain.
06:30|Study and plan today's upskilling|It is only pain, just pain.
07:00|Self care|Face care, scalp massage, etc.
07:30|Breakfast and coffee mug
08:00|Commute and music / podcast
08:30|Commute and music / podcast
09:00|SOTY with the best mental attitude|Quadeca — Hell of a Time`.split("\n").map(l=>l.split("|"));
const add=(from,to,title,n="")=>{for(let t=from;t<=to;t+=30)R.push([String(t/60|0).padStart(2,"0")+":"+String(t%60).padStart(2,"0"),title,n])};
add(570,840,"SOTY with the best mental attitude");add(870,1110,"Study / Upskill / Work");add(1140,1140,"Commute and music / podcast");add(1170,1170,"Light and rich dinner");add(1200,1200,"Workout kit + office kit + tomorrow's prep");add(1230,1290,"Extra hours");add(1320,1320,"Go to sleep","Wind down; no more work");
const $=id=>document.getElementById(id),set=$("set"),cam=$("cam");
const today=()=>new Date().toLocaleDateString("en-CA"),mins=t=>+t.slice(0,2)*60+ +t.slice(3),hm=d=>d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
let punches=read("db-punches",[]),tasks=read("db-tasks",[]),cfg={start:"04:00",end:"22:30",reminders:false,...read("db-settings",{})};
const persist=()=>{localStorage.setItem("db-punches",JSON.stringify(punches));localStorage.setItem("db-tasks",JSON.stringify(tasks));localStorage.setItem("db-settings",JSON.stringify(cfg))};
const idb=new Promise((ok,no)=>{const r=indexedDB.open("daybook-media-v1",1);r.onupgradeneeded=()=>r.result.createObjectStore("media",{keyPath:"id"});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function db(mode,fn){const d=await idb;return new Promise((ok,no)=>{const t=d.transaction("media",mode),q=fn(t.objectStore("media"));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})}
const current=()=>{const n=new Date(),m=n.getHours()*60+n.getMinutes();return R.findLastIndex(x=>m>=mins(x[0])&&m<mins(x[0])+30)};
function tick(){const d=new Date(),m=d.getHours()*60+d.getMinutes(),s=R[current()],a=mins(cfg.start),b=mins(cfg.end),left=Math.max(0,b-Math.max(m,a));
$("dateText").textContent=d.toDateString();$("clock").textContent=hm(d);$("focus").textContent=s?s[1]:"No planned activity right now";$("note").textContent=s?s[2]||"":"";$("prog").value=Math.max(0,Math.min(1,(m-a)/(b-a)));
const n=new Set(punches.filter(p=>p.date===today()).map(p=>p.slot)).size;
$("stats").textContent=`${Math.floor(left/60)}h ${left%60}m left. ${n}/${R.length} slots punched (${Math.round(n/R.length*100)}%). ${tasks.filter(t=>t.done===today()).length} tasks done.`}
let urls=[];
async function render(){tick();const day=$("day").value,list=punches.filter(p=>p.date===day).sort((a,b)=>b.ts-a.ts);
urls.forEach(URL.revokeObjectURL);urls=[];
const html=await Promise.all(list.map(async p=>{let v="";const m=await db("readonly",s=>s.get(p.mediaId)).catch(()=>0);if(m){const u=URL.createObjectURL(m.blob);urls.push(u);v=m.type.startsWith("video")?`<video controls playsinline src="${u}"></video>`:`<img src="${u}" alt="Punch photo">`}
return `<div class="card"><b>${esc(p.slot)} ${esc(p.description||"Activity punch")}</b><div class="muted">Punched ${hm(new Date(p.ts))}. ${esc(p.location)}</div>${v}<br><button onclick="edit('${p.id}')">Edit description</button></div>`}));
$("history").innerHTML=html.join("")||'<div class="card muted">No punches on this day.</div>';
$("slots").innerHTML=R.map((x,i)=>{const done=punches.some(p=>p.date===day&&p.slot===x[0]);return `<div class="card ${done?"done":day===today()&&i===current()?"now":""}"><b>${x[0]}</b> ${esc(x[1])} ${done?"✓":""}</div>`}).join("");
$("tasks").innerHTML=tasks.map(t=>`<div class="card row"><label><input type="checkbox" ${t.done===today()?"checked":""} onchange="toggle('${t.id}',this.checked)"> ${esc(t.text)}</label><button onclick="removeTask('${t.id}')">Remove</button></div>`).join("")||'<div class="card muted">Add a task you want to do every day.</div>'}
window.edit=id=>{const p=punches.find(x=>x.id===id),v=prompt("Activity description",p.description);if(v!==null){p.description=v.trim();persist();render()}};
window.toggle=(id,on)=>{tasks.find(x=>x.id===id).done=on?today():"";persist();tick()};
window.removeTask=id=>{tasks=tasks.filter(t=>t.id!==id);persist();render()};
$("addTask").onclick=()=>{const t=prompt("Task to add")?.trim();if(t){tasks.push({id:"t"+Date.now(),text:t,done:""});persist();render()}};
let stream,rec,blob,ts,geo,hold,facing="environment",session=0;
const show=b=>{blob=b;const u=URL.createObjectURL(b);$("preview").innerHTML=b.type.startsWith("video")?`<video controls playsinline src="${u}"></video>`:`<img src="${u}" alt="Preview">`;$("status").textContent="Captured. Save or retake."};
const stopCam=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null};
async function startCam(){const id=session;try{const c={video:{facingMode:facing}};const s=await navigator.mediaDevices.getUserMedia({...c,audio:true}).catch(()=>navigator.mediaDevices.getUserMedia(c));if(id!==session||!cam.open)return s.getTracks().forEach(t=>t.stop());stream=s;$("live").srcObject=s;$("status").textContent="Tap for photo, hold for video"}catch{$("status").textContent="Camera blocked. Allow it in browser settings, or use the file button below."}}
$("punch").onclick=()=>{const id=++session;blob=geo=null;ts=Date.now();$("preview").innerHTML=$("desc").value=$("file").value="";$("loc").value="";$("slot").innerHTML=R.map(x=>`<option value="${x[0]}">${x[0]} ${esc(x[1])}</option>`).join("");$("slot").selectedIndex=Math.max(0,current());cam.showModal();startCam();
navigator.geolocation?.getCurrentPosition(p=>{if(id!==session)return;const c=p.coords;geo={lat:c.latitude,lon:c.longitude,accuracy:c.accuracy};$("loc").value||=`${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}`},()=>{},{enableHighAccuracy:true,timeout:12000})};
const end=()=>{session++;if(rec){rec.onstop=null;if(rec.state!=="inactive")rec.stop();rec=null}$("shutter").classList.remove("rec");stopCam()};
$("close").onclick=()=>cam.close();cam.onclose=end;
$("flip").onclick=()=>{facing=facing==="user"?"environment":"user";end();startCam()};
$("file").onchange=e=>e.target.files[0]&&show(e.target.files[0]);
const sh=$("shutter");sh.oncontextmenu=e=>e.preventDefault();
sh.onpointerdown=e=>{if(!stream)return;sh.setPointerCapture(e.pointerId);hold=setTimeout(()=>{hold=0;try{const chunks=[];rec=new MediaRecorder(stream);rec.ondataavailable=e=>chunks.push(e.data);rec.onstop=()=>{sh.classList.remove("rec");show(new Blob(chunks,{type:rec.mimeType||"video/mp4"}))};rec.start();sh.classList.add("rec");$("status").textContent="Recording. Release to stop."}catch{$("status").textContent="Video isn't supported here. Use the file button."}},400)};
sh.onpointerup=()=>{if(hold){clearTimeout(hold);hold=0;const v=$("live"),c=document.createElement("canvas");if(!v.videoWidth)return;c.width=v.videoWidth;c.height=v.videoHeight;c.getContext("2d").drawImage(v,0,0);c.toBlob(show,"image/jpeg",.84)}else if(rec?.state==="recording")rec.stop()};
sh.onpointercancel=()=>{clearTimeout(hold);hold=0;if(rec?.state==="recording")rec.stop()};
$("save").onclick=async()=>{if(!blob)return alert("Take a photo or video first.");const slot=$("slot").value,old=punches.find(p=>p.date===today()&&p.slot===slot);if(old&&!confirm("Replace the punch already in this slot?"))return;
const mediaId="m"+Date.now();try{await db("readwrite",s=>s.put({id:mediaId,blob,type:blob.type}))}catch{return alert("Couldn't save. Your phone storage may be full.")}
if(old){await db("readwrite",s=>s.delete(old.mediaId));punches=punches.filter(p=>p!==old)}
punches.push({id:"p"+Date.now(),date:today(),slot,ts,mediaId,description:$("desc").value.trim(),location:$("loc").value,geo});persist();cam.close();$("day").value=today();render()};
$("openSet").onclick=()=>{$("start").value=cfg.start;$("end").value=cfg.end;$("rem").checked=cfg.reminders;set.showModal()};
$("saveSet").onclick=()=>{cfg={start:$("start").value||"04:00",end:$("end").value||"22:30",reminders:$("rem").checked};if(cfg.reminders&&window.Notification)Notification.requestPermission();persist();set.close();render()};
const toURL=b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(b)});
$("backup").onclick=async()=>{const media=[];for(const m of await db("readonly",s=>s.getAll()))media.push({id:m.id,type:m.type,data:await toURL(m.blob)});const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify({punches,tasks,settings:cfg,media})],{type:"application/json"}));a.download=`daybook-backup-${today()}.json`;a.click()};
$("restore").onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text()),ok=x=>/^\w+$/.test(x.id);if(!confirm("Replace current data with this backup?"))return;
for(const m of d.media){const b=await(await fetch(m.data)).blob();await db("readwrite",s=>s.put({id:m.id,type:m.type,blob:b}))}
punches=d.punches.filter(ok);tasks=d.tasks.filter(ok);cfg={...cfg,...d.settings};persist();set.close();render()}catch{alert("That file isn't a valid Daybook backup.")}};
$("clear").onclick=async()=>{if(!confirm("Delete all Daybook data on this phone?"))return;await db("readwrite",s=>s.clear());punches=[];tasks=[];persist();set.close();render()};
$("day").value=today();$("day").onchange=render;render();
let last="",seen=today();setInterval(()=>{tick();if(today()!==seen){if($("day").value===seen)$("day").value=today();seen=today();render()}const d=new Date(),key=d.toDateString()+d.getHours();if(cfg.reminders&&d.getMinutes()===0&&key!==last){last=key;if(window.Notification?.permission==="granted")navigator.serviceWorker?.ready.then(r=>r.showNotification("Daybook check-in",{body:"Punch your last hour."}))}},20000);
navigator.storage?.persist?.();navigator.serviceWorker?.register("sw.js").catch(()=>{});
