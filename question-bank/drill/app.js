(function () {
  'use strict';
  const KEY = 'zeri_drill';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let api = null;
  let state = {};
  let mode = 'contrast', activeCat = '全部', wrongOnly = false;
  let queue = [], idx = 0, roundOk = 0, roundWrongIds = [], stepIdx = 0, stepRes = [], streak = 0;

  function load() {
    try { state = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { state = {}; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }
  function data() { return window.ZERI_DRILL || { contrast: [], micro: [], chain: [] }; }

  function summary(prefix, total, fallback) {
    load();
    let done = 0, wrong = 0, okN = 0, allN = 0;
    for (const k in state) {
      if (!k.startsWith(prefix)) continue;
      const s = state[k] || {};
      if ((s.ok || 0) + (s.bad || 0) > 0) done++;
      if (s.wrong) wrong++;
      okN += (s.ok || 0); allN += (s.ok || 0) + (s.bad || 0);
    }
    if (!done) return fallback;
    const acc = allN ? Math.round(okN * 100 / allN) + '%' : '';
    return `已练 ${done}/${total}${acc ? ' · ' + acc : ''}${wrong ? ' · 错 ' + wrong : ''}`;
  }

  function pickList(m, catName, onlyWrong) {
    load();
    const all = data()[m] || [];
    const pool = all.filter(x => {
      if (catName && catName !== '全部' && x.cat !== catName) return false;
      if (onlyWrong && !(state[x.id] && state[x.id].wrong)) return false;
      return true;
    });
    pool.sort((a, b) => {
      const sa = state[a.id] || {}, sb = state[b.id] || {};
      const wa = sa.wrong ? 1 : 0, wb = sb.wrong ? 1 : 0;
      if (wa !== wb) return wb - wa;
      if (wa && (sb.bad || 0) !== (sa.bad || 0)) return (sb.bad || 0) - (sa.bad || 0);
      const ua = ((sa.ok || 0) + (sa.bad || 0)) === 0 ? 1 : 0;
      const ub = ((sb.ok || 0) + (sb.bad || 0)) === 0 ? 1 : 0;
      if (ua !== ub) return ub - ua;
      return (sa.last || 0) - (sb.last || 0);
    });
    const limit = m === 'chain'
      ? ((catName === '全部' && !onlyWrong) ? 5 : pool.length)
      : ((catName === '全部' && !onlyWrong) ? 12 : pool.length);
    return pool.slice(0, limit);
  }

  const WX_CLS = { 甲: 'wx-m', 乙: 'wx-m', 寅: 'wx-m', 卯: 'wx-m', 丙: 'wx-h', 丁: 'wx-h', 巳: 'wx-h', 午: 'wx-h', 戊: 'wx-t', 己: 'wx-t', 辰: 'wx-t', 戌: 'wx-t', 丑: 'wx-t', 未: 'wx-t', 庚: 'wx-j', 辛: 'wx-j', 申: 'wx-j', 酉: 'wx-j', 壬: 'wx-s', 癸: 'wx-s', 亥: 'wx-s', 子: 'wx-s' };
  function gzSpan(ch) { return `<b class="${WX_CLS[ch] || ''}">${esc(ch)}</b>`; }
  function panHtml(it) {
    const labels = ['年柱', '月柱', '日柱', '时柱'];
    const ps = it.pillars || [];
    return `<div class="zd-pan">
      <div class="zd-pan-top"><span>${esc(it.use || '日课审定')}</span><span>${esc(it.shan || '')}</span></div>
      <div class="zd-cols">${ps.map((p, i) => `<div class="zd-col"><small>${labels[i] || ''}</small>${gzSpan(p.charAt(0))}${gzSpan(p.charAt(1))}</div>`).join('')}</div>
    </div>`;
  }

  function barHtml(all) {
    const cats = [...new Set(all.map(x => x.cat).filter(Boolean))];
    const wrongN = all.filter(x => state[x.id] && state[x.id].wrong).length;
    const opts = [`<option value="全部" ${!wrongOnly && activeCat === '全部' ? 'selected' : ''}>专题：全部 (${all.length})</option>`]
      .concat(cats.map(c => {
        const n = all.filter(x => x.cat === c).length;
        return `<option value="${esc(c)}" ${!wrongOnly && activeCat === c ? 'selected' : ''}>${esc(c)} (${n})</option>`;
      }));
    const wBtn = wrongN
      ? `<button type="button" class="btn small ${wrongOnly ? 'primary' : ''}" id="zdWrongBtn">${mode === 'chain' ? '错课' : '错题'} ${wrongN}</button>`
      : '';
    return `<div class="zd-bar"><select id="zdCatSel" class="zd-sel" aria-label="切换专题">${opts.join('')}</select>${wBtn}</div>`;
  }

  function bindBar(all) {
    const sel = $('#zdCatSel');
    if (sel) sel.onchange = () => {
      activeCat = sel.value || '全部'; wrongOnly = false;
      queue = pickList(mode, activeCat, false); idx = 0; roundOk = 0; roundWrongIds = []; stepIdx = 0; stepRes = [];
      draw();
    };
    const wb = $('#zdWrongBtn');
    if (wb) wb.onclick = () => {
      wrongOnly = !wrongOnly;
      queue = pickList(mode, wrongOnly ? '全部' : activeCat, wrongOnly); idx = 0; roundOk = 0; roundWrongIds = []; stepIdx = 0; stepRes = [];
      draw();
    };
  }

  function page(html) {
    $('#app').innerHTML = html;
    document.querySelectorAll('.nav button').forEach(b => b.setAttribute('aria-current', b.dataset.view === 'bank' ? 'page' : 'false'));
    window.scrollTo(0, 0);
  }

  function drawChain(all) {
    const it = queue[idx], steps = it.steps || [], cur = steps[stepIdx];
    const flip = Math.random() < 0.5;
    const opts = flip ? [{ t: cur.w, ok: false }, { t: cur.a, ok: true }] : [{ t: cur.a, ok: true }, { t: cur.w, ok: false }];
    const stepBar = `<div class="zd-steps">${steps.map((s, si) => {
      const cls = si < stepIdx ? (stepRes[si] ? 'ok' : 'bad') : (si === stepIdx ? 'now' : '');
      const mk = si < stepIdx ? (stepRes[si] ? '✓ ' : '✗ ') : '';
      return `<div class="zd-step ${cls}">${mk}${esc(s.label)}</div>`;
    }).join('')}</div>`;

    page(`<div class="reading">
      <div class="back-row"><a href="#bank">← 返回题库</a><span class="muted">L3 三步连审 · 第 ${idx + 1}/${queue.length} 课${streak >= 2 ? ' · 🔥连对' + streak : ''}</span></div>
      ${barHtml(all)}
      <div class="zd-prog"><i style="width:${Math.round(((idx + stepIdx / 3) / queue.length) * 100)}%"></i></div>
      <section class="question-card">
        ${panHtml(it)}${stepBar}
        <div class="zd-focus">${esc(cur.focus)}</div>
        <h1>${esc(cur.q)}</h1>
        <div class="options">${opts.map((o, i) => `<button type="button" class="option zd-opt" data-di="${i}"><span class="letter">${i === 0 ? 'A' : 'B'}</span><span>${esc(o.t)}</span></button>`).join('')}</div>
      </section>
      <div id="zdFb" hidden></div>
    </div>`);
    bindBar(all);

    let done = false;
    document.querySelectorAll('.zd-opt').forEach(btn => {
      btn.onclick = () => {
        if (done) return; done = true;
        const pick = opts[+btn.dataset.di];
        stepRes[stepIdx] = !!pick.ok;
        streak = pick.ok ? streak + 1 : 0;
        btn.classList.add(pick.ok ? 'correct' : 'wrong');
        if (!pick.ok) document.querySelectorAll('.zd-opt').forEach(b2 => { if (opts[+b2.dataset.di].ok) b2.classList.add('correct'); });

        const isLast = stepIdx + 1 >= steps.length;
        let sumHtml = '';
        if (isLast) {
          const got = stepRes.filter(Boolean).length;
          const allOk = got === steps.length;
          if (allOk) roundOk++; else if (!roundWrongIds.includes(it.id)) roundWrongIds.push(it.id);
          const rec = state[it.id] || { ok: 0, bad: 0, last: 0, wrong: 0 };
          rec.last = Date.now();
          if (allOk) { rec.ok = (rec.ok || 0) + 1; rec.wrong = 0; }
          else { rec.bad = (rec.bad || 0) + 1; rec.wrong = 1; }
          state[it.id] = rec; save();
          sumHtml = `<div class="zd-sum"><b>本课 3 步得分：${got} / 3</b><div>${esc(it.summary || '')}</div></div>`;
        }
        const fb = $('#zdFb');
        fb.hidden = false;
        fb.className = 'feedback' + (pick.ok ? '' : ' incorrect');
        fb.innerHTML = `<h2>${pick.ok ? '✅ 这一步判对了' : '❌ 这一步差一点'}</h2><p class="explanation">${esc(cur.e)}</p>${sumHtml}<div class="next-row"><button type="button" class="btn primary" id="zdNext">${!isLast ? `进入第 ${stepIdx + 2} 步 →` : (idx + 1 < queue.length ? '下一课 →' : '看本组成绩 →')}</button></div>`;
        $('#zdNext').onclick = () => {
          if (!isLast) { stepIdx++; drawChain(all); }
          else { idx++; stepIdx = 0; stepRes = []; draw(); }
        };
      };
    });
  }

  function draw() {
    const all = data()[mode] || [];
    const title = mode === 'chain' ? 'L3 三步连贯审课' : (mode === 'micro' ? 'L2 单项审日微练' : 'L1 高频正反对比');
    if (!queue.length) {
      page(`<div class="reading"><div class="back-row"><a href="#bank">← 返回题库</a><span class="muted">${title}</span></div>${barHtml(all)}<section class="panel"><p class="empty">${wrongOnly ? '🎉 当前没有待巩固的错题啦！切回「全部」继续练习。' : '暂无题目'}</p></section></div>`);
      bindBar(all); return;
    }
    if (idx >= queue.length) {
      const acc = Math.round(roundOk * 100 / queue.length);
      const nextM = mode === 'chain' ? 'contrast' : (mode === 'micro' ? 'chain' : 'micro');
      const nextT = mode === 'chain' ? '⚡ L1 正反对比' : (mode === 'micro' ? '🔗 L3 三步连审' : '🎯 L2 单项审日');
      page(`<div class="reading"><div class="back-row"><a href="#bank">← 返回题库</a><span class="muted">${title}</span></div>${barHtml(all)}<section class="hero"><h1>本组完成：${mode === 'chain' ? '全对' : '答对'} ${roundOk} / ${queue.length}（${acc}%）</h1><div class="actions"><button type="button" class="btn primary" id="zdAgain">再来一组</button>${roundWrongIds.length ? `<button type="button" class="btn" id="zdRedo">重练错项 (${roundWrongIds.length})</button>` : ''}<a class="btn" href="#drill/${nextM}">切到 ${nextT}</a></div></section></div>`);
      bindBar(all);
      $('#zdAgain').onclick = () => { queue = pickList(mode, activeCat, wrongOnly); idx = 0; roundOk = 0; roundWrongIds = []; stepIdx = 0; stepRes = []; draw(); };
      const r = $('#zdRedo');
      if (r) r.onclick = () => { queue = all.filter(x => roundWrongIds.includes(x.id)); idx = 0; roundOk = 0; roundWrongIds = []; stepIdx = 0; stepRes = []; draw(); };
      return;
    }
    if (mode === 'chain') return drawChain(all);

    const it = queue[idx];
    const flip = Math.random() < 0.5;
    const opts = flip ? [{ t: it.w, ok: false }, { t: it.a, ok: true }] : [{ t: it.a, ok: true }, { t: it.w, ok: false }];

    page(`<div class="reading">
      <div class="back-row"><a href="#bank">← 返回题库</a><span class="muted">${title} · 第 ${idx + 1}/${queue.length} 题${streak >= 2 ? ' · 🔥连对' + streak : ''}</span></div>
      ${barHtml(all)}
      <div class="zd-prog"><i style="width:${Math.round((idx / queue.length) * 100)}%"></i></div>
      <section class="question-card" data-qid="${esc(it.id)}">
        <span class="badge">${esc(it.cat)} · 极速 2 选 1</span>
        ${mode === 'micro' ? panHtml(it) + `<div class="zd-focus">${esc(it.focus)}</div>` : ''}
        <h1>${esc(it.q)}</h1>
        <div class="options">${opts.map((o, i) => `<button type="button" class="option zd-opt" data-di="${i}"><span class="letter">${i === 0 ? 'A' : 'B'}</span><span>${esc(o.t)}</span></button>`).join('')}</div>
      </section>
      <div id="zdFb" hidden></div>
    </div>`);
    bindBar(all);

    let done = false;
    document.querySelectorAll('.zd-opt').forEach(btn => {
      btn.onclick = () => {
        if (done) return; done = true;
        const pick = opts[+btn.dataset.di];
        const rec = state[it.id] || { ok: 0, bad: 0, last: 0, wrong: 0 };
        rec.last = Date.now();
        if (pick.ok) {
          roundOk++; streak++; rec.ok = (rec.ok || 0) + 1; rec.wrong = 0;
          btn.classList.add('correct');
        } else {
          streak = 0;
          if (!roundWrongIds.includes(it.id)) roundWrongIds.push(it.id);
          rec.bad = (rec.bad || 0) + 1; rec.wrong = 1;
          btn.classList.add('wrong');
          document.querySelectorAll('.zd-opt').forEach(b2 => { if (opts[+b2.dataset.di].ok) b2.classList.add('correct'); });
        }
        state[it.id] = rec; save();
        const fb = $('#zdFb');
        fb.hidden = false;
        fb.className = 'feedback' + (pick.ok ? '' : ' incorrect');
        fb.innerHTML = `${it.pair ? `<div class="zd-pair">${esc(it.pair)}</div>` : ''}<h2>${pick.ok ? '✅ 判对了' : '❌ 差一点，记下这条对比'}</h2><p class="explanation">${esc(it.e)}</p><div class="next-row"><button type="button" class="btn primary" id="zdNext">${idx + 1 < queue.length ? '下一题 →' : '看本组成绩 →'}</button></div>`;
        $('#zdNext').onclick = () => { idx++; draw(); };
      };
    });
  }

  window.ZeriDrill = {
    init(host) { api = host; load(); },
    homeHtml() {
      const d = data();
      return `<section class="zd-grid3" aria-label="三阶特训">
        <a class="zd-card" href="#drill/contrast"><b>⚡ L1 正反对比</b><small>${esc(summary('zr_ct_', d.contrast.length || 100, (d.contrast.length || 100) + ' 组排雷对比 · 2选1'))}</small></a>
        <a class="zd-card" href="#drill/micro"><b>🎯 L2 单项审日</b><small>${esc(summary('zr_mc_', d.micro.length || 48, (d.micro.length || 48) + ' 个真日课 · 单步练'))}</small></a>
        <a class="zd-card" href="#drill/chain"><b>🔗 L3 三步连审</b><small>${esc(summary('zr_ch_', d.chain.length || 24, (d.chain.length || 24) + ' 个实战课 · 3步串线'))}</small></a>
      </section>`;
    },
    render(route) {
      if (!route || !route.startsWith('drill/')) return false;
      const m = route.split('/')[1];
      if (!['contrast', 'micro', 'chain'].includes(m)) return false;
      load();
      mode = m; activeCat = '全部'; wrongOnly = false;
      queue = pickList(mode, activeCat, false); idx = 0; roundOk = 0; roundWrongIds = []; stepIdx = 0; stepRes = [];
      draw();
      return true;
    }
  };
})();
