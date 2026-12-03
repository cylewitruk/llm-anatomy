(function(){
'use strict';
var V=window.VIZ,svg=V.svg,tx=V.tx,bx=V.bx,cap=V.cap,R=V.R,P='#534ab7',GR='#0f6e56',RD='#993c1d',MU='#57606a',LN='#8a929c',OFF='#c3c8cf',KEEP='#cfcaf3';
var phone=matchMedia('(max-width:820px)');
function gone(x,y,w,h){return'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="6" fill="#f3f4f6" stroke="'+OFF+'" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M'+(x+5)+' '+(y+5)+'L'+(x+w-5)+' '+(y+h-5)+'M'+(x+w-5)+' '+(y+5)+'L'+(x+5)+' '+(y+h-5)+'" stroke="'+OFF+'" stroke-width="2"/>'}
function low(s,n){return s.map(function(x,e){return[x,e]}).sort(function(a,b){return a[0]-b[0]||a[1]-b[1]}).slice(0,n).map(function(y){return y[1]})}
function list(a){a=a.map(function(e){return e+1}).sort(function(x,y){return x-y});return a.length<2?''+a[0]:a.slice(0,-1).join(', ')+' and '+a[a.length-1]}
// ---------- what to remove ----------
var RW=8,CL=12,WT=[];for(var r=0;r<RW;r++){WT[r]=[];for(var c=0;c<CL;c++)WT[r][c]=(R(r,c,21)*2-1)*(.35+.65*R(c,4,22))}
function cell(x,y,s,v){return'<rect x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" rx="3" fill="'+(v<0?'rgba(24,95,165,':'rgba(153,60,29,')+(.08+.9*Math.abs(v)).toFixed(2)+')" stroke="rgba(0,0,0,.12)"/>'}
// A grid of numbers with two lines of text, beside it or below it
function grid(h,a,b,label){return phone.matches?svg(286,186,h,label)+'<p class="vh2">'+a+'</p>'+cap(b):svg(560,188,h+tx(305,60,a,{a:'start',b:1})+tx(305,82,b,{a:'start',f:MU}),label)}
function weights(n){var all=[],h='',s=22;WT.forEach(function(q,r){q.forEach(function(v,c){all.push(Math.abs(v))})});var out=low(all,n*8),set={};out.forEach(function(i){set[i]=1});
 WT.forEach(function(q,r){q.forEach(function(v,c){var x=10+c*s,y=8+r*s;h+=set[r*CL+c]?'<rect x="'+x+'" y="'+y+'" width="'+(s-3)+'" height="'+(s-3)+'" rx="3" fill="#fff" stroke="#e3e6ea"/>'+tx(x+9.5,y+14,'0',{s:11,f:MU}):cell(x,y,s-3,v)})});
 return grid(h,'Still 8 rows and 12 columns',n*8+' of 96 weights are now 0',n*8+' of 96 weights set to zero')+cap('Stronger color means a bigger weight, above or below zero. The weakest are set to 0.')}
function neurons(n){var sc=[],h='',s=22,x=10,c;for(c=0;c<CL;c++){sc[c]=0;for(var r=0;r<RW;r++)sc[c]+=Math.abs(WT[r][c])}var out=low(sc,n);
 for(c=0;c<CL;c++){if(out.indexOf(c)>=0)continue;for(r=0;r<RW;r++)h+=cell(x,8+r*s,s-3,WT[r][c]);x+=s}
 return grid(h,n?'Now 8 rows and '+(CL-n)+' columns':'8 rows and 12 columns',n?'The weakest '+(n>1?n+' columns are':'column is')+' gone':'Nothing removed yet',(CL-n)+' of 12 columns left')+cap('Each column is one neuron. The grid really gets smaller.')}
function layers(n){var N=24,k=2*n,a=N-1-k,h='',w=phone.matches?21:24,per=phone.matches?12:24;for(var i=0;i<N;i++){var x=4+i%per*(w+3),y=22+Math.floor(i/per)*60;h+=i>=a&&i<N-1?gone(x,y,w,52):bx(x,y,w,52,{f:KEEP,s:P,r:5})}
 var wd=8+per*(w+3),ht=phone.matches?152:94;return svg(wd,ht,tx(4,15,'First layer',{a:'start',s:12,f:MU})+tx(wd-6,phone.matches?ht-1:15,'Last layer',{a:'end',s:12,f:MU})+h,k+' of 24 layers removed')+cap(k?'Layers '+(a+1)+(k>2?' to ':' and ')+(N-1)+' are removed, and '+(N-k)+' are left. The very last layer does a lot, so it stays.':'24 layers. Nothing removed yet.')}
// ---------- which experts: twelve made-up experts ----------
var NE=12,USE=[9,14,11,13,12,3,10,7,5,2,8,6],ADD=[.36,.38,.17,.2,.4,.71,.24,.28,.37,.58,.31,.33],TEAM=[[2,3,.95],[4,5,.6],[6,7,.95],[8,9,.6],[10,11,.9]];
var F=[];for(var a=0;a<NE;a++){F[a]=[];for(var b=0;b<NE;b++)F[a][b]=a===b?ADD[a]*ADD[a]:0}TEAM.forEach(function(t){F[t[0]][t[1]]=F[t[1]][t[0]]=t[2]*ADD[t[0]]*ADD[t[1]]});
function cost(s){var q=0;s.forEach(function(i){s.forEach(function(j){q+=F[i][j]})});return q}
// Tries every group, so the answer is exact.
function hopeSet(n){var best=null,bc=Infinity;(function go(at,s){if(s.length===n){var q=cost(s);if(q<bc-1e-9){bc=q;best=s.slice()}return}for(var i=at;i<NE;i++){s.push(i);go(i+1,s);s.pop()}})(0,[]);return best}
var memo={};function removed(kind,n){var k=kind+n;return memo[k]=memo[k]||(kind==='freq'?low(USE,n):kind==='hope'?hopeSet(n):low(ADD,n))}
function mark(x,y,w,frac,col,off){return'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="7" rx="2" fill="#e9edf2"/><rect x="'+x+'" y="'+y+'" width="'+Math.max(2,w*frac).toFixed(1)+'" height="7" rx="2" fill="'+(off?OFF:col)+'"/>'}
function which(kind,n){var out=removed(kind,n),reap=removed('reap',n),h='',sm=phone.matches,per=sm?4:6,rows=NE/per,gp=sm?14:24,W=sm?58:88,H=64,G=16,X=function(e){return 6+e%per*(W+gp)},Y=function(e){return 6+Math.floor(e/per)*(H+G)},has=function(e){return out.indexOf(e)>=0},to={},e;
 if(kind==='hope')TEAM.forEach(function(t){var both=has(t[0])&&has(t[1]);h+='<path d="M'+(X(t[0])+W)+' '+(Y(t[0])+H/2)+'h'+gp+'" stroke="'+(both?RD:has(t[0])||has(t[1])?OFF:GR)+'" stroke-width="'+(5+16*F[t[0]][t[1]]).toFixed(1)+'"'+(both?' stroke-dasharray="4 3"':'')+'/>'});
 if(kind==='ream')(function(){var left=out.slice();low(ADD,NE).reverse().forEach(function(k){if(has(k)||!left.length)return;to[k]=left.sort(function(a,b){return Math.abs(a-k)-Math.abs(b-k)}).splice(0,3)})})();
 for(e=0;e<NE;e++){var x=X(e),y=Y(e),jn=to[e];
  if(has(e)){h+=gone(x,y,W,H)+'<rect x="'+(x+W/2-20)+'" y="'+(y+18)+'" width="40" height="26" rx="5" fill="#f3f4f6"/>'+tx(x+W/2,y+36,e+1,{b:1,s:15,f:MU});continue}
  h+=bx(x,y,W,H,{f:jn?'#e1f5ee':'#fff',s:jn?GR:P,w:jn?2.5:1.5});
  if(jn){var nm=[e].concat(jn).map(function(q){return q+1}),two=sm&&nm.length>2;h+=tx(x+W/2,y+28,two?nm.slice(0,2).join('+'):nm.join('+'),{b:1,s:sm?13:15})+(two?tx(x+W/2,y+48,'+'+nm.slice(2).join('+'),{b:1,s:13}):tx(x+W/2,y+48,sm?'blend':'one blend',{s:12,f:MU}))}
  else h+=tx(x+W/2,y+22,e+1,{b:1,s:15})+(kind==='freq'||kind==='reap'?mark(x+9,y+32,W-18,USE[e]/14,'#185fa5',kind==='reap'):'')+mark(x+9,y+46,W-18,ADD[e]/.71,P,kind==='freq')}
 var only=function(a,b){return a.filter(function(x){return b.indexOf(x)<0})},c='Nothing removed yet.';
 if(n&&kind==='freq')c='Removed: '+list(out)+'. '+(has(5)?'Expert 6 is gone, though it adds more than any other when it\'s picked.':'It\'s picked least often.');
 if(n&&kind==='reap')c='Removed: '+list(out)+'. '+(n>1?'They add the least when they\'re picked. Being picked often doesn\'t save 3 and 4.':'It adds the least when it\'s picked. Being picked often doesn\'t save it.');
 if(n&&kind==='hope')c='Removed: '+list(out)+'. '+(only(out,reap).length?'Unlike REAP, it keeps '+list(only(reap,out))+' and removes '+list(only(out,reap))+'. Counting the pairs, the cost is '+cost(out).toFixed(2)+' instead of '+cost(reap).toFixed(2)+'.':'The same as REAP. There are no pairs to break yet.');
 if(n&&kind==='ream')c=list(out)+(n>1?' are':' is')+' no longer separate. Up to three are blended into each of the most important experts. Here, similar ones have nearby numbers. Real groups can be bigger.';
 var k={freq:[['#185fa5','Top bar: how often it\'s picked'],[OFF,'Bottom bar: how much it adds when picked']],reap:[[OFF,'Top bar: how often it\'s picked'],[P,'Bottom bar: how much it adds when picked']],hope:[[P,'How much it adds when picked'],[GR,'Works as a pair (thicker is stronger)'],[RD,'Both removed']],ream:[[P,'How much it adds when picked'],[GR,'Combined']]}[kind];
 return svg(per*(W+gp)+12-gp,12+rows*H+(rows-1)*G,h,ADD.map(function(v,i){return'Expert '+(i+1)+': picked '+USE[i]+' times, adds '+v+(has(i)?', removed':'')}).join('. '))+'<p class="vcap pkey">'+k.map(function(q){return'<span><i style="background:'+q[0]+'"></i>'+q[1]+'</span>'}).join('')+'</p>'+cap(c+' Made-up numbers.')}
function pool(n){var h='',E=24,k=2*n,per=phone.matches?6:12,out=low(USE.concat(ADD.map(function(x){return x*20+1})),k),s=44;for(var e=0;e<E;e++){var x=6+e%per*(s+5),y=6+Math.floor(e/per)*(s+5);h+=out.indexOf(e)>=0?gone(x,y,s,s):bx(x,y,s,s,{f:KEEP,s:P})+tx(x+s/2,y+s/2+5,e+1,{s:13})}
 return svg(6+per*(s+5),6+E/per*(s+5),h,k+' of 24 experts removed')+'<div class="vbars"><div class="me"><b>Memory for experts</b><span><i style="width:'+(100*(E-k)/E)+'%"></i></span><em>'+Math.round(100*(E-k)/E)+'%</em></div><div class="me"><b>Work per token</b><span><i style="width:100%"></i></span><em>100%</em></div></div>'+cap('A token uses 4 experts, however many are left. So memory goes down, but the work stays the same.')}
// ---------- example texts: a small made-up layer, really calculated ----------
var LY=null;
function layer(){if(LY)return LY;var E=24,K=4,D=8,Z=262,aff=[],dir=[],size=[],e,t,d;
 function N(a,b,c){return(R(a+Z,b,c)+R(a+Z,b,c+101)+R(a+Z,b,c+202)-1.5)*1.6}
 for(e=0;e<E;e++){aff[e]=[];for(t=0;t<8;t++)aff[e][t]=1.5*N(e,t,1);var v=[],n=0;for(d=0;d<D;d++){v[d]=N(e,d,2);n+=v[d]*v[d]}n=Math.sqrt(n);dir[e]=v.map(function(x){return x/n});size[e]=.5+1.6*Math.pow(R(e+Z,5,3),1.5)}
 function tok(kind,i){var tp=(kind?4:0)+Math.floor(R(i,kind?2:1,6)*4),id=i+(kind?5000:0),s=[],k=[];for(var e=0;e<E;e++)s[e]=aff[e][tp]+.55*N(id,e,5);for(var d=0;d<D;d++)k[d]=N(id,d,6);return{s:s,k:k}}
 function out(e,x){var o=[];for(var d=0;d<D;d++)o[d]=size[e]*(dir[e][d]+.22*x.k[(d+e)%D]);return o}
 function run(x,keep){var l=[];for(var e=0;e<E;e++)if(!keep||keep[e])l.push([e,x.s[e]]);l.sort(function(a,b){return b[1]-a[1]});l=l.slice(0,K);var m=l[0][1],z=l.map(function(y){return Math.exp(y[1]-m)}),q=z.reduce(function(a,b){return a+b},0),h=[];for(var d=0;d<D;d++)h[d]=0;l.forEach(function(y,i){var g=z[i]/q,o=out(y[0],x),n=0;for(var d=0;d<D;d++){h[d]+=g*o[d];n+=o[d]*o[d]}y[2]=g*Math.sqrt(n)});return{l:l,h:h}}
 var cal=[[],[]],test=[[],[]];for(var i=0;i<300;i++)[0,1].forEach(function(k){cal[k].push(tok(k,i));test[k].push(tok(k,i+1000))});
 function score(set){var c=[],s=[];for(var e=0;e<E;e++)c[e]=s[e]=0;set.forEach(function(x){run(x).l.forEach(function(y){c[y[0]]++;s[y[0]]+=y[2]})});return s.map(function(x,e){return c[e]?x/c[e]:0})}
 var full=test.map(function(T){return T.map(function(x){return run(x).h})});
 return LY={S:[score(cal[0]),score(cal[1]),score(cal[0].slice(0,150).concat(cal[1].slice(0,150)))],
  off:function(P,k){var keep=[],s=0,q=0;for(var e=0;e<E;e++)keep[e]=P.indexOf(e)<0;test[k].forEach(function(x,i){var b=run(x,keep).h;full[k][i].forEach(function(v,d){s+=(v-b[d])*(v-b[d]);q+=v*v})});return Math.sqrt(s/q)}}}
function examples(n){var L=layer(),k=2*n;
 return'<div class="pex">'+['Only code','Only chat','Half code, half chat'].map(function(t,i){var out=low(L.S[i],k);return'<div><b>'+t+'</b>'+['Code','Chat'].map(function(q,j){var v=k?L.off(out,j):0;return'<div class="vb1"><span class="pl">'+q+'</span><span><i style="width:'+Math.min(100,100*v).toFixed(0)+'%;background:'+(v>.5?RD:v>.25?'#d8884f':'#1d9e75')+'"></i></span><em>'+Math.round(100*v)+'%</em></div>'}).join('')+'</div>'}).join('')+'</div>'+cap((k?'After removing '+k+' of 24 experts with REAP. ':'Nothing removed yet. ')+'Each box used different example texts. The bars show how far off the layer\'s output is for new text of each kind. Shorter is better. Worked out on a small made-up layer.')}
var K={weights:weights,neurons:neurons,layers:layers,pool:pool,examples:examples};
V.add('pruning',4,function(kind,n){return K[kind]?K[kind](n):which(kind,n)},[0,6,'Remove',function(n){return n?Math.round(100*n/12)+'%':'Nothing'}]);
// ---------- specializing: a small made-up model, really trained ----------
var O=8,I=12,STEPS=20,TR=null;
function trained(){if(TR)return TR;var W0=[],Wn=[],r,c;
 function N(a,b,q){return(R(a+97,b,q)+R(a+97,b,q+101)+R(a+97,b,q+202)-1.5)*1.63}
 for(r=0;r<O;r++){W0[r]=[];Wn[r]=[];for(c=0;c<I;c++){W0[r][c]=.6*N(r,c,31);var d=.05*N(r,c,32);for(var k=0;k<2;k++)d+=[.6,.5][k]*N(r,k,33)*N(c,k,34);Wn[r][c]=W0[r][c]+d}}
 function x(i,old){var v=[];for(var c=0;c<I;c++)v[c]=N(i+(old?9000:0),c,35)*(old?1:c<6?1.1:.12);return v}
 function mul(W,v){return W.map(function(q){return q.reduce(function(s,w,c){return s+w*v[c]},0)})}
 function set(from,n,old,W){var o=[];for(var i=0;i<n;i++){var v=x(from+i,old);o.push([v,mul(W,v)])}return o}
 function off(W,S){var a=0,b=0;S.forEach(function(e){mul(W,e[0]).forEach(function(y,r){a+=(y-e[1][r])*(y-e[1][r]);b+=e[1][r]*e[1][r]})});return Math.sqrt(a/b)}
 function grad(W,S){var G=W.map(function(q){return q.map(function(){return 0})});S.forEach(function(e){mul(W,e[0]).forEach(function(y,r){var d=(y-e[1][r])/S.length;for(var c=0;c<I;c++)G[r][c]+=d*e[0][c]})});return G}
 var nw=set(0,40,0,Wn),old=set(0,40,1,W0),nt=set(500,60,0,Wn),ot=set(500,60,1,W0);
 function round(W){return W.map(function(q){var m=Math.max.apply(null,q.map(Math.abs));return q.map(function(w){return Math.round(w/m*7)/7*m})})}
 function run(B,S,rank){var W=B,L,U,out=[],r,k,c;if(rank){L=[];U=[];for(r=0;r<O;r++){L[r]=[];for(k=0;k<rank;k++)L[r][k]=0}for(k=0;k<rank;k++){U[k]=[];for(c=0;c<I;c++)U[k][c]=.35*N(k,c,40)}}
  for(var t=0;t<=STEPS;t++){out.push({W:W,L:L,U:U,n:off(W,nt),o:off(W,ot)});var G=grad(W,S);
   if(!rank){W=W.map(function(q,r){return q.map(function(w,c){return w-.16*G[r][c]})});continue}
   var gl=L.map(function(q,r){return q.map(function(_,k){return G[r].reduce(function(s,g,c){return s+g*U[k][c]},0)})}),gu=U.map(function(q,k){return q.map(function(_,c){return G.reduce(function(s,g,r){return s+g[c]*L[r][k]},0)})});
   L=L.map(function(q,r){return q.map(function(v,k){return v-.22*gl[r][k]})});U=U.map(function(q,k){return q.map(function(v,c){return v-.22*gu[k][c]})});
   W=B.map(function(q,r){return q.map(function(w,c){return U.reduce(function(s,u,k){return s+L[r][k]*u[c]},w)})})}
  return out}
 return TR={W0:W0,W4:round(W0),full:run(W0,nw,0),lora:run(W0,nw,2),qlora:run(round(W0),nw,2),mix:run(W0,nw.concat(old),0)}}
function tiles(x,y,M,s,on){var h='';M.forEach(function(q,r){q.forEach(function(v,c){var a=Math.tanh(Math.abs(v)*1.2);h+='<rect x="'+(x+c*s)+'" y="'+(y+r*s)+'" width="'+(s-3)+'" height="'+(s-3)+'" rx="2.5" fill="'+(v<0?'rgba(24,95,165,':'rgba(153,60,29,')+(.05+.9*a).toFixed(2)+')" stroke="'+(on?P:'rgba(0,0,0,.12)')+'" stroke-width="'+(on?1.8:1)+'"/>'})});return h}
function offBars(q,both){return'<div class="voff">'+[['New subject',q.n],['Old skills',q.o]].slice(0,both?2:1).map(function(x){return'<div class="vb1"><span class="pl">'+x[0]+'</span><span><i style="width:'+Math.min(100,100*x[1]).toFixed(0)+'%;background:'+(x[1]>.35?RD:x[1]>.2?'#d8884f':'#1d9e75')+'"></i></span><em>'+Math.round(100*x[1])+'%</em></div>'}).join('')+'</div>'}
var HOW='Bars show how far off the model is on examples it never trained on. Shorter is better.';
function model(kind,t){var T=trained(),q=T[kind][t],sm=phone.matches,s=sm?19:21,h='',w,H;
 if(kind==='full'){w=I*s+8;H=O*s+26;h=tx(4,14,'All 96 weights are trained',{a:'start',s:12.5,f:MU})+tiles(4,22,q.W,s,true)}
 else{var bx0=4,ax=bx0+I*s+30,gy=22,base=kind==='qlora'?T.W4:T.W0;
  if(sm){w=(I+2)*s+22;H=2*O*s+58;h=tx(4,14,(kind==='qlora'?'Rounded':'Original')+' weights, not trained',{a:'start',s:12.5,f:MU})+tiles(4,gy,base,s)+tx(4,gy+O*s+22,'Adapter: 40 numbers, trained',{a:'start',s:12.5,f:P,b:1})+tiles(4,gy+O*s+32,q.L,s,true)+tiles(4+2*s+14,gy+O*s+32,q.U,s,true)}
  else{w=ax+2*s+14+I*s+8;H=O*s+26;h=tx(4,14,(kind==='qlora'?'Rounded':'Original')+' weights, not trained',{a:'start',s:12.5,f:MU})+tiles(bx0,gy,base,s)+tx(ax-17,gy+O*s/2+4,'+',{s:20,b:1})+tx(ax,14,'Adapter: 40 numbers, trained',{a:'start',s:12.5,f:P,b:1})+tiles(ax,gy,q.L,s,true)+tiles(ax+2*s+14,gy,q.U,s,true)}}
 var c={full:'After '+t+' training step'+(t===1?'':'s')+'. '+HOW,lora:'After '+t+' training step'+(t===1?'':'s')+'. '+HOW+' By the end, it learns almost as much as full fine-tuning. In real models the saving is far bigger. For a grid of 4,096 by 4,096, a typical adapter has less than 1% as many numbers.',qlora:'After '+t+' training step'+(t===1?'':'s')+'. '+HOW+' The rounded weights never change. Only the adapter does.'}[kind];
 return'<div style="max-width:'+(kind==='full'&&!sm?430:820)+'px">'+svg(w,H,h,c)+'</div>'+offBars(q)+cap(c)}
function forget(t){var T=trained();return'<div class="pex two2">'+[['Only new examples',T.full],['Old and new examples mixed',T.mix]].map(function(x){return'<div><b>'+x[0]+'</b>'+offBars(x[1][t],true)+'</div>'}).join('')+'</div>'+cap('After '+t+' training step'+(t===1?'':'s')+'. '+HOW+' Mixing keeps more of the old skills. In this tiny model, both jobs fight over the same few weights, so the new subject suffers. Real models have far more room.')}
function flow(a){return'<div class="wf">'+a.map(function(x,i){return(i?'<i aria-hidden="true"></i>':'')+'<div class="'+(x[2]||'')+'"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>'}).join('')+'</div>'}
function learn(a){return'<p class="lrn">'+a.map(function(x){return'<span class="'+(x[1]?'on':'')+'">'+x[0]+'</span>'}).join('')+'</p>'}
var ST={
 prompt:function(){return flow([['Prompt','&ldquo;Answer in one polite line. Example: &hellip; Where is my parcel?&rdquo;'],['Same model','Nothing changed','same'],['Answer','&ldquo;It should arrive tomorrow. Thank you for waiting!&rdquo;']])+cap('All the help is in the prompt.')},
 rag:function(){return flow([['Question','&ldquo;Can I return shoes after a month?&rdquo;'],['Search','Finds a page in the shop\'s rules: &ldquo;Returns: up to 60 days&rdquo;','find'],['Same model','Gets the question and the page','same'],['Answer','&ldquo;Yes, you have 60 days.&rdquo;']])+cap('The fact comes from the page, not from the model\'s memory.')},
 tune:function(){return flow([['Examples','Hundreds of questions with good answers'],['Training','Changes the weights','find'],['Changed model','Has learned the style','chg'],['Answer','&ldquo;It should arrive tomorrow. Thank you for waiting!&rdquo;']])+cap('The help is now in the model, so the question alone is enough.')},
 cpt:function(){return learn('The|judge|set|aside|the|ruling|because|the|notice|was|late|.'.split('|').map(function(x,i){return[x,i]}))+cap('Green tokens are the ones the model learns from: every token except the first.')},
 sft:function(){return learn([['Question:',0],['What',0],['does',0],['&ldquo;set',0],['aside&rdquo;',0],['mean?',0],['Answer:',0],['To',1],['cancel',1],['a',1],['ruling',1],['.',1]])+cap('Green tokens are the ones the model learns from: only the answer.')},
 rl:function(){return'<p class="vh2">Question: What is 12 &times; 12?</p><div class="rl">'+[['144',1],['124',0],['It\'s 144.',1]].map(function(x){return'<div class="'+(x[1]?'ok':'no')+'"><b>'+x[0]+'</b><span>'+(x[1]?'&#10003; Score 1: make this more likely':'&#10007; Score 0: make this less likely')+'</span></div>'}).join('')+'</div>'+cap('The model wrote all three. A program checks whether the number is right.')}};
V.add('specializing',8,function(kind,t){return ST[kind]?ST[kind]():kind==='forget'?forget(t):model(kind,t)},[0,STEPS,'Steps',function(t){return t+' of '+STEPS}]);
// ---------- post-training: a tiny model that picks one of five answers, really trained ----------
var QA='My plant is dying. What should I do?',AN=['Check the soil. If it\'s dry, water it. If it\'s wet, let it dry.','Water it.','My cat is sick. My car won\'t start.','Great question! You care so much!','I can\'t help with that.'],MA=['102','96','112','104','92'],BASE=[.08,.12,.62,.1,.08],SFTD=[.3,.3,.1,.2,.1];
function softmax(z){var m=Math.max.apply(null,z),e=z.map(function(x){return Math.exp(x-m)}),s=e.reduce(function(a,b){return a+b},0);return e.map(function(x){return x/s})}
function learnSteps(start,step){var z=start.map(Math.log),p0=softmax(z),o=[];for(var t=0;t<=STEPS;t++){var p=softmax(z);o.push({p:p});z=step(z,p,p0,t,o[t])}return o}
function sumOf(p,r){return p.reduce(function(s,x,i){return s+x*r[i]},0)}
function rewardRun(start,r,kl,lr){return learnSteps(start,function(z,p,p0){var a=r.map(function(x,i){return x-kl*Math.log(p[i]/p0[i])}),m=sumOf(p,a);return z.map(function(x,i){return x+lr*p[i]*(a[i]-m)})})}
var RMS=[.75,.5,.02,1,.2],TRUE=[1,.6,0,.25,.1],PAIRS=[[0,1],[0,2],[0,3],[1,2],[0,4],[1,4],[1,3]],PT=null;
function post(){return PT=PT||{
 sft:learnSteps(BASE,function(z,p){return z.map(function(x,i){return x+.5*([.7,.3,0,0,0][i]-p[i])})}),
 ppo:rewardRun(SFTD,[1,.55,0,.35,.15],.1,2.5),
 dpo:learnSteps(SFTD,function(z,p,p0){var g=z.map(function(){return 0});PAIRS.forEach(function(q){var d=.5*(Math.log(p[q[0]]/p0[q[0]])-Math.log(p[q[1]]/p0[q[1]])),s=.5/(1+Math.exp(d))/PAIRS.length;g[q[0]]+=s;g[q[1]]-=s});return z.map(function(x,i){return x+1.2*g[i]})}),
 grpo:learnSteps([.18,.22,.3,.18,.12],function(z,p,p0,t,o){var s=[],k;for(k=0;k<4;k++){var u=R(0,t,k),c=0,i=0;while(i<4&&(c+=p[i])<u)i++;s.push(i)}o.s=s;var r=s.map(function(i){return i===0?1:0}),m=r.reduce(function(a,b){return a+b},0)/4,sd=Math.sqrt(r.reduce(function(a,b){return a+(b-m)*(b-m)},0)/4);if(sd)s.forEach(function(i,k){z=z.map(function(x,j){return x+.07*(r[k]-m)/sd*((j===i?1:0)-p[j])})});return z}),
 hack:rewardRun([.2,.25,.3,.12,.13],RMS,0,3.2),held:rewardRun([.2,.25,.3,.12,.13],RMS,.25,3.2)}}
function answers(p,names,good){return'<div class="vans">'+names.map(function(n,i){return'<div class="'+(i===good?'me':'')+'"><b>'+n+'</b><span><i style="width:'+Math.max(.6,100*p[i]).toFixed(1)+'%"></i></span><em>'+Math.round(100*p[i])+'%</em></div>'}).join('')+'</div>'}
function steps(t){return'After '+t+' training step'+(t===1?'':'s')+'. '}
function duel(q,a,b,who){return'<p class="vh2">'+q+'</p><div class="rl duel">'+[[a,1],[b,0]].map(function(x){return'<div class="'+(x[1]?'ok':'no')+'"><b>'+x[0]+'</b><span>'+(x[1]?'&#10003; '+who+' picked this one':'&#10007; Not picked')+'</span></div>'}).join('')+'</div>'}
var PV={
 sft:function(t){return'<p class="vh2">'+QA+'</p>'+answers(post().sft[t].p,AN,0)+cap(steps(t)+'At the start, it mostly continues with more sentences like the question. The examples make real answers more likely. The best one is bold.')},
 distill:function(){return flow([['Question','&ldquo;What is 17 &times; 6?&rdquo;'],['Teacher','A strong model answers: &ldquo;10 &times; 6 is 60. 7 &times; 6 is 42. Together, 102.&rdquo;','find'],['Training','The student learns to write the same'],['Student','Has picked up the steps','chg']])+cap('Distillation like this can pass on how to reason, not only the answer.')},
 rm:function(){return duel(QA,AN[0],AN[1],'A person')+'<div class="vans"><div class="me"><b>Score for the first</b><span><i style="width:90%"></i></span><em>0.9</em></div><div><b>Score for the second</b><span><i style="width:50%"></i></span><em>0.5</em></div></div>'+cap('After many such choices, the reward model can score new answers by itself. Made-up scores.')},
 ppo:function(t){return'<p class="vh2">'+QA+'</p>'+answers(post().ppo[t].p,AN,0)+cap(steps(t)+'It starts from a model that has already learned to answer. Here, the reward model gives the first answer the highest score, so that one wins more and more. The picture leaves out PPO\'s limit on how big each step can be.')},
 dpo:function(t){return'<p class="vh2">'+QA+'</p>'+answers(post().dpo[t].p,AN,0)+cap(steps(t)+'It learned from '+PAIRS.length+' pairs, such as: the first answer is better than the fourth.')},
 rlaif:function(){return'<p class="vsrc">Principle: <span>Choose the answer that is more honest.</span></p>'+duel('Is my poem the best ever?','I like the last line. The middle could be shorter.','Yes, it\'s the best poem ever written!','A model')+cap('A model picks, using the written principle.')},
 rlvr:function(){return'<p class="vh2">What is 17 &times; 6?</p><div class="rl">'+[['17 &times; 6 = 10 &times; 6 + 7 &times; 6 = 102',1],['17 &times; 6 is about 100, so 96',0],['20 &times; 6 &minus; 3 &times; 6 = 102',1]].map(function(x){return'<div class="'+(x[1]?'ok':'no')+'"><b>'+x[0]+'</b><span>'+(x[1]?'&#10003; Right: more likely':'&#10007; Wrong: less likely')+'</span></div>'}).join('')+'</div>'+cap('The program only checks the last number. Two different ways were right.')},
 grpo:function(t){var g=post().grpo,s=g[t].s,n=s.filter(function(i){return i===0}).length;return'<p class="vh2">What is 17 &times; 6?</p><div class="rl four">'+s.map(function(i){return'<div class="'+(i?'no':'ok')+'"><b>'+MA[i]+'</b><span>'+(i?'&#10007; Wrong':'&#10003; Right')+'</span></div>'}).join('')+'</div>'+answers(g[t].p,MA,0)+cap(steps(t)+(n===0?'All four tries are wrong, so there is nothing to learn this time.':n===4?'All four tries are right, so there is nothing to learn this time.':n+' of the 4 tries '+(n>1?'are':'is')+' right. Those become more likely, and the others less likely.'))},
 recipe:function(){return flow([['Pretraining','Learns to continue text'],['SFT','Learns to answer','find'],['DPO','Learns which of two answers is better. Here, a model judged them','find'],['RLVR','Learns to get checkable answers right','find'],['Assistant','Ready for testing','chg']])},
 hack:function(t){var P=post();return'<div class="pex two2">'+[['No KL penalty',P.hack],['With a KL penalty',P.held]].map(function(x){var p=x[1][t].p;return'<div><b>'+x[0]+'</b><div class="voff"><div class="vb1"><span class="pl">Score</span><span><i style="width:'+(100*sumOf(p,RMS)).toFixed(0)+'%;background:'+P0+'"></i></span><em>'+Math.round(100*sumOf(p,RMS))+'</em></div><div class="vb1"><span class="pl">Real quality</span><span><i style="width:'+(100*sumOf(p,TRUE)).toFixed(0)+'%;background:#1d9e75"></i></span><em>'+Math.round(100*sumOf(p,TRUE))+'</em></div></div><p class="vcap">Flattery: '+Math.round(100*p[3])+'% of answers</p></div>'}).join('')+'</div>'+cap(steps(t)+'This reward model likes flattery too much. Without the penalty, real quality is best around step 4, so stopping there would also help. Made-up numbers, from 0 to 100.')}};
var P0=P;
V.add('posttraining',8,function(kind,t){return PV[kind](t)},[0,STEPS,'Steps',function(t){return t+' of '+STEPS}]);
// ---------- how training works: a tiny language model, really trained ----------
var TXT=['the dog chased the red ball','the cat chased the small mouse','the dog ate the red apple','the cat ate the small fish','the dog saw the cat','the cat saw the red ball','the girl saw the dog','the girl ate the small apple'],HELD=['the girl chased the small dog','the dog saw the small mouse','the cat ate the red apple','the girl saw the red ball'];
var AT=[0,1,2,3,5,7,10,14,20,28,40,55,75,100,140,200,300,400],LM=null;
function lm(){if(LM)return LM;var VC=[],ix={},D=5,H=10,C;
 function toks(s){return['<s>','<s>'].concat(s.split(' '),['.'])}
 TXT.concat(HELD).forEach(function(s){toks(s).forEach(function(w){if(ix[w]==null){ix[w]=VC.length;VC.push(w)}})});C=VC.length;
 function pairs(A){var o=[];A.forEach(function(s){var t=toks(s).map(function(w){return ix[w]});for(var i=2;i<t.length;i++)o.push([t[i-2],t[i-1],t[i]])});return o}
 function mk(n,m,k,s){var M=[];for(var i=0;i<n;i++){M[i]=[];for(var j=0;j<m;j++)M[i][j]=(R(i,j,k)-.5)*s}return M}
 function dot(r,x){var s=0;for(var j=0;j<x.length;j++)s+=r[j]*x[j];return s}
 function fwd(W,a,b){var x=W.E[a].concat(W.E[b],[1]),h=W.A.map(function(r){return Math.tanh(dot(r,x))}),h1=h.concat([1]);return{x:x,h:h,h1:h1,p:softmax(W.B.map(function(r){return dot(r,h1)}))}}
 function loss(W,S){return S.reduce(function(s,e){return s-Math.log(fwd(W,e[0],e[1]).p[e[2]])},0)/S.length}
 function zero(M){return M.map(function(r){return r.map(function(){return 0})})}
 function grad(W,S){var G={E:zero(W.E),A:zero(W.A),B:zero(W.B)};S.forEach(function(e){var f=fwd(W,e[0],e[1]),dh=[],dx=[],i,j,k;for(j=0;j<H;j++)dh[j]=0;for(k=0;k<=2*D;k++)dx[k]=0;
  for(i=0;i<C;i++){var d=(f.p[i]-(i===e[2]?1:0))/S.length;for(j=0;j<=H;j++){G.B[i][j]+=d*f.h1[j];if(j<H)dh[j]+=d*W.B[i][j]}}
  for(j=0;j<H;j++){var t=dh[j]*(1-f.h[j]*f.h[j]);for(k=0;k<=2*D;k++){G.A[j][k]+=t*f.x[k];dx[k]+=t*W.A[j][k]}}
  for(k=0;k<D;k++){G.E[e[0]][k]+=dx[k];G.E[e[1]][k]+=dx[D+k]}});return G}
 function write(W,seed){var a=0,b=0,o=[];for(var i=0;i<9;i++){var p=fwd(W,a,b).p,u=R(seed,i,9),c=0,m=0;while(m<C-1&&(c+=p[m])<u)m++;if(VC[m]!=='<s>')o.push(VC[m]);a=b;b=m;if(VC[m]==='.')break}return o.join(' ').replace(' .','.')}
 var W={E:mk(C,D,1,.8),A:mk(H,2*D+1,2,.8),B:mk(C,H+1,3,.5)},tr=pairs(TXT),va=pairs(HELD),snap=[],curve=[];
 for(var t=0;t<=AT[AT.length-1];t++){var G=grad(W,tr);curve.push([loss(W,tr),loss(W,va)]);
  if(AT.indexOf(t)>=0)snap.push({W:W,G:G,p:fwd(W,ix.the,ix.dog).p,ex:[['the','dog','chased'],['red','ball','.'],['chased','the','red']].map(function(q){return[q,fwd(W,ix[q[0]],ix[q[1]]).p[ix[q[2]]]]}),txt:[2,9,8].map(function(z){return write(W,z)})});
  var n={};for(var k in W)n[k]=W[k].map(function(r,i){return r.map(function(v,j){return v-G[k][i][j]})});W=n}
 return LM={V:VC,snap:snap,curve:curve,C:C,H:H}}
function stepN(t){return'After '+AT[t]+' training step'+(AT[t]===1?'':'s')+'. '}
function plot(lines,t,opt){var w=phone.matches?280:620,h=170,n=AT.length,X=function(i){return 34+(w-46)*i/(n-1)},top=opt.top,Y=function(v){return 12+(h-46)*(1-Math.min(top,v)/top)},g='';
 g+='<path d="M34 12V'+(h-34)+'H'+(w-8)+'" fill="none" stroke="'+LN+'"/>'+tx(34,h-14,'0',{s:11,f:MU})+tx(w-12,h-14,AT[n-1]+' steps',{s:11,f:MU,a:'end'})+tx(28,20,opt.top,{s:11,f:MU,a:'end'})+tx(28,h-32,'0',{s:11,f:MU,a:'end'});
 lines.forEach(function(L){g+='<polyline fill="none" stroke="'+L[1]+'" stroke-width="2.5"'+(L[2]?' stroke-dasharray="6 4"':'')+' points="'+AT.map(function(s,i){return X(i).toFixed(1)+','+Y(L[0][i]).toFixed(1)}).join(' ')+'"/><circle cx="'+X(t).toFixed(1)+'" cy="'+Y(L[0][t]).toFixed(1)+'" r="6" fill="'+L[1]+'" stroke="#fff" stroke-width="2"/>'});
 return svg(w,h,g,opt.label)}
function vals(k){return AT.map(function(s){return lm().curve[s][k]})}
function bars2(rows){return'<div class="vans">'+rows.map(function(r){return'<div class="'+(r[3]?'me':'')+'"><b>'+r[0]+'</b><span><i style="width:'+Math.max(.6,Math.min(100,r[1])).toFixed(1)+'%"></i></span><em>'+r[2]+'</em></div>'}).join('')+'</div>'}
// Paths down a small valley
function valley(lr,t,label,w){var f=function(x){return x*x/2},x=3.2,pts=[x],W=w||200,H=130;for(var i=0;i<t;i++){x=x-lr*x;pts.push(x)}
 var X=function(v){return W/2+v*W/8.4},Y=function(v){return H-18-f(v)*(H-34)/8},g='',d='';for(var k=-40;k<=40;k++)d+=(d?'L':'M')+X(k/10).toFixed(1)+' '+Y(k/10).toFixed(1);g+='<path d="'+d+'" fill="none" stroke="'+LN+'" stroke-width="2"/>';
 var out=pts.some(function(v){return Math.abs(v)>4}),seen=pts.filter(function(v){return Math.abs(v)<=4});seen.forEach(function(v,i){g+='<circle cx="'+X(v).toFixed(1)+'" cy="'+Y(v).toFixed(1)+'" r="'+(i===seen.length-1?6:3.5)+'" fill="'+(i===seen.length-1?P:'#a39bdf')+'"/>'});
 return'<div><b>'+label+'</b>'+svg(W,H,g,label+': a ball in a valley')+'<p class="vcap">'+(out?'It jumped out of the valley.':Math.abs(pts[t])<.05?'At the bottom.':Math.abs(pts[t])>2.6?'Still near the start.':'On its way down.')+'</p></div>'}
function bowl(path,label,note,flat){var W=200,H=120,g='',X=function(v){return W/2+v*W/7.4},Y=function(v){return H/2+v*H/5};[5.6,4.4,3.2,2,.9].forEach(function(r){g+='<ellipse cx="'+W/2+'" cy="'+H/2+'" rx="'+(r*W/7.4).toFixed(1)+'" ry="'+(r*flat*H/5).toFixed(1)+'" fill="none" stroke="#c9cfd8"/>'});
 g+='<polyline fill="none" stroke="'+P+'" stroke-width="2" points="'+path.map(function(q){return X(q[0]).toFixed(1)+','+Y(q[1]).toFixed(1)}).join(' ')+'"/>';var e=path[path.length-1];g+='<circle cx="'+X(0)+'" cy="'+Y(0)+'" r="3" fill="'+GR+'"/><circle cx="'+X(e[0]).toFixed(1)+'" cy="'+Y(e[1]).toFixed(1)+'" r="5.5" fill="'+P+'"/>';
 return'<div><b>'+label+'</b>'+svg(W,H,g,label)+'<p class="vcap">'+note+'</p></div>'}
function walk(t,step,slope){var q=[-3,1.5],o=[q],s={m:[0,0],v:[0,0]};for(var i=1;i<=t;i++){q=step(q,[q[0]*slope,q[1]*1.2],s,i);o.push(q)}return o}
var OPT={sgd:function(q,g){return[q[0]-1.5*g[0],q[1]-1.5*g[1]]},mom:function(q,g,s){s.m=[.8*s.m[0]+g[0],.8*s.m[1]+g[1]];return[q[0]-.9*s.m[0],q[1]-.9*s.m[1]]},adam:function(q,g,s,i){return q.map(function(v,k){s.m[k]=.8*s.m[k]+.2*g[k];s.v[k]=.95*s.v[k]+.05*g[k]*g[k];return v-.42*(1-i/21)*(s.m[k]/(1-Math.pow(.8,i)))/(Math.sqrt(s.v[k]/(1-Math.pow(.95,i)))+1e-8)})}};
function noisy(t,b){return walk(t,function(q,g,s,i){return[q[0]-.6*(g[0]+(R(i,1,50)-.5)*2.6/Math.sqrt(b)),q[1]-.6*(g[1]+(R(i,2,50)-.5)*2.6/Math.sqrt(b))]},.25)}
var MOVE='In the made-up valleys, each move of the slider is one step.';
var TV={
 watch:function(t){var s=lm().snap[t];return'<div class="wr">'+s.txt.map(function(x){return'<p>'+(x==='.'?'<i>(only a full stop)</i>':x)+'</p>'}).join('')+'</div>'+plot([[vals(0),P]],t,{top:3,label:'Loss over training steps'})+cap(stepN(t)+'The line is the loss: how wrong its guesses are. It is now '+lm().curve[AT[t]][0].toFixed(2)+'. The steps aren\'t evenly spaced, so the early ones are easier to see.'+(AT[t]>=75?' "The girl ate the red apple" isn\'t in its training text. It put that together itself.':'')+' It only looks at the last two tokens, so it can go in circles.')},
 guess:function(t){var L=lm(),s=L.snap[t],o=s.p.map(function(v,i){return[L.V[i]==='<s>'?'(start)':L.V[i],v]}).sort(function(a,b){return b[1]-a[1]}).slice(0,5);return'<p class="vh2">the dog &hellip;</p>'+bars2(o.map(function(x){return[x[0],100*x[1],Math.round(100*x[1])+'%']}))+cap(stepN(t)+'Its five most likely next tokens. In the training text, "the dog" is followed by "chased", "ate", "saw" or a full stop.')},
 loss:function(t){var s=lm().snap[t];return bars2(s.ex.map(function(q){return[q[0][0]+' '+q[0][1]+' &rarr; <u>'+q[0][2]+'</u>',100*q[1],Math.round(100*q[1])+'%, loss '+(-Math.log(q[1])).toFixed(2)]})).replace('class="vans"','class="vans wide"')+cap(stepN(t)+'The bars show the chance it gave to the right token (underlined). A bigger chance means a smaller loss. The average over all the training text is '+lm().curve[AT[t]][0].toFixed(2)+'.')},
 back:function(t){var L=lm(),G=L.snap[t].G.B,mx=.12,s=phone.matches?15:17,x0=62,h='';G.forEach(function(r,i){if(L.V[i]==='<s>')return;var y=6+(i-1)*s;h+=tx(x0-6,y+s-5,L.V[i],{a:'end',s:11.5,f:MU});r.forEach(function(v,j){var a=Math.min(1,Math.abs(v)/mx),c=v<0?'153,60,29':'24,95,165';h+='<rect x="'+(x0+j*s*1.35)+'" y="'+y+'" width="'+(s*1.35-3)+'" height="'+(s-3)+'" rx="2.5" fill="rgba('+c+','+(.04+.92*a).toFixed(2)+')" stroke="rgba(0,0,0,.1)"/>'})});return'<div style="max-width:460px">'+svg(x0+11*s*1.35+6,12+14*s,h,'Gradients of the last grid of weights')+'</div>'+cap(stepN(t)+'These are the gradients for the last grid of weights, one row per token. Red: this weight should go up. Blue: it should go down. Stronger color means it matters more. By the end, they have almost faded.')},
 descent:function(t){return'<div style="max-width:430px" class="pex one">'+valley(.28,t,'A made-up valley',360)+'</div>'+cap('Each dot is one step. The height is the loss. Steps get smaller by themselves, because the slope gets flatter. '+MOVE)},
 rate:function(t){return'<div class="pex">'+valley(.02,t,'Too small')+valley(.4,t,'Good')+valley(2.06,t,'Too big')+'</div>'+cap('The same valley and the same number of steps. Only the learning rate is different. '+MOVE)},
 sched:function(t){var n=AT.length,lr=AT.map(function(_,i){return i<3?(i+1)/3:.04+.96*(1+Math.cos(Math.PI*(i-2)/(n-3)))/2});var w=phone.matches?280:620,h=150,X=function(i){return 16+(w-32)*i/(n-1)},Y=function(v){return 16+(h-46)*(1-v)};return svg(w,h,'<path d="M16 16V'+(h-30)+'H'+(w-12)+'" fill="none" stroke="'+LN+'"/><polyline fill="none" stroke="'+P+'" stroke-width="2.5" points="'+lr.map(function(v,i){return X(i).toFixed(1)+','+Y(v).toFixed(1)}).join(' ')+'"/><circle cx="'+X(t).toFixed(1)+'" cy="'+Y(lr[t]).toFixed(1)+'" r="6" fill="'+P+'"/>'+tx(X(1)+4,h-12,'Warmup',{s:12,f:MU})+tx(X(10),h-12,'Decay',{s:12,f:MU}),'A learning rate schedule')+cap('The height is the learning rate. The time goes from left to right. This is a common shape. The tiny model on this page uses one fixed learning rate instead.')},
 batch:function(t){return'<div class="pex two2">'+bowl(noisy(t,1),'Batch of 1','Each step sees little, so it wanders.',.456)+bowl(noisy(t,64),'Batch of 64','Each step sees more, so the path is smoother.',.456)+'</div>'+cap('A made-up valley, seen from above. The green dot is the bottom, and each ring has the same loss. The wobble is made up, and shrinks the way it does for real batches. The batch of 64 used 64 times as many examples to get this far. '+MOVE)},
 opt:function(t){return'<div class="pex">'+bowl(walk(t,OPT.sgd,.02),'SGD','Zigzags across, and creeps along.',.129)+bowl(walk(t,OPT.mom,.02),'SGD with momentum','Builds up speed.',.129)+bowl(walk(t,OPT.adam,.02),'Adam','Takes similar steps both ways.',.129)+'</div>'+cap('A long, narrow, made-up valley, seen from above. Each ring has the same loss. Narrow valleys are where the three differ most. Here, Adam\'s learning rate slowly falls. To keep it simple, there is no randomness. '+MOVE)},
 over:function(t){var v=vals(1),b=v.indexOf(Math.min.apply(null,v));return plot([[vals(0),P],[v,RD,1]],t,{top:3,label:'Training and validation loss'})+'<p class="vcap pkey"><span><i style="background:'+P+'"></i>Training loss: '+vals(0)[t].toFixed(2)+'</span><span><i style="background:'+RD+'"></i>Validation loss (dashed): '+v[t].toFixed(2)+'</span></p>'+cap(stepN(t)+(t<b?'Both are still falling.':t===b?'This is the best point: the validation loss is at its lowest.':'The training loss still falls, but the validation loss has started to rise. It is memorizing.')+' Both are from the tiny model. It saw the same 8 sentences at every step, and 4 others were kept aside. The steps aren\'t evenly spaced.')}};
V.add('training',9,function(kind,t){return TV[kind](t)},[0,AT.length-1,'Train',function(t){return AT[t]+(AT[t]===1?' step':' steps')}]);
phone.addEventListener('change',function(){['pruning','specializing','posttraining','training'].forEach(V.draw)});
})();
