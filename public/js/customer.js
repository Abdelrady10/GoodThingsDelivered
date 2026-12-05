/* ================= CUSTOMER (3.5 Account, cart, checkout · 3.6 Browsing, orders, feedback) =================
 * The page never decides a Milestone 2 rule. What is visible (BR-5), open now (BR-6), the zone match (BR-8),
 * prices and totals (BR-7, BR-9) and whether an order can be cancelled and refunded (BR-14) all arrive from
 * the database (Milestone 2 views/functions and the h_ helpers). This file only draws what it receives and
 * sends the user's actions to the server, which calls the Milestone 2 procedures. */

/* ---------- data from the server (all read-only) ---------- */
const prof=()=>X.profile||{};
const cu=()=>X.profile&&X.profile.customer_id?X.profile:null;
const wallet=()=>Number((cu()||{}).wallet_balance||0);
const me=()=>by('Users','user_id',user.id);
const myAddr=()=>X.addresses||[];
const actAddr=()=>{const p=prof();return p.active_address_id?{address_id:p.active_address_id,description:p.active_address,zone_id:p.active_zone_id,zone_name:p.active_zone,is_active:1}:null};
const myCart=()=>X.activeCartId?{cart_id:X.activeCartId}:null;
const cartLines=c=>(X.cartItems||[]).map(i=>({...i,p:{product_id:i.product_id,name:i.product_name,business_id:i.business_id},pr:Number(i.unit_price)}));
const cbiz=id=>(X.biz||[]).find(b=>b.business_id===id);
const bname=id=>{const b=cbiz(id)||(X.favBiz||[]).find(f=>f.business_id===id);return b?b.business_name:'Business #'+id};
const bcat2=b=>b.business_type==='Restaurant'?(b.food_category||'')+' · '+(b.cuisine_type||''):'Pharmacy · '+(b.pharmacy_type||'');
const pname=id=>{const p=[].concat(...Object.values(BIZ_REV).map(r=>(r&&r.products)||[]),X.favProducts||[],X.rec||[]).find(x=>x.product_id===id);return p?p.product_name:'This product'};
const cardOk=c=>c.expiration_date>=TODAY,mask=c=>'•••• '+(c.last_four_digits||'');
const myCards=()=>X.myCards||[],myVouch=()=>X.myVouchers||[];
const favB=id=>T('Favorite_Business').some(f=>f.customer_id===user.id&&f.business_id===id),favP=id=>T('Favorite_Product').some(f=>f.customer_id===user.id&&f.product_id===id);
const heart=(on,fnc,id)=>`<button class="btn alt sm" aria-pressed="${on}" onclick="${fnc}(${id})">${on?'♥ Favorite':'♡ Favorite'}</button>`;
const rating=r=>stars(r!=null?Number(r):null);

/* ---------- 3.6a Discover: search, categories, business page ---------- */
function V_customer(){const u=me(),a=actAddr(),q=S.q||'',cat=S.cat||'All categories';
 const cats=['All categories',...(X.categories||[])];
 const filtered=!!(q||cat!=='All categories')&&Array.isArray(S.sids);
 /* Without a search the list is the database's own order (same zone first); with one it is the M2 ranking. */
 const list=filtered?S.sids.map(id=>cbiz(id)).filter(Boolean):(X.biz||[]);
 const rec=(X.rec||[]).slice(0,5);
 return head('<b>Home</b>','Hello, '+fn(u),'Where would you like to order from today?',`<button class="btn sm" onclick="go('cart')">Open cart</button><button class="btn sm alt" onclick="go('orders')">My orders</button>`,'🛍️')+`<div class="page"><div class="phi"><div class="stack"><div class="card"><h3>Find a business</h3><div class="row"><div class="fld sbox"><label for="sq">Search by business name</label><input id="sq" type="search" value="${String(q).replace(/"/g,'&quot;')}" placeholder="Try a business name" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="sugg" aria-autocomplete="list" oninput="liveSuggest(this.value)" onfocus="liveSuggest(this.value)" onkeydown="suggKey(event)"><div class="err" id="e-sq" role="alert"></div><div id="sugg" class="sugg" role="listbox" hidden></div></div>${sel('cat',cats,'Category',cat)}<div><label>&nbsp;</label><button class="btn" onclick="doSearch()">Search</button></div></div></div>
 ${list.map(b=>`<div class="card biz-card"><div><h3 style="margin:0">${b.business_name}</h3><div class="sub">${btypeIcon(b.business_type)} · ${bcat2(b)}</div><div class="sub">${b.is_open_now?'● Open now':'○ Closed now'} · ${rating(b.avg_rating)} · about ${b.expected_delivery_time} min · ${b.zone_name}</div>${a&&!b.same_zone?'<div class="sub" style="color:var(--v)">▲ Does not deliver to your active address</div>':''}</div><div style="display:flex;gap:8px;flex-wrap:wrap">${heart(favB(b.business_id),'togFavB',b.business_id)}<button class="btn" onclick="go('menu',${b.business_id})">View menu</button></div></div>`).join('')||'<div class="card"><h3>No match</h3><p>Try another name or choose All categories.</p></div>'}</div>
 <aside class="stack"><div class="dark"><h3>My account</h3><div class="line"><span>Active address</span><b>${a?a.description+', '+a.zone_name:'None yet'}</b></div><div class="line"><span>Wallet</span><b>${m$(wallet())}</b></div><div class="line"><span>Cards</span><b>${myCards().map(mask).join(', ')||'None'}</b></div>${prof().account_status==='Blacklisted'?'<div class="line"><span>Status</span>'+tag('Blacklisted')+'</div>':''}<br><button class="btn sm" onclick="go('account')">Manage addresses and cards</button></div>
 <div class="card"><h3>Recommended for you</h3>${rec.map(p=>`<div class="line"><span>${p.product_name}<br><span class="sub">${p.business_name} · ${p.category}</span></span><span>${m$(p.final_price)}</span></div>`).join('')||'<p>Order a few times and we will recommend products you have not tried yet.</p>'}</div></aside></div></div>`}

function renderBizReviews(bid){
 const st=BIZ_REV[bid];
 if(!st||(st.loading&&!st.overview))return`<div class="card"><h3>Customer reviews</h3><p class="sub">Loading customer reviews…</p></div>`;
 if(st.err)return`<div class="card"><h3>Customer reviews</h3><p class="sub">Could not load reviews right now.</p><button class="btn sm alt" onclick="loadBizReviews(${bid},true)">Try again</button></div>`;
 const ov=st.overview||{},list=st.reviews||[],cnt=Number(ov.number_of_feedbacks||list.length||0);
 const starRows=[[5,ov.five_star||0],[4,ov.four_star||0],[3,ov.three_star||0],[2,ov.two_star||0],[1,ov.one_star||0]];
 const dist=cnt?`<div class="sub" style="margin-bottom:8px"><b>${rating(ov.avg_rating)}</b> · ${cnt} review${cnt===1?'':'s'}</div><div class="rev-bars">${starRows.map(([s,c])=>`<div class="rev-bar-row"><span>${s} ★</span><div class="rev-track"><div class="rev-fill" style="width:${Math.round(c/cnt*100)}%"></div></div><span>${c}</span></div>`).join('')}</div>`:'';
 const items=list.length?list.map(rv=>`<div class="rev-item"><div class="rev-head"><b>${rv.headline}</b><span class="rev-stars">${'★'.repeat(Number(rv.rating)||0)}${'☆'.repeat(Math.max(0,5-(Number(rv.rating)||0)))} <span class="sub">(${rv.rating}/5)</span></span></div><div class="sub">${rv.reviewer_name}${rv.is_mine?' (You)':''} · ${fdt(rv.feedback_date)}</div>${rv.description?`<p style="margin:6px 0 0">${rv.description}</p>`:''}</div>`).join(''):`<p class="sub">No customer reviews for this business yet.</p>`;
 return`<div class="card"><h3>Customer reviews</h3>${dist}${items}</div>`}

/* The products of a business come from h_BusinessProducts: only available products of an Active business (BR-5), with the effective price (BR-7). */
function renderBizProducts(bid){
 const st=BIZ_REV[bid];
 if(!st||(st.loading&&!st.products))return`<p class="sub">Loading products…</p>`;
 if(st.err||!st.products)return`<p class="sub">Could not load the products right now.</p><button class="btn sm alt" onclick="loadBizReviews(${bid},true)">Try again</button>`;
 return table(['Product','Price','Qty (max 10)','Note','',''],st.products.map(p=>[p.product_name+'<br><span class="sub">'+(p.description||'')+'</span>',Number(p.discount_amount)?m$(p.final_price)+' <s class="sub">'+m$(p.price)+'</s>':m$(p.price),`<input id="q${p.product_id}" type="number" min="1" max="10" value="1" style="width:84px" aria-label="Quantity for ${p.product_name}">`,`<input id="n${p.product_id}" placeholder="Optional" aria-label="Note for ${p.product_name}">`,`<button class="btn sm" onclick="addCart(${p.product_id})">Add</button>`,heart(favP(p.product_id),'togFavP',p.product_id)]),'This business has no available products right now.')}

function paintBiz(bid){
 if(cur!=='menu'||S.arg!==bid)return;
 const st=BIZ_REV[bid],rx=$('#biz-reviews'),px=$('#biz-products'),ox=$('#biz-open');
 if(rx){rx.innerHTML=renderBizReviews(bid);if(typeof applyI18n==='function')applyI18n(rx)}
 if(px){px.innerHTML=renderBizProducts(bid);if(typeof applyI18n==='function')applyI18n(px)}
 if(ox&&st&&st.details){const t=st.details.is_open_now?'● Open now':'○ Closed now';ox.textContent=typeof tr==='function'?tr(t):t}}
async function loadBizReviews(bid,force){
 const old=BIZ_REV[bid];
 if(old&&old.loading)return;
 if(!force&&old&&!old.err&&Date.now()-(old.at||0)<30000)return;
 BIZ_REV[bid]={...(old&&!old.err?old:{}),loading:true};paintBiz(bid);
 const r=await api('/api/customer/business/'+bid+'/reviews');
 if(r.auth)return sessionLost();
 BIZ_REV[bid]=r.code===0?{loading:false,at:Date.now(),details:r.details||null,overview:r.overview||{},reviews:r.reviews||[],products:r.products||[],err:false}:{loading:false,err:true};
 paintBiz(bid)}

function V_menu(){const b=cbiz(S.arg);
 if(!b)return head(back+' › <b>Business</b>','Business not found')+`<div class="page"><div class="card"><p>This business could not be found.</p><button class="btn" onclick="go('customer')">Back to discover</button></div></div>`;
 const a=actAddr(),c=myCart(),det=BIZ_REV[b.business_id]&&BIZ_REV[b.business_id].details,isOp=det?!!det.is_open_now:!!b.is_open_now;
 setTimeout(()=>loadBizReviews(b.business_id,false),0);
 return head(back+' › <b>'+b.business_name+'</b>',b.business_name,`<span id="biz-open">${isOp?'● Open now':'○ Closed now'}</span> · `+hrs(b)+' · '+rating(b.avg_rating)+' · about '+b.expected_delivery_time+' min · '+b.zone_name,`<button class="btn sm" onclick="go('cart')">Go to cart${c?' ('+cartLines(c).length+')':''}</button>`,b.business_type==='Pharmacy'?'💊':'🍽️')+`<div class="page">${a&&!b.same_zone?`<div class="alert">▲ ${b.business_name} delivers in ${b.zone_name} only. Your active address is in ${a.zone_name}. Change your active address to order.</div>`:''}<p class="sub">${b.description||''}${b.link_website?' · '+b.link_website:''}</p>
 <div class="dark" id="biz-products">${renderBizProducts(b.business_id)}</div><br><button class="btn" onclick="go('cart')">Go to cart${c?' ('+cartLines(c).length+' items)':''}</button><div id="biz-reviews" style="margin-top:24px">${renderBizReviews(b.business_id)}</div></div>`}

/* Search while typing: the server runs Search_Platform (names only, ranked 1 exact, 2 starts with, 3 contains). */
let SUGG=[],SUGG_I=-1,SUGG_T=null,SUGG_SEQ=0;
function closeSugg(){const box=$('#sugg'),inp=$('#sq');clearTimeout(SUGG_T);SUGG_SEQ++;if(box)box.hidden=true;if(inp)inp.setAttribute('aria-expanded','false');SUGG=[];SUGG_I=-1}
function renderSugg(){
 const box=$('#sugg'),inp=$('#sq');
 if(!box||!inp)return;
 if(!SUGG.length){box.hidden=true;inp.setAttribute('aria-expanded','false');return}
 box.innerHTML=SUGG.map((it,i)=>`<button type="button" class="sugg-item" role="option" aria-selected="${i===SUGG_I}" onmousedown="event.preventDefault();pickSugg(${i})"><span><b>${it.title}</b><br><span class="sub">${it.meta}</span></span><span class="sugg-tag">Business</span></button>`).join('');
 if(typeof applyI18n==='function')applyI18n(box);box.hidden=false;inp.setAttribute('aria-expanded','true')}
function liveSuggest(v){
 clearTimeout(SUGG_T);const q=String(v||'').trim();
 if(!q){SUGG=[];SUGG_I=-1;renderSugg();return}
 SUGG_T=setTimeout(async()=>{
  const seq=++SUGG_SEQ,r=await api('/api/customer/suggest'+qs({keyword:q}));
  if(seq!==SUGG_SEQ)return;
  if(r.auth)return sessionLost();
  SUGG=(r.code===0?r.items||[]:[]).map(x=>{const b=cbiz(x.business_id);return{bid:x.business_id,title:x.business_name,meta:b?bcat2(b)+' · '+b.zone_name+' · '+rating(b.avg_rating):''}});
  SUGG_I=-1;renderSugg()},200)}
function pickSugg(i){const it=SUGG[i];if(!it)return;closeSugg();go('menu',it.bid)}
function suggKey(e){
 if(e.key==='Escape'){closeSugg();return}
 if(e.key==='ArrowDown'&&SUGG.length){e.preventDefault();SUGG_I=(SUGG_I+1)%SUGG.length;renderSugg();return}
 if(e.key==='ArrowUp'&&SUGG.length){e.preventDefault();SUGG_I=(SUGG_I-1+SUGG.length)%SUGG.length;renderSugg();return}
 if(e.key==='Enter'){e.preventDefault();if(SUGG_I>=0&&SUGG[SUGG_I])pickSugg(SUGG_I);else{closeSugg();doSearch()}}}
if(document.addEventListener){document.addEventListener('click',e=>{if(!e.target||!e.target.closest||!e.target.closest('.sbox'))closeSugg()})}
async function doSearch(){closeSugg();S.q=val('sq');S.cat=val('cat');if(!S.q&&S.cat==='All categories'){S.sids=null;return rr()}
 const r=await api('/api/customer/search'+qs({keyword:S.q,category:S.cat==='All categories'?'':S.cat}));
 if(r.auth)return sessionLost();if(r.offline)return toast(-1,NET);if(r.code!==0)return toast(r.code,r.message);S.sids=r.ids||[];rr()}

/* ---------- 3.5d Cart ---------- */
function addCart(pid){const c=myCart();
 if(!actAddr())return toast(-4,'Add an address first, then you can create a cart.');
 if(!c)return toast(-9,'You have no active cart for this address. Open your cart and press Create cart.');
 const n=+$('#q'+pid).value;if(!(n>=1))return toast(-1,'Enter a quantity of at least 1.');if(n>10)return toast(-6);
 act('/api/customer/cart/add',{cart_id:c.cart_id,product_id:pid,quantity:n,notes:$('#n'+pid).value||null},pname(pid)+' was added to your cart.',{bad:{[-4]:'This product cannot be added right now. It may be unavailable, its business may not be active, or this cart is not for your active address.'}})}

/* ---------- 3.5e Cart and checkout: what exactly will I pay, and why? ----------
 * Parts and totals come from the database (S.pv: h_CartPreviewParts and h_CartPreviewTotals, which use the same
 * arithmetic as Checkout_Cart and call Calculate_Voucher_Discount). The page only lays them out. */
function breakdown(c){
 const pv=S.pv||{parts:[],totals:{}},t=pv.totals||{},L=cartLines(c);
 const v=S.vid?myVouch().find(x=>String(x.voucher_id)===String(S.vid)):null;
 const html=(S.pv?pv.parts.map(pt=>`<b style="display:block;margin-top:12px">${pt.business_name}</b>${L.filter(l=>l.business_id===pt.business_id).map(l=>`<div class="line"><span>${l.product_name} × ${l.quantity}${l.notes?` <span class="sub">(${l.notes})</span>`:''}</span><span>${m$(l.line_total)}</span></div>`).join('')}<div class="line"><span class="sub">Delivery fee, ${pt.zone_name}</span><span>${m$(pt.delivery_fee)}</span></div>`).join('')
  +`<div class="line" style="margin-top:12px"><span>Items</span><span>${m$(t.items_subtotal||0)}</span></div><div class="line"><span>Delivery fees</span><span>${m$(t.delivery_fees||0)}</span></div><div class="line"><span>Voucher ${v?v.promo_code+(v.is_percentage?' ('+v.amount+'% of items)':''):''}</span><span>− ${m$(t.discount||0)}</span></div><div class="line sum"><span>You pay</span><span>${m$(t.total||0)}</span></div>`
  :'<p class="sub">The total could not be loaded. Refresh the page and try again.</p>');
 return{L,parts:pv.parts,total:Number(t.total||0),html}}

function V_cart(){const a=actAddr(),c=myCart();
 if(!a)return head(back+' › <b>Cart</b>','Your cart')+`<div class="page"><div class="card"><h3>No address yet</h3><p>Add an address first.</p><button class="btn" onclick="go('account')">Add an address</button></div></div>`;
 if(!c)return head(back+' › <b>Cart</b>','Your cart')+`<div class="page"><div class="card"><h3>No cart for ${a.description}</h3><p>Carts belong to an address, so prices and delivery match where you are.</p><button class="btn" onclick="newCart()">Create cart</button></div></div>`;
 const bd=breakdown(c);
 return head(back+' › <b>Cart</b>','Your cart','What exactly will I pay, and why? Delivering to '+a.description+', '+a.zone_name+'.',`<button class="btn sm alt" onclick="go('customer')">Add more items</button>`,'🛒')+`<div class="page"><div class="steps" style="max-width:520px"><div class="on">1 Review</div><div class="on">2 Pay</div><div>3 Placed</div></div>
 ${bd.L.length?`<div class="phi"><div class="stack"><div class="dark"><h3>Items</h3>${table(['Product','Qty','Price',''],bd.L.map(l=>[l.product_name+(l.notes?'<br><span class="sub">'+l.notes+'</span>':''),l.quantity,m$(l.line_total),`<button class="btn sm alt" onclick="rmItem(${l.product_id})">Remove</button>`]))}</div><div class="dark"><h3>Total, business by business</h3><div id="sum">${bd.html}</div></div></div>
 <div class="card"><h3>Payment</h3>${sel('pm',[['Wallet','Wallet ('+m$(wallet())+')'],...myCards().map(k=>[k.card_id,'Card '+mask(k)+(cardOk(k)?'':' (expired)')]),['Cash','Cash on delivery']],'Method',S.pm)}${sel('vv',[['','No voucher'],...myVouch().map(v=>[v.voucher_id,v.promo_code+' · '+(v.is_percentage?v.amount+'% off':m$(v.amount)+' off')])],'Voucher',S.vid).replace('<select','<select onchange="setVoucher(this.value)"')}<br><button class="btn ok" style="width:100%" onclick="pay()">Confirm and pay</button></div></div>`:`<div class="card" style="margin-top:20px"><h3>Your cart is empty</h3><p>Add products from a business menu first, or discard this empty cart if you do not need it.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="go('customer')">Browse businesses</button><button class="btn alt" onclick="discardCart(${c.cart_id})">Discard empty cart</button></div></div>`}</div>`}
const delCard=id=>{const k=myCards().find(x=>x.card_id===id);if(!k)return;ask('Remove this card?','The card '+mask(k)+' will be removed from your account. You can save it again later. This cannot be undone.',()=>act('/api/customer/card/delete',{card_id:id},'The card '+mask(k)+' was removed.',{bad:{[-4]:'This card was used to pay an order, so it must stay on your account for your payment history. You can still choose another card at checkout.',[-3]:'This card is not yours.',[-1]:'This card no longer exists. Refresh the page.'}}))};
const discardCart=cid=>ask('Discard this empty cart?','The empty cart for your active address will be removed. You can create a new one any time, and you can reorder to this address afterwards.',()=>act('/api/customer/cart/discard',{cart_id:cid},'The empty cart was discarded.',{go:'cart',bad:{[-4]:'This cart cannot be discarded because it has products or was already checked out. Remove its products first.',[-3]:'This cart is not yours.',[-1]:'This cart no longer exists. Refresh the page.'}}));
const newCart=()=>act('/api/customer/cart',{},'Your cart is ready. Add products from a business.',{bad:{[-2]:'You already have an active cart for this address.',[-3]:'Your account is blacklisted, so you cannot create a cart. Contact support.',[-4]:'Add an address and make it your active address first.'}});
const rmItem=pid=>{const c=myCart();if(!c)return;act('/api/customer/cart/remove',{cart_id:c.cart_id,product_id:pid},'Removed from your cart.')};
const CHK={[-1]:'Something in this checkout is not valid. Check your voucher and card, and that every product is still available.',[-3]:'Your account is blacklisted, so you cannot check out. Contact support.',[-4]:'This cart cannot be checked out right now. A product may be unavailable, a business may be closed or not active, the voucher or card may have expired.',[-7]:'The payment cannot be made. Your wallet balance may not be enough, or the card is not valid. Choose Cash, Wallet or another card.'};
/* No rule is checked here: Checkout_Cart decides (empty cart, blacklist, zone, closed, voucher, payment) and its return code picks the message. */
function pay(){S.pm=val('pm');S.vid=val('vv');const c=myCart();if(!c)return;
 if(!S.pv)return toast(-1,'The total could not be loaded. Refresh the page and try again.');
 const bd=breakdown(c),a=actAddr();
 ask('Pay '+m$(bd.total)+'?','Your order splits into '+bd.parts.length+' part'+(bd.parts.length>1?'s':'')+', one per business, and a rider in '+a.zone_name+' is assigned to each. The server checks everything again and confirms the final total.',()=>{
  const card=S.pm!=='Wallet'&&S.pm!=='Cash';
  act('/api/customer/checkout',{cart_id:c.cart_id,voucher_id:S.vid?+S.vid:null,payment_method:card?'Card':S.pm,card_id:card?+S.pm:null},r=>'Order #'+r.order_id+' was placed. Follow it under Orders.',{go:'orders',tab:{vid:'',pv:null},bad:CHK})})}

/* ---------- 3.6c My orders: where is my order, and when will it arrive? ----------
 * The arrival time is our own prediction (the spec asks for one): the business's expected delivery time,
 * averaged with the zone's real average (ZoneDeliveryPerformance), counted from the assignment time. */
function eta(s,o){
 if(!s.assigned_at)return null;
 const exp=Number(s.expected_delivery_time||30),zObj=T('Zone').find(z=>z.zone_name===o.zone_name),zp=zObj?(X.zperf||[]).find(x=>x.zone_id===zObj.zone_id):null,
  zavg=zp&&zp.avg_tracking_time!=null?Number(zp.avg_tracking_time):null,mn=Math.round(zavg==null?exp:(exp+zavg)/2),t=D(s.assigned_at);
 t.setMinutes(t.getMinutes()+mn);
 return{mn,exp,zname:o.zone_name,at:t.toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),zavg}}
function V_orders(){const os=X.orders||[],addr=myAddr(),liveOn=S.autoRefresh!==false;
 return head(back+' › <b>Orders</b>','My orders','Where is my order now, and when will it arrive?',`<button class="btn sm alt" onclick="refreshOrdersNow()">Refresh status</button>`,'📦')+`<div class="page"><div class="card live-bar"><div><span class="live-dot ${liveOn?'':'off'}" aria-hidden="true"></span><b>Live order status</b> <span class="sub" id="ord-sync">${liveOn?'Auto-refreshes every 15s':'Paused'}${ORD_LAST?' · Last checked '+ORD_LAST:''}</span></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm alt" onclick="refreshOrdersNow()">Refresh now</button><button class="btn sm alt" onclick="toggleOrderPoll()">${liveOn?'Pause':'Resume'}</button></div></div><div class="stack">${os.map(o=>{
  const ss=(X.suborders||[]).filter(s=>s.order_id===o.order_id),live=o.status==='Placed'||o.status==='In Progress',pm=o.payment_method||'–',ref=Number(o.refunded_amount||0);
  return`<div class="${live?'dark':'card'}"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><h3 style="margin:0">Order #${o.order_id} · ${fdt(o.order_date)}</h3>${tag(o.status)}</div><div class="sub">Total ${m$(o.total_amount)}${o.discount_amount?' after '+m$(o.discount_amount)+' off':''} · paid by ${pm}${ref?' · refunded '+m$(ref):''}</div>
 ${ss.map(s=>{const e=['Placed','Assigned','Picked Up'].includes(s.status)?eta(s,o):null,fb=by('Feedback','suborder_id',s.suborder_id),hasFb=!!s.has_feedback,rName=s.rider_name||'Unassigned';return`<div style="margin:14px 0;border-top:1px solid var(--b);padding-top:10px"><b>${s.business_name}</b> <span class="sub">· ${m$(s.total_price)} + ${m$(s.delivery_fee)} delivery · rider ${rName}</span>${steps(s.status)}${e?`<div class="sub">Estimated arrival: about ${e.mn} min after assignment, around <b>${e.at}</b> (business ${e.exp} min${e.zavg?', '+e.zname+' real average '+Math.round(e.zavg)+' min':''})</div>`:''}
 ${s.status==='Delivered'&&!hasFb?`<div class="card" style="margin-top:8px;color:var(--p)"><div class="row">${fld('fh'+s.suborder_id,'Headline')}${sel('fr'+s.suborder_id,[5,4,3,2,1],'Rating')}</div>${fld('fd'+s.suborder_id,'Comment (optional)')}<button class="btn sm" onclick="sendFb(${s.suborder_id})">Send feedback</button></div>`:s.status==='Delivered'?`<div class="sub">Your feedback: ${fb?fb.headline+', '+fb.rating+' ★':'Submitted'}</div>`:''}
 ${s.status==='Delivered'&&s.delivery_id&&s.rider_rating==null?`<div class="card" style="margin-top:8px;color:var(--p)">${sel('rt'+s.suborder_id,[5,4,3,2,1],'Rate rider '+rName)}<br><button class="btn sm" onclick="rateRider(${s.suborder_id})">Rate rider</button></div>`:''}</div>`}).join('')}
 <div style="display:flex;gap:8px;flex-wrap:wrap">${o.can_cancel?`<button class="btn warn sm" onclick="cancelOrder(${o.order_id})">Cancel order</button>`:(o.blocked_reason==='Picked Up'?`<span class="sub" style="align-self:center">Cannot be cancelled: a part of this order was already picked up.</span>`:'')}<span style="display:flex;gap:6px;align-items:end"><select id="ra${o.order_id}" aria-label="Reorder to address" style="width:auto">${addr.map(a=>`<option value="${a.address_id}" ${a.is_active?'selected':''}>${a.description}</option>`).join('')}</select><button class="btn alt sm" onclick="reorder(${o.order_id})">Reorder to this address</button></span></div></div>`}).join('')||'<div class="card"><h3>No orders yet</h3><p>Your orders will appear here.</p></div>'}</div></div>`}

/* ---------- 3.6d Cancel and reorder ----------
 * Whether the order can be cancelled and the refund amount come from h_CancelPreview (it mirrors Cancel_Order).
 * The button only shows when the database says so; if the data is out of date, Cancel_Order still has the last word (-4). */
function cancelOrder(oid){const o=(X.orders||[]).find(x=>x.order_id===oid);if(!o)return;
 const amt=Number(o.refund_amount||0),cash=o.payment_method==='Cash';
 ask('Cancel order #'+oid+'?',cash?'You paid cash, so nothing was charged and no money is returned. This cannot be undone.':'You will be refunded '+m$(amt)+' to your wallet. This cannot be undone.',
  ()=>act('/api/customer/order/cancel',{order_id:oid},'Order #'+oid+' was cancelled. '+(cash?'You paid cash, so nothing was charged.':'Refund: '+m$(amt)+' to your wallet.'),{bad:{[-4]:'This order cannot be cancelled because a part of it was already picked up, or it is already cancelled.'}}))}
function reorder(oid){const aid=+val('ra'+oid),a=myAddr().find(x=>x.address_id===aid)||{description:'this address'};
 act('/api/customer/order/reorder',{order_id:oid,address_id:aid},'The items were added to your cart for '+a.description+'.',{go:'cart',bad:{[-1]:'This address is not valid for this order.',[-3]:'Your account is blacklisted, so you cannot reorder. Contact support.',[-2]:'This address already has an active cart. Make it your active address and open the cart: check it out, or discard it if it is empty. You can also choose another address.',[-4]:'This address already has an active cart, so empty or check out that cart first.',[-5]:a.description+' is in a different zone than the original order. Choose an address in the same zone.',[-9]:'None of the products in this order can be ordered any more.'}})}

/* ---------- 3.6e Feedback ---------- */
function sendFb(sid){if(!check([['fh'+sid]]))return toast(-1);BIZ_REV={};act('/api/customer/feedback',{suborder_id:sid,headline:val('fh'+sid),description:val('fd'+sid)||null,rating:+val('fr'+sid)},'Thanks. Your feedback was saved.',{bad:{[-2]:'You already left feedback for this part of the order.',[-4]:'You can leave feedback only after this part was delivered.'}})}
const rateRider=sid=>act('/api/customer/rate-rider',{suborder_id:sid,rider_rating:+val('rt'+sid)},'Thanks. Your rider rating was saved.',{bad:{[-2]:'You already rated this rider.',[-4]:'You can rate the rider only after the delivery.'}});

/* ---------- 3.6b Favorites ---------- */
const togFavB=id=>{const on=favB(id),n=bname(id);act('/api/customer/favorite',{item_id:id,item_type:'Business'},on?n+' was removed from your favorites.':n+' was added to your favorites.')};
const togFavP=id=>{const on=favP(id),n=pname(id);act('/api/customer/favorite',{item_id:id,item_type:'Product'},on?n+' was removed from your favorites.':n+' was added to your favorites.')};
function V_favs(){const fb=X.favBiz||[],fp=X.favProducts||[];
 return head(back+' › <b>Favorites</b>','My favorites','Quick access to your saved businesses and products.','','❤️')+`<div class="page"><div class="phi"><div class="dark"><h3>Businesses</h3>${table(['Business','Rating',''],fb.map(f=>[f.business_name+(f.is_active?'':' '+tag('Inactive')),rating(f.avg_rating),`<button class="btn sm alt" onclick="togFavB(${f.business_id})">Remove</button>`+(f.is_active?` <button class="btn sm" onclick="go('menu',${f.business_id})">Menu</button>`:'')]),'No favorite businesses yet.')}</div><div class="card"><h3>Products</h3>${table(['Product','Price',''],fp.map(f=>[f.product_name+(f.is_orderable?'':' '+tag('Inactive'))+'<br><span class="sub">'+f.business_name+'</span>',m$(f.final_price),`<button class="btn sm alt" onclick="togFavP(${f.product_id})">Remove</button>`]),'No favorite products yet.')}</div></div></div>`}

/* ---------- 3.5b/3.5c Addresses, cards, wallet ---------- */
function V_account(){const ad=myAddr(),cd=myCards(),ea=S.editAddrId?ad.find(x=>x.address_id===S.editAddrId):null;
 const walletHtml=`<div class="wallet-card"><div><div class="w-lbl">5_STACK Wallet</div><div class="w-bal">${m$(wallet())}</div><div class="w-sub">Use at checkout · Instant refunds on cancelled orders</div></div><span class="wallet-chip">● Ready</span></div>`;
 const cardsHtml=cd.length?`<div class="card-tiles">${cd.map(k=>`<div class="card-tile"><div style="display:flex;justify-content:space-between;align-items:center"><span>💳 Saved card</span>${cardOk(k)?tag('Active'):tag('Expired')}</div><div class="ct-num">${mask(k)}</div><div class="ct-meta"><span>${k.card_holder_name}</span><span>Exp ${k.expiration_date.slice(0,7)}</span></div><div style="margin-top:10px"><button class="btn sm warn" onclick="delCard(${k.card_id})">Remove card</button></div></div>`).join('')}</div>`:`<p class="sub">No saved cards yet. Save one on the right for faster checkout.</p>`;
 return head(back+' › <b>Account</b>','Wallet, addresses & cards','Manage where your orders go and how you pay.','','💳')+`<div class="page"><div class="phi"><div class="stack">${walletHtml}<div class="dark"><h3>Saved cards</h3>${cardsHtml}</div><div class="dark"><h3>Addresses</h3>${table(['Address','Zone','Status',''],ad.map(a=>[a.description,a.zone_name,a.is_active?tag('Active'):'',(a.is_active?'':`<button class="btn sm" onclick="makeActive(${a.address_id})">Make active</button> `)+`<button class="btn sm alt" onclick="editAddr(${a.address_id})">Edit</button> <button class="btn sm warn" onclick="delAddr(${a.address_id})">Delete</button>`]),'No addresses yet.')}</div></div>
 <div class="stack"><div class="card"><h3>${ea?'Edit address':'Add an address'}</h3>${fld('ad','Description (street, building)','text','','',ea?ea.description:'')}${sel('az',T('Zone').map(z=>[z.zone_id,z.zone_name]),'Zone',ea?ea.zone_id:'')}<br><button class="btn" onclick="${ea?'saveAddr()':'addAddr()'}">${ea?'Save changes':'Add address'}</button> ${ea?'<button class="btn alt" onclick="S.editAddrId=null;rr()">Cancel</button>':''}</div><div class="card"><h3>Save a card</h3>${fld('cn','Card number','text','inputmode=numeric maxlength=19 placeholder="16 digits"')}${fld('ch','Card holder')}${fld('ce','Expiry date','date')}<button class="btn" onclick="addCard()">Save card</button></div></div></div></div>`}
function addAddr(){if(!check([['ad']]))return toast(-1);act('/api/customer/address',{description:val('ad'),zone_id:+val('az')},'Address added. It is now your active address.')}
const makeActive=id=>{const a=myAddr().find(x=>x.address_id===id);act('/api/customer/address/active',{address_id:id},'Your active address changed to '+(a?a.description:'the selected address')+'.')};
const editAddr=id=>{S.editAddrId=id;rr()};
function saveAddr(){if(!check([['ad']]))return toast(-1);act('/api/customer/address/update',{address_id:S.editAddrId,description:val('ad'),zone_id:+val('az')},'Address updated.',{tab:{editAddrId:null},bad:{[-4]:'This address belongs to an order that is still in progress, so it cannot be changed yet.'}})}
function delAddr(id){const a=myAddr().find(x=>x.address_id===id);if(!a)return;ask('Delete '+a.description+'?','The address will be removed. An address that is used by a cart or an order cannot be deleted. This cannot be undone.',()=>act('/api/customer/address/delete',{address_id:id},'Address deleted.',{bad:{[-4]:'This address is used by a cart or an order, so it cannot be deleted. You can edit it instead.'}}))}
function addCard(){if(!check([['cn','card'],['ch'],['ce']]))return toast(-1);const no=val('cn').replace(/\s/g,'');if(val('ce')<TODAY)return toast(-1,'This card has expired. Enter a card with a future expiry date.');
 act('/api/customer/card',{card_no:no,card_holder_name:val('ch'),expiration_date:val('ce')},'Card saved. It shows as •••• '+no.slice(-4)+'.',{bad:{[-1]:'This card number or expiry date is not valid. Enter 16 digits and a future expiry date.',[-2]:'This card is already saved.'}})}
