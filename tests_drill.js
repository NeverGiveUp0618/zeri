/* 择日学习三阶降维特训（L1 正反对比 100 组 + L2 单项审日 48 课 + L3 三步连审 24 课）回归测试 */
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

let okN = 0, badN = 0;
const ok = (c, m) => { c ? (okN++, console.log('  ✓ ' + m)) : (badN++, console.log('  ✗ ' + m)); };

const dir = __dirname;
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const dom = new JSDOM(html, { url: 'https://nevergiveup0618.github.io/zeri/', runScripts: 'outside-only' });
const w = dom.window, doc = w.document;
w.scrollTo = () => {};
w.requestAnimationFrame = fn => fn();
['question-bank/data.js', 'question-bank/core.js', 'question-bank/glossary/data.js', 'question-bank/glossary/app.js',
 'question-bank/calculation/data.js', 'question-bank/calculation/app.js',
 'question-bank/drill/data.js', 'question-bank/drill/app.js', 'question-bank/app.js'].forEach(f => {
  w.eval(fs.readFileSync(path.join(dir, f), 'utf8'));
});

const D = w.ZERI_DRILL;
ok(D && D.contrast.length === 100 && D.micro.length === 48 && D.chain.length === 24, '择日三阶数据规模正确（100 / 48 / 24）');
ok(doc.querySelectorAll('.zd-grid3 .zd-card').length === 3, '择日题库首页顶部显示 L1/L2/L3 三阶入口');

w.ZeriQuiz.go('drill/contrast', true);
ok(!!doc.getElementById('zdCatSel') && doc.querySelectorAll('.zd-opt').length === 2, 'L1 显示单行专题下拉框与极速 2 选 1');
doc.querySelectorAll('.zd-opt')[0].click();
ok(!!doc.querySelector('#zdFb .zd-pair') && !!doc.getElementById('zdNext'), 'L1 作答后显示对比标签与解析');

w.ZeriQuiz.go('drill/micro', true);
ok(doc.querySelectorAll('.zd-cols .zd-col').length === 4 && !!doc.querySelector('.zd-focus'), 'L2 渲染四柱日课与单步聚焦提示');
doc.querySelectorAll('.zd-opt')[0].click();
ok(!!doc.getElementById('zdNext'), 'L2 单项审日作答正常');

w.ZeriQuiz.go('drill/chain', true);
ok(doc.querySelectorAll('.zd-step').length === 3, 'L3 显示三步连审进度条');
doc.querySelectorAll('.zd-opt')[0].click(); doc.getElementById('zdNext').click();
doc.querySelectorAll('.zd-opt')[0].click(); doc.getElementById('zdNext').click();
doc.querySelectorAll('.zd-opt')[0].click();
ok(!!doc.querySelector('#zdFb .zd-sum'), 'L3 连审 3 步后展示本课得分与总括');
const saved = JSON.parse(w.localStorage.getItem('zeri_drill') || '{}');
ok(Object.keys(saved).length === 3, '进度写入 zeri_drill（自动纳入云备份）');

console.log(`\n${badN ? '✗' : '✓'} 通过 ${okN} 项，失败 ${badN} 项`);
process.exit(badN ? 1 : 0);
