(function(){
// Runs on the separate pages (MULTI) and in the single offline file.
var qa=function(s){return [].slice.call(document.querySelectorAll(s))},ps=qa('.page'),MULTI=ps.length===1,d=document.querySelector('aside details'),wide=matchMedia('(min-width:821px)'),sel=document.getElementById('model'),run='';
function menu(){d.open=wide.matches}menu();wide.addEventListener('change',menu);
// Keep the current page in view inside a menu taller than the screen
function keep(){var s=document.querySelector('aside'),c=s.querySelector('[aria-current]');if(!c||!c.offsetHeight)return;var t=c.getBoundingClientRect().top-s.getBoundingClientRect().top+s.scrollTop;if(t<s.scrollTop||t+c.offsetHeight>s.scrollTop+s.clientHeight)s.scrollTop=t-s.clientHeight/3}
keep();d.addEventListener('toggle',function(){if(d.open)keep()});
function show(first){var id=location.hash.slice(1),t=id&&document.getElementById(id),p=t&&t.closest('.page')||ps[0],sub=t&&t!==p?t:null;var o=document.querySelector('.pop:popover-open');if(o)o.hidePopover();ps.forEach(function(x){x.classList.toggle('on',x===p)});qa('aside nav a').forEach(function(a){if(a.getAttribute('href')==='#'+p.id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});var fam=document.querySelector('aside .fam');if(fam)fam.open=!!fam.querySelector('[aria-current]');keep();document.title=p.dataset.t+' - LLM Anatomy';document.querySelector('summary').textContent='\u2630 '+p.dataset.t;if(!wide.matches)d.open=false;if(window.SIM)SIM.stop();var sl=p.querySelector('.simslot');if(sl&&window.SIM)setTimeout(function(){var n=run;run='';SIM.mount(sl,n)},0);if(sub)sub.scrollIntoView();else scrollTo(0,0);if(!first)(sub&&sub.querySelector('h2,h3')||p.querySelector('h1')).focus({preventScroll:true})}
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
// Puts a box under something, or above it if there's no room
function put(el,b,gap){var w=el.offsetWidth,t=el.offsetHeight,m=12,W=document.documentElement.clientWidth,H=innerHeight,y=b.bottom+gap;if(y+t>H-m)y=b.top-t-gap;if(y<m)y=Math.max(m,(H-t)/2);el.style.left=Math.min(Math.max(m,b.left+b.width/2-w/2),W-w-m)+'px';el.style.top=y+'px'}
qa('.pop').forEach(function(p){p.addEventListener('toggle',function(e){if(e.newState!=='open'||!last)return;p.classList.add('at');put(p,last.getBoundingClientRect(),8)})});
if(qa('.pop').length)addEventListener('scroll',function(){var o=document.querySelector('.pop:popover-open');if(o)o.hidePopover()},{passive:true});
// Glossary tips: point at a term, move to it with the keyboard, or tap it. A click or second tap opens the glossary.
var tip=document.createElement('div'),tipOf=null,at,wait,kind='';tip.className='tip';tip.id='tip';tip.setAttribute('role','tooltip');tip.setAttribute('popover','manual');
if(tip.showPopover){document.body.appendChild(tip);
 var term=function(e){return e.target.closest&&e.target.closest('.tm[data-tip]')},
 hide=function(){clearTimeout(wait);if(!tipOf)return;tipOf.removeAttribute('aria-describedby');tipOf=null;tip.hidePopover()},
 open=function(a,x){if(!a.isConnected)return;hide();tipOf=a;tip.textContent='';[['b',a.dataset.term],['span',a.dataset.tip]].concat(x?[['em','Tap again to open the glossary']]:[]).forEach(function(r){var n=document.createElement(r[0]);n.textContent=r[1];tip.appendChild(n)});a.setAttribute('aria-describedby','tip');tip.showPopover();at=a.getBoundingClientRect();var r=[].slice.call(a.getClientRects());put(tip,x?at:r[r.length-1],5)};
 document.addEventListener('pointerover',function(e){if(e.pointerType!=='mouse')return;var a=term(e);if(tip.contains(e.target)||a&&a===tipOf){clearTimeout(wait);return}clearTimeout(wait);if(a)wait=setTimeout(function(){open(a)},120);else if(tipOf)wait=setTimeout(hide,150)});
 document.documentElement.addEventListener('pointerleave',hide);
 document.addEventListener('focusin',function(e){var a=term(e);if(a&&a.matches(':focus-visible'))open(a)});document.addEventListener('focusout',hide);
 document.addEventListener('pointerdown',function(e){kind=e.pointerType},true);
 document.addEventListener('click',function(e){var a=term(e);if(a&&kind==='touch'&&a!==tipOf){e.preventDefault();open(a,1)}else if(!tip.contains(e.target))hide()});
 document.addEventListener('keydown',function(e){kind='';if(e.key==='Escape')hide()});addEventListener('scroll',function(){if(!tipOf)return;var b=tipOf.getBoundingClientRect();if(tipOf.matches(':focus-visible'))put(tip,b,5);else if(Math.abs(b.top-at.top)+Math.abs(b.left-at.left)>4)hide()},{passive:true,capture:true});
 new MutationObserver(function(){if(tipOf&&!tipOf.isConnected)hide()}).observe(document.querySelector('main'),{childList:true,subtree:true})}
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
 document.addEventListener('click',function(e){if(!e.defaultPrevented&&e.target.closest('a[href^="#g-"],a[href^="#gt-"]')){gq.value='';gorder(false)}})}
// Compare table
var q=document.getElementById('q');
if(q){var rs=qa('#compare tbody tr'),f=function(){var w=q.value.toLowerCase().trim().split(/\s+/),n=0;rs.forEach(function(r){var t=r.textContent.toLowerCase(),ok=w.every(function(x){return t.indexOf(x)>=0});r.hidden=!ok;n+=ok});document.getElementById('cnt').textContent=n+' of '+rs.length+' models'};q.oninput=f;f()}
})();
