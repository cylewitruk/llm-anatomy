var SIM=(function(){
'use strict';
var MODELS=@@MODELS@@;
// ---------- made-up example texts ----------
var EX=[
{s:'The dog chased the red ball because it rolled away. What rolled away?',p:'The dog chased the red ball because it rolled away . What rolled away ?',o:'The red ball .',
 l:{4:{5:.5},5:{4:2,2:1},7:{5:3.2,1:1.4},8:{7:1.8,5:2.4},9:{8:2},12:{8:2.6,5:1},13:{9:2.2,12:1.5},14:{11:2.2,5:2.4,12:1.4,13:1.2},15:{5:2.6,7:1.8,12:1.4},16:{4:2.6,5:3},17:{5:2,14:1.2}},
 c:[[['The',.62],['It',.21],['A',.06]],[['red',.47],['ball',.36],['dog',.12]],[['ball',.93],['one',.04],['dog',.01]],[['.',.78],['rolled',.14],['did',.04]]],d:['The','red','ball','.']},
{s:'fn add(a: i32, b: i32) -> i32 { a',p:'fn add ( a : i32 , b : i32 ) -> i32 { a',o:'+ b }',
 l:{5:{3:2},9:{7:2,5:1.5},12:{5:2,9:2,1:1.2},13:{11:1},14:{1:1,12:1},15:{3:3.4,1:2,7:1.4},16:{1:3.2,15:2},17:{7:3.2,3:1.4,1:1},18:{14:3}},
 c:[[['+',.91],['.',.04],['*',.02]],[['b',.97],['a',.01],['1',.01]],[['}',.88],[';',.07],['as',.02]]],d:['+','b','}']},
{s:'The door code is 7294. We had tea, talked about the rain and walked the dog. She asked: the door code is',p:'The door code is 7294 . We had tea , talked about the rain and walked the dog . She asked : the door code is',o:'7294 . She smiled',
 l:{4:{2:2.4,1:1.4},12:{10:1.6},16:{14:1.6},18:{6:1},22:{1:2},23:{22:1.6,1:2.4},24:{2:2.8,23:1.6},25:{4:3.4,2:2,24:1.4},26:{4:3,25:1.4},27:{20:1.5},28:{18:2}},
 c:[[['7294',.86],['1234',.05],['the',.03]],[['.',.81],['!',.1],['?',.04]],[['She',.52],['He',.2],['We',.12]],[['smiled',.44],['nodded',.31],['laughed',.2]]],d:['7294',',','She','laughed']}
];
var KN={f:'Full',w:'Sliding window',b:'Chunked',s:'Sparse',l:'Linear',c:'CSA (4 to 1)',h:'HCA (128 to 1)',m:'State space','-':''};
var TN={p:'Dense FFN',e:'MoE',H:'MoE, hash routing','-':''};
var PN={r:'RoPE',y:'RoPE scaling',n:'NoPE',"-":'NoPE'};
var HEADS=['Nearby words','Same words','Meaning','Layout'],HC=['#185fa5','#993c1d','#534ab7','#0f6e56'];
var TOY={w:6,b:8,s:5,c:4,h:8,cg:4,hg:8,ct:2,cb:2,ck:3};
var root,D={},st={m:null,ex:0,i:0,focus:0,head:-1,half:false,len:32,own:'',ov:{},every:'s',speed:1400},steps=[],passes=[],timer=null,list=[];
// ---------- helpers ----------
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function num(n){return Number(n).toLocaleString('en-US')}
function hash(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,0x5bd1e995);h^=h>>>15;return(h>>>0)/4294967296}
function soft(a){var m=Math.max.apply(null,a),e=a.map(function(x){return x===-Infinity?0:Math.exp(x-m)}),s=e.reduce(function(x,y){return x+y},0)||1;return e.map(function(x){return x/s})}
function q(s){return root.querySelector(s)}
function pct(x){return x>=.995?'100%':x<.01?'<1%':Math.round(x*100)+'%'}
function words(t){t=t.trim();if(!/\s/.test(t)&&/[\u3040-\u30ff\u3400-\u9fff]/.test(t))return Array.from(t);return t.match(/[A-Za-z0-9_\u00c0-\uffff]+|[^\s]/g)||[]}
var STOP=/^(the|a|an|is|are|was|and|or|of|to|in|on|it|its|he|she|we|they|had|about|because|what|that|this|i|you)$/i,PRO=/^(it|he|she|they|this|that|him|her|them)$/i,PUN=/^[^A-Za-z0-9_À-￿]+$/;
// ---------- what happens, in order ----------
function example(){
 if(st.ex<EX.length){var e=EX[st.ex];return{p:e.p.split(' '),o:e.o.split(' '),l:e.l,c:e.c,d:e.d,s:e.s}}
 var tx=st.own.trim(),p=words(tx),cut=p.length>36,short=p.length<2;if(short){tx='Type a sentence and watch it go through the model';p=words(tx)}if(cut){p=p.slice(0,36);tx=detok(p)}
 var o=[],all=p.slice();for(var k=0;k<3;k++){var nx=copyNext(all);if(nx==null)nx=['and','then','the'][k];o.push(nx);all.push(nx)}
 return{p:p,o:o,l:{},c:o.map(function(w,i){var L=[w];[p[(i*3)%p.length],'so','and','the','then'].forEach(function(x){if(L.length<3&&L.indexOf(x)<0)L.push(x)});return[[L[0],.6],[L[1],.2],[L[2],.1]]}),d:o,s:tx,own:1,msg:short?'Type at least two words. Until then, this uses a sample sentence.':cut?'Only the first 36 tokens are used.':'The simulator copies words that came up earlier. If none repeat, it writes filler words.'}}
function copyNext(a){var last=a[a.length-1].toLowerCase();for(var i=a.length-2;i>=0;i--)if(a[i].toLowerCase()===last)return a[i+1];return null}
function guessMode(){var m=st.m;return m.guess||(m.mtp?'mtp':'')}
function build(){
 var e=example(),m=st.m,toks=e.p.slice(),o=0,mode=guessMode(),depth=mode==='mtp'?m.mtpd||m.mtp||1:mode==='block'&&m.mtpd?m.mtpd:mode?3:0;passes=[];steps=[{k:'text',p:0},{k:'cut',p:0}];
 var ghosts=[],np=0,safe=0;
 while(safe++<12){
  var view=toks.map(function(t){return{t:t}}),from=np===0?0:toks.length-1;ghosts.forEach(function(g){view.push({t:g,g:1})});
  var P={view:view,from:from,n:toks.length,ghosts:ghosts,o:o};passes.push(P);steps.push({k:'embed',p:np});
  for(var l=0;l<m.L;l++)layerSteps(m,l).forEach(function(k){steps.push({k:k,p:np,l:l})});
  if(ghosts.length){var acc=0;while(acc<ghosts.length&&ghosts[acc]===e.o[o+acc])acc++;P.acc=acc;for(var j=0;j<acc;j++)toks.push(e.o[o+j]);o+=acc}
  P.pick=e.o[o];P.ci=o;
  if(ghosts.length)steps.push({k:'check',p:np});
  if(o<e.o.length){steps.push({k:'predict',p:np});toks.push(e.o[o]);o++}
  ghosts=[];
  if(mode&&o<e.o.length){
   if(mode==='copy'){var a=toks.slice();for(var c=0;c<depth&&o+c<e.o.length;c++){var x=copyNext(a);if(x==null)break;ghosts.push(x);a.push(x)}}
   else ghosts=e.d.slice(o,o+depth);
   P.next=ghosts;steps.push({k:'guess',p:np})}
  P.after=toks.slice();np++;
  if(o>=e.o.length)break}
 steps.push({k:'done',p:np-1});st.e=e;cache={}}
function layerSteps(m,l){var a=m.a[l],t=m.t[l],r=[];if(a!=='-'){if(a!=='m')r.push('ask');r.push('save','match','add')}if(t!=='-'){if(t!=='p')r.push('route');r.push('work','addt')}return r}
// ---------- toy numbers ----------
var cache={};
function raw(h,qi,k,V){ // how well token k answers token qi, for one example head
 var tq=V[qi].t.toLowerCase(),tk=V[k].t.toLowerCase(),e=st.e,li=(e.l[qi]||{})[k]||0;
 if(h===0)return -.55*(qi-k)+(k===qi?-.8:0);
 if(h===1)return k===qi?0:(tk===tq?2.4:k>0&&V[k-1].t.toLowerCase()===tq&&k-1!==qi?2.9:0);
 if(h===2)return li*1.5+(k===qi?.4:0)+(PUN.test(tk)||STOP.test(tk)?-.6:.3)+(!Object.keys(e.l).length&&PRO.test(tq)&&!STOP.test(tk)&&!PUN.test(tk)?1.2:0);
 return(k===0?1.6:0)+(PUN.test(tk)?1.4:0)+(k===qi?.5:0)}
function headMix(l){var f=st.m.L>1?l/(st.m.L-1):1;return soft([1.2-2*f,.2+.4*f,-.8+2.2*f,.6-.9*f])}
// Two-step picking (DeepSeek-V4.1): blocks of `size` up to position qi, each scored by its best position.
// Keeps the k best blocks, one of them always the newest (it may be partly filled). Returns allowed[j] per position.
function keepBlocks(sc,qi,size,k){var nb=Math.floor(qi/size)+1,bs=[],b,j;for(b=0;b<nb;b++){var v=-Infinity;for(j=b*size;j<Math.min((b+1)*size,qi+1);j++)v=Math.max(v,sc[j]);bs.push([b,b===nb-1?Infinity:v])}
 bs.sort(function(x,y){return y[1]-x[1]});var keep=bs.slice(0,k).map(function(x){return x[0]}),ok=[];for(j=0;j<=qi;j++)ok[j]=keep.indexOf(Math.floor(j/size))>=0;return ok}
// The k best positions among the allowed ones (all of them if allowed is null).
function topAllowed(sc,allowed,k){return sc.map(function(_,j){return j}).filter(function(j){return!allowed||allowed[j]}).sort(function(x,y){return sc[y]-sc[x]}).slice(0,k)}
function look(l,qi,V){ // weights over earlier tokens for the layer's kind of attention
 var key='L'+l+pre(qi,V);if(cache[key])return cache[key];
 var m=st.m,a=m.a[l],n=qi+1,R={kind:a,ok:[],heads:[],groups:[]},mix=headMix(l),i,h;
 for(i=0;i<n;i++)R.ok[i]=true;
 if(a==='w')for(i=0;i<n;i++)R.ok[i]=i>qi-TOY.w;
 if(a==='b')for(i=0;i<n;i++)R.ok[i]=Math.floor(i/TOY.b)===Math.floor(qi/TOY.b);
 if(a==='s'&&!m.kvl){R.src=l;if(m.share)while(R.src>0&&m.share[R.src]==='1')R.src--;
  R.quick=[];for(i=0;i<n;i++){var x=.08*raw(0,qi,i,V)+.55*raw(1,qi,i,V)+.8*raw(2,qi,i,V)+.15*raw(3,qi,i,V);R.quick[i]=x+.7*hash('qs'+R.src+'_'+i+'_'+qi)}
  var ord=R.quick.map(function(v,j){return j}).filter(function(j){return j!==qi}).sort(function(x,y){return R.quick[y]-R.quick[x]}).slice(0,TOY.s-1);ord.push(qi);for(i=0;i<n;i++)R.ok[i]=ord.indexOf(i)>=0}
 if(a==='l'||a==='m'){var w=a==='l'?linear(l,qi,V):state(l,qi,V);R.sum=w;R.w=w.w;R.heads=[R.w];return cache[key]=R}
 if(a==='c'||a==='h'||a==='s'&&m.kvl){
  var g=a==='c'?Math.min(m.cr||TOY.cg,TOY.cg):a==='s'?1:TOY.hg,win=a==='s'?TOY.c:TOY[a],G=[],src=a!=='h'&&m.share?srcOf(m.share,l):l;R.src=src;for(i=0;i+g<=n;i+=g)G.push([i,i+g]);
  for(i=0;i<n;i++)R.ok[i]=i>qi-win;
  var gs=function(h,gr){var s=0;for(var j=gr[0];j<gr[1];j++)s+=raw(h,qi,j,V);return s/g};
  var tot=G.map(function(gr,gi){return .03*gs(0,gr)+gs(1,gr)+1.4*gs(2,gr)+.15*gs(3,gr)+.4*hash('gq'+src+'_'+gi+'_'+qi)}),keep=G.map(function(x,j){return j});
  // after the shortlist layer, layers that pick for themselves choose only inside its blocks; layers that reuse its own picks don't
  if(a==='s'&&m.cand){var cs=m.cand[0]-1;if(l===cs)R.cand=keepBlocks(tot,qi,TOY.cb,TOY.ck);else if(src>cs)R.allowed=look(cs,qi,V).cand}
  if(a!=='h')keep=topAllowed(tot,R.allowed,a==='s'?TOY.s:TOY.ct);
  if(a==='s'){R.quick=tot;R.picked=G.map(function(_,j){return keep.indexOf(j)>=0});R.vis=R.ok.map(function(x,j){return x||R.picked[j]})}
  R.groups=G.map(function(gr,j){return{a:gr[0],b:gr[1],on:keep.indexOf(j)>=0,w:0}});R.w=[];for(i=0;i<n;i++)R.w[i]=0;R.direct=R.w.slice();
  for(h=0;h<4;h++){var sc=[];for(i=0;i<n;i++)sc.push(R.ok[i]?raw(h,qi,i,V):-Infinity);R.groups.forEach(function(gr){sc.push(gr.on?gs(h,[gr.a,gr.b]):-Infinity)});var s=soft(sc),row=s.slice(0,n);
   R.groups.forEach(function(gr,j){gr.w+=mix[h]*s[n+j];for(var z=gr.a;z<gr.b;z++)row[z]+=s[n+j]/g});R.heads.push(row);for(i=0;i<n;i++){R.w[i]+=mix[h]*row[i];R.direct[i]+=mix[h]*s[i]}}
  return cache[key]=R}
 R.w=[];for(i=0;i<n;i++)R.w[i]=0;
 for(h=0;h<4;h++){var z=[];for(i=0;i<n;i++)z.push(R.ok[i]?raw(h,qi,i,V)*(a==='s'&&h===0?.25:1):-Infinity);var p=soft(z);R.heads.push(p);for(i=0;i<n;i++)R.w[i]+=mix[h]*p[i]}
 return cache[key]=R}
function vec(s,d){var v=[],n=0;for(var i=0;i<d;i++){var x=hash(s+'|'+i)-.35;v.push(x);n+=x*x}n=Math.sqrt(n);return v.map(function(x){return x/n})}
function linear(l,qi,V){ // a real fade / erase / write summary, on 6-number toy vectors
 var d=6,C=[],gate=.94,beta=.75,i,j,r,c;
 for(var t=0;t<=qi;t++){var k=vec('k'+V[t].t.toLowerCase(),d),v=vec('v'+V[t].t.toLowerCase()+t+l,d);
  for(j=0;j<C.length;j++){var kc=[];for(c=0;c<d;c++){kc[c]=0;for(r=0;r<d;r++)kc[c]+=k[r]*C[j][r][c]}for(r=0;r<d;r++)for(c=0;c<d;c++)C[j][r][c]=gate*(C[j][r][c]-beta*k[r]*kc[c])}
  var N=[];for(r=0;r<d;r++){N[r]=[];for(c=0;c<d;c++)N[r][c]=beta*k[r]*v[c]}C.push(N)}
 var S=[];for(r=0;r<d;r++){S[r]=[];for(c=0;c<d;c++){S[r][c]=0;for(j=0;j<C.length;j++)S[r][c]+=C[j][r][c]}}
 var kq=vec('k'+V[qi].t.toLowerCase(),d),qq=kq.map(function(x){return x*.6}),li=st.e.l[qi]||{};for(j in li)if(+j<=qi){var kj=vec('k'+V[j].t.toLowerCase(),d);for(r=0;r<d;r++)qq[r]+=kj[r]*li[j]*.6}
 var left=C.map(function(M){var s=0;M.forEach(function(x){x.forEach(function(y){s+=y*y})});return Math.sqrt(s)/beta}),w=C.map(function(M){var s=0;for(c=0;c<d;c++){var x=0;for(r=0;r<d;r++)x+=qq[r]*M[r][c];s+=x*x}return Math.sqrt(s)}),sum=w.reduce(function(a,b){return a+b},0)||1;
 return{S:S,left:left,w:w.map(function(x){return x/sum})}}
function state(l,qi,V){ // a real decaying state, with 16 cells from fast to slow
 var d=16,h=[],by=[],i,t;for(i=0;i<d;i++)h[i]=0;
 for(t=0;t<=qi;t++){var w=V[t].t.toLowerCase(),g=PUN.test(w)?.12:STOP.test(w)?.2:.55,u=vec('m'+w+l,d);by.push({g:g,c:[]});
  for(i=0;i<d;i++){var rate=.05+.5*Math.pow(1-i/(d-1),2),A=Math.exp(-rate*(.5+g));for(var j=0;j<t;j++)by[j].c[i]*=A;by[t].c[i]=g;h[i]=A*h[i]+g*u[i]}}
 var left=by.map(function(b){return b.c.reduce(function(x,y){return x+y},0)/d/.55}),sum=left.reduce(function(a,b){return a+b},0)||1;
 return{h:h,left:left,w:left.map(function(x){return x/sum})}}
function off(l,e){return st.half&&rank(l)[e]>=Math.ceil(st.m.E/2)}
function rank(l){var k='R'+l;if(cache[k])return cache[k];var E=st.m.E,a=[];for(var e=0;e<E;e++)a.push(e);a.sort(function(x,y){return hash('pr'+l+'_'+x)-hash('pr'+l+'_'+y)});var r=[];a.forEach(function(e,i){r[e]=i});return cache[k]=r}
function pre(i,V){var k='_';for(var a=0;a<=i;a++)k+=V[a].t+' ';return k}
function router(l){var k='RW'+l;if(cache[k])return cache[k];var E=st.m.E,W=new Float32Array(E*24),sd=Math.floor(hash(st.base.n)*1e6);for(var e=0;e<E;e++)for(var r=0;r<24;r++)W[e*24+r]=nh(e+70,l+31+sd,r)-.5;return cache[k]=W}
function experts(l,i,V,x){ // a made-up router scores every expert from the running total x
 var key='E'+l+'_'+st.half+pre(i,V);if(cache[key])return cache[key];if(!x){trace(l,i,V);return cache[key]}
 var m=st.m,H=m.t[l]==='H',W=router(l),n=0,r,e,s=[],w=V[i].t;for(r=0;r<24;r++)n+=x[r]*x[r];n=Math.sqrt(n)||1;
 for(e=0;e<m.E;e++){if(off(l,e))continue;var d=0;for(r=0;r<24;r++)d+=W[e*24+r]*x[r];s.push([e,d/n,H?hash('hw'+st.base.n+l+w+e):d/n])}
 if(m.grp&&!H){var gz=m.E/m.grp,gs=[];for(var g=0;g<m.grp;g++){var v=s.filter(function(y){return Math.floor(y[0]/gz)===g}).map(function(y){return 1/(1+Math.exp(-4*y[1]))}).sort(function(a,b){return b-a});gs.push([g,(v[0]||0)+(v[1]||0)])}gs.sort(function(a,b){return b[1]-a[1]});var keep=gs.slice(0,m.gk).map(function(y){return y[0]});s=s.filter(function(y){return keep.indexOf(Math.floor(y[0]/gz))>=0});cache[key+'G']=keep}
 s.sort(function(a,b){return b[2]-a[2]});s=s.slice(0,Math.min(m.K,s.length)).sort(function(a,b){return b[1]-a[1]});var p=soft(s.map(function(y){return y[1]*3}));return cache[key]=s.map(function(y,j){return{e:y[0],w:p[j]}})}
function strip(seed,l){var o=[];for(var i=0;i<24;i++){var x=hash(seed+'x'+i)*2-1;for(var j=0;j<=l;j++)x+=(hash(seed+'d'+i+'_'+j)-.5)*.35;o.push(x/(1+l*.012))}return o}
function cells(v,cls,k,ln){k=k||1;return'<div class="cells '+(cls||'')+'"'+(ln?' data-ln="'+ln+'"':'')+' role="img" aria-label="'+(ln?'Stream '+ln+': ':'')+v.map(function(x){return x.toFixed(2)}).join(', ')+'">'+v.map(function(x){var y=x*k,a=Math.tanh(Math.abs(y)*1.5),t=x.toFixed(2);return'<i data-v="'+(t==='-0.00'?'0.00':t)+'" style="background:'+(y<0?'rgba(24,95,165,':'rgba(153,60,29,')+(.08+.85*a).toFixed(2)+')"></i>'}).join('')+'</div>'}
function bars(rows,max){return'<div class="bars">'+rows.map(function(r){return'<div class="br'+(r[2]?' '+r[2]:'')+'"><b>'+esc(r[0])+'</b><span><i style="width:'+Math.max(1,Math.round(100*r[1]/(max||1)))+'%"></i></span><em>'+(r[3]!=null?r[3]:pct(r[1]))+'</em></div>'}).join('')+'</div>'}
function toy(r){return'<p class="toy">'+r+'</p>'}
// ---------- running totals: the numbers that flow from step to step ----------
function nh(a,b,c){var h=Math.imul(a+11,374761393)^Math.imul(b+7,668265263)^Math.imul(c+3,2147483647);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296}
function sink(l){var key='SK'+l;if(cache[key])return cache[key];var n=st.m.lanes,M=[],i,j,r;for(i=0;i<n;i++){M[i]=[];for(j=0;j<n;j++)M[i][j]=Math.exp(hash('sk'+l+'_'+i+'_'+j)*1.2+(i===j?1.8:0))}for(r=0;r<20;r++){for(i=0;i<n;i++){var s=0;for(j=0;j<n;j++)s+=M[i][j];for(j=0;j<n;j++)M[i][j]/=s}for(j=0;j<n;j++){s=0;for(i=0;i<n;i++)s+=M[i][j];for(i=0;i<n;i++)M[i][j]/=s}}return cache[key]=M}
function blend(X,l){if(X.length===1)return X[0];var w=soft(X.map(function(x,i){return hash('bl'+l+'_'+i)*2})),o=[];for(var r=0;r<24;r++){o[r]=0;for(var i=0;i<X.length;i++)o[r]+=w[i]*X[i][r]}return o}
function addTo(X,f,l){if(X.length===1)return[X[0].map(function(x,r){return x+f[r]})];var M=st.m.gres?X.map(function(_,i){return X.map(function(_,j){return i===j?(st.m.wres?.9+.1*hash('rt'+l+'_'+i):1):0})}):sink(l);return X.map(function(_,i){var c=.3+.9*hash('ex'+l+'_'+i);return f.map(function(v,r){var s=c*v;for(var j=0;j<X.length;j++)s+=M[i][j]*X[j][r];return s})})}
function plainHid(x,l){var h=[];for(var k=0;k<60;k++){var s=-.25;for(var r=0;r<24;r++)s+=(nh(l,k,r)-.5)*x[r];h[k]=Math.max(0,s)}return h}
function thinkOut(x,l,i,V,xs){var m=st.m,o=[],r;xs=xs||x;if(m.t[l]==='p'){var h=plainHid(x,l);for(r=0;r<24;r++){o[r]=0;for(var k=0;k<60;k++)o[r]+=(nh(l+500,k,r)-.5)*h[k]*.22}return o}
 var pk=experts(l,i,V,x).map(function(p){return[p.e,p.w]});for(var q=0;q<(m.on||0);q++)pk.push([m.E+1+q,.6]);for(r=0;r<24;r++){o[r]=0;pk.forEach(function(p){var src=p[0]>m.E?xs:x;o[r]+=p[1]*.6*Math.tanh((nh(p[0],l,r)-.5)*4*(.4+Math.abs(src[(r*5+p[0])%24])))})}return o}
function trace(l,i,V){var key='T'+i+'_'+st.half+pre(i,V),m=st.m;var T=cache[key];if(!T){var x=strip(V[i].t,0).map(function(v){return v*.8});T=cache[key]={x0:[],L:[]};for(var n=0;n<m.lanes;n++)T.x0.push(x)}
 while(T.L.length<=l){var y=T.L.length,X=y?T.L[y-1].out:T.x0,R={in:X};
  if(m.ares){R.bank=y?T.L[y-1].bank:[];R.start=y%m.ares===0;if(R.start){R.bank=R.bank.concat([X[0]]);X=[X[0].map(function(){return 0})]}R.ax=arMix(R.start?R.bank:R.bank.concat(X),y)} // a block starts: save the total, start a new one
  if(m.a[y]!=='-'){var Lk=look(y,i,V),w=Lk.w,d=Lk.direct,kv=m.kvs&&m.kvs[y]==='1'?kvSrc(y):y,f=[];for(var r=0;r<24;r++){f[r]=0;for(var j=0;j<=i;j++)f[r]+=d?d[j]*(hash('val'+V[j].t+y+'_'+r)-.5)*.9+(w[j]-d[j])*(hash('val'+V[j].t+kv+'_'+r)-.5)*.9:w[j]*(hash('val'+V[j].t+kv+'_'+r)-.5)*.9}R.found=f;X=R.mid=addTo(X,f,y)}
  if(m.t[y]!=='-'){R.tin=X;R.fin=shortcut(y)?R.in:X;R.x=m.ares?arMix(R.bank.concat(R.fin),y+.5):blend(R.fin,y+.5);R.res=thinkOut(R.x,y,i,V,shortcut(y)?blend(X,y+.5):R.x);X=addTo(X,R.res,y+.5)}
  R.out=X;T.L.push(R)}
 return l<0?{out:T.x0}:T.L[l]}
// ---------- words for each step ----------
function thinkName(m,l){var t=m.t[l];return t==='p'?'dense FFN':m.K+' of '+m.E+' experts'+(t==='H'?', hash routing':'')+(m.on?(m.onPlain&&!m.custom?' + a dense FFN':' + '+m.on+' shared'):'')}
function noteName(m,l){var a=m.a[l];if(a==='l'||a==='m')return'Recurrent state';if(a==='c'||a==='h')return'MQA, compressed';if(m.mla)return'MLA';if(m.KV===1&&m.H>1)return'MQA';if(m.KV&&m.KV<m.H)return'GQA';return'MHA'}
function pos(m,l){return m.p[l]==='-'?'':PN[m.p[l]]}
function lookName(m,l){var a=m.a[l];return[KN[a]].concat(a==='l'||a==='m'?[]:[noteName(m,l),pos(m,l)]).filter(Boolean).join(' · ')}
function kvSrc(l){var m=st.m;return m.kvsrc?m.kvsrc[l]:srcOf(m.kvs,l)} // the layer whose cache layer l reads
function srcOf(str,l){while(l>0&&str&&str[l]==='1')l--;return l} // the layer whose picks or cache a sharing layer reuses
function ratio(a){var m=st.m;return a==='c'?m.cr||4:a==='h'?128:a==='s'&&m.kvl?1:0} // tokens per entry in a DeepSeek-V4 long cache; 0 is window only
function saveV4(l,a){var m=st.m,r=ratio(a),h='Its key and value are one vector, kept for the last '+num(m.win||128)+' tokens.';
 if(!r)return h+' Older entries are thrown away.';
 if(m.kvs&&m.kvs[l]==='1')return h+' This layer keeps no long cache of its own. It reads the one layer '+(kvSrc(l)+1)+' saves.';
 return h+(r>1?' Every '+r+' tokens are also compressed into one, in a long cache.':' It is also saved in a long cache, one entry per token.')+(m.kvs&&m.kvs[l+1]==='1'&&m.a[l+1]===a?' The next layers reuse this cache.':'')}
function upTo(P){var d=st.m.mtpd;return d&&P.next.length<d?' (up to '+d+', but the example ends sooner)':''} // a draft cut short by the end of the example
function arWeights(rows,k){return soft(rows.map(function(x){var n=0,d=0,r;for(r=0;r<24;r++)n+=x[r]*x[r];n=Math.sqrt(n/24)||1;for(r=0;r<24;r++)d+=x[r]/n*(hash('aq'+k+'_'+r)-.5);return d}))} // made-up learned query, scored against each normalized total
function arMix(rows,k){var w=arWeights(rows,k),o=[];for(var r=0;r<24;r++){o[r]=0;for(var i=0;i<rows.length;i++)o[r]+=w[i]*rows[i][r]}return o}
function arName(i,bank,l){var B=st.m.ares;return i===0?'Embedding':i<bank.length?'Layers '+((i-1)*B+1)+' to '+i*B:((bank.length-1)*B+1===l+1?'Layer '+(l+1):'Layers '+((bank.length-1)*B+1)+' to '+(l+1))+' so far'}
function shortcut(l){var t=st.m.t[l];return!!st.m.sc&&t!=='p'&&t!=='-'}
function mixer(l){return st.m.a[l]==='m'?'the state space layer':'attention'}
function layerKind(l){var m=st.m,a=m.a[l],t=m.t[l];return(a!=='-'?KN[a]:'')+(a!=='-'&&t!=='-'?(shortcut(l)?', beside ':', then '):'')+(t!=='-'?thinkName(m,l):'')}
function name(k,l){var a=l!=null?st.m.a[l]:'';return{text:'Prompt',cut:'Tokenize',embed:'Embed',ask:l!=null&&borrows(l)&&!st.m.kvl?'Make Q':'Make Q, K, V',save:a==='l'||a==='m'?'Update state':'Save to KV cache',match:a==='l'||a==='m'?'Read state':'Attend',add:'Add',route:l!=null&&st.m.t[l]==='H'?'Hash lookup':'Route to experts',work:l!=null&&st.m.t[l]==='p'?'Run FFN':'Run experts',addt:'Add',predict:'Predict next token',guess:'Draft',check:'Verify draft',done:'Finished'}[k]}
function Q(t){return'<q>'+esc(t)+'</q>'}
function lastIdx(P){return P.n-1+(P.acc||0)}
function cap(s){
 var m=st.m,P=passes[s.p],V=P.view,w=Q(V[st.focus]?V[st.focus].t:''),a=s.l!=null?m.a[s.l]:'';
 switch(s.k){
 case'text':return'The model reads this prompt, then keeps writing from where it ends.';
 case'cut':return'A token is a word or part of a word. This model\'s table has room for '+num(m.v)+' of them. Real models often split long words.';
 case'embed':return(s.p===0?'Each token becomes a list of '+num(m.d)+' numbers, called an embedding. This starts its residual stream: a running total that every layer adds to.':'Only the new token'+(P.ghosts.length?'s go':' goes')+' in. The earlier ones are already in the KV cache'+(/[lm]/.test(m.a)?' or state':'')+'.')+(m.lanes>1?' There are '+m.lanes+' copies, one per stream.':'')+(m.ares?' Every '+m.ares+' layers, the running total is saved and a new one starts.':'');
 case'ask':return borrows(s.l)&&!m.kvl?w+' makes a query from its residual stream (what it looks for). Its keys and values come from layer '+(kvSrc(s.l)+1)+'\'s saved notes.':w+' makes three things from its residual stream: a query (what it looks for), a key (so others can find it) and a value (what it shares).'+(m.kvl&&!/[fb]/.test(a)?' In this model, the key and the value are one vector.':'');
 case'save':return{l:'The old state fades a bit. Then '+w+' is written in, replacing older details like it.',m:w+' is blended into a fixed set of numbers, called the state. Some of them forget quickly, and some slowly.'}[a]||(m.kvl&&a!=='f'&&a!=='b'?saveV4(s.l,a):borrows(s.l)?'This layer saves no keys or values of its own. It reads the ones layer '+(kvSrc(s.l)+1)+' saved'+(a==='s'&&!(m.share&&m.share[s.l]==='1')?', but keeps its own keys for the quick check.':'.'):'The key and value are saved, so this token and later ones can look back at them.'+(a==='w'?' Entries that fall out of the window are thrown away.':a==='c'||a==='h'?' Every '+ratio(a)+' tokens also get compressed into one.':''));
 case'match':return{f:w+' compares its query with the key of every token so far, and takes more from the best matches.',w:w+' can only see the last '+num(m.win||1024)+' tokens here.',b:w+' can only see tokens in its own chunk of '+num(m.blk||8192)+'.',s:(m.share&&m.share[s.l]==='1'?'This layer reuses the picks from layer '+(look(s.l,st.focus,V).src+1)+'. ':m.cand&&s.l+1===m.cand[0]?'A quick check scores every earlier token. It also keeps the best '+num(m.cand[1])+' blocks of '+m.cand[2]+' tokens, always with the newest, for later layers. ':m.cand&&s.l+1>m.cand[0]?'A quick check scores only the '+num(m.cand[1])+' blocks of '+m.cand[2]+' tokens that layer '+m.cand[0]+' kept. ':m.pb?'A quick check scores every earlier token, and each block of '+m.pb+' gets the score of its best token. ':(m.ib?'A quick check scores each group of '+m.ib+' earlier tokens. ':'A quick check scores every earlier token. '))+(m.pb?(m.KV>1?'Each of the '+m.KV+' groups of heads picks its own blocks. ':'')+(m.plb?'Each reads its newest block'+(m.plb>1?'s':'')+' and up to '+((m.top||2048)/m.pb-m.plb)+' of the best others':'Only the best '+num((m.top||2048)/m.pb)+' blocks get read')+', '+num(m.top||2048)+' tokens at most.':m.ib?'Only the best '+num((m.top||2048)/m.ib)+' groups, '+num(m.top||2048)+' tokens in all, get read properly.':'Only the top '+num(m.top||2048)+' get read properly.')+(m.sw?' It also sees the last '+num(m.win||128)+' tokens as they are.':''),l:w+' doesn\'t look at each earlier token. It reads from the state instead.',m:w+' reads from the state. There\'s no attention here.',c:(m.share&&m.share[s.l]==='1'?'This layer reuses the picks from layer '+(srcOf(m.share,s.l)+1)+'. ':'')+w+' sees the last '+num(m.win||128)+' tokens as they are. Earlier ones are compressed '+(m.cr||4)+' to 1, and only the best '+num(m.top||512)+' groups are read.',h:w+' sees the last '+num(m.win||128)+' tokens as they are. Earlier ones are compressed 128 to 1, and all the groups are read.'}[a];
 case'add':case'addt':return m.ares?(s.k==='add'&&s.l%m.ares===0?'The running total was saved as this layer started, so this result starts a new one. ':'The result is added to this block\'s running total. ')+'The next part reads a learned mix of the saved totals and this one.':m.wres?'Each of the '+m.lanes+' residual streams fades a little. Then the result is written into each one, with a fixed weight per stream.':m.gres?'The result is written back into each of the '+m.lanes+' residual streams, each with its own weight.':m.lanes>1?'The result is spread over the '+m.lanes+' residual streams, which also get mixed together.':'The result is added to the residual stream, number by number. Nothing is overwritten.';
 case'route':return m.t[s.l]==='H'?'A fixed table says which '+m.K+' experts handle '+w+'. The rest of the sentence doesn\'t change that, but it can change how much each one counts.':'The router uses the residual stream to score '+(st.half?'the '+Math.ceil(m.E/2)+' experts that are left':'all '+m.E+' experts')+' for '+w+(m.grp?', keeps the best '+m.gk+' of '+m.grp+' groups, and picks the best ':', and picks the best ')+Math.min(m.K,st.half?Math.ceil(m.E/2):m.E)+(m.grp?' experts in them.':'.')+(shortcut(s.l)?' Here the router reads the residual stream from the start of the layer, not after '+mixer(s.l)+'. So the experts can run at the same time as '+mixer(s.l)+'.':'');
 case'work':return(m.t[s.l]==='p'?'The whole feed-forward network runs for every token. It widens the numbers, keeps what\'s useful, and shrinks them back.':(m.lat?'The numbers are shrunk first, so the picked experts cost less. Then the results are combined and grown back.':m.K===1?'The picked expert works on the numbers.':'Each picked expert works on the numbers. Their results are added, and higher-scored experts count more.')+(m.on?(m.onPlain&&!m.custom?' A dense FFN also runs every time.':(m.on>1?' The '+m.on+' shared experts run every time':' The shared expert runs every time')+(shortcut(s.l)?', on the residual stream after '+mixer(s.l)+'.':'.')):''));
 case'predict':return'Only the last token\'s residual stream is needed now. It gives every entry in the token table, '+num(m.v)+' in all, a score, called a logit. Here, the highest one wins.';
 case'guess':return P.next.length?{mtp:(m.mtpd>m.mtp?(m.mtp>1?m.mtp+' small extra layers draft':'A small extra layer drafts')+' the next '+(P.next.length>1?P.next.length+' tokens'+upTo(P)+', one at a time':'token'+upTo(P)):m.mtp>1?m.mtp+' small extra layers draft what comes next, one token each':'A small extra layer drafts what comes next')+'. The main model will verify '+(P.next.length>1?'them':'it')+' in the next pass.',draft:'A small separate model drafts what comes next. The main model will verify it in the next pass.',block:(m.mtpd&&m.guess==='block'?(m.mtpsep?'An optional '+m.mtp+'-layer drafter, published for this model, drafts the next ':m.mtp+' extra layers that come with the model draft the next ')+P.next.length+' token'+(P.next.length>1?'s':'')+upTo(P)+' in one go.'+(m.mtpsep?' It reads':' They read')+' in-between results from the main model.':'A helper drafts several tokens in one go.')+' The main model will verify '+(P.next.length>1?'them':'it')+' in the next pass.',copy:'The last word appeared before, so it drafts the words that followed it then.'}[guessMode()]:'It found no earlier match to copy, so there is no draft this time.';
 case'check':return P.acc===P.ghosts.length?'The main model agrees, so the whole draft is kept.':P.acc?'The first '+P.acc+' matched and '+(P.acc>1?'are':'is')+' kept. Everything after the first wrong token is thrown away.':'The main model disagrees'+(P.ghosts.length>1?' with the first token, so the whole draft is':', so the draft is')+' thrown away. The result is the same as without drafting.';
 default:return'The model read the prompt once, then took '+(passes.length-1)+' more pass'+(passes.length===2?'':'es')+' to write '+st.e.o.length+' tokens.'+(guessMode()?' Without drafting it would take '+(st.e.o.length-1)+'.':'')}}
// ---------- inputs and outputs ----------
var OI=['a','b','c'];
function borrows(l){return!!(st.m.kvs&&st.m.kvs[l]==='1')} // this layer reads an earlier layer's long cache
function ownWin(a){return a==='s'?TOY.c:TOY[a]}
function kept(s,V){var a=st.m.a[s.l],n=V.length;if(borrows(s.l))return st.m.kvl?Math.min(n,ownWin(a)):0;return a==='w'?Math.min(n,TOY.w):a==='b'?(n-1)%TOY.b+1:n}
function cls(n){return{'Residual stream':'t-tot','New residual stream':'t-tot','Attention output':'t-fnd','State output':'t-fnd','FFN output':'t-fnd','Query':'t-q','Key':'t-q','Value':'t-q','KV cache':'t-nt','State':'t-nt','Picked experts':'t-ex'}[n]||'t-tk'}
function it(n,html,note){return{n:n,h:html,note:note||''}}
function tot(X,mini){return'<div class="tot'+(X.length>1?' many':'')+(mini?' mini':'')+'">'+X.map(function(x,i){return cells(x,'',1,X.length>1?i+1:0)}).join('')+'</div>'}
function chips(a,c){return'<span class="cps">'+a.map(function(x){return'<span class="tk '+(c||'')+'">'+esc(x)+'</span>'}).join('')+'</span>'}
function qkv(s,which,V){if(which==='v'&&st.m.kvl&&!/[fb]/.test(st.m.a[s.l]))which='k';var X=st.m.ares?trace(s.l,st.focus,V).ax:blend(trace(s.l-1,st.focus,V).out,s.l),o={q:1,k:2,v:3}[which];return cells(X.filter(function(_,r){return r%2===o%2}).map(function(x,r){return Math.sin(x*2+o*1.7+r*o)}),'c12')}
function nNotes(s,V){var a=st.m.a[s.l];return a==='l'?['State',matrix(look(s.l,st.focus,V).sum.S)]:a==='m'?['State',cells(look(s.l,st.focus,V).sum.h,'c16')]:['KV cache','<span class="ntx">'+kept(s,V)+' token'+(kept(s,V)!==1?'s':'')+(borrows(s.l)?(st.m.kvl?' in its own window, the rest from layer '+(kvSrc(s.l)+1):' of its own, all read from layer '+(kvSrc(s.l)+1)):kept(s,V)<V.length?' kept, '+(V.length-kept(s,V))+' dropped':' cached')+'</span>']}
function before(s){return s.l?'from layer '+s.l:'from Embed'}
function a0(l){return st.m.a[l]==='m'||st.m.a[l]==='l'?'State output':'Attention output'}
function io(s){
 var m=st.m,P=passes[s.p],V=P.view,f=st.focus,w=V[f]?V[f].t:'',l=s.l,T=l!=null?trace(l,f,V):null,A=l!=null&&m.a[l]!=='-',e=st.e,nn;
 switch(s.k){
 case'text':return{i:[],o:[it('Prompt','<span class="sentence">'+esc(e.s)+'</span>','to Tokenize')]};
 case'cut':return{i:[it('Prompt','<span class="sentence">'+esc(e.s)+'</span>','from Prompt')],o:[it(e.p.length+' tokens',chips(e.p),'to Embed')]};
 case'embed':return{i:[it(s.p?'New token'+(P.ghosts.length?'s':''):'Token',chips([s.p?V[P.from].t:w],s.p?'wr':'')+(s.p&&P.ghosts.length?chips(P.ghosts,'gh'):''),s.p?'written in the last pass'+(P.ghosts.length?', plus the draft':''):'one of '+P.n)],o:[it('Residual stream',tot(trace(-1,f,V).out),'to layer 1')]};
 case'ask':return{i:[m.ares?it('Mixed input',cells(T.ax),'the saved totals and this block\'s, mixed'):it('Residual stream',tot(T.in),before(s))],o:[it('Query',qkv(s,'q',V),'what am I looking for?')].concat(borrows(l)&&!m.kvl?[]:[it('Key',qkv(s,'k',V),'what am I?'),it('Value',qkv(s,'v',V),'what do I share?')])};
 case'save':nn=nNotes(s,V);return{i:m.a[l]==='m'?[it('Residual stream',tot(T.in),before(s))]:borrows(l)&&!m.kvl?[]:[it('Key',qkv(s,'k',V),'from Make Q, K, V'),it('Value',qkv(s,'v',V),'from Make Q, K, V')],o:[it(nn[0],nn[1],'also kept for later tokens')]};
 case'match':nn=nNotes(s,V);return{i:(m.a[l]==='m'?[]:[it('Query',qkv(s,'q',V),'from '+name('ask',l))]).concat([it(nn[0],nn[1],'from '+name('save',l))]),o:[it(a0(l),cells(T.found),'to Add')]};
 case'add':return{i:[m.ares&&T.start?it('Residual stream','<span class="ntx">The old total was saved. A new one starts at zero.</span>',before(s)):it('Residual stream',tot(T.in),before(s)),it(a0(l),cells(T.found),'from '+name('match',l))],o:[it('New residual stream',tot(T.mid),m.t[l]!=='-'?'to the FFN':l+1<m.L?'to layer '+(l+2):'out of the last layer')]};
 case'route':return{i:[m.ares?it('Mixed input',cells(T.x),'the saved totals and this block\'s, mixed'):shortcut(l)?it('Residual stream',tot(T.fin),'from the start of this layer'):it('Residual stream',tot(T.tin),A?'from Add':before(s))],o:[it('Picked experts','<span class="ntx">'+experts(l,f,V).slice(0,8).map(function(x){return x.e+1}).join(', ')+(m.K>8?' and more':'')+'</span>','to '+name('work',l))]};
 case'work':return{i:[m.ares?it('Mixed input',cells(T.x),'the saved totals and this block\'s, mixed'):shortcut(l)?it('Residual stream',tot(T.fin),'from the start of this layer'):it('Residual stream',tot(T.tin),A?'from Add':before(s))].concat(m.t[l]==='p'?[]:[it('Picked experts','<span class="ntx">'+experts(l,f,V).slice(0,8).map(function(x){return x.e+1}).join(', ')+(m.K>8?' and more':'')+'</span>','from '+name('route',l))]).concat(shortcut(l)&&m.on?[it('Residual stream',tot(T.tin),'for the shared expert, after '+mixer(l))]:[]),o:[it('FFN output',cells(T.res),'to Add')]};
 case'addt':return{i:[it('Residual stream',tot(T.tin),A?'from the first Add':before(s)),it('FFN output',cells(T.res),'from '+name('work',l))],o:[it('New residual stream',tot(T.out),l+1<m.L?'to layer '+(l+2):'out of the last layer')]};
 case'check':return{i:[it('Draft',chips(P.ghosts,'gh'),'from the last pass'),it('Residual streams','<span class="ntx">one for each token</span>','from layer '+m.L)],o:[it('Kept',P.acc?chips(P.ghosts.slice(0,P.acc),'wr'):'<span class="ntx">Nothing</span>','added to the text')]};
 case'predict':var li=lastIdx(P),TL=trace(m.L-1,li,V);return{i:[m.ares?it('Mixed output',cells(arMix(TL.bank.concat(TL.out),'out')),'of '+Q(V[li].t)+': the saved totals and the last block\'s, mixed'):it('Residual stream',tot(TL.out),'of '+Q(V[li].t)+', from layer '+m.L)],o:[it('Next token',chips([P.pick],'wr'),'added to the text')]};
 case'guess':return{i:[it('Next token',chips([P.pick],'wr'),'from Predict next token')],o:[it('Draft',P.next.length?chips(P.next,'gh'):'<span class="ntx">No draft</span>','to the next pass')]}
 default:return{i:[],o:[]}}}
function thumb(s){var r=io(s),o=r.o[0];if(!o)return'';switch(s.k){case'text':return'<span class="sm">'+esc(st.e.s.length>46?st.e.s.slice(0,45)+'…':st.e.s)+'</span>';case'cut':return'<span class="sm">'+st.e.p.length+' tokens</span>';case'ask':return'<span class="sm">'+(borrows(s.l)&&!st.m.kvl?'query':'query, key, value')+'</span>';case'save':return'<span class="sm">'+(o.n==='KV cache'?kept(s,passes[s.p].view)+' cached':o.n.toLowerCase())+'</span>';case'route':return'<span class="sm">'+Math.min(st.m.K,st.half?Math.ceil(st.m.E/2):st.m.E)+' picked</span>';case'check':return'<span class="sm">kept '+passes[s.p].acc+' of '+passes[s.p].ghosts.length+'</span>';case'add':case'addt':return'';default:return'<span class="mn" aria-hidden="true">'+o.h+'</span>'}}
// ---------- pictures ----------
var VIEW={
 meet:function(){var m=st.m,k={};for(var i=0;i<m.L;i++)if(m.a[i]!=='-')k[m.a[i]]=(k[m.a[i]]||0)+1;var P={};for(i=0;i<m.L;i++)if(m.a[i]!=='-'&&m.p[i]!=='-')P[PN[m.p[i]]]=1;
  var g=guessMode(),f=[['Layers',m.L],[m.a.indexOf('m')>=0?'Attention or state':'Attention',Object.keys(k).map(function(x){return KN[x]+' ('+k[x]+')'}).join(', ')],['KV cache',notesAll(m)],['FFN',m.E?m.K+' of '+m.E+' experts'+(m.on?(m.onPlain&&!m.custom?', plus a dense FFN':(m.on>1?', plus '+m.on+' shared experts':', plus a shared expert')):''):m.t.indexOf('p')>=0?'Dense FFN':'None: one block does it all'],['Positional encoding',Object.keys(P).join(', ')||'From the state itself'],['Residual streams',m.lanes>1?m.lanes+' (hyper-connections)':'1'],['Speculative decoding',g?{mtp:'MTP, '+m.mtp+(m.mtp>1?' extra layers':' extra layer'),draft:'Draft model',block:'Block drafting',copy:'Prompt lookup'}[g]:m.mtpq?'Not checked':'None built in'],['Hidden size',num(m.d)],['Context window (in settings)',m.ctx+(/\d/.test(m.ctx)?' tokens':'')]];
  return'<dl class="facts">'+f.map(function(x){return'<div><dt>'+x[0]+'</dt><dd>'+esc(x[1])+'</dd></div>'}).join('')+'</dl>'+ruler(m)},
 text:function(){return''},cut:function(){return''},
 embed:function(s){var m=st.m,V=passes[s.p].view,f=st.focus,h=toy('Shown: 24 made-up numbers. Real: '+num(m.d)+(m.lanes>1?', in '+m.lanes+' streams':'')+'.');
  if(m.ngram)h='<p class="lab">This model also has a table of '+(m.ngram===3?'two- and three-token':m.ngram===4?'two-, three- and four-token':'short')+' phrases. '+(m.ngl?(m.ngl.length>1?'Layers '+m.ngl.join(' and ')+' use it:':'Layer '+m.ngl[0]+' uses it:'):'An early layer uses it:')+'</p><p class="sentence">'+V.slice(Math.max(0,f-2),f+1).map(function(x){return esc(x.t)}).join(' ')+'</p>'+h;return h},
 ask:function(s){var m=st.m,a=m.a[s.l],G=a==='c'||a==='h'?1:a==='f'&&m.KVg||m.KV||m.H,h=a==='l'?m.LH||m.H:m.H;return(m.H?'<p>This happens '+h+' times side by side. Each one is called a head, and can look for something different.'+(a==='l'&&m.LKH&&m.LKH<h?' Here, queries and keys use only '+m.LKH+' heads. Each is shared by '+h/m.LKH+' value heads.':a!=='l'&&!m.mla&&G<m.H?' The '+m.H+' query heads share '+G+' set'+(G>1?'s':'')+' of keys and values.':'')+'</p>':'')+dials(s)},
 save:function(s){var a=st.m.a[s.l];return a==='l'?summary(s):a==='m'?stateView(s):notes(s)},
 match:function(s){var V=passes[s.p].view,R=look(s.l,st.focus,V),a=R.kind,h='';
  if(a==='l')return summary(s,1);if(a==='m')return stateView(s,1);
  if(a==='s'){h+='<p class="lab">First, a quick check'+(R.src!==s.l?' (from layer '+(R.src+1)+')':'')+'</p><div class="hrow"><b>Quick score</b>'+row(V,quickNorm(R.quick),R.allowed||null,'#993c1d',st.focus,R.picked||R.ok)+'</div><p class="toy">Every token gets a score. The outlined ones are '+(R.picked?'the '+Math.min(TOY.s,R.quick.length)+' highest-scoring tokens':'this token and the '+(Math.min(TOY.s,R.quick.length)-1)+' best earlier ones')+'.'+(st.m.ib||st.m.pb?' The real model picks '+(st.m.pb?'blocks':'groups')+' of '+(st.m.pb||st.m.ib)+' tokens. The picture picks single tokens to keep it small.':'')+'</p><p class="lab">Then, read the picked tokens properly'+(R.picked?', plus the last '+TOY.c+' tokens (outlined)':'')+'</p>'+(R.cand?toy('This layer also keeps a shortlist for later layers: its '+(TOY.ck-1)+' best blocks of '+TOY.cb+' tokens, plus the newest. Real: '+num(st.m.cand[1])+' blocks of '+st.m.cand[2]+'.'):R.allowed?toy('Greyed-out tokens are outside the shortlist layer '+st.m.cand[0]+' kept, so they can\'t be picked. Real: '+num(st.m.cand[1])+' blocks of '+st.m.cand[2]+'. Here: '+TOY.ck+' blocks of '+TOY.cb+'.'):'')}
  if(a==='c'||a==='h'){h+='<p class="lab">Compressed groups'+(a==='c'?' (best '+TOY.ct+' are read)':' (all are read)')+'</p><div class="groups">'+(R.groups.map(function(g){return'<span class="'+(g.on?'on':'')+'"><b>'+V.slice(g.a,g.b).map(function(x){return esc(x.t)}).join(' ')+'</b><em>'+(g.on?pct(g.w):'skipped')+'</em></span>'}).join('')||'<i>Nothing to compress yet.</i>')+'</div>'}
  h+='<div class="heads"><button data-h="-1" aria-pressed="'+(st.head<0)+'" class="'+(st.head<0?'on':'')+'">All</button>'+HEADS.map(function(n,i){return'<button data-h="'+i+'" aria-pressed="'+(st.head===i)+'" class="'+(st.head===i?'on':'')+'" style="--c:'+HC[i]+'">'+n+'</button>'}).join('')+'</div>'+R.heads.map(function(r,i){return st.head>=0&&st.head!==i?'':'<div class="hrow"><b>'+HEADS[i]+'</b>'+row(V,r,R.vis||R.ok,HC[i],st.focus,R.vis?R.ok:null)+'</div>'}).join('');
  var t={w:'Real window: '+num(st.m.win||1024)+' tokens. Here: '+TOY.w+'.',b:'Real chunks: '+num(st.m.blk||8192)+' tokens. Here: '+TOY.b+'.',s:'Real: '+(st.m.pb?'up to '+num(st.m.top||2048)+' tokens in '+(st.m.top||2048)/st.m.pb+' blocks':'top '+num(st.m.top||2048))+(st.m.sw?', plus the last '+num(st.m.win||128)+' tokens. Here: '+TOY.s+' and '+TOY.c+'.':'. Here: '+TOY.s+'.'),c:'Real: '+num(st.m.win||128)+' recent tokens and up to '+num(st.m.top||512)+' groups. Here: '+TOY.c+' and '+TOY.ct+'.',h:'Real: '+num(st.m.win||128)+' recent tokens, and groups of 128. Here: '+TOY.h+' and '+TOY.hg+'.'}[a]||'';
  return h+toy(t+' Real heads: '+st.m.H+'. Here: 4 made-up ones.')},
 add:function(s){return mixView(s)},addt:function(s){return mixView(s)},
 route:function(s){var m=st.m,P=passes[s.p],V=P.view,pk=experts(s.l,st.focus,V),used={};for(var i=0;i<P.n;i++)experts(s.l,i,V).forEach(function(x){used[x.e]=1});var on={};pk.forEach(function(x){on[x.e]=1});var gk=m.grp&&cache['E'+s.l+'_'+st.half+pre(st.focus,V)+'G'];
  var c=m.E<=16?8:m.E<=64?16:32,g='';for(i=0;i<m.E;i++)g+='<i class="'+(on[i]?'pk':off(s.l,i)?'o':used[i]?'us':'')+(gk&&gk.indexOf(Math.floor(i/(m.E/m.grp)))<0?' dg':'')+'"></i>';
  return'<div class="rt"><div><p class="lab">'+m.E+' experts</p><div class="xg'+(m.E<=16?' big':'')+'" style="grid-template-columns:repeat('+c+',1fr)" role="img" aria-label="'+pk.length+' of '+m.E+' experts picked">'+g+'</div><p class="toy"><i class="sq pk"></i>This token <i class="sq us"></i>Other tokens so far: '+Object.keys(used).length+' of '+m.E+' used in this layer</p>'+(gk?toy('Each row is one of '+m.grp+' groups. The best '+m.gk+' groups for this token are at full color.'):'')+'<label class="cb"><input type="checkbox" class="half"'+(st.half?' checked':'')+'> Switch off half the experts</label><p class="toy">This is called pruning. It makes a model smaller.</p></div><div><p class="lab">How much each one counts</p>'+bars(pk.slice(0,8).map(function(x){return['Expert '+(x.e+1),x.w]}),pk[0]?pk[0].w:1)+(pk.length>8?toy('and '+(pk.length-8)+' more'):'')+'</div></div>'+(m.on?'<div class="bxs on aon"><b>'+(m.onPlain&&!m.custom?'Dense FFN':m.on>1?m.on+' shared experts':'Shared expert')+'</b><span>Not picked. '+(m.on>1?'They run':'It runs')+' for every token.</span></div>':'')+toy(m.t[s.l]==='H'?'The table and percentages are made up. The word decides the picks, and the residual stream decides how much each one counts.':'The picks and percentages are made up. They\'re worked out from the residual stream above, using a made-up router.')},
 work:function(s){var m=st.m,V=passes[s.p].view;if(m.t[s.l]==='p'){var ff=m.ff||m.d*4,h=plainHid(trace(s.l,st.focus,V).x,s.l),mx=Math.max.apply(null,h)||1;
   return'<div class="plain"><p class="lab">Widened from '+num(m.d)+' to '+num(ff)+' numbers</p>'+cells(h,'c60')+'</div>'+toy('Colored spots are switched on for this token. Shown: 60 made-up numbers.')}
  var pk=experts(s.l,st.focus,V);
  return'<div class="ew">'+(m.lat?'<div class="bxs lat">Shrink: '+num(m.d)+' to '+num(m.lat)+' numbers</div>':'')+'<div class="exs">'+pk.slice(0,10).map(function(x){return'<div class="xb" style="--w:'+(.25+.75*x.w/pk[0].w).toFixed(2)+'">Expert<b>'+(x.e+1)+'</b><em>'+pct(x.w)+'</em></div>'}).join('')+(pk.length>10?'<div class="xb more">+'+(pk.length-10)+'<br>more</div>':'')+'</div>'+(m.lat?'<div class="bxs lat">Grow back: '+num(m.lat)+' to '+num(m.d)+'</div>':'')+(m.on?'<div class="bxs on">'+(m.onPlain&&!m.custom?'Dense FFN, runs every time':m.on>1?m.on+' shared experts':'Shared expert')+'</div>':'')+'</div>'+(m.ef?toy('Inside each picked expert, the numbers go from '+num(m.lat||m.d)+' to '+num(m.ef)+' and back.'):'')},
 predict:function(s){var c=st.e.c[passes[s.p].ci]||[];return'<p class="lab">Most likely next tokens</p>'+bars(c.map(function(x,i){return[x[0],x[1],i===0?'win':'']}),1)+toy('These chances are made up.'+(st.e.own?' For your own text, the simulator copies a word that followed earlier, if it finds one. Otherwise it writes filler words.':''))},
 guess:function(){return'<div class="bxs">'+({mtp:'Extra layer'+(st.m.mtp>1?'s':'')+' (MTP)',draft:'Draft model',block:'Block drafter',copy:'Prompt lookup'}[guessMode()])+'</div>'},
 check:function(s){var P=passes[s.p];return'<table class="chk"><tr><th>Draft</th><th>Main model says</th><th></th></tr>'+P.ghosts.map(function(x,i){var real=st.e.o[P.o+i],ok=i<P.acc;return'<tr><td>'+esc(x)+'</td><td>'+(i<=P.acc?esc(real||''):'')+'</td><td class="'+(ok?'ok':'no')+'">'+(ok?'✓ Keep':i===P.acc?'✗ Wrong':'✗ Skip')+'</td></tr>'}).join('')+'</table>'},
 done:function(){var e=st.e;return'<p class="sentence">'+esc(e.s)+' <mark>'+esc(detok(e.o))+'</mark></p><p>Try another model or text, or change the design.</p>'}
};
function detok(a){var o='';a.forEach(function(x){o+=(o&&!/^[.,?!:;)\]]$/.test(x)&&!/\($/.test(o)?' ':'')+x});return o}
function notesAll(m){var s={};for(var i=0;i<m.L;i++)if(m.a[i]!=='-')s[noteName(m,i)]=1;return Object.keys(s).join(', ')}
function ruler(m){if(!m.bits)return'';var b=m.bits,x=.6172,f=function(b){if(b>=16)return x.toFixed(4);var n=Math.pow(2,b-1)-1;return(Math.round(x*n)/n).toFixed(4)};
 return'<p class="lab">Precision: how exactly one number is stored</p><div class="bits">'+[16,8,4,2].map(function(k){var on=k===b||k===m.ebits;return'<div class="'+(on?'on':'')+'"><b>'+k+'-bit</b><span>'+f(k)+'</span></div>'}).join('')+'</div>'+toy((m.ebits?'This model uses '+m.ebits+'-bit for the picked experts and '+b+'-bit for most of the rest. ':'Purple is how '+(m.custom?'this design stores':'this model was published')+'. ')+'The original number is 0.6172. This is simple rounding; real formats differ.')}
function dials(s){var m=st.m,p=m.p[s.l],i=st.focus,h='<p class="lab">Positional encoding: '+PN[p]+'</p>';
 if(p==='n'||p==='-')return h+'<p>'+(p==='-'?'This kind of layer gets the order from going through the text one token at a time.':/[ryl]/.test(m.p+m.a)||m.a.indexOf('m')>=0?'Nothing is added here. The other layers keep track of the order.':'Nothing is added in any layer. The model can still pick up some order, because each token only looks backward.')+'</p>';
 var sp=[1,.35,.12,.04];return h+'<div class="dials">'+sp.map(function(v,k){var a=i*v*(p==='y'?[1,.9,.3,.25][k]:1),x=26+20*Math.sin(a),y=26-20*Math.cos(a);return'<svg viewBox="0 0 52 52" width="52" height="52" aria-hidden="true"><circle cx="26" cy="26" r="22" fill="#fff" stroke="#8a929c" stroke-width="1.5"/><line x1="26" y1="26" x2="'+x.toFixed(1)+'" y2="'+y.toFixed(1)+'" stroke="#534ab7" stroke-width="3" stroke-linecap="round"/></svg>'}).join('')+'<p>Token '+(i+1)+' turns each dial by a different amount, so every position looks different.'+(p==='y'?' The slower dials turn less than usual, to fit longer text.':'')+'</p></div>'}
function quickNorm(q){var a=Math.min.apply(null,q),b=Math.max.apply(null,q);return q.map(function(x){return .06+.8*(x-a)/((b-a)||1)})}
function row(V,w,ok,c,f,pick){return'<div class="hr" style="grid-template-columns:repeat('+V.length+',1fr)">'+V.map(function(x,i){var v=w[i]||0,b=i>f||(ok&&ok[i]===false);return'<i title="'+esc(x.t)+(b?'':': '+pct(Math.min(1,v)))+'" class="'+(b?'bl':'')+(pick&&pick[i]&&i<=f?' pk':'')+'" style="'+(b?'':'background:color-mix(in srgb,'+c+' '+Math.round(Math.min(1,v)*100)+'%,#fff)')+'"></i>'}).join('')+'</div>'}
function notes(s){var m=st.m,a=m.a[s.l],P=passes[s.p],V=P.view,n=V.length,f=V.length-1,H=m.H||1,G=a==='f'&&m.KVg||m.KV||H,sh=Math.min(H,16),sg=Math.max(1,Math.round(sh*G/H)),h='';
 if(a==='c'||a==='h')h+='<p>All '+H+' heads share one set of keys and values. This is multi-query attention (MQA).</p>';
 else if(m.mla)h+=(borrows(s.l)?'<p>This layer saves none of this. It reads layer '+(kvSrc(s.l)+1)+'\'s saved notes and expands them with its own numbers.</p>':'')+'<div class="mla"><div><b>Full size</b><span style="width:100%"></span><em>'+num(m.mlaRaw)+' numbers per token</em></div><div><b>Saved</b><span class="sm" style="width:'+Math.max(2,100*m.mla/m.mlaRaw).toFixed(1)+'%"></span><em>'+num(m.mla)+' numbers per token</em></div></div>'+(m.mlaPos?'<p>That is a compressed list of '+num(m.mla-m.mlaPos)+(m.p[s.l]==='n'?' numbers, plus '+m.mlaPos+' more. On this layer they carry no position.</p>':' numbers, plus a key of '+m.mlaPos+' numbers that all heads share. It carries the position.</p>'):'')+(m.idx&&a==='s'&&!(m.share&&m.share[s.l]==='1')?'<p>It also saves '+m.idx+' numbers per token for the quick check.</p>':'');
 else{var per=Math.ceil(sh/sg);h+='<p class="lab">'+H+' heads, '+G+' set'+(G>1?'s':'')+' of keys and values</p><div class="gqa">';for(var i=0;i<sg;i++){h+='<div>';for(var j=0;j<per&&i*per+j<sh;j++)h+='<i></i>';h+='<b>K, V</b></div>'}h+='</div>'+(H>16?toy('Shown: '+sh+' heads sharing '+sg+'. Real: '+H+' sharing '+G+'.'):'')}
 h+='<p class="lab">In this layer\'s KV cache</p><div class="nts">'+V.map(function(x,i){var gone=a==='w'&&i<=f-TOY.w||a==='b'&&Math.floor(i/TOY.b)<Math.floor(f/TOY.b)||borrows(s.l)&&(!m.kvl||i<=f-ownWin(a));return'<span class="'+(gone?'gone':i>=P.from?'new':'')+'">'+esc(x.t)+'</span>'}).join('')+'</div>'+(borrows(s.l)?toy(m.kvl?'Crossed-out entries aren\'t stored here. This layer keeps only its window of recent tokens, and reads the rest from layer '+(kvSrc(s.l)+1)+'\'s long cache. Real window: '+num(m.win||128)+'. Here: '+ownWin(a)+'.':'Crossed-out entries aren\'t stored here. This layer reads all its keys and values from layer '+(kvSrc(s.l)+1)+'\'s cache.'):a==='w'?toy('Crossed-out entries are no longer needed. Real window: '+num(m.win||1024)+'. Here: '+TOY.w+'.'):a==='b'?toy('Crossed-out entries are from an earlier chunk. Real blocks: '+num(m.blk||8192)+'. Here: '+TOY.b+'.'):'');
 return h}
function leftBars(V,x){var m=Math.max.apply(null,x)||1;return'<div class="lb">'+x.map(function(v,i){return'<div title="'+esc(V[i].t)+'"><span style="height:'+Math.max(2,Math.round(56*v/m))+'px"></span><b>'+esc(V[i].t)+'</b></div>'}).join('')+'</div>'}
function matrix(S){var mx=.01;S.forEach(function(r){r.forEach(function(x){mx=Math.max(mx,Math.abs(x))})});return'<div class="mat">'+S.map(function(r){return cells(r,'c6')}).join('')+'</div>'}
function summary(s,read){var V=passes[s.p].view,R=look(s.l,st.focus,V).sum;
 return'<p class="lab">'+(read?'What '+Q(V[st.focus].t)+' gets back, by word':'How much of each word is left in the state')+'</p>'+leftBars(V,read?R.w:R.left)+toy('The fading and replacing is calculated, on made-up 6 by 6 numbers. Real: '+num(st.m.sum||1048576)+' numbers'+(st.m.lname?', using '+st.m.lname:'')+'. The size never grows.')}
function stateView(s,read){var V=passes[s.p].view,R=look(s.l,st.focus,V).sum;return'<p class="lab">'+(read?'What '+Q(V[st.focus].t)+' gets back, by word':'How much of each word is left in the state')+'</p>'+leftBars(V,read?R.w:R.left)+toy('The fading is calculated, on 16 made-up numbers, from quick to forget to slow. Real: '+num(st.m.sum||81920)+' numbers per layer. The size never grows.')}
// Links terms to where they're explained
function link(a,kind){var rx=new RegExp(TERMS[kind][0],'g'),to=TERMS[kind][1],tips=TERMS[kind][2],seen={};a.forEach(function(el){var w=document.createTreeWalker(el,4),T=[],t;while(t=w.nextNode())if(!t.parentNode.closest('q,a,button,label,table,.tk,.cells,.sentence'))T.push(t);T.forEach(function(t){var s=t.data,f=document.createDocumentFragment(),at=0,m;rx.lastIndex=0;while(m=rx.exec(s)){var g=2;while(m[g]==null)g++;var u=to[g-2],k=/^[A-Z]+$/.test(m[g])?m[g]:u;if(!u||seen[k])continue;seen[k]=1;var b=m.index+m[1].length,x=document.createElement('a');x.className='tm';x.href=u;x.textContent=m[g];if(tips[g-2]){x.dataset.term=tips[g-2][0];x.dataset.tip=tips[g-2][1]}f.appendChild(document.createTextNode(s.slice(at,b)));f.appendChild(x);at=b+m[g].length}if(at){f.appendChild(document.createTextNode(s.slice(at)));t.replaceWith(f)}})})}
function all(el,s){return[].slice.call(el.querySelectorAll(s))}
function mixView(s){var m=st.m;if(m.ares){var V=passes[s.p].view,T=trace(s.l,st.focus,V),rows=T.bank.concat(s.k==='addt'?T.out:T.mid),w=arWeights(rows,s.k!=='addt'?s.l+.5:s.l+1<m.L?s.l+1:'out');return'<p class="lab">What the next part reads</p>'+bars(rows.map(function(_,i){return[arName(i,T.bank,s.l),w[i],'']}),1)+toy('A learned query scores each saved total and this block\'s total, and the scores become a mix. Made-up numbers.')}if(m.lanes<2)return toy('These made-up numbers really add up.');if(m.wres)return'<p>Each layer reads a fixed mix of the '+m.lanes+' streams, learned in training. Then each stream fades a little, and the layer writes its result into every stream, each with its own weight. The streams are not mixed with each other.</p>'+toy('The picture uses fixed made-up weights. These made-up numbers really add up.');if(m.gres)return'<p>Each layer reads a mix of the '+m.lanes+' streams. Gates that depend on the token decide how much it takes from each. It writes its result back into every stream, each with its own weight. The streams are not mixed with each other.</p>'+toy('The picture uses fixed made-up weights. These made-up numbers really add up.');var M=sink(s.l+(s.k==='addt'?.5:0)),h='<p class="lab">How the streams mix</p><div class="mat m4">';for(var i=0;i<m.lanes;i++)h+='<div class="cells c4">'+M[i].map(function(x){return'<i class="v" style="background:rgba(83,74,183,'+(.06+.8*x).toFixed(2)+')">'+Math.round(x*100)+'</i>'}).join('')+'</div>';return h+'</div>'+toy('Each square shows how much of one stream goes into another, in percent. Made-up numbers.')}
// ---------- side panels ----------
function best(s){if(s.k==='text'||s.k==='cut')return'<p class="toy">Nothing yet.</p>';var P=passes[s.p],c=st.e.c[P.ci]||st.e.c[st.e.c.length-1],L=st.m.L,x=s.l!=null?(s.l+(/^(add|route|work|addt)$/.test(s.k)?.6:.2))/L:s.k==='embed'?0:1,f=x*x*(3-2*x),early=[.05,.12,.2],r=c.map(function(v,i){return[v[0],(1-f)*(early[i]||.05)+f*v[1]]});r.sort(function(a,b){return b[1]-a[1]});return bars(r.map(function(v,i){return[v[0],v[1],i===0?'win':'']}),1)+toy('Made up. Looking at a model\'s best token partway through is called a logit lens.')}
function bytes(n){var m=st.m,t=0;for(var l=0;l<m.L;l++){var a=m.a[l];if(a==='-')continue;if(a==='l'||a==='m'){t+=((m.sum||1048576)+(m.conv||0))*2;continue}
 if(m.kvl&&a!=='f'&&a!=='b'){var r=ratio(a);t+=2*m.hd*Math.min(n,m.win||128);if(r&&!(m.kvs&&m.kvs[l]==='1')){var e=Math.floor(n/r);t+=2*m.hd*e;if(a!=='h'&&m.idx)t+=2*m.idx*e}continue}var k=m.mla||2*(a==='f'&&m.KVg||m.KV||m.H)*(a==='f'&&m.hdg||m.hd),c=a==='w'?Math.min(n,m.win||1024):a==='b'?(n?(n-1)%(m.blk||8192)+1:0):n;if(!borrows(l))t+=2*k*c;if(a==='s'&&m.idx&&!(m.share&&m.share[l]==='1'))t+=2*m.idx*Math.ceil(n/(m.ib||1))}return t}
function size(b){return b>=1e12?(b/1e12).toFixed(1)+' TB':b>=1e9?(b/1e9).toFixed(b<1e10?1:0)+' GB':b>=1e6?Math.round(b/1e6)+' MB':Math.max(1,Math.round(b/1e3))+' KB'}
function mem(){var m=st.m,n=Math.round(Math.pow(2,st.len/2));if(n>2048)n=Math.round(n/1000)*1000;D.memn.textContent=num(n)+' tokens';D.memv.textContent=m.noSize?'Not worked out':'About '+size(bytes(n));D.memt.textContent=m.noSize?'This model\'s cache works in a special way.':notesAll(m)+'. Assumes 16-bit numbers'+(m.mtp?', and leaves out the drafting layers':'')+'.';link([D.memt],'label')}
// ---------- drawing ----------
function map(){var m=st.m,one=m.one,has=function(x){return m.a.indexOf(x)>=0},lk=has('m')?'Attention / state space':'Attention',rows=one?[['this layer',function(i){return m.a[i]!=='-'?m.a[i]:m.t[i]}]]:[[lk,function(i){return m.a[i]}],['FFN',function(i){return m.t[i]}]];
 D.map.innerHTML=rows.map(function(r){var h='';for(var i=0;i<m.L;i++){var k=r[1](i);h+='<i class="'+k+'" data-l="'+i+'" title="Layer '+(i+1)+', '+r[0].toLowerCase()+': '+(k==='-'?'none':KN[k]||TN[k])+'"></i>'}return'<div class="mrow"><div class="tiles" style="grid-template-columns:repeat('+m.L+',minmax(0,1fr))">'+h+'</div></div>'}).join('');
 function uniq(t){var u=[];t.split('').forEach(function(k){if(k!=='-'&&u.indexOf(k)<0)u.push(k)});return u}
 var mam=one&&!m.E&&m.t.replace(/-/g,'')==='',g=mam?[['One block does it all',['m']]]:[[lk,uniq(m.a)],['FFN',uniq(m.t)]];
 D.key.innerHTML=g.map(function(x){return x[1].length?'<span class="kg"><b>'+x[0]+'</b>'+x[1].map(function(k){return'<span><i class="'+k+'"></i>'+(KN[k]||TN[k])+'</span>'}).join('')+'</span>':''}).join('');link([D.key],'label')}
function ioBox(t,a){return a.length?'<div class="io '+(t==='In'?'in':'out')+'"><b class="iot">'+t+'</b><div class="ios">'+a.map(function(x){return'<div class="item '+cls(x.n)+'"><div class="ih"><b>'+x.n+'</b><em>'+x.note+'</em></div>'+x.h+'</div>'}).join('')+'</div></div>':''}
function toksHTML(s,V,f,R,W){var nw=st.e.p.length,lay=s.l!=null;return'<div class="toks'+(R?' arc':'')+'"><svg aria-hidden="true"></svg>'+V.map(function(x,i){var cl='tk'+(i===f?' fo':'')+(x.g?' gh':'')+(i>=nw&&!x.g?' wr':'')+(R&&(i>f||!R.ok[i]&&!(R.groups.some(function(g){return g.on&&i>=g.a&&i<g.b})))?' bl':'');var v=W&&W[i]||0,sel=lay||s.k==='embed',ok=sel&&i>=passes[s.p].from;return'<'+(ok?'button':'span')+' class="'+cl+'"'+(ok?' data-i="'+i+'"':'')+' style="'+(W&&i<=f&&v>.02?'--a:'+Math.round(Math.min(1,v*1.6)*100)+'%':'')+'">'+esc(x.t)+(W&&v>=.05&&i<=f?'<em>'+pct(v)+'</em>':'')+'</'+(ok?'button':'span')+'>'}).join('')+'</div>'}
function touch(k,l){var m=st.m;if(/^add/.test(k))return['chg','Changes the residual stream'];if(k==='ask'||k==='route'||k==='work'||k==='save'&&m.a[l]==='m')return['rd','Reads the residual stream, doesn\u2019t change it'];if(k==='save'||k==='match')return['','Residual stream stays the same'];return null}
function card(s,i){var P=passes[s.p],V=P.view,x=io(s),R=s.k==='match'?look(s.l,st.focus,V):null,W=R?(st.head>=0&&R.heads[st.head]?R.heads[st.head]:R.w):null,tk='';
 if(s.l!=null||s.k==='embed'){tk='<p class="fol">Following '+Q(V[st.focus].t)+(P.n-P.from+P.ghosts.length>1?'. Click another token to follow that one.':'')+'</p>'+toksHTML(s,V,st.focus,R,W)}
 return'<div tabindex="-1" class="rw cur'+(/^add/.test(s.k)?' addr':'')+'"><h3>'+name(s.k,s.l)+(s.l!=null?' <span class="rtag '+touch(s.k,s.l)[0]+'">'+touch(s.k,s.l)[1]+'</span>':'')+'</h3><p class="txt">'+cap(s)+'</p>'+tk+ioBox('In',x.i)+'<div class="stage">'+VIEW[s.k](s)+'</div>'+ioBox('Out',x.o)+'</div>'}
function rw(i){var s=steps[i],c=i<st.i?'done':'fut';return i===st.i?card(s,i):'<button class="rw '+c+(/^add/.test(s.k)?' addr':'')+'" data-s="'+i+'"><b>'+(c==='done'?'✓ ':'')+name(s.k,s.l)+'</b>'+(c==='done'?thumb(s):'')+'</button>'}
function cn(t,on){return'<div class="cn'+(on?' on':'')+'"><span>'+t+'</span></div>'}
function firstOf(p,l){return find(function(y){return y.p===p&&y.l===l},0)}
function layerRow(p,l,c,txt,th){return'<button class="rw '+c+'" data-s="'+(c==='done'?firstOf(p,l+1<st.m.L?l+1:l)-(l+1<st.m.L?1:0):firstOf(p,l))+'"><b>'+(c==='done'?'✓ ':'')+txt+'</b>'+(th||'')+'</button>'}
function ckp(X,t,on){return'<div class="ckp'+(on?'':' off')+'"><div class="ckh"><b>Residual stream</b><em>'+t+(on?'':': not there yet')+'</em></div>'+(on?tot(X):'<div class="tot">'+Array(st.m.lanes+1).join('<div class="blank"></div>')+'</div>')+'</div>'}
function layerBox(s){var m=st.m,l=s.l,g={A:[],T:[]},n=m.lanes>1?m.lanes:1,h='',V=passes[s.p].view,T=trace(l,st.focus,V);for(var i=firstOf(s.p,l);i<steps.length&&steps[i].p===s.p&&steps[i].l===l;i++)g[/^(ask|save|match|add)$/.test(steps[i].k)?'A':'T'].push(i);
 var rail='<div class="rail">';for(i=0;i<n;i++)rail+='<i></i>';rail+='</div>';
 function grp(a,t,d,x,X){return'<div class="grp"><p class="gt"><b>'+t+'</b> '+d+'</p>'+(n>1?'<div class="bl1"><span>Reads a blend of the '+n+' streams</span>'+(X?cells(x):'<div class="blank"></div>')+'</div>':'')+a.map(rw).join('<div class="cs"></div>')+'</div>'}
 var lastA=g.A[g.A.length-1],lastT=g.T[g.T.length-1],leave=l+1<m.L?'leaving layer '+(l+1):'leaving the last layer';
 h+=ckp(T.in,'of '+Q(V[st.focus].t)+', entering layer '+(l+1),1);
 if(g.A.length)h+=grp(g.A,m.a[l]==='m'?'State space':'Attention',m.a[l]==='m'?(m.one&&!m.E&&m.t.indexOf('p')<0?'does the work of attention and the FFN':''):lookName(m,l),blend(T.in,l),1)+ckp(T.mid,g.T.length?m.a[l]==='m'?'after state space':'after attention':leave,st.i>=lastA);
 if(g.T.length)h+=grp(g.T,'Feed-forward network (FFN)',thinkName(m,l),T.x,!g.A.length||st.i>=lastA)+ckp(T.out,leave,st.i>=lastT);
 return'<div class="lbox">'+rail+'<p class="lt"><b>Layer '+(l+1)+'</b> of '+m.L+'</p><p class="rl">'+(n>1?'These '+n+' lines are the residual streams (running totals). Residual connections carry them past the steps. They only change':'The line on the left is the residual stream (a running total). A residual connection carries it past the steps. It only changes')+' at a +.</p>'+h+'</div>'}
function pipe(){
 var s=steps[st.i],p=s.p,P=passes[p],m=st.m,L=m.L,h='',fi=find(function(y){return y.p===p},0),i=fi,first=true;
 if(s.k==='done')return card(s,st.i);
 for(;i<steps.length&&steps[i].p===p&&steps[i].k!=='done';){
  var x=steps[i];
  if(x.l==null){if(!first)h+=cn({cut:'the prompt',embed:'tokens',check:'residual streams',predict:'the last token\'s residual stream',guess:'the new token'}[x.k]||'',i<=st.i);h+=rw(i);i++}
  else{var last=firstOf(p,L-1)+layerSteps(m,L-1).length;h+=cn('a residual stream for each token',st.i>=i);
   if(st.i<i)h+=layerRow(p,0,'fut','Layers 1 to '+L);
   else if(st.i>=last)h+=layerRow(p,L-1,'done','Layers 1 to '+L,'<span class="mn" aria-hidden="true">'+tot(trace(L-1,lastIdx(P),P.view).out,1)+'</span>');
   else{var l=s.l;if(l>1)h+=layerRow(p,l-2,'done',l===2?'Layer 1':'Layers 1 to '+(l-1))+cn('residual stream',1);if(l>0)h+=layerRow(p,l-1,'done','Layer '+l+': '+layerKind(l-1),'<span class="mn" aria-hidden="true">'+tot(trace(l-1,st.focus,P.view).out,1)+'</span>')+cn('residual stream',1);
    h+=layerBox(s);if(l+1<L)h+=cn('residual stream')+layerRow(p,l+1,'fut','Layer '+(l+2)+': '+layerKind(l+1));if(l+2<L)h+=cn('residual stream')+layerRow(p,l+2,'fut',l+3===L?'Layer '+L:'Layers '+(l+3)+' to '+L)}
   i=last}
  first=false}
 var nx=passes[p+1];
 var ni=p+1<passes.length?find(function(y){return y.p===p+1},0):steps.length-1,sn=st.i>=i-1;
 h+='<div class="cn loop'+(sn?' on':'')+'"><span>'+(nx?'new token':'')+'</span></div><button class="rw fut loopb" data-s="'+ni+'"><b>'+(nx?'↻ Pass '+(p+2)+(sn?': '+esc(nx.view[nx.from].t)+(nx.ghosts.length?' and the draft go':' goes')+' back in at the top':': the new token goes back in at the top'):'Finished')+'</b></button>';
 return h}
function short(k,l){return name(k,l)}
function cv(i,quiet){var x=steps[i],c=i===st.i?'now':i<st.i?'was':'';return'<button class="cv '+c+(quiet?' quiet':'')+'" data-s="'+i+'"'+(quiet?' disabled':'')+(c==='now'?' aria-current="step"':'')+(c==='was'?' aria-label="'+short(x.k,x.l)+', done"':'')+'>'+short(x.k,x.l)+'</button>'}
function nextb(i,t,ic,dis){return'<button class="nextb" data-s="'+i+'"'+(dis?' disabled':'')+'>'+t+' <span aria-hidden="true">'+ic+'</span></button>'}
function llab(l){return'Layer '+(l+1)+' of '+st.m.L}
function wrote(x,i){var e=find(function(y){return y.p===i+1},0),dn=e>=0?st.i>=e:steps[st.i].k==='done';return dn?' \u2192 '+esc(detok(x.after.slice(x.n))):''}
function wide(){return'<span class="gh0" aria-hidden="true">'+llab(st.m.L-1)+'</span><span class="gh0" aria-hidden="true">Layers 1 to '+st.m.L+'</span>'}
function crumbs(s){
 var m=st.m,p=s.p,end=s.k==='done',A='',B='',seen=false,act=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.sel:'';
 A+='<span class="cv sel on"><select data-sel="round" aria-label="Pass">'+passes.map(function(x,i){return'<option value="'+i+'"'+(i===p&&!end?' selected':'')+'>Pass '+(i+1)+' of '+passes.length+(i===p&&!end&&innerWidth<1181?'':': '+(i===0?'prefill':'decode')+wrote(x,i))+'</option>'}).join('')+'<option value="end"'+(end?' selected':'')+'>Finished</option></select></span>';
 var l=s.l!=null?s.l:0,later=false;
 for(var i=find(function(y){return y.p===p},0);i<steps.length&&steps[i].p===p&&steps[i].k!=='done';i++){
  if(steps[i].l==null){A+=cv(i)}
  else if(!seen){seen=true;later=st.i>i;A+='<span class="cv sel '+(s.l!=null?'now':later?'was':'')+'"><button data-sel="layer" class="lbtn" aria-haspopup="dialog" aria-expanded="'+!D.lpop.hidden+'"><span class="lx"><span>'+(s.l==null?(m.L>1?'Layers 1 to '+m.L:'Layer 1'):llab(s.l))+'</span>'+wide()+'</span><span class="la" aria-hidden="true">\u25be</span></button></span>'}}
 lpop(s);
 if(s.l==null&&st.i>firstOf(p,m.L-1))l=m.L-1;
 for(i=firstOf(p,l);i<steps.length&&steps[i].p===p&&steps[i].l===l;i++)B+=cv(i,s.l==null);
 var nr=end?-1:p+1<passes.length?find(function(y){return y.p===p+1},0):steps.length-1;if(nr>=0)A+=nextb(nr,p+1<passes.length?'Pass '+(p+2):'Finish',p+1<passes.length?'\u21bb':'\u2192');
 var le=firstOf(p,l)+layerSteps(m,l).length;B+=nextb(le,l+1<m.L?'Layer '+(l+2):name(steps[le].k),'\u2192',s.l==null);
 D.cra.innerHTML=A;D.crb.innerHTML='<b class="crl'+(s.l==null?' quiet':'')+'">Inside layer '+(l+1)+'</b>'+B;D.stepn.textContent='Step '+num(st.i+1)+' of '+num(steps.length);
 [D.cra,D.crb].forEach(function(x){var c=x.querySelector('.now');if(c)x.scrollLeft=Math.max(0,c.offsetLeft-x.offsetLeft-(x.clientWidth-c.offsetWidth)/2-(x===D.cra&&innerWidth<821?60:0))});
 if(act){var q2=D.cra.querySelector('[data-sel="'+act+'"]');if(q2)q2.focus({preventScroll:true})}}
function lgroups(){var m=st.m,G=[],by={};for(var l=0;l<m.L;l++){var sh=m.share&&m.share[l]==='1',k=m.a[l]+m.t[l]+m.p[l]+sh;if(!by[k]){by[k]={a:m.a[l],t:m.t[l],l:l,sh:sh,n:[]};G.push(by[k])}by[k].n.push(l)}return G}
function lpop(s){if(D.lpop.hidden)return;var m=st.m,later=s.l==null&&st.i>firstOf(s.p,m.L-1),G=lgroups();
 D.lpop.innerHTML='<div class="lph"><b>'+m.L+' layers, '+G.length+' kind'+(G.length>1?'s':'')+'</b><button class="lpx" aria-label="Close">\u00d7</button></div>'+G.map(function(g){var A=g.a!=='-',T=g.t!=='-',p=A&&pos(m,g.l);return'<section class="lg2"><div class="lgh"><span class="lgt">'+(A?'<span><i class="'+g.a+'"></i>'+KN[g.a]+(p?' <em>'+p+(g.sh?', reuses earlier picks':'')+'</em>':'')+'</span>':'')+(T?'<span><i class="'+g.t+'"></i>'+(g.t==='p'?'Dense FFN':(g.t==='H'?'MoE, hash routing':'MoE')+' <em>'+thinkName(m,g.l).replace(', hash routing','').replace(' experts','')+'</em>')+'</span>':'')+(m.one&&!m.E&&m.t.indexOf('p')<0?'<span><em>does the work of attention and the FFN</em></span>':'')+'</span><b>'+g.n.length+' layer'+(g.n.length>1?'s':'')+'</b></div><div class="lgn">'+g.n.map(function(l){var c=l===s.l?'now':later||s.l!=null&&l<s.l?'was':'';return'<button data-tl="'+l+'" class="'+c+'"'+(c==='now'?' aria-current="true"':'')+' aria-label="Layer '+(l+1)+'">'+(l+1)+'</button>'}).join('')+'</div></section>'}).join('')}
function lshow(on){D.lpop.hidden=!on;if(on)stop();var s=steps[st.i];lpop(s);var b=D.cra.querySelector('.lbtn');if(b)b.setAttribute('aria-expanded',on);if(on){var tp=innerWidth<821?46:0;if(innerHeight-b.getBoundingClientRect().bottom<320)scrollBy({top:D.bar.getBoundingClientRect().top-tp,behavior:'instant'});var x=b.getBoundingClientRect(),y=D.bar.getBoundingClientRect(),w=D.lpop.offsetWidth;D.lpop.style.top=(x.bottom-y.top+8)+'px';D.lpop.style.left=Math.max(8,Math.min(x.left-y.left,y.width-w-8))+'px';D.lpop.style.maxHeight=Math.max(180,innerHeight-x.bottom-24)+'px';var c=D.lpop.querySelector('.now')||D.lpop.querySelector('[data-tl]');c.focus({preventScroll:true});if(c.className==='now')D.lpop.scrollTop=Math.max(0,c.closest('.lg2').offsetTop-50)}}
function fit(){if(!st.m)return;var t=D.bar.offsetHeight+12;D.side.style.top=t+'px';D.side.classList.toggle('flow3',t+D.side.offsetHeight+8>innerHeight)}
function stick(){if(!root||!root.offsetParent||!st.m)return;var t=D.bar.getBoundingClientRect().top;D.bar.classList.toggle('stuck',t<=(innerWidth<821?46:0)+1&&root.getBoundingClientRect().top<0)}
function draw(nav){
 var s=steps[st.i],P=passes[s.p],m=st.m,V=P.view;if(st.focus>=V.length||st.focus<0)st.focus=P.n-1;
 crumbs(s);
 [].forEach.call(D.map.querySelectorAll('i[data-l]'),function(x){var l=+x.dataset.l;x.classList.toggle('cur',l===s.l);x.classList.toggle('fut',s.l!=null&&l>s.l||/^(text|cut|embed)$/.test(s.k))});
 var ln=s.l!=null?s.l+1:/^(text|cut|embed)$/.test(s.k)?1:m.L;D.map.setAttribute('aria-valuemax',m.L);D.map.setAttribute('aria-valuenow',ln);D.map.setAttribute('aria-valuetext','Layer '+ln+' of '+m.L);D.pipe.innerHTML=pipe();D.toks=D.pipe.querySelector('.toks');D.best.innerHTML=best(s);mem();D.live.textContent=name(s.k,s.l)+'. '+D.pipe.querySelector('.txt').textContent;
 D.msg.textContent=st.e.msg||'';D.sum.textContent='About '+m.n;D.about.innerHTML=VIEW.meet();link(all(D.about,'.facts dt,.facts dd'),'label');link(all(D.pipe,'.cur .txt,.cur .stage p:not(.toy)'),'text');link(all(D.pipe,'.gt'),'label');
 var a=st.i===0,z=st.i===steps.length-1;D.bk.disabled=D.lb.disabled=D.tb.disabled=D.rs0.disabled=a;D.nx.disabled=D.nl.disabled=D.nt.disabled=z;
 if(s.k==='match'){var R=look(s.l,st.focus,V);arcs(R,st.head>=0&&R.heads[st.head]?R.heads[st.head]:R.w)}
 fit();if(nav)seat(nav);stick()}
function seat(nav,now){var c=D.pipe.querySelector('.cur');if(!c||!root.offsetParent)return;var calm=now||timer||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth';if(st.i===0){var t=root.getBoundingClientRect().top;if(t<0)scrollBy({top:t-70,behavior:calm});return}var r=c.getBoundingClientRect(),y=r.top-(innerWidth<821?46:0)-D.bar.offsetHeight-(innerWidth<821?50:90);if(root.getBoundingClientRect().top>0&&(y<0||r.bottom<innerHeight))return;scrollBy({top:y,behavior:calm})}
function arcs(R,W){var svg=D.toks.querySelector('svg'),b=[].slice.call(D.toks.querySelectorAll('.tk')),f=b[st.focus];if(!f)return;svg.setAttribute('width',D.toks.clientWidth);svg.setAttribute('height',D.toks.clientHeight);var h='',soft=R.kind==='l'||R.kind==='m',c=st.head>=0&&!soft?HC[st.head]:'#534ab7';
 function arc(x,y,w){var fx=f.offsetLeft+f.offsetWidth/2,fy=f.offsetTop,up=Math.min(40,14+Math.abs(fx-x)*.1),my=Math.min(y,fy)-up;h+='<path d="M'+fx+' '+fy+'C'+fx+' '+my+' '+x+' '+my+' '+x+' '+y+'" fill="none" stroke="'+c+'" stroke-opacity="'+Math.min(.95,.25+w*1.6).toFixed(2)+'" stroke-width="'+(1+w*8).toFixed(1)+'"'+(soft?' stroke-dasharray="4 4"':'')+' stroke-linecap="round"/>'}
 b.forEach(function(x,i){var v=R.direct&&st.head<0?R.direct[i]:W[i];if(i<st.focus&&v>=.035)arc(x.offsetLeft+x.offsetWidth/2,x.offsetTop,v)});
 if(R.direct&&st.head<0)R.groups.forEach(function(g){if(g.on&&g.w>=.03){var x=b[g.a],y=b[g.b-1],same=x.offsetTop===y.offsetTop,cx=same?(x.offsetLeft+y.offsetLeft+y.offsetWidth)/2:x.offsetLeft+x.offsetWidth/2;if(same)h+='<path d="M'+x.offsetLeft+' '+(x.offsetTop-3)+'H'+(y.offsetLeft+y.offsetWidth)+'" stroke="'+c+'" stroke-width="3"/>';arc(cx,x.offsetTop-3,g.w)}});
 svg.innerHTML=h}
// ---------- moving around ----------
function defFocus(){var P=passes[steps[st.i].p];st.focus=s0(P)}
function s0(P){return P.from===0?P.n-1:P.from}
function go(i,quiet){var old=steps[st.i];st.i=Math.max(0,Math.min(steps.length-1,i));var s=steps[st.i];if(!old||old.p!==s.p)defFocus();draw(quiet?0:1)}
function find(fn,from){for(var i=from;i<steps.length;i++)if(fn(steps[i]))return i;return-1}
function back(fn,from){for(var i=from;i>=0;i--)if(fn(steps[i]))return i;return-1}
var BIG=/^(match|route|work)$/;
function nextLayer(){var s=steps[st.i],j;if(s.l==null){j=find(function(y){return y.l===0},st.i);return go(j<0?steps.length-1:j)}if(s.l+1>=st.m.L)return go(find(function(y){return y.l==null},st.i));j=find(function(y){return y.p===s.p&&y.l===s.l+1&&y.k===s.k},st.i);if(j<0)j=find(function(y){return y.p===s.p&&y.l===s.l+1&&BIG.test(y.k)},st.i);go(j)}
function prevLayer(){var s=steps[st.i],j;if(s.l==null){j=back(function(y){return y.l===st.m.L-1&&BIG.test(y.k)},st.i);return go(j<0?0:j)}if(s.l===0)return go(back(function(y){return y.l==null},st.i));j=back(function(y){return y.p===s.p&&y.l===s.l-1&&y.k===s.k},st.i);if(j<0)j=back(function(y){return y.p===s.p&&y.l===s.l-1&&BIG.test(y.k)},st.i);go(j)}
var TOK=/^(predict|check|done)$/;
function nextToken(){var i=find(function(y){return TOK.test(y.k)},st.i+1);go(i<0?steps.length-1:i)}
function prevToken(){var i=back(function(y){return TOK.test(y.k)},st.i-1);go(i<0?0:i)}
function toLayer(l){var s=steps[st.i],j=s.l!=null?find(function(y){return y.p===s.p&&y.l===l&&y.k===s.k},0):-1;go(j<0?firstOf(s.p,l):j)}
function jump(l){var p=steps[st.i].p,j=find(function(y){return y.p===p&&y.l===l&&BIG.test(y.k)},0);if(j>=0)go(j)}
function stop(){if(timer){clearInterval(timer);timer=null}D.pl.textContent='▶ Play';D.pl.setAttribute('aria-pressed','false');D.live.setAttribute('aria-live','polite')}
function play(){if(timer)return stop();if(st.i>=steps.length-1)go(0);D.pl.textContent='⏸ Pause';D.pl.setAttribute('aria-pressed','true');D.live.setAttribute('aria-live','off');timer=setInterval(function(){if(!root.isConnected||!root.offsetParent||st.i>=steps.length-1)return stop();var k=st.every;k==='s'?go(st.i+1):k==='l'?nextLayer():nextToken()},st.speed)}
// ---------- your own design ----------
var KNOBS=[['a1','Attention',[['f','Full'],['w','Sliding window'],['b','Chunked'],['s','Sparse'],['l','Linear'],['c','CSA (4 to 1)'],['h','HCA (128 to 1)'],['m','State space']]],['a2','Every 4th layer',[['f','Full'],['w','Sliding window'],['b','Chunked'],['s','Sparse'],['l','Linear'],['c','CSA (4 to 1)'],['h','HCA (128 to 1)'],['m','State space']]],['kv','KV cache',[['n','MHA'],['g','GQA'],['m','MLA']]],['t','FFN',[['p','Dense FFN'],['e','MoE'],['on','MoE with a shared expert'],['H','MoE, hash routing'],['lat','Latent MoE']]],['E','Experts',[[8,8],[64,64],[128,128],[288,288],[512,512]]],['K','Experts per token',[[1,1],[2,2],[4,4],[8,8],[16,16]]],['p','Positional encoding',[['r','RoPE'],['y','RoPE scaling'],['n','NoPE']]],['ln','Residual streams',[[1,'1'],[4,'4 (hyper-connections)']]],['g','Speculative decoding',[['','None'],['mtp','MTP'],['draft','Draft model'],['block','Block drafting'],['copy','Prompt lookup']]],['bits','Precision',[[16,'16-bit'],[8,'8-bit'],[4,'4-bit'],[2,'2-bit']]],['L','Layers',[[4,4],[12,12],[32,32],[64,64]]]];
function rep(c,n){return Array(n+1).join(c)}
function apply(base){var m={},k,o=st.ov;for(k in base)m[k]=base[k];if(!Object.keys(o).length)return m;m.custom=1;m.n='your own design';m.noSize=o.a1||o.a2||o.kv||o.L!=null?0:base.noSize||0;
 if(!m.H){m.H=32;m.KV=8;m.hd=64}
 if(o.L!=null){var L=+o.L;m.share=m.kvs=m.kvsrc=m.cand=null;['a','t','p'].forEach(function(x){var s=m[x];while(s.length<L)s+=base[x];m[x]=s.slice(0,L)});m.L=L}
 var arr=function(s){return s.split('')};
 if(o.a1||o.a2){var old=arr(m.a),pure=o.a1||old.filter(function(x){return x!=='-'})[0]||'f',A=[];for(var i=0;i<m.L;i++)A[i]=o.a2&&i%4===3?o.a2:o.a1?o.a1:old[i]==='-'?pure:old[i];m.a=A.join('');if(m.a!==base.a)m.share=m.kvs=m.kvsrc=m.cand=null;if(m.one){m.one=0;if(m.E||m.ff)m.t=rep(m.E?'e':'p',m.L)}}
 if(o.t){var tc=o.t==='p'?'p':o.t==='H'?'H':'e';if(m.t.replace(/-/g,'')==='')m.t=rep('-',m.L),m.one=0;m.t=m.one?m.t.replace(/[peH]/g,tc):rep(tc,m.L);if(tc==='p'){m.E=m.K=m.ebits=0;m.ff=m.ff||m.d*4}else{m.E=m.E||128;m.K=m.K||8;if(o.t!=='H')m.on=o.t==='on'?1:0;if(o.t==='lat')m.lat=m.lat||Math.round(m.d/4);else m.lat=0;m.ef=m.ef||m.d}}
 if(o.E&&m.E){m.E=+o.E;m.grp=0}if(o.t)m.grp=m.sc=0;if(o.K&&m.E)m.K=+o.K;if(m.E)m.K=Math.min(m.K,m.E);
 m.p=arr(m.a).map(function(x,i){return'lm-'.indexOf(x)>=0?'-':o.p||(m.p[i]&&m.p[i]!=='-'?m.p[i]:'r')}).join('');
 if(o.kv==='m'){m.mla=576;m.mlaRaw=m.H*320}else if(o.kv){m.mla=0;m.KV=o.kv==='n'?m.H:Math.max(1,Math.round(m.H/8));m.KVg=0}
 if(/[sc]/.test(m.a))m.idx=m.idx||128;else m.idx=0;m.win=m.win||(/[ch]/.test(m.a)?128:1024);m.blk=m.blk||8192;m.top=m.top||2048;m.sum=m.sum||m.H*16384;
 if(o.kv){m.kvl=0;m.kvs=m.kvsrc=0}if(!m.kvl)m.sw=0;if(o.a1==='c'||o.a2==='c')m.cr=4;if(/[ch]/.test(m.a)&&!m.kvl)m.noSize=1;
 if(o.ln){m.lanes=+o.ln;m.ares=0}if(m.lanes<2)m.gres=m.wres=0;if(o.g!=null){m.guess=o.g;m.mtp=o.g==='mtp'?m.mtp||1:o.g===base.guess?m.mtp:0;if(o.g!==(base.guess||(base.mtp?'mtp':'')))m.mtpd=0}if(o.bits){m.bits=+o.bits;m.ebits=0}return m}
function knobs(){D.knobs.innerHTML=KNOBS.map(function(k){return'<label>'+k[1]+'<select data-k="'+k[0]+'"><option value="~">Same as the model</option>'+k[2].map(function(v){return'<option value="'+v[0]+'">'+v[1]+'</option>'}).join('')+'</select></label>'}).join('')+'<button class="rs">Reset the design</button>'}
function foc(q){var x=D.pipe.querySelector(q)||root;x.focus({preventScroll:true})}
function empty(){stop();cache={};steps=[];passes=[];D.pipe.innerHTML='';D.lpop.hidden=true;st.m=null;root.classList.add('empty');D.md.value=''}
function dim(){var E=!!st.m.E;['E','K'].forEach(function(k){var x=D.knobs.querySelector('[data-k="'+k+'"]');x.disabled=!E})}
function load(n,keep){var b=MODELS.filter(function(m){return m.n===n})[0];if(!b)return empty();stop();root.classList.remove('empty');if(!keep){st.ov={};st.half=false;knobs()}st.base=b;st.m=apply(b);KN.c='CSA ('+(st.m.cr||4)+' to 1)';D.lpop.hidden=true;dim();st.i=0;st.head=-1;build();defFocus();map();draw()}
function restart(){stop();if(!st.m)return;st.i=0;st.head=-1;build();defFocus();draw()}
function make(){
 root=document.createElement('div');root.className='sim empty';root.tabIndex=-1;
 var mk=['Prompt','Tokenize','Embed','Layers','Predict next token'].map(function(x){return'<div class="rw fut"><b>'+x+'</b></div>'}).join('<div class="cn"><span></span></div>');
 root.innerHTML='<div class="sbar"><label>Model <select class="md"></select></label><label>Text <select class="exs0">'+EX.map(function(e,i){return'<option value="'+i+'">'+esc(e.s.length>44?e.s.slice(0,43)+'…':e.s)+'</option>'}).join('')+'<option value="'+EX.length+'">Type your own…</option></select></label><label class="ownl" hidden>Your text <input class="own" maxlength="240" placeholder="Type a sentence"></label></div><p class="toy msg"></p>'+
 '<div class="mock" aria-hidden="true"><div class="pipe">'+mk+'</div></div><div class="ask0"><p><b>Pick a model to start</b></p><p>Then you can follow the text through it, step by step.</p></div>'+
 '<div class="full"><details class="kn ab"><summary class="sum"></summary><div class="about"></div></details><details class="kn"><summary>Change the design</summary><div class="knobs"></div></details>'+
 '<div class="bar"><div class="sctl"><button class="rs0">↺ Start over</button><span class="pair"><button class="bk">◀ Step</button><button class="nx pri">Step ▶</button></span><span class="pair"><button class="lb">◀ Layer</button><button class="nl">Layer ▶</button></span><span class="pair"><button class="tb">◀ Token</button><button class="nt">Token ▶</button></span><div class="play"><button class="pl" aria-pressed="false">▶ Play</button><button class="pm" aria-label="Play settings" aria-expanded="false">▾</button><div class="pmenu" hidden><fieldset><legend>Stop at every</legend><label><input type="radio" name="every" value="s" checked> step</label><label><input type="radio" name="every" value="l"> layer</label><label><input type="radio" name="every" value="t"> token</label></fieldset><fieldset><legend>Speed</legend><label><input type="radio" name="speed" value="2600"> Slow</label><label><input type="radio" name="speed" value="1400" checked> Normal</label><label><input type="radio" name="speed" value="450"> Fast</label></fieldset></div></div><span class="stepn"></span></div><nav class="crs" aria-label="Where you are"><div class="cr cra"></div><div class="cr crb"></div></nav><div class="mp" tabindex="0" role="slider" aria-label="Layer" aria-valuemin="1"></div><div class="k key"></div><div class="lpop" role="dialog" aria-label="Choose a layer" hidden></div></div>'+
 '<div class="vh live" aria-live="polite"></div><div class="keyp"><b>Number squares</b><div class="nkey"><span class="ng"></span><span class="nl2"><b>Below 0</b><b>0</b><b>Above 0</b></span><p class="toy">Point at or tap a square to see its number.</p></div></div><div class="sgrid"><div class="pipe main"></div><div class="sside"><section class="keyd"><h4>Number squares</h4><div class="nkey"><span class="ng"></span><span class="nl2"><b>Below 0</b><b>0</b><b>Above 0</b></span><p class="toy">Point at or tap a square to see its number.</p></div></section><section><h4>Best next token so far</h4><div class="best"></div></section><section><h4>KV cache size</h4><p class="mv"><b class="memv"></b> for <span class="memn"></span></p><input type="range" class="memr" min="14" max="40" value="32" aria-label="Text length"><p class="toy memt"></p></section></div></div>'+
 '<p class="note">The parts, sizes and layer order come from the model\'s settings. The words, scores and picks are made up, to show how it works.</p></div>';
 ['best','memv','memn','memt','knobs','bk','nx','nl','nt','lb','tb','rs0','pl','bar','live','about','sum','msg','cra','crb','stepn','lpop'].forEach(function(c){D[c]=q('.'+c)});D.map=q('.mp');D.key=q('.key');D.pipe=q('.pipe.main');D.md=q('.md');D.side=q('.sside');
 D.about=q('.about');D.sum=q('.sum');
 [['nx',function(){go(st.i+1)}],['bk',function(){go(st.i-1)}],['nl',nextLayer],['lb',prevLayer],['nt',nextToken],['tb',prevToken],['rs0',function(){st.head=-1;if(st.half){st.half=false;cache={}}go(0)}]].forEach(function(x){D[x[0]].onclick=function(){stop();x[1]()}});D.pl.onclick=play;D.pm=q('.pm');D.pmenu=q('.pmenu');
 function menu(on){D.pmenu.hidden=!on;D.pm.setAttribute('aria-expanded',on)}
 D.pm.onclick=function(){menu(D.pmenu.hidden);if(!D.pmenu.hidden)D.pmenu.querySelector('input:checked').focus()};
 D.pmenu.onchange=function(e){st[e.target.name]=e.target.name==='speed'?+e.target.value:e.target.value;if(timer){stop();play()}};
 document.addEventListener('click',function(e){if(!D.pmenu.hidden&&!e.target.closest('.play'))menu(false)});
 q('.play').addEventListener('keydown',function(e){if(e.key==='Escape'&&!D.pmenu.hidden){menu(false);D.pm.focus()}});
 q('.memr').oninput=function(e){st.len=+e.target.value;mem()};
 D.md.onchange=function(){load(D.md.value)};
 q('.exs0').onchange=function(e){st.ex=+e.target.value;q('.ownl').hidden=st.ex<EX.length;restart();if(st.ex>=EX.length)q('.own').focus()};
 q('.own').oninput=function(e){st.own=e.target.value;restart()};
 root.addEventListener('mousedown',function(e){if(e.target.dataset&&e.target.dataset.sel)stop()});addEventListener('scroll',stick,{passive:true});
 root.addEventListener('change',function(e){var k=e.target.dataset&&e.target.dataset.k,x=e.target.dataset&&e.target.dataset.sel,v=e.target.value;if(x){stop();if(x==='round')go(v==='end'?steps.length-1:find(function(y){return y.p===+v},0));return}if(k){if(e.target.value==='~')delete st.ov[k];else st.ov[k]=e.target.value;load(D.md.value,1)}if(e.target.classList.contains('half')){st.half=e.target.checked;cache={};draw();foc('.half')}});
 document.addEventListener('click',function(e){if(st.m&&!D.lpop.hidden&&e.isTrusted&&!e.target.closest('.lpop,.lbtn'))lshow(false)});
 root.addEventListener('click',function(e){var t=e.target,x;if(t.closest('.lbtn')){lshow(D.lpop.hidden);return}if(t.closest('.lpx')){lshow(false);D.cra.querySelector('.lbtn').focus();return}if((x=t.closest('[data-tl]'))){stop();D.lpop.hidden=true;toLayer(+x.dataset.tl);D.cra.querySelector('.lbtn').focus({preventScroll:true});return}if((x=t.closest('button[data-i]'))){st.focus=+x.dataset.i;draw();foc('[data-i="'+x.dataset.i+'"]')}else if((x=t.closest('i[data-l]'))){stop();jump(+x.dataset.l)}else if((x=t.closest('[data-h]'))){st.head=+x.dataset.h;draw();foc('[data-h="'+x.dataset.h+'"]')}else if((x=t.closest('[data-s]'))){stop();go(+x.dataset.s);foc('.cur')}else if(t.closest('.rs'))load(D.md.value)});
 D.lpop.addEventListener('focusout',function(e){if(e.relatedTarget&&!D.lpop.contains(e.relatedTarget)&&!e.relatedTarget.closest('.lbtn'))lshow(false)});
 D.map.addEventListener('keydown',function(e){var d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(!d||!st.m)return;e.preventDefault();e.stopPropagation();stop();d>0?nextLayer():prevLayer()});
 root.addEventListener('keydown',function(e){if(st.m&&!D.lpop.hidden&&D.lpop.contains(e.target)){if(e.key==='Escape'){lshow(false);D.cra.querySelector('.lbtn').focus()}var d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){var b=[].slice.call(D.lpop.querySelectorAll('[data-tl]')),n=b[b.indexOf(e.target)+d];if(n)n.focus();e.preventDefault()}return}if(!st.m||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowRight'){stop();go(st.i+1);e.preventDefault()}if(e.key==='ArrowLeft'){stop();go(st.i-1);e.preventDefault()}});
 var tip=document.createElement('div');tip.className='ntip';tip.hidden=true;root.appendChild(tip);
 function showTip(e){var c=e.target.closest&&e.target.closest('.cells i[data-v]');if(!c){tip.hidden=true;return}var p=c.parentNode,k=[].indexOf.call(p.children,c)+1,b=c.getBoundingClientRect();tip.textContent=(p.dataset.ln?'Stream '+p.dataset.ln+', n':'N')+'umber '+k+': '+c.dataset.v;tip.hidden=false;var w=tip.offsetWidth;tip.style.left=Math.max(6,Math.min(innerWidth-w-6,b.left+b.width/2-w/2))+'px';tip.style.top=(b.top-tip.offsetHeight-6)+'px'}
 root.addEventListener('pointerover',showTip);root.addEventListener('pointerdown',showTip);root.addEventListener('pointerleave',function(){tip.hidden=true});addEventListener('scroll',function(){tip.hidden=true},{passive:true});
 var rw0=innerWidth;addEventListener('resize',function(){if(innerWidth===rw0){fit();return}rw0=innerWidth;if(root.offsetParent&&st.m)draw()})}
function snap(){return{n:st.m?st.base.n:'',ov:st.ov,ex:st.ex,own:st.own,i:st.i,focus:st.focus,head:st.head,half:st.half}}
function put(v){if(!MODELS.some(function(m){return m.n===v.n}))return;D.md.value=v.n;st.ex=v.ex;st.own=v.own;q('.exs0').value=v.ex;q('.own').value=v.own;q('.ownl').hidden=v.ex<EX.length;load(v.n);st.half=v.half;st.ov=v.ov;for(var k in v.ov){var x=D.knobs.querySelector('[data-k="'+k+'"]');if(x)x.value=v.ov[k]}load(v.n,1);st.i=Math.min(v.i,steps.length-1);st.focus=v.focus;st.head=v.head;draw();if(st.i>0)seat(1,1)}
function mount(slot,first){if(!root){make();slot.appendChild(root);var g={};MODELS.forEach(function(m){(g[m.fam]=g[m.fam]||[]).push(m.n)});D.md.innerHTML='<option value="">Pick a model</option>'+Object.keys(g).map(function(f){return'<optgroup label="'+(FAMN[f]||f)+'">'+g[f].map(function(n){return'<option>'+n+'</option>'}).join('')+'</optgroup>'}).join('');load(first);D.md.value=first}
 else if(first&&D.md.value!==first){D.md.value=first;load(first)}
 else if(st.m&&st.i>0)seat(1,1)}
var FAMN=@@FAMN@@;
return{mount:mount,snap:snap,put:put,stop:function(){if(root)stop()},_:{steps:function(){return steps},passes:function(){return passes},go:function(i){go(i,1)},nav:function(i){go(i)},io:function(){return io(steps[st.i])},set:function(o){st.ov=o;load(D.md.value,1)},st:st}}
})();
