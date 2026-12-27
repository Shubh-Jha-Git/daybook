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
let $=id=>document.getElementById(id),set=$("set"),cam=$("cam");
const today=()=>new Date().toLocaleDateString("en-CA"),mins=t=>+t.slice(0,2)*60+ +t.slice(3),hm=d=>d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
let punches=read("db-punches",[]),tasks=read("db-tasks",[]),cfg={start:"04:00",end:"22:30",reminders:false,...read("db-settings",{})};
const persist=()=>{localStorage.setItem("db-punches",JSON.stringify(punches));localStorage.setItem("db-tasks",JSON.stringify(tasks));localStorage.setItem("db-settings",JSON.stringify(cfg))};
const idb=new Promise((ok,no)=>{const r=indexedDB.open("daybook-media-v1",1);r.onupgradeneeded=()=>r.result.createObjectStore("media",{keyPath:"id"});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function db(mode,fn){const d=await idb;return new Promise((ok,no)=>{const t=d.transaction("media",mode),q=fn(t.objectStore("media"));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})}
let routine=read("db-routine",null)||R.map(x=>[x[0],x[1],x[2]||""]),days=read("db-days",{});
const slotsFor=d=>d===today()?routine:days[d]||routine;
const slotAt=(t,list)=>{const d=new Date(t),m=d.getHours()*60+d.getMinutes();const i=list.findLastIndex(x=>m>=mins(x[0]));return i>=0&&m<mins(list[i][0])+30?list[i][0]:"OT"};
const snap=()=>{days[today()]=routine;localStorage.setItem("db-days",JSON.stringify(days))};
const stat=d=>{const l=slotsFor(d),n=l.filter(x=>punches.some(p=>p.date===d&&p.slot===x[0])).length;return{n,total:l.length,pct:l.length?Math.round(n/l.length*100):0,ot:punches.filter(p=>p.date===d&&p.slot==="OT").length}};
function tick(){const d=new Date(),k=slotAt(d,routine),s=routine.find(x=>x[0]===k),q=stat(today());
$("dateText").textContent=d.toDateString();$("clock").textContent=hm(d);$("focus").textContent=s?s[1]:"Overtime";$("note").textContent=s?s[2]:"Outside your scheduled hours";
$("prog").style.width=q.pct+"%";$("pct").textContent=q.pct+"% of day completed";$("stats").textContent=`${q.n}/${q.total} slots, ${q.ot} overtime, ${tasks.filter(t=>t.done===today()).length} tasks done`}
let urls=[],open=null;
function render(){tick();const day=$("day").value,l=slotsFor(day),all=punches.filter(p=>p.date===day),now=slotAt(Date.now(),l);
const row=(k,title)=>{const n=all.filter(p=>p.slot===k).length;return `<button class="card slot ${n?"done":day===today()&&k===now?"now":""}" onclick="openSlot('${k}')"><b>${k==="OT"?"Overtime":k}</b> ${esc(title)}<span>${n?"✓ "+n:""}</span></button>`};
const extra=[...new Set(all.map(p=>p.slot))].filter(k=>k!=="OT"&&!l.some(x=>x[0]===k));
$("slots").innerHTML=l.map(x=>row(x[0],x[1])).join("")+extra.map(k=>row(k,"Removed slot")).join("")+row("OT","Outside schedule");
let w="";for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const key=d.toLocaleDateString("en-CA"),has=days[key]||punches.some(p=>p.date===key),q=stat(key);w+=`<div class="row"><span>${d.toDateString().slice(0,10)}</span><span>${has?q.pct+"%, "+q.ot+" overtime":"no record"}</span></div>`}$("week").innerHTML=w;
$("tasks").innerHTML=tasks.map(t=>`<div class="card row"><label><input type="checkbox" ${t.done===today()?"checked":""} onchange="toggle('${t.id}',this.checked)"> ${esc(t.text)}</label><button onclick="removeTask('${t.id}')">Remove</button></div>`).join("")||'<div class="card muted">Add a task you want to do every day.</div>'}
const media=p=>db("readonly",s=>s.get(p.mediaId)).catch(()=>0);
window.openSlot=async k=>{open=k;urls.forEach(URL.revokeObjectURL);urls=[];const day=$("day").value,list=punches.filter(p=>p.date===day&&p.slot===k).sort((a,b)=>a.ts-b.ts);let out="";
for(const p of list){const m=await media(p);let v="";if(m){const u=URL.createObjectURL(m.blob);urls.push(u);const video=m.type.startsWith("video");v=(video?`<video controls playsinline src="${u}"></video>`:`<img src="${u}" alt="Punch photo">`)+`<a href="${u}" download="daybook-${p.date}-${p.ts}.${m.type.includes("mp4")?"mp4":video?"webm":"jpg"}">Save ${video?"video":"photo"}</a>`}
out+=`<div class="card"><div class="muted">${hm(new Date(p.ts))} ${esc(p.location)}</div>${v}<textarea placeholder="Add remarks" onchange="remark('${p.id}',this.value)">${esc(p.description)}</textarea><button onclick="removePunch('${p.id}')">Delete</button></div>`}
$("dTitle").textContent=k==="OT"?"Overtime":k+" "+(slotsFor(day).find(x=>x[0]===k)?.[1]||"");$("dBody").innerHTML=out||'<p class="muted">Nothing punched here yet.</p>';if(!$("detail").open)$("detail").showModal()};
$("detail").onclose=()=>{$("dBody").innerHTML=""};
window.remark=(id,v)=>{punches.find(p=>p.id===id).description=v.trim();persist()};
window.removePunch=async id=>{if(!confirm("Delete this punch?"))return;const p=punches.find(x=>x.id===id);await db("readwrite",s=>s.delete(p.mediaId));punches=punches.filter(x=>x!==p);persist();render();openSlot(open)};
window.edit=id=>{const p=punches.find(x=>x.id===id),v=prompt("Activity description",p.description);if(v!==null){p.description=v.trim();persist();render()}};
window.toggle=(id,on)=>{tasks.find(x=>x.id===id).done=on?today():"";persist();tick()};
window.removeTask=id=>{tasks=tasks.filter(t=>t.id!==id);persist();render()};
$("addTask").onclick=()=>{const t=prompt("Task to add")?.trim();if(t){tasks.push({id:"t"+Date.now(),text:t,done:""});persist();render()}};
let stream,rec,blob,ts,geo,hold,facing="environment",session=0;
const show=b=>{blob=b;ts=Date.now();const u=URL.createObjectURL(b);$("preview").innerHTML=b.type.startsWith("video")?`<video controls playsinline src="${u}"></video>`:`<img src="${u}" alt="Preview">`;$("status").textContent="Captured. Save or retake."};
const stopCam=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null};
async function startCam(){const id=session;try{const c={video:{facingMode:facing}};const s=await navigator.mediaDevices.getUserMedia({...c,audio:true}).catch(()=>navigator.mediaDevices.getUserMedia(c));if(id!==session||!cam.open)return s.getTracks().forEach(t=>t.stop());stream=s;$("live").srcObject=s;$("status").textContent="Tap for photo, hold for video"}catch{$("status").textContent="Camera blocked. Allow it in browser settings, or use the file button below."}}
$("punch").onclick=()=>{const id=++session;blob=geo=null;ts=Date.now();$("preview").innerHTML=$("desc").value=$("file").value="";$("loc").value="";cam.showModal();startCam();
navigator.geolocation?.getCurrentPosition(p=>{if(id!==session)return;const c=p.coords;geo={lat:c.latitude,lon:c.longitude,accuracy:c.accuracy};$("loc").value||=`${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}`},()=>{},{enableHighAccuracy:true,timeout:12000})};
const end=()=>{session++;if(rec){rec.onstop=null;if(rec.state!=="inactive")rec.stop();rec=null}$("shutter").classList.remove("rec");stopCam()};
$("close").onclick=()=>cam.close();cam.onclose=end;
$("flip").onclick=()=>{facing=facing==="user"?"environment":"user";end();startCam()};
$("file").onchange=e=>e.target.files[0]&&show(e.target.files[0]);
const sh=$("shutter");sh.oncontextmenu=e=>e.preventDefault();
sh.onpointerdown=e=>{if(!stream)return;sh.setPointerCapture(e.pointerId);hold=setTimeout(()=>{hold=0;try{const chunks=[];rec=new MediaRecorder(stream);rec.ondataavailable=e=>chunks.push(e.data);rec.onstop=()=>{sh.classList.remove("rec");show(new Blob(chunks,{type:rec.mimeType||"video/mp4"}))};rec.start();sh.classList.add("rec");$("status").textContent="Recording. Release to stop."}catch{$("status").textContent="Video isn't supported here. Use the file button."}},400)};
sh.onpointerup=()=>{if(hold){clearTimeout(hold);hold=0;const v=$("live"),c=document.createElement("canvas");if(!v.videoWidth)return;c.width=v.videoWidth;c.height=v.videoHeight;c.getContext("2d").drawImage(v,0,0);c.toBlob(show,"image/jpeg",.84)}else if(rec?.state==="recording")rec.stop()};
sh.onpointercancel=()=>{clearTimeout(hold);hold=0;if(rec?.state==="recording")rec.stop()};
$("save").onclick=async()=>{if(!blob)return alert("Take a photo or video first.");const mediaId="m"+Date.now(),date=new Date(ts).toLocaleDateString("en-CA"),slot=slotAt(ts,slotsFor(date));
try{await db("readwrite",s=>s.put({id:mediaId,blob,type:blob.type}))}catch{return alert("Couldn't save. Your phone storage may be full.")}
snap();punches.push({id:"p"+Date.now(),date,slot,ts,mediaId,description:$("desc").value.trim(),location:$("loc").value,geo});persist();cam.close();$("day").value=date;render()};
const addRow=(x=["12:00","",""])=>{const d=document.createElement("div");d.className="card";d.innerHTML=`<input type="time" value="${esc(x[0])}" aria-label="Start time"><input value="${esc(x[1])}" placeholder="Activity"><input value="${esc(x[2])}" placeholder="Note"><button>Remove</button>`;d.querySelector("button").onclick=()=>d.remove();$("rows").append(d);return d};
$("editPlan").onclick=()=>{$("rows").innerHTML="";routine.forEach(x=>addRow(x));$("plan").showModal()};
$("addRow").onclick=()=>addRow().scrollIntoView();
$("savePlan").onclick=()=>{const l=[...$("rows").children].map(d=>[...d.querySelectorAll("input")].map(i=>i.value.trim())).filter(x=>x[0]).sort((a,b)=>a[0].localeCompare(b[0])).filter((x,i,a)=>!i||x[0]!==a[i-1][0]);routine=l;localStorage.setItem("db-routine",JSON.stringify(l));snap();$("plan").close();render()};
async function report(span){const {jsPDF}=window.jspdf||{};if(!jsPDF)return alert("Report tool not loaded. Connect to the internet and reopen.");const pdf=new jsPDF();let y=15;
const line=(t,s=10)=>{pdf.setFontSize(s);for(const r of pdf.splitTextToSize(String(t),180)){if(y>285){pdf.addPage();y=15}pdf.text(r,15,y);y+=s*.5}};
const base=$("day").value;for(let i=span-1;i>=0;i--){const d=new Date(base+"T12:00");d.setDate(d.getDate()-i);const day=d.toLocaleDateString("en-CA"),q=stat(day),ps=punches.filter(p=>p.date===day);if(span>1&&!ps.length&&!days[day])continue;
line(`${d.toDateString()}: ${q.pct}% completed (${q.n}/${q.total}), ${q.ot} overtime`,14);
for(const x of [...slotsFor(day),["OT","Overtime"]]){const mine=ps.filter(p=>p.slot===x[0]);if(x[0]!=="OT"||mine.length)line(`${mine.length?"[done]":"[   ]"} ${x[0]} ${x[1]}`);
for(const p of mine){const m=await media(p),video=m&&m.type.startsWith("video");line(`     ${hm(new Date(p.ts))} ${video?"(video, save it from the app) ":""}${p.description||""}`);
if(m&&!video){try{const img=await createImageBitmap(m.blob),c=document.createElement("canvas");c.width=400;c.height=400*img.height/img.width;c.getContext("2d").drawImage(img,0,0,c.width,c.height);const H=Math.min(60,40*c.height/c.width);if(y+H>285){pdf.addPage();y=15}pdf.addImage(c.toDataURL("image/jpeg",.7),"JPEG",22,y,H*c.width/c.height,H);y+=H+5}catch{}}}}y+=4}
pdf.save(`daybook-${span>1?"week":"day"}-${base}.pdf`)}
$("dayPdf").onclick=()=>report(1);$("weekPdf").onclick=()=>report(7);
async function autoReport(){if(!window.jspdf||!punches.length)return;const done=read("db-reported",""),now=new Date();
const due=[...new Set(punches.map(p=>p.date))].sort().filter(d=>d>done&&(d<today()||now.getHours()*60+now.getMinutes()>=mins(cfg.end))).pop();if(!due)return;
localStorage.setItem("db-reported",JSON.stringify(due));const keep=$("day").value;$("day").value=due;await report(1);$("day").value=keep}
$("openSet").onclick=()=>{$("start").value=cfg.start;$("end").value=cfg.end;$("rem").checked=cfg.reminders;set.showModal()};
$("saveSet").onclick=()=>{cfg={start:$("start").value||"04:00",end:$("end").value||"22:30",reminders:$("rem").checked};if(cfg.reminders&&window.Notification)Notification.requestPermission();persist();set.close();render()};
const toURL=b=>new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(b)});
$("backup").onclick=async()=>{const media=[];for(const m of await db("readonly",s=>s.getAll()))media.push({id:m.id,type:m.type,data:await toURL(m.blob)});const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify({routine,days,punches,tasks,settings:cfg,media})],{type:"application/json"}));a.download=`daybook-backup-${today()}.json`;a.click()};
$("restore").onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text()),ok=x=>/^\w+$/.test(x.id);if(!confirm("Replace current data with this backup?"))return;
for(const m of d.media){const b=await(await fetch(m.data)).blob();await db("readwrite",s=>s.put({id:m.id,type:m.type,blob:b}))}
punches=d.punches.filter(ok);tasks=d.tasks.filter(ok);cfg={...cfg,...d.settings};if(d.routine){routine=d.routine;days=d.days;localStorage.setItem("db-routine",JSON.stringify(routine));snap()}persist();set.close();render()}catch{alert("That file isn't a valid Daybook backup.")}};
$("clear").onclick=async()=>{if(!confirm("Delete all Daybook data on this phone?"))return;await db("readwrite",s=>s.clear());punches=[];tasks=[];persist();set.close();render()};
$("day").value=today();$("day").onchange=render;snap();render();autoReport();
let last="",seen=today();setInterval(()=>{tick();if(today()!==seen){if($("day").value===seen)$("day").value=today();seen=today();render()}autoReport();const d=new Date(),key=d.toDateString()+d.getHours();if(cfg.reminders&&d.getMinutes()===0&&key!==last){last=key;if(window.Notification?.permission==="granted")navigator.serviceWorker?.ready.then(r=>r.showNotification("Daybook check-in",{body:"Punch your last hour."}))}},20000);
navigator.storage?.persist?.();navigator.serviceWorker?.register("sw.js").catch(()=>{});
