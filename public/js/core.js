/* 5_STACK · core: state, server calls, helpers shared by every page.
 * The page never edits data itself. It asks the server (which calls the Milestone 2
 * procedures), then reloads the rows this user is allowed to see. */
const TABLES=['Zone','Users','User_Phone','Admin','Partner','Rider','Customer','Address','Card','Business','Business_Phone','Restaurant','Pharmacy','Blacklist','Product','Favorite_Business','Favorite_Product','Voucher','Cart','CartItem','Orders','SubOrder','Delivery','Payment','Feedback'];
let DB={},X={},INS=null,PP=null,RP=null,BIZ_REV={},PUBZ=[],TODAY=new Date().toISOString().slice(0,10);
let ORD_POLL=null,ORD_POLL_BUSY=false,ORD_LAST='';
const emptyDB=()=>{const d={};TABLES.forEach(t=>d[t]=[]);d.Zone=PUBZ;return d};
const $=(s,r=document)=>r.querySelector(s),dlg=$('#dlg');
let user=null,cur='start',S={role:'customer',mode:'login'};
/* The server HTML-escapes every text value it sends, so dec() turns it back for textContent. */
const dec=s=>String(s??'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');

/* ---------- talking to the server ---------- */
async function api(path,body){
 try{
  const res=await fetch(path,body===undefined?{credentials:'same-origin'}:{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j=await res.json().catch(()=>({code:-1}));
  if(res.status===401)j.auth=true;
  return j}
 catch(e){return{code:-1,offline:true}}}
const qs=o=>'?'+new URLSearchParams(o);
const NET='Cannot reach the server. Check that it is running (npm start), then try again.';
async function sessionLost(){stopOrderPoll();user=null;S={role:'customer',mode:'login'};DB=emptyDB();X={};BIZ_REV={};go('start');toast(-3,'Your session ended. Please sign in again.');return false}
/* Reload the rows this user may see, plus the extra reports of their role. */
async function refresh(){
 const r=await api('/api/state');
 if(r.auth)return sessionLost();
 if(r.offline){toast(-1,NET);return false}
 if(r.code!==0)return false;
 DB=r.data;X=r.extra||{};TODAY=r.today;
 await loadExtras();return true}
const dFrom=()=>addDays(TODAY,-120);
async function loadExtras(){
 if(!user)return;
 if(user.role==='admin')INS=await api('/api/admin/insights'+qs({from:S.rf||dFrom(),to:S.rt||TODAY,day:S.rd||TODAY}));
 if(user.role==='partner')PP=await api('/api/partner/performance'+qs({from:S.pf||dFrom(),to:S.pt||TODAY}));
 if(user.role==='rider')RP=await api('/api/rider/performance'+qs({from:S.sf||dFrom(),to:S.st||TODAY}));
 if(user.role==='customer'){S.pv=null;
  /* The cart total (items, delivery fees, voucher discount) is built by the database, not here. */
  if(X.activeCartId){const r=await api('/api/customer/cart-preview'+(S.vid?qs({voucher_id:S.vid}):''));if(r.auth)return sessionLost();S.pv=r.code===0?r:null}}}
const reapply=async()=>{await loadExtras();rr()};
const setVoucher=async v=>{S.vid=v;S.pm=val('pm');await loadExtras();rr()};
/* One call for every action: send it, show the message that matches the return code, reload, redraw.
   opt.bad = messages for specific codes, opt.tab = page state to set, opt.go = page to open. */
async function act(path,body,okMsg,opt={}){
 const r=await api(path,body||{});
 if(r.auth){await sessionLost();return r}
 if(r.offline){toast(-1,NET);return r}
 if(r.code!==0){toast(r.code,r.message||(opt.bad&&opt.bad[r.code])||RC[r.code]);return r}
 await refresh();
 if(opt.tab)Object.assign(S,opt.tab);
 if(okMsg)ok(typeof okMsg==='function'?okMsg(r):okMsg);
 if(opt.go)go(opt.go);else rr();
 return r}

/* ---------- data helpers (read-only rows from the server) ---------- */
const T=t=>DB[t],by=(t,k,v)=>DB[t].find(r=>r[k]===v),all=(t,f)=>DB[t].filter(f);
const p2=n=>String(n).padStart(2,'0');
const fn=u=>u.first_name+' '+u.last_name,uname=id=>{const u=by('Users','user_id',id);return u?fn(u):'Unknown user'};
const m$=n=>{const v=(Math.round(n*100)/100).toLocaleString('en-US');return(typeof isAr==='function'&&isAr())?v+' ج.م':'EGP '+v};
const zn=id=>by('Zone','zone_id',id).zone_name,biz=id=>by('Business','business_id',id),prod=id=>by('Product','product_id',id);
const now=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+' '+p2(d.getHours())+':'+p2(d.getMinutes())};
const D=s=>new Date(s.replace(' ','T')),mins=(a,b)=>Math.round((D(b)-D(a))/6e4);
const fdt=s=>s?D(s).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'–';
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const btype=b=>by('Restaurant','business_id',b.business_id)?'Restaurant':'Pharmacy';
const bcat=b=>{const r=by('Restaurant','business_id',b.business_id);return r?r.food_category+' · '+r.cuisine_type:'Pharmacy · '+by('Pharmacy','business_id',b.business_id).pharmacy_type};
const fbOf=bid=>T('Feedback').filter(f=>{const s=by('SubOrder','suborder_id',f.suborder_id);return s&&s.business_id===bid});
const rate=bid=>{const r=(X.ratings||[]).find(x=>x.business_id===bid);return r&&r.avg_rating!=null?Number(r.avg_rating):null},stars=r=>r==null?'No ratings yet':r.toFixed(1)+' ★';
const hrs=b=>b.opening_hour===b.closing_hour?'Open 24 hours':b.opening_hour+' – '+b.closing_hour;
const openNow=b=>{if(b.opening_hour===b.closing_hour)return true;const d=new Date(),t=p2(d.getHours())+':'+p2(d.getMinutes());return b.opening_hour<b.closing_hour?(t>=b.opening_hour&&t<b.closing_hour):(t>=b.opening_hour||t<b.closing_hour)};
const price=p=>p.price-p.discount_amount;
const orderCalc=o=>all('SubOrder',s=>s.order_id===o.order_id).reduce((a,s)=>a+s.total_price+s.delivery_fee,0)-o.discount_amount;
const orderCust=o=>by('Cart','cart_id',o.cart_id).customer_id;
const validV=v=>v.status==='Unused'&&v.expiry_date>=TODAY;
const sold=(o)=>o.status!=='Cancelled';
const inR=(d,a,b)=>d&&d.slice(0,10)>=a&&d.slice(0,10)<=b;
/* ---------- messages: the return code picks the text (Table 3.1) ---------- */
const RC={0:'Done.',[-1]:'Some input is not valid. Fix the marked fields and try again.',[-2]:'That value already exists. Choose another one.',[-3]:'Your account is not allowed to do this. Contact support.',[-4]:'This cannot be done in its current status.',[-5]:'This business does not deliver to your active address. Change your active address or choose another business.',[-6]:'You can order at most 10 of one product. Lower the quantity.',[-7]:'Your wallet balance is not enough. Choose Cash or Card.',[-8]:'No rider is available in your zone right now. Try again in a few minutes.',[-9]:'Your cart is empty. Add products before checking out.'};
function toast(code,txt){const t=$('#toast');if(!t)return;const ok_=code===0,ar=typeof isAr==='function'&&isAr();const raw=dec(txt||(ar&&typeof AR_RC!=='undefined'&&AR_RC[code])||RC[code]);const msg=typeof tr==='function'?tr(raw):raw;const ic=$('#tico'),ti=$('#ttit'),ms=$('#tmsg');if(ic&&ti&&ms){ic.textContent=ok_?'✓':'!';ti.textContent=ok_?(ar?'تم':'Done'):(ar?'يرجى المراجعة':'Action needed');ms.textContent=msg}else{t.textContent=msg}t.className=ok_?'show':'show bad';clearTimeout(toast.h);toast.h=setTimeout(()=>{t.className=''},5500)}
const ok=t=>toast(0,t);
function ask(t,m,f,lab){const T_=typeof tr==='function'?tr:x=>x;$('#dt').textContent=T_(dec(t));$('#dm').textContent=T_(dec(m));$('#dwrap').hidden=!lab;$('#dlab').textContent=lab?T_(lab):'';$('#dinp').value='';$('#derr').textContent='';
 $('#dok').onclick=()=>{const v=$('#dinp').value.trim();if(lab&&!v){$('#derr').textContent=T_('Required.');return}dlg.close();f(v)};dlg.showModal()}
/* ---------- ui helpers ---------- */
const ST={Active:'●',Available:'●',Delivered:'✓',Pending:'◐',Assigned:'◐','Picked Up':'▶',Placed:'◐','In Progress':'▶',Suspended:'■',Rejected:'✕',Cancelled:'✕',Inactive:'○',Unavailable:'○',Blacklisted:'■',Expired:'○',Unused:'●',Used:'○','Not registered':'○'};
const tag=s=>`<span class="tag">${ST[s]||'●'} ${s}</span>`;
const table=(c,r,empty='Nothing to show yet.')=>r.length?`<div class="scroll"><table><thead><tr>${c.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${r.map(x=>`<tr>${x.map(y=>`<td>${y??''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:`<p class="sub" style="color:inherit">${empty}</p>`;
const sel=(id,o,l,v)=>`<div class="fld"><label for="${id}">${l}</label><select id="${id}">${o.map(x=>{const[a,b]=Array.isArray(x)?x:[x,x];return`<option value="${a}" ${String(a)===String(v)?'selected':''}>${b}</option>`}).join('')}</select><div class="err" aria-hidden="true"></div></div>`;
const fld=(id,l,t='text',x='',hint='',v='')=>`<div class="fld"><label for="${id}">${l}</label><input id="${id}" type="${t}" value="${String(v).replace(/"/g,'&quot;')}" ${x} aria-describedby="e-${id}"><div class="err" id="e-${id}" role="alert">${hint}</div></div>`;
const btypeIcon=t=>{const ar=typeof isAr==='function'&&isAr();return t==='Pharmacy'?(ar?'💊 صيدلية':'💊 Pharmacy'):(ar?'🍽️ مطعم':'🍽️ Restaurant')};
const head=(crumb,title,q,act='',ic='')=>`<div class="crumb">${crumb}</div><div class="page-banner"><div class="banner-in"><div class="banner-left">${ic?`<span class="banner-ico" aria-hidden="true">${ic}</span>`:''}<div><h2 class="title">${title}</h2>${q?`<p class="q">${q}</p>`:''}</div></div>${act?`<div class="banner-act">${act}</div>`:''}</div></div>`;
const back=`<a href="/customer/discover" onclick="go('customer');return false">Home</a>`;
const KPI=(l,n,s,d)=>`<div class="${d===1?'dark':d===2?'hl':'card'} kpi"><div class="sub">${l}</div><div class="n">${n}</div><div class="sub">${s}</div></div>`;
const steps=st=>st==='Cancelled'?tag('Cancelled'):`<div class="steps">${['Assigned','Picked Up','Delivered'].map((x,i)=>`<div class="${i<=['Assigned','Picked Up','Delivered'].indexOf(st)?'on':''}">${x}</div>`).join('')}</div>`;
const TABS=(key,items)=>{const s=S[key]||0;return`<div class="tabs" role="tablist">${items.map((t,i)=>`<button role="tab" aria-selected="${i===s}" onclick="tab(this,'${key}',${i})">${t[0]}</button>`).join('')}</div>`+items.map((t,i)=>`<div class="view ${i===s?'on':''}" data-t="${i}">${t[1]}</div>`).join('')};
function tab(b,k,i){S[k]=i;[...b.parentNode.children].forEach(x=>x.setAttribute('aria-selected',x===b));document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',+v.dataset.t===i))}
function check(rules){let okk=true,first;for(const[id,type]of rules){const el=$('#'+id),v=el.value.trim();let m='';
 if(!v)m='Required.';else if(type==='phone'&&!/^\d{11}$/.test(v))m='Enter exactly 11 digits, for example 01012345678.';else if(type==='card'&&!/^\d{16}$/.test(v.replace(/\s/g,'')))m='Enter all 16 digits of the card.';else if(type==='num'&&!(+v>0))m='Enter a number above 0.';else if(type==='mail'&&!/^\S+@\S+\.\S+$/.test(v))m='Enter a valid email address.';else if(type==='name'&&v.split(/\s+/).length<2)m='Enter your first and last name, for example Ahmed Samir.';
 $('#e-'+id).textContent=m&&typeof tr==='function'?tr(m):m;el.setAttribute('aria-invalid',!!m);if(m){okk=false;first=first||el}}
 if(first)first.focus();return okk}
const val=id=>$('#'+id).value.trim(),rr=()=>{const y=window.scrollY;go(cur);window.scrollTo(0,y)};
/* ---------- shared SVG bar chart component (works on light .card and .dark surfaces) ---------- */
function barChart(items,opt={}){
 if(!items||!items.length)return'';
 const w=opt.w||540,lw=opt.labelW||160,vw=opt.valW||108,rh=opt.rh||34,bw=Math.max(80,w-lw-vw);
 const mx=Math.max(...items.map(i=>Number(i.v)||0),1),maxCh=Math.max(12,Math.floor(lw/7.6)),col=opt.color||'#D6822D';
 const escTxt=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const clip=s=>{const t=dec(s);return escTxt(t.length>maxCh?t.slice(0,maxCh-1).trimEnd()+'…':t)};
 const bars=items.map((it,i)=>{
  const y=i*rh+4,v=Number(it.v)||0,len=v>0?Math.max(5,v/mx*bw):0,fill=it.color||col;
  const tip=dec(it.tip||(dec(it.label)+': '+dec(it.txt))).replace(/"/g,'&quot;');
  return`<g tabindex="0" role="listitem" aria-label="${tip}" data-tip="${tip}"><text x="0" y="${y+19}" class="ax2">${clip(it.label)}</text><rect x="${lw}" y="${y+5}" width="${bw}" height="20" rx="6" class="bar-bg"/>${len?`<rect x="${lw}" y="${y+5}" width="${len.toFixed(1)}" height="20" rx="6" fill="${fill}"/>`:''}<text x="${lw+bw+10}" y="${y+20}" class="dlab" text-anchor="start">${it.txt}</text></g>`}).join('');
 return`<div class="chart-wrap"><svg viewBox="0 0 ${w} ${items.length*rh+8}" width="100%" role="list" aria-label="${opt.aria||'Bar chart'}">${bars}</svg></div>`}
/* ---------- auto-refresh for customer order status ---------- */
const hms=()=>{const d=new Date();return p2(d.getHours())+':'+p2(d.getMinutes())+':'+p2(d.getSeconds())};
const orderSig=()=>JSON.stringify([X.orders||[],X.suborders||[]]);
function stopOrderPoll(){if(ORD_POLL){clearInterval(ORD_POLL);ORD_POLL=null}}
function startOrderPoll(){stopOrderPoll();if(!ORD_LAST)ORD_LAST=hms();ORD_POLL=setInterval(()=>pollOrders(false),15000)}
async function pollOrders(force){
 if(!user||user.role!=='customer'||cur!=='orders'||ORD_POLL_BUSY)return;
 if(!force){
  if(S.autoRefresh===false||document.hidden||(dlg&&dlg.open))return;
  const ae=document.activeElement;
  if(ae&&$('#app')&&$('#app').contains(ae)&&['INPUT','TEXTAREA','SELECT'].includes(ae.tagName))return}
 ORD_POLL_BUSY=true;
 try{
  const before=orderSig(),r=await api('/api/state');
  if(r.auth){stopOrderPoll();return sessionLost()}
  if(r.code!==0)return;
  DB=r.data;X=r.extra||{};TODAY=r.today;ORD_LAST=hms();
  if(cur!=='orders')return;
  const after=orderSig();
  if(before!==after){rr();ok('Order status updated.')}
  else{const el=$('#ord-sync');if(el)el.textContent=(S.autoRefresh===false?'Paused':'Auto-refreshes every 15s')+' · Last checked '+ORD_LAST}
 }finally{ORD_POLL_BUSY=false}}
async function refreshOrdersNow(){await pollOrders(true);if(cur==='orders'){const el=$('#ord-sync');if(el)el.textContent=(S.autoRefresh===false?'Paused':'Auto-refreshes every 15s')+' · Last checked '+ORD_LAST}}
function toggleOrderPoll(){S.autoRefresh=S.autoRefresh===false;if(S.autoRefresh)startOrderPoll();else stopOrderPoll();rr()}
if(document.addEventListener){document.addEventListener('visibilitychange',()=>{if(!document.hidden&&user&&user.role==='customer'&&cur==='orders'&&S.autoRefresh!==false)pollOrders(false)})}
/* ---------- CSV export & print helpers ---------- */
function csvCell(v){
 const raw=dec(String(v??'').replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
 return/[",\r\n]/.test(raw)?'"'+raw.replace(/"/g,'""')+'"':raw}
function downloadCSV(filename,headers,rows){
 if(!rows||!rows.length)return toast(-1,'Nothing to export yet.');
 const lines=[headers.map(csvCell).join(','),...rows.map(r=>r.map(csvCell).join(','))];
 const blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8;'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
 ok('Exported '+filename)}
function printPage(){window.print()}
/* ---------- theme toggle (Light / Dark mode) ---------- */
function syncThemeBtn(){
 const b=$('#themeBtn');if(!b)return;
 const dark=document.documentElement&&document.documentElement.dataset&&document.documentElement.dataset.theme==='dark';
 const ar=typeof isAr==='function'&&isAr();b.textContent=dark?(ar?'☀️ فاتح':'☀️ Light'):(ar?'🌙 داكن':'🌙 Dark');
 b.setAttribute('aria-pressed',String(dark))}
function toggleTheme(){
 const curT=document.documentElement&&document.documentElement.dataset?document.documentElement.dataset.theme:'light';
 const next=curT==='dark'?'light':'dark';
 if(document.documentElement&&document.documentElement.dataset)document.documentElement.dataset.theme=next;
 try{localStorage.setItem('5s_theme',next)}catch(e){}
 syncThemeBtn()}
if(document.addEventListener)document.addEventListener('DOMContentLoaded',syncThemeBtn);
syncThemeBtn();
