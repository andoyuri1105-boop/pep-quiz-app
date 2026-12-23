/* Runs the real inline application script in an isolated DOM/storage test double.
   Does not simulate actual browser behavior or Service Workers. */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const app=fs.readFileSync('index.html','utf8').match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const data=fs.readFileSync('data.js','utf8');
function boot(map=new Map(),options={}){
 let failed=false,download=null;const nodes=new Map();
 class Node{
  constructor(){this.children=[];this.value='';this.style={};this.dataset={};this.checked=false;this._text='';this.classList={set:new Set(),add(x){this.set.add(x)},remove(x){this.set.delete(x)},toggle(x,y){if(y===undefined)y=!this.set.has(x);y?this.set.add(x):this.set.delete(x);return y},contains(x){return this.set.has(x)}}}
  set textContent(x){this._text=String(x)}get textContent(){return this._text}
  get lastChild(){return this.children.at(-1)}
  replaceChildren(...v){this.children=v}
  append(...v){this.children.push(...v)}
  set innerHTML(v){this._html=v;if(v.includes('class="letter"')){const l=new Node();l.textContent=v.match(/class="letter">(.)</)[1];this.children=[l,new Node()]}}
  querySelector(sel){if(sel==='.letter')return this.children[0];return null}
  setAttribute(){} removeAttribute(){} insertAdjacentHTML(){} dispatchEvent(){}
  click(){return this.onclick?.()}
 }
 const get=id=>{if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id)};
 const inputs=Array.from({length:6},(_,i)=>Object.assign(new Node(),{value:String(i+1),checked:true}));
 const radio=Object.assign(new Node(),{value:'chapter',checked:true});
 const navs=["home","practice","questions","review","savedPage"].map(nav=>Object.assign(new Node(),{dataset:{nav}}));
 const doc={getElementById:get,createElement:()=>new Node(),querySelectorAll:s=>s==='[data-nav]'?navs:s==='#chapters input'||s==='#chapters input:checked'?inputs:s==='.option'?get('options').children:s==='[name=mode]'?[radio]:[],querySelector:s=>s==='[name=mode]:checked'?radio:null};
 get('count').value='20';get('sortStats').value='accuracy';
 const localStorage={getItem(k){return map.has(k)?map.get(k):null},setItem(k,v){if(failed)throw Error('quota exceeded');map.set(k,v)}};
 const context=vm.createContext({document:doc,window:{scrollTo(){}},localStorage,navigator:{},location:{protocol:'http:'},alert:()=>{},confirm:()=>true,Event:class{},Intl,Blob,URL:{createObjectURL(b){download=b;return 'blob:test'},revokeObjectURL(){}},setTimeout:()=>{},console});
 vm.runInContext(data,context);vm.runInContext(app,context);
 return {get,map,context,navs,fail:()=>{failed=true},download:()=>download,rec:()=>JSON.parse(map.get('pep400')),async import(text){const f={size:text.length,text:async()=>text};await get('importFile').onchange({target:{files:[f],value:''}})},choose(ok){const question=context.window.PEP_DATA.questions.find(q=>q.question===get('question').textContent);let a=context.window.PEP_DATA.answers.find(a=>a.id===question.id);let letter=ok?a.correct[0]:'ABCD'.split('').find(l=>!a.correct.includes(l));get('options').children[letter.charCodeAt(0)-65].click();get('submit').click();return question.id}};
}
(async()=>{
 const navTest=boot();for(const n of navTest.navs){n.click();assert.equal(navTest.get(n.dataset.nav).classList.contains("hidden"),false);for(const other of navTest.navs.filter(x=>x!==n))assert.equal(navTest.get(other.dataset.nav).classList.contains("hidden"),true)}
 navTest.navs[2].click();assert.equal(navTest.get("questionList").children.length,400);navTest.get("questionSearch").value="Q001";navTest.get("questionSearch").oninput();assert.equal(navTest.get("questionList").children.length,1);navTest.get("questionChapter").value="2";navTest.get("questionChapter").onchange();assert.equal(navTest.get("questionCount").textContent,"0 / 400問");navTest.get("questionChapter").value="1";navTest.get("questionChapter").onchange();assert.equal(navTest.get("questionCount").textContent,"1 / 400問");navTest.get("questionList").children[0].children[2].click();assert.equal(navTest.get("quizId").textContent,"Q001");navTest.get("bookmarkToggle").click();navTest.get("quit").click();navTest.navs[4].click();assert.equal(navTest.get("savedCount").textContent,"1 / 1問");navTest.get("savedList").children[0].children[4].children[1].click();assert.equal(navTest.get("savedCount").textContent,"0 / 0問");console.log("PASS 独立5画面・400問・検索・章フィルター・個別演習・保存解除（DOMテスト）");
 const map=new Map();let t=boot(map);const done=n=>assert.equal(t.get('done').textContent,String(n));done(0);t.get('start').click();
 assert.equal(t.choose(true),'Q001');assert.equal(t.rec().answers.Q001.ok,true);t=boot(map);done(1);t.get('resume').click();assert.match(t.get('counter').textContent,/^2 \/ /);
 assert.equal(t.choose(false),'Q002');t=boot(map);done(2);assert.equal(t.get('rate').textContent,'50%');assert.equal(t.rec().reviews.Q002.level,0);assert.ok(t.rec().missed.includes('Q002'));
 t.get('resume').click();t.get('bookmarkToggle').click();t=boot(map);done(2);assert.deepEqual(t.rec().bookmarks,['Q003']);t.get('resume').click();assert.equal(t.choose(true),'Q003');const before=t.rec();t=boot(map);done(3);assert.deepEqual(t.rec(),before);t.get('resume').click();assert.match(t.get('counter').textContent,/^4 \/ /);t.get('quit').click();
 console.log('PASS 正解・不正解・再起動・ブックマーク・復習予定・演習再開');
 const old={answers:{Q010:{ok:false,choice:'B',date:'2026-12-01T00:00:00.000Z'}},missed:['Q010'],bookmarks:['Q010']};await t.import(JSON.stringify(old));done(4);assert.equal(t.rec().answers.Q010.ok,false);assert.ok(t.rec().bookmarks.includes('Q010'));
 t.get('exportData').click();let exported=await t.download().text();assert.equal(JSON.parse(exported).version,3);await t.import(exported);done(4);let saved=t.rec();await t.import('{invalid');assert.deepEqual(t.rec(),saved);await t.import(JSON.stringify({answers:{Q001:{ok:'bad'}},missed:[],bookmarks:[]}));assert.deepEqual(t.rec(),saved);
 console.log('PASS 旧JSON・新JSON・異常JSON');
 let r=t.rec();r.answers={};map.set('pep400',JSON.stringify(r));t=boot(map);done(4);assert.deepEqual(t.rec(),r);t.get('resume').click();t.choose(false);assert.equal(Object.keys(t.rec().answers).length,5);console.log('PASS 旧版の履歴から回復、起動時の書き戻しなし');
 t=boot(map);t.fail();t.get('resume').click();t.choose(true);assert.match(t.get('storageWarning').textContent,/保存に失敗/);console.log('PASS 保存失敗通知');
 const broken=new Map([['pep400','{bad']]);t=boot(broken);done(0);t.get('start').click();t.choose(true);assert.equal(broken.get('pep400'),'{bad');assert.match(t.get('storageWarning').textContent,/保存/);console.log('PASS 読み込めない元データを保護');
})().catch(e=>{console.error(e);process.exit(1)})
