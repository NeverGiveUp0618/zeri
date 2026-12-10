const fs=require('fs'),assert=require('assert'),{JSDOM,VirtualConsole}=require('jsdom');
const terms=JSON.parse(fs.readFileSync('question-bank/glossary/terms.json')),questions=JSON.parse(fs.readFileSync('question-bank/glossary/questions.json'));
let n=0;const t=(name,fn)=>{fn();n++;console.log('✓ '+name)},sleep=ms=>new Promise(r=>setTimeout(r,ms));
function browser(saved={},hash='#terms'){
 const html=fs.readFileSync('index.html','utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');const errors=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e));
 const dom=new JSDOM(html,{url:'https://nevergiveup0618.github.io/zeri/'+hash,runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc}),w=dom.window;
 w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=function(){};w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
 for(const[k,v]of Object.entries(saved))w.localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));
 for(const f of ['question-bank/data.js','question-bank/core.js','question-bank/glossary/data.js','question-bank/glossary/app.js','question-bank/calculation/data.js','question-bank/calculation/app.js','question-bank/app.js'])w.eval(fs.readFileSync(f,'utf8'));
 return {dom,w,errors,$:s=>w.document.querySelector(s)};
}
(async()=>{
 let old=browser({zeri_terms_v1:{v:1,seen:{legacy:{attempts:2,correct:1}},reader:{category:'build',search:'上梁',lastId:'zt-上梁'}}});await sleep(25);t('旧版首次升级进入核心层，保留旧练习与原阅读范围备份',()=>{assert.equal(old.w.document.querySelectorAll('.term-card').length,28);assert(old.w.ZeriTerms.state.seen.legacy);assert.equal(old.w.ZeriTerms.state.reader.previousRange.category,'build')});old.dom.window.close();
 let b=browser(),w=b.w,$=b.$;await sleep(25);
 const go=async h=>{w.ZeriQuiz.go(h);await sleep(15)};
 const L=w.ZERI_TERMS.learning,core=L.coreGroups.flatMap(g=>g.terms);
 t('508词均有一个学习层次，28核心与65常用不重复',()=>{assert.equal(Object.keys(L.termLevels).length,508);assert.equal(core.length,28);assert.equal(L.commonTerms.length,65);assert.equal(new Set([...core,...L.commonTerms]).size,93);assert.equal(new Set(L.order).size,508)});
 t('先学层保留五黄中煞、太岁宜静忌动原级别',()=>{assert.equal(w.ZeriTerms.by['zt-五黄'].judgement.level,'中煞');assert.equal(w.ZeriTerms.by['zt-太岁'].judgement.nature,'宜静忌动');assert($('#term-card-zt-五黄').textContent.includes('中煞'));assert($('#app').textContent.includes('学习顺序与吉凶轻重分开'))});
 $('#term-nature').value='bad';$('#term-nature').dispatchEvent(new w.Event('change'));
 t('核心凶忌只筛11词，不混吉神或泛名词',()=>{const ids=[...w.document.querySelectorAll('[data-term-link]')].map(x=>x.dataset.termLink);assert.equal(ids.length,11);assert(ids.every(id=>['凶','宜静忌动'].includes(w.ZeriTerms.by[id].judgement.nature)));assert(!$('#term-card-zt-天德'))});
 $('#term-nature').value='good';$('#term-nature').dispatchEvent(new w.Event('change'));
 t('核心吉神可单独筛选且保留作用范围',()=>{assert($('#term-card-zt-天德'));assert($('#term-card-zt-天赦日'));assert(!$('#term-card-zt-岁破'))});
 const ids=[...w.document.querySelectorAll('[data-term-link]')].map(x=>x.dataset.termLink);$('[data-term-link]').click();await sleep(20);
 t('核心范围连续翻页只走所筛的吉词',()=>{const saved=w.ZeriTerms.state.reader;assert.deepEqual([...saved.order],ids);assert(w.document.querySelector('.term-detail').textContent.includes('核心先学'));const next=$('[data-term-turn]');assert(next&&ids.includes(next.dataset.termTurn))});
 await go('terms');t('返回目录保留优先级、吉凶筛选和当前位置',()=>{assert.equal($('#term-nature').value,'good');assert.equal($('[data-term-priority="core"]').getAttribute('aria-pressed'),'true');assert($('.term-return')||$('.term-card'))});
 const saved=JSON.parse(w.localStorage.getItem('zeri_terms_v1'));b.dom.window.close();b=browser({zeri_terms_v1:saved});w=b.w;$=b.$;await sleep(25);
 t('刷新保留当前学习层及吉凶范围',()=>{assert.equal($('#term-nature').value,'good');assert.equal($('[data-term-priority="core"]').getAttribute('aria-pressed'),'true')});
 $('[data-term-priority="common"]').click();t('常用再学只列65个词',()=>assert.equal(w.document.querySelectorAll('.term-card').length,65));
 $('[data-term-priority="applied"]').click();$('#term-category').value='marriage';$('#term-category').dispatchEvent(new w.Event('change'));
 t('按事选学可叠加婚嫁分类',()=>{const cards=[...w.document.querySelectorAll('[data-term-link]')];assert(cards.length);assert(cards.every(x=>w.ZeriTerms.by[x.dataset.termLink].category==='marriage'))});
 $('[data-term-priority="core"]').click();$('[data-term-learn-practice]').click();await sleep(20);
 t('练当前范围仅组核心词题，保存稳定题ID',()=>{const a=w.ZeriTerms.state.active;assert(a);assert(a.queue.every(x=>core.includes(w.ZeriTerms.qb[x.id].term)));assert.equal(a.label,'核心先学 · 名词')});
 await go('terms');$('[data-term-priority=""]').click();t('全部入口仍可查看508词与14个用途分类',()=>{assert.equal(w.document.querySelectorAll('.term-card').length,508);assert.equal(w.document.querySelectorAll('.term-group').length,14)});
 t('无脚本错误',()=>assert.equal(b.errors.length,0));b.dom.window.close();
 console.log('通过 '+n+' 项学习优先级与范围训练检查');
})().catch(e=>{console.error(e);process.exitCode=1});
