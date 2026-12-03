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
 WT.forEach(function(q,r){q.forEach(function(v,c){var x=10+c*s,y=8+r*s;h+=set[r*CL+c]?'<rect x="'+x+'" y="'+y+'" width="'+(s-3)+'" height="'+(s-3)+'" rx="3" fill="#fff" stroke="#e3e6ea"/>'+tx(x+9.5,y+14,'0',{s:11,f:'#9aa2ad'}):cell(x,y,s-3,v)})});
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
function near(x,out){var b=-1,d=99;for(var e=0;e<NE;e++)if(out.indexOf(e)<0&&Math.abs(e-x)<d){d=Math.abs(e-x);b=e}return b}
function which(kind,n){var out=removed(kind,n),reap=removed('reap',n),h='',sm=phone.matches,per=sm?4:6,rows=NE/per,gp=sm?14:24,W=sm?58:88,H=64,G=16,X=function(e){return 6+e%per*(W+gp)},Y=function(e){return 6+Math.floor(e/per)*(H+G)},has=function(e){return out.indexOf(e)>=0},to={},e;
 if(kind==='hope')TEAM.forEach(function(t){var both=has(t[0])&&has(t[1]);h+='<path d="M'+(X(t[0])+W)+' '+(Y(t[0])+H/2)+'h'+gp+'" stroke="'+(both?RD:GR)+'" stroke-width="'+(5+16*F[t[0]][t[1]]).toFixed(1)+'"'+(both?' stroke-dasharray="4 3"':'')+'/>'});
 if(kind==='ream')out.forEach(function(x){var k=near(x,out);(to[k]=to[k]||[]).push(x)});
 for(e=0;e<NE;e++){var x=X(e),y=Y(e),jn=to[e];
  if(has(e)){h+=gone(x,y,W,H)+'<rect x="'+(x+W/2-20)+'" y="'+(y+18)+'" width="40" height="26" rx="5" fill="#f3f4f6"/>'+tx(x+W/2,y+36,e+1,{b:1,s:15,f:MU});continue}
  h+=bx(x,y,W,H,{f:jn?'#e1f5ee':'#fff',s:jn?GR:P,w:jn?2.5:1.5});
  if(jn)h+=tx(x+W/2,y+28,[e].concat(jn).map(function(q){return q+1}).join(' + '),{b:1,s:sm?12.5:15})+tx(x+W/2,y+48,'one blend',{s:12,f:MU});
  else h+=tx(x+W/2,y+22,e+1,{b:1,s:15})+(kind==='freq'||kind==='reap'?mark(x+9,y+32,W-18,USE[e]/14,'#185fa5',kind==='reap'):'')+mark(x+9,y+46,W-18,ADD[e]/.71,P,kind==='freq')}
 var only=function(a,b){return a.filter(function(x){return b.indexOf(x)<0})},c='Nothing removed yet.';
 if(n&&kind==='freq')c='Removed: '+list(out)+'. '+(has(5)?'Expert 6 is gone, though it adds more than any other when it\'s picked.':'It\'s picked least often.');
 if(n&&kind==='reap')c='Removed: '+list(out)+'. '+(n>1?'They add the least when they\'re picked. Being picked often doesn\'t save 3 and 4.':'It adds the least when it\'s picked. Being picked often doesn\'t save it.');
 if(n&&kind==='hope')c='Removed: '+list(out)+'. '+(only(out,reap).length?'Unlike REAP, it keeps '+list(only(reap,out))+' and removes '+list(only(out,reap))+'. Counting the pairs, the cost is '+cost(out).toFixed(2)+' instead of '+cost(reap).toFixed(2)+'.':'The same as REAP. There are no pairs to break yet.');
 if(n&&kind==='ream')c=list(out)+(n>1?' are no longer separate. Each is':' is no longer separate. It\'s')+' combined with a similar expert that stays. Here, similar ones have nearby numbers.';
 var k={freq:[['#185fa5','How often it\'s picked'],[OFF,'How much it adds when picked']],reap:[[OFF,'How often it\'s picked'],[P,'How much it adds when picked']],hope:[[P,'How much it adds when picked'],[GR,'Works as a pair (thicker is stronger)'],[RD,'Both removed']],ream:[[P,'How much it adds when picked'],[GR,'Combined']]}[kind];
 return svg(per*(W+gp)+12-gp,12+rows*H+(rows-1)*G,h,c)+'<p class="vcap pkey">'+k.map(function(q){return'<span><i style="background:'+q[0]+'"></i>'+q[1]+'</span>'}).join('')+'</p>'+cap(c+' Made-up numbers.')}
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
phone.addEventListener('change',function(){V.draw('pruning')});
})();
