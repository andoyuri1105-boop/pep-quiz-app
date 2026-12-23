const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,acceptDownloads:true});
 let p=await ctx.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 const url='http://127.0.0.1:8765/index.html';
 await p.goto(url);await p.waitForSelector('#goPractice');
 const ls=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pep400')));
 const click=async(id)=>p.locator(id).click();
 const count=async(n)=>assert.equal(await p.locator('#done').innerText(),String(n));
 const choose=async(ok)=>{const answer=await p.evaluate(()=>{const text=document.querySelector('#question').textContent;const q=window.PEP_DATA.questions.find(q=>q.question===text);return window.PEP_DATA.answers.find(a=>a.id===q.id).correct});const letter=ok?answer[0]:'ABCD'.split('').find(s=>!answer.includes(s));await p.locator('.option').nth(letter.charCodeAt(0)-65).click();await click('#submit');}
 await click('#goPractice');await click('#start');await choose(true);assert.equal((await ls()).answers.Q001.ok,true);await p.reload();await count(1);await click('#resume');assert.match(await p.locator('#counter').innerText(),/^2 \/ /);await choose(false);assert.equal((await ls()).answers.Q002.ok,false);await p.reload();await count(2);assert.equal(await p.locator('#rate').innerText(),'50%');assert.equal((await ls()).reviews.Q002.level,0);await click('#resume');await click('#bookmarkToggle');await p.reload();await count(2);assert.deepEqual((await ls()).bookmarks,['Q003']);await click('#resume');assert.match(await p.locator('#counter').innerText(),/^3 \/ /);await choose(true);
 const before=await ls();await p.close();p=await ctx.newPage();p.on('dialog',d=>d.accept());await p.goto(url);await count(3);assert.deepEqual(await ls(),before);await click('#resume');assert.match(await p.locator('#counter').innerText(),/^4 \/ /);await click('#quit');await click('[data-nav=home]');
 console.log('PASS 正解・不正解・タブ終了・復習・ブックマーク・再開');
 const old={answers:{Q010:{ok:false,choice:'B',date:'2026-12-01T00:00:00.000Z'}},missed:['Q010'],bookmarks:['Q010']};const upload=async(content)=>{await p.locator('#importFile').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(content)});await p.waitForTimeout(250)};
 await upload(JSON.stringify(old));await count(4);assert.equal((await ls()).answers.Q010.ok,false);assert.ok((await ls()).bookmarks.includes('Q010'));
 await click('#settingsButton');const downloadPromise=p.waitForEvent('download');await click('#exportData');const download=await downloadPromise;const exported=fs.readFileSync(await download.path(),'utf8');assert.equal(JSON.parse(exported).version,3);await upload(exported);await click('#settingsBack');await count(4);
 let saved=await ls();await upload('{invalid');assert.deepEqual(await ls(),saved);await upload(JSON.stringify({answers:{Q001:{ok:'bad'}},missed:[],bookmarks:[]}));assert.deepEqual(await ls(),saved);
 console.log('PASS 旧JSON・新JSON書出し再読込・不正JSON');
 // Existing broken v8 data: answers empty, history retained.
 await p.evaluate(()=>{let r=JSON.parse(localStorage.getItem('pep400'));r.answers={};localStorage.setItem('pep400',JSON.stringify(r))});const broken=await ls();await p.reload();await count(4);assert.deepEqual(await ls(),broken);await click('#resume');await choose(false);assert.equal(Object.keys((await ls()).answers).length,5);
 console.log('PASS 旧版による空解答欄を履歴から復元、起動時の上書きなし');
 await p.reload();await p.evaluate(()=>{Storage.prototype.setItem=function(){throw new Error('quota')};});await click('#resume');await choose(true);assert.match(await p.locator('#storageWarning').innerText(),/保存に失敗/);
 console.log('PASS 保存失敗時の表示');
 assert.deepEqual(errors,[]);await browser.close();
})().catch(e=>{console.error(e);process.exit(1)})
