(function(){
'use strict';
var P='#534ab7',PL='#afa9ec',GR='#0f6e56',MU='#57606a',LN='#8a929c';
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function R(a,b,c){var h=Math.imul(a+11,374761393)^Math.imul(b+7,668265263)^Math.imul((c||0)+3,2147483647);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296}
function pct(x){return x>=.995?'100%':x<.01?'<1%':Math.round(x*100)+'%'}
function svg(w,h,body,label){return'<div class="vs"><svg viewBox="0 0 '+w+' '+h+'" style="min-width:'+Math.min(w,460)+'px" role="img" aria-label="'+esc(label)+'">'+body+'</svg></div>'}
function tx(x,y,t,o){o=o||{};return'<text x="'+x+'" y="'+y+'" text-anchor="'+(o.a||'middle')+'" font-size="'+(o.s||13)+'" fill="'+(o.f||'#1f2328')+'"'+(o.b?' font-weight="700"':'')+'>'+esc(t)+'</text>'}
function bx(x,y,w,h,o){o=o||{};return'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(o.r==null?7:o.r)+'" fill="'+(o.f||'#fff')+'" stroke="'+(o.s||LN)+'" stroke-width="'+(o.w||1.5)+'"'+(o.d?' stroke-dasharray="'+o.d+'"':'')+(o.o?' opacity="'+o.o+'"':'')+'/>'}
function cap(t){return'<p class="vcap">'+t+'</p>'}
var S={attention:8,memory:26,thinking:1,position:12,shortcuts:4,guessing:3,bits:37};
// ---------- attention ----------
var T=['The','dog','chased','the','red','ball','and','then','it','rolled','away','.'],LK={2:{1:2},4:{3:.8},5:{4:2,3:1},8:{5:3,1:1.8},9:{8:2.2,5:2.4},10:{9:2,5:1},11:{10:1,9:1}};
function rel(q,k){return((LK[q]||{})[k]||0)-.14*(q-k)+(k===q?.3:0)}
function soft(a){var m=Math.max.apply(null,a),e=a.map(function(x){return x===-Infinity?0:Math.exp(x-m)}),s=e.reduce(function(x,y){return x+y},0);return e.map(function(x){return x/s})}
function seen(kind,q){var o=[],i,n=q+1;for(i=0;i<n;i++)o[i]=true;
 if(kind==='window')for(i=0;i<n;i++)o[i]=i>q-4;
 if(kind==='block')for(i=0;i<n;i++)o[i]=Math.floor(i/6)===Math.floor(q/6);
 if(kind==='sparse'){var r=o.map(function(_,j){return[j,rel(q,j)+(LK[q]&&LK[q][j]?1:0)+.25*R(q,j,5)]}).filter(function(x){return x[0]!==q}).sort(function(a,b){return b[1]-a[1]}).slice(0,3).map(function(x){return x[0]});r.push(q);for(i=0;i<n;i++)o[i]=r.indexOf(i)>=0}
 return o}
function shares(kind,q){var n=q+1,w=[],i;
 if(kind==='linear'||kind==='ssm'){for(i=0;i<n;i++){var f=kind==='linear'?Math.pow(.86,q-i):.55*Math.pow(.62,q-i)+.45*Math.pow(.9,q-i),later=0;if(kind==='linear')for(var j=i+1;j<n;j++)if(T[j].toLowerCase()===T[i].toLowerCase())later=1;w[i]=f*(later?.3:1)}var s=w.reduce(function(a,b){return a+b},0);return{left:w,w:w.map(function(x){return x/s})}}
 if(kind==='comp'){var G=[],win=q-3;for(i=0;i+4<=Math.max(0,win);i+=4)G.push([i,i+4]);var start=G.length*4,sc=[];for(i=0;i<n;i++)sc.push(i>=start?rel(q,i):-Infinity);G.forEach(function(g){var m=0;for(var z=g[0];z<g[1];z++)m+=rel(q,z)/4;sc.push(m+.4)});var p=soft(sc),o=p.slice(0,n);G.forEach(function(g,j){g[2]=p[n+j];for(var z=g[0];z<g[1];z++)o[z]=p[n+j]/4});return{w:o,G:G,start:start}}
 var o2=seen(kind,q);return{w:soft(o2.map(function(v,k){return v?rel(q,k):-Infinity})),ok:o2}}
function attn(kind){var q=S.attention,n=T.length,cw=60,X=function(i){return i*cw+30},h='',A=shares(kind,q),sum=kind==='linear'||kind==='ssm',y=kind==='sparse'?112:104,H=176,i;
 if(kind==='block')for(i=0;i<n;i+=6)h+=bx(i*cw+3,y-14,6*cw-6,64,{f:Math.floor(q/6)===i/6?'#f4f3fe':'#fafbfc',s:'#c9cfd8',d:'5 4',r:10})+tx(i*cw+6*cw/2,y+66,'Chunk '+(i/6+1),{s:12,f:MU});
 if(kind==='window'){var a=Math.max(0,q-3);h+=bx(a*cw+3,y-14,(q-a+1)*cw-6,64,{f:'#f4f3fe',s:'#8f88dd',d:'5 4',r:10})+tx((a+q+1)*cw/2,y+66,'In view: the last 4',{s:12,f:MU})}
 if(sum){var bxX=250,bw=220;h+=bx(bxX,8,bw,36,{f:'#e1f5ee',s:GR});h+=tx(bxX+bw/2,31,kind==='linear'?'State (running summary)':'State',{b:1});
  for(i=0;i<=q;i++){var l=A.left[i];h+='<path d="M'+X(i)+' '+y+'C'+X(i)+' '+(y-30)+' '+(bxX+bw/2)+' 70 '+(bxX+bw/2)+' 46" fill="none" stroke="'+GR+'" stroke-opacity="'+(.12+.7*l).toFixed(2)+'" stroke-width="'+(1+3*l).toFixed(1)+'"/>'}
  h+='<path d="M'+(bxX+bw)+' 26C'+(X(q)+20)+' 26 '+X(q)+' 60 '+X(q)+' '+(y-3)+'" fill="none" stroke="'+P+'" stroke-width="4" marker-end="url(#ah-'+kind+')"/>'}
 if(kind==='comp'){A.G.forEach(function(g,j){var x0=g[0]*cw+6,w=4*cw-12,c=x0+w/2;h+='<path d="M'+x0+' '+(y+34)+'L'+(c-38)+' '+(y+48)+'M'+(x0+w)+' '+(y+34)+'L'+(c+38)+' '+(y+48)+'" stroke="#7a2a92" stroke-width="1.5"/>'+bx(c-40,y+48,80,22,{f:'#f3e0f8',s:'#7a2a92'})+tx(c,y+64,'Group '+(j+1)+': '+pct(g[2]),{s:11.5});var up=60+Math.abs(X(q)-c)*.02;h+='<path d="M'+X(q)+' '+y+'C'+X(q)+' '+(y-up)+' '+c+' '+(y-up)+' '+c+' '+(y-3)+'" fill="none" stroke="#7a2a92" stroke-opacity=".75" stroke-width="'+(1.5+7*g[2]).toFixed(1)+'"/><path d="M'+x0+' '+(y-4)+'H'+(x0+w)+'" stroke="#7a2a92" stroke-width="3"/>'})}
 if(!sum)for(i=0;i<q;i++){var v=A.w[i];if(kind==='comp'&&i<A.start)continue;if(v<.02)continue;var up2=Math.min(88,22+Math.abs(X(q)-X(i))*.16);h+='<path d="M'+X(q)+' '+y+'C'+X(q)+' '+(y-up2)+' '+X(i)+' '+(y-up2)+' '+X(i)+' '+y+'" fill="none" stroke="'+P+'" stroke-opacity="'+Math.min(.95,.25+1.5*v).toFixed(2)+'" stroke-width="'+(1+9*v).toFixed(1)+'"/>'}
 for(i=0;i<n;i++){var un=i>q||(A.ok&&!A.ok[i]),fo=i===q,v2=i<=q?A.w[i]:0;h+='<g class="tkb" data-q="'+i+'" style="cursor:pointer">'+bx(i*cw+4,y,cw-8,30,{f:fo?'#fff':un?'#f3f4f6':'rgba(175,169,236,'+Math.min(.9,.1+v2*2).toFixed(2)+')',s:fo?P:un?'#cfd4db':'#8f88dd',w:fo?3:1.3})+tx(X(i),y+20,T[i],{s:13,f:un?'#9aa2ad':'#1f2328',b:fo})+'</g>';
  if(i<=q&&!un&&v2>=.04&&!(kind==='comp'&&i<A.start)&&!sum)h+=tx(X(i),y+43,pct(v2),{s:10.5,f:MU});
  if(sum&&i<=q){var bh=26*A.left[i];h+='<rect x="'+(X(i)-9)+'" y="'+(y+36)+'" width="18" height="'+Math.max(2,bh).toFixed(1)+'" rx="2" fill="#1d9e75"/>'}}
 if(kind==='sparse')for(i=0;i<=q;i++){var qs=Math.max(.08,Math.min(1,(rel(q,i)+2)/4.6)),pk=A.ok[i];h+='<rect x="'+(X(i)-9)+'" y="'+(y+50)+'" width="18" height="'+(20*qs).toFixed(1)+'" rx="2" fill="'+(pk?'#993c1d':'#f0c7b4')+'"/>'}
 var defs='<defs><marker id="ah-'+kind+'" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="'+P+'"/></marker></defs>',c={full:'Every earlier token is in view.',window:'Gray tokens are out of view. Real windows range from 128 to 4,096 tokens in the models here.',block:'Gray tokens are out of view. Real chunks can be 8,192 tokens.',sparse:'The bars are the quick scores. Dark ones were picked. Real models pick up to 2,048.',linear:'The bars show how much of each token is left in the state.'+(q>=3?' The first "The" has faded more, because the later "the" replaced part of it.':''),ssm:'The bars show how much of each token is left in the state.',comp:'The first tokens are combined into groups of 4. Real groups can be 128.'}[kind];
 if(kind==='comp'&&!A.G.length)c='Nothing is old enough to combine yet. Try a later token.';
 return'<div class="vattn">'+svg(720,H,defs+h,'How '+T[q]+' looks back')+'<div class="vm">'+matrix(kind)+'</div></div>'+cap(c)}
function matrix(kind){var n=T.length,h='',c=13,mx;for(var q=0;q<n;q++){var A=shares(kind,q);for(var k=0;k<n;k++){var v=k<=q?A.w[k]:0,can=k<=q&&(!A.ok||A.ok[k]);h+='<rect x="'+(k*c+1)+'" y="'+(q*c+1)+'" width="'+(c-1.5)+'" height="'+(c-1.5)+'" rx="2" fill="'+(can?'rgba(83,74,183,'+Math.min(1,.16+v*1.5).toFixed(2)+')':k>q?'#f7f8fa':'#e8ebef')+'"/>'}}
 q=S.attention;h+='<rect x="0" y="'+(q*c)+'" width="'+(n*c)+'" height="'+c+'" fill="none" stroke="#1f2328" stroke-width="1.5"/>';return'<svg viewBox="-1 -1 '+(n*c+2)+' '+(n*c+2)+'" role="img" aria-label="Which tokens can see which">'+h+'</svg><p class="vcap">All '+n+' tokens at once. Each row looks back.</p>'}
// ---------- notes ----------
function bytes(b){return b>=1e9?(b/1e9).toFixed(1)+' GB':b>=1e6?(b/1e6).toFixed(b<1e7?1:0)+' MB':Math.round(b/1e3)+' KB'}
function memN(){return Math.round(Math.pow(2,S.memory/2))}
var MEM={MHA:function(n){return n*16384},GQA:function(n){return n*4096},MLA:function(n){return n*1152},'Recurrent state':function(){return 32*128*128*2}};
function mem(kind){var h='',i,X=function(i){return 46+i*74};
 if(kind!=='sum')for(i=0;i<8;i++)h+='<circle cx="'+X(i)+'" cy="22" r="13" fill="#eeedfe" stroke="'+P+'" stroke-width="1.5"/>'+tx(X(i),26,i+1,{s:12});
 if(kind==='normal')for(i=0;i<8;i++)h+='<path d="M'+X(i)+' 35V60" stroke="'+LN+'" stroke-width="1.5"/>'+bx(X(i)-27,60,54,34,{f:'#e1f5ee',s:GR})+tx(X(i),81,'K, V',{s:12});
 if(kind==='gqa')for(i=0;i<2;i++){var c=(X(i*4)+X(i*4+3))/2;for(var j=0;j<4;j++)h+='<path d="M'+X(i*4+j)+' 35L'+c+' 60" stroke="'+LN+'" stroke-width="1.5"/>';h+=bx(c-40,60,80,34,{f:'#e1f5ee',s:GR})+tx(c,81,'K, V',{s:13})}
 if(kind==='mla'){h+='<path d="M30 46H590L340 62H280Z" fill="#e1f5ee" stroke="'+GR+'" stroke-width="1.2"/>'+bx(270,62,80,30,{f:'#9fe1cb',s:GR})+tx(310,82,'latent',{s:12.5,b:1})+tx(460,84,'Compressed to save, expanded to use',{s:12.5,f:MU})}
 if(kind==='sum'){h+=bx(220,22,180,62,{f:'#9fe1cb',s:GR})+tx(310,50,'One state',{b:1,s:15})+tx(310,70,'always the same size',{s:12.5,f:MU});for(i=0;i<4;i++)h+=bx(20+i*46,38,38,28,{f:'#fff'})+tx(39+i*46,57,['The','dog','ran','off'][i],{s:12});h+='<path d="M204 52H216" stroke="'+LN+'" stroke-width="2"/>'}
 var n=memN(),names=Object.keys(MEM),me={normal:0,gqa:1,mla:2,sum:3}[kind],v=names.map(function(k){return MEM[k](n)}),mx=Math.max.apply(null,v);
 return svg(620,100,h,'How keys and values are stored')+'<div class="vbars">'+names.map(function(k,i){return'<div class="'+(i===me?'me':'')+'"><b>'+k+'</b><span><i style="width:'+Math.max(.6,100*v[i]/mx)+'%"></i></span><em>'+bytes(v[i])+'</em></div>'}).join('')+'</div>'+cap('Memory for one layer at '+n.toLocaleString('en-US')+' tokens, in a made-up model with 32 heads.'+(kind==='sum'?'':' The picture shows 8 of them.'))}
// ---------- thinking ----------
var W=['bank','river','bank','loan','dog','bank'],CTX=['The river <b>bank</b> was muddy','The <b>river</b> was wide','The <b>bank</b> gave a loan','The <b>loan</b> was small','The <b>dog</b> ran','A <b>bank</b> of clouds'];
function pickE(kind,i,E,K){var a=[];for(var e=0;e<E;e++)a.push([e,kind==='word'?R(e,W[i].length*31+W[i].charCodeAt(0),9):R(e,i*17+3,1)*.75+R(e,W[i].charCodeAt(0),2)*.5]);a.sort(function(x,y){return y[1]-x[1]});return a.slice(0,K).map(function(x){return x[0]})}
function grid(x,y,E,cols,on,s,col){var h='';for(var e=0;e<E;e++){var o=on==='all'||on.indexOf(e)>=0;h+='<rect x="'+(x+(e%cols)*s)+'" y="'+(y+Math.floor(e/cols)*s)+'" width="'+(s-4)+'" height="'+(s-4)+'" rx="3" fill="'+(o?(col||P):'#e6e4da')+'" stroke="'+(o?(col||P):'#b4b2a9')+'"/>'}return h}
function think(kind){var i=S.thinking,h='',c='';h+=bx(6,52,92,34,{f:'#fff',s:P,w:2.5})+tx(52,74,W[i],{b:1,s:15});
 function ar(x,y,w){return'<path d="M'+x+' '+y+'h'+(w-6)+'" stroke="'+LN+'" stroke-width="2"/><path d="M'+(x+w-8)+' '+(y-5)+'l9 5l-9 5z" fill="'+LN+'"/>'}
 if(kind==='plain'){h+=ar(102,69,40);for(var z=0;z<90;z++){var on=R(z,i*7+W[i].charCodeAt(0),4)>.6;h+='<rect x="'+(150+(z%18)*19)+'" y="'+(22+Math.floor(z/18)*19)+'" width="15" height="15" rx="3" fill="'+(on?P:'#cfcaf3')+'" stroke="#8f88dd"/>'}h+=ar(498,69,40)+bx(544,52,70,34)+tx(579,74,'result');c='All of it is used. Dark spots are switched on for this word.'}
 else if(kind==='latent'){var pk=pickE('x',i,64,10);h+=ar(102,69,20)+'<path d="M128 40L162 56V82L128 98Z" fill="#f6f8fa" stroke="'+LN+'"/>'+tx(145,116,'shrink',{s:12,f:MU})+ar(166,69,20)+grid(194,30,64,16,pk,20)+ar(518,69,18)+'<path d="M540 56L572 40V98L540 82Z" fill="#f6f8fa" stroke="'+LN+'"/>'+tx(556,116,'grow',{s:12,f:MU})+ar(574,69,16)+bx(592,52,60,34)+tx(622,74,'result',{s:12});c='10 of 64 experts. Each works on a smaller version, so more can run.'}
 else{var pk2=pickE(kind==='word'?'word':'x',i,32,4);h+=ar(102,69,20)+bx(126,46,86,46,{f:'#f6f8fa'})+tx(169,66,kind==='word'?'Hash table':'Router',{b:1})+tx(169,82,'picks 4 of 32',{s:11,f:MU})+ar(214,69,20)+grid(242,18,32,8,pk2,27);if(kind==='on')h+=bx(472,50,104,40,{f:'#e1f5ee',s:GR,w:2})+tx(524,68,'Shared',{b:1,s:13})+tx(524,83,'runs every time',{s:11,f:MU});c={experts:'The same word can use different experts in different sentences.',on:'The green one is the shared expert. It runs for every word, without being picked.',word:'Try each "bank". The same word always uses the same experts.'}[kind]}
 return svg(660,128,h,'Which experts run for '+W[i])+cap(c+(kind==='plain'?'':' The picks are made up.'))}
// ---------- word order ----------
var SP=[1,.31,.1,.03],TR=32,DN=['Fastest','Fast','Slow','Slowest'];
function dial(cx,a,bad,t){var r=34,x=cx+r*.82*Math.sin(a),y=44-r*.82*Math.cos(a);return'<circle cx="'+cx+'" cy="44" r="'+r+'" fill="'+(bad?'#faece7':'#fff')+'" stroke="'+(bad?'#993c1d':LN)+'" stroke-width="2"/><line x1="'+cx+'" y1="44" x2="'+x.toFixed(1)+'" y2="'+y.toFixed(1)+'" stroke="'+(bad?'#993c1d':P)+'" stroke-width="4" stroke-linecap="round"/><circle cx="'+cx+'" cy="44" r="3.5" fill="#1f2328"/>'+tx(cx,98,t,{s:12,f:MU})}
function order(kind){var p=S.position,h='',i,over=0;
 if(kind==='abs'){for(i=1;i<=100;i++){var x=30+440*(i-1)/99,on=i<=TR;h+='<rect x="'+(x-1.6).toFixed(1)+'" y="40" width="3.2" height="'+(on?44:22)+'" rx="1" fill="'+(on?'#8f88dd':'#e3e6ea')+'"/>'}var xp=30+440*(p-1)/99,ok=p<=TR;h+='<path d="M'+xp.toFixed(1)+' 26V94" stroke="'+(ok?P:'#993c1d')+'" stroke-width="3"/><circle cx="'+xp.toFixed(1)+'" cy="22" r="7" fill="'+(ok?P:'#993c1d')+'"/>'+tx(30+220*TR/100,116,'learned lists',{s:12,f:MU})+tx(30+440*TR/100+140,116,'no lists',{s:12,f:MU});
  return svg(500,128,h,'Learned position lists, and position '+p)+cap('Position '+p+'. '+(ok?'The model learned a list for this position.':'No list was learned for this position, so the model has nothing to add.')+' Purple bars: one learned list for each position seen in training. Made-up training length.')}
 if(kind==='none'){var A=['dog','bites','man'],B=['man','bites','dog'];[A,B].forEach(function(s,r){s.forEach(function(w,k){var y=8+r*58,x=20+k*150;h+=bx(x,y,110,30,{f:'#fff'})+tx(x+55,y+20,w,{b:1});h+=tx(x+55,y+45,k===0?'sees only itself':'also sees '+s.slice(0,k).join(', '),{s:11.5,f:MU})})});return svg(480,118,h,'Each word sees a different set of earlier words')+cap('No rotation. But "bites" sees a different word before it in each sentence, so order still shows through.')}
 for(i=0;i<4;i++){var sp=SP[i]*(kind==='str'?[1,.9,.3,.25][i]:1),a=p*sp,mx=TR*SP[i],bad=a>mx+1e-6&&mx<2*Math.PI;over+=bad;h+=dial(70+i*120,a,bad,DN[i])}
 h+='<line x1="30" y1="124" x2="470" y2="124" stroke="#c9cfd8" stroke-width="8" stroke-linecap="round"/><line x1="30" y1="124" x2="'+(30+440*TR/100)+'" y2="124" stroke="#9fe1cb" stroke-width="8" stroke-linecap="round"/><circle cx="'+(30+440*p/100)+'" cy="124" r="8" fill="'+P+'"/>'+tx(30+220*TR/100,146,'seen in training',{s:12,f:MU})+tx(30+440*TR/100+140,146,'further than training',{s:12,f:MU});
 return svg(500,152,h,'Dials at position '+p)+cap('Position '+p+'. '+(over?over+' dial'+(over>1?'s':'')+' turned further than in training (red).':p>TR?'Every dial is still in a range it saw in training.':'All dials are in the range seen in training.'))}
// ---------- shortcuts ----------
var DIM=1536;
function vec(seed){var v=[];for(var i=0;i<DIM;i++)v.push(R(seed,i,8)*2-1);return v}
function cosv(a,b){var d=0,x=0,y=0;for(var i=0;i<DIM;i++){d+=a[i]*b[i];x+=a[i]*a[i];y+=b[i]*b[i]}return d/Math.sqrt(x*y||1)}
function cells(v){return'<div class="vcells">'+v.slice(0,24).map(function(x){var a=Math.tanh(Math.abs(x)*1.3);return'<i style="background:'+(x<0?'rgba(24,95,165,':'rgba(153,60,29,')+(.06+.9*a).toFixed(2)+')"></i>'}).join('')+'</div>'}
function lanes(n,L){var X=[],x0=vec(1),i,l;for(i=0;i<n;i++)X.push(x0.slice());for(l=0;l<L;l++){var f=vec(100+l).map(function(v){return v*.42});if(n===1)X[0]=X[0].map(function(v,r){return v+f[r]});else X=X.map(function(_,a){var c=.6+.8*R(l,a,6);return f.map(function(v,r){var s=c*v;for(var b=0;b<n;b++)s+=(a===b?.64:.12)*X[b][r];return s})})}return{X:X,x0:x0}}
function short(kind){var L=S.shortcuts,h='';if(kind==='without'){var x=vec(1),x0=x.slice();for(var l=0;l<L;l++){var f=vec(200+l);x=x.map(function(v,r){return .45*v+.8*f[r]})}return'<p class="vh2">Without a residual connection</p>'+srow('Input',x0)+srow('After '+L+' layer'+(L===1?'':'s'),x,cosv(x,x0))+cap('Each layer replaces the numbers. These are made up. Shown: the first 24 of 1,536.')}
 var n=kind==='four'?4:1,A=lanes(n,L);h+=srow('Input',A.x0);A.X.forEach(function(x,i){h+=srow(n>1?'Stream '+(i+1):'After '+L+' layer'+(L===1?'':'s'),x,cosv(x,A.x0))});return h+(n>1?cap('After '+L+' layer'+(L===1?'':'s')+'. Each stream takes in each result a little differently, and they mix at every step.'):cap('Each layer only adds to it. These numbers are made up.'))}
function srow(n,v,c){return'<div class="vsr"><b>'+n+'</b>'+cells(v)+'<em>'+(c==null?'':(c<.06?'about 0':Math.round(c*100))+'% like the input')+'</em></div>'}
// ---------- guessing ----------
var TG=['The','red','ball','rolled','under','the','old','car'];
var PLAN={none:[],mtp:[['red'],['rolled'],['a'],['old']],draft:[['red','ball','rolled','into'],['the','old','house']],block:[['red','ball','rolled','under','a','big'],['old','car']],copy:[['red','ball','rolled','under'],['old','car']]};
function rounds(kind){var o=0,r=[],g=PLAN[kind].slice(),pend=[];while(o<TG.length&&r.length<12){var row=[],a=0;while(a<pend.length&&o<TG.length&&pend[a]===TG[o]){row.push([TG[o],'ok']);o++;a++}for(var z=a;z<pend.length;z++)row.push([pend[z],'no']);if(o<TG.length){row.push([TG[o],'new']);o++}r.push({row:row,done:o});pend=o<TG.length&&g.length?g.shift():[]}return r}
function guess(kind){var N=S.guessing,r=rounds(kind),n=Math.min(N,r.length),d=r[n-1].done;
 var h=kind==='copy'?'<p class="vsrc">Earlier in the text: <span>the red ball rolled under the old car</span></p>':'';
 h+='<div class="vg">'+r.map(function(x,i){return'<div class="'+(i<N?'':'later')+'"><b>Pass '+(i+1)+'</b><span>'+(i<N?x.row.map(function(t){return'<i class="'+t[1]+'">'+(t[1]==='ok'?'\u2713 ':t[1]==='no'?'\u2717 ':'')+t[0]+'</i>'}).join(''):'')+'</span></div>'}).join('')+'</div>';
 return h+'<div class="vp"><span><i style="width:'+(100*d/TG.length)+'%"></i></span><b>'+d+' of '+TG.length+' tokens after '+N+' pass'+(N===1?'':'es')+'</b></div>'+cap('Finished in '+r.length+' passes. The drafts are made up.')}
// ---------- number size ----------
function lev(b){return Math.pow(2,b-1)-1}
function near(x,b){if(b>=16)return x;var n=lev(b);return Math.round(x*n)/n}
function bits(b){var x=S.bits/50-1,y=near(x,b),n=lev(b),h='',i,X=function(v){return 320+v*290};
 if(b>=16)h+='<rect x="30" y="44" width="580" height="22" fill="#cfcaf3"/>';else for(i=-n;i<=n;i++)h+='<line x1="'+X(i/n).toFixed(1)+'" y1="44" x2="'+X(i/n).toFixed(1)+'" y2="66" stroke="'+P+'" stroke-width="'+(b>=8?.9:b===4?2:4)+'"/>';
 h+='<line x1="30" y1="66" x2="610" y2="66" stroke="'+LN+'" stroke-width="1.5"/>'+tx(30,84,'\u22121',{s:12,f:MU})+tx(320,84,'0',{s:12,f:MU})+tx(610,84,'1',{s:12,f:MU});
 h+='<path d="M'+X(x).toFixed(1)+' 38l-7 -12h14z" fill="#993c1d"/>'+tx(X(x),20,'real: '+x.toFixed(3),{s:12.5})+'<circle cx="'+X(y).toFixed(1)+'" cy="55" r="7" fill="#1d9e75" stroke="#fff" stroke-width="2"/>'+tx(Math.max(70,Math.min(570,X(y))),102,'stored: '+y.toFixed(3),{s:13,b:1});
 var g='<div class="vbit"><div><p class="vcap">A patch of made-up numbers</p>'+patch(b)+'</div><div><p class="vcap">Size of a 70-billion-number model</p>'+[16,8,4,2].map(function(k){return'<div class="vb1'+(k===b?' me':'')+'"><b>'+k+'-bit</b><span><i style="width:'+(100*k/16)+'%"></i></span><em>'+(70*k/8).toFixed(k===2?1:0)+' GB</em></div>'}).join('')+'</div></div>';
 return svg(640,110,h,'Rounding at '+b+' bits')+cap(b>=16?'Too fine to see any rounding here. 16-bit numbers are floating point: their marks sit closest together near zero.':(Math.abs(x-y)<.0005?'Off by less than 0.001. ':'Off by '+Math.abs(x-y).toFixed(3)+'. ')+(b===2?'This is simple rounding with three values: \u22121, 0 and 1.':'This is simple rounding. Real formats also scale each group of numbers.'))+g}
function patch(b){var h='';for(var r=0;r<5;r++)for(var c=0;c<14;c++){var x=Math.sin(r*.9+c*.55)*.55+(R(r,c,3)-.5)*.8;x=near(Math.max(-1,Math.min(1,x)),b);var a=Math.abs(x);h+='<i style="background:'+(x<0?'rgba(24,95,165,':'rgba(153,60,29,')+(.04+.9*a).toFixed(2)+')"></i>'}return'<div class="vpatch">'+h+'</div>'}
// ---------- wiring ----------
var MORE={},DRAW={attention:attn,memory:mem,thinking:think,position:order,shortcuts:short,guessing:guess,bits:function(k){return bits(+k)}};
function ctrl(c){var b=document.querySelector('[data-ctrl="'+c+'"] .cbody');if(!b)return;
 if(c==='attention'){b.innerHTML='<div class="vw tkr">'+T.map(function(t,i){return'<button data-q="'+i+'" aria-pressed="'+(i===S.attention)+'">'+t+'</button>'}).join('')+'</div>';return}
 if(c==='thinking'){b.innerHTML='<div class="vw tkr">'+CTX.map(function(t,j){return'<button data-w="'+j+'" aria-pressed="'+(j===S.thinking)+'"><span>'+t+'</span></button>'}).join('')+'</div>';return}
 var r=MORE[c]||{memory:[14,40,'Text length',function(){return memN().toLocaleString('en-US')+' tokens'}],position:[1,100,'Position',function(){return S.position}],shortcuts:[0,12,'Layers so far',function(){return S.shortcuts}],guessing:[1,8,'Passes so far',function(){return S.guessing}],bits:[0,100,'Number',function(){return(S.bits/50-1).toFixed(3)}]}[c];
 if(!b.firstChild)b.innerHTML='<label>'+r[2]+' <input type="range" min="'+r[0]+'" max="'+r[1]+'" value="'+S[c]+'"><output></output></label>';b.querySelector('output').textContent=r[3](S[c]);b.querySelector('input').setAttribute('aria-valuetext',r[3](S[c]))}
// Keeps the chosen button in view when the row scrolls sideways.
function reveal(c){var k=document.querySelector('[data-ctrl="'+c+'"] .tkr'),b=k&&k.querySelector('[aria-pressed=true]');if(b){var x=b.getBoundingClientRect(),y=k.getBoundingClientRect();k.scrollLeft+=x.left+x.width/2-y.left-y.width/2}}
// Reserves room for the tallest version of each picture, so the page doesn't jump while the slider moves.
var ROOM={};
function reserve(c){var r=document.querySelector('[data-ctrl="'+c+'"] input[type=range]'),v=[].slice.call(document.querySelectorAll('.viz[data-c="'+c+'"]')),w=document.documentElement.clientWidth,was=S[c];if(!r||!v.length||!v[0].offsetParent||ROOM[c]===w)return;ROOM[c]=w;
 v.forEach(function(x){var h=0;x.style.minHeight='';for(var i=+r.min;i<=+r.max;i++){S[c]=i;x.innerHTML=DRAW[c](x.dataset.k);h=Math.max(h,Math.ceil(x.getBoundingClientRect().height))}x.style.minHeight=h+'px'});S[c]=was}
function draw(c){ctrl(c);reveal(c);reserve(c);[].forEach.call(document.querySelectorAll('.viz[data-c="'+c+'"]'),function(x){x.innerHTML=DRAW[c](x.dataset.k);var e=x.querySelector('[data-end]');if(e)e.scrollTop=e.scrollHeight;if(c==='attention'){var v=x.querySelector('.vs'),g=v.firstChild;v.scrollLeft=(S.attention+.5)/T.length*g.getBoundingClientRect().width-v.clientWidth/2}})}
function open(){var id=location.hash.slice(1),t=id&&document.getElementById(id),p=t&&t.closest('.page')||document.querySelector('.page.on');if(p&&DRAW[p.id])draw(p.id)}
function stick(){var c=document.querySelector('.page.on .ctrl');if(c)c.classList.toggle('stuck',c.getBoundingClientRect().top<=(innerWidth<821?46:0)+1)}
addEventListener('scroll',stick,{passive:true});addEventListener('resize',function(){stick();var p=document.querySelector('.page.on');if(p&&DRAW[p.id]&&ROOM[p.id]!==document.documentElement.clientWidth)draw(p.id)});
// For pages with their own pictures
window.VIZ={svg:svg,tx:tx,bx:bx,cap:cap,R:R,draw:draw,add:function(c,start,fn,range){S[c]=start;MORE[c]=range;DRAW[c]=function(k){return fn(k,S[c])};setTimeout(open,0)}};
setTimeout(open,0);addEventListener('hashchange',function(){setTimeout(open,0)});
document.addEventListener('input',function(e){var p=e.target.closest&&e.target.closest('[data-ctrl]');if(p){S[p.dataset.ctrl]=+e.target.value;draw(p.dataset.ctrl)}});
document.addEventListener('click',function(e){var x=e.target.closest&&e.target.closest('.dcp [data-q]');if(x){var kb=x.tagName==='BUTTON';S.attention=+x.dataset.q;draw('attention');if(kb){var y=document.querySelector('.dcp button[data-q="'+S.attention+'"]');if(y)y.focus({preventScroll:true})}return}x=e.target.closest&&e.target.closest('.dcp [data-w]');if(x){S.thinking=+x.dataset.w;draw('thinking');var z=document.querySelector('.dcp [data-w="'+S.thinking+'"]');if(z)z.focus({preventScroll:true})}});
})();
