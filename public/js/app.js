/* ================= START, AUTH, ROUTING ================= */
const V={
 start:()=>`<section class="hero-grid" id="hero"><div class="hero-brand" id="heroBrand">${heroShowcase()}</div><div class="card hero-auth" id="auth">${authCard()}</div></section>`,
 admin:V_admin,aapprovals:V_aapprovals,abusinesses:V_abusinesses,asuspend:V_asuspend,avouchers:V_avouchers,ablacklist:V_ablacklist,azones:V_azones,areports:V_areports,aadmins:V_aadmins,aorders:V_aorders,
 partner:V_partner,pproducts:V_pproducts,pperformance:V_pperformance,
 rider:V_rider,rperformance:V_rperformance,
 customer:V_customer,menu:V_menu,cart:V_cart,orders:V_orders,favs:V_favs,account:V_account};

const ROLE_OF={
 start:null,
 admin:'admin',aapprovals:'admin',abusinesses:'admin',asuspend:'admin',avouchers:'admin',ablacklist:'admin',azones:'admin',areports:'admin',aadmins:'admin',aorders:'admin',
 partner:'partner',pproducts:'partner',pperformance:'partner',
 rider:'rider',rperformance:'rider',
 customer:'customer',menu:'customer',cart:'customer',orders:'customer',favs:'customer',account:'customer'
};

const PATHS={
 start:()=>S.mode==='register'?'/register':'/login',
 admin:'/admin/dashboard',aapprovals:'/admin/approvals',abusinesses:'/admin/businesses',asuspend:'/admin/suspensions',avouchers:'/admin/vouchers',
 ablacklist:'/admin/blacklist',azones:'/admin/zones',areports:'/admin/reports',aadmins:'/admin/admins',aorders:'/admin/orders',
 partner:'/partner/business',pproducts:'/partner/products',pperformance:'/partner/performance',
 rider:'/rider/deliveries',rperformance:'/rider/performance',
 customer:'/customer/discover',menu:arg=>'/customer/business/'+(arg??S.arg??''),cart:'/customer/cart',orders:'/customer/orders',favs:'/customer/favorites',account:'/customer/account'
};

function viewToPath(v,arg){const p=PATHS[v];return typeof p==='function'?p(arg):(p||'/')}

function pathToView(pathname){
 const clean=String(pathname||'/').replace(/\/+$/,'')||'/';
 if(clean==='/'||clean==='/login')return{v:'start',mode:'login'};
 if(clean==='/register')return{v:'start',mode:'register'};
 const mBiz=clean.match(/^\/customer\/business\/(\d+)$/);
 if(mBiz)return{v:'menu',arg:+mBiz[1]};
 const aliases={'/admin':'admin','/partner':'partner','/rider':'rider','/customer':'customer'};
 if(aliases[clean])return{v:aliases[clean]};
 for(const[k,p]of Object.entries(PATHS)){if(typeof p==='string'&&p===clean)return{v:k}}
 return null}

function navFor(u){
 if(!u)return[];
 if(u.role==='admin'){
  const ad=by('Admin','admin_id',u.id),sup=ad&&ad.role==='Super Admin';
  return[['Dashboard','admin'],['Approvals','aapprovals'],['Businesses','abusinesses'],['Suspensions','asuspend'],['Vouchers','avouchers'],['Blacklist','ablacklist'],['Zones','azones'],['Reports','areports'],['Orders','aorders'],...(sup?[['Admins','aadmins']]:[])]}
 if(u.role==='partner'){
  const b=myBiz(),ok=b&&b.status!=='Rejected';
  return ok?[['My business','partner'],['Products','pproducts'],['Performance','pperformance']]:[['My business','partner']]}
 if(u.role==='rider')return[['Deliveries','rider'],['Performance','rperformance']];
 return[['Discover','customer'],['Cart','cart'],['Orders','orders'],['Favorites','favs'],['Account','account']]}

const ROLE_COPY={
 customer:{ic:'🛍️',h:'Your whole neighborhood, in one cart.',lead:'Order from local restaurants and pharmacies in your zone with live tracking and transparent pricing.',pts:[['One cart across businesses','Combine items from multiple neighborhood spots in a single checkout.'],['Live ETA & auto-refresh','Watch each delivery step update automatically from pickup to drop-off.'],['Wallet, cards & vouchers','Pay your way with instant refunds to your wallet if an order is cancelled.']]},
 partner:{ic:'🏪',h:'Bring your business online in minutes.',lead:'Manage your menu, launch product discounts, and track revenue and customer reviews from one place.',pts:[['Real-time menu & promos','Toggle product availability and set discounts up to 50% with one click.'],['Sales & product insights','Visualize top-performing items and export your sales reports to CSV.'],['Verified customer feedback','Read ratings and reviews from real delivered orders.']]},
 rider:{ic:'🛵',h:'Deliver on your schedule, track every pound.',lead:'Switch your availability anytime, pick up orders in your zone, and monitor earnings and ratings.',pts:[['Clear step-by-step deliveries','See pickup business, customer address, and progress at a glance.'],['Instant status updates','Mark orders Picked Up and Delivered with one tap.'],['Earnings & speed summary','Review completed deliveries, average times, and customer ratings.']]},
 admin:{ic:'🛡️',h:'Keep the platform healthy, fast, and fair.',lead:'Oversee approvals, zones, vouchers, order reconciliation, and live analytics across every neighborhood.',pts:[['Platform health & reconciliation','Spot mismatched order totals and rider shortages immediately.'],['Zone & revenue insights','Compare zones, daily revenue, top products, and top riders with charts.'],['Governance & audit ready','Approve businesses, manage blacklists, and export reports to CSV.']]}
};
function heroShowcase(){
 const r=ROLE_COPY[S.role]||ROLE_COPY.customer,zs=T('Zone').slice(0,8);
 return`<div class="hero-logo"><div class="mark" role="img" aria-label="5_STACK logo"></div><div><div class="brand-word">5_STACK</div><div class="brand-tag">Local Delivery &amp; Fulfillment</div></div></div><div class="hero-badge" aria-hidden="true">${r.ic}</div><h1>${r.h}</h1><p class="lead">${r.lead}</p><div class="hero-steps">${r.pts.map((p,i)=>`<div class="hero-step"><span class="hero-num">${i+1}</span><div><b>${p[0]}</b><span>${p[1]}</span></div></div>`).join('')}</div>${zs.length?`<div class="zone-strip">${zs.map(z=>`<span class="zone-pill">📍 ${z.zone_name}</span>`).join('')}</div>`:''}`}
function setAuthRole(x){S.role=x;if(x==='admin')S.mode='login';if(typeof history!=='undefined'&&history.replaceState)try{history.replaceState({v:'start'},'',S.mode==='register'?'/register':'/login')}catch(e){}const b=$('#heroBrand'),a=$('#auth');if(b){b.innerHTML=heroShowcase();if(typeof applyI18n==='function')applyI18n(b)}if(a){a.innerHTML=authCard();if(typeof applyI18n==='function')applyI18n(a)}}
function setAuthMode(m){
 S.mode=m;
 if(m==='register'&&S.role==='admin')S.role='customer';
 if(typeof history!=='undefined'&&history.replaceState)try{history.replaceState({v:'start'},'',m==='register'?'/register':'/login')}catch(e){}
 const b=$('#heroBrand'),a=$('#auth');if(b){b.innerHTML=heroShowcase();if(typeof applyI18n==='function')applyI18n(b)}if(a){a.innerHTML=authCard();if(typeof applyI18n==='function')applyI18n(a)}}

function authCard(){const{role:r,mode:m}=S,reg=m==='register'&&r!=='admin';const ph='maxlength=11 inputmode=numeric';
 const roles=[['customer','🛍️','Customer'],['partner','🏪','Partner'],['rider','🛵','Rider'],['admin','🛡️','Admin']];
 const extra=!reg?'':`<div class="row">${fld('f-fname','First name','text','maxlength=30 autocomplete=given-name')}${fld('f-lname','Last name','text','maxlength=30 autocomplete=family-name')}</div>`+fld('f-mail','Email','email')+fld('f-dob','Date of birth','date')+fld('f-phone','Phone','tel',ph,'11 digits')+(r==='rider'?sel('f-veh',['Motorcycle','Bicycle','Car'],'Vehicle')+fld('f-plate','Plate number')+fld('f-lic','License number')+sel('f-zone',T('Zone').map(z=>[z.zone_id,z.zone_name]),'Zone'):'');
 return`<h3>${reg?'Create your account':'Welcome back'}</h3><div class="role-grid" role="group" aria-label="Role">${roles.map(([k,ic,lb])=>`<button type="button" class="role-card" aria-pressed="${k===r}" onclick="setAuthRole('${k}')"><span class="ric" aria-hidden="true">${ic}</span><span>${lb}</span></button>`).join('')}</div>
 ${r==='admin'?'':`<div class="seg" role="group" aria-label="Mode"><button type="button" aria-pressed="${!reg}" onclick="setAuthMode('login')">Log in</button><button type="button" aria-pressed="${reg}" onclick="setAuthMode('register')">Register</button></div>`}
 ${fld('f-user','Username','text','autocomplete=username')}<div class="fld"><label for="f-pass">Password</label><div class="pw"><input id="f-pass" type="password" autocomplete="current-password" aria-describedby="e-f-pass"><button type="button" onclick="const i=$('#f-pass');i.type=i.type==='password'?'text':'password';this.textContent=i.type==='password'?'Show':'Hide'">Show</button></div><div class="err" id="e-f-pass" role="alert"></div></div>${extra}
 <button class="btn" style="width:100%" onclick="submitAuth()">${reg?'Create account':'Log in'}</button>`}

function go(v,arg,opts={}){
 stopOrderPoll();closeDrawer();
 if(!V[v])v=user?user.role:'start';
 if(arg!==undefined)S.arg=arg;
 const g=ROLE_OF[v];
 if(g&&(!user||user.role!==g)){toast(-3,'Sign in with a '+g+' account to open that page.');v='start';S.mode='login'}
 if(v==='aadmins'&&user&&user.role==='admin'){const ad=by('Admin','admin_id',user.id);if(!ad||ad.role!=='Super Admin'){toast(-3,'Only a Super Admin can open Admins.');v='admin'}}
 cur=v;
 const targetPath=viewToPath(v,S.arg);
 if(typeof history!=='undefined'&&!opts.fromPop){
  try{
   const curPath=typeof location!=='undefined'?location.pathname:'';
   if(opts.replace)history.replaceState({v,arg:S.arg},'',targetPath);
   else if(curPath!==targetPath)history.pushState({v,arg:S.arg},'',targetPath);
  }catch(e){}}
 try{sessionStorage.setItem('5s_view',JSON.stringify({v,arg:S.arg}))}catch(e){}
 $('#app').innerHTML=V[v]();
 $('#nav').innerHTML=user?navFor(user).map(([t,x])=>`<button ${cur===x||(cur==='menu'&&x==='customer')?'aria-current=true':''} onclick="go('${x}')">${t}</button>`).join(''):'';
 const whoEl=$('#who'),ctxEl=$('#ctxBar');
 if(user){
  const nm=dec(uname(user.id)),ini=nm.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('')||'U';
  whoEl.innerHTML=`<span class="ava" aria-hidden="true">${ini}</span><span>${nm.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</span>`;
  if(ctxEl){
   if(user.role==='customer'){
    const a=actAddr(),cObj=cu(),ct=myCart(),cnt=ct?cartLines(ct).reduce((q,l)=>q+Number(l.quantity||0),0):0;
    ctxEl.hidden=false;
    ctxEl.innerHTML=`<button type="button" class="ctx-pill" onclick="go('account')" title="Change active address">📍 ${a?zn(a.zone_id):'Add address'}</button><button type="button" class="ctx-pill wallet" onclick="go('account')" title="Wallet balance">💳 ${cObj?m$(cObj.wallet_balance):'EGP 0'}</button><button type="button" class="ctx-pill cart" onclick="go('cart')" title="Open cart">🛒 ${cnt}</button>`;
   }else{ctxEl.hidden=true;ctxEl.innerHTML=''}}
 }else{whoEl.innerHTML='';if(ctxEl){ctxEl.hidden=true;ctxEl.innerHTML=''}}
 $('#out').hidden=!user;
 if(document.documentElement&&document.querySelector('header'))document.documentElement.style.setProperty('--hh',document.querySelector('header').offsetHeight+'px');
 if(typeof applyI18n==='function'){applyI18n($('#app'));applyI18n($('#nav'));if(ctxEl)applyI18n(ctxEl)}
 if(typeof syncLangUI==='function')syncLangUI();
 if(cur==='orders'&&user&&user.role==='customer'&&S.autoRefresh!==false)startOrderPoll();
 if(!opts.keepScroll)window.scrollTo(0,0)}

if(typeof window!=='undefined'&&window.addEventListener){
 window.addEventListener('popstate',()=>{
  const parsed=pathToView(typeof location!=='undefined'?location.pathname:'/');
  if(!parsed){go(user?user.role:'start',undefined,{fromPop:true});return}
  if(parsed.mode)S.mode=parsed.mode;
  go(parsed.v,parsed.arg,{fromPop:true})})}

const REGBAD={[-1]:'Some details are not valid. Check the marked fields and try again.',[-2]:'This username, email, plate number or license number is already registered. Choose another one.'};
async function submitAuth(){const{role:r,mode:m}=S,reg=m==='register'&&r!=='admin',rules=[['f-user'],['f-pass']];
 if(reg){rules.push(['f-fname'],['f-lname'],['f-mail','mail'],['f-dob'],['f-phone','phone']);if(r==='rider')rules.push(['f-plate'],['f-lic'])}
 if(!check(rules))return toast(-1);
 const body={role:r,username:val('f-user'),password:$('#f-pass').value};
 if(reg)Object.assign(body,{first_name:val('f-fname'),last_name:val('f-lname'),email:val('f-mail'),dob:val('f-dob'),phone:val('f-phone')},r==='rider'?{vehicle_type:val('f-veh'),plate_no:val('f-plate'),license_no:val('f-lic'),zone_id:+val('f-zone')}:{});
 const res=await api(reg?'/api/register':'/api/login',body);
 if(res.offline)return toast(-1,NET);
 if(res.code!==0)return toast(res.code,res.message||(reg?REGBAD[res.code]:undefined));
 user={id:res.user.id,role:res.user.role};
 if(!(await refresh())){user=null;return}
 ok(reg?'Account created. Welcome, '+dec(uname(user.id))+'!':'Welcome back, '+dec(uname(user.id))+'.');go(user.role)}

async function logout(){stopOrderPoll();await api('/api/logout',{});user=null;S={role:'customer',mode:'login'};DB=emptyDB();X={};BIZ_REV={};try{sessionStorage.removeItem('5s_view')}catch(e){}go('start',undefined,{replace:true})}

async function init(){
 $('#app').innerHTML='<div class="page"><p class="sub">Loading…</p></div>';
 const pub=await api('/api/public');
 if(pub.offline||pub.code!==0){$('#app').innerHTML='<div class="page"><div class="alert">▲ '+NET+'</div><button class="btn" onclick="init()">Try again</button></div>';return}
 PUBZ=pub.zones||[];DB=emptyDB();
 const parsed=pathToView(typeof location!=='undefined'?location.pathname:'/');
 const me=await api('/api/me');if(me.today)TODAY=me.today;
 if(me.user){user=me.user;
  if(await refresh()){
   if(parsed&&parsed.v!=='start'&&ROLE_OF[parsed.v]===user.role){return go(parsed.v,parsed.arg,{replace:true})}
   return go(user.role,undefined,{replace:true})}
  user=null;DB=emptyDB()}
 if(parsed&&parsed.mode)S.mode=parsed.mode;
 go('start',undefined,{replace:true})}
init();
