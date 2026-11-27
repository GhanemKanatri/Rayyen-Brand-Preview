const el = id => document.getElementById(id);
const money = value => value.toLocaleString('ar-AE') + ' د.إ';
const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
const escapeText = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize = text => text.replace(/[\u064B-\u065F]/g,'').replace(/[أإآ]/g,'ا').trim();
const finishes = ['لامعة','مخملية','محدّدة','متنوعة','مضيئة','محدّدة','ساتان','لامعة','محدّدة','طبيعية','لامعة','مطفية','متنوعة'];
const colors = ['#924258','#c87d84','#805040','#c87678','#cead78','#543349','#913849','#caa28c','#211b1d','#775249','#de9277','#a5724f','#a86873'];
const looks = [
  {name:'يومية ناعمة',ids:[1,0,2]},
  {name:'إشراقة ذهبية',ids:[4,0,1]},
  {name:'مسائية كرزية',ids:[6,5,2]}
];
const ids = inventory.map((_,id)=>id);
const valid = id => Number.isInteger(id) && id >= 0 && id < inventory.length;
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
function readIds(key){const value=read(key,[]);return Array.isArray(value)?[...new Set(value.filter(valid))]:[]}
const cartKey='mubrmj-cart-v1', favKey='mubrmj-favorites-v1', recentKey='mubrmj-recent-v1';
let cart={}, saved=readIds(favKey), recent=readIds(recentKey).slice(0,4), compare=[];
for(const [id,q] of Object.entries(read(cartKey,{})||{})){
  if(/^\d+$/.test(id)&&valid(Number(id))&&Number.isSafeInteger(q)&&q>0) cart[id]=Math.min(q,20);
}
let category='الكل', activeLook=0, selected=[...looks[0].ids], panelMode='', quickId=0, quantity=1, toastTimer;
const photo = id => inventory[id][5]
  ? '<img class="photo photo-single" src="./'+inventory[id][5]+'?v=rayyen" alt="'+inventory[id][0]+'" width="600" height="600" loading="lazy">'
  : '<span class="photo" role="img" aria-label="'+inventory[id][0]+'" style="--x:'+((id%4)*100/3)+'%;--y:'+Math.floor(id/4)*100+'%"></span>';
const shade = id => '<span class="shade"><i class="swatch" style="--c:'+colors[id]+'"></i>'+inventory[id][1]+'</span>';
function card(id){
  const p=inventory[id];
  return '<article class="card"><div class="art"><button class="photo-btn" data-quick="'+id+'" aria-label="تفاصيل '+p[0]+'">'+photo(id)+'</button><button class="heart" data-save="'+id+'" aria-label="حفظ '+p[0]+' في المفضلة" aria-pressed="'+saved.includes(id)+'">'+icon('heart')+'</button></div><div class="card-head"><h3><button data-quick="'+id+'">'+p[0]+'</button></h3><span class="price">'+money(p[3])+'</span></div>'+shade(id)+'<div class="card-tools"><button data-add="'+id+'">+ أضيفي للسلة</button><button data-compare="'+id+'" aria-pressed="'+compare.includes(id)+'">'+(compare.includes(id)?'✓ في المقارنة':'مقارنة')+'</button></div></article>';
}
function refreshCards(){
  document.querySelectorAll('[data-save]').forEach(b=>b.setAttribute('aria-pressed',saved.includes(Number(b.dataset.save))));
  document.querySelectorAll('[data-compare]').forEach(b=>{
    const on=compare.includes(Number(b.dataset.compare));b.setAttribute('aria-pressed',on); b.textContent=on?'✓ في المقارنة':'مقارنة';
  });
  el('compareCount').textContent=compare.length;
}
function render(){
  const query=normalize(el('query').value),budget=Number(el('budget').value),finish=el('finish').value;
  const matches = id => normalize(inventory[id].slice(0,3).join(' ')).includes(query);
  const hits=ids.filter(id=>(category==='الكل'||inventory[id][2]===category||(category==='وصل حديثًا'&&inventory[id][5]))&&(!budget||inventory[id][3]<=budget)&&(!finish||finishes[id]===finish)&&matches(id));
  const sort=el('sort').value;
  if(sort!=='best') hits.sort((a,b)=>(inventory[a][3]-inventory[b][3])*(sort==='low'?1:-1));
  el('filters').innerHTML=['الكل','وصل حديثًا','شفاه','وجه','عيون','أطقم'].map(c=>'<button data-category="'+c+'" aria-pressed="'+(c===category)+'">'+c+'</button>').join('');
  const filters=[['category',category==='الكل'?'':category],['budget',budget?'حتى '+money(budget):''],['finish',finish],['query',el('query').value.trim()]].filter(([,value])=>value);
  el('applied').innerHTML=filters.map(([key,value])=>'<button data-clear="'+key+'" aria-label="إزالة '+escapeText(value)+'">'+escapeText(value)+' ×</button>').join('')+(filters.length?'<button data-reset>مسح الكل</button>':'');
  el('resultCount').textContent='عدد النتائج '+hits.length.toLocaleString('ar-AE');
  el('products').innerHTML=hits.map(card).join('')||'<p>لا توجد منتجات مطابقة. <button class="textlink" data-reset>إزالة الفلاتر</button></p>';
  const suggestions=query?ids.filter(matches).slice(0,3):[0,1,6];
  el('suggestions').innerHTML=suggestions.map(id=>'<button data-suggest="'+id+'">'+inventory[id][0]+'</button>').join('');
}
function reset(){category='الكل';for(const key of ['budget','finish','query'])el(key).value=''}
function renderRecent(){el('recent').hidden=!recent.length;el('recentItems').innerHTML=recent.map(card).join('')}
function notice(message){el('toast').textContent=message;el('toast').classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el('toast').classList.remove('on'),2100)}
function change(id,delta){const before=cart[id]||0;const next=Math.max(0,Math.min(20,before+delta));if(next)cart[id]=next;else delete cart[id];save(cartKey,cart);el('count').textContent=Object.values(cart).reduce((sum,q)=>sum+q,0);return next-before}
function add(id,q){const added=change(id,q);return added?'أضيفت '+added+' × '+inventory[id][0]:'بلغتِ الحد الأقصى لهذا المنتج'}
function panel(mode,title,body){panelMode=mode;el('panelTitle').textContent=title;el('panelBody').innerHTML=body;if(!el('panel').open)el('panel').showModal()}
function cartPanel(){
  const entries=Object.entries(cart);
  panel('cart','سلّتكِ',entries.length?entries.map(([id,q])=>'<div class="bag-row">'+photo(id)+'<strong>'+inventory[id][0]+'</strong><div class="step"><button data-step="-1" data-id="'+id+'" aria-label="إنقاص الكمية">−</button>'+q+'<button data-step="1" data-id="'+id+'" aria-label="زيادة الكمية" '+(q===20?'disabled':'')+'>+</button></div><span>'+money(q*inventory[id][3])+'</span></div>').join('')+'<p class="between"><b>الإجمالي</b><b>'+money(entries.reduce((n,[id,q])=>n+q*inventory[id][3],0))+'</b></p><p>السلة للمعاينة. الطلبات غير متاحة من هذا الرابط.</p>':'<p>سلّتكِ فارغة الآن.</p>');
}
function savedPanel(){panel('saved','مفضّلتي',saved.length?saved.map(id=>'<div class="saved-row">'+photo(id)+'<strong><button data-quick="'+id+'">'+inventory[id][0]+'</button></strong><span>'+money(inventory[id][3])+'</span><button class="textlink" data-save="'+id+'">إزالة</button></div>').join(''):'<p>اضغطي على القلب بجانب أي منتج لحفظه هنا.</p>')}
function comparison(){
  if(!compare.length){panel('compare','مقارنة المنتجات','<p>اختاري «مقارنة» على بطاقتين أو ثلاث لعرض الدرجات والأسعار جنبًا إلى جنب.</p>');return}
  const rows=[['المنتج',id=>photo(id)+'<strong>'+inventory[id][0]+'</strong>'],['الدرجة',id=>shade(id)],['اللمسة',id=>finishes[id]],['السعر',id=>money(inventory[id][3])],['',id=>'<button class="textlink" data-remove-compare="'+id+'">إزالة</button>']];
  panel('compare','مقارنة المنتجات','<table class="compare-table"><tbody>'+rows.map(([label,cell])=>'<tr><th scope="row">'+label+'</th>'+compare.map(id=>'<td>'+cell(id)+'</td>').join('')+'</tr>').join('')+'</tbody></table>');
}
function productUrl(id){const url=new URL('./',location.href);url.searchParams.set('product',id);return url}
function quickPanel(){
  const p=inventory[quickId];
  panel('quick',p[0],'<div class="quick">'+photo(quickId)+'<div>'+shade(quickId)+'<p>'+p[2]+' · لمسة '+finishes[quickId]+'</p><b>'+money(p[3])+'</b><p>الكمية <span class="step"><button data-quantity="-1" aria-label="إنقاص الكمية" '+(quantity===1?'disabled':'')+'>−</button><span>'+quantity+'</span><button data-quantity="1" aria-label="زيادة الكمية" '+(quantity===20?'disabled':'')+'>+</button></span></p><button id="quickAdd" class="cta solid">أضيفي للسلة · '+money(quantity*p[3])+'</button><div class="panel-tools"><button id="share">مشاركة المنتج</button><button data-compare="'+quickId+'">مقارنة</button></div><p class="share-status" id="quickStatus" role="status"></p></div></div>');refreshCards();
}
function openProduct(id){quickId=id;quantity=1;recent=[id,...recent.filter(i=>i!==id)].slice(0,4);save(recentKey,recent);renderRecent();quickPanel()}
async function share(){const url=productUrl(quickId).href;try{if(navigator.share){await navigator.share({title:inventory[quickId][0],url});return}await navigator.clipboard.writeText(url);el('quickStatus').textContent='نُسخ رابط المنتج.'}catch(err){if(err.name!=='AbortError'&&el('quickStatus'))el('quickStatus').textContent=url}}
function lookTotal(){const sum=selected.reduce((n,id)=>n+inventory[id][3],0);el('addLook').disabled=!selected.length;el('addLook').textContent='أضيفي الإطلالة للسلة · '+money(sum)}
function renderLook(){el('lookTabs').innerHTML=looks.map((look,i)=>'<button data-look="'+i+'" aria-pressed="'+(activeLook===i)+'">'+look.name+'</button>').join('');el('lookItems').innerHTML=looks[activeLook].ids.map(id=>'<label><input type="checkbox" data-look-item="'+id+'" '+(selected.includes(id)?'checked':'')+'>'+inventory[id][0]+'<span>'+money(inventory[id][3])+'</span></label>').join('');lookTotal()}
document.addEventListener('click',event=>{
  const b=event.target.closest('button,a');if(!b)return;
  const d=b.dataset;
  if(d.nav){reset();category=d.nav;render()}
  if(d.category){category=d.category;render();el('filters').querySelector('[aria-pressed=true]').focus()}
  if(d.clear){if(d.clear==='category')category='الكل';else el(d.clear).value='';render()}
  if(b.hasAttribute('data-reset')){reset();render()}
  if(d.suggest!==undefined){el('query').value=inventory[Number(d.suggest)][0];render();el('query').focus()}
  if(d.quick!==undefined)openProduct(Number(d.quick));
  if(d.save!==undefined){const id=Number(d.save);saved=saved.includes(id)?saved.filter(i=>i!==id):[...saved,id];save(favKey,saved);refreshCards();if(panelMode==='saved'&&el('panel').open)savedPanel()}
  if(d.compare!==undefined||d.removeCompare!==undefined){
    const id=Number(d.compare??d.removeCompare);
    if(compare.includes(id))compare=compare.filter(i=>i!==id);
    else if(compare.length<3)compare.push(id);
    else{const msg='يمكن مقارنة ثلاثة منتجات في المرة الواحدة.';if(el('quickStatus'))el('quickStatus').textContent=msg;else notice(msg)}
    refreshCards();if(panelMode==='compare'&&el('panel').open)comparison();
  }
  if(d.add!==undefined)notice(add(Number(d.add),1));
  if(d.step){change(Number(d.id),Number(d.step));cartPanel()}
  if(d.quantity){quantity=Math.max(1,Math.min(20,quantity+Number(d.quantity)));quickPanel();el('panelBody').querySelector('[data-quantity="'+d.quantity+'"]:not(:disabled)')?.focus()}
  if(d.look!==undefined){activeLook=Number(d.look);selected=[...looks[activeLook].ids];renderLook();el('lookTabs').querySelector('[aria-pressed=true]').focus()}
  if(b.id==='addLook'){const count=selected.reduce((n,id)=>n+change(id,1),0);notice(count?'أضيفت '+count+' قطعة إلى السلة.':'بلغتِ الحد الأقصى لهذه المنتجات.')}
  if(b.id==='quickAdd')el('quickStatus').textContent=add(quickId,quantity);
  if(b.id==='share')share();
  if(b.id==='bagBtn')cartPanel();
  if(b.id==='savedBtn')savedPanel();
  if(b.id==='compareBtn')comparison();
  if(b.id==='closePanel')el('panel').close();
  if(b.id==='clearRecent'){recent=[];save(recentKey,recent);renderRecent()}
  if(b.id==='searchBtn'){el('searchArea').hidden=false;el('shop').scrollIntoView();el('query').focus({preventScroll:true})}
});
el('lookItems').onchange=event=>{const id=Number(event.target.dataset.lookItem);selected=event.target.checked?[...selected,id]:selected.filter(i=>i!==id);lookTotal()};
el('panel').addEventListener('close',()=>{panelMode='';const url=new URL(location.href);if(url.searchParams.has('product')||url.searchParams.has('bag')){url.searchParams.delete('product');url.searchParams.delete('bag');history.replaceState(null,'',url)}});
el('query').oninput=render;
for(const key of ['budget','finish','sort'])el(key).onchange=render;
el('finish').innerHTML+=[...new Set(finishes)].map(f=>'<option>'+f+'</option>').join('');
render();renderLook();renderRecent();refreshCards();el('count').textContent=Object.values(cart).reduce((n,q)=>n+q,0);
const params=new URLSearchParams(location.search),product=params.get('product');
if(product!==null&&/^\d+$/.test(product)&&valid(Number(product)))openProduct(Number(product));
else if(params.get('bag')==='1')cartPanel();
