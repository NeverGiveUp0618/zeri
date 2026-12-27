(function(){
'use strict';
const D=window.ZERI_BANK,C=window.ZeriQuizCore,$=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const questions=D.questions,byId=Object.fromEntries(questions.map(q=>[q.id,q])),books=D.catalog.books,bookBy=Object.fromEntries(books.map(b=>[b.id,b])),chapters=Object.fromEntries(books.flatMap(b=>b.chapters.map(c=>[c.id,{...c,book:b.id}])));
let state,route='',wrongStatus='active',wrongBook='',wrongChapter='',noteLoc=null,toastTimer;
function save(){try{localStorage.setItem(C.KEY,JSON.stringify(state));$('#storage-warning').hidden=true}catch{$('#storage-warning').hidden=false}}
function toast(t){$('#toast').textContent=t;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,3200)}
const active=()=>C.resume(state.active,byId);
const filter=(f={})=>questions.filter(q=>(!f.book||q.book===f.book)&&(!f.chapter||q.chapter===f.chapter)&&(!f.topic||q.topic===f.topic));
function sourceLabel(q){return `${bookBy[q.book].title} · ${chapters[q.chapter].title} · PDF第${q.page}页`}
function sourceLink(q){const from=route==='quiz'?'quiz':route==='results'?'results':'wrong';return `<a class="source-link" href="#source/${encodeURIComponent(q.id)}/${from}">回看原教材 → ${esc(sourceLabel(q))}</a>`}
function btn(text,action,cls=''){return `<button class="btn ${cls}" data-action="${action}">${text}</button>`}
function newPool(){for(const b of books)for(const c of b.chapters){const qs=filter({chapter:c.id}).filter(q=>!state.seen[q.id]);if(qs.length)return qs.sort((a,b)=>a.page-b.page)}return []}
function countSeen(qs){return qs.filter(q=>state.seen[q.id]).length}
function nav(view){document.querySelectorAll('.nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.view===view?'page':'false'))}
function go(hash,replace=false){const url='#'+hash;if(replace){history.replaceState(null,'',url);render()}else if(location.hash===url)render();else location.hash=hash}
function page(html,view){$('#app').innerHTML=html;nav(view);window.scrollTo(0,0)}
function home(){
 const a=active(),seen=countSeen(questions),wr=questions.filter(q=>state.wrong[q.id]?.active).length,due=C.due(questions,state).length;
 page(`${window.ZeriDrill?window.ZeriDrill.homeHtml():''}<section class="hero"><div class="eyebrow">原教材配套练习</div><h1>读到哪一章，就练哪一章</h1><p>选教材与章节，逐题作答。答后看解析，点出处回原页。</p><div class="actions">${a?btn('继续本组 · '+(a.index+1)+' / '+a.queue.length,'resume','primary'):btn('综合练习','mixed','primary')}${a?btn('综合练习','mixed'):''}<a class="btn" href="#wrong">刷错题 · ${wr}</a></div><p class="muted">${questions.length}道教材题，答后看解析，不懂再回原页。</p></section><div class="actions"><a class="btn" href="#calculation">练推算</a></div><div class="toolbar"><h2>按原教材章节练</h2>${sizePicker()}</div><input class="search" id="book-search" type="search" placeholder="搜索章节或知识点，如安床、三煞" aria-label="搜索教材章节"><div id="book-list">${bookList('')}</div><p class="notice">选教材或章节开始刷题，答错自动进错题本。</p>`,'bank');
 $('#book-search').addEventListener('input',e=>$('#book-list').innerHTML=bookList(e.target.value.trim()));
}
function sizePicker(){return `<label>每组 <select id="group-size" aria-label="每组题数">${[10,20,40].map(n=>`<option value="${n}" ${state.size===n?'selected':''}>${n}题</option>`).join('')}</select></label>`}
function bookList(search){return books.map(b=>{const all=filter({book:b.id}),cs=b.chapters.map(c=>{const qs=filter({chapter:c.id});return {c,qs}}).filter(({c,qs})=>qs.length&&(!search||(b.title+c.title+qs.map(q=>q.topic+' '+q.q).join(' ')).includes(search)));if(!cs.length)return '';return `<details class="book" ${search?'open':''}><summary><b>${esc(b.title)}</b><small>${all.length}题 · 已练${countSeen(all)}</small></summary><div class="chapters">${cs.map(({c,qs})=>`<button class="chapter" data-chapter="${c.id}"><b>${esc(c.title)}</b><div class="meta"><span>${qs.length}题 · 已练${countSeen(qs)}</span><span>PDF ${c.start}—${c.end}页</span></div><div class="meter"><i style="width:${countSeen(qs)/qs.length*100}%"></i></div></button>`).join('')}</div></details>`}).join('')||'<p class="empty">没有匹配章节，换一个词试试。</p>'}
function chapterView(id){const c=chapters[id];if(!c)return go('bank',true);const qs=filter({chapter:id}),topics=[...new Set(qs.map(q=>q.topic))];
 page(`<div class="back-row"><a href="#bank">← 教材目录</a>${sizePicker()}</div><section class="panel"><p class="muted">${esc(bookBy[c.book].title)}</p><h1>${esc(c.title)}</h1><p class="muted">PDF第${c.start}—${c.end}页 · ${qs.length}题 · 已练${countSeen(qs)}题</p><div class="actions">${btn('练这一章','chapter-start','primary')}</div><h2 style="margin-top:26px">按知识点练</h2><div class="subtopics">${topics.map(t=>`<button class="btn" data-topic="${esc(t)}" data-ch="${id}">${esc(t)} · ${qs.filter(q=>q.topic===t).length}</button>`).join('')}</div><p class="notice">题数不足每组设置时，按实际题数出题。题目不重复凑数。</p></section>`,'bank');
}
function begin(qs,config){if(!qs.length)return toast('这里暂时没有待练题。');const a=active();if(a){showSwitch(()=>launch(qs,config));return}launch(qs,config)}
function launch(qs,config){if(!qs.length)return toast('当前范围没有新的待练题。');state.active=C.start(qs,state,{...config,size:state.size});save();go('quiz')}
function showSwitch(fn){const d=$('#switch-dialog');d.showModal();$('#keep-round').onclick=()=>{d.close();go('quiz')};$('#replace-round').onclick=()=>{d.close();fn()}}
function currentQuestion(){const s=state.active;return s&&byId[s.queue[s.index]?.id]}
function quiz(){const s=active();if(!s){if(state.active?.done)return results();return go('bank',true)}const item=s.queue[s.index],q=byId[item.id],ans=s.answers[s.index],r=C.score(s);noteLoc={v:'qbank',id:q.id};
 page(`<div class="reading"><div class="back-row"><a href="#bank">← 暂停，回题库</a><span class="muted">进度自动保存</span></div><div class="quiz-head"><span class="label">${esc(s.label)}</span><span class="quiz-progress">第 ${s.index+1} / ${s.queue.length} 题</span></div><div class="meter"><i style="width:${s.index/s.queue.length*100}%"></i></div><section class="question-card" data-qid="${esc(q.id)}"><span class="badge">${esc(q.topic)}${item.retry?' · 再练一次':''}</span><h1>${esc(q.q)}</h1><div class="options">${item.opts.map((x,i)=>`<button class="option ${ans?(x===q.a?'correct':x===ans.chosen?'wrong':''):''}" data-answer="${i}" ${ans?'disabled':''}><span class="letter">${'ABCD'[i]}</span><span>${esc(x)}</span></button>`).join('')}</div></section>${ans?`<section class="feedback ${ans.ok?'':'incorrect'}" aria-live="polite"><h2>${ans.ok?'答对了':item.retry?'这次仍答错了':'已记入错题本'}</h2><p class="answer">正确答案：${esc(q.a)}</p><p class="explanation">${esc(q.e)}</p>${sourceLink(q)}<div class="next-row">${btn(s.index+1===s.queue.length?'完成本组':'下一题 →','next','primary')}</div></section>`:'<p class="muted">选一项作答，之后再显示答案和出处。</p>'}</div>`,'bank');
}
function choose(i){const s=active(),q=currentQuestion();if(!s||!q)return;const y=window.scrollY;if(C.answer(state,s,q,s.queue[s.index].opts[i])){save();quiz();window.scrollTo(0,y);requestAnimationFrame(()=>$('.feedback')?.scrollIntoView({block:'nearest'}))}}
function results(){const s=state.active;if(!s)return go('bank',true);const r=C.score(s);
 page(`<div class="reading"><section class="hero"><h1>本组答对 ${r.correct} / ${r.total} 题</h1><div class="actions">${r.wrong.length?btn('再刷本组错题','round-wrong','primary'):''}${btn('再来一组','again',r.wrong.length?'':'primary')}<a class="btn" href="#wrong">刷错题</a><a class="btn" href="#bank">回题库</a></div></section></div>`,'bank');
}
function wrongQs(){return questions.filter(q=>!!state.wrong[q.id]&&state.wrong[q.id].active&&(!wrongBook||q.book===wrongBook)&&(!wrongChapter||q.chapter===wrongChapter)).sort((a,b)=>state.wrong[b.id].at-state.wrong[a.id].at)}
function wrongTabs(current){return `<div class="wrong-tabs" aria-label="错题类型">${[['wrong','教材',questions.filter(q=>state.wrong[q.id]?.active).length],['terms-wrong','名词',window.ZeriTerms?.countWrong()||0],['calc-wrong','推算',window.ZeriCalc?.countWrong()||0]].map(([id,title,n])=>`<a class="btn ${current===id?'primary':''}" href="#${id}" ${current===id?'aria-current="page"':''}>${title} · ${n}</a>`).join('')}</div>`}
function wrong(){const qs=wrongQs();
 page(`<h1>错题本</h1>${wrongTabs('wrong')}<section class="panel wrong-start"><p>当前 ${qs.length} 道错题</p>${qs.length?btn('开始刷错题','wrong-start','primary'):'<a class="btn primary" href="#bank">去练题</a>'}<p class="notice">连续两轮答对会自动移出，也可手动移出。</p></section><details class="book"><summary>筛选教材、章节</summary><div class="filters wrong-filter"><select id="wrong-book" aria-label="错题教材"><option value="">全部教材</option>${books.map(b=>`<option value="${b.id}" ${wrongBook===b.id?'selected':''}>${esc(b.title)}</option>`).join('')}</select><select id="wrong-chapter" aria-label="错题章节"><option value="">全部章节</option>${Object.values(chapters).filter(c=>(!wrongBook||c.book===wrongBook)&&questions.some(q=>q.chapter===c.id&&state.wrong[q.id]?.active)).map(c=>`<option value="${c.id}" ${wrongChapter===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}</select></div></details>${qs.map(q=>`<section class="wrong-card" data-qid="${esc(q.id)}"><details><summary>${esc(q.q)}</summary><p class="muted">上次选：${esc(state.wrong[q.id].chosen)}</p><p>正确答案：${esc(q.a)}</p><p class="explanation">${esc(q.e)}</p>${sourceLink(q)}</details><div class="actions" style="margin-top:15px"><button class="btn small" data-practice="${esc(q.id)}">重练这题</button><button class="btn small" data-resolve="${esc(q.id)}">移出错题</button></div></section>`).join('')||'<p class="empty">没有待刷错题。</p>'}`,'wrong');
 $('#wrong-book').onchange=e=>{wrongBook=e.target.value;wrongChapter='';wrong()};$('#wrong-chapter').onchange=e=>{wrongChapter=e.target.value;wrong()};
}
function records(){return go('wrong',true)}
function source(id){const q=byId[id];if(!q)return go('bank',true);noteLoc={v:'qbank-source',id};const requested=route.split('/')[2],back=['quiz','results','wrong'].includes(requested)?requested:active()?'quiz':state.active?.done?'results':'wrong';
 page(`<div class="reading"><div class="back-row"><a href="#${back}">返回</a><span class="badge">原教材回查</span></div><section class="source-card"><p class="muted">${esc(bookBy[q.book].title)}</p><h1>${esc(chapters[q.chapter].title)}</h1><p class="muted">《择日合集》PDF第${q.page}页</p><h2>本题知识点</h2><p>${esc(q.q)}</p><p class="explanation">${esc(q.e)}</p><h2>对应原文</h2><blockquote>${esc(q.quote)}</blockquote>${q.page===10?'<p class="notice">本页仅用于核对五行行；原表阴阳行有误排，不据此判阴阳。</p>':q.page===1282?'<p class="notice">本页“元辰火”与金山、乙庚化金不符。本题只核番化前的元辰干组。</p>':''}<div class="toolbar"><h2>原页</h2>${btn('放大原页','zoom-page','small')}</div><div class="page-scroll"><img id="source-image" src="question-bank/pages/p${String(q.page).padStart(4,'0')}.webp" alt="择日合集PDF第${q.page}页原页" loading="eager"></div><p id="page-error" class="page-error" hidden>这页暂未加载成功。联网查看一次后可离线回看；也可在自己的合集PDF中翻到第${q.page}页。</p><p class="notice">查看后返回仍停在原题，答案与本组进度会保留。</p></section></div>`,'bank');const img=$('#source-image'),error=$('#page-error');img.onerror=()=>{error.hidden=false;img.hidden=true};
}
function render(){try{route=decodeURIComponent(location.hash.slice(1))}catch{route='bank'}noteLoc=null;
 const oldRecords={records:'wrong','term-records':'terms-wrong','calc-records':'calc-wrong'};if(oldRecords[route])return go(oldRecords[route],true);
 const termHandled=window.ZeriTerms?.render(route),calcHandled=window.ZeriCalc?.render(route),drillHandled=window.ZeriDrill?.render(route);if(termHandled||calcHandled||drillHandled)return;
 const [view,id]=route.split('/');if(view==='chapter')chapterView(id);else if(view==='quiz')quiz();else if(view==='results')results();else if(view==='wrong')wrong();else if(view==='records')records();else if(view==='source')source(id);else home();
}
window.addEventListener('click',e=>{const card=e.target.closest?.('.wrong-card[data-qid]');if(card)noteLoc={v:'qbank',id:card.dataset.qid}},true);
document.addEventListener('change',e=>{if(e.target.id==='group-size'){state.size=+e.target.value;save()}});
document.addEventListener('click',e=>{
 const view=e.target.closest('[data-view]');if(view){go(view.dataset.view,true);return}
 const ch=e.target.closest('[data-chapter]');if(ch)return go('chapter/'+ch.dataset.chapter);
 const topic=e.target.closest('[data-topic]');if(topic){const f={chapter:topic.dataset.ch,topic:topic.dataset.topic};return begin(filter(f),{label:chapters[f.chapter].title+' · '+f.topic,filter:f})}
 const opt=e.target.closest('[data-answer]');if(opt)return choose(+opt.dataset.answer);
 const status=e.target.closest('[data-wrong-status]');if(status){wrongStatus=status.dataset.wrongStatus;return wrong()}
 const resolve=e.target.closest('[data-resolve]');if(resolve){const w=state.wrong[resolve.dataset.resolve];w.active=false;w.streak=0;save();return wrong()}
 const practice=e.target.closest('[data-practice]');if(practice){const q=byId[practice.dataset.practice];return begin([q],{mode:'wrong',label:'错题重练 · '+q.topic,filter:{ids:[q.id]}})}
 const action=e.target.closest('[data-action]')?.dataset.action;if(!action)return;
 if(action==='resume')return go('quiz');
 if(action==='mixed')return begin(questions,{mode:'random',label:'综合练习'});
 if(action==='new'){const qs=newPool();return begin(qs,{mode:'new',label:'学新题 · '+(qs[0]?chapters[qs[0].chapter].title:''),filter:{chapter:qs[0]?.chapter}})}
 if(action==='due')return begin(C.due(questions,state),{mode:'due',label:'今日复习'});
 if(action==='chapter-start'){const f={chapter:route.split('/')[1]};return begin(filter(f),{label:chapters[f.chapter].title,filter:f})}
 if(action==='wrong-start')return begin(wrongQs(),{mode:'wrong',label:'错题本 · '+(wrongBook?bookBy[wrongBook].title:'当前筛选'),filter:{ids:wrongQs().map(q=>q.id)}});
 if(action==='next'){const s=active();if(s&&C.next(state,s)){save();go(s.done?'results':'quiz')}return}
 if(action==='again'){const s=state.active,f=s.filter||{},qs=f.ids?f.ids.map(id=>byId[id]).filter(Boolean):s.mode==='due'?C.due(questions,state):s.mode==='new'?newPool():filter(f);return launch(qs,{mode:s.mode,label:s.mode==='new'?'学新题 · '+(qs[0]?chapters[qs[0].chapter].title:'已学完'):s.label,filter:s.mode==='new'?{chapter:qs[0]?.chapter}:f})}
 if(action==='round-wrong'){const s=state.active,ids=C.score(s).wrong;return launch(ids.map(id=>byId[id]),{mode:'retry',label:'本组错题专练',filter:{ids}})}
 if(action==='zoom-page'){const big=$('.page-scroll').classList.toggle('zoomed');e.target.textContent=big?'适应屏幕':'放大原页'}
});
document.addEventListener('keydown',e=>{if(e.repeat||$('#switch-dialog').open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.target.closest('button,a,summary'))return;if(route!=='quiz')return;const s=active();if(!s)return;if(s.answers[s.index]&&['Enter','ArrowRight',' '].includes(e.key)){e.preventDefault();document.querySelector('[data-action="next"]')?.click()}else if(!s.answers[s.index]&&/^[1-4]$/.test(e.key)){e.preventDefault();choose(+e.key-1)}});
window.YGN_HOOK={loc:()=>window.ZeriCalc?.loc||window.ZeriTerms?.loc||noteLoc,label:()=>window.ZeriCalc?.loc?window.ZeriCalc.label():window.ZeriTerms?.loc?window.ZeriTerms.label():noteLoc&&byId[noteLoc.id]?'择日题库 · '+byId[noteLoc.id].topic:'择日题库',go:l=>{if(window.ZeriCalc?.noteGo(l))return;if(window.ZeriTerms?.noteGo(l))return;if(l?.v==='qbank'||l?.v==='qbank-source'){if(byId[l.id])go('source/'+encodeURIComponent(l.id));return}if(l?.id?.startsWith('zr-')||l?.id?.startsWith('zp-'))location.href='archive-course.html#'+l.id+(l.sec?'~'+l.sec:'')},blocks:'.explanation'};
window.addEventListener('hashchange',render);window.addEventListener('pagehide',()=>{if(state)save()});
function mountTools(){const h=document.querySelector('.top');let box=h.querySelector('.header-actions');if(!box){box=document.createElement('div');box.className='header-actions';box.appendChild(h.querySelector('a'));h.appendChild(box)}for(const id of ['ygnBtn','ygReaderBtn']){const b=document.getElementById(id);if(b&&b.parentElement!==box)box.appendChild(b)}}
async function init(){mountTools();if(window.YG?.ready)await window.YG.ready;state=C.read(localStorage);if(!C.resume(state.active,byId)&&!state.active?.done)state.active=null;window.ZeriQuiz={get state(){return state},byId,sourceLabel,filter,go,render,wrongTabs,start:begin};window.ZeriTerms?.init(window.ZeriQuiz);window.ZeriCalc?.init(window.ZeriQuiz);window.ZeriDrill?.init(window.ZeriQuiz);if(active()&&(!location.hash||location.hash==='#quiz'))go('quiz',true);else render();$('#loading')?.remove()}
init();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
