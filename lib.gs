/* 학습 자료 검사기 — 나중에 서버(Apps Script)와 교사 화면에서 그대로 사용 */
var PassageLib = (function () {
  var COLORS = ['red', 'blue', 'purple', 'green'];
  /* 지문 주제 스킨(화면 분위기). 이 목록은 화면 CSS(Index.html)·자료 지시문과 같아야 해요. 모르는 이름은 오류가 아니라 기본(default)으로 보여요 */
  var SKINS = ['default', 'brain', 'mind', 'humanities', 'history', 'economy', 'nature', 'science', 'culture'];
  function skinOf(n) { n = String(n == null ? '' : n).trim().toLowerCase(); return SKINS.indexOf(n) >= 0 ? n : 'default'; }
  var GROUPS = ['vocab_meaning', 'vocab_context', 'vocab_spelling', 'content', 'syntax', 'order', 'csat'];
  var KINDS = ['main_idea', 'title', 'vocab_inference', 'grammar', 'blank_inference'];
  var ESC_MIN = { ox: 3, mcq: 3, word: 3, scramble: 3, order: 3 };
  function strip(c) { return c.replace(/\[\[(.+?)\|\d+\]\]/g, '$1'); }
  function sentEn(p, no) { var s = p.sentences.filter(function (x) { return x.no === no; })[0]; return s ? s.chunks.map(strip).join(' ') : null; }
  function validate(p) {
    var e = [];
    function bad(m) { e.push(m); }
    function isInt(n) { return typeof n === 'number' && n % 1 === 0; }
    if (!p || typeof p !== 'object') return ['JSON 형식이 아니에요.'];
    if (p.version !== 1) bad('version은 1이어야 해요.');
    if (!p.title) bad('title이 비어 있어요.');
    if (p.skin !== undefined && p.skin !== null && typeof p.skin !== 'string') bad('skin(화면 분위기)은 글자예요. 예: "brain"');
    if (p.question !== undefined && (typeof p.question !== 'string' || p.question.length > 200)) bad('question(오늘의 질문)은 200글자 이하 글자예요.');
    if (p.kind === 'vocab') {   /* 어휘 자료: 지문 없이 단어와 뜻 목록만 있어요 */
      var VV = p.vocab; if (!Array.isArray(VV)) { bad('vocab은 단어 목록이어야 해요.'); return e; }
      if (VV.length < 5) bad('단어는 5개 이상이어야 해요. (지금 ' + VV.length + '개)');
      var seenW = {}, seenN = {};
      VV.forEach(function (v, i) {
        var t = '단어 ' + (i + 1) + (v && v.w ? '(' + v.w + ')' : '') + ': ';
        if (!v || typeof v.w !== 'string' || !v.w.trim() || typeof v.m !== 'string' || !v.m.trim()) { bad(t + 'w(영어 단어)와 m(뜻)이 비었어요.'); return; }
        if (v.pos !== undefined && typeof v.pos !== 'string') bad(t + 'pos는 글자여야 해요.');
        if (v.n !== undefined && !(isInt(v.n) && v.n > 0)) bad(t + 'n(번호)은 1 이상의 정수여야 해요.');
        else if (v.n !== undefined) { if (seenN[v.n]) bad(t + '번호 ' + v.n + '가 중복돼요.'); seenN[v.n] = 1; }
        if (v.ex !== undefined) (Array.isArray(v.ex) ? v.ex : [v.ex]).forEach(function (x) { if (!x || !x.en) bad(t + 'ex는 {"en":"영어 예문","ko":"해석"} 꼴이에요.'); });
        ['syn', 'ant'].forEach(function (key) { if (v[key] !== undefined && !(Array.isArray(v[key]) && v[key].every(function (x) { return typeof x === 'string' && x.trim(); }))) bad(t + key + '(' + (key === 'syn' ? '유의어' : '반의어') + ')는 글자 목록이어야 해요.'); });
        var k = v.w.trim().toLowerCase(); if (seenW[k]) bad(t + '같은 단어가 또 있어요(' + seenW[k] + '번째와 중복).'); else seenW[k] = i + 1;
      });
      return e;
    }
    var S = p.sentences || [];
    if (S.length < 4) bad('sentences는 4개 이상이어야 해요.');
    S.forEach(function (s, i) {
      var t = '문장 ' + (i + 1) + ': ';
      if (s.no !== i + 1) bad(t + 'no는 1부터 차례로 와야 해요.');
      if (!s.ko) bad(t + 'ko(해석)가 비었어요.');
      if (!s.chunks || !s.chunks.length) { bad(t + 'chunks가 비었어요.'); return; }
      if (!s.rd || s.rd.length !== s.chunks.length) bad(t + 'rd(직독직해) 개수가 chunks와 달라요.');
      var ids = {}; (s.notes || []).forEach(function (n) {
        if (!isInt(n.id)) bad(t + 'notes.id는 정수여야 해요.');
        if (ids[n.id]) bad(t + 'notes.id ' + n.id + '가 중복돼요.'); ids[n.id] = 1;
        if (COLORS.indexOf(n.color) < 0) bad(t + 'color는 red/blue/purple/green 중 하나예요.');
        if (!n.phrase || !n.text) bad(t + 'notes에 phrase/text가 비었어요.');
      });
      var used = {}; s.chunks.join(' ').replace(/\[\[(.+?)\|(\d+)\]\]/g, function (m, a, id) { used[id] = 1; });
      Object.keys(used).forEach(function (id) { if (!ids[id]) bad(t + '[[..|' + id + ']] 표시에 맞는 notes가 없어요.'); });
      Object.keys(ids).forEach(function (id) { if (!used[id]) bad(t + 'notes.id ' + id + '가 chunks에 표시되지 않았어요.'); });
      if (/\[\[|\]\]/.test(strip(s.chunks.join(' ')))) bad(t + '[[ ]] 표시가 짝이 안 맞아요.');
      if (s.traps !== undefined && s.traps !== null) {   /* 지문테스트·지문배틀용 매력오답 (선택): [{chunk, span?, ko:[[오답,이유]…], en:[[오답,이유]…]}] */
        if (!Array.isArray(s.traps)) bad(t + 'traps는 목록이어야 해요.');
        else s.traps.forEach(function (tr, ti) {
          var tt = t + 'traps[' + (ti + 1) + '] ';
          if (!tr || typeof tr !== 'object') { bad(tt + '는 {chunk, ko, en} 모양이어야 해요.'); return; }
          if (!isInt(tr.chunk) || tr.chunk < 0 || tr.chunk > s.chunks.length) bad(tt + 'chunk는 0(문장 전체) 또는 1~' + s.chunks.length + '(조각 번호)여야 해요.');
          ['ko', 'en'].forEach(function (k) {
            if (tr[k] === undefined) return;
            if (!Array.isArray(tr[k])) { bad(tt + k + '는 목록이어야 해요.'); return; }
            tr[k].forEach(function (x) { var tx = Array.isArray(x) ? x[0] : x; if (typeof tx !== 'string' || !tx.trim()) bad(tt + k + '의 오답이 비었어요.'); });
          });
        });
      }
      if (s.kom !== undefined && s.kom !== '') { /* 해석연습용: 한국어 해석에 [[부분|번호]] 표시 (선택) */
        var kk = String(s.kom), kuse = {}; kk.replace(/\[\[(.+?)\|(\d+)\]\]/g, function (m, a, id) { kuse[id] = 1; });
        if (kk.replace(/\[\[(.+?)\|\d+\]\]/g, '$1').replace(/\s+/g, '') !== String(s.ko || '').replace(/\s+/g, '')) bad(t + 'kom에서 [[ ]] 표시를 빼면 ko와 똑같아야 해요.');
        Object.keys(kuse).forEach(function (id) { if (!ids[id]) bad(t + 'kom의 [[..|' + id + ']]에 맞는 notes가 없어요.'); });
        if (/\[\[|\]\]/.test(kk.replace(/\[\[(.+?)\|\d+\]\]/g, '$1'))) bad(t + 'kom의 [[ ]] 표시가 짝이 안 맞아요.');
      }
    });
    var V = p.vocab || []; if (V.length < 8) bad('vocab은 8개 이상이어야 해요.');
    V.forEach(function (v, i) {
      ['syn', 'ant'].forEach(function (k) { if (v[k] !== undefined && (!Array.isArray(v[k]) || v[k].some(function (x) { return typeof x !== 'string'; }))) bad('단어 ' + (v.w || i + 1) + ': ' + k + '는 영어 낱말 목록이에요.'); });
      if (v.ipa !== undefined && typeof v.ipa !== 'string') bad('단어 ' + (v.w || i + 1) + ': ipa(발음)는 글자여야 해요.');
      if (v.ex !== undefined) (Array.isArray(v.ex) ? v.ex : [v.ex]).forEach(function (x) { if (!x || !x.en) bad('단어 ' + (v.w || i + 1) + ': ex는 {"en":"영어 예문","ko":"해석"} 꼴이에요.'); });
    });
    V.forEach(function (v, i) { if (!v.w || !v.pos || !v.m) bad('단어 ' + (i + 1) + ': w/pos/m이 비었어요.'); if (!sentEn(p, v.s)) bad('단어 ' + (v.w || i + 1) + ': s(문장 번호)가 없는 문장이에요.'); });
    (p.dict === undefined ? [] : Array.isArray(p.dict) ? p.dict : (bad('dict는 목록이어야 해요.'), [])).forEach(function (v, i) {
      var t = 'dict ' + (i + 1) + (v && v.w ? '(' + v.w + ')' : '') + ': ';
      if (!v || !v.w || !v.pos || !v.m) { bad(t + 'w/pos/m이 비었어요.'); return; }
      ['syn', 'ant', 'f'].forEach(function (k) { if (v[k] !== undefined && (!Array.isArray(v[k]) || v[k].some(function (x) { return typeof x !== 'string'; }))) bad(t + k + '는 영어 낱말 목록이에요.'); });
      if (v.ipa !== undefined && typeof v.ipa !== 'string') bad(t + 'ipa(발음)는 글자여야 해요.');
      if (v.ex !== undefined) (Array.isArray(v.ex) ? v.ex : [v.ex]).forEach(function (x) { if (!x || !x.en) bad(t + 'ex는 {"en":"영어 예문","ko":"해석"} 꼴이에요.'); });
    });
    var C = p.core || {};
    ['head', 'one', 'metaphor', 'example', 'tip'].forEach(function (k) { if (!C[k]) bad('core.' + k + '가 비었어요.'); });
    if (!C.flow || C.flow.length < 3) bad('core.flow는 3단계 이상이어야 해요.');
    else C.flow.forEach(function (f, i) { if (!f || f.length !== 3 || !f[0] || !f[1] || !f[2]) bad('core.flow ' + (i + 1) + '번은 [이름, 문장범위, 설명] 3칸이어야 해요.'); });
    var X = p.syntax || []; if (X.length < 2 || X.length > 3) bad('syntax는 2~3개여야 해요.');
    X.forEach(function (x, i) {
      var t = '구문 ' + (i + 1) + ': ', s = p.sentences[x.sent - 1];
      if (!s) { bad(t + 'sent가 없는 문장이에요.'); return; }
      if (!x.title || !x.points || x.points.length < 1 || !x.ex || !x.ex.en || !x.ex.ko) bad(t + 'title/points/ex가 비었어요.');
      (x.focus || []).forEach(function (f) { if (!(s.notes || []).some(function (n) { return n.id === f; })) bad(t + 'focus ' + f + '에 맞는 notes가 문장 ' + x.sent + '에 없어요.'); });
      if (x.drill !== undefined && x.drill !== null) {   /* 구문 확인 문제(선택): fix = 틀린 곳 고치기, write = 해석 보고 영작 */
        if (!Array.isArray(x.drill)) bad(t + 'drill은 목록이어야 해요.');
        else x.drill.forEach(function (d, di) {
          var tt = t + 'drill[' + (di + 1) + '] ';
          if (!d || typeof d !== 'object') { bad(tt + '는 {type, ...} 모양이어야 해요.'); return; }
          if (d.type === 'fix') {
            var mk = String(d.text || '').match(/\[\[[^\]|]+\|[^\]|]+\]\]/g);
            if (!mk || mk.length !== 1) bad(tt + 'text에는 [[틀린 것|맞는 것]]이 정확히 한 번 있어야 해요.');
            if (d.opts !== undefined && !Array.isArray(d.opts)) bad(tt + 'opts는 목록이어야 해요.');
          } else if (d.type === 'write') {
            if (!d.ko || !d.en) bad(tt + 'ko(우리말)와 en(영어 정답)이 있어야 해요.');
            else {
              if (d.chunks !== undefined) { if (!Array.isArray(d.chunks) || d.chunks.join(' ').replace(/\s+/g, ' ').trim() !== String(d.en).replace(/\s+/g, ' ').trim()) bad(tt + 'chunks를 이어 붙이면 en과 같아야 해요.'); }
              if (d.alts !== undefined && !Array.isArray(d.alts)) bad(tt + 'alts는 목록이어야 해요.');
            }
          } else bad(tt + 'type은 fix 또는 write여야 해요.');
        });
      }
    });
    if (p.quiz === undefined && p.escape === undefined) return e;   /* 분석 부분만 있는 자료(선생님용 지문분석): 게임 부분(quiz·escape)은 나중에 붙여요 */
    var Q = p.quiz || [], seen = {}, cnt = {}, kinds = {};
    if (Q.length < 20) bad('quiz는 20문항 이상이어야 해요. (지금 ' + Q.length + '개)');
    Q.forEach(function (q, i) {
      var t = '문제 ' + (q.id || i + 1) + ': ';
      if (!q.id) bad(t + 'id가 없어요.'); else if (seen[q.id]) bad(t + 'id가 중복돼요.'); seen[q.id] = 1;
      if (GROUPS.indexOf(q.group) < 0) { bad(t + 'group이 올바르지 않아요.'); return; }
      cnt[q.group] = (cnt[q.group] || 0) + 1;
      if (!q.exp) bad(t + 'exp(해설)가 비었어요.');
      if (!isInt(q.ev) || q.ev < 0 || q.ev > S.length) bad(t + 'ev는 0 또는 문장 번호여야 해요.');
      var en = q.sent ? sentEn(p, q.sent) : null;
      function mcq(n) { if (!q.choices || q.choices.length !== n) bad(t + 'choices는 ' + n + '개여야 해요.'); else if (!isInt(q.answer) || q.answer < 1 || q.answer > n) bad(t + 'answer는 1~' + n + '이어야 해요.'); else if (new Set(q.choices).size !== n) bad(t + '보기가 중복돼요.'); }
      if (q.group === 'vocab_meaning') { if (!q.word) bad(t + 'word가 비었어요.'); if (!q.answer || !q.answer.length || typeof q.answer === 'string') bad(t + 'answer는 정답 낱말 배열이에요.'); }
      else if (q.group === 'vocab_context' || q.group === 'syntax') { if (!en) bad(t + 'sent가 없는 문장이에요.'); else if (en.indexOf(q.phrase || '\u0000') < 0) bad(t + 'phrase "' + q.phrase + '"가 문장 ' + q.sent + '에 그대로 없어요.'); mcq(5); if (q.group === 'syntax' && !q.prompt) bad(t + 'prompt가 비었어요.'); }
      else if (q.group === 'vocab_spelling') { if (!en) bad(t + 'sent가 없는 문장이에요.'); else if (!new RegExp('\\b' + (q.word || '\u0000') + '\\b').test(en)) bad(t + 'word "' + q.word + '"가 문장 ' + q.sent + '에 그대로 없어요.'); if (!q.meaning) bad(t + 'meaning이 비었어요.'); if (q.word && q.word.length < 4) bad(t + 'word는 4글자 이상이 좋아요.'); }
      else if (q.group === 'content') { if (!q.prompt) bad(t + 'prompt가 비었어요.'); mcq(5); }
      else if (q.group === 'order') { if (!q.sents || q.sents.length < 3 || q.sents.length > 4) bad(t + 'sents는 3~4개예요.'); else { q.sents.forEach(function (n) { if (!sentEn(p, n)) bad(t + 'sents에 없는 문장 번호 ' + n); }); if (new Set(q.sents).size !== q.sents.length) bad(t + 'sents가 중복돼요.'); var asc = q.sents.slice().sort(function (a, b) { return a - b; }); if (asc.join() === q.sents.join()) bad(t + '이미 순서대로라서 섞어야 해요.'); } }
      else if (q.group === 'csat') {
        if (KINDS.indexOf(q.kind) < 0) bad(t + 'kind는 ' + KINDS.join('/') + ' 중 하나예요.'); else kinds[q.kind] = 1;
        if (!q.prompt) bad(t + 'prompt가 비었어요.'); mcq(5);
        var full = S.map(function (s) { return sentEn(p, s.no); }).join(' ');
        (q.replace || []).forEach(function (r) { if (!r || r.length !== 2 || full.indexOf(r[0]) < 0) bad(t + 'replace의 "' + (r && r[0]) + '"가 지문에 그대로 없어요.'); });
        if ((q.kind === 'vocab_inference' || q.kind === 'grammar') && ((q.replace || []).length !== 5 || !q.replace.every(function (r, k) { return r[1].indexOf('①②③④⑤'.charAt(k)) >= 0; }))) bad(t + '어휘/어법 추론은 ①~⑤ 표시가 들어간 replace 5개가 필요해요.');
        if (q.kind === 'blank_inference' && !(q.replace || []).some(function (r) { return /_{4,}/.test(r[1]); })) bad(t + '빈칸 추론은 replace에 ____ 빈칸이 있어야 해요.');
      }
    });
    GROUPS.forEach(function (g) { if (g !== 'vocab_meaning' && !cnt[g]) bad('quiz에 ' + g + ' 문제가 하나도 없어요.'); });   /* vocab_meaning(한글로 뜻 쓰기)은 이제 문제로 안 나가서 없어도 돼요 */
    KINDS.forEach(function (k) { if (!kinds[k]) bad('수능 변형에 ' + k + ' 유형이 없어요.'); });
    var E = p.escape || {}, st = (E.story || {}).stages || {};
    if (!(E.story && E.story.title)) bad('escape.story.title이 비었어요.');
    ['opening', 'win', 'lose'].forEach(function (k) { if (!(E.story && E.story[k])) bad('escape.story.' + k + '이 비었어요.'); });
    ['ox', 'mcq', 'word', 'scramble', 'order'].forEach(function (k) {
      if (!st[k] || !st[k].name || !st[k].intro || !st[k].unlock) bad('escape.story.stages.' + k + '의 name/intro/unlock이 비었어요.');
      var arr = E[k] || []; if (arr.length < ESC_MIN[k]) bad('escape.' + k + '는 ' + ESC_MIN[k] + '개 이상이어야 해요.');
      arr.forEach(function (x, i) {
        var t = '방탈출 ' + k + ' ' + (i + 1) + ': ';
        if (!x.exp) bad(t + 'exp가 비었어요.');
        if (k === 'ox' || k === 'mcq') {
          if (!x.q) bad(t + 'q가 비었어요.');
          if (k === 'ox' && typeof x.answer !== 'boolean') bad(t + 'answer는 true/false예요.');
          if (k === 'mcq') { if (!x.choices || x.choices.length !== 4) bad(t + 'choices는 4개예요.'); else if (!isInt(x.answer) || x.answer < 1 || x.answer > 4) bad(t + 'answer는 1~4예요.'); }
          if (!x.hint || !x.hint.t || !x.hint.u || !x.hint.s || !x.hint.s.length) bad(t + 'hint는 t/s/u가 모두 필요해요.');
          else x.hint.s.forEach(function (n) { if (!sentEn(p, n)) bad(t + 'hint.s에 없는 문장 번호 ' + n); });
          if (k === 'ox' && x.hint && x.hint.u && !/(O\(True\)|X\(False\))/.test(x.hint.u)) bad(t + 'hint.u에 "O(True)" 또는 "X(False)"를 직접 써 주세요.');
        }
        if (k === 'word' || k === 'scramble') {
          if (!x.answer || !/^[a-z]{4,}$/.test(x.answer)) bad(t + 'answer는 소문자 영어 4글자 이상이에요.');
          if (!(k === 'word' ? x.def : x.clue)) bad(t + (k === 'word' ? 'def' : 'clue') + '가 비었어요(영어 설명).');
          if (!sentEn(p, x.ev)) bad(t + 'ev가 없는 문장 번호예요.');
        }
        if (k === 'order') { if (!x.sents || x.sents.length < 3 || x.sents.length > 4) bad(t + 'sents는 3~4개예요.'); else { x.sents.forEach(function (n) { if (!sentEn(p, n)) bad(t + '없는 문장 번호 ' + n); }); var a = x.sents.slice().sort(function (m, n) { return m - n; }); if (a.join() === x.sents.join()) bad(t + '이미 순서대로라서 섞어야 해요.'); } }
      });
    });
    /* 정답이 눈에 띄게 가장 긴 선택지인 문항이 많으면 풀지 않고도 맞힐 수 있어서 막아요 */
    var tells = [], total = 0;
    function chk(id, ch, ans) {
      if (!ch || !ch.length || !isInt(ans) || ans < 1 || ans > ch.length) return;
      var lens = ch.map(function (c) { return String(c).replace(/\s+/g, ' ').trim().length; }), others = lens.filter(function (_, i) { return i !== ans - 1; });
      var avg = others.reduce(function (a, b) { return a + b; }, 0) / others.length; if (avg < 6) return;
      total++; if (lens[ans - 1] > Math.max.apply(null, others) && lens[ans - 1] >= avg * 1.2) tells.push(id);
    }
    (p.quiz || []).forEach(function (q) { chk('문제 ' + q.id, q.choices, q.answer); });
    ((p.escape && p.escape.mcq) || []).forEach(function (x, i) { chk('방탈출 mcq ' + (i + 1), x.choices, x.answer); });
    if (tells.length >= 3 && tells.length / total >= 0.35) bad('정답이 오답보다 눈에 띄게 긴 선택지 문항이 ' + tells.length + '개 / ' + total + '개예요 (' + tells.slice(0, 8).join(', ') + '). 정답과 오답의 글자 수를 비슷하게 맞추고, 정답이 가장 짧거나 중간 길이인 문항도 섞어서 선택지를 고쳐 주세요.');
    return e;
  }
  /* 영어 낱말의 활용형 (화면의 사전창과 같은 규칙) */
  function forms(w) {
    w = String(w).toLowerCase(); var o = [w]; function a(x) { if (o.indexOf(x) < 0) o.push(x); }
    a(w + 's'); a(w + 'es'); a(w + 'd'); a(w + 'ed'); a(w + 'ing'); a(w + 'er'); a(w + 'est'); a(w + 'ly'); a(w + "'s");
    if (/e$/.test(w)) { a(w.slice(0, -1) + 'ing'); a(w + 'r'); a(w + 'st'); }
    if (/y$/.test(w)) { var b = w.slice(0, -1); a(b + 'ies'); a(b + 'ied'); a(b + 'ier'); a(b + 'iest'); a(b + 'ily'); }
    if (/[^aeiou][aeiou][^aeiouwxy]$/.test(w)) { var c = w + w.slice(-1); a(c + 'ed'); a(c + 'ing'); a(c + 'er'); a(c + 'est'); }
    return o;
  }
  /* 막지는 않지만 알려 줄 것들: 해석연습용 kom, 단어 사전 */
  function warnings(p) {
    if (p.kind === 'vocab') {
      var vw = [], V0 = p.vocab || [], noPos = 0, noN = 0;
      V0.forEach(function (v) { if (!v.pos) noPos++; if (!v.n) noN++; });
      vw.push('어휘 자료예요. 단어 ' + V0.length + '개' + (V0.length && V0[0].n ? ' (번호 ' + V0[0].n + '~' + V0[V0.length - 1].n + ')' : '') + '. ' + (V0.some(function (v) { return v.ex; }) ? '예문이 있는 단어 ' + V0.filter(function (v) { return v.ex; }).length + '개는 단어테스트의 빈칸 문제도 나와요. 나머지는 ' : '예문이 없어서 단어테스트의 빈칸 문제는 나오지 않고, ') + '단어→뜻 · 뜻→단어 · 짝맞추기만 나와요.');
      if (V0.length > 0 && V0.length < 12) vw.push('단어가 12개보다 적으면 문제가 금방 반복돼요.');
      if (noN && noN < V0.length) vw.push('번호가 없는 단어가 ' + noN + '개 있어요. 출제 범위는 번호를 기준으로 해요.');
      return vw;
    }
    var w = [], S = p.sentences || [], noKom = S.filter(function (s) { return !s.kom; }).map(function (s) { return s.no; });
    if (typeof p.skin === 'string' && p.skin.trim() && SKINS.indexOf(p.skin.trim().toLowerCase()) < 0) w.push('skin "' + p.skin + '"은(는) 모르는 이름이라 기본 모양으로 보여요. (' + SKINS.join(', ') + ' 중 하나)');
    if (noKom.length) w.push('kom(해석에 색깔 표시)이 없는 문장이 ' + noKom.length + '개예요(' + noKom.slice(0, 12).join(', ') + '번…). 해석연습 1단계는 kom이 있는 문장에서만 색깔 부분 빈칸이 나와요.');
    var cov = {}, ents = (p.vocab || []).concat(Array.isArray(p.dict) ? p.dict : []), noEx = 0;
    ents.forEach(function (v) {
      if (!v || !v.w) return; String(v.w).toLowerCase().split(/\s+/).forEach(function (part) { forms(part).forEach(function (f) { cov[f] = 1; }); });
      (v.f || []).forEach(function (f) { cov[String(f).toLowerCase()] = 1; });
    });
    (Array.isArray(p.dict) ? p.dict : []).forEach(function (v) { if (v && !(v.ex && (!Array.isArray(v.ex) || v.ex.length))) noEx++; });
    if (!Array.isArray(p.dict) || !p.dict.length) w.push('dict(지문 전체 단어 사전)가 없어요. 단어를 눌렀을 때 단어 학습 목록(vocab)에 있는 낱말만 사전창에 나와요.');
    else {
      var miss = [], seen = {};
      S.forEach(function (s) { (s.chunks.map(strip).join(' ').match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g) || []).forEach(function (t) { t = t.toLowerCase().replace(/’/g, "'"); if (!seen[t]) { seen[t] = 1; if (!cov[t]) miss.push(t); } }); });
      if (miss.length) w.push('사전에 없는 단어가 ' + miss.length + '개 있어요: ' + miss.slice(0, 25).join(', ') + (miss.length > 25 ? ' …' : ''));
      if (noEx) w.push('예문(ex)이 없는 사전 단어가 ' + noEx + '개 있어요.');
    }
    return w;
  }
  return { validate: validate, warnings: warnings, sentEn: sentEn, strip: strip, SKINS: SKINS, skinOf: skinOf };
})();
if (typeof module !== 'undefined') module.exports = PassageLib;
