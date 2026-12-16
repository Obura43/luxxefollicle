
const icons={truck:'M2 17V6h13v11H8M15 9h4l3 4v4h-2M2 17h2M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',menu:'M2 6h20M2 12h20M2 18h20',bag:'M4 7H20L21 21H3ZM8 9V6a4 4 0 0 1 8 0v3',heart:'M12 21 3 12C-3 5 6 0 12 6 18 0 27 5 21 12Z',search:'M17 17l5 5M19 10.7a8.3 8.3 0 1 1-16.6 0 8.3 8.3 0 1 1 16.6 0',flower:'M12 21Q2 22 1 10Q11 10 12 21Q22 22 23 10Q13 10 12 21ZM12 21Q4 10 12 2Q20 10 12 21M5 10L4 6Q7 6 9 9M19 10L20 6Q17 6 15 9',plus:'M12 4v16M4 12h16',close:'M5 5l14 14M19 5 5 19'}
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
function save(){try{localStorage.setItem('luxxeShop',JSON.stringify({cart,likes}))}catch{alert('Storage full. Changes are temporary.')}render()}
function render(){
$('count').textContent=items().reduce((a,p)=>a+cart[p.id],0)
$('tabs').innerHTML=cats.map((c,i)=>`<button class="tab ${category===i?'active':''}" aria-pressed="${category===i}" onclick="category=${i};render()">${c}</button>`).join('')
$('heartIcon').classList.toggle('liked',products.some(p=>likes.includes(p.id)))
if(!loaded)return
const filtered=products.filter(p=>!category||p.cat===category).sort((a,b)=>Number($('sort').value)*(a.price-b.price))
$('status').textContent=filtered.length+(filtered.length===1?' product':' products')
$('grid').innerHTML=filtered.map(p=>`<article><div class="photo"><button class="wide" onclick="detail(${p.id})">${pic(p)}</button>${p.id===0||p.id===3?`<span class="tag">${p.id?'New':'Top pick'}</span>`:''}<button aria-label="Save ${esc(p.name)}" aria-pressed="${likes.includes(p.id)}" class="fav ${likes.includes(p.id)?'liked':''}" onclick="like(${p.id})">${icon('heart')}</button></div><div class="row info"><div><small>${cats[p.cat]} · ${esc(p.size)}</small><button class="name" onclick="detail(${p.id})">${esc(p.name)}</button><div class="price">${money(p.price)}</div></div><button class="plus" aria-label="Add ${esc(p.name)} to bag" onclick="change(${p.id},1)">${icon('plus')}</button></div></article>`).join('')||'<p>No products in this collection yet.</p>'
}
function show(t,body){dlg.innerHTML=`<div class="bar"><h2 id="title">${esc(t)}</h2><button aria-label="Close" class="close" onclick="dlg.close()">${icon('close')}</button></div>${body}`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;dlg.querySelector(".close").focus({preventScroll:true})}
dlg.onclick=e=>{if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left)dlg.close()}
function shop(i){dlg.close();category=i;render();document.querySelector('main').scrollIntoView()}
function menu(){show('Shop',cats.map((c,i)=>`<button class="item wide" onclick="shop(${i})">${i?c:'Shop all'}</button>`).join('')+'<button class="item wide" onclick="ritual()">Build a routine</button><button class="item wide" onclick="feedback()">Give feedback</button><button class="item wide" onclick="admin()">Admin sign in</button>')}
function like(i){likes=likes.includes(i)?likes.filter(v=>v!==i):[...likes,i];save()}
function detail(i){let p=get(i);show(p.name,`<img class="detail" src="${esc(p.img)}" alt="${esc(p.name)}"><p>${cats[p.cat]} · ${esc(p.size)}</p><p>${esc(p.desc)}</p><button class="pill" onclick="change(${i},1)">Add to bag · ${money(p.price)}</button><button class="wide link" style="margin-top:20px" onclick="like(${i});detail(${i})">${likes.includes(i)?'Remove from wishlist':'Save to wishlist'}</button>`)}
function list(arr,mode=''){return arr.map(p=>`<div class="item">${pic(p)}<div class="grow"><button class="name" onclick="detail(${p.id})">${esc(p.name)}</button><div class="price">${money(p.price)}</div></div>${mode==='admin'?`<button class="outline" onclick="edit(${p.id})">Edit</button>`:`<button class="plus" aria-label="Add to bag" onclick="change(${p.id},1)">${icon('plus')}</button>`}</div>`).join('')}
function wishlist(){show('Wishlist',list(products.filter(p=>likes.includes(p.id)))||'<p>Tap the heart on a product to save it here.</p>')}
function searchShop(){show('Search',`<input type="search" placeholder="Search haircare and skincare" aria-label="Search products" id="q"><div id="matches">${list(products)}</div>`);$('q').focus();$('q').oninput=e=>$('matches').innerHTML=list(products.filter(p=>(p.name+' '+cats[p.cat]+' '+p.desc).toLowerCase().includes(e.target.value.trim().toLowerCase())))||'<p>No matches found.</p>'}
function change(i,n){cart[i]=(cart[i]||0)+n;if(cart[i]<=0)delete cart[i];save();bag()}
function totals(){let s=sum(),fee=s>=5000?0:250;return `<p class="row">Subtotal <span>${money(s)}</span></p><p class="row">Delivery <span>${fee?money(fee):'Free'}</span></p><div class="row total"><b>Total</b><b>${money(s+fee)}</b></div>`}
function bag(){show('Shopping bag',(items().length?delivery()+items().map(p=>`<div class="item">${pic(p)}<div class="grow">${esc(p.name)}<br><div class="qty"><button aria-label="Decrease" onclick="change(${p.id},-1)">−</button>${cart[p.id]}<button aria-label="Increase" onclick="change(${p.id},1)">+</button></div></div><div>${money(p.price*cart[p.id])}<p><button class="link" onclick="change(${p.id},-${cart[p.id]})">Remove</button></p></div></div>`).join('')+totals()+'<button class="pill" onclick="checkout()">Checkout</button>':'<p>Your bag is empty.</p>')+'<button class="wide link" style="margin-top:22px" onclick="dlg.close()">Continue shopping</button>')}
function checkout(){
show('Checkout',`<button class="link" onclick="bag()">Edit bag</button><p class="note">Demo checkout · Sample details are filled in for you. No payment or delivery will be made.</p>${orderLines()}<form id="pay" autocomplete="off"><h3>Delivery details</h3><label>Full name<input required pattern=".*\\S.*" value="Amani Mwangi"></label><label>Mobile number<input type="tel" required pattern="(0|\\+?254)[17][0-9]{8}" title="Use 0712345678 or +254712345678" value="0712345678"></label><label>Town and delivery address<input required pattern=".*\\S.*" value="Kilimani, Nairobi"></label><h3>Payment method</h3><label class="box"><input type="radio" name="method" value="M-Pesa" checked><strong>M-Pesa</strong><small>Mobile money</small></label><label class="box"><input type="radio" name="method" value="Card"><strong>Card</strong><small>Test Visa</small></label><p id="hint" class="small">Simulate an M-Pesa request to the mobile number above.</p>${totals()}<button class="pill" id="submitPay">Simulate M-Pesa payment</button></form>`)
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

function ritual(){dlg.close();$('ritual').scrollIntoView({behavior:'smooth'})}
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

render();refresh()
