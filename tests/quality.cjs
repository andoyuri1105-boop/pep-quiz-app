const assert=require('node:assert/strict'),fs=require('node:fs');
global.window={};require('../data.js');require('../question-updates.js');const D=window.PEP_DATA;
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s\-‐‑–―・]/g,'');
const synonyms=[['ハルシネーション','ハルシネーション（幻覚）','ハルシネーション（Hallucination）'],['マルチモーダルAI','マルチモーダル'],['MCP','MCP（Model Context Protocol）'],['RAG','RAG（検索拡張生成）','RAG（Retrieval-Augmented Generation）'],['PAOR','PAORサイクル'],['MAS','協調型（マルチエージェント）'],['Transformer','トランスフォーマー'],['AI法（日本）','日本AI推進法'],['LLM','大規模言語モデル（LLM）'],['Structured Outputs','構造化出力','構造化出力（Structured Outputs）']];
const aliases=new Map(synonyms.flatMap(list=>list.map(x=>[normalize(x),normalize(list[0])])));
const canonical=s=>aliases.get(normalize(s))||normalize(s);
const fragment=/(?:いう責任分界がある|繰り上がってきた|<PARSED TEXT|学習用編集版|^4章で詳述|^高リスクなアクション前に人間が確認・承認するステップを設ける設計原則|（\s*p\.\s*\d+\s*）)/;
assert.equal(D.questions.length,400);assert.equal(D.answers.length,400);assert.equal(new Set(D.questions.map(q=>q.id)).size,400);assert.equal(new Set(D.answers.map(a=>a.id)).size,400);
const stats={A:0,B:0,C:0,D:0};let multi=0;
for (const q of D.questions){
 const a=D.answers.find(a=>a.id===q.id),id=q.id;assert.ok(a,id);assert.ok(q.question.trim().endsWith('。'),id);assert.ok(!fragment.test(q.question),id);assert.equal(q.choices.length,4,id);
 const names=q.choices.map(c=>q.question.includes('用語と説明')?c.split('：')[0]:c);
 assert.equal(new Set(names.map(canonical)).size,4,id+': 重複');assert.ok(q.choices.every(c=>typeof c==='string'&&c.trim()&&!fragment.test(c)),id+': 断片');
 const keys=a.correct.match(/[A-D]/g)||[];assert.equal(new Set(keys).size,keys.length,id);assert.ok(keys.every(k=>q.choices[k.charCodeAt(0)-65]),id);
 if(q.format.includes('複数選択')){assert.ok(keys.length>=2,id);multi++}else{assert.equal(keys.length,1,id);stats[keys[0]]++}
 assert.ok(a.source&&a.page&&a.section&&a.reason&&a.tip,id);
 if(a.optionExplanations){assert.equal(a.optionExplanations.length,4,id);a.optionExplanations.forEach((e,i)=>{assert.ok(e.includes(names[i]),id);assert.equal(/^正/.test(e),keys.includes('ABCD'[i]),id)})}else assert.ok(a.wrong,id);
}
const audit=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../question-audit.json'),'utf8'));for(const c of audit.changes){const q=D.questions.find(q=>q.id===c.id),a=D.answers.find(a=>a.id===c.id);assert.deepEqual(q.choices,c.after.choices);assert.equal(a.correct,c.after.correct);assert.equal(a.source,c.source);assert.equal(a.page,c.page)}
console.log('PASS 400 questions / IDs / 4 options / answer keys / fragment & known synonyms / explanations / source metadata',stats,'multiple:',multi);
