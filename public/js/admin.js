/* ================= ADMIN ================= */
const admCtx=()=>{const ap=X.adminProfile,ad=ap?{admin_id:ap.admin_id,role:ap.role,zone_id:ap.zone_id}:by('Admin','admin_id',user.id),sup=ad.role==='Super Admin',zid=ad.zone_id,inZ=b=>sup||b.zone_id===zid;return{ad,sup,zid,inZ}};
const admBack=`<a href="/admin/dashboard" onclick="go('admin');return false">Home</a>`;

function V_admin(){
 const{ad,sup,zid,inZ}=admCtx();
 const bad=X.reconcile||[],H=X.health||{},ords=T('Orders'),live=ords.filter(o=>o.status==='Placed'||o.status==='In Progress').length;
 const pend=(X.pending||[]).filter(p=>{const b=biz(p.business_id);return b&&inZ(b)}),rid=T('Rider');
 const links=[
  ['Approvals',pend.length+' waiting','aapprovals'],
  ['Businesses','Browse all business profiles','abusinesses'],
  ['Suspensions','Suspend or reinstate','asuspend'],
  ['Vouchers','Issue and view active','avouchers'],
  ['Blacklist','Manage customer restrictions','ablacklist'],
  ['Zones',T('Zone').length+' delivery zones','azones'],
  ['Reports','Charts and platform insights','areports'],
  ['Orders Explorer',ords.length+' orders','aorders'],
  ...(sup?[['Admins',T('Admin').length+' admin accounts','aadmins']]:[])
 ];
 return head('<b>Home</b>','Hello, '+(X.adminProfile?X.adminProfile.admin_name:uname(user.id))+' · '+ad.role+(zid?' · '+(X.adminProfile&&X.adminProfile.zone_name||zn(zid)):''),'Is the platform healthy today, and is anything wrong?',`<button class="btn sm" onclick="go('areports')">View reports</button><button class="btn sm alt" onclick="go('aorders')">Orders explorer</button>`,'📊')+`<div class="page">
 ${bad.length?`<div class="alert">▲ ${bad.length} order${bad.length>1?'s have':' has'} totals that do not match: #${bad.map(o=>o.order_id).join(', #')}. Check them before payouts.</div>`:`<div class="alert ok">● All ${ords.length} order totals match their parts. Nothing needs fixing.</div>`}
 <div class="kpis">${KPI('Orders today',H.orders_today??0,ords.length+' in total, '+live+' still open, '+ords.filter(o=>o.status==='Cancelled').length+' cancelled')}${KPI('Waiting for approval',pend.length,'Businesses',1)}${KPI('Sales value',m$(ords.filter(sold).reduce((a,o)=>a+o.total_amount,0)),'Orders not cancelled',2)}${KPI('Riders available',(H.available_riders??0)+' / '+rid.length,(H.avg_delivery_time_today!=null?'Avg delivery today '+Math.round(H.avg_delivery_time_today)+' min · ':'No deliveries finished today · ')+(H.low_ratings_today||0)+' low rating(s) today · Zones without a rider: '+(T('Zone').filter(z=>!rid.some(r=>r.zone_id===z.zone_id&&r.is_available)).map(z=>z.zone_name).join(', ')||'none'),1)}</div>
 <div class="card"><h3>Admin sections</h3><div class="nav-grid">${links.map(([t,s,v])=>`<button class="nav-tile" onclick="go('${v}')"><b>${t}</b><span>${s}</span></button>`).join('')}</div></div></div>`}

function V_aapprovals(){
 const{inZ}=admCtx();
 const pend=(X.pending||[]).filter(p=>{const b=biz(p.business_id);return b&&inZ(b)});
 return head(admBack+' › <b>Approvals</b>','Pending business approvals','Approve or reject businesses waiting to join the platform.','','✅')+`<div class="page"><div class="dark">${table(['Business','Type','Zone','Partner','Decision'],pend.map(b=>[b.business_name,btypeIcon(b.business_type),b.zone_name,b.partner_name,`<button class="btn sm ok" onclick="approve(${b.business_id})">Approve</button> <button class="btn sm warn" onclick="reject(${b.business_id})">Reject</button>`]),'No businesses are waiting for approval.')}</div></div>`}

function V_asuspend(){
 const{sup,zid}=admCtx();
 const suspMap=Object.fromEntries((X.suspended||[]).map(s=>[s.business_id,s.suspension_reason]));
 const myZoneName=zid?zn(zid):null,ss=S.ss||'All statuses',st=S.sty||'All types';
 const list=(X.allBiz||[]).filter(b=>(b.status==='Active'||b.status==='Suspended')&&(sup||b.zone_name===myZoneName)&&(ss.startsWith('All')||b.status===ss)&&(st.startsWith('All')||b.business_type===st));
 const rows=list.map(b=>{const rsn=b.status==='Suspended'?(suspMap[b.business_id]||(biz(b.business_id)||{}).suspension_reason||'–'):'–';
  const act=b.status==='Active'?`<button class="btn sm warn" onclick="suspend(${b.business_id})">Suspend</button>`:(sup?`<button class="btn sm ok" onclick="reinstate(${b.business_id})">Reinstate</button>`:'<span class="sub">Only a Super Admin can reinstate</span>');
  return[b.business_name,btypeIcon(b.business_type),tag(b.status),b.zone_name,rsn,act]});
 const scope=sup?'You can suspend a business of any zone and reinstate a suspended one.':'You can suspend businesses of '+(myZoneName||'your zone')+' only. Only a Super Admin can reinstate a business.';
 return head(admBack+' › <b>Suspensions</b>','Suspensions','Suspend an Active business with a reason, or reinstate a Suspended one.','','⛔')+`<div class="page"><div class="card"><p class="sub" style="margin-top:0">${scope}</p><div class="row">${sel('ss',['All statuses','Active','Suspended'],'Status',S.ss)}${sel('sty',['All types','Restaurant','Pharmacy'],'Type',S.sty)}<div><label>&nbsp;</label><button class="btn" onclick="S.ss=val('ss');S.sty=val('sty');rr()">Apply filters</button></div></div></div><br><div class="dark">${table(['Business','Type','Status','Zone','Reason','Action'],rows,'No Active or Suspended businesses match these filters.')}</div></div>`}

/* Businesses page (3.2c): every business profile of every zone, filtered by status and type. Read-only, opens a profile panel. */
function V_abusinesses(){
 const{sup,zid}=admCtx();
 const bs=S.bs||'All statuses',bt=S.bt||'All types',bz=S.bz||'All zones',q=(S.bq||'').trim().toLowerCase();
 const list=(X.allBiz||[]).filter(b=>(bs.startsWith('All')||b.status===bs)&&(bt.startsWith('All')||b.business_type===bt)&&(bz.startsWith('All')||b.zone_name===bz)&&(!q||dec(b.business_name).toLowerCase().includes(q)||dec(b.partner_name).toLowerCase().includes(q)));
 const rows=list.map(b=>[b.business_name,btypeIcon(b.business_type),tag(b.status),b.zone_name,b.partner_name,hrs(b),stars(rate(b.business_id)),`<button class="btn sm" onclick="showBizProfile(${b.business_id})">View profile</button>`]);
 const note=sup?'':'<p class="sub" style="margin-top:0">You can see the profiles of every zone. You can approve, reject or suspend only businesses of '+(zid?zn(zid):'your zone')+'.</p>';
 return head(admBack+' › <b>Businesses</b>','Businesses','Browse all business profiles filtered by status, type and zone.','','🏪')+`<div class="page"><div class="card">${note}<div class="row">${sel('bs',['All statuses','Pending','Active','Suspended','Rejected'],'Status',S.bs)}${sel('bt',['All types','Restaurant','Pharmacy'],'Type',S.bt)}${sel('bz',['All zones',...T('Zone').map(z=>z.zone_name)],'Zone',S.bz)}${fld('bq','Search business or partner','text','','',S.bq||'')}<div><label>&nbsp;</label><button class="btn" onclick="S.bs=val('bs');S.bt=val('bt');S.bz=val('bz');S.bq=$('#bq').value;rr()">Apply filters</button></div></div></div><br><div class="dark"><p class="sub">${list.length} of ${(X.allBiz||[]).length} businesses</p>${table(['Business','Type','Status','Zone','Partner','Hours','Rating',''],rows,'No businesses match these filters.')}</div></div>`}

/* Profile panel: details come from the server (allBusinessProfiles, h_BusinessDetails, h_BusinessPhones, BusinessFeedbackOverview). */
async function showBizProfile(id){
 const r=await api('/api/admin/business/'+id+'/profile');
 if(r.auth)return sessionLost();
 if(r.offline)return toast(-1,NET);
 if(r.code!==0)return toast(r.code,r.message||'This business profile could not be loaded. Try again.');
 const p=r.profile,o=r.overview||{},ph=r.phones||[],n=Number(o.number_of_feedbacks||0);
 const kind=p.business_type==='Restaurant'?(p.food_category||'')+' · '+(p.cuisine_type||''):'Pharmacy · '+(p.pharmacy_type||'');
 const ln=(l,v)=>`<div class="line"><span>${l}</span><b>${v}</b></div>`;
 $('#dwt').textContent=dec(p.business_name);
 $('#dwb').innerHTML=`<p>${tag(p.status)} <span class="sub">${btypeIcon(p.business_type)} · ${kind}</span></p>${p.status==='Suspended'?ln('Suspension reason',p.suspension_reason||'–'):''}${ln('Zone',p.zone_name)}${ln('Partner',p.partner_name)}${ln('Hours',hrs(p))}${ln('Open now',p.status==='Active'?(p.is_open_now?'● Open now':'○ Closed now'):'–')}${ln('Expected delivery',p.expected_delivery_time+' min')}${ln('Website',p.link_website||'–')}${ln('Phones',ph.map(x=>x.phone).join(', ')||'–')}<p class="sub">${p.description||'No description.'}</p><h3 style="margin-top:20px">Customer rating</h3>${n?`<div class="sub"><b>${stars(Number(o.avg_rating))}</b> · ${n} feedback${n===1?'':'s'}</div><div class="line"><span>5 ★</span><b>${o.five_star||0}</b></div><div class="line"><span>4 ★</span><b>${o.four_star||0}</b></div><div class="line"><span>3 ★</span><b>${o.three_star||0}</b></div><div class="line"><span>2 ★</span><b>${o.two_star||0}</b></div><div class="line"><span>1 ★</span><b>${o.one_star||0}</b></div>`:'<p class="sub">No customer feedback yet.</p>'}`;
 if(typeof applyI18n==='function')applyI18n($('#drawer'));
 OX.ret=document.activeElement;$('#scrim').hidden=false;$('#drawer').classList.add('open');$('#dclose').focus()}

function V_avouchers(){
 const custs=(X.customerList||[]).filter(c=>c.account_status==='Active');
 const actV=X.activeVouchers||T('Voucher').filter(validV);
 return head(admBack+' › <b>Vouchers</b>','Vouchers','Issue a voucher to a customer and view all active vouchers.','','🎟️')+`<div class="page"><div class="phi"><div class="card"><h3>Issue a voucher</h3>${sel('vc',custs.map(c=>[c.customer_id,c.customer_name+(c.active_zone?' · '+c.active_zone:'')]),'Customer')}${fld('vcode','Promo code')}<div class="row one" style="--c:3">${sel('vt',['Percentage','Fixed amount'],'Type')}${fld('vamt','Amount','number','min=1')}${fld('vexp','Expiry date','date','',' ',TODAY.slice(0,4)*1+2+'-12-31')}</div><button class="btn" onclick="issue()">Issue voucher</button></div><div class="dark"><h3>Active vouchers</h3>${table(['Code','Customer','Value','Expires'],actV.map(v=>[v.promo_code,uname(v.customer_id),v.is_percentage?v.amount+'%':m$(v.amount),v.expiry_date]),'No active vouchers.')}</div></div></div>`}

function V_ablacklist(){
 const{sup:isSup}=admCtx(),custs=X.blacklistable||[];
 const bl=X.blacklisted||T('Blacklist').map(b=>({customer_id:b.customer_id,customer_name:uname(b.customer_id),reason:b.reason,admin_id:b.admin_id,blacklisted_by:uname(b.admin_id)}));
 return head(admBack+' › <b>Blacklist</b>','Customer blacklist','Blacklist a customer with a reason, or lift a blacklist that you set.','','🚫')+`<div class="page"><div class="phi"><div class="dark"><h3>Blacklisted customers</h3>${table(['Customer','Reason','Set by','Action'],bl.map(b=>[b.customer_name,b.reason,b.blacklisted_by,b.admin_id===user.id?`<button class="btn sm ok" onclick="lift(${b.customer_id})">Lift blacklist</button>`:'<span class="sub">Only '+b.blacklisted_by+' can lift it</span>']),'No blacklisted customers.')}</div><div class="card"><h3>Blacklist a customer</h3>${isSup?'':'<p class="sub">You can blacklist customers who have an address in your zone.</p>'}${custs.length?sel('bc',custs.map(c=>[c.customer_id,c.customer_name+' ('+c.username+')'+(c.active_zone?' · active address: '+c.active_zone:'')]),'Customer'):'<p class="sub">No customer can be blacklisted by you right now.</p>'}${fld('br','Reason')}${custs.length?'<button class="btn warn" onclick="blacklist()">Blacklist</button>':''}</div></div></div>`}

function V_azones(){
 const{sup}=admCtx();
 const zCols=sup?['Zone','Delivery fee','Businesses','']:['Zone','Delivery fee','Businesses'];
 const zTableRows=T('Zone').map(z=>{const row=[z.zone_name,m$(z.delivery_fee),(((X.bpz||[]).find(x=>x.zone_id===z.zone_id))||{business_count:0}).business_count];if(sup)row.push(`<button class="btn sm" onclick="setFee(${z.zone_id})">Change fee</button>`);return row});
 const body=sup?`<div class="phi"><div class="dark"><h3>Zones and delivery fees</h3>${table(zCols,zTableRows)}</div><div class="card"><h3>Create a zone</h3>${fld('zn','Zone name')}${fld('zf','Delivery fee (EGP)','number','min=1')}<button class="btn" onclick="newZone()">Create zone</button></div></div>`:`<div class="dark"><h3>Zones and delivery fees</h3>${table(zCols,zTableRows)}</div>`;
 return head(admBack+' › <b>Zones</b>','Delivery zones','View all zones and manage delivery fees.','','📍')+`<div class="page">${body}</div>`}

function V_aadmins(){
 const{sup}=admCtx();
 if(!sup)return V_admin();
 const arRole=S.arRole||'Zone Admin';
 return head(admBack+' › <b>Admins</b>','Admin accounts','Create a new admin and assign or move a Zone Admin to a zone.','','🛡️')+`<div class="page"><div class="phi"><div class="dark"><h3>Admins</h3>${table(['Admin','Role','Zone','Move to zone'],(X.adminList||[]).map(a=>[a.admin_name,a.role,a.zone_name||'All zones',a.role==='Zone Admin'?`<select id="az${a.admin_id}" aria-label="Zone for ${uname(a.admin_id)}" style="width:auto">${T('Zone').map(z=>`<option value="${z.zone_id}" ${z.zone_name===a.zone_name?'selected':''}>${z.zone_name}</option>`).join('')}</select> <button class="btn sm" onclick="assignZone(${a.admin_id})">Assign</button>`:'–']))}</div><div class="card"><h3>Create an admin</h3><div class="row">${fld('afn','First name','text','maxlength=30')}${fld('aln','Last name','text','maxlength=30')}</div>${fld('au','Username')}${fld('am','Email','email')}${fld('aph','Phone (optional)','tel','maxlength=11 inputmode=numeric')}${fld('ap','Password','password')}${sel('ar',['Zone Admin','Super Admin'],'Role',arRole).replace('<select','<select onchange="toggleAdminZone(this.value)"')}<div id="azn-wrap" ${arRole==='Super Admin'?'hidden':''}>${sel('azn',T('Zone').map(z=>[z.zone_id,z.zone_name]),'Zone')}</div><button class="btn" onclick="newAdmin()">Create admin</button></div></div></div>`}

function toggleAdminZone(role){S.arRole=role;const w=$('#azn-wrap');if(w)w.hidden=role==='Super Admin'}

function V_areports(){return head(admBack+' › <b>Reports</b>','Platform insights','Zone comparison, daily revenue, top riders and market performance.',`<button class="btn sm" onclick="printPage()">Print report</button>`,'📈')+`<div class="page">${reports()}</div>`}

function reports(){const a=S.rf||dFrom(),b=S.rt||TODAY,d=S.rd||TODAY;
 if(!INS||INS.code!==0)return`<div class="card"><h3>Reports are not available</h3><p>The reports could not be loaded. Check the dates and try again.</p><button class="btn" onclick="reapply()">Try again</button></div>`;
 const bpz=Object.fromEntries((INS.businessesPerZone||[]).map(x=>[x.zone_id,x.business_count])),zp=Object.fromEntries((X.zperf||[]).map(x=>[x.zone_id,x]));
 const zv=(INS.zones||[]).map(z=>({name:z.zone_name,orders:Number(z.number_of_orders||0),comm:Number(z.platform_commission||0),del:zp[z.zone_id]&&zp[z.zone_id].avg_tracking_time!=null?Number(zp[z.zone_id].avg_tracking_time):null}));
 let zBest=null,zWorst=null,zSlow=null;
 if(zv.length>1&&zv.some(x=>x.orders>0)){
  zBest=[...zv].sort((x,y)=>y.comm-x.comm||y.orders-x.orders||String(x.name).localeCompare(String(y.name)))[0];
  zWorst=[...zv].sort((x,y)=>x.orders-y.orders||x.comm-y.comm||String(x.name).localeCompare(String(y.name)))[0];if(zWorst===zBest)zWorst=null;
  const wd=zv.filter(x=>x.del!=null);if(wd.length>1)zSlow=[...wd].sort((x,y)=>y.del-x.del)[0]}
 const zFlags=n=>[zBest&&zBest.name===n?'<span class="tag">★ Strongest</span>':'',zWorst&&zWorst.name===n?'<span class="tag">▲ Needs help</span>':'',zSlow&&zSlow.name===n?'<span class="tag">⏱ Slowest delivery</span>':''].filter(Boolean).join(' ')||'–';
 const plural=(n,w)=>n+' '+w+(n===1?'':'s');
 const zSummary=zBest?`<div class="line"><span>★ Strongest zone</span><b>${zBest.name} · ${m$(zBest.comm)} commission, ${plural(zBest.orders,'order')}</b></div>${zWorst?`<div class="line"><span>▲ Needs help</span><b>${zWorst.name} · fewest orders (${zWorst.orders}), ${m$(zWorst.comm)} commission</b></div>`:''}${zSlow?`<div class="line"><span>⏱ Slowest delivery</span><b>${zSlow.name} · ${Math.round(zSlow.del)} min on average</b></div>`:''}<p class="sub">Strongest = most platform commission in the dates above. Needs help = fewest orders. Slowest = longest all-time average delivery.</p>`:'<p class="sub">Not enough orders in these dates to say which zone is strongest or needs help.</p>';
 const zrows=(INS.zones||[]).map(z=>[z.zone_name,bpz[z.zone_id]??0,z.number_of_orders,z.number_of_orders?m$(z.avg_order_total):'–',zp[z.zone_id]&&zp[z.zone_id].avg_tracking_time!=null?Math.round(zp[z.zone_id].avg_tracking_time)+' min':'–',m$(z.platform_commission),zFlags(z.zone_name)]);
 const rp=INS.riderPerf||[],rpN=rp.length,rpAvg=rpN?rp.reduce((q,r)=>q+Number(r.completed_deliveries||0),0)/rpN:0;
 const rBehind=r=>rpN>1&&Number(r.completed_deliveries||0)<rpAvg,rLow=r=>r.avg_rating!=null&&Number(r.avg_rating)<3;
 const rpSorted=[...rp].sort((x,y)=>(rBehind(y)||rLow(y)?1:0)-(rBehind(x)||rLow(x)?1:0)||Number(x.completed_deliveries||0)-Number(y.completed_deliveries||0)||String(x.rider_name).localeCompare(String(y.rider_name)));
 const rpRows=rpSorted.map(r=>[r.rider_name,r.zone_name,r.completed_deliveries,r.avg_rating!=null?Number(r.avg_rating).toFixed(1)+' ★':'–',[rBehind(r)?'<span class="tag">▲ Behind</span>':'',rLow(r)?'<span class="tag">▼ Low rating</span>':''].filter(Boolean).join(' ')||'● On track']);
 const rpBehindN=rp.filter(r=>rBehind(r)||rLow(r)),rpSummary=rpN>1?`<div class="line"><span>Riders falling behind</span><b>${rpBehindN.length?rpBehindN.map(r=>r.rider_name).join(', '):'None'}</b></div><p class="sub">Behind = fewer delivered deliveries than the average rider (${rpAvg.toFixed(1)}). Low rating = average rider rating under 3. All-time figures, worst first.</p>`:'';
 const dl=INS.daily||[],sm=k=>dl.reduce((q,r)=>q+Number(r[k]||0),0);
 const ratedL=(X.ratings||[]).filter(r=>r.ratings_count>0).map(r=>({n:(biz(r.business_id)||{}).name||'Business #'+r.business_id,a:Number(r.avg_rating),c:Number(r.ratings_count)})).sort((x,y)=>y.a-x.a||y.c-x.c||String(x.n).localeCompare(String(y.n)));
 const kR=Math.min(3,Math.floor(ratedL.length/2));
 const rated=ratedL.map((x,i)=>[x.n,stars(x.a),x.c,i<kR?'<span class="tag">★ Loved</span>':i>=ratedL.length-kR?'<span class="tag">▼ Avoided</span>':'–']);
 const rSummary=kR?`<div class="line"><span>★ Loved</span><b>${ratedL.slice(0,kR).map(x=>x.n+' ('+x.a.toFixed(1)+')').join(', ')}</b></div><div class="line"><span>▼ Avoided (lowest rated)</span><b>${ratedL.slice(-kR).reverse().map(x=>x.n+' ('+x.a.toFixed(1)+')').join(', ')}</b></div>`:'';
 const zm=S.zmetric||'orders',dm=S.dmetric||'gross_sales',tm=S.tmetric||'rev';
 const zItems=(INS.zones||[]).map(z=>{
  const bizCnt=bpz[z.zone_id]??0,avgDel=zp[z.zone_id]&&zp[z.zone_id].avg_tracking_time!=null?Math.round(Number(zp[z.zone_id].avg_tracking_time)):0;
  const v=zm==='orders'?Number(z.number_of_orders||0):zm==='comm'?Number(z.platform_commission||0):zm==='del'?avgDel:bizCnt;
  const txt=zm==='orders'?String(v):zm==='comm'?m$(v):zm==='del'?(avgDel?avgDel+' min':'–'):String(v);
  return{label:z.zone_name,v,txt,tip:`${z.zone_name}: ${z.number_of_orders} orders · ${m$(z.platform_commission)} commission · ${bizCnt} active businesses`+(avgDel?` · avg ${avgDel} min`:'')}});
 const zCol=zm==='comm'?'#10B981':zm==='del'?'#4F46E5':'#EA580C';
 const dItems=dl.map(r=>{
  const v=Number(r[dm]||0);
  return{label:r.zone_name+' · '+r.business_type,v,txt:m$(v),tip:`${r.zone_name} (${r.business_type}): ${r.number_of_suborders} parts · Sales ${m$(r.gross_sales)} · Fees ${m$(r.delivery_fees)} · Commission ${m$(r.platform_commission)}`}});
 const dCol=dm==='platform_commission'?'#10B981':dm==='delivery_fees'?'#EA580C':'#4F46E5';
 const tItems=(INS.top||[]).map(p=>{
  const v=tm==='units'?Number(p.units_sold||0):Number(p.total_revenue||0);
  return{label:p.product_name,v,txt:tm==='units'?v+' sold':m$(v),tip:`${p.product_name} (${p.business_name}): ${p.units_sold} sold · ${m$(p.total_revenue)}`}});
 const rItems=(INS.topRiders||[]).map(r=>({label:'#'+r.rider_rank+' '+r.rider_name,v:Number(r.completed_delivery_count||0),txt:r.completed_delivery_count+' del.',tip:`#${r.rider_rank} ${r.rider_name}: ${r.completed_delivery_count} completed deliveries`}));
 const zChip=(k,l)=>`<button class="chip" aria-pressed="${zm===k}" onclick="S.zmetric='${k}';rr()">${l}</button>`;
 const dChip=(k,l)=>`<button class="chip" aria-pressed="${dm===k}" onclick="S.dmetric='${k}';rr()">${l}</button>`;
 const tChip=(k,l)=>`<button class="chip" aria-pressed="${tm===k}" onclick="S.tmetric='${k}';rr()">${l}</button>`;
 return`<div class="card no-print"><div class="row">${fld('rf','From','date','','',a)}${fld('rt','To','date','','',b)}<div><label>&nbsp;</label><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="applyRange()">Apply</button><button class="btn alt" onclick="presetAllOrders()">All order dates</button><button class="btn alt" onclick="printPage()">Print report</button></span></div></div></div><br>
 <div class="dark"><div class="chead"><h3>Zone comparison</h3><button class="btn sm alt" onclick="exportAdminCSV('zones')">Export CSV</button></div><p class="sub">Orders, average order and commission are for the dates above. Delivery time is the zone's all-time average.</p>${zSummary}${zItems.length?`<div class="chart-tools">${zChip('orders','Orders')}${zChip('comm','Commission')}${zChip('del','Avg delivery')}${zChip('biz','Businesses')}</div>${barChart(zItems,{w:760,labelW:170,valW:120,color:zCol,aria:'Zone comparison chart'})}`:''}${table(['Zone','Active businesses','Orders','Avg order','Avg delivery','Platform commission','Verdict'],zrows)}</div><br>
 <div class="phi"><div class="card"><div class="chead"><h3>Revenue of a day</h3><button class="btn sm alt" onclick="exportAdminCSV('daily')">Export CSV</button></div>${fld('rd','Day','date','','',d)}<span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" onclick="applyDay()">Show day</button><button class="btn sm alt" onclick="presetLatestDay()">Latest order day</button></span>${dItems.length?`<div class="chart-tools">${dChip('gross_sales','Sales')}${dChip('platform_commission','Commission')}${dChip('delivery_fees','Delivery fees')}</div>${barChart(dItems,{w:540,labelW:185,valW:108,color:dCol,aria:'Daily revenue breakdown chart'})}`:'<br><br>'}${table(['Zone','Type','Parts','Sales','Delivery fees','Commission'],dl.map(r=>[r.zone_name,r.business_type,r.number_of_suborders,m$(r.gross_sales),m$(r.delivery_fees),m$(r.platform_commission)]),'No sales on this day.')}<div class="line"><span>Business sales</span><span>${m$(sm('gross_sales'))}</span></div><div class="line"><span>Delivery fees</span><span>${m$(sm('delivery_fees'))}</span></div><div class="line sum"><span>Platform earned</span><span>${m$(sm('platform_commission'))}</span></div></div>
 <div class="dark"><div class="chead"><h3>Top selling products</h3><button class="btn sm alt" onclick="exportAdminCSV('top')">Export CSV</button></div><p class="sub">All time, top 10.</p>${tItems.length?`<div class="chart-tools">${tChip('rev','Revenue')}${tChip('units','Units sold')}</div>${barChart(tItems,{w:440,labelW:150,valW:104,color:tm==='units'?'#10B981':'#EA580C',aria:'Top selling products chart'})}`:''}${table(['Product','Business','Sold','Revenue'],(INS.top||[]).map(p=>[p.product_name,p.business_name,p.units_sold,m$(p.total_revenue)]),'No sales yet.')}</div></div><br>
 <div class="phi"><div class="dark"><div class="chead"><h3>Top riders of the period</h3><button class="btn sm alt" onclick="exportAdminCSV('topRiders')">Export CSV</button></div>${rItems.length?barChart(rItems,{w:540,labelW:175,valW:92,color:'#10B981',aria:'Top riders chart'}):''}${table(['#','Rider','Deliveries'],(INS.topRiders||[]).map(r=>[r.rider_rank,r.rider_name,r.completed_delivery_count]),'No deliveries in this period.')}<br><div class="chead"><h3>All riders</h3><button class="btn sm alt" onclick="exportAdminCSV('riders')">Export CSV</button></div>${rpSummary}${table(['Rider','Zone','Delivered','Rating','Status'],rpRows)}</div><div class="card"><div class="chead"><h3>Business ratings</h3><button class="btn sm alt" onclick="exportAdminCSV('ratings')">Export CSV</button></div>${rSummary}<p class="sub">Sorted from the best to the lowest rating. Loved and Avoided are the top and bottom 3 businesses with reviews.</p>${table(['Business','Rating','Reviews','Verdict'],rated,'No reviews yet.')}</div></div>`}

const applyRange=()=>{const a=val('rf'),b=val('rt');if(!a||!b||a>b)return toast(-1,'The start date must be before the end date. Pick an earlier start.');S.rf=a;S.rt=b;reapply()};
const applyDay=()=>{if(!val('rd'))return toast(-1,'Pick a day.');S.rd=val('rd');reapply()};
const presetAllOrders=()=>{const ds=T('Orders').map(o=>o.order_date.slice(0,10)).sort();if(!ds.length)return toast(-1,'No orders found yet.');S.rf=ds[0];S.rt=ds[ds.length-1];reapply()};
const presetLatestDay=()=>{const ds=T('Orders').map(o=>o.order_date.slice(0,10)).sort();if(!ds.length)return toast(-1,'No orders found yet.');S.rd=ds[ds.length-1];reapply()};
function exportAdminCSV(kind){
 if(!INS||INS.code!==0)return toast(-1,'Reports are not loaded.');
 const bpz=Object.fromEntries((INS.businessesPerZone||[]).map(x=>[x.zone_id,x.business_count])),zp=Object.fromEntries((X.zperf||[]).map(x=>[x.zone_id,x]));
 if(kind==='zones')return downloadCSV('zone-comparison.csv',['Zone','Active Businesses','Orders','Avg Order (EGP)','Avg Delivery (min)','Platform Commission (EGP)'],(INS.zones||[]).map(z=>[z.zone_name,bpz[z.zone_id]??0,z.number_of_orders,z.number_of_orders?Number(z.avg_order_total||0).toFixed(2):'',zp[z.zone_id]&&zp[z.zone_id].avg_tracking_time!=null?Math.round(zp[z.zone_id].avg_tracking_time):'',Number(z.platform_commission||0).toFixed(2)]));
 if(kind==='daily')return downloadCSV('daily-revenue-'+(S.rd||TODAY)+'.csv',['Zone','Business Type','SubOrders','Gross Sales (EGP)','Delivery Fees (EGP)','Platform Commission (EGP)'],(INS.daily||[]).map(r=>[r.zone_name,r.business_type,r.number_of_suborders,Number(r.gross_sales||0).toFixed(2),Number(r.delivery_fees||0).toFixed(2),Number(r.platform_commission||0).toFixed(2)]));
 if(kind==='top')return downloadCSV('top-selling-products.csv',['Product','Business','Units Sold','Total Revenue (EGP)'],(INS.top||[]).map(p=>[p.product_name,p.business_name,p.units_sold,Number(p.total_revenue||0).toFixed(2)]));
 if(kind==='topRiders')return downloadCSV('top-riders.csv',['Rank','Rider','Completed Deliveries'],(INS.topRiders||[]).map(r=>[r.rider_rank,r.rider_name,r.completed_delivery_count]));
 if(kind==='riders')return downloadCSV('all-riders.csv',['Rider','Zone','Completed Deliveries','Avg Rating'],(INS.riderPerf||[]).map(r=>[r.rider_name,r.zone_name,r.completed_deliveries,r.avg_rating!=null?Number(r.avg_rating).toFixed(2):'']));
 if(kind==='ratings')return downloadCSV('business-ratings.csv',['Business','Avg Rating','Reviews'],(X.ratings||[]).filter(r=>r.ratings_count>0).map(r=>[(biz(r.business_id)||{}).name||'Business #'+r.business_id,Number(r.avg_rating).toFixed(2),r.ratings_count]));}
const NOTYOURS='You can only do this for businesses in your own zone.';
const approve=id=>{const n=biz(id).name;act('/api/admin/business/approve',{business_id:id},n+' was approved and is now visible to customers.',{bad:{[-3]:NOTYOURS,[-4]:'Only a Pending business can be approved.'}})};
const reject=id=>{const n=biz(id).name;ask('Reject '+n+'?','The partner will see Rejected and can register the business again.',()=>act('/api/admin/business/reject',{business_id:id},n+' was rejected.',{bad:{[-3]:NOTYOURS,[-4]:'Only a Pending business can be rejected.'}}))};
const suspend=id=>{const n=biz(id).name;ask('Suspend '+n+'?','It leaves customer search, all its products become unavailable, and its orders that were not picked up yet are cancelled and refunded. Its partner will see your reason.',r=>act('/api/admin/business/suspend',{business_id:id,reason:r},n+' was suspended.',{bad:{[-3]:NOTYOURS,[-4]:'Only an Active business can be suspended.'}}),'Reason for suspension')};
const reinstate=id=>{const n=biz(id).name;act('/api/admin/business/reinstate',{business_id:id},n+' was reinstated. Its products stay unavailable until the partner turns them on.',{bad:{[-3]:'Only a Super Admin can reinstate a business.',[-4]:'Only a Suspended business can be reinstated.'}})};
function issue(){if(!check([['vcode'],['vamt','num'],['vexp']]))return toast(-1);const c=val('vcode').toUpperCase(),pct=val('vt')==='Percentage',a=+val('vamt'),who=uname(+val('vc'));
 if(pct&&a>100)return toast(-1,'A percentage voucher can be at most 100%. Enter a smaller amount.');if(val('vexp')<TODAY)return toast(-1,'The expiry date must be today or later. Pick a later date.');
 act('/api/admin/voucher',{customer_id:+val('vc'),promo_code:c,is_percentage:pct,amount:a,expiry_date:val('vexp')},'The voucher '+c+' was issued to '+who+'.',{bad:{[-1]:'Some input is not valid. A percentage must be between 1 and 100 and the expiry date cannot be in the past.',[-2]:'The code '+c+' already exists. Choose another code.',[-3]:'This customer is blacklisted, so they cannot receive vouchers.'}})}
function blacklist(){if(!check([['br']]))return toast(-1);const id=+val('bc'),n=uname(id);ask('Blacklist '+n+'?','They cannot log in or check out, their orders that can still be cancelled are cancelled and refunded, and their unused vouchers are deleted. Only you can lift it.',()=>act('/api/admin/blacklist',{customer_id:id,reason:val('br')},n+' was blacklisted.',{bad:{[-3]:'You can only blacklist customers who have an address in your zone.',[-4]:'This customer is already blacklisted.'}}))}
const lift=id=>{const n=uname(id);ask('Lift the blacklist of '+n+'?','They will be able to log in and order again. Their deleted vouchers are not restored.',()=>act('/api/admin/blacklist/lift',{customer_id:id},n+' can order again.',{bad:{[-3]:'Only the admin who blacklisted this customer can lift it.'}}))};
const setFee=id=>ask('New delivery fee for '+zn(id),'Customers pay the new fee on their next checkout. Existing orders keep their fee.',v=>{if(!(+v>=0)||v==='')return toast(-1,'Enter a fee of 0 EGP or more.');act('/api/admin/zone/fee',{zone_id:id,new_fee:+v},'The fee of '+zn(id)+' is now '+m$(+v)+'.',{bad:{[-3]:'Only a Super Admin can change delivery fees.'}})},'Fee in EGP');
function newZone(){if(!check([['zn'],['zf','num']]))return toast(-1);act('/api/admin/zone',{zone_name:val('zn'),delivery_fee:+val('zf')},'The zone '+val('zn')+' was created.',{bad:{[-2]:'This zone already exists. Choose another name.',[-3]:'Only a Super Admin can create zones.'}})}
function assignZone(id){const z=+val('az'+id);act('/api/admin/zone/assign',{admin_id:id,zone_id:z},uname(id)+' now manages '+zn(z)+'.',{bad:{[-3]:'Only a Super Admin can assign zones.',[-4]:'Only a Zone Admin can be moved to another zone.'}})}
function newAdmin(){const rules=[['afn'],['aln'],['au'],['am','mail'],['ap']];if(val('aph'))rules.push(['aph','phone']);if(!check(rules))return toast(-1);
 const role=val('ar'),fnm=val('afn'),lnm=val('aln');
 act('/api/admin/create',{first_name:fnm,last_name:lnm,username:val('au'),email:val('am'),phone:val('aph')||null,password:val('ap'),role,zone_id:role==='Super Admin'?null:+val('azn')},'The admin '+fnm+' '+lnm+' was created.',{bad:{[-2]:'This username or email already exists. Choose another one.',[-3]:'Only a Super Admin can create admins.'}})}