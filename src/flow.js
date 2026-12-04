(function(){
'use strict';
// A real byte-pair encoding tokenizer, with a small vocabulary. The scores on this page are made up.
var M=@@MERGES@@,SP=['<|user|>','<|assistant|>','<|end|>'],V=[],RK={},enc=new TextEncoder(),i;
for(i=0;i<256;i++)V.push([i]);for(i=0;i<M.length;i+=2){RK[M[i]+','+M[i+1]]=i/2;V.push(V[M[i]].concat(V[M[i+1]]))}
var BASE=V.length,TOTAL=BASE+SP.length;
function bytesOf(id){return id<BASE?V[id]:Array.from(enc.encode(SP[id-BASE]))}
function text(b){return new TextDecoder('utf-8',{ignoreBOM:true}).decode(new Uint8Array(b))}
function whole(b){try{new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(b));return true}catch(e){return false}}
function steps(w){var s=Array.from(enc.encode(w)),h=[s.slice()];for(;;){var b=1e9,k=-1;for(var j=0;j+1<s.length;j++){var r=RK[s[j]+','+s[j+1]];if(r!=null&&r<b){b=r;k=j}}if(k<0)return h;s.splice(k,2,256+b);h.push(s.slice())}}
function bpe(w){var h=steps(w);return h[h.length-1]}
var WORD=/ ?\p{L}+| ?\p{N}{1,3}| ?[^\s\p{L}\p{N}]+|\s+/gu;
// The words of a text, with special tokens as their IDs.
function pieces(t){var o=[];t.split(/(<\|(?:user|assistant|end)\|>)/).forEach(function(p){var k=SP.indexOf(p);o=o.concat(k>=0?[BASE+k]:p.match(WORD)||[])});return o}
function tokenize(t){return[].concat.apply([],pieces(t).map(function(w){return typeof w==='number'?[w]:bpe(w)}))}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function codes(b){return b.join(' ')}
function code(b){return'<span class="fcode">'+codes(b)+'</span>'}
function dot(x){return'<span class="fdot">'+x+'</span>'}
function many(n,w){return n+' '+w+(n===1?'':'s')}
function letters(t){return window.Intl&&Intl.Segmenter?Array.from(new Intl.Segmenter().segment(t)).length:Array.from(t).length}
var BLANK=/^[\p{Cc}\p{Cf}\p{Zs}\ufe0f]+$/u;
function show(b){if(!whole(b))return code(b);var t=text(b);if(BLANK.test(t)&&!/^[ \n]+$/.test(t))return dot(Array.from(t).map(function(x){return x===' '?'\u00b7':x==='\n'?'\u21b5':x==='\t'?'\u21e5':'U+'+('000'+x.codePointAt(0).toString(16).toUpperCase()).slice(-4)}).join(' '));return'<bdi>'+esc(t).replace(/[ \n]/g,function(x){return dot(x===' '?'\u00b7':'\u21b5')})+'</bdi>'}
function chip(id,n,x){var b=bytesOf(id);return'<span class="ft c'+n%6+(id>=BASE?' sp':'')+(whole(b)?'':' part')+(x||'')+'"><span>'+show(b)+'</span><em>'+id+'</em></span>'}
function rnd(a,b){var h=Math.imul(a+11,374761393)^Math.imul(b+7,668265263);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296}
function cells(seed,n){var h='';for(var k=0;k<(n||24);k++){var x=rnd(seed,k)*2-1,a=Math.abs(x);h+='<i style="background:'+(x<0?'rgba(24,95,165,':'rgba(153,60,29,')+(.1+.85*a).toFixed(2)+')"></i>'}return'<span class="fv">'+h+'</span>'}
function soft(a,T){var m=Math.max.apply(null,a),e=a.map(function(x){return Math.exp((x-m)/T)}),s=e.reduce(function(x,y){return x+y},0);return e.map(function(x){return x/s})}
function pct(x){return x>=.995?'>99%':x<.01?'<1%':Math.round(x*100)+'%'}
// Example name, prompt, answer, words for the other scores, language.
var SC=[['English','What is the capital of France?','The capital of France is Paris.',' It was the same thing, and Here is an example','en'],['French','Quelle est la capitale de la France ?','La capitale de la France est Paris.',' Merci pour votre aide, Le chat est sur une belle table','fr'],['Japanese','\u30d5\u30e9\u30f3\u30b9\u306e\u9996\u90fd\u306f\uff1f','\u30d1\u30ea\u3067\u3059\u3002','\u6771\u4eac\u306e\u672c\u304c\u597d\u304d\u306f\u732b','ja'],['Korean','\ud504\ub791\uc2a4\uc758 \uc218\ub3c4\ub294 \uc5b4\ub514\uc778\uac00\uc694?','\ud504\ub791\uc2a4\uc758 \uc218\ub3c4\ub294 \ud30c\ub9ac\uc785\ub2c8\ub2e4.','\uc11c\uc6b8\uc758 \ucc45\uc744 \uc88b\uc544\ud558\ub294 \uace0\uc591\uc774','ko'],['Code','Write a Python function that adds two numbers','def add(a, b):\n    return a + b','if self.count == 0: print(i) for name in data','en'],['Emoji','Say hi with emoji','Hi! \ud83d\udc4b\ud83e\udd8a','Hello, world! How are you \ud83d\ude00','en']];
var TRY=[['English','Tokenization splits unbelievably long words.'],['Code','for i in range(10):\n    print(i)'],['French','Le chat est tr\u00e8s content.','fr'],['Japanese','\u732b\u304c\u597d\u304d\u3067\u3059\u3002','ja'],['Korean','\uace0\uc591\uc774\ub97c \uc88b\uc544\ud574\uc694.','ko'],['Arabic','\u0645\u0631\u062d\u0628\u0627\u060c \u0643\u064a\u0641 \u062d\u0627\u0644\u0643\u061f','ar'],['Numbers','3.14159 and 1234567'],['Emoji','Hello \ud83d\udc4b\ud83e\udd8a']];
var st={txt:TRY[0][1],sel:0,m:0,sc:0,n:0,T:1};
function q(s){return document.querySelector('#text '+s)}
// ---------- text to tokens ----------
function drawTok(){var ids=tokenize(st.txt),b=enc.encode(st.txt).length,ch=letters(st.txt);if(st.sel>=ids.length)st.sel=Math.max(0,ids.length-1);
 q('.ftoks').innerHTML=ids.map(function(id,k){return'<button data-k="'+k+'" aria-pressed="'+(k===st.sel)+'">'+chip(id,k,k===st.sel?' on':'')+'</button>'}).join('')||'<i>Type something.</i>';
 q('.fcount').textContent=many(ch,'character')+', '+many(b,'byte')+', '+many(ids.length,'token');
 var back=text([].concat.apply([],ids.map(bytesOf)));q('.fback').textContent=ids.length?back===st.txt?'Put back together, the tokens give exactly the same text.':'The text changed.':'';
 var id=ids[st.sel];q('.fone').innerHTML=id==null?'':'<b>'+show(bytesOf(id))+'</b><span class="far">\u2192</span><b>'+id+'</b><span class="far">\u2192</span>'+cells(id);
 drawMerge()}
function wordAt(){var b='';pieces(st.txt).forEach(function(w){if(typeof w!=='number'&&(!b||steps(w).length>steps(b).length))b=w});return b}
function drawMerge(){var w=wordAt(),h=steps(w);if(st.m>=h.length)st.m=h.length-1;q('.fmr').max=h.length-1;q('.fmr').value=st.m;q('.fmr').disabled=h.length<2;q('.fmw').innerHTML=h.length<2?'There\'s nothing to merge in this text.':'Merging <b>'+show(Array.from(enc.encode(w)))+'</b>, the word here with the most merges: step '+st.m+' of '+(h.length-1);q('.fmerge').innerHTML=h[st.m].map(function(id,k){return chip(id,k)}).join('')}
// ---------- numbers to text ----------
function drawOut(){var s=SC[st.sc],ids=tokenize(s[2]).concat([BASE+2]),N=ids.length;if(st.n>N)st.n=N;var done=ids.slice(0,st.n),bs=[].concat.apply([],done.filter(function(x){return x<BASE}).map(bytesOf)),cut=bs.length;while(cut>0&&!whole(bs.slice(0,cut)))cut--;var wait=bs.slice(cut);
 q('.fprompt').textContent=s[1];q('.fprompt').lang=q('.fans').lang=s[4];q('.fids').innerHTML=tokenize('<|user|>'+s[1]+'<|end|><|assistant|>').map(function(x,k){return chip(x,k)}).join('')+done.map(function(x,k){return chip(x,k,' new')}).join('');
 q('.fans').innerHTML=esc(text(bs.slice(0,cut)))+(wait.length?code(wait):'')+(st.n<N?'<i class="fcur"></i>':'');
 q('.fwait').textContent=wait.length?'Those bytes are only part of a character, so it waits for the next token before showing it.':st.n===N?'The stop token (here, the end token) means the answer is finished.':st.n?'':'Press Next token to start.';
 q('.fn').textContent=st.n+' of '+N+' tokens';q('.fnext').disabled=st.n===N;q('.fprev').disabled=q('.frst').disabled=st.n===0;
 var k=Math.min(st.n,N-1),id=ids[k],pool=tokenize(s[3]).filter(function(t,z,a){return t!==id&&a.indexOf(t)===z&&whole(bytesOf(t))});
 pool.sort(function(a,b){return rnd(a,k+st.sc*31)-rnd(b,k+st.sc*31)});var c=[id].concat(pool.slice(0,3)),L=[6.2,4.1+rnd(k,st.sc),2.6+rnd(k,5),1.1+rnd(k,9)],p=soft(L,st.T);
 q('.fvec').innerHTML=cells(id*7+k+3);q('.fbars').innerHTML=c.map(function(x,z){return'<div class="'+(z?'':'me')+'"><b>'+show(bytesOf(x))+'</b><em>'+L[z].toFixed(1)+'</em><span><i style="width:'+Math.max(1,100*p[z]).toFixed(1)+'%"></i></span><em>'+pct(p[z])+'</em></div>'}).join('');
 q('.fT').textContent=st.T.toFixed(1);
 q('.fpick').innerHTML=st.n===N?'Finished.':'Next: token '+id+' \u2192 bytes '+(id<BASE?codes(bytesOf(id)):'none')+' \u2192 '+(id>=BASE?'stop':whole(bytesOf(id))?'<b>'+show(bytesOf(id))+'</b>':'part of a character')}
function pressed(sel,n){[].forEach.call(document.querySelectorAll('#text '+sel+' button'),function(b,k){b.setAttribute('aria-pressed',k===n)})}
function init(){if(!q('.ftoks')||q('.ftoks').firstChild)return;
 q('.ftry').innerHTML=TRY.map(function(x){return'<button>'+x[0]+'</button>'}).join('');q('.fsc').innerHTML=SC.map(function(x){return'<button>'+x[0]+'</button>'}).join('');
 q('.ftxt').value=st.txt;pressed('.ftry',0);pressed('.fsc',0);
 [].forEach.call(document.querySelectorAll('#text .fvoc'),function(x){x.textContent=TOTAL.toLocaleString('en-US')});
 q('.ftxt').oninput=function(e){st.txt=e.target.value;st.m=0;e.target.lang=q('.ftoks').lang='';pressed('.ftry',-1);drawTok()};
 [].forEach.call(document.querySelectorAll('#text .ftry button'),function(b,k){b.onclick=function(){st.txt=TRY[k][1];st.sel=0;st.m=0;q('.ftxt').value=st.txt;q('.ftxt').lang=q('.ftoks').lang=TRY[k][2]||'';pressed('.ftry',k);drawTok()}});
 [].forEach.call(document.querySelectorAll('#text .fsc button'),function(b,k){b.onclick=function(){st.sc=k;st.n=0;pressed('.fsc',k);drawOut()}});
 q('.ftoks').onclick=function(e){var b=e.target.closest('button');if(b){st.sel=+b.dataset.k;drawTok();var x=q('.ftoks [data-k="'+st.sel+'"]');if(x)x.focus({preventScroll:true})}};
 q('.fmr').oninput=function(e){st.m=+e.target.value;drawMerge()};q('.fTr').oninput=function(e){st.T=+e.target.value;drawOut()};
 q('.fnext').onclick=function(){st.n++;drawOut()};q('.fprev').onclick=function(){st.n--;drawOut()};q('.frst').onclick=function(){st.n=0;drawOut()};q('.fall').onclick=function(){st.n=999;drawOut()};
 st.m=0;drawTok();drawOut()}
setTimeout(init,0);window.FLOW={tokenize:tokenize,bytesOf:bytesOf,text:text,st:st};
})();
