
const icons={person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',down:'M6 9l6 6 6-6',truck:'M2 17V6h13v11H8M15 9h4l3 4v4h-2M2 17h2M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',menu:'M2 6h20M2 12h20M2 18h20',bag:'M4 7H20L21 21H3ZM8 9V6a4 4 0 0 1 8 0v3',heart:'M12 21 3 12C-3 5 6 0 12 6 18 0 27 5 21 12Z',search:'M17 17l5 5M19 10.7a8.3 8.3 0 1 1-16.6 0 8.3 8.3 0 1 1 16.6 0',flower:'M12 21Q2 22 1 10Q11 10 12 21Q22 22 23 10Q13 10 12 21ZM12 21Q4 10 12 2Q20 10 12 21M5 10L4 6Q7 6 9 9M19 10L20 6Q17 6 15 9',plus:'M12 4v16M4 12h16',close:'M5 5l14 14M19 5 5 19'}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`
document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i))
const $=id=>document.getElementById(id), dlg=$('panel'), money=n=>'KES '+n.toLocaleString('en-KE'), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'), cats=['All','Haircare','Skincare']

const base='https://oertrejuildeldpvqaeh.supabase.co',apikey='sb_publishable_MvXM0x2e2uOwhTymBnfT5g_Ouetg1OJ'
let loaded=false,token='',products=[],category=0,cart={},likes=[]
try{({cart,likes}=JSON.parse(localStorage.getItem('luxxeShop'))||{cart:{},likes:[]})}catch{}
async function request(path,method='GET',data,auth=false){
const headers={apikey,'Content-Type':'application/json'}
if(auth) headers.Authorization='Bearer '+token
if(path.includes('/lf_products')&&method!=='GET')headers.Prefer='return=representation'
const res=await fetch(base+path,{method,headers,body:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(15000)})
if(!res.ok)throw Error('Request failed')
return res.status===204?null:res.json()
}
async function refresh(){
try{
products=await request('/rest/v1/lf_products?select=*&order=id.asc')
loaded=true;save()
}catch{
$('status').innerHTML='Catalogue unavailable. <button class="link" onclick="refresh()">Try again</button>'
}}
function admin(){
if(token)return catalogue()
show('Admin sign in',`<form id="signin"><label>Admin email<input type="email" name="email" required autocomplete="username"></label><label>Password<input type="password" name="password" autocomplete="current-password" required></label><button class="pill">Sign in</button><p id="feedback" role="alert"></p></form>`)
$('signin').onsubmit=async e=>{
e.preventDefault()
let form=e.target,fields=new FormData(form)
form.querySelector('button').disabled=true
try{
let session=await request('/auth/v1/token?grant_type=password','POST',Object.fromEntries(fields))
token=session.access_token
if(!await request('/rest/v1/rpc/lf_is_admin','POST',{},true))throw Error()
await refresh()
catalogue()
}catch{token='';if($('feedback'))$('feedback').textContent='Unable to sign in. Check your verified administrator account and password.'}
finally{form.querySelector('button').disabled=false}
}}
async function logout(){const pending=request('/auth/v1/logout?scope=local','POST',{},true);token='';dlg.close();try{await pending}catch{}}
async function writeProduct(id,product){
let method=product?(id==null?'POST':'PATCH'):'DELETE'
dlg.querySelectorAll('button').forEach(b=>b.disabled=true)
try{
const rows=await request('/rest/v1/lf_products'+(id==null?'':'?id=eq.'+id),method,product,true)
if(rows.length!==1)throw Error()
if(!product){delete cart[id];likes=likes.filter(x=>x!==id);products=products.filter(x=>x.id!==id)}
else if(id==null)products.push(rows[0])
else Object.assign(get(id),rows[0])
category=0;save();catalogue()
}catch{alert('Change could not be confirmed. Refresh and sign in again before retrying.')}
finally{dlg.querySelectorAll('button').forEach(b=>b.disabled=false)}
}

const get=id=>products.find(p=>p.id===id),pic=p=>`<img src="${esc(p.img)}" alt="${esc(p.name)}">`, items=()=>products.filter(p=>cart[p.id]>0),sum=()=>items().reduce((a,p)=>a+cart[p.id]*p.price,0)
function save(){try{localStorage.setItem('luxxeShop',JSON.stringify({cart,likes:customer?guestLikes:likes}))}catch{alert('Storage full. Changes are temporary.')}render()}
function render(){
$('count').textContent=items().reduce((a,p)=>a+cart[p.id],0)
$('tabs').innerHTML=cats.map((c,i)=>`<button class="tab ${category===i?'active':''}" aria-pressed="${category===i}" onclick="category=${i};render()">${c}</button>`).join('')
$('heartIcon').classList.toggle('liked',products.some(p=>likes.includes(p.id)))
if(!loaded)return
recent()
$('clearFilter').hidden=!query&&!budget
$('gridTitle').textContent=query?'Results for “'+query+'”':budget?'Under KES 1,600':category?cats[category]:'Shop favourites'
const filtered=products.filter(p=>(!category||p.cat===category)&&(!query||matches(p,query))&&(!budget||p.price<1600)).sort((a,b)=>Number($('sort').value)*(a.price-b.price))
$('status').textContent=filtered.length+(filtered.length===1?' product':' products')
$('grid').innerHTML=filtered.map(p=>`<article><div class="photo"><button class="wide" onclick="detail(${p.id})">${pic(p)}</button>${p.id===0||p.id===3?`<span class="tag">${p.id?'New':'Top pick'}</span>`:''}<button aria-label="Save ${esc(p.name)}" aria-pressed="${likes.includes(p.id)}" class="fav ${likes.includes(p.id)?'liked':''}" onclick="like(${p.id})">${icon('heart')}</button></div><div class="row info"><div><small>${cats[p.cat]} · ${esc(p.size)}</small><button class="name" onclick="detail(${p.id})">${esc(p.name)}</button><div class="price">${money(p.price)}</div></div><button class="plus" aria-label="Add ${esc(p.name)} to bag" onclick="change(${p.id},1)">${icon('plus')}</button></div></article>`).join('')||'<p>No products in this collection yet.</p>'
}
function show(t,body){shut();minimise();dlg.innerHTML=`<div class="bar"><h2 id="title">${esc(t)}</h2><button aria-label="Close" class="close" onclick="dlg.close()">${icon('close')}</button></div>${body}`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;dlg.querySelector(".close").focus({preventScroll:true})}
dlg.onclick=e=>{if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left)dlg.close()}


function like(i){likes=likes.includes(i)?likes.filter(v=>v!==i):[...likes,i];save();syncLikes()}
function detail(i){let p=get(i);if(!p)return;remember(p);show(p.name,`<img class="detail" src="${esc(p.img)}" alt="${esc(p.name)}"><p>${cats[p.cat]} · ${esc(p.size)}</p><p>${esc(p.desc)}</p><button class="pill" onclick="change(${i},1)">Add to bag · ${money(p.price)}</button><button class="wide link" style="margin-top:20px" onclick="like(${i});detail(${i})">${likes.includes(i)?'Remove from wishlist':'Save to wishlist'}</button>${related(p)}`)}
function list(arr,mode=''){return arr.map(p=>`<div class="item">${pic(p)}<div class="grow"><button class="name" onclick="detail(${p.id})">${esc(p.name)}</button><div class="price">${money(p.price)}</div></div>${mode==='admin'?`<button class="outline" onclick="edit(${p.id})">Edit</button>`:`<button class="plus" aria-label="Add to bag" onclick="change(${p.id},1)">${icon('plus')}</button>`}</div>`).join('')}
function wishlist(){show('Wishlist',list(products.filter(p=>likes.includes(p.id)))||'<p>Tap the heart on a product to save it here.</p>')}

function change(i,n){cart[i]=(cart[i]||0)+n;if(cart[i]<=0)delete cart[i];save();bag()}
function totals(){let s=sum(),fee=s>=5000?0:250;return `<p class="row">Subtotal <span>${money(s)}</span></p><p class="row">Delivery <span>${fee?money(fee):'Free'}</span></p><div class="row total"><b>Total</b><b>${money(s+fee)}</b></div>`}
function bag(){show('Shopping bag',(items().length?delivery()+items().map(p=>`<div class="item">${pic(p)}<div class="grow">${esc(p.name)}<br><div class="qty"><button aria-label="Decrease" onclick="change(${p.id},-1)">−</button>${cart[p.id]}<button aria-label="Increase" onclick="change(${p.id},1)">+</button></div></div><div>${money(p.price*cart[p.id])}<p><button class="link" onclick="change(${p.id},-${cart[p.id]})">Remove</button></p></div></div>`).join('')+totals()+'<button class="pill" onclick="checkout()">Checkout</button>':'<p>Your bag is empty.</p>')+'<button class="wide link" style="margin-top:22px" onclick="dlg.close()">Continue shopping</button>')}
function guestCheckout(){
show('Checkout',`<p class="muted">${customer?'Signed in as '+esc(customer.username):'Guest checkout'}</p><button class="link" onclick="bag()">Edit bag</button><p class="note">Demo checkout · Sample details are filled in for you. No payment or delivery will be made.</p>${orderLines()}<form id="pay" autocomplete="off"><h3>Delivery details</h3><label>Full name<input required pattern=".*\\S.*" value="Amani Mwangi"></label><label>Mobile number<input type="tel" required pattern="(0|\\+?254)[17][0-9]{8}" title="Use 0712345678 or +254712345678" value="0712345678"></label><label>Town and delivery address<input required pattern=".*\\S.*" value="Kilimani, Nairobi"></label><h3>Payment method</h3><label class="box"><input type="radio" name="method" value="M-Pesa" checked><strong>M-Pesa</strong><small>Mobile money</small></label><label class="box"><input type="radio" name="method" value="Card"><strong>Card</strong><small>Test Visa</small></label><p id="hint" class="small">Simulate an M-Pesa request to the mobile number above.</p>${totals()}<button class="pill" id="submitPay">Simulate M-Pesa payment</button></form>`)
$('pay').onchange=e=>{let card=e.currentTarget.elements.method.value==='Card';$('hint').textContent=card?'Test Visa •••• 4242 · No card details needed.':'Simulate an M-Pesa request to the mobile number above.';$('submitPay').textContent=card?'Simulate card payment':'Simulate M-Pesa payment'}
$('pay').onsubmit=e=>{e.preventDefault();let m=e.target.elements.method.value;show('Confirm demo',`<p>${m==='Card'?'Test Visa •••• 4242':'M-Pesa · Simulated phone prompt'}</p>${totals()}<p>No money will be charged.</p><button class="pill" onclick="finish()">Approve demo payment</button><button class="pill" onclick="bag()">Cancel</button>`)}
}
function finish(){show('Demo order confirmed','<div class="success">✓</div>'+items().map(p=>`<p>${cart[p.id]} × ${esc(p.name)}</p>`).join('')+totals()+'<p>No payment was taken or order sent.</p><button class="pill" onclick="shop(0)">Back to shop</button><button class="link wide" style="margin-top:22px" onclick="feedback()">Give feedback</button>');cart={};save()}
function catalogue(){show('Admin panel',`<p class="note">Changes update the live shop. <button class="link" onclick="logout()">Sign out</button></p><button class="pill" onclick="edit()">Add product</button><h3>Products (${products.length})</h3>${list(products,'admin')}`)}
function edit(i){
let p=get(i)||{name:'',size:'',desc:'',price:'',cat:1}
show(i==null?'Add product':'Edit product',`<button class="link" onclick="admin()">Back to catalogue</button><form id="editor"><label>Product name<input name="product" required maxlength="65" pattern=".*\\S.*" value="${esc(p.name)}"></label><label>Category<select name="cat"><option value="1">Haircare</option><option value="2" ${p.cat===2?'selected':''}>Skincare</option></select></label><label>Price (KES)<input name="price" type="number" required min="1" max="9999999" value="${p.price}"></label><label>Size<input name="size" required maxlength="30" placeholder="100 ml" value="${esc(p.size)}"></label><label>Description<textarea name="desc" maxlength="600">${esc(p.desc)}</textarea></label><label>Product photo ${p.img?'(optional replacement)':''}<input type="file" name="photo" accept="image/png,image/jpeg,image/webp" ${p.img?'':'required'}></label><button class="pill">Save product</button></form>${p.img?`<p><button class="link" onclick="removeProduct(${i})">Delete product</button></p>`:''}`)
$('editor').onsubmit=async e=>{
e.preventDefault();let f=new FormData(e.target),img=p.img,file=f.get('photo')
if(file.size){try{let b=await createImageBitmap(file),c=document.createElement('canvas'),scale=Math.min(1,850/Math.max(b.width,b.height));c.width=b.width*scale;c.height=b.height*scale;let ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(b,0,0,c.width,c.height);img=c.toDataURL('image/jpeg',.82);b.close()}catch{return alert('Choose a valid JPG, PNG or WebP image.')}}
if(!img)return alert('Please add a photo.')
let v={id:i??Date.now(),name:f.get('product').trim(),price:+f.get('price'),cat:+f.get('cat'),desc:f.get('desc'),size:f.get('size'),img}
await writeProduct(i,v)
}}
function removeProduct(i){show('Delete product?',`<p>${esc(get(i).name)} will also be removed from your bag and wishlist.</p><button class="pill" onclick="writeProduct(${i})">Delete</button><button class="pill" onclick="edit(${i})">Cancel</button>`)}

function ritual(){shut();dlg.close();$('ritual').scrollIntoView({behavior:'smooth'})}
function routine(type){
const productsForSet=(type===1?[7,2,1]:[4,3,5]).map(get).filter(Boolean)
if(!productsForSet.length)return shop(type)
show(type===1?'Wash day':'Daily skincare',`<p>${type===1?'Cleanse, detangle and define your curls.':'Cleanse, layer on serum and finish with moisturiser.'} Select the steps you want.</p><form id="setForm">${productsForSet.map(p=>`<label class="box"><input type="checkbox" value="${p.id}" checked>${pic(p)}<span>${esc(p.name)}<small>${esc(p.size)}</small></span><b class="small">${money(p.price)}</b></label>`).join('')}<p class="row"><span>Set subtotal</span><b id="setCost"></b></p><button class="pill" id="setBtn">Add routine to bag</button></form><button class="link" style="margin-top:22px" onclick="routine(${3-type})">Switch to ${type===1?'daily skincare':'wash day'}</button>`)
const selected=()=>Array.from($('setForm').querySelectorAll('input:checked'),i=>get(+i.value))
const update=()=>{$('setCost').textContent=money(selected().reduce((total,p)=>total+p.price,0));$('setBtn').disabled=!selected().length}
update();$('setForm').onchange=update
$('setForm').onsubmit=e=>{e.preventDefault();selected().forEach(p=>cart[p.id]=(cart[p.id]||0)+1);save();bag()}
}
function feedback(){
show('Give feedback',`<p>What would you keep or change about Luxxe Follicle?</p><form id="review"><label>Area<select name="topic"><option>Overall experience</option><option>Design & branding</option><option>Products & routines</option><option>Shopping bag & checkout</option><option>Mobile experience</option></select></label><label>Your comments<textarea rows="5" maxlength="1800" name="notes" required placeholder="I liked… I’d change…"></textarea></label><p class="small">Share your comments with the person who sent you this preview. Nothing is sent automatically.</p>${navigator.share?'<button class="pill" value="share">Share feedback</button>':''}<button class="pill" value="copy">Copy feedback</button><p id="result" role="status"></p></form>`)
$('review').onsubmit=async e=>{
e.preventDefault()
const data=new FormData(e.target),notes=data.get('notes').trim(),result=$('result')
if(!notes){result.textContent='Please add a comment.';return}
const text=`Luxxe Follicle · ${data.get('topic')}\n${notes}\n${location.origin}`
try{if(e.submitter?.value==='share'){await navigator.share({title:'Luxxe Follicle feedback',text});result.textContent='Feedback shared.'}else{await navigator.clipboard.writeText(text);result.textContent='Copied. Paste your feedback into your reply to the demo link.'}}catch(err){if(err.name!=='AbortError'){result.textContent='Select and copy the comments above, then paste them into your reply.';e.target.elements.notes.select()}}
}}
function delivery(){const remaining=5000-sum();return `<div class="muted">${remaining>0?money(remaining)+' more for free delivery':'You’ve unlocked free delivery'}</div><div class="delivery"><div style="width:${Math.min(100,sum()/50)}%"></div></div>`}
function orderLines(){return `<details><summary>Order summary · ${items().reduce((a,p)=>a+cart[p.id],0)} in bag</summary>${items().map(p=>`<div class="item">${pic(p)}<div class="grow">${cart[p.id]} × ${esc(p.name)}</div>${money(cart[p.id]*p.price)}</div>`).join('')}</details>`}


let query='',budget=false,openCategory=0,seen=[]
try{seen=JSON.parse(localStorage.getItem('lfSeen')||'[]')}catch{}
const searchInput=$('term')
const normal=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(' ').map(w=>w.replace(/s$/,'')).join(' ')
function matches(p,q){let keywords={0:'scalp oils',1:'curls style',2:'conditioner detangle',3:'skin hydration',4:'cleanser wash',5:'moisturizer cream',6:'mask',7:'shampoo wash'};const terms=normal([p.name,p.desc,cats[p.cat],p.size,keywords[p.id]||'',p.cat===1?'hair care':'skin care'].join(' '));return normal(q).split(' ').every(t=>terms.includes(t))}
function mini(p){return `<button type="button" class="item wide" onclick="detail(${p.id})">${pic(p)}<span>${esc(p.name)}<small>${esc(p.size)} · ${money(p.price)}</small></span></button>`}
function shut(){openCategory=0;$('mega').hidden=true;$('suggest').hidden=true;for(const id of ['hairNav','skinNav'])$(id).setAttribute('aria-expanded','false')}
function home(){shut();dlg.close();resetFilters();$('sort').value='0';category=0;render();scrollTo(0,0)}
function resetFilters(){query='';budget=false;searchInput.value=''}
function goGrid(){shut();dlg.close();render();document.querySelector('main').scrollIntoView()}
function shop(i){resetFilters();category=i;goGrid()}
function under(){resetFilters();budget=true;category=0;goGrid()}
function help(){shut();dlg.close();document.querySelector('.faq').scrollIntoView()}
function drop(i){
if(openCategory===i)return shut()
shut();openCategory=i;$(i===1?'hairNav':'skinNav').setAttribute('aria-expanded','true')
$('mega').innerHTML=`<div class="row"><strong>${cats[i]}</strong><button class="link" onclick="shop(${i})">Shop all ${cats[i].toLowerCase()}</button></div>`+products.filter(p=>p.cat===i).slice(0,4).map(mini).join('')
$('mega').hidden=false}
function menu(){show('Explore',`<div class="menuList"><button class="item wide" onclick="home()">Home</button><button class="item wide" onclick="shop(0)">Shop all products</button>${[1,2].map(i=>`<details><summary>${cats[i]}</summary><button class="link" onclick="shop(${i})">Shop all ${cats[i].toLowerCase()}</button>${products.filter(p=>p.cat===i).map(mini).join('')}</details>`).join('')}<button class="item wide" onclick="ritual()">Build a routine</button><button class="item wide" onclick="under()">Under KES 1,600</button><button class="item wide" onclick="account()">My account</button><button class="item wide" onclick="wishlist()">Wishlist</button><button class="item wide" onclick="help()">Help & FAQs</button><button class="item wide" onclick="openChat()">Chat on WhatsApp</button><button class="item wide" onclick="feedback()">Give feedback</button></div>`)}
function runSearch(q){resetFilters();query=q.trim();searchInput.value=query;category=0;goGrid();searchInput.blur()}
function suggest(){
shut()
let q=searchInput.value.trim(),arr=products.filter(p=>matches(p,q))
$('suggest').innerHTML=(!q?`<strong>Popular searches</strong><div class="shortcuts">${['Rosemary','Curls','Face wash','Serum'].map(v=>`<button type="button" class="outline" onclick="runSearch('${v}')">${v}</button>`).join('')}</div>`:'')+(loaded?(arr.length?arr.slice(0,4).map(mini).join('')+`<button class="link" type="submit">View all ${arr.length} results</button>`:'<p>No matches. Try “oil” or “serum”.</p><button class="link" type="button" onclick="shop(0)">Browse all products</button>'):'<p>Loading the collection…</p>')
$('suggest').hidden=false}
$('finder').onsubmit=e=>{e.preventDefault();runSearch(searchInput.value)}
searchInput.onfocus=searchInput.oninput=suggest
document.addEventListener('click',e=>{if(!e.target.closest('header'))shut()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'){shut();minimise();searchInput.blur()}})
function remember(p){seen=[p.id,...seen.filter(id=>id!==p.id)].slice(0,5);try{localStorage.setItem('lfSeen',JSON.stringify(seen))}catch{}recent()}
function recent(){const arr=seen.map(get).filter(Boolean);$('recent').hidden=!arr.length;$('recent').innerHTML=`<div class="row"><h3>Recently viewed</h3><button class="link" onclick="clearSeen()">Clear history</button></div><div class="recentRow">${arr.map(mini).join('')}</div>`}
function clearSeen(){seen=[];localStorage.removeItem('lfSeen');recent()}
function related(p){const arr=products.filter(x=>x.cat===p.cat&&x.id!==p.id).slice(0,2);return arr.length?`<div class="mix"><h3>Pairs well with</h3>${arr.map(mini).join('')}</div>`:''}
function minimise(){$('chatCard').hidden=true}
function hideChat(){minimise();$('chat').hidden=true;try{sessionStorage.setItem('hideWA','1')}catch{}}
function openChat(){shut();dlg.close();$('chat').hidden=false;$('chatCard').hidden=false;try{sessionStorage.removeItem('hideWA')}catch{};updateWA()}
function updateWA(){$('whats').href='https://wa.me/254143399321?text='+encodeURIComponent($('message').value.trim())}
$('message').oninput=updateWA
try{$('chat').hidden=sessionStorage.getItem('hideWA')==='1'}catch{}
const policies={
refund:['Refund policy','No charges in this demo','The checkout simulates a payment. No funds are collected, so there is no transaction to refund. You can remove products or cancel the checkout before confirming.','If you see a charge','Contact your payment provider directly and let us know through WhatsApp. Never send a PIN, password, full card number or one-time code.','Before launch','Return windows, eligibility and refund timelines will be published before we accept real orders.'],
delivery:['Shipping policy','Demo delivery rates','Delivery is estimated at KES 250 for a bag below KES 5,000. At KES 5,000 or more the demo shows free delivery.','Dispatch and tracking','No parcel is created and no courier receives your details. Delivery areas and times will be confirmed before launch.'],
privacy:['Privacy policy','Browsing and checkout','This demo keeps your bag, recent products and guest wishlist in your browser. Use sample checkout details. The shop does not submit your delivery details to a server or collect payment credentials.','Optional account','Supabase stores your chosen username, password hash, sign-in controls and saved product IDs. Your session is held in this tab. Use a demo password you do not use elsewhere. Sign out to end your session or delete the account under My account.','Service providers','Vercel hosts the site. Supabase provides the catalogue and accounts. These services may process technical data such as IP addresses and request logs outside Kenya. WhatsApp and social platforms apply their own policies when you open their links. Feedback is shared only when you choose to share or copy it.','Your choices','Clear browser data to remove local preferences. Contact us about access, corrections or deletion using the WhatsApp link below.'],
terms:['Terms of service','Preview only','Luxxe Follicle is a demonstration store. The catalogue, images and prices are illustrative. A demo confirmation does not create a purchase, payment or delivery obligation.','Accounts and use','Use a unique demo password and a nickname. Keep credentials private and use the site only for its intended shopping and feedback features. Guest checkout requires no account.','Product information','Descriptions are examples. Check the final product label and ingredients before using a real product.']}
function policy(key){let [title,...lines]=policies[key];show(title,`<div class="policy"><span class="eyebrow">Luxxe Follicle · Preview</span>${lines.map((line,i)=>i%2?`<p>${line}</p>`:`<h3>${line}</h3>`).join('')}<button class="outline" onclick="openChat()">Contact us on WhatsApp</button></div>`)}


let customer=null,guestLikes=[...likes],sync=Promise.resolve()
const rpc=(op,fields={})=>request('/rest/v1/rpc/lf_customer','POST',{op,...fields})
function updateMember(){
$('memberText').textContent=customer?customer.username:'Sign in'
$('member').setAttribute('aria-label',customer?'My account':'Sign in or create account')
try{if(customer)sessionStorage.setItem('lfMember',JSON.stringify(customer));else sessionStorage.removeItem('lfMember')}catch{}
}
async function restore(){
let session
try{session=JSON.parse(sessionStorage.getItem('lfMember')||'null');if(!session)return
const r=await rpc('read',{ticket:session.ticket})
if(r.username&&!customer){customer=session;likes=r.saved;save()}
}catch{}finally{updateMember()}}
function syncLikes(){
if(!customer)return
let ticket=customer.ticket,saved=[...likes]
sync=sync.then(async()=>{if(customer?.ticket!==ticket)return
try{let r=await rpc('save',{ticket,saved});if(!r.ok)throw Error()}catch{if(customer?.ticket===ticket)alert('Could not sync this wishlist. Sign in again to reconnect.')}})}
function account(next=false,create=false){
if(customer){show('My account',`<div class="userbar"><strong>Hi, ${esc(customer.username)}</strong><p>Your wishlist follows you when you sign in on another device.</p></div><button class="item wide" onclick="wishlist()">My wishlist (${likes.length})</button><button class="item wide" onclick="bag()">Shopping bag</button><button class="item wide" onclick="shop(0)">Continue shopping</button><button class="outline choice" onclick="endMembership()">Sign out</button><button class="link" onclick="confirmErase()">Delete demo account</button>`);return}
show(create?'Create account':'Sign in',`<p>Keep your favourite products in one wishlist across devices.</p><form id="customerForm"><label>Username<input required autocomplete="username" name="handle" pattern="[a-zA-Z0-9_]{3,24}" maxlength="24" title="3 to 24 letters, numbers or underscores" placeholder="Choose a nickname"></label><label>Password<input required type="password" name="pass" minlength="10" maxlength="64" autocomplete="${create?'new-password':'current-password'}" placeholder="At least 10 characters"></label>${create?'<label>Confirm password<input type="password" name="repeat" required autocomplete="new-password"></label><p class="small">Use a unique demo password. No email is required and password recovery is unavailable.</p>':''}<p id="signupMsg" role="alert"></p><button class="pill">${create?'Create account':'Sign in'}</button></form><button class="outline choice" onclick="account(${next},${!create})">${create?'Already registered? Sign in':'Create an account'}</button><button class="wide link" onclick="${next?'guestCheckout()':'shop(0)'}">Continue as guest</button>`)
$('customerForm').onsubmit=async e=>{
e.preventDefault();let f=e.target,d=new FormData(f),pass=d.get('pass'),username=d.get('handle').toLowerCase(),msg=$('signupMsg')
if(create&&pass!==d.get('repeat')){msg.textContent='The passwords don’t match.';return}
f.querySelector('button').disabled=true;msg.textContent='Please wait…'
try{
let bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('luxxe-demo:'+username+':'+pass))
let proof=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
let r=await rpc(create?'register':'login',{handle:username,proof})
if(!r.ticket){msg.textContent=r.busy?'Too many attempts. Please try again later.':create?'That username is unavailable. Try another.':'Check your username and password.';return}
if(!f.isConnected)return
guestLikes=[...likes];customer={username,ticket:r.ticket};likes=[...new Set([...r.saved,...likes])];updateMember();save();syncLikes()
if(next)guestCheckout();else account()
}catch{msg.textContent='Unable to connect. Please try again or continue as a guest.'}finally{f.querySelector('button').disabled=false}
}}
function confirmErase(){show('Delete account?',`<p>This permanently removes your demo account and its saved wishlist.</p><button class="pill" onclick="endMembership(true)">Delete my account</button><button class="outline choice" onclick="account()">Cancel</button>`)}
async function endMembership(erase=false){
if(!customer)return
try{let r=await rpc(erase?'erase':'logout',{ticket:customer.ticket});if(erase&&!r.ok)throw Error()}catch{if(erase)return alert('Unable to confirm deletion. Sign in and try again.')}
customer=null;likes=[...guestLikes];updateMember();save();dlg.close()
}
function checkout(){
if(customer)return guestCheckout()
show('Checkout',`<p>Choose how you’d like to continue.</p>${orderLines()}${totals()}<button class="pill" onclick="guestCheckout()">Continue as guest</button><button class="outline choice" onclick="account(true)">Sign in</button><button class="link wide" onclick="account(true,true)">Create an account</button><p class="small">Demo checkout · No payment or delivery will be made.</p>`)
}

render();refresh();restore()

