(function(){
// Runs on the separate pages (MULTI) and in the single offline file.
var qa=function(s){return [].slice.call(document.querySelectorAll(s))},ps=qa('.page'),MULTI=ps.length===1,d=document.querySelector('aside details'),wide=matchMedia('(min-width:821px)'),sel=document.getElementById('model'),run='';
function menu(){d.open=wide.matches}menu();wide.addEventListener('change',menu);
function show(first){var id=location.hash.slice(1),t=id&&document.getElementById(id),p=t&&t.closest('.page')||ps[0],sub=t&&t!==p?t:null;var o=document.querySelector('.pop:popover-open');if(o)o.hidePopover();ps.forEach(function(x){x.classList.toggle('on',x===p)});qa('aside nav a').forEach(function(a){if(a.getAttribute('href')==='#'+p.id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});document.title=p.dataset.t+' - LLM Anatomy';document.querySelector('summary').textContent='\u2630 '+p.dataset.t;if(!wide.matches)d.open=false;if(window.SIM)SIM.stop();var sl=p.querySelector('.simslot');if(sl&&window.SIM)setTimeout(function(){var n=run;run='';SIM.mount(sl,n)},0);if(sub)sub.scrollIntoView();else scrollTo(0,0);if(!first)(sub&&sub.querySelector('h2')||p.querySelector('h1')).focus({preventScroll:true})}
if(!MULTI){addEventListener('hashchange',function(){show(false)});show(true)}
// Simulator on its own page: keep the place until the tab closes or the page reloads
var slot=MULTI&&window.SIM&&document.querySelector('.simslot');
// From here on, scripts decide what shows
document.body.classList.remove('nojs');
if(slot){var h=/^#model=(.+)$/.exec(location.hash),want=h?decodeURIComponent(h[1]):'',nav=performance.getEntriesByType('navigation')[0],old=null;
 try{old=JSON.parse(sessionStorage.getItem('sim'))}catch(e){}
 if(h)history.replaceState(null,'',location.pathname);
 if(old&&old.n&&!(nav&&nav.type==='reload')&&(!want||want===old.n)){SIM.mount(slot,'');SIM.put(old)}else SIM.mount(slot,want);
 addEventListener('pagehide',function(){try{sessionStorage.setItem('sim',JSON.stringify(SIM.snap()))}catch(e){}})}
// Popovers on the design choices page
var last;document.addEventListener('click',function(e){var b=e.target.closest('.tl');if(b)last=b},true);
qa('.pop').forEach(function(p){p.addEventListener('toggle',function(e){if(e.newState!=='open'||!last)return;var b=last.getBoundingClientRect(),w=p.offsetWidth,t=p.offsetHeight,m=12,W=document.documentElement.clientWidth,H=innerHeight;p.classList.add('at');var y=b.bottom+8;if(y+t>H-m)y=b.top-t-8;if(y<m)y=Math.max(m,(H-t)/2);p.style.left=Math.min(Math.max(m,b.left+b.width/2-w/2),W-w-m)+'px';p.style.top=y+'px'})});
if(qa('.pop').length)addEventListener('scroll',function(){var o=document.querySelector('.pop:popover-open');if(o)o.hidePopover()},{passive:true});
// Model picker on the design choices page
function remember(n){try{localStorage.setItem('guide-model-2',n)}catch(e){}}
function mark(){var n=sel.value,p=PICK[n]||{};qa('.pick .lg').forEach(function(x){x.hidden=!n;if(MULTI&&x.hasAttribute('data-run'))x.href=x.href.split('#')[0]+'#model='+encodeURIComponent(n)});qa('.tl').forEach(function(b){var v=p[b.dataset.o];b.classList.toggle('purple',v==='y');b.classList.toggle('q',v==='q');b.querySelector('.mk').textContent=v==='q'?'? ':v?'\u2713 ':'';var t=document.getElementById(b.getAttribute('popovertarget')).querySelector('.glm');t.hidden=!v;t.textContent=v==='q'?'? '+n+' may use this. Not checked.':'\u2713 '+n+' uses this'});
qa('.ch').forEach(function(c){c.querySelector('.none').hidden=!n||!!c.querySelector('.tl.purple,.tl.q')});remember(n)}
if(sel){try{var k=localStorage.getItem('guide-model-2');if(k&&PICK[k])sel.value=k}catch(e){}sel.onchange=mark;mark()}
document.addEventListener('click',function(e){var t=e.target.closest('[data-run]');run=t?t.dataset.run||(sel?sel.value:''):'';var a=e.target.closest('[data-pick]');if(a){if(sel){sel.value=a.dataset.pick;mark()}else remember(a.dataset.pick)}});
// Glossary
var gq=document.getElementById('gq');
if(gq){var gi=qa('.gi'),home=gi.map(function(x){return x.parentNode}),gs=qa('.gtp:not(.gaz)'),gz=document.querySelector('.gaz'),az=false,
 gf=function(){var w=gq.value.toLowerCase().trim().split(/\s+/),n=0;gi.forEach(function(x){var t=x.textContent.toLowerCase(),ok=w.every(function(y){return t.indexOf(y)>=0});x.hidden=!ok;n+=ok});gs.forEach(function(x){x.hidden=az||!x.querySelector('.gi:not([hidden])')});gz.hidden=!az||!n;document.querySelector('.gtop').hidden=az;document.getElementById('gn').textContent=gq.value.trim()?n+' of '+gi.length:'';document.getElementById('gnone').hidden=n>0},
 gorder=function(v){az=v;var dl=gz.querySelector('dl');if(az)gi.slice().sort(function(a,b){return a.dataset.n.localeCompare(b.dataset.n)}).forEach(function(x){dl.appendChild(x)});else gi.forEach(function(x,i){home[i].appendChild(x)});qa('.gsort button').forEach(function(b){b.setAttribute('aria-pressed',(b.dataset.o==='az')===az)});gf()};
 qa('.gsort button').forEach(function(b){b.onclick=function(){gorder(b.dataset.o==='az')}});gq.oninput=gf;
 document.addEventListener('click',function(e){if(e.target.closest('a[href^="#g-"],a[href^="#gt-"]')){gq.value='';gorder(false)}})}
// Compare table
var q=document.getElementById('q');
if(q){var rs=qa('#compare tbody tr'),f=function(){var w=q.value.toLowerCase().trim().split(/\s+/),n=0;rs.forEach(function(r){var t=r.textContent.toLowerCase(),ok=w.every(function(x){return t.indexOf(x)>=0});r.hidden=!ok;n+=ok});document.getElementById('cnt').textContent=n+' of '+rs.length+' models'};q.oninput=f;f()}
})();
