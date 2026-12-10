# 择日题库

现站以原教材配套题库为主，另有名词解释及解释后的选择题训练，不以自编课程为学习主线。入口保持 https://nevergiveup0618.github.io/zeri/ 。

## 做题方式

- 按《择日合集》内原教材、原课时与知识点分类；目前1413题、72个有题原章节。
- 每次一题、四选一，答后保留解析，手动下一题；每题可回对应原页，返回不丢题。
- 每组10/20/40题；数量不足按实际出题，不重复凑数。章节练顺序为未做→上次错→最久没练；综合随机混练；学新题按原教材章节顺序推进。
- 答错自动入错题本，可按教材、章节筛选，单题重练或整组重练。本组末尾回炉一次，不重复计入首答成绩。错题连续两个独立组首答正确后转已订正，或由使用者手动切换；历史不删除。
- 支持今日到期复习、做题记录、刷新断点、键盘1—4选项及答后Enter/右箭头下一题。原页放大只在图片容器内滚动。
- 同一全科笔记本可保存解析并回出处。阅读与笔记按钮移入页头，不覆盖题面和答案。

## 内容与构建

- `question-bank/questions.json`：题目源。稳定ID与rev，包含原教材/章节、考点、页码、正解、三个干扰项、解析、原文短依据。
- `question-bank/sources.json`：原课程目录，章ID由原课起始页稳定命名。不用旧34章为原教材章节。
- `question-bank/出题规范.md`：用户的八字日练出题规则在择日题库的执行约束。
- `question-bank/data.js`：构建产物，勿手改。`core.js`管组题、判分、回炉、复习和稳定ID；`app.js`管视图与共享笔记。
- `question-bank/pages/`：556张实际引用原页，1500像素宽WebP；仅查看时加载，浏览过的页面可缓存离线。未上传125.6MB整份PDF或_src文字层。
- `question-bank/page-assets.json`：原页素材尺寸与哈希。

```sh
/Users/xiaojin/.homebrew/bin/python3 build_question_bank.py
/Users/xiaojin/.homebrew/bin/python3 audit_question_bank.py
NODE_PATH=../bazi-course/node_modules node tests_question_bank.js
node tests_question_sw.js
```

有本地`_src/pages.json`时，构建与审计核1404题文字层短依据；9题来自无文字层的PDF1630说明，另以`question-bank/image-evidence.json`所登记的已核读短段、页码和原图SHA校验。未转录的扫描表格不能自动作为依据。无本地文字源时明确跳过该层。重做原页素材：`build_question_pages.py /绝对路径/原合集.pdf`，需PyMuPDF与Pillow。不按浏览器端数据反写题目JSON，不通过数组下标识别错题，不用自动截断答案消除长度提示。

当前覆盖与未收部分、原文误排、核验结果见[题库复核记录](题库复核记录.md)。没有将全部1832页都编成题；原文争议不设唯一答案。

## 记录与旧站接续

新题库只写`zeri_qbank_v1`，保存按题ID的首答统计、错题、到期、组记录及未完断点；`zeri_`前缀仍在既有guard镜像采集范围。初始化等待镜像恢复，不清旧键，不擅自把旧题作答映射为新题成绩。全科笔记仍用`ygn_v1`。

旧34章、16项目、160题及全部原课程源码保留，旧笔记可由钩子打开`archive-course.html`回原章；主站不列旧课程或速查入口。完整旧站恢复点为`bb63fe6`，本地分支`archive/course-20261121`；详见[旧站接续说明](旧站接续说明.md)。旧课程回归脚本保留供历史维护，不作为本轮新入口的验收脚本。

SW为`zeri-v45-calculation-practice`，只预缓存新题库核心及可选共享模块；只删除`zeri-`旧缓存，不删个人记录或其他科目缓存。内容或脚本变化必须继续升缓存版本。

## 名词解释与名词训练（2026-11-23）

新增独立名词模块，不恢复旧课程主线：

- `#terms`：452词、14类，按词名／俗称／异体字／拼音／解释搜索；257词注音，213词含起算步骤与跟算。详情上下均有翻页，返回目录恢复分类并定位刚学的词。阅读范围与位置存入原名词状态的reader字段。
- 底栏只保留一个“名词解释”入口，训练从词条解释后或目录末尾进入；旧训练链接仍可打开。
- `#term-training`：446道对应名词题，可综合、分类、未做、到期和单词专练。一次一题、答后手动下一题；可以回看词条及出处再返回原题。
- `#terms-wrong`、`#term-records`：独立名词错题本及记录。复用原题库的首答、回炉与两组订正规则；状态存`zeri_terms_v1`，原327题、原教材题组、旧课程记录均不清除或混分。
- 全科笔记保存稳定词ID `{v:'zeri-term',id:'zt-词名'}`，可从笔记返回解释并定位段落；已有原页图可从词条查看，未上传的原页明确给出自有PDF回查页码。

来源文件为`question-bank/glossary/{terms,questions,sources}.json`，构建生成`data.js`；运行时`app.js`与原题库分模块。网上核对云林县政府公开农民历术语页、香港天文台历法授时、教育部辞典、台湾文献馆民俗辞典及古籍及现代通书栏目等51个出处，并与本地《择日合集》专门规则对照。词条说明地域、版本与起例差异；阴府死活等争议只解释名词和边界，不设统一裁定题。这是常用名词覆盖，不声称穷尽所有地方习俗和所有通书版本。

```sh
/Users/xiaojin/.homebrew/bin/python3 build_glossary.py
/Users/xiaojin/.homebrew/bin/python3 audit_glossary.py
NODE_PATH=../bazi-course/node_modules node tests_glossary.js
```

原题库仍运行上面的构建、审计与测试；SW升至`zeri-v44-term-algorithms`，预缓存新增名词数据与脚本。外部来源链接需联网，名词正文和训练可离线使用；既有原页图仍按需缓存。

本轮增至39个网络出处，补卷首春牛、芒神、社伏、农谚及天文栏目。天星公开目录与罗家、齐昌等系列分开；未取得罗家近年版全本，不声称逐页核全。4个仅见栏目名称的专法不编训练答案。详见[近年通书覆盖核对](question-bank/glossary/近年通书覆盖核对.md)。

2026-11-23续补：实际取得并渲染查看2025宗睦堂13页公开PDF预览、查看2026宗睦堂目录及正文拼图，补百岁图、虚岁、文昌／天厨／天福贵人、日家吉神、无禄日、九星轮值、白星、罗经宿度等18词18题；三种贵人附完整干支表。二十八宿补28全称与注音及搜索别名。公开预览与集福堂单版严格分开；原页只本地核对，不上传扫描图。

2026-11-23：新增283道四选一，考查原课问答中的适用对象、事项节点、主次、例外与推导。原327题的ID、内容及复习记录保持兼容；本次范围与待核事项见 `question-bank/扩题复核.md`。底栏采用与其他课程相同的大字色块与短标签。

2026-11-23续：按初中联合教材第1、2课原编号逐项核问答，新增121道选择题；第1课15→64题、第2课6→78题。117条问答及插入条目中104条已对应题，9条待核、4条非本轮范围，见[两课问答逐条对账](question-bank/第1第2课问答对账.md)与 `question-bank/reviews/basic-01-02.json`。原610题未改，避免旧复习记录串号。

2026-11-24：其余71个原章按脚本候选清单复核，新增682道选择题，总1413题；原731题保持不变。各教材及逐章数量、待核项见[全课程扩题对账](question-bank/全课程扩题对账.md)，逐项JSON在`question-bank/reviews/all-courses-round3.json`。剩余二十八宿课因前后宜忌未统一仍无唯一答案题，不把有题当作全部内容已收齐。

后续先运行`python3 find_question_candidates.py`，从本地原页生成`_src/question-candidates.json`和摘要；只读取候选对应页补核，脚本不自动改题库、不将相似匹配当整问已覆盖。回归运行`python3 tests_question_candidates.py`与`python3 tests_image_evidence.py`，然后执行上面的构建、审计与界面测试。

2026-11-25：既有93词补入起算、查表与完整跟算例，推导覆盖120→213词；包括干支/节气与时差、五行分表、禄马贵人、山家及主命煞、婚嫁参数、斗首五星番化等。洪范分组、山运冬至、阴府死活等异文不硬合。新增内容及保护哈希见 `question-bank/glossary/算法补充复核.json`；运行 `python3 audit_term_algorithms.py` 复核关键算例及旧题保护。词条ID、原释义、446名词题及1413原教材题保持。


## 推算练习（2026-11-25）

题库首页、名词目录均可进入 `#calculation`。首批130题、40种起法、6类：历法与起遁31、五行与干支18、禄马与贵人28、日值与神煞27、婚嫁参数15、斗首与番化11。题干给出具体输入，四选一求结果；答后列分步推算和依据，回看词条可返回原题。词条有对应题时增加“练这个起法”。

按分类、单起法、综合随机、未做、到期复习练习，每组10/20/40题，不足按实际题量；手动下一题。独立错题本、组末回炉、两组订正、记录和刷新续做复用原 `core.js` 规则。原教材、名词及推算的三个未完组可并存。推算状态键 `zeri_calc_v1`，在既有 `zeri_` 存储镜像保护范围内；笔记稳定定位 `{v:'zeri-calc',id:'zc-…'}`，返回题目和解析。底栏仍保留4项，从共用错题和记录页进入推算分库。

源为 `question-bank/calculation/questions.json`，`build_calculation.py` 生成 `data.js`，不在浏览器临时生成无ID随机题。每题有起法词ID、输入参数、分步解析及依据；词条保留原参考链接和原页回查。未核起法、山运冬至及阴府死活争议暂不设唯一结果题，未将213个带推导词条全部编题。`baseline.json` 锁定原1413题、446名词题和452词内容哈希，未改旧作答映射。

```sh
python3 build_calculation.py
python3 audit_calculation.py
NODE_PATH=../bazi-course/node_modules node tests_calculation.js
```

仍运行名词、原题库和离线回归；缓存版本为 `zeri-v45-calculation-practice`，预缓存推算两脚本。首批范围与验收详见 `question-bank/calculation/首批复核.md`。

## 2026-12-10 名词学习优先级

508词新增独立学习分层：核心先学28词、常用再学65词、按事选学311词、基础查用104词。首次进入名词页默认核心28词（旧版首次升级也切入核心层，原阅读范围备份在reader.previousRange，练习成绩不变），依次为主要忌项、常用吉神、日值辨别及用事判断。学习排序依据现有课程的常用入口和适用范围，不改原有吉凶性质、轻重及出处。

支持优先级、用途分类、吉凶性质与搜索叠加；词条前后翻页限定当前范围，返回及刷新保留选择。“练当前范围”只组所选词的既有题目，沿用稳定ID及原练习记录。全部词条和原14类仍可查看。

分层源为 `question-bank/glossary/learning.json`，构建并入名词数据；名词原文、502道名词题和1413道教材题源均未修改。验证：`python3 build_glossary.py`、`python3 audit_glossary.py`、`NODE_PATH=../bazi-course/node_modules node tests_glossary.js`、`NODE_PATH=../bazi-course/node_modules node tests_term_priority.js`、`node tests_question_sw.js`。缓存升至 `zeri-v49-term-priority`。
