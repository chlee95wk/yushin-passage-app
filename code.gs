/* 유신고 방탈출영어 — 서버 (Apps Script + 스프레드시트)
 * 학생 화면과 교사 화면은 Index.html 하나이고, 모든 데이터 처리는 api() 한 곳으로 들어와요. */

var TABS = {
  '설정': ['key', 'value'],
  '지문': ['id', 'title', 'status', 'createdAt', 'j1', 'j2', 'j3', 'num'],
  '반': ['id', 'name', 'pin', 'activePid', 'lobbyId', 'escStartAt', 'escLimit', 'escN', 'escHintsMax'],
  '학생': ['cid', 'no', 'nick', 'nickKey', 'token', 'joinedAt', 'lastSeen', 'avatar', 'pw'],
  '진행': ['pid', 'cid', 'no', 'steps', 'attempts', 'best', 'bestTime', 'quizRun', 'updatedAt'],
  '퀴즈기록': ['pid', 'cid', 'no', 'attempt', 'score', 'correct', 'count', 'timeSec', 'submittedAt', 'by'],
  '방탈출': ['lid', 'cid', 'pid', 'no', 'joinedAt', 'state', 'status', 'solved', 'N', 'wrong', 'hints', 'score', 'time', 'updatedAt'],
  '게임': ['cid', 'no', 'game', 'day', 'score', 'updatedAt'],
  '복습': ['cid', 'no', 'pid', 'score', 'correct', 'count', 'at'],
  '오늘의질문': ['cid', 'pid', 'no', 'text', 'at'],
  '오늘의질문설정': ['pid', 'q', 'kind', 'ref', 'd1', 'd2', 'd3'],
  '이탈기록': ['cid', 'no', 'day', 'n', 'ms', 'at'],
  '체류기록': ['day', 'cid', 'no', 't0', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 'lk', 'ld', 'updatedAt', 't8', 't9'],
  '제안': ['cid', 'no', 'nick', 'text', 'at', 'read'],
  '연습기록': ['cid', 'no', 'pid', 'done', 'total', 'updatedAt'],
  '단어퀴즈': ['cid', 'no', 'pid', 'attempt', 'state', 'score', 'correct', 'count', 'miss', 'log', 'run', 'updatedAt'],
  '지문테스트': ['cid', 'no', 'pid', 'attempt', 'state', 'score', 'correct', 'count', 'miss', 'log', 'run', 'updatedAt'],
  '배틀': ['cid', 'bid', 'no', 'rank', 'score', 'correct', 'wrong', 'answered', 'fin', 'at'],
  '보기방식': ['cid', 'no', 'mode', 'updatedAt'],   /* 지문 분석 보기 방식(읽기·대조·한 문장): 학생이 고른 것 */
  '퀴즈완료': ['cid', 'no', 'pid', 'kind', 'n', 'best', 'updatedAt'],   /* 단어퀴즈(wq)·지문퀴즈(pq) 연습을 끝까지 푼 기록: 학생·자료·종류마다 한 줄. n=끝까지 푼 횟수 best=가장 높은 정답 % */
  '흐름기록': ['cid', 'no', 'pid', 'tries', 'done', 'updatedAt'],   /* 글의 흐름 배열: 학생·자료마다 한 줄. tries=틀린 횟수 done=완성 */
  '구문기록': ['cid', 'no', 'pid', 'si', 'k', 'ty', 'tries', 'done', 'updatedAt'],   /* 구문 확인하기: 학생·자료·구문(si)·문제(k)마다 한 줄. tries=틀린 횟수 done=맞힘 */
  /* ---- v89: 수업 기록 보강 (하이라이트·리포트·프로필의 바탕) ---- */
  '문항기록': ['pid', 'cid', 'no', 'attempt', 'qid', 'grp', 'n', 'ok', 'pick', 'sh', 'ms', 'at'],   /* pick = 원래 보기 번호(반 전체를 합칠 때), sh = 학생 화면에서 누른 자리(같은 번호만 누르는지 볼 때) */
  '단어기록': ['cid', 'no', 'src', 'ref', 'w', 'n', 'miss', 'ms', 'at'],
  '배틀흐름': ['cid', 'bid', 'flow'],
  '수업회차': ['sid', 'cid', 'pid', 'startAt', 'endAt', 'n', 'report'],
  '수업요약': ['sid', 'cid', 'no', 'uid', 'pid', 'day', 'm', 'type', 'msg', 'pub', 'ok', 'at'],
  '메모': ['id', 'cid', 'sid', 'at', 'text', 'files', 'links', 'full'],   /* 교사 메모(교실 서버 전용): sid=보낸 때의 수업, files=[{id,name,type,size,img}], links=[주소] */
  '추첨기록': ['cid', 'no', 'sid', 'exam', 'tickets', 'score', 'at', 'pid']   /* 사탕 추첨: 한 지문(pid)에서 시험(exam)마다 당첨 한 줄 (sid=뽑은 때의 수업, 수업 최종 상위 3명용) */
};
var LAZY_TABS = { '오늘의질문': 1, '오늘의질문설정': 1, '이탈기록': 1, '체류기록': 1, '제안': 1, '연습기록': 1, '단어퀴즈': 1, '지문테스트': 1, '구문기록': 1, '흐름기록': 1, '퀴즈완료': 1, '보기방식': 1, '배틀': 1, '문항기록': 1, '단어기록': 1, '배틀흐름': 1, '수업회차': 1, '수업요약': 1, '추첨기록': 1 }; /* 나중에 생긴 탭은 setup을 다시 안 눌러도 처음 쓸 때 저절로 만들어져요 */
var DEFAULTS = { teacherPw: '', minutes: 10, count: 12, csat: 4, retries: 1, escMinutes: 15, escCount: 10, escHints: 3, escRetries: 1, teamOn: 0, teamN: 4, teamMode: 'random', qReq: '', qPct: 60, gWq: 1, gPt: 1, gSx: 1, gFl: 1, gMin: 4, rdMode: 'rd', rdPick: 1, teamBal: 1, lobbySeq: 100, studentUrl: '', avImgs: '', reviewCode: '', reviewOpen: '0', wWord: 20, wPass: 20, wQuiz: 30, wEsc: 30, ptRetries: 0, ptCount: 10, ptTime: 40, ptFrom: 0, ptTo: 0, ptLimit: 14, ptTypes: 'ord,clz,ko,en,mean', wqRetries: 1, wqCount: 20, wqTimeMc: 15, wqTimeTy: 30, wqTimeMatch: 45, wqKo: 1, wqClzT: 2, wqClzC: 3, wqFrom: 0, wqTo: 0, pinFixedOk: 1, rpStepSec: 20, rpFastMs: 4000, rpFastPct: 60, rpSamePct: 70, hlMinN: 3, hlTop: 5, rwT1: 700, rwT2: 800, rwT3: 900, rwWq: 1, rwPt: 1, rwQz: 1 };
/* 캐릭터 24종: 뱅가드 · 에어로 · 사이오닉 · 서포터 각 6명. 옛 12종은 아래 AV_OLD로 새 캐릭터에 이어 줘요 */
var AV_KINDS = ['aegis', 'goliath', 'vulcan', 'bastion', 'titan', 'juggernaut', 'strike', 'hawkeye', 'phantom', 'skye', 'zephyr', 'raven', 'nova', 'eclipse', 'void', 'pulse', 'whisper', 'specter', 'atlas', 'forge', 'glitch', 'spark', 'bolt', 'link'];
var AV_OLD = { tank: 'aegis', fighter: 'goliath', penguin: 'bastion', dragon: 'strike', marksman: 'hawkeye', assassin: 'phantom', cat: 'raven', mage: 'nova', ghost: 'specter', support: 'atlas', robot: 'glitch', mushroom: 'spark' };
/* 캐릭터는 '종류:색깔번호' 글자로 저장해요 (색깔번호 -1은 그 캐릭터의 기본색) */
function avNorm(s) { var m = String(s == null ? '' : s).split(':'), k = AV_OLD.hasOwnProperty(m[0]) ? AV_OLD[m[0]] : m[0], t = m.length > 1 ? parseInt(m[1], 10) : -1; if (AV_KINDS.indexOf(k) < 0) return ''; if (!(t >= 0 && t <= 4)) t = -1; return k + ':' + t; }
function avRandom() { return AV_KINDS[Math.floor(Math.random() * AV_KINDS.length)] + ':-1'; }
var COUNTDOWN_MS = 10000;
var QUIZ_PTS = 800, QUIZ_TIME_PTS = 200, QUIZ_GRACE_MS = 45000;
var STEPS = ['vocab', 'analysis', 'core', 'syntax'];
var ESC_ORDER = ['ox', 'mcq', 'word', 'scramble', 'order'];
var ESC_Q = 800, ESC_T = 200, ESC_PEN = 50, ESC_H1 = 30, ESC_H2 = 30;
var GROUP_LABEL = { vocab_meaning: '단어 뜻 쓰기', vocab_context: '문장 속 단어 뜻', vocab_spelling: '빈칸 단어 쓰기', content: '내용 일치', syntax: '구문의 쓰임', order: '문장 순서', csat: '수능 변형' };
var KIND_LABEL = { main_idea: '요지', title: '제목', vocab_inference: '어휘 추론', grammar: '어법 추론', blank_inference: '빈칸 추론' };
var GROUP_ORDER = ['vocab_meaning', 'vocab_context', 'vocab_spelling', 'content', 'syntax', 'order'];
var WEIGHT = { vocab_meaning: 1, vocab_context: 1, vocab_spelling: 1.5, content: 2, syntax: 1.5, order: 2, csat: 3 };
var INVIS = /[\s\u1160\u115f\u3164\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2069\u2800\ufeff]/g;

/* ---------- 웹앱 진입 ---------- */
/* 학생 주소: .../exec   ·   교사 주소: .../exec?page=teacher  (학생 화면에는 교사 화면으로 가는 버튼이 없어요) */
function doGet(e) {
  var teacher = !!(e && e.parameter && String(e.parameter.page) === 'teacher');
  /* 교실 서버가 켜져 있으면(수업 중) 학생에게 교실 서버로 가는 안내판을 먼저 보여 줘요. '구글 버전으로 계속하기'로 그대로 쓸 수도 있어요 */
  if (!teacher && !(e && e.parameter && String(e.parameter.mode) === 'cloud')) { var live = liveInfo(); if (live) return HtmlService.createHtmlOutput(liveHtml(live)).setTitle('유신고 방탈출영어').addMetaTag('viewport', 'width=device-width, initial-scale=1').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL); }
  var out = teacher ? HtmlService.createHtmlOutput(HtmlService.createHtmlOutputFromFile('Index').getContent().replace('window.__TM = false;', 'window.__TM = true;')) : HtmlService.createHtmlOutputFromFile('Index');
  return out.setTitle(teacher ? '유신고 방탈출영어 · 교사' : '유신고 방탈출영어')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* 처음 한 번 실행: 필요한 탭과 기본 설정을 만들어요 */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(function (n) {
    var sh = ss.getSheetByName(n) || ss.insertSheet(n);
    var want = TABS[n].join('|'), have = sh.getLastRow() >= 1 ? sh.getRange(1, 1, 1, TABS[n].length).getValues()[0].join('|').replace(/\|+$/, '') : null;
    if (have === null || (sh.getLastRow() === 1 && have !== want)) sh.getRange(1, 1, 1, TABS[n].length).setValues([TABS[n]]);
    else if (have !== want && want.indexOf(have + '|') === 0) sh.getRange(1, 1, 1, TABS[n].length).setValues([TABS[n]]);
    else if (have !== want) throw new Error('"' + n + '" 탭에 이전 버전 자료가 남아 있어요. 그 탭(학생, 진행, 퀴즈기록, 방탈출)을 삭제한 뒤 setup을 다시 실행해 주세요.');
    sh.getRange(1, 1, sh.getMaxRows(), TABS[n].length).setNumberFormat('@'); /* 모든 칸을 글자로 저장: 0으로 시작하는 PIN이나 = 로 시작하는 제목이 망가지지 않게 */
  });
  var first = ss.getSheetByName('Sheet1') || ss.getSheetByName('시트1');
  if (first && ss.getSheets().length > 1) ss.deleteSheet(first);
  var cur = readSettings();
  Object.keys(DEFAULTS).forEach(function (k) { if (cur[k] === undefined) setSetting(k, DEFAULTS[k]); });
  if (!classes().length) { putRow('반', { id: 'c1', name: '1반', pin: String(cur.studentPin || '17119'), activePid: String(cur.activePid || ''), lobbyId: 1, escStartAt: 0, escLimit: 0, escN: 0, escHintsMax: 0 }); cdel('cl'); }
  return '준비 완료! 설정 탭의 teacherPw 칸에 교사 비밀번호를 적어 주세요.';
}

/* ---------- 저장소 도우미 ---------- */
function sh(name) { var ss0 = SpreadsheetApp.getActiveSpreadsheet(), s = ss0.getSheetByName(name); if (!s && LAZY_TABS[name]) { s = ss0.insertSheet(name); s.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]); s.getRange(1, 1, s.getMaxRows(), TABS[name].length).setNumberFormat('@'); } if (!s) throw new Error('"' + name + '" 탭이 없어요. setup 함수를 먼저 실행해 주세요.'); return s; }
/* 99번은 교사용 '학생화면 테스트' 숨은 번호예요: 통계·명단에는 잡히지 않아요 */
function isHidNo(no) { return Number(no) === 99; }
function stuRows() { return rows('학생').filter(function (r) { return !isHidNo(r.no); }); }
function rows(name) {
  var vals = sh(name).getDataRange().getValues(), H = TABS[name], out = [];
  for (var i = 1; i < vals.length; i++) { var o = { _r: i + 1 }; for (var c = 0; c < H.length; c++) o[H[c]] = vals[i][c]; out.push(o); }
  return out;
}
function putRow(name, o) {
  var H = TABS[name], line = H.map(function (k) { return o[k] === undefined || o[k] === null ? '' : o[k]; });
  if (o._r) sh(name).getRange(o._r, 1, 1, H.length).setValues([line]);
  else { sh(name).appendRow(line); }
}
function delRow(name, r) { sh(name).deleteRow(r); }
/* 큰 탭을 통째로 읽으면 느려서, 앞쪽 몇 칸만 읽어 찾은 뒤 그 줄만 읽어요 */
function findRowBy(name, k, pred) {
  var s = sh(name), last = s.getLastRow(); if (last < 2) return null;
  var keys = s.getRange(2, 1, last - 1, k).getValues(), H = TABS[name];
  for (var i = 0; i < keys.length; i++) if (pred(keys[i])) { var line = s.getRange(i + 2, 1, 1, H.length).getValues()[0], o = { _r: i + 2 }; for (var c = 0; c < H.length; c++) o[H[c]] = line[c]; return o; }
  return null;
}
/* 큰 글(지문 자료)은 캐시에 조각내 담아 두고 6시간 동안 빠르게 꺼내 써요 */
var BIG = 30000;
function cbGet(key) {
  try {
    var c = CacheService.getScriptCache(), n = Number(c.get(key + ':n')); if (!n) return null;
    var ks = []; for (var i = 0; i < n; i++) ks.push(key + ':' + i);
    var got = c.getAll(ks), out = ''; for (var j = 0; j < n; j++) { if (got[ks[j]] == null) return null; out += got[ks[j]]; }
    return out;
  } catch (e) { return null; }
}
function cbPut(key, text) {
  try {
    var c = CacheService.getScriptCache(), n = Math.ceil(text.length / BIG), o = {};
    for (var i = 0; i < n; i++) o[key + ':' + i] = text.slice(i * BIG, (i + 1) * BIG);
    o[key + ':n'] = String(n); c.putAll(o, 21600);
  } catch (e) {}
}
function cbDel(key) {
  try { var c = CacheService.getScriptCache(), n = Number(c.get(key + ':n')) || 0, ks = [key + ':n']; for (var i = 0; i < n; i++) ks.push(key + ':' + i); c.removeAll(ks); } catch (e) {}
}
function readSettings() {
  var c = cget('st'); if (c) return c;
  var s = {}; rows('설정').forEach(function (r) { s[r.key] = r.value; });
  cput('st', s, 10); return s;
}
function setting(k) { var s = readSettings(); return s[k] === undefined ? DEFAULTS[k] : s[k]; }
function setSetting(k, v) {
  var all = rows('설정'), hit = all.filter(function (r) { return r.key === k; })[0];
  if (hit) { hit.value = v; putRow('설정', hit); } else putRow('설정', { key: k, value: v });
  cdel('st');
}
function S() { var s = readSettings(), o = {}; Object.keys(DEFAULTS).forEach(function (k) { o[k] = s[k] === undefined || s[k] === '' ? DEFAULTS[k] : s[k]; }); ['minutes', 'count', 'csat', 'retries', 'escMinutes', 'escCount', 'escHints', 'escRetries', 'lobbySeq', 'teamOn', 'teamN', 'wWord', 'wPass', 'wQuiz', 'wEsc', 'ptRetries', 'ptCount', 'ptTime', 'ptFrom', 'ptTo', 'ptLimit', 'wqRetries', 'wqCount', 'wqTimeMc', 'wqTimeTy', 'wqTimeMatch', 'wqKo', 'wqClzT', 'wqClzC', 'wqFrom', 'wqTo', 'pinFixedOk', 'rpStepSec', 'rpFastMs', 'rpFastPct', 'rpSamePct', 'hlMinN', 'hlTop', 'rwT1', 'rwT2', 'rwT3', 'rwWq', 'rwPt', 'rwQz'].forEach(function (k) { o[k] = Number(o[k]) || 0; }); o.teacherPw = String(o.teacherPw || ''); o.studentUrl = String(o.studentUrl || ''); return o; }
/* ---------- 반(클래스) ---------- */
function classes() { var c0 = cget('cl'); if (c0) return c0; var out = rows('반').map(function (r) { return { _r: r._r, id: String(r.id), name: String(r.name), pin: String(r.pin), activePid: String(r.activePid || ''), lobbyId: Number(r.lobbyId) || 0, escStartAt: Number(r.escStartAt) || 0, escLimit: Number(r.escLimit) || 0, escN: Number(r.escN) || 0, escHintsMax: Number(r.escHintsMax) || 0 }; }); cput('cl', out, 5); return out; }
function getClass(cid) { var c = classes().filter(function (x) { return x.id === String(cid); })[0]; if (!c) fail('반을 찾을 수 없어요.'); if (SS_ACT && SS_ACT.cid === c.id) c = Object.assign({}, c, { activePid: SS_ACT.pid }); return c; }   /* 자율모드: 이 요청 동안은 학생이 고른 지문이 진도예요 */
function putClass(c) { putRow('반', c); cdel('cl'); }
function SC(cid) { var st = S(), c = getClass(cid); ['activePid', 'lobbyId', 'escStartAt', 'escLimit', 'escN', 'escHintsMax'].forEach(function (k) { st[k] = c[k]; }); st.studentPin = c.pin; st.cid = c.id; st.className = c.name; return st; }
function newLobby(c) { var n = (Number(setting('lobbySeq')) || 100) + 1; setSetting('lobbySeq', n); c.lobbyId = n; c.escStartAt = 0; c.escLimit = 0; c.escN = 0; c.escHintsMax = 0; putClass(c); cdel('lobby:' + c.id); }
function delWhere(name, fn) { rows(name).filter(fn).sort(function (a, b) { return b._r - a._r; }).forEach(function (r) { delRow(name, r._r); }); }
function now() { return Date.now(); }
function nickKey(s) { return String(s == null ? '' : s).normalize('NFKC').replace(INVIS, '').toLowerCase(); }
function nickShow(s) { return String(s == null ? '' : s).normalize('NFKC').replace(INVIS, ' ').replace(/\s+/g, ' ').trim(); }
function normA(s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ''); }
function J(s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }
function rnd(n) { var c = 'abcdefghijkmnpqrstuvwxyz23456789', t = ''; for (var i = 0; i < n; i++) t += c.charAt(Math.floor(Math.random() * c.length)); return t; }
function fail(m) { var e = new Error(m); e.user = true; throw e; }

/* ---------- 지문 저장/읽기 ---------- */
var CHUNK = 40000;
function pLabel(num, title) { num = String(num == null ? '' : num).trim(); return !num ? String(title) : (/^\d+$/.test(num) ? num + '번 · ' : num + ' · ') + title; }
/* 자료 종류(지문·어휘…)마다 반별로 '공개 중'인 자료가 하나씩 있어요. 수업 중인 자료(activePid)는 하나지만, 종류별 공개 자료는 따로 기억해요 (설정 칸 kp_<반>) */
var PASS_KINDS = ['passage', 'vocab'];
function kindOfPid(pid) { var p = pid ? loadPassage(pid) : null; return p && p.kind === 'vocab' ? 'vocab' : 'passage'; }
function kpRaw(cid) { var o = J(String(setting('kp_' + cid) || ''), null); return o && typeof o === 'object' ? o : {}; }
function kindPids(cid) {
  var o = kpRaw(cid), c = getClass(cid), r = {}; PASS_KINDS.forEach(function (k) { r[k] = String(o[k] || ''); });
  if (c && c.activePid) { var k0 = kindOfPid(c.activePid); if (!r[k0]) r[k0] = String(c.activePid); }
  return r;
}
function setKindPid(cid, pid) { var o = kpRaw(cid); o[kindOfPid(pid)] = String(pid); setSetting('kp_' + cid, JSON.stringify(o)); }
var VOC_TAG = '[어휘] ';
function isVocabTitle(t) { return String(t).indexOf(VOC_TAG) === 0; }
function savePassage(id, title, status, jsonText, num) {
  if (/"kind":"vocab"/.test(jsonText.slice(0, 200)) && !isVocabTitle(title)) title = VOC_TAG + title;
  var o = { id: id, title: title, status: status, createdAt: now(), j1: jsonText.slice(0, CHUNK), j2: jsonText.slice(CHUNK, CHUNK * 2), j3: jsonText.slice(CHUNK * 2, CHUNK * 3) };
  if (jsonText.length > CHUNK * 3) fail('자료가 너무 길어요. 지문을 조금 줄여 주세요.');
  var hit = findRowBy('지문', 1, function (v) { return String(v[0]) === String(id); });
  if (hit) { o._r = hit._r; o.createdAt = hit.createdAt; }
  o.num = num === undefined ? (hit ? String(hit.num || '') : '') : String(num).trim().slice(0, 30);
  putRow('지문', o); cbDel('pj:' + id); classes().forEach(function (c) { cbDel('gpool:' + c.id); }); return o;
}
function loadPassage(pid) {
  var key = 'pj:' + pid, txt = cbGet(key), cached = txt ? J(txt, null) : null; if (cached) return cached;
  var hit = findRowBy('지문', 1, function (v) { return String(v[0]) === String(pid); });
  if (!hit) return null;
  var p = J(String(hit.j1) + String(hit.j2) + String(hit.j3), null);
  if (p && p.kind === 'vocab') vocabFill(p);
  if (p) { p._id = String(hit.id); p._status = hit.status; p._num = String(hit.num || ''); cbPut(key, JSON.stringify(p)); }
  return p;
}
/* 어휘 자료(kind:'vocab')는 지문이 없어요. 다른 기능이 빈 목록으로 읽을 수 있게 빈 칸을 채워 둬요 */
function vocabFill(p) {
  if (!p.sentences) p.sentences = []; if (!p.dict) p.dict = []; if (!p.quiz) p.quiz = []; if (!p.syntax) p.syntax = []; if (!p.escape) p.escape = {};
  if (!p.core) p.core = { head: '', one: '', metaphor: '', example: '', flow: [], tip: '' };
  return p;
}
/* 붙여 넣은 글(한 줄에 단어 하나)을 어휘 자료 JSON으로 바꿔요. 줄 모양: [번호] 단어 뜻 — 탭, 쉼표, 두 칸 이상 띄우기, " - ", " : " 어느 것이나 돼요 */
function vocabParseLine(line) {
  var t = String(line).replace(/\u00a0/g, ' ').replace(/^\s+|\s+$/g, ''); if (!t) return null;
  var n = 0, m0 = /^(\d{1,5})[\s.)\]:,\t-]+(?=\S)/.exec(t);
  if (m0 && !/^\d+\s*$/.test(t)) { n = Number(m0[1]); t = t.slice(m0[0].length); }
  var w = '', m = '', i, ext = null;
  if (t.indexOf('\t') > 0 && t.split('\t').length >= 3) {   /* 스프레드시트에서 복사: 단어 · 뜻 · 유의어 · 반의어 · 예문 · 예문 해석 (뒤쪽 칸은 비워도 돼요) */
    var cs = t.split('\t').map(function (c) { return c.replace(/^\s+|\s+$/g, ''); }); w = cs[0]; m = cs[1] || ''; ext = { syn: cs[2] || '', ant: cs[3] || '', exEn: cs[4] || '', exKo: cs[5] || '' };
  }
  else if ((i = t.indexOf('\t')) > 0) { w = t.slice(0, i); m = t.slice(i + 1); }
  else if ((i = t.search(/\s{2,}/)) > 0) { w = t.slice(0, i); m = t.slice(i); }
  else if ((i = t.search(/\s+[-:=]\s+/)) > 0) { w = t.slice(0, i); m = t.slice(i).replace(/^\s+[-:=]\s+/, ''); }
  else if ((i = t.indexOf(',')) > 0 && /^[A-Za-z]/.test(t)) { w = t.slice(0, i); m = t.slice(i + 1); }
  else { var sp = /^(\S+)\s+(.+)$/.exec(t); if (!sp) return { err: '뜻이 없어요: ' + t }; w = sp[1]; m = sp[2]; }
  w = w.replace(/^\s+|\s+$/g, ''); m = m.replace(/^[\s,]+|\s+$/g, '');
  if (!w || !m) return { err: '단어나 뜻이 비었어요: ' + String(line).slice(0, 40) };
  if (!/^[A-Za-z][A-Za-z0-9' .\-\/~()]*$/.test(w)) return { err: '영어 단어로 보이지 않아요: ' + w + ' (한 줄에 "번호 단어 뜻" 순서로 써 주세요)' };
  var o = { w: w, m: m }; if (n > 0) o.n = n;
  if (ext) {
    var spl = function (x) { return String(x).split(/\s*[,;\u3001\uff0c]\s*|\s+\/\s+/).map(function (y) { return y.replace(/^\s+|\s+$/g, ''); }).filter(Boolean); };
    var sy = spl(ext.syn), an = spl(ext.ant); if (sy.length) o.syn = sy; if (an.length) o.ant = an;
    if (ext.exEn) { var ex = { en: ext.exEn }; if (ext.exKo) ex.ko = ext.exKo; o.ex = [ex]; }
  }
  return o;
}
function vocabFromText(text, title) {
  var lines = String(text).replace(/^\ufeff/, '').split(/\r?\n/), vocab = [], errs = [];
  var started = false;
  lines.forEach(function (ln, i) {
    if (!started && String(ln).trim()) { started = true; if (/^\s*(번호|no\.?)\s*\t\s*(단어|word|영단어)/i.test(ln) || /^\s*(단어|word|영단어)\s*\t\s*(뜻|의미|meaning)/i.test(ln)) return; }   /* 맨 위 제목 줄(번호 단어 뜻 …)은 건너뛰어요 */
    var r = vocabParseLine(ln); if (!r) return; if (r.err) { if (errs.length < 20) errs.push((i + 1) + '번째 줄 — ' + r.err); return; } vocab.push(r); });
  if (errs.length) return { errors: errs };
  var hasN = vocab.some(function (v) { return v.n; });
  vocab.forEach(function (v, i) { if (!v.n) v.n = i + 1; else if (!hasN) delete v.n; });
  return { json: { version: 1, kind: 'vocab', title: String(title || '').trim(), vocab: vocab } };
}
/* 올리기 칸에 들어온 내용: JSON 이면 그대로, 아니면 단어 목록 글로 보고 바꿔요. 결과: { text, vocabText:true, errors } */
function passageInput(p) {
  var raw = String(p.json || '').replace(/^\ufeff/, ''), head = raw.replace(/^\s+/, '').charAt(0);
  if (head === '{' || head === '[') return { text: raw };
  var title = String(p.title || p.num || '').trim();
  if (!title) return { errors: ['단어 목록을 올릴 때는 위 "제목" 칸에 제목을 적어 주세요. (예: 타겟 2학기 2차)'] };
  var r = vocabFromText(raw, title); if (r.errors) return { errors: r.errors };
  return { text: JSON.stringify(r.json), vocabText: true };
}
function activePassage(cid) { var pid = getClass(cid).activePid; if (!pid) fail('아직 선생님이 오늘의 자료를 열지 않았어요.'); var p = loadPassage(pid); if (!p) fail('열려 있는 자료를 찾을 수 없어요.'); return p; }

/* ---------- 문제 만들기 (자료 → 문제 목록) ---------- */
function repFirst(text, a, b) { var i = text.indexOf(a); return i < 0 ? text : text.slice(0, i) + b + text.slice(i + a.length); }
function passageText(p) { return p.sentences.map(function (s) { return PassageLib.sentEn(p, s.no); }).join(' '); }
function maskWord(w) { return w.charAt(0) + '_' + new Array(w.length - 1).join(' _'); }
var QUIZ_SKIP_GROUPS = { vocab_meaning: 1 };   /* 학생이 한글로 뜻을 써야 하는 문제는 정답 처리가 어려워 내지 않아요(자료에는 남아 있어도 문제로 안 나가요) */
function expandQuiz(p) {
  var pt = passageText(p);
  return p.quiz.map(function (q, qi) {
    var it = { id: q.id, n: qi + 1, group: q.group, kind: q.kind, weight: WEIGHT[q.group], exp: q.exp, ev: q.ev };
    var en = q.sent ? PassageLib.sentEn(p, q.sent) : '';
    if (q.group === 'vocab_meaning') { it.type = 'blank'; it.match = 'contains'; it.prompt = '다음 영어 단어의 뜻을 한글로 쓰세요.'; it.stem = q.word; it.answer = q.answer; }
    else if (q.group === 'vocab_context') { it.type = 'mcq'; it.prompt = '밑줄 친 ' + q.phrase + '의 의미로 가장 알맞은 것은?'; it.stem = repFirst(en, q.phrase, '{{' + q.phrase + '}}'); it.choices = q.choices; it.answer = q.answer; }
    else if (q.group === 'vocab_spelling') { it.type = 'blank'; it.match = 'exact'; it.prompt = '문장의 빈칸에 알맞은 단어를 쓰세요. 주어진 첫 글자를 포함해서 단어 전체를 써야 해요. (뜻: ' + q.meaning + ' / 첫 글자와 글자 수가 힌트예요)'; it.stem = en.replace(new RegExp('\\b' + q.word + '\\b'), maskWord(q.word)); it.answer = [q.word]; }
    else if (q.group === 'content') { it.type = 'mcq'; it.prompt = q.prompt; it.stem = ''; it.choices = q.choices; it.answer = q.answer; }
    else if (q.group === 'syntax') { it.type = 'mcq'; it.prompt = q.prompt; it.stem = repFirst(en, q.phrase, '{{' + q.phrase + '}}'); it.choices = q.choices; it.answer = q.answer; }
    else if (q.group === 'order') {
      it.type = 'order'; it.prompt = '본문에 나온 순서대로 문장을 차례로 누르세요.'; it.stem = '';
      it.choices = q.sents.map(function (n) { return PassageLib.sentEn(p, n); });
      var asc = q.sents.slice().sort(function (a, b) { return a - b; });
      it.answer = asc.map(function (n) { return q.sents.indexOf(n) + 1; }); it.ord = q.sents.slice();
    }
    else { it.type = 'mcq'; it.prompt = q.prompt; var s = pt; (q.replace || []).forEach(function (r) { s = repFirst(s, r[0], r[1]); }); it.stem = s; it.choices = q.choices; it.answer = q.answer; }
    return it;
  }).filter(function (it) { return !QUIZ_SKIP_GROUPS[it.group]; });
}
function pickItems(pool, n, csatN) {
  n = Math.min(n, pool.length);
  var csat = pool.filter(function (x) { return x.group === 'csat'; }), rest = pool.filter(function (x) { return x.group !== 'csat'; });
  csatN = Math.max(n - rest.length, Math.min(csatN == null ? 4 : csatN, csat.length, n));
  var restN = n - csatN, groups = GROUP_ORDER.map(function (k) { return rest.filter(function (x) { return x.group === k; }); });
  var picked = csat.slice(0, csatN), i = 0, got = 0;
  while (got < restN) {
    var added = false;
    groups.forEach(function (g) { if (got < restN && g[i]) { picked.push(g[i]); got++; added = true; } });
    i++; if (!added) break;
  }
  return pool.filter(function (x) { return picked.indexOf(x) >= 0; });
}
/* 문항별 기록: 학생마다 문항·보기 순서가 달라도 '원래 번호'로 적어서 반 전체를 합칠 수 있어요. 걸린 시간은 답을 바꾼 시각의 차이로 어림해요(추정). 99번(테스트)은 안 남겨요 */
function quizItemRows(pid, me, attempt, items, answers, perms, times, t0, t) {
  var tm = times && typeof times === 'object' ? times : {}, base = Number(t0) || 0, order = items.filter(function (it) { return Number(tm[it.id]) > 0; }).sort(function (a, b) { return Number(tm[a.id]) - Number(tm[b.id]); }), dur = {}, prev = base;
  order.forEach(function (it) { var x = Number(tm[it.id]); dur[it.id] = base && prev ? Math.max(0, Math.min(600000, x - prev)) : 0; prev = x; });
  items.forEach(function (it) {
    var perm = perms[it.id], ans = answers[it.id], o = toOrig(it, ans, perm), f = gradeItem(it, o), pick = '';
    var sh = it.type === 'mcq' && Number(ans) > 0 ? String(Number(ans)) : '';
    if (it.type === 'mcq') pick = Number(o) > 0 ? String(o) : ''; else if (it.type === 'order' && Array.isArray(o)) pick = o.join('-');
    putRow('문항기록', { pid: String(pid), cid: String(me.cid), no: Number(me.no), attempt: Number(attempt) || 1, qid: it.id, grp: it.group === 'csat' ? 'csat' : it.group, n: it.n || '', ok: f ? 1 : 0, pick: pick, sh: sh, ms: dur[it.id] || 0, at: t });
  });
}
function kindOf(it) { return it.group === 'csat' ? (KIND_LABEL[it.kind] || '수능 변형') : GROUP_LABEL[it.group]; }
/* "실수, 잘못"처럼 뜻이 둘 이상 적힌 정답은 하나만 써도 맞게 해요 (쉼표 · 세미콜론 · 슬래시 · 가운뎃점 · '또는'으로 나눠요) */
function altAnswers(x) {
  var s = String(x == null ? '' : x), out = [normA(s)];
  s.split(/[,，;；\/・ㆍ·、]|또는|혹은/).forEach(function (p) { var k = normA(p); if (k && out.indexOf(k) < 0) out.push(k); });
  return out.filter(Boolean);
}
function gradeItem(it, ans) {
  if (it.type === 'mcq') return Number(ans) === it.answer ? 1 : 0;
  if (it.type === 'blank') { var a = normA(ans); if (!a) return 0; return it.answer.some(function (x) { return altAnswers(x).some(function (k) { return it.match === 'contains' ? a.indexOf(k) >= 0 : a === k; }); }) ? 1 : 0; }
  return Array.isArray(ans) && ans.length === it.answer.length && ans.every(function (n, i) { return Number(n) === it.answer[i]; }) ? 1 : 0;
}
function publicItem(it) { return { id: it.id, n: it.n, group: it.group, kind: it.kind, label: kindOf(it), type: it.type, weight: it.weight, prompt: it.prompt, stem: it.stem, choices: it.choices || null }; }
/* ---------- 학생마다 문제·선택지를 섞어요 (수능 유형은 항상 맨 뒤) ---------- */
function shuffleArr(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function canShuffle(it) {
  if (!it.choices || (it.type !== 'mcq' && it.type !== 'order')) return false;
  /* 지문 속 표시(①~⑤, (A)~(E))만 보기로 주는 문제는 섞으면 오히려 헷갈려서 그대로 둬요 */
  return !it.choices.every(function (c) { return /^\s*[\u2460-\u2473]\s*$|^\s*\(?[A-Ea-e]\)?\s*$/.test(String(c)); });
}
function shownChoices(it, perm) { return perm && it.choices ? perm.map(function (o) { return it.choices[o]; }) : (it.choices || null); }
function toOrig(it, ans, perm) {
  if (!perm) return ans;
  if (it.type === 'mcq') { var n = Number(ans); return n >= 1 && n <= perm.length ? perm[n - 1] + 1 : 0; }
  if (it.type === 'order' && Array.isArray(ans)) return ans.map(function (n) { n = Number(n); return n >= 1 && n <= perm.length ? perm[n - 1] + 1 : 0; });
  return ans;
}
function toShown(it, perm) {
  if (!perm) return it.answer;
  if (it.type === 'mcq') return perm.indexOf(it.answer - 1) + 1;
  if (it.type === 'order') return it.answer.map(function (o) { return perm.indexOf(o - 1) + 1; });
  return it.answer;
}
function publicItemP(it, perm) { var o = publicItem(it); o.choices = shownChoices(it, perm); return o; }
function quizRevealed(cid) { return String(setting('rv_' + cid)) === '1'; }
/* 방탈출 정답·해설 공개는 퀴즈와 따로예요 (퀴즈 정답 확인을 마친 뒤 방탈출을 하니까요) */
function escRevealed(cid) { return String(setting('re_' + cid)) === '1'; }
/* 교사가 로그인하거나 지문을 바꾸면 두 공개 버튼을 모두 다시 '가림'으로 돌려요 */
function resetReveal(cids) { cids.forEach(function (id) { ['rv_', 're_'].forEach(function (k) { if (String(setting(k + id)) === '1') setSetting(k + id, '0'); }); }); }
/* 채점 결과 한 줄. 정답·해설은 교사가 공개한 뒤에만 내려가요 */
function quizRow(it, perm, ans, f, pts, earned, reveal) {
  var o = { id: it.id, label: kindOf(it), type: it.type, prompt: it.prompt, stem: it.stem, choices: shownChoices(it, perm), ans: ans === undefined ? null : ans, ok: !!f, pts: pts, earned: earned };
  if (reveal) { o.answer = toShown(it, perm); o.exp = it.exp; o.ev = it.ev; } else o.hidden = true;
  return o;
}
/* 학생에게 보내는 학습 자료: 문제/방탈출 정답은 빼요 */
/* 학생에게 보내는 지문 자료. 정답이 새지 않게: ① 지문테스트·배틀용 매력 오답(sentences[].traps)은 화면이 안 쓰니 항상 뺌 ② 교실 서버에서는 구문 확인 문제(syntax[].drill)의 정답·해설·정답 순서도 뺌
 * (채점은 STUDENT.synAnswer 가 서버 자료로 해요). full = true 면 구문 확인 문제를 그대로(집 복습 연습용, 기록 없는 연습). 구글 판은 화면에서 채점하니 그대로 보냄 */
function studyView(p, full) {
  var srv = RUNTIME === 'server' && !full;
  return { kind: p.kind === 'vocab' ? 'vocab' : '', id: p._id, title: p.title, num: p._num || '', label: pLabel(p._num, p.title), sentences: sentsNoTraps(p.sentences), vocab: p.vocab, dict: p.dict || [], core: p.core, syntax: srv ? sxPublic(p) : p.syntax, skin: PassageLib.skinOf(p.skin) };
}
function sentsNoTraps(list) { return (list || []).map(function (s) { if (!s || s.traps === undefined) return s; var o = {}, k; for (k in s) if (k !== 'traps') o[k] = s[k]; return o; }); }

/* ---------- 학생 확인 ---------- */
function auth(p) {
  var no = Number(p.no), tok = String(p.token || ''), key = 'au:' + no + ':' + tok, c = cget(key);
  if (c) return c;
  var me = authFull(p); c = { cid: String(me.cid), no: Number(me.no), nick: String(me.nick) }; cput(key, c, 600); return c;
}
function authFull(p) {
  var no = Number(p.no), me = findRowBy('학생', 5, function (v) { return Number(v[1]) === no && String(v[4]) === String(p.token || ''); });
  if (!me || String(me.token) !== String(p.token || '')) fail('다시 입장해 주세요. (처음 화면에서 PIN, 번호, 비밀번호를 입력해요)');
  me.lastSeen = now(); return me;
}
function progRow(pid, cid, no) {
  var hit = rows('진행').filter(function (r) { return String(r.pid) === String(pid) && String(r.cid) === String(cid) && Number(r.no) === Number(no); })[0];
  return hit || { pid: pid, cid: cid, no: no, steps: '', attempts: 0, best: '', bestTime: '', quizRun: '', updatedAt: now() };
}
var PR_MODES_OK = ['ko1', 'en1', 'ko2', 'en2'];
function prOf(row) { var o = {}; String(row.steps || '').split('|').forEach(function (x) { var m = /^(ko1|en1|ko2|en2):(\d+)=(\d+)$/.exec(x); if (m) (o[m[1]] = o[m[1]] || {})[m[2]] = Number(m[3]); }); return o; }
function stepsOf(row) { var o = {}, l = String(row.steps || '').split('|'); STEPS.forEach(function (k) { o[k] = l.indexOf(k) >= 0; }); return o; }
function meView(me, row) {
  var st = S(), run = J(row.quizRun, null), live = run && run.deadline > now();
  return { cid: String(me.cid), no: Number(me.no), nick: String(me.nick), avatar: avNorm(me.avatar), rm: rmOf(me), steps: stepsOf(row), pr: prOf(row), attemptsUsed: Number(row.attempts) || 0, best: row.best === '' ? null : Number(row.best), time: row.bestTime === '' ? null : Number(row.bestTime), quizLive: !!live, overall: overallOf(me) };
}
/* 설정 탭의 avImgs 칸: {"mage":"https://그림주소"} 형태. 캐릭터별 그림 주소만 걸러서 학생 화면에 전달해요 */
function avImgs() {
  var raw = J(S().avImgs, {}), out = {};
  if (raw && typeof raw === 'object') AV_KINDS.forEach(function (k) { var u = String(raw[k] == null ? '' : raw[k]).trim(); if (/^https:\/\/[^\s"'<>]{4,300}$/.test(u)) out[k] = u; });
  return out;
}
var RD_MODES = ['rd', 'cmp', 'one'];   /* 지문 분석 보기 방식: 읽기 · 대조 · 한 문장 */
function publicSettings() { var s = S(); return { qReq: String(s.qReq || ''), qPct: s.qPct == null || s.qPct === '' ? 60 : Number(s.qPct), avImgs: avImgs(), rdMode: RD_MODES.indexOf(String(s.rdMode)) >= 0 ? String(s.rdMode) : 'rd', rdPick: s.rdPick == null || s.rdPick === '' || Number(s.rdPick) ? 1 : 0, minutes: s.minutes, count: s.count, csat: s.csat, retries: s.retries, escMinutes: s.escMinutes, escCount: s.escCount, escHints: s.escHints, escRetries: s.escRetries }; }

/* ---------- 비밀번호 · 닉네임 ----------
 * 학생은 (반, 번호)로 구분하고, 처음 들어올 때 정한 숫자 4~6자리 비밀번호로 확인해요. 닉네임은 한 번 정하면 고정이고 전체 학생 중에 안 겹칠 때만 바꿀 수 있어요.
 * 교사는 비밀번호를 볼 수 없고 초기화만 할 수 있어요 (비밀번호는 암호처럼 바꿔서 저장해요). */
function validPw(pw) { return /^\d{4,6}$/.test(String(pw == null ? '' : pw)); }
function pwHash(cid, no, pw) {
  var t = 'ys|' + cid + '|' + Number(no) + '|' + String(pw);
  if (typeof Utilities !== 'undefined' && Utilities.computeDigest) { var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8); return d.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
  return 'f' + hashSeed(t).toString(16) + hashSeed(t + '#').toString(16);
}
/* ----- 비밀번호 보강 (v129) -----
 * ① 학생 비밀번호에 '서버만 아는 비밀값(pepper)'을 섞어요(저장 값 앞에 p1: 이 붙어요). 비밀값은 데이터 파일·시트가 아니라 서버 config.json / 구글 스크립트 속성에만 있어요.
 *    켜는 건 교사가 버튼으로 해요(서버 > 서버·접속 주소). 구글과 동기화 중이면 서버가 비밀값을 구글에 건네고, 구글이 받았다고 답한 뒤부터 새 해시를 써요(옛 구글 코드면 계속 옛 방식).
 *    옛 해시는 로그인할 때 새 해시로 바뀌어요. 비밀값을 잃어버리면 p1: 학생은 비밀번호를 초기화해야 해요 → config.json 을 백업해 두세요.
 * ② 교사 비밀번호는 'sha256$소금$해시' 모양으로 저장할 수 있어요(설정 칸·config.json). 입력은 그대로 평문으로 해요. */
var PEPPER = '', PEPPER_READY = null;
var EXAM_ON = false;   /* 교실 서버가 시작할 때 config.json 의 exam 값을 넣어 줘요. 기본은 꺼짐 */
function sha256hex(t) {
  t = String(t);
  if (typeof Utilities !== 'undefined' && Utilities.computeDigest) { var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8); return d.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
  var o = ''; for (var i = 0; i < 8; i++) o += ('00000000' + (hashSeed(t + '#' + i) >>> 0).toString(16)).slice(-8); return o;   /* 시험용(진짜 암호가 아님) */
}
function hexRnd(n) { var c = '0123456789abcdef', t = ''; for (var i = 0; i < n; i++) t += c.charAt(Math.floor(Math.random() * 16)); return t; }
function safeEq(a, b) { a = String(a); b = String(b); var r = a.length === b.length ? 0 : 1; for (var i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return r === 0; }
function pepperGet() { if (PEPPER) return PEPPER; try { if (typeof PropertiesService !== 'undefined') return String(PropertiesService.getScriptProperties().getProperty('pepper') || ''); } catch (e) {} return ''; }
function pepperReady() { return PEPPER_READY === null ? RUNTIME !== 'server' : !!PEPPER_READY; }
/* 구글 쪽: 서버가 보낸 비밀값을 받아 둬요. 이미 다른 값이 있으면 거절해요 */
function pepperAccept(v) {
  v = String(v || ''); if (!v) return; var cur = pepperGet();
  if (cur && cur !== v) fail('구글의 비밀번호 비밀값이 서버와 달라요. (서버 config.json 의 pepper 와 구글 스크립트 속성 pepper 를 같게 맞춰야 해요)');
  if (!cur) { try { if (typeof PropertiesService !== 'undefined') PropertiesService.getScriptProperties().setProperty('pepper', v); } catch (e) {} PEPPER = v; }
}
function pwHash2(cid, no, pw) { return 'p1:' + sha256hex('ys2|' + pepperGet() + '|' + cid + '|' + Number(no) + '|' + String(pw)); }
function pwStore(cid, no, pw) { return pepperGet() && pepperReady() ? pwHash2(cid, no, pw) : pwHash(cid, no, pw); }
function pwOk(me, pw) {
  var st = String(me.pw || '');
  if (st.indexOf('p1:') === 0) { if (!pepperGet()) fail('이 컴퓨터에는 비밀번호 비밀값이 없어서 확인할 수 없어요. 선생님께 알려 주세요.'); return safeEq(pwHash2(me.cid, me.no, pw), st); }
  return safeEq(pwHash(me.cid, me.no, pw), st);
}
/* 교사 비밀번호: 저장 값이 sha256$소금$해시 이면 해시로 비교하고, 아니면 예전처럼 비교해요 */
function teacherPwMake(pw) { var salt = hexRnd(16); return 'sha256$' + salt + '$' + sha256hex(salt + '|' + String(pw)); }
function tpwEq(entered, stored) {
  stored = String(stored == null ? '' : stored); var m = /^sha256\$([0-9a-f]{8,32})\$([0-9a-f]{64})$/.exec(stored);
  if (m) return safeEq(sha256hex(m[1] + '|' + String(entered == null ? '' : entered)), m[2]);
  return pwEq(entered, stored);
}
var PW_TRIES = 5;
/* ----- 너무 쉬운 비밀번호는 새로 정할 때 거절해요 (이미 쓰는 비밀번호는 그대로 돼요). 시험용 __WEAKOK 가 켜져 있으면 검사하지 않아요 ----- */
function weakPw(pw, no) {
  pw = String(pw); var n = Number(no) || 0;
  if (/^(\d)\1+$/.test(pw)) return '같은 숫자만 반복하는 번호';
  if ('0123456789'.indexOf(pw) >= 0 || '9876543210'.indexOf(pw) >= 0) return '연속된 숫자';
  if (n > 0 && (pw === ('0000' + n).slice(-4) || pw === ('00' + n).slice(-2) + ('00' + n).slice(-2) || pw === String(n) + String(n) || pw === ('000000' + n).slice(-6))) return '출석번호와 같은 번호';
  if (['1004', '2580', '1212', '1122', '112233', '121212', '1357', '2468', '0852', '147258', '123123', '5678', '2000', '0123'].indexOf(pw) >= 0) return '많이 쓰는 번호';
  return '';
}
function pwWeakFail(pw, no) {
  if (typeof __WEAKOK !== 'undefined' && __WEAKOK) return;
  var w = weakPw(pw, no); if (w) fail('너무 쉬운 번호예요(' + w + '). 생일·전화번호·0000·1234는 쓰지 말고, 다른 사이트에서 쓰지 않는 숫자로 정해 주세요. (← 뒤로 가서 비밀번호를 다시 정해 줘요)');
}
/* ----- 입장 코드: 수업 화면(리모컨)이 열려 있는 동안만 쓸 수 있는 5자리 코드. 고정 PIN 대신 쓰면 집·밖에서 몰래 들어오는 것을 막아요 (교실 서버 전용) ----- */
var JC_ST = {}, JC_TTL_MS = 50 * 60000;   /* 입장 코드는 만든 때부터 50분(수업 한 시간) 동안만 새로 들어올 수 있어요(이미 들어온 학생은 접속표가 있어 계속 써요) */
/* 입장 코드·수업 시작 시각은 서버를 껐다 켜도 이어지게 설정 칸 jcst 에 저장해요(교실 서버 전용). 시작할 때 jcRestore 로 되살려요 */
function jcSave() { try { setSetting('jcst', JSON.stringify(JC_ST)); } catch (e) {} }
function jcRestore() { try { var o = JSON.parse(String(setting('jcst') || '')); if (o && typeof o === 'object' && !Array.isArray(o)) JC_ST = o; } catch (e) {} }
function jcLive(r) { return !!r && !!r.at && now() - r.at <= JC_TTL_MS + (r.ext || 0); }   /* ext = 선생님이 '연장'으로 늘린 시간(수업 시작 시각 at 은 그대로라 보상의 '한 수업' 범위는 안 바뀌어요) */
function jcNewCode() {
  var cls = classes(), code, g = 0;
  do { code = String(10000 + Math.floor(Math.random() * 90000)); g++; }
  while (g < 50 && (cls.some(function (c) { return c.pin === code; }) || Object.keys(JC_ST).some(function (k) { return JC_ST[k].code === code; })));
  return code;
}
/* PIN(고정) 또는 입장 코드로 반을 찾아요 */
function classByPin(pin) {
  pin = String(pin == null ? '' : pin).trim();
  var cl = classes().filter(function (c) { return c.pin === pin; })[0];
  if (cl) { if (RUNTIME === 'server' && !(typeof __FIXEDPINOK !== 'undefined' && __FIXEDPINOK)) fail('고정 PIN은 쓸 수 없어요. 선생님 화면(리모컨)에 나온 입장 코드를 입력해 주세요.'); return cl; }   /* 교실 서버 수업은 입장 코드로만 */
  if (RUNTIME === 'server' && pin) {
    var hit = classes().filter(function (c) { var r = JC_ST[c.id]; return r && r.code === pin; })[0];
    if (hit) { if (jcLive(JC_ST[hit.id])) return hit; fail('이 입장 코드는 끝났어요. 입장 코드는 수업을 시작한 뒤 50분 동안만 쓸 수 있어요. 선생님께 알려 주세요.'); }
  }
  return null;
}
function pwLocked(cid, no) { return (Number(cget('pwf:' + cid + ':' + no)) || 0) >= PW_TRIES; }
function pwFailed(cid, no) { var k = 'pwf:' + cid + ':' + no, n = (Number(cget(k)) || 0) + 1; cput(k, n, 300); }
function pwCheck(me, pw) {
  if (pwLocked(me.cid, me.no)) fail('비밀번호를 여러 번 틀렸어요. 5분 뒤에 다시 해 보거나 선생님께 초기화를 부탁해요.');
  if (!validPw(pw) || !pwOk(me, pw)) { pwFailed(me.cid, me.no); fail('번호나 비밀번호가 맞지 않아요.'); }
  cdel('pwf:' + me.cid + ':' + me.no);
  if (pepperGet() && pepperReady() && String(me.pw).indexOf('p1:') !== 0) me.pw = pwHash2(me.cid, me.no, pw);   /* 옛 해시는 로그인할 때 새 해시로 바꿔요 */
}
function nickProblem(cid, raw, exceptNo) {
  var nick = nickShow(raw); if (!nick) return '닉네임을 입력해 주세요.';
  if (Array.from(nick).length < 2) return '닉네임은 2글자 이상으로 해 주세요.';
  if (Array.from(nick).length > 10) return '닉네임은 10글자 이하로 해 주세요.';
  var key = nickKey(nick);
  if (rows('학생').some(function (r) { return !(String(r.cid) === String(cid) && Number(r.no) === Number(exceptNo)) && String(r.nickKey) === key; })) return '이미 다른 친구가 쓰고 있는 닉네임이에요. (모든 반 통틀어 하나뿐이고, 공백만 다른 것도 같은 닉네임으로 봐요) 다른 닉네임을 골라 주세요.';
  return '';
}
/* 반·번호·비밀번호로 학생을 찾아 확인해요. 처음이면 {step:'register'}, 비밀번호가 아직 없으면 {step:'setpw'}를 돌려줘서 화면이 다음 단계를 보여 줘요 */
function loginWho(cl, p) {
  var no = parseInt(p.no, 10); if (!(no >= 1 && no <= 98)) fail('출석번호는 1~98 사이 숫자로 입력해 주세요.');
  var pw = String(p.pw == null ? '' : p.pw).trim(), me = rows('학생').filter(function (r) { return String(r.cid) === cl.id && Number(r.no) === no; })[0], av = avNorm(p.avatar), created = false;
  if (!me) {
    if (!p.nick) return { step: 'register' };
    if (!validPw(pw)) fail('비밀번호는 숫자 4~6자리로 정해 주세요.');
    pwWeakFail(pw, no);
    var prob = nickProblem(cl.id, p.nick, no); if (prob) fail(prob);
    var nick = nickShow(p.nick);
    me = { cid: cl.id, no: no, nick: nick, nickKey: nickKey(nick), token: rnd(16), joinedAt: now(), lastSeen: now(), avatar: av || avRandom(), pw: pwStore(cl.id, no, pw) }; created = true;
  } else if (!String(me.pw || '')) {
    if (!p.setPw) return { step: 'setpw' };
    if (!validPw(pw)) fail('비밀번호는 숫자 4~6자리로 정해 주세요.');
    pwWeakFail(pw, no);
    me.pw = pwStore(cl.id, no, pw);
  } else pwCheck(me, pw);
  me.lastSeen = now();
  if (!created) { if (av && (p.avTouched || !avNorm(me.avatar))) me.avatar = av; else if (!avNorm(me.avatar)) me.avatar = avRandom(); }
  putRow('학생', me); return { me: me, no: no, resumed: !created, renamed: false, blocked: false };
}
function findMe(me) { return rows('학생').filter(function (r) { return String(r.cid) === String(me.cid) && Number(r.no) === Number(me.no); })[0]; }
function accNickCheck(p) {
  var cid, ex = 0;
  if (p.token) { var me = auth(p); cid = me.cid; ex = me.no; }
  else { var cl = p.pin !== undefined ? classByPin(p.pin) : classes().filter(function (c) { return c.id === String(p.cid); })[0]; if (!cl) fail('반을 찾을 수 없어요.'); cid = cl.id; ex = parseInt(p.no, 10) || 0; }
  var prob = nickProblem(cid, p.nick, ex); return { available: !prob, msg: prob || '사용할 수 있는 닉네임이에요.' };
}
function accNickChange(p) {
  var me = auth(p), prob = nickProblem(me.cid, p.nick, me.no); if (prob) fail(prob);
  var row = findMe(me), nick = nickShow(p.nick); if (!row) fail('다시 입장해 주세요.');
  row.nick = nick; row.nickKey = nickKey(nick); putRow('학생', row);
  cdel('au:' + me.no + ':' + String(row.token)); cdel('lobby:' + me.cid); Object.keys(GAMES).forEach(function (g) { cdel('gr:' + g); });
  return { nick: nick };
}
function accPwChange(p) {
  var me = auth(p), row = findMe(me); if (!row) fail('다시 입장해 주세요.');
  if (String(row.pw || '')) pwCheck(row, String(p.oldPw == null ? '' : p.oldPw).trim());
  if (!validPw(p.newPw)) fail('새 비밀번호는 숫자 4~6자리로 정해 주세요.');
  pwWeakFail(p.newPw, row.no);
  row.pw = pwStore(row.cid, row.no, String(p.newPw)); putRow('학생', row); return { ok: true };
}
/* ---------- 학생 기능 ---------- */
var STUDENT = {
  join: function (p) {
    var pin = String(p.pin || '').trim(), cl = classByPin(pin); if (!cl) fail('PIN이 맞지 않아요. 교실 화면의 입장 코드(또는 선생님이 알려 준 숫자)를 다시 확인해 주세요.');
    var pass = activePassage(cl.id), J1 = loginWho(cl, p); if (J1.step) return { step: J1.step, className: cl.name };
    var me = J1.me, no = J1.no, resumed = J1.resumed, renamed = J1.renamed, blocked = J1.blocked;
    var row = progRow(pass._id, cl.id, no);
    return { className: cl.name, token: String(me.token), resumed: resumed, renamed: renamed, nickBlocked: blocked, me: meView(me, row), passage: studyView(pass), settings: publicSettings(), game: gameOpen(cl.id) && row.best !== '', gameWait: gameOpen(cl.id) && row.best === '', force: Number(setting('fe_' + cl.id)) || 0, now: now() };
  },
  setAvatar: function (p) {
    var me = authFull(p), av = avNorm(p.avatar); if (!av) fail('캐릭터를 다시 골라 주세요.');
    me.avatar = av; putRow('학생', me); return { avatar: av };
  },
  state: function (p) {
    var me = authFull(p), pass = activePassage(me.cid), row = progRow(pass._id, me.cid, me.no); putRow('학생', me);
    return { className: getClass(me.cid).name, me: meView(me, row), passage: studyView(pass), settings: publicSettings(), now: now() };
  },
  step: function (p) {
    var me = auth(p), pass = activePassage(me.cid); if (STEPS.indexOf(p.step) < 0) fail('알 수 없는 단계예요.');
    var row = progRow(pass._id, me.cid, me.no), l = String(row.steps || '').split('|').filter(Boolean);
    if (l.indexOf(p.step) < 0) { l.push(p.step); row.steps = l.join('|'); row.updatedAt = now(); putRow('진행', row); }
    return { steps: stepsOf(row) };
  },
  quizStart: function (p) {
    var me = auth(p), pass = activePassage(me.cid), st = S(), row = progRow(pass._id, me.cid, me.no), run = J(row.quizRun, null);
    var pool = expandQuiz(pass), t = now();
    if (run && run.deadline > t && !run.done) { var its0 = run.ids.map(function (id) { return pool.filter(function (x) { return x.id === id; })[0]; }); return { items: its0.map(function (x) { return publicItemP(x, run.perm && run.perm[x.id]); }), startedAt: run.startedAt, deadline: run.deadline, now: t, resumed: true, attemptsUsed: Number(row.attempts) || 0 }; }
    var allowed = 1 + st.retries; if ((Number(row.attempts) || 0) >= allowed && !ssFree(me.cid)) fail('도전 기회를 모두 썼어요.');
    var picked = pickItems(pool, st.count, st.csat), items = shuffleArr(picked.filter(function (x) { return x.group !== 'csat'; })).concat(shuffleArr(picked.filter(function (x) { return x.group === 'csat'; }))), perm = {};
    items.forEach(function (x) { if (canShuffle(x)) { var pm = shuffleArr(x.choices.map(function (c, i) { return i; })), g = 0; if (x.type === 'order') while (g++ < 30 && x.ord && isAscSents(x.ord, pm)) pm = shuffleArr(pm); perm[x.id] = pm; } });
    row.attempts = (Number(row.attempts) || 0) + 1;
    if (ssFree(me.cid)) ssStartLog(me, 'qz', String(pass._id), row.attempts);
    row.quizRun = JSON.stringify({ ids: items.map(function (x) { return x.id; }), perm: perm, startedAt: t, deadline: t + st.minutes * 60000, attempt: row.attempts });
    row.updatedAt = t; putRow('진행', row);
    return { items: items.map(function (x) { return publicItemP(x, perm[x.id]); }), startedAt: t, deadline: t + st.minutes * 60000, now: t, resumed: false, attemptsUsed: row.attempts };
  },
  quizSubmit: function (p) {
    var me = auth(p), pass = activePassage(me.cid), st = S(), row = progRow(pass._id, me.cid, me.no), run = J(row.quizRun, null);
    if (!run || run.done) fail('제출할 퀴즈가 없어요.');
    var pool = expandQuiz(pass), items = run.ids.map(function (id) { return pool.filter(function (x) { return x.id === id; })[0]; }), answers = p.answers || {}, t = now(), late = t > run.deadline + (run.forced ? 120000 : QUIZ_GRACE_MS);
    if (late) answers = {}; /* 마감 시간이 한참 지나서 도착한 답은 점수에 넣지 않아요 */
    var sumW = items.reduce(function (s, i) { return s + i.weight; }, 0), rowsOut = [], total = 0, correct = 0, by = {}, reveal = quizRevealed(me.cid);
    items.forEach(function (it) {
      var perm = run.perm && run.perm[it.id], ans = answers[it.id], f = gradeItem(it, toOrig(it, ans, perm)), pts = it.weight / sumW * QUIZ_PTS, earned = f * pts;
      total += earned; if (f) correct++;
      var k = kindOf(it); by[k] = by[k] || { n: 0, sum: 0 }; by[k].n++; by[k].sum += f;
      rowsOut.push(quizRow(it, perm, ans, f, pts, earned, reveal));
    });
    if (!late && !isHidNo(me.no)) quizItemRows(pass._id, me, run.attempt, items, answers, run.perm || {}, p.times, p.t0, t);   /* 문항별 기록(정답 여부·고른 보기·걸린 시간 추정) */
    var limit = Math.max(1, Math.round((run.deadline - run.startedAt) / 1000)), elapsed = Math.max(0, Math.min(limit, Math.round((Math.min(t, run.deadline) - run.startedAt) / 1000)));
    /* 점수 = 정답 점수(최대 800, 문제 난이도별 배점) + 시간 점수(최대 200, 정답률 x 남은 시간 비율) */
    var accFrac = total / QUIZ_PTS, timePart = QUIZ_TIME_PTS * accFrac * Math.max(0, 1 - elapsed / limit), score = Math.round(total + timePart);
    putRow('퀴즈기록', { pid: pass._id, cid: me.cid, no: me.no, attempt: run.attempt, score: score, correct: correct, count: items.length, timeSec: elapsed, submittedAt: t, by: JSON.stringify(by) });
    /* 순위에 올라가는 점수는 도전한 모든 기록의 평균이에요 */
    var mine = rows('퀴즈기록').filter(function (r) { return String(r.pid) === pass._id && String(r.cid) === String(me.cid) && Number(r.no) === Number(me.no); });
    if (ssHasRun(me.cid, me.no, 'qz', pass._id)) { var bst = mine.slice().sort(function (a, b) { return Number(b.score) - Number(a.score) || Number(a.timeSec) - Number(b.timeSec); })[0]; row.best = Number(bst.score); row.bestTime = Number(bst.timeSec); }   /* 자율학습: 최고 점수가 대표 점수 */
    else { row.best = Math.round(mine.reduce(function (a, r) { return a + Number(r.score); }, 0) / mine.length); row.bestTime = Math.round(mine.reduce(function (a, r) { return a + Number(r.timeSec); }, 0) / mine.length); }
    cput('qd:' + pass._id + ':' + me.cid + ':' + me.no, 1, 21600); cdel('qn:' + pass._id + ':' + me.cid + ':' + me.no);
    run.done = true; run.ans = answers; run.res = { score: score, correct: correct, count: items.length, elapsed: elapsed, by: by, parts: { acc: Math.round(total), time: Math.round(timePart) }, late: late, forced: !!run.forced }; row.quizRun = JSON.stringify(run); row.updatedAt = t; putRow('진행', row);
    var lst = rows('진행').filter(function (r) { return String(r.pid) === pass._id && String(r.cid) === String(me.cid) && r.best !== ''; }).map(function (r) { return { no: Number(r.no), best: Number(r.best), time: Number(r.bestTime) }; });
    lst.sort(function (a, b) { return b.best - a.best || a.time - b.time || a.no - b.no; });
    var rk = 0; lst.forEach(function (x, i) { if (x.no === Number(me.no)) rk = i + 1; });
    return { revealed: reveal, late: late, forced: !!run.forced, parts: { acc: Math.round(total), time: Math.round(timePart) }, rows: rowsOut, score: score, avg: row.best, tries: mine.length, correct: correct, count: items.length, elapsed: elapsed, by: by, me: meView(me, row), rank: rk };
  },
  quizReview: function (p) {
    var me = auth(p), pass = activePassage(me.cid), row = progRow(pass._id, me.cid, me.no), run = J(row.quizRun, null);
    if (!run || !run.done || !run.res) fail('아직 제출한 퀴즈가 없어요.');
    if (p.rev) ssAnsMark(me, 'qz', String(pass._id), Number(run.attempt));
    var pool = expandQuiz(pass), reveal = quizRevealed(me.cid) || ssRevNow(me, 'qz', pass._id, run.attempt), answers = run.ans || {}, sumW = 0, out = [];
    var items = run.ids.map(function (id) { return pool.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
    items.forEach(function (it) { sumW += it.weight; });
    items.forEach(function (it) { var perm = run.perm && run.perm[it.id], ans = answers[it.id], f = gradeItem(it, toOrig(it, ans, perm)), pts = it.weight / sumW * QUIZ_PTS; out.push(quizRow(it, perm, ans, f, pts, f * pts, reveal)); });
    var r = run.res;
    return { revealed: reveal, review: true, late: !!r.late, forced: !!r.forced, parts: r.parts, rows: out, score: r.score, avg: row.best, tries: Number(row.attempts) || 0, correct: r.correct, count: r.count, elapsed: r.elapsed, by: r.by, me: meView(me, row), rank: 0 };
  },
  rank: function (p) {
    var me = auth(p), pass = activePassage(me.cid), nicks = {}, avs = {}; rows('학생').filter(function (r) { return String(r.cid) === String(me.cid); }).forEach(function (r) { nicks[Number(r.no)] = String(r.nick); avs[Number(r.no)] = avNorm(r.avatar); });
    var list = rows('진행').filter(function (r) { return String(r.pid) === pass._id && String(r.cid) === String(me.cid) && r.best !== '' && !isHidNo(r.no); }).map(function (r) { return { no: Number(r.no), best: Number(r.best), time: Number(r.bestTime) }; });   /* 99번(테스트)은 빼요 */
    list.sort(function (a, b) { return b.best - a.best || a.time - b.time || a.no - b.no; });
    var all = list.map(function (r, i) { return { rank: i + 1, nick: nicks[r.no] || '', av: avs[r.no] || '', score: r.best, time: r.time, me: r.no === Number(me.no) }; }), mine = null;
    all.forEach(function (r) { if (r.me) mine = r; });
    return { list: all.slice(0, 10), total: all.length, mine: mine && mine.rank > 10 ? mine : null };
  }
};

/* ---------- 방탈출 ---------- */
function escPhase(st, t) {
  t = t || now();
  if (!st.escStartAt) return 'lobby';
  if (t < st.escStartAt) return 'countdown';
  if (t < st.escStartAt + st.escLimit * 1000) return 'running';
  return 'ended';
}
/* 방탈출 줄은 번호를 기억해 두었다가 그 줄만 읽어 확인해요 (탭이 길어져도 느려지지 않아요). 줄이 밀렸으면 처음부터 다시 찾아요 */
function escRow(lid, no) {
  var H = TABS['방탈출'], key = 'er:' + lid + ':' + no, r = Number(cget(key)) || 0;
  if (r >= 2) {
    var s = sh('방탈출');
    if (r <= s.getLastRow()) {
      var line = s.getRange(r, 1, 1, H.length).getValues()[0];
      if (Number(line[0]) === Number(lid) && Number(line[3]) === Number(no)) { var o = { _r: r }; for (var c = 0; c < H.length; c++) o[H[c]] = line[c]; return o; }
    }
  }
  var hit = findRowBy('방탈출', 4, function (v) { return Number(v[0]) === Number(lid) && Number(v[3]) === Number(no); });
  if (hit) cput(key, hit._r, 21600);
  return hit;
}
/* 진행 상황은 캐시(빠름)에 먼저 적고, 스프레드시트에는 중요한 순간(다음 방·힌트·끝)에만 적어요 */
var LOCK_STATE = 0; /* 0: 잠금 없음, 1: api()가 잠금을 잡고 있음, 2: 이 함수 안에서 잡음 */
function escKey(lid, no) { return 'es:' + lid + ':' + no; }
function escCachePut(lid, no, main, u) { cput(escKey(lid, no), { u: u || now(), s: JSON.stringify(main) }, 21600); }
function escForget(lid, no) { cdel(escKey(lid, no)); cdel('er:' + lid + ':' + no); }
function escRowState(row) { var c = cget(escKey(row.lid, row.no)); return c && Number(c.u) >= Number(row.updatedAt || 0) ? c.s : row.state; }
function escCommit(row, main, practice) {
  var go = function (mine) {
    var r = row;
    if (row._stub || !mine) { r = escRow(row.lid, row.no); if (!r) return; }
    if (practice) escPutPractice(r, main); else escSave(r, main);
  };
  if (LOCK_STATE) return go(LOCK_STATE === 1);
  var lock = LockService.getScriptLock(); lock.waitLock(20000); LOCK_STATE = 2;
  try { go(false); } finally { LOCK_STATE = 0; try { lock.releaseLock(); } catch (e) {} }
}
function escFresh(st, pass, me) {
  var rec = tmRead(st.cid), cfg = tmCfg(st, rec), seedKey = st.lobbyId + ':' + me.no, mh = st.escHintsMax, tm = 0;
  if (cfg.on) { tm = Number(rec.a[me.no]) || 0; if (!tm) fail('이번 팀플레이는 팀이 이미 정해졌어요. 다음 판에 함께해요.'); seedKey = st.lobbyId + ':T' + tm; mh = Number(rec.hs && rec.hs[me.no]) || 0; }
  var o = { items: buildEscItems(pass, st.escN, seedKey), idx: 0, solved: [], wrong: 0, hintsUsed: 0, hintPen: 0, hintLvl: {}, startedAt: st.escStartAt, deadline: st.escStartAt + st.escLimit * 1000, maxHints: mh, done: null };
  if (tm) { o.tm = tm; o.solvedAt = []; }
  return o;
}
function escPool(p, type) { return (p.escape && p.escape[type]) || []; }
function hashSeed(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function seeded(seed) { var a = seed || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function scrambleLetters(word, seed) {
  var r = seeded(seed), a = word.split(''), out = word, tries = 0;
  while (out === word && tries++ < 20) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } out = a.join(''); }
  return out;
}
function seededShuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
/* 학생마다 문제 선택·순서가 달라요. OX는 O/X가 번갈아 나오거나 한쪽으로 쏠리지 않게 하고, 순서 문제는 제시 순서를 섞어요 */
function buildEscItems(p, n, seedKey) {
  n = Math.max(5, Math.min(15, n));
  var base = Math.floor(n / 5), extra = n % 5, items = [], r = seeded(hashSeed(seedKey + ':sel'));
  ESC_ORDER.forEach(function (t, i) {
    var pool = escPool(p, t), cnt = Math.min(base + (i < extra ? 1 : 0), pool.length), idx = pool.map(function (x, k) { return k; }), pick = [];
    for (var tries = 0; tries < 40; tries++) {
      pick = seededShuffle(idx, r).slice(0, cnt);
      if (t !== 'ox' || cnt < 3) break;
      var a = pick.map(function (k) { return pool[k].answer ? 1 : 0; }), alt = true, same = true;
      for (var q = 1; q < a.length; q++) { if (a[q] === a[q - 1]) alt = false; else same = false; }
      if (!alt && !same) break;
    }
    pick.forEach(function (j) {
      var it = { type: t, j: j };
      if (t === 'scramble') it.letters = scrambleLetters(pool[j].answer, hashSeed(seedKey + ':' + j));
      if (t === 'mcq' && pool[j].choices && pool[j].choices.length > 1) it.pm = seededShuffle(pool[j].choices.map(function (x, k) { return k; }), seeded(hashSeed(seedKey + ':mc:' + j)));
      if (t === 'order') { var sp = seededShuffle(pool[j].sents.map(function (x, k) { return k; }), r), g = 0; while (g++ < 30 && isAscSents(pool[j].sents, sp)) sp = seededShuffle(sp, r); it.sp = sp; }
      items.push(it);
    });
  });
  var sumW = items.length * (items.length + 1) / 2;
  items.forEach(function (it, k) { it.pts = ESC_Q * (k + 1) / sumW; });
  return items;
}
function isAscSents(sents, sp) { for (var i = 1; i < sp.length; i++) if (sents[sp[i]] < sents[sp[i - 1]]) return false; return true; }
function escSents(it, d) { return it && it.sp && it.sp.length === d.sents.length ? it.sp.map(function (k) { return d.sents[k]; }) : d.sents; }
/* 방탈출 객관식: 학생마다 보기 순서를 섞어요 (it.pm = 보여 주는 순서의 원래 번호). 힌트·해설 속 "B번"도 보이는 순서에 맞춰 바꿔요 */
function escPmOk(it, d) { return !!(it && it.type === 'mcq' && it.pm && d.choices && it.pm.length === d.choices.length); }
function escChoices(it, d) { return escPmOk(it, d) ? it.pm.map(function (k) { return d.choices[k]; }) : d.choices; }
function escShownAns(it, d) { return escPmOk(it, d) ? it.pm.indexOf(d.answer - 1) + 1 : d.answer; }
function escLetters(it, d, text) {
  if (!escPmOk(it, d) || typeof text !== 'string') return text;
  return text.replace(/(^|[^A-Za-z])([A-E])(\s*번)/g, function (m, pre, L, tail) { var o = 'ABCDE'.indexOf(L), n = o >= 0 && o < it.pm.length ? it.pm.indexOf(o) : -1; return n < 0 ? m : pre + 'ABCDE'.charAt(n) + tail; });
}
function escData(p, it) { return escPool(p, it.type)[it.j]; }
function escOrderAns(d, it) { var ds = escSents(it, d), asc = ds.slice().sort(function (a, b) { return a - b; }); return asc.map(function (n) { return ds.indexOf(n) + 1; }); }
function escHints(p, it) {
  var d = escData(p, it);
  if (it.type === 'ox') return d.hint;
  if (it.type === 'mcq') return escPmOk(it, d) ? { t: d.hint.t, s: d.hint.s, u: escLetters(it, d, d.hint.u) } : d.hint;
  if (it.type === 'word' || it.type === 'scramble') { var a = d.answer; return { t: '첫 글자는 ' + a.charAt(0) + '예요. 아래 문장에서 ' + (it.type === 'word' ? '찾아봐요.' : '비슷한 단어를 찾아봐요.'), s: [d.ev], u: '정답은 ' + a + '예요. 철자는 ' + a.split('').join('-') + '. 그대로 입력해 보세요.' }; }
  var first = Math.min.apply(null, d.sents), ans = escOrderAns(d, it);
  return { t: '가장 먼저 오는 문장은 바로 이 문장이에요.', s: [first], u: '정답 순서는 ' + ans.map(function (n) { return n + '번'; }).join(' → ') + '이에요. 이 순서대로 문장을 눌러요.' };
}
function escView(p, state, t, reveal) {
  t = t || now();
  var N = state.items.length, out = { N: N, idx: state.idx, solved: state.solved, wrong: state.wrong, hintsUsed: state.hintsUsed, maxHints: state.maxHints, hintPen: state.hintPen, startedAt: state.startedAt, deadline: state.deadline, now: t, story: p.escape.story, done: state.done || null, revealed: !!reveal };
  if (state.done) {
    /* 끝난 뒤에는 못 부순(남은) 포탑의 문제만 보여 줘요. 정답·해설은 교사가 공개해야 내려가요 */
    out.review = [];
    state.items.forEach(function (it, i) {
      if (state.solved[i]) return;
      var d = escData(p, it), r = { no: i + 1, type: it.type, pts: it.pts };
      if (it.type === 'ox' || it.type === 'mcq') r.q = d.q;
      else if (it.type === 'word') r.q = d.def;
      else if (it.type === 'scramble') r.q = it.letters + ' (' + d.clue + ')';
      else r.q = 'Put the sentences in order.';
      if (reveal) {
        r.exp = it.type === 'mcq' ? escLetters(it, d, d.exp) : d.exp;
        if (it.type === 'ox') r.answer = d.answer ? 'True' : 'False';
        else if (it.type === 'mcq') r.answer = 'ABCD'.charAt(escShownAns(it, d) - 1) + '. ' + d.choices[d.answer - 1];
        else if (it.type === 'word' || it.type === 'scramble') r.answer = d.answer;
        else r.answer = escOrderAns(d, it).join(' → ');
      }
      out.review.push(r);
    });
    return out;
  }
  var it = state.items[state.idx], d = escData(p, it), cur = { type: it.type, pts: it.pts, solved: !!state.solved[state.idx], lvl: state.hintLvl[state.idx] || 0 };
  if (it.type === 'ox') cur.q = d.q;
  else if (it.type === 'mcq') { cur.q = d.q; cur.choices = escChoices(it, d); }
  else if (it.type === 'word') { cur.def = d.def; cur.len = d.answer.length; }
  else if (it.type === 'scramble') { cur.letters = it.letters; cur.clue = d.clue; }
  else cur.sents = escSents(it, d).map(function (n) { return PassageLib.sentEn(p, n); });
  if (cur.lvl >= 1) { var h = escHints(p, it); cur.hint1 = { t: h.t, sents: h.s.map(function (n) { return { no: n, en: PassageLib.sentEn(p, n) }; }) }; if (cur.lvl >= 2) cur.hint2 = h.u; }
  if (cur.solved && reveal) cur.exp = it.type === 'mcq' ? escLetters(it, d, d.exp) : d.exp;
  out.cur = cur; return out;
}
/* 교사가 시간을 늘리면(반의 escLimit 증가) 진행 중인 학생들의 마감도 같이 늘려요 */
function escSync(state, st) {
  if (!state || !st.escStartAt || state.startedAt !== st.escStartAt) return;
  var dl = st.escStartAt + st.escLimit * 1000, pr = state.pr && state.pr.cur;
  if (dl > state.deadline && (!state.done || state.done.escaped)) { var old = state.deadline; state.deadline = dl; if (pr && !pr.done && pr.deadline === old) pr.deadline = dl; }
  else if (dl < state.deadline) { /* 교사가 활동을 강제로 끝낸 경우 */ state.deadline = dl; state.forced = true; if (pr && !pr.done && pr.deadline > dl) { pr.deadline = dl; pr.forced = true; } }
}
function escPutPractice(row, main) { row.state = JSON.stringify(main); row.updatedAt = now(); putRow('방탈출', row); escCachePut(row.lid, row.no, main, row.updatedAt); }
function escPersist(L, hard) { if (!hard && !L.state.done) escCachePut(L.row.lid, L.row.no, L.main); else escCommit(L.row, L.main, L.practice); }
function retryInfo(L) {
  var used = (L.main.pr && L.main.pr.n) || 0, left = Math.max(0, L.st.escRetries - used), cur = L.main.pr && L.main.pr.cur, active = !!(cur && !cur.done && L.t < cur.deadline);
  return { used: used, left: left, max: L.st.escRetries, active: active, deadline: L.main.deadline, allowed: !!L.main.done && L.t < L.main.deadline && !active && left > 0 };
}
function viewOf(L) { var v = escView(L.pass, L.state, L.t, escRevealed(L.me.cid)); v.practice = !!L.practice; if (!L.practice && L.main.tm) v.team = tmView(L); v.retry = retryInfo(L); if (L.practice && L.main.done) v.mainScore = L.main.done.total; return v; }
function escSave(row, state) {
  if (state.done || !row.state) cdel('lobby:' + row.cid);
  row.state = JSON.stringify(state); row.updatedAt = now();
  row.solved = state.solved.filter(Boolean).length; row.N = state.items.length; row.wrong = state.wrong; row.hints = state.hintsUsed;
  if (state.done) { row.status = state.done.escaped ? 'escaped' : 'timeout'; row.score = state.done.total; row.time = state.done.elapsed; } else row.status = 'playing';
  putRow('방탈출', row); escCachePut(row.lid, row.no, state, row.updatedAt);
}
function escFinalize(state, escaped, t) {
  var rem = Math.max(0, Math.ceil((state.deadline - t) / 1000)), limit = Math.round((state.deadline - state.startedAt) / 1000), q = 0, n = 0;
  state.items.forEach(function (it, i) { if (state.solved[i]) { q += it.pts; n++; } });
  var tScore = escaped ? ESC_T * rem / limit : 0, pen = state.wrong * ESC_PEN + state.hintPen, total = Math.max(0, Math.round(q + tScore - pen));
  state.done = { forced: !!state.forced && !escaped, escaped: escaped, q: Math.round(q), t: Math.round(tScore), pen: pen, total: total, solvedN: n, elapsed: escaped ? Math.min(limit, Math.round((t - state.startedAt) / 1000)) : limit, wrong: state.wrong, hints: state.hintsUsed, hintPen: state.hintPen };
}
/* 팀원이 지금 접속 중인지: 20초 안에 소식이 있었거나, 시작한 지 얼마 안 됐으면 접속 중으로 봐요 */
function tmPres(lid, no, startAt) { var pt = cget('tp:' + lid + ':' + no), n = now(); return (!!pt && n - Number(pt) <= 20000) || n - (startAt || 0) <= 20000; }
/* 자리를 비웠다가(서버 문제로 튕겨 나갔다가) 돌아온 학생은 팀이 있는 포탑으로 와서, 팀원이 푼 포탑과 점수를 그대로 이어받아요 (불이익 없음) */
function tmCatchUp(L) {
  if (L.practice || !L.main.tm || L.main.done || !L.main.sync) return;
  var m = L.main, rec = tmRead(L.st.cid), mem = (rec.mem && rec.mem[Number(m.tm)]) || [], dn = null, dc = -1;
  if (tmEx(rec, L.me.no)) { delete m.sync; escPersist(L, false); return; }
  mem.forEach(function (no) {
    if (Number(no) === Number(L.me.no) || tmEx(rec, no)) return; var s2 = tmStateOf(L.st.lobbyId, no); if (!s2 || !s2.items || s2.items.length !== m.items.length) return;
    var c = 0; (s2.solved || []).forEach(function (v) { if (v) c++; }); var key = (s2.idx || 0) * 100 + c; if (key > dc) { dc = key; dn = s2; }
  });
  delete m.sync;
  if (!dn || !(dn.idx > m.idx || (dn.solved || []).filter(Boolean).length > m.solved.filter(Boolean).length)) { escPersist(L, false); return; }
  m.solvedAt = m.solvedAt || [];
  for (var i = 0; i < m.items.length; i++) if (dn.solved && dn.solved[i] && !m.solved[i]) { m.solved[i] = true; m.solvedAt[i] = (dn.solvedAt && dn.solvedAt[i]) || L.t; }
  m.wrong = Math.max(m.wrong, dn.wrong || 0); m.hintPen = Math.max(m.hintPen, dn.hintPen || 0);
  if (dn.idx > m.idx) m.idx = dn.idx;
  escPersist(L, false);
}
/* 교사가 '빼기'를 누른 팀원: 팀이 기다리지 않고, 팀 점수에서도 빠져요 (본인은 혼자 계속 풀 수 있어요) */
function tmEx(rec, no) { return isHidNo(no) || !!(rec && rec.ex && rec.ex[Number(no)]); }   /* 99번(테스트)은 팀 점수·인원에서 늘 빠져요 */
function tmTouch(lid, no) { cput('tp:' + lid + ':' + no, now(), 120); }
function escLoad(p) {
  var me = auth(p), st = SC(me.cid), pass = activePassage(me.cid), t = now(), pv = cget('tp:' + st.lobbyId + ':' + me.no), away = !pv || t - Number(pv) > 20000, tch = tmTouch(st.lobbyId, me.no), c = cget(escKey(st.lobbyId, me.no)), main = c ? J(c.s, null) : null, row, fresh = false;
  if (main) row = { lid: st.lobbyId, no: me.no, cid: me.cid, _stub: true }; /* 캐시에 있으면 스프레드시트는 읽지 않아요 */
  else {
    row = escRow(st.lobbyId, me.no); if (!row) fail('먼저 대기실에 입장해 주세요.');
    main = J(row.state, null);
    if (!main) {
      var ph = escPhase(st, t);
      if (ph === 'lobby' || (ph === 'countdown' && !p.prep)) fail('아직 시작 전이에요.');
      if (ph === 'ended') fail('이번 방탈출은 끝났어요.');
      main = escFresh(st, pass, me); fresh = true; escCachePut(st.lobbyId, me.no, main); /* 문제는 번호만 정해 두고, 스프레드시트에는 첫 '다음 방'에서 적어요 */
    }
  }
  escSync(main, st);
  if (away && main.tm && !main.done && !p.practice && !main.sync) { main.sync = 1; escCachePut(st.lobbyId, me.no, main); }
  if (!main.done && t >= main.deadline) { escFinalize(main, false, main.deadline); escCommit(row, main, false); }
  var state = main, practice = !!p.practice;
  if (practice) {
    state = main.pr && main.pr.cur; if (!state) fail('연습 기록이 없어요.');
    if (!state.done && t >= state.deadline) { escFinalize(state, false, state.deadline); escCommit(row, main, true); }
  }
  return { me: me, st: st, pass: pass, row: row, main: main, state: state, practice: practice, t: t, fresh: fresh, away: away };
}
/* ---------- 팀플레이 (2~4명이 한 팀. 같은 문제를 팀원 모두가 풀어야 다음 포탑으로 가요) ---------- */
/* 설정: teamOn(0/1) · teamN(팀 수) · teamMode(random 랜덤 / number 번호순 / entry 입장순 / free 자유선택). 팀 정보는 설정 탭 tm_<반> 에 JSON으로 적어요 */
var TEAM_MODES = ['random', 'number', 'entry', 'free'];
function tmLive() { var s = S(); return { bal: String(s.teamBal) === '0' ? 0 : 1, on: Number(s.teamOn) === 1, n: Math.max(2, Math.min(10, Number(s.teamN) || 4)), mode: TEAM_MODES.indexOf(String(s.teamMode)) >= 0 ? String(s.teamMode) : 'random', hints: Number(s.escHints) || 0 }; }
function tmRead(cid) { var st = SC(cid), r = J(String(setting('tm_' + cid) || ''), null); if (!r || Number(r.lid) !== Number(st.lobbyId)) r = { lid: st.lobbyId, a: {}, seq: 0, fz: 0 }; r.a = r.a || {}; return r; }
function tmWrite(cid, r) { setSetting('tm_' + cid, JSON.stringify(r)); cdel('lobby:' + cid); }
/* 시작 전에는 교사 옵션을 그대로, 시작한 뒤에는 시작할 때 정해 둔 팀 정보만 써요 */
function tmCfg(st, r) { if (st.escStartAt) return r.fz && r.cfg ? r.cfg : { on: false, n: 0, mode: 'random', hints: 0 }; return tmLive(); }
function tmBlocks(nos, k) {
  var hid = nos.some(isHidNo); nos = nos.filter(function (x) { return !isHidNo(x); });
  nos = nos.map(Number).sort(function (a, b) { return a - b; }); var m = nos.length, ke = Math.max(1, Math.min(k, Math.floor(m / 2))), base = Math.floor(m / ke), extra = m % ke, out = {}, i = 0;
  for (var t = 1; t <= ke && i < m; t++) { var size = base + (t <= extra ? 1 : 0); for (var j = 0; j < size; j++) out[nos[i++]] = t; }
  if (hid) out[99] = 1;
  return out;
}
/* 랜덤·입장순: 들어올 때 한 번 정해요 (랜덤은 사람이 적은 팀 가운데 무작위, 입장순은 Team1, Team2, … 순서로 돌아가며) */
function tmPlace(rec, cfg, no) {
  var cur = Number(rec.a[no]) || 0; if (cur >= 1 && cur <= cfg.n) return;
  if (cfg.mode === 'entry') rec.a[no] = isHidNo(no) ? 1 : (rec.seq++ % cfg.n) + 1;
  else if (cfg.mode === 'random') {
    var cnt = [], t; for (t = 1; t <= cfg.n; t++) cnt[t] = 0;
    Object.keys(rec.a).forEach(function (k) { var v = Number(rec.a[k]); if (cnt[v] !== undefined && Number(k) !== Number(no) && !isHidNo(k)) cnt[v]++; });
    var min = 1e9, pick = []; for (t = 1; t <= cfg.n; t++) if (cnt[t] < min) min = cnt[t];
    for (t = 1; t <= cfg.n; t++) if (!cfg.bal || cnt[t] === min) pick.push(t);   /* 균등 옵션이 꺼져 있으면 완전 무작위 */
    rec.a[no] = pick[Math.floor(Math.random() * pick.length)];
  } else delete rec.a[no];
}
function tmMap(rec, cfg, nos) {
  if (rec.fz) return rec.a;
  if (cfg.mode === 'number') return tmBlocks(nos, cfg.n);
  var out = {}; nos.forEach(function (no) { var v = Number(rec.a[no]) || 0; if (v >= 1 && v <= cfg.n) out[no] = v; }); return out;
}
function tmPresent(st) { return rows('방탈출').filter(function (r) { return Number(r.lid) === Number(st.lobbyId) && (!!r.state || lobbyHere(r.lid, r.no)); }); }
/* 교사가 옵션을 바꾸면 대기실에 있는 학생을 새 옵션으로 다시 나눠요 */
function tmReassign(cid) {
  var st = SC(cid); if (st.escStartAt) return;
  var rec = tmRead(cid), cfg = tmLive(); rec.a = {}; rec.seq = 0;
  if (cfg.on && (cfg.mode === 'random' || cfg.mode === 'entry')) tmPresent(st).sort(function (a, b) { return Number(a.joinedAt) - Number(b.joinedAt) || Number(a.no) - Number(b.no); }).forEach(function (r) { tmPlace(rec, cfg, Number(r.no)); });
  tmWrite(cid, rec);
}
/* 교사가 시작을 누르는 순간 팀을 확정해요: 대기실에 있는 학생만 팀원이 되고, 팀 힌트는 팀원 수대로 나눠요 */
function tmFreeze(cid, st) {
  var cfg = tmLive(); if (!cfg.on) return;
  var rec = tmRead(cid), pres = tmPresent(st), nos = pres.map(function (r) { return Number(r.no); }), map = tmMap({ a: rec.a, fz: 0 }, cfg, nos), n = cfg.n, cnt = [], t, a = {}, mem = {}, hs = {}, pf = {};
  if (cfg.mode === 'number') n = Math.max(1, Math.min(cfg.n, Math.floor(nos.length / 2)));
  for (t = 1; t <= n; t++) cnt[t] = 0;
  nos.forEach(function (no) { if (map[no]) { a[no] = map[no]; cnt[map[no]]++; } });
  nos.sort(function (x, y) { return x - y; }).forEach(function (no) { if (a[no]) return; var best = 1; for (t = 2; t <= n; t++) if (cnt[t] < cnt[best]) best = t; a[no] = best; cnt[best]++; });
  var prof = {}; rows('학생').filter(function (r) { return String(r.cid) === String(cid); }).forEach(function (r) { prof[Number(r.no)] = { n: String(r.nick), a: avNorm(r.avatar) }; });
  for (t = 1; t <= n; t++) mem[t] = [];
  nos.forEach(function (no) { mem[a[no]].push(no); pf[no] = prof[no] || { n: String(no) + '번', a: '' }; });
  for (t = 1; t <= n; t++) { mem[t].sort(function (x, y) { return x - y; }); var m = mem[t].length, H = cfg.hints; mem[t].forEach(function (no, i) { hs[no] = m ? Math.floor(H / m) + (i < H % m ? 1 : 0) : 0; }); }
  rec.a = a; rec.mem = mem; rec.hs = hs; rec.pf = pf; rec.fz = 1; rec.cfg = { on: true, n: n, mode: cfg.mode, hints: cfg.hints };
  tmWrite(cid, rec);
}
function tmStateOf(lid, no) {
  var c = cget(escKey(lid, no)), s = c ? J(c.s, null) : null; if (s) return s;
  var r = escRow(lid, no); return r ? J(escRowState(r), null) : null;
}
/* 이 팀이 지금 포탑을 모두 풀었는지 (팀원 각자의 상태를 봐요) */
function tmGate(L) {
  var rec = tmRead(L.st.cid), t = Number(L.main.tm), mem = (rec.mem && rec.mem[t]) || [Number(L.me.no)], idx = L.main.idx, all = true, tAll = 0, out = [], tn = now(), exMe = tmEx(rec, L.me.no);
  mem = exMe ? [Number(L.me.no)] : mem.filter(function (no) { return !tmEx(rec, no); });
  mem.forEach(function (no) {
    var mine = Number(no) === Number(L.me.no), s = mine ? L.main : tmStateOf(L.st.lobbyId, no), done = !!s && (!!s.done || s.idx > idx || !!(s.solved && s.solved[idx]));
    /* 접속이 끊긴 팀원(20초 넘게 소식 없음)이나, 이미 다른 포탑에서 따라잡는 중인 팀원은 기다리지 않아요 */
    var away = !mine && !done && !tmPres(L.st.lobbyId, no, L.main.startedAt);
    if (!done && !away) all = false; else if (done) { var at = s && s.solvedAt && s.solvedAt[idx]; if (at && at > tAll) tAll = at; }
    var pr = (rec.pf && rec.pf[no]) || { n: String(no) + '번', a: '' };
    out.push({ no: Number(no), nick: pr.n, av: pr.a, me: mine, done: done, away: away, fin: !!(s && s.done), score: s && s.done ? s.done.total : null });
  });
  return { ready: all, tAll: tAll || L.t, members: out, t: t, rec: rec, ex: exMe };
}
function tmView(L) {
  var g = tmGate(L), fin = g.members.filter(function (m) { return m.fin; }), sum = 0; fin.forEach(function (m) { sum += m.score || 0; });
  return { t: g.t, name: 'Team ' + g.t, size: g.members.length, ready: g.ready, doneN: g.members.filter(function (m) { return m.done; }).length, members: g.members.map(function (m) { return { nick: m.nick, av: m.av, me: m.me, done: m.done, away: m.away, fin: m.fin, score: m.score }; }), score: fin.length ? Math.round(sum / fin.length) : 0, finN: fin.length, ex: !!g.ex };
}
STUDENT.teamPick = function (p) {
  var me = auth(p), st = SC(me.cid), rec = tmRead(me.cid), cfg = tmCfg(st, rec), t = Math.round(Number(p.team));
  if (!cfg.on || cfg.mode !== 'free' || st.escStartAt) fail('지금은 팀을 고를 수 없어요.');
  if (!escRow(st.lobbyId, me.no)) fail('먼저 대기실에 입장해 주세요.');
  if (!(t >= 1 && t <= cfg.n)) fail('팀 번호가 올바르지 않아요.');
  var nStu = stuRows().filter(function (r) { return String(r.cid) === String(me.cid); }).length, cap = Math.max(4, Math.ceil(nStu / cfg.n)), here = 0;
  Object.keys(rec.a).forEach(function (k) { if (Number(rec.a[k]) === t && Number(k) !== Number(me.no) && !isHidNo(k)) here++; });
  if (here >= cap) fail('그 팀은 가득 찼어요. 다른 팀을 골라 주세요.');
  if (rec.lk) fail('선생님이 팀 이동을 고정했어요. 지금은 팀을 바꿀 수 없어요.');
  if (cfg.bal && !isHidNo(me.no)) {   /* 인원을 균등하게: 다른 팀보다 사람이 더 많은 팀으로는 들어갈 수 없어요 */
    var cn = [], tt; for (tt = 1; tt <= cfg.n; tt++) cn[tt] = 0;
    Object.keys(rec.a).forEach(function (k) { var v = Number(rec.a[k]); if (cn[v] !== undefined && Number(k) !== Number(me.no) && !isHidNo(k)) cn[v]++; });
    var mn = 1e9; for (tt = 1; tt <= cfg.n; tt++) if (cn[tt] < mn) mn = cn[tt];
    if (cn[t] > mn) fail('팀 인원을 균등하게 맞추는 중이에요. 사람이 더 적은 팀을 골라 주세요.');
  }
  rec.a[me.no] = t; tmWrite(me.cid, rec);
  return STUDENT.lobbyPoll(p);
};
/* 방탈출 입장 게이트: 새 판(대기실)마다 기본은 "막힘"이고, 교사가 열어 줘야 학생이 들어올 수 있어요 (팀 설정 전에 미리 들어오는 걸 막아요) */
function escGateOpen(cid, lobbyId) { return String(setting('eo_' + cid) || '') === String(lobbyId); }
STUDENT.lobbyEnter = function (p) {
  var me = auth(p), st = SC(me.cid), pass = activePassage(me.cid), ph = escPhase(st);
  if (ph === 'ended') fail('이번 방탈출은 끝났어요. 선생님이 새 판을 열면 다시 도전할 수 있어요.');
  if (!escRow(st.lobbyId, me.no) && !escGateOpen(me.cid, st.lobbyId)) fail('아직 방탈출에 입장할 수 없어요. 선생님이 입장을 열어 주면 들어갈 수 있어요.');
  var rec0 = tmRead(me.cid), cfg0 = tmCfg(st, rec0);
  if (cfg0.on && st.escStartAt && !rec0.a[me.no]) fail('이번 팀플레이는 팀이 이미 정해졌어요. 선생님이 새 판을 열면 함께할 수 있어요.');
  cdel('lobby:' + me.cid); cdel('kk:' + st.lobbyId + ':' + me.no); lobbyTouch(st.lobbyId, me.no);
  if (!escRow(st.lobbyId, me.no)) { escForget(st.lobbyId, me.no); putRow('방탈출', { lid: st.lobbyId, cid: me.cid, pid: pass._id, no: me.no, joinedAt: now(), state: '', status: 'lobby', solved: 0, N: 0, wrong: 0, hints: 0, score: '', time: '', updatedAt: now() }); }
  if (cfg0.on && !st.escStartAt && (cfg0.mode === 'random' || cfg0.mode === 'entry') && !rec0.a[me.no]) { tmPlace(rec0, cfg0, me.no); tmWrite(me.cid, rec0); }
  return STUDENT.lobbyPoll(p);
};
/* 대기실 현황은 모든 학생이 거의 같은 내용이라 2초 동안 같이 써요 (구글 사용량 절약) */
function cget(k) { try { var v = CacheService.getScriptCache().get(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function cput(k, v, sec) { try { CacheService.getScriptCache().put(k, JSON.stringify(v), sec); } catch (e) {} }
function cdel(k) { try { CacheService.getScriptCache().remove(k); } catch (e) {} }
/* 대기실 화면이 열려 있는 학생만 '대기실에 있음'으로 봐요 (학생이 홈으로 나가면 25초 안에 '입장 전'으로 바뀌어요) */
function lobbyTouch(lid, no) { cput('lp:' + lid + ':' + no, now(), 120); }
function lobbyHere(lid, no) { var v = cget('lp:' + lid + ':' + no); return !!v && now() - Number(v) < 25000; }
function lobbyShared(cid) {
  var c = cget('lobby:' + cid); if (c) return c;
  var st = SC(cid), pas = activePassage(cid), list = rows('방탈출').filter(function (r) { return Number(r.lid) === st.lobbyId; }), joined = {};
  list.forEach(function (r) { if (!escRowState(r) && !lobbyHere(r.lid, r.no)) return; joined[Number(r.no)] = { started: !!r.state, finished: r.status === 'escaped' || r.status === 'timeout', score: r.score === '' ? null : Number(r.score) }; });
  var allStu = rows('학생').filter(function (r) { return String(r.cid) === String(cid); }).sort(function (a, b) { return Number(a.no) - Number(b.no); }).map(function (r) { return { no: Number(r.no), nick: String(r.nick), av: avNorm(r.avatar) }; });
  var students = allStu.filter(function (r) { return !isHidNo(r.no); });   /* 99번(테스트)은 대기실 명단·팀 정원 계산에서 빠져요 */
  var rec = tmRead(cid), cfg = tmCfg(st, rec), tm = null;
  if (cfg.on) {
    var jn = Object.keys(joined).map(Number), map = tmMap(rec, cfg, jn), rooms = [], free = [], t;
    for (t = 1; t <= cfg.n; t++) rooms.push({ t: t, nos: [] });
    if (rec.fz) { Object.keys(rec.mem || {}).forEach(function (k) { rooms[Number(k) - 1] && (rooms[Number(k) - 1].nos = rec.mem[k].slice()); }); }
    else jn.forEach(function (no) { if (map[no]) rooms[map[no] - 1].nos.push(no); else free.push(no); });
    tm = { n: cfg.n, mode: cfg.mode, lk: rec.lk ? 1 : 0, fz: !!rec.fz, cap: Math.max(4, Math.ceil(students.length / cfg.n)), hints: cfg.hints, rooms: rooms.map(function (r) { r.nos.sort(function (a, b) { return a - b; }); return r; }), free: free.sort(function (a, b) { return a - b; }) };
  }
  c = { tm: tm, startAt: st.escStartAt, limit: st.escLimit, N: st.escStartAt ? st.escN : st.escCount, hints: st.escStartAt ? st.escHintsMax : st.escHints, minutes: st.escStartAt ? Math.round(st.escLimit / 60) : st.escMinutes, story: { title: pas.escape.story.title, opening: pas.escape.story.opening }, students: students, all: allStu, joined: joined };
  cput('lobby:' + cid, c, 2); return c;
}
STUDENT.lobbyPoll = function (p) {
  var me0 = auth(p); try { var kkey = 'kk:' + SC(me0.cid).lobbyId + ':' + me0.no; if (cget(kkey)) { cdel(kkey); cdel('lp:' + SC(me0.cid).lobbyId + ':' + me0.no); return { kicked: 1 }; } } catch (e1) {} if (p.here) { try { lobbyTouch(SC(me0.cid).lobbyId, me0.no); } catch (e0) {} }
  var me = me0, c = lobbyShared(me.cid), t = now(), ph = escPhase({ escStartAt: c.startAt, escLimit: c.limit }, t), mine = c.joined[Number(me.no)] || null;
  var roster = c.students.map(function (r) { return { nick: r.nick, av: r.av || '', joined: !!c.joined[r.no], me: r.no === Number(me.no) }; });
  var pf = {}; (c.all || c.students).forEach(function (x) { pf[x.no] = x; });
  var team = null; if (c.tm) { var who = function (no) { var x = pf[no] || {}; return { nick: x.nick || (no + '번'), av: x.av || '', me: Number(no) === Number(me.no) }; }, my = 0; c.tm.rooms.forEach(function (r) { if (r.nos.indexOf(Number(me.no)) >= 0) my = r.t; }); team = { n: c.tm.n, mode: c.tm.mode, lk: c.tm.lk ? 1 : 0, fz: c.tm.fz, cap: c.tm.cap, hints: c.tm.hints, my: my, rooms: c.tm.rooms.map(function (r) { return { t: r.t, name: 'Team ' + r.t, members: r.nos.map(who) }; }), free: c.tm.free.map(who) }; }
  return { team: team, phase: ph, startAt: c.startAt, limit: c.limit, N: c.N, hints: c.hints, minutes: c.minutes, now: t, roster: roster, inLobby: !!mine, story: c.story, myScore: mine ? mine.score : null, started: !!(mine && mine.started), finished: !!(mine && mine.finished) };
};
STUDENT.escStart = function (p) {
  var me = auth(p), st = SC(me.cid), ph = escPhase(st);
  if (ph === 'lobby' || (ph === 'countdown' && !p.prep)) fail('아직 시작 전이에요.');
  var L0 = escLoad(p); tmCatchUp(L0); return viewOf(L0);
};
STUDENT.escRank = function (p) {
  var me = auth(p), st = SC(me.cid), nicks = {}, avs = {}; rows('학생').filter(function (r) { return String(r.cid) === String(me.cid); }).forEach(function (r) { nicks[Number(r.no)] = String(r.nick); avs[Number(r.no)] = avNorm(r.avatar); });
  var all = rows('방탈출').filter(function (r) { return Number(r.lid) === st.lobbyId; }), done = all.filter(function (r) { return (r.status === 'escaped' || r.status === 'timeout') && r.score !== ''; });
  var rec = tmRead(me.cid);
  if (rec.fz && rec.cfg && rec.cfg.on) {
    /* 팀플레이: 팀 점수 = 팀원들이 얻은 점수의 합 ÷ 팀원 수 */
    var tl = [], myT = Number(rec.a[me.no]) || 0, my = null;
    Object.keys(rec.mem || {}).forEach(function (k) {
      var mem = rec.mem[k].filter(function (no) { return !tmEx(rec, no); }), size = mem.length, sum = 0, fin = 0, tm = 0, esc = true, mm = [], wait = false, dl = st.escStartAt ? st.escStartAt + st.escLimit * 1000 : 0;
      if (!size) return;
      mem.forEach(function (no) {
        var r = done.filter(function (x) { return Number(x.no) === Number(no); })[0], pr = (rec.pf && rec.pf[no]) || { n: String(no) + '번', a: '' };
        if (r) { sum += Number(r.score); fin++; tm = Math.max(tm, Number(r.time)); if (r.status !== 'escaped') esc = false; }
        if (!r && now() < dl && tmPres(st.lobbyId, no, st.escStartAt)) wait = true;
        mm.push({ nick: pr.n, av: pr.a, score: r ? Number(r.score) : null, out: !r, me: Number(no) === Number(me.no) });
      });
      if (Number(k) === myT) { var mine = mm.filter(function (m) { return m.me && m.score !== null; })[0]; if (mine) my = { score: mine.score, contrib: 1 + mm.filter(function (m) { return m.score !== null && m.score > mine.score; }).length, size: mm.filter(function (m) { return m.score !== null; }).length }; }
      if (!fin) return;
      tl.push({ t: Number(k), name: 'Team ' + k, score: Math.round(sum / fin), time: tm, escaped: esc && !wait, pending: wait, size: fin, members: mm, me: Number(k) === myT });
    });
    tl.sort(function (a, b) { return b.score - a.score || a.time - b.time || a.t - b.t; });
    return { team: true, my: my, list: tl.map(function (r, i) { r.rank = i + 1; return r; }), playing: all.filter(function (r) { return r.status === 'playing'; }).length, now: now() };
  }
  var list = done.map(function (r) { return { no: Number(r.no), score: Number(r.score), time: Number(r.time), escaped: r.status === 'escaped' }; });
  list.sort(function (a, b) { return b.score - a.score || a.time - b.time || a.no - b.no; });
  return { list: list.map(function (r, i) { return { rank: i + 1, nick: nicks[r.no] || '', av: avs[r.no] || '', score: r.score, time: r.time, escaped: r.escaped, me: r.no === Number(me.no) }; }), playing: all.filter(function (r) { return r.status === 'playing'; }).length, now: now() };
};
STUDENT.pidCheck = function (p) {
  var me = auth(p), dup = 0; if (RUNTIME === 'server' && p.pk !== undefined) { try { dwReport(me, p); var rr = dwCls(me.cid).m[Number(me.no)]; dup = rr && rr.dup && p.dv && rr.dupOwner === String(p.dv).replace(/[^A-Za-z0-9]/g, '').slice(0, 24) ? 1 : 0; } catch (e) {} }   /* 원래 쓰던 기기에만 '다른 기기에서도 접속했어요'를 알려요 */
  var dk = '', dd = 0; try { var ap0 = getClass(me.cid).activePid; if (ap0) { dk = dqKey(me.cid, ap0); dd = dqDeadline(me.cid, dk); } } catch (e2) {}
  return { now: now(), live: liveView(me.cid), sn: RUNTIME === 'server' ? dwWant(me) : 0, dup: dup, hl: hlOpen(me.cid) ? 1 : 0, dk: dk, dd: dd };
};
/* 학생 화면 스냅샷: 평소엔 가끔, 선생님이 들여다보는 동안은 2초마다 받아 둬요 (메모리에만 두고 저장하지 않아요) */
STUDENT.snap = function (p) {
  var me = auth(p); if (RUNTIME !== 'server') return { sn: 0 };
  var R = dwCls(me.cid), r = R.m[Number(me.no)], h = String(p.h || '');
  if (r && h && h.length <= 400000) r.snap = { h: h, at: now(), w: Math.round(Number(p.w)) || 0, hh: Math.round(Number(p.hh)) || 0, y: Math.round(Number(p.y)) || 0, bc: String(p.bc || '').slice(0, 200), ac: String(p.ac || '').slice(0, 100), sc: String(p.sc || '').slice(0, 20) };
  return { sn: dwWant(me) };
};
function dwWant(me) { var R = dwCls(me.cid), r = R.m[Number(me.no)]; return r && r.want && now() - r.want < 8000 ? 1 : 0; }
/* 프로그램 개선 제안: 학생이 홈 화면에서 보내고, 교사 화면 '개선 제안' 탭에서 읽어요 */
STUDENT.suggest = function (p) {
  var me = auth(p), text = String(p.text || '').replace(/\r/g, '').trim(); if (!text) fail('내용을 써 주세요.'); if (Array.from(text).length > 500) fail('500글자 이하로 써 주세요.');
  var day0 = now() - 86400000, n = rows('제안').filter(function (r) { return String(r.cid) === String(me.cid) && Number(r.no) === Number(me.no) && Number(r.at) > day0; }).length;
  if (n >= 10) fail('하루에 10번까지 보낼 수 있어요. 내일 또 보내 주세요.');
  putRow('제안', { cid: me.cid, no: me.no, nick: String(me.nick || ''), text: text, at: now(), read: 0 }); return { ok: true };
};
STUDENT.escClock = function (p) { var me = auth(p), st = SC(me.cid); return { startAt: st.escStartAt, deadline: st.escStartAt ? st.escStartAt + st.escLimit * 1000 : 0, now: now() }; };
STUDENT.quizClock = function (p) {
  var me = auth(p), pass = activePassage(me.cid), row = progRow(pass._id, me.cid, me.no), run = J(row.quizRun, null);
  return { deadline: run && !run.done ? run.deadline : null, forced: !!(run && run.forced), now: now() };
};
/* 카운트다운 동안 미리 문제를 받아 두면, 시작 순간에는 서버에 갈 필요가 없어요 */
STUDENT.escPrepare = function (p) { return STUDENT.escStart(Object.assign({}, p, { prep: true })); };
STUDENT.escState = function (p) { var L = escLoad(p); tmCatchUp(L); return viewOf(L); };
STUDENT.escRetry = function (p) {
  var L = escLoad({ no: p.no, token: p.token }), main = L.main, ri = retryInfo(L);
  if (!main.done) fail('본 도전을 먼저 마쳐 주세요.');
  if (ri.active) { L.practice = true; L.state = main.pr.cur; return viewOf(L); }
  if (L.t >= main.deadline) fail('방탈출 시간이 끝나서 더 도전할 수 없어요.');
  if (ri.left <= 0) fail('연습 도전 기회를 모두 썼어요.');
  var n = ((main.pr && main.pr.n) || 0) + 1, items = buildEscItems(L.pass, main.items.length, L.st.lobbyId + ':' + L.me.no + ':r' + n);
  var cur = { items: items, idx: 0, solved: [], wrong: 0, hintsUsed: 0, hintPen: 0, hintLvl: {}, startedAt: L.t, deadline: main.deadline, maxHints: main.maxHints, done: null };
  main.pr = { n: n, cur: cur }; escCommit(L.row, main, true);
  L.practice = true; L.state = cur; return viewOf(L);
};
STUDENT.escAnswer = function (p) {
  var L = escLoad(p), state = L.state; if (state.done) return { view: viewOf(L), ok: false, msg: '' };
  if (L.main.sync && !L.practice) { var i0 = L.main.idx; tmCatchUp(L); state = L.state; if (L.main.idx !== i0 || state.solved[state.idx]) return { view: viewOf(L), ok: false, msg: '팀 진행 상황을 이어받았어요. 현재 포탑을 다시 확인해 주세요.' }; }
  if (state.solved[state.idx]) return { view: viewOf(L), ok: true, msg: '' };
  var it = state.items[state.idx], d = escData(L.pass, it), a = p.answer, ok = false;
  if (it.type === 'ox') ok = a === d.answer;
  else if (it.type === 'mcq') ok = Number(a) === escShownAns(it, d);
  else if (it.type === 'word' || it.type === 'scramble') { if (!normA(a)) return { view: viewOf(L), ok: false, soft: true, msg: '먼저 답을 입력해 주세요.' }; ok = altAnswers(d.answer).indexOf(normA(a)) >= 0; }
  else { var ans = escOrderAns(d, it); if (!Array.isArray(a) || a.length !== ans.length) return { view: viewOf(L), ok: false, soft: true, msg: '문장을 모두 눌러 순서를 정해 주세요.' }; ok = a.every(function (n, i) { return Number(n) === ans[i]; }); }
  state.itm = state.itm || []; state.iw = state.iw || [];   /* 문항별 기록: 푼 시각 · 틀린 횟수 (복기용) */
  if (ok) { state.solved[state.idx] = true; state.itm[state.idx] = L.t; if (L.main.tm && !L.practice) { state.solvedAt = state.solvedAt || []; state.solvedAt[state.idx] = L.t; } } else { state.wrong++; state.iw[state.idx] = (state.iw[state.idx] || 0) + 1; }
  escPersist(L, false);
  return { view: viewOf(L), ok: ok, msg: ok ? '' : '땡! 포탑이 무너지지 않았어요. 다시 도전해요. (-' + ESC_PEN + '점)' };
};
STUDENT.escNext = function (p) {
  var L = escLoad(p), state = L.state; if (state.done) return viewOf(L);
  tmCatchUp(L);
  if (!state.solved[state.idx]) fail('아직 포탑이 남아 있어요.');
  var tFin = L.t;
  if (L.main.tm && !L.practice) { var gt = tmGate(L); if (!gt.ready) fail('팀원이 모두 풀어야 다음으로 갈 수 있어요. 조금만 기다려요.'); tFin = gt.tAll; }
  if (state.idx >= state.items.length - 1) escFinalize(state, true, tFin); else state.idx++;
  escPersist(L, true); return viewOf(L);
};
STUDENT.escHint = function (p) {
  var L = escLoad(p), state = L.state; if (state.done) return viewOf(L);
  tmCatchUp(L);
  var lvl = state.hintLvl[state.idx] || 0;
  if (lvl < 2 && state.hintsUsed < state.maxHints && !state.solved[state.idx]) { state.hintsUsed++; state.hintPen += lvl === 0 ? ESC_H1 : ESC_H2; state.hintLvl[state.idx] = lvl + 1; escPersist(L, true); }
  return viewOf(L);
};

/* ---------- 교사 기능 ---------- */
var TEACHER = {};
/* 구글 시트는 칸에 0123 이라고 쓰면 숫자 123 으로 바꿔 저장해요. 숫자로만 된 비밀번호는 앞의 0을 무시하고 비교해요 */
function pwEq(entered, stored) {
  entered = String(entered == null ? '' : entered); stored = String(stored == null ? '' : stored);
  if (entered === stored) return true;
  return /^\d+$/.test(entered) && /^\d+$/.test(stored) && entered.replace(/^0+/, '') === stored.replace(/^0+/, '');
}
/* ----- 시험 문제 메뉴 보안: 서버 설정(exam:true)이 켜져 있고 시험 전용 비밀번호가 있어야만 열려요. 시험용 __EXAMOK 는 옛 시험이 켜 두는 깃발이에요 ----- */
function examOn() { return (typeof __EXAMOK !== 'undefined' && !!__EXAMOK) || (EXAM_ON === true && !!setting('examPw')); }
function xauth(p) {
  tauth(p);
  if (!examOn()) fail('이 서버에서는 문제 메뉴가 꺼져 있어요.');
  var xp = setting('examPw');
  if (xp) { if (!tpwEq(p.xpw, xp)) fail('시험 전용 비밀번호가 맞지 않아요.'); }
  else if (!(typeof __EXAMOK !== 'undefined' && __EXAMOK)) fail('시험 전용 비밀번호를 먼저 정해 주세요 (서버 컴퓨터에서).');
  return S();
}
function tauth(p) { if (PA_OK) return S(); var st = S(); if (!st.teacherPw) fail('설정 탭의 teacherPw 칸에 교사 비밀번호를 먼저 적어 주세요.'); if (!tpwEq(p.pw, st.teacherPw)) fail('교사 비밀번호가 맞지 않아요.'); return st; }
function passageList() {
  var sheet = sh('지문'), last = sheet.getLastRow(); if (last < 2) return [];
  var a = sheet.getRange(2, 1, last - 1, 4).getValues(), nn = sheet.getRange(2, 8, last - 1, 1).getValues();
  return a.map(function (r, i) { var num = String(nn[i][0] || ''); return { id: String(r[0]), title: String(r[1]), num: num, label: pLabel(num, r[1]), status: String(r[2]), createdAt: Number(r[3]), kind: isVocabTitle(r[1]) ? 'vocab' : 'passage' }; }).sort(function (a, b) { if (a.num && b.num) return a.num.localeCompare(b.num, 'ko', { numeric: true }); if (a.num || b.num) return a.num ? -1 : 1; return b.createdAt - a.createdAt; });
}
function escStatusOf(row, st, t) {
  if (!row) return { status: 'notjoined', solved: 0, N: st.escN || st.escCount, wrong: 0, hints: 0, score: null, time: null, lock: 0 };
  var state = J(escRowState(row), null), N = Number(row.N) || (st.escN || st.escCount); escSync(state, st);
  if (!state) return { status: lobbyHere(row.lid, row.no) ? 'lobby' : 'notjoined', solved: 0, N: N, wrong: 0, hints: 0, score: null, time: null, lock: 0 };
  if (!state.done && t >= state.deadline) { escFinalize(state, false, state.deadline); escCommit(Object.assign({}, row), state, false); }
  if (state.done) return { status: state.done.escaped ? 'escaped' : 'timeout', solved: state.done.solvedN, N: N, wrong: state.done.wrong, hints: state.done.hints, score: state.done.total, time: state.done.elapsed, lock: 0 };
  return { status: 'playing', solved: state.solved.filter(Boolean).length, N: N, wrong: state.wrong, hints: state.hintsUsed, score: null, time: Math.round((t - state.startedAt) / 1000), lock: state.idx + 1 };
}
TEACHER.login = function (p) { tauth(p); resetReveal(classes().map(function (c) { return c.id; })); return TEACHER.state(p); };
function cidOf(p) { if (p.cid) return String(p.cid); var c = classes()[0]; if (!c) fail('반이 없어요. setup 함수를 실행해 주세요.'); return c.id; }
TEACHER.state = function (p) {
  var st0 = tauth(p), cls = classes(), cid = cidOf(p); if (!cls.some(function (c) { return c.id === cid; })) cid = cls[0] ? cls[0].id : fail('반이 없어요.');
  var st = SC(cid), t = now(), pid = st.activePid, allSt = stuRows(), students = allSt.filter(function (r) { return String(r.cid) === cid; });
  var prog = rows('진행').filter(function (r) { return String(r.pid) === pid && String(r.cid) === cid && !isHidNo(r.no); }), esc = rows('방탈출').filter(function (r) { return Number(r.lid) === st.lobbyId && !isHidNo(r.no); }), recs = rows('퀴즈기록').filter(function (r) { return String(r.pid) === pid && String(r.cid) === cid && !isHidNo(r.no); });
  var acc = {};
  recs.forEach(function (r) { var by = J(r.by, {}); Object.keys(by).forEach(function (k) { acc[k] = acc[k] || { n: 0, sum: 0 }; acc[k].n += by[k].n; acc[k].sum += by[k].sum; }); });
  var lvMap = leaveMap(cid);
  var tRec = tmRead(cid), tCfg = tmCfg(st, tRec), tMap = {}, teamOut = null;
  if (tCfg.on) {
    var tNos = esc.filter(function (r) { return !!r.state || lobbyHere(r.lid, r.no); }).map(function (r) { return Number(r.no); });
    tMap = tmMap(tRec, tCfg, tNos);
  }
  var DWR = { m: {} }, DWM = {};   /* 오늘 한 번이라도 들어온 학생 (지금 접속 중인지와는 별개) */
  try { DWR = dwCls(cid); if (classModeOf(cid) === 'free') DWM = dwMerged(cid); } catch (eDw) {}
  var RVA = rvAgg(), dupCnt = {}, dupKeys = {}, dupN = 0;
  allSt.forEach(function (r) { var k = nickKey(r.nick); dupCnt[k] = (dupCnt[k] || 0) + 1; });
  Object.keys(dupCnt).forEach(function (k) { if (dupCnt[k] > 1) { dupKeys[k] = 1; dupN += dupCnt[k] - 1; } });
  var roster = students.sort(function (a, b) { return Number(a.no) - Number(b.no); }).map(function (s) {
    var row = prog.filter(function (r) { return Number(r.no) === Number(s.no); })[0] || { steps: '', attempts: 0, best: '', bestTime: '', quizRun: '' };
    var run = J(row.quizRun, null), live = run && !run.done && run.deadline > t, steps = stepsOf(row), done = STEPS.filter(function (k) { return steps[k]; }).length;
    var status = live ? '풀이 중' : (row.best !== '' ? '제출 완료' : (done || row.steps ? '학습 중' : '접속 전'));
    var er = esc.filter(function (r) { return Number(r.no) === Number(s.no); })[0] || null;
    return { no: Number(s.no), nick: String(s.nick), steps: steps, attemptsUsed: Number(row.attempts) || 0, best: row.best === '' ? null : Number(row.best), time: row.bestTime === '' ? null : Number(row.bestTime), status: status, via: presenceOf(s), ever: !!(DWM[Number(s.no)] || DWR.m[Number(s.no)]), leave: lvMap[Number(s.no)] || { n: 0, ms: 0 }, team: tMap[Number(s.no)] || 0, hasPw: !!String(s.pw || ''), dup: !!dupKeys[nickKey(s.nick)], esc: escStatusOf(er, st, t), rv: (function () { var o = RVA[cid + ':' + Number(s.no)]; return o ? { n: o.n, avg: Math.round(o.sum / o.n), last: o.last } : { n: 0, avg: null, last: 0 }; })() };
  });
  /* 학습현황 타일 4개: 단어퀴즈 · 지문퀴즈 · 글의 흐름(핵심 기차) · 구문 익힘 (문제 풀기 열리는 조건과 같은 기록, 조건 스위치와 상관없이 표시) */
  if (pid && RUNTIME === 'server') {
    var gPass = null; try { gPass = loadPassage(pid); } catch (e) { gPass = null; }
    if (gPass && gPass.kind !== 'vocab') {
      var inCls = function (r) { return String(r.cid) === cid && String(r.pid) === pid; }, gq = rows('퀴즈완료').filter(inCls), gf = rows('흐름기록').filter(inCls), gs = rows('구문기록').filter(inCls), gX = gPass.syntax || [], gL = gX.map(sxDrillList);
      roster.forEach(function (r) {
        var qOk = function (k) { return gq.some(function (x) { return Number(x.no) === r.no && String(x.kind) === k && Number(x.n) > 0; }); }, sxTot = 0, sxDn = 0;
        gX.forEach(function (x, i) { var L = gL[i]; if (!L.length) return; sxTot++; if (L.every(function (it) { return gs.some(function (z) { return Number(z.no) === r.no && Number(z.si) === i && Number(z.k) === it.k && Number(z.done); }); })) sxDn++; });
        r.gt = { wq: qOk('wq'), pq: qOk('pq'), fl: gf.some(function (x) { return Number(x.no) === r.no && Number(x.done); }), sx: sxTot > 0 && sxDn >= sxTot };
      });
    }
  }
  var ap = pid ? loadPassage(pid) : null, poolInfo = ap ? { total: ap.quiz.length, csat: ap.quiz.filter(function (q) { return q.group === 'csat'; }).length, title: ap.title } : { total: 0, csat: 0, title: '' };
  var kps = {}; cls.forEach(function (c) { kps[c.id] = kindPids(c.id); });
  var vk = passageList().some(function (x) { return x.id === pid && x.kind === 'vocab'; });   /* 어휘 수업: 단계가 '단어' 하나뿐이라 그것만 마치면 학습 완료 */
  if (vk) roster.forEach(function (r) { if (r.steps.vocab) r.status = '학습 완료'; });
  var passages = passageList().map(function (x) { x.liveIn = cls.filter(function (c) { return PASS_KINDS.some(function (k) { return kps[c.id][k] === x.id; }); }).map(function (c) { return c.name; }); x.lessonIn = cls.filter(function (c) { return c.activePid === x.id; }).map(function (c) { return c.name; }); return x; });
  var clsOut = cls.map(function (c) { return { id: c.id, name: c.name, pin: c.pin, activePid: c.activePid, count: allSt.filter(function (r) { return String(r.cid) === c.id; }).length, escPhase: escPhase(c, t) }; });
  if (tCfg.on) {
    teamOut = { on: true, n: tCfg.n, mode: tCfg.mode, bal: tCfg.bal ? 1 : 0, lk: tRec.lk ? 1 : 0, fz: !!tRec.fz, hints: tCfg.hints, teams: [] };
    for (var ti = 1; ti <= tCfg.n; ti++) {
      var tn = Object.keys(tMap).filter(function (k) { return Number(tMap[k]) === ti; }).map(Number).sort(function (x, y) { return x - y; });
      if (!tn.length && !tRec.fz) { teamOut.teams.push({ t: ti, name: 'Team ' + ti, size: 0, members: [], solved: 0, fin: 0, score: null }); continue; }
      var tsum = 0, tfin = 0, tsolved = 1e9;
      var tm2 = tn.map(function (no) {
        var er2 = esc.filter(function (r) { return Number(r.no) === no; })[0] || null, ro = roster.filter(function (x) { return x.no === no; })[0], sc = er2 && (er2.status === 'escaped' || er2.status === 'timeout') && er2.score !== '' ? Number(er2.score) : null;
        var exm = tmEx(tRec, no), sv = er2 ? Number(er2.solved) || 0 : 0;
        if (!exm) { if (sc !== null) { tsum += sc; tfin++; } if (sv < tsolved) tsolved = sv; }
        return { no: no, nick: ro ? ro.nick : String(no) + '번', solved: sv, score: sc, ex: exm };
      });
      var tnA = tn.filter(function (no) { return !tmEx(tRec, no); });
      teamOut.teams.push({ t: ti, name: 'Team ' + ti, size: tnA.length, exN: tn.length - tnA.length, members: tm2, solved: tnA.length ? tsolved : 0, fin: tfin, score: tnA.length && tfin ? Math.round(tsum / tfin) : null, pending: tfin < tnA.length && tnA.some(function (no) { var e3 = esc.filter(function (r) { return Number(r.no) === no; })[0]; return !(e3 && (e3.status === 'escaped' || e3.status === 'timeout')) && t < SC(cid).escStartAt + SC(cid).escLimit * 1000 && tmPres(SC(cid).lobbyId, no, SC(cid).escStartAt); }) });
    }
  }
  return { kindPids: kps[cid] || kindPids(cid), live: { mode: liveMode(cid), stats: liveStats(cid), srv: RUNTIME === 'server', exam: examOn() ? 1 : 0, ver: (typeof __VER__ !== 'undefined' ? String(__VER__) : '') }, escOpen: escGateOpen(cid, st.lobbyId), team: teamOut, dupNick: dupN, review: { open: reviewOpen(), code: reviewCode() }, reveal: quizRevealed(cid), revealEsc: escRevealed(cid), revealWq: wqRevealed(cid), revealPt: ptRevealed(cid) ? 1 : 0, gameOpen: gameOpen(cid), cid: cid, className: st.className, classes: clsOut, pool: poolInfo, studentUrl: st0.studentUrl, settings: { rdMode: RD_MODES.indexOf(String(st.rdMode)) >= 0 ? String(st.rdMode) : 'rd', rdPick: st.rdPick == null || st.rdPick === '' || Number(st.rdPick) ? 1 : 0, gMin: Math.max(1, Math.min(4, Number(st.gMin) || 4)), rwT1: st.rwT1, rwT2: st.rwT2, rwT3: st.rwT3, rwWq: st.rwWq ? 1 : 0, rwPt: st.rwPt ? 1 : 0, rwQz: st.rwQz ? 1 : 0, gWq: Number(st.gWq) ? 1 : 0, gPt: Number(st.gPt) ? 1 : 0, gSx: Number(st.gSx) ? 1 : 0, gFl: Number(st.gFl) ? 1 : 0, minutes: st.minutes, count: st.count, csat: st.csat, retries: st.retries, escMinutes: st.escMinutes, escCount: st.escCount, escHints: st.escHints, escRetries: st.escRetries, wPass: st.wPass, wQuiz: st.wQuiz, wEsc: st.wEsc, wWord: st.wWord, ptRetries: st.ptRetries, ptCount: st.ptCount, ptTime: st.ptTime, ptFrom: st.ptFrom, ptTo: st.ptTo, ptLimit: st.ptLimit, ptTypes: String(st.ptTypes || ''), wqRetries: st.wqRetries, wqCount: st.wqCount, wqTimeMc: st.wqTimeMc, wqTimeTy: st.wqTimeTy, wqTimeMatch: st.wqTimeMatch, wqKo: st.wqKo ? 1 : 0, wqClzT: st.wqClzT, wqClzC: st.wqClzC, wqFrom: st.wqFrom, wqTo: st.wqTo, pinFixedOk: st.pinFixedOk, rpStepSec: st.rpStepSec, rpFastMs: st.rpFastMs, rpFastPct: st.rpFastPct, rpSamePct: st.rpSamePct, hlMinN: st.hlMinN, hlTop: st.hlTop, qReq: String(st.qReq || ''), qPct: st.qPct == null || st.qPct === '' ? 60 : Number(st.qPct), teamBal: Number(st.teamBal) ? 1 : 0, teamOn: st.teamOn, teamN: st.teamN, teamMode: TEAM_MODES.indexOf(String(st.teamMode)) >= 0 ? String(st.teamMode) : 'random' }, passages: passages, activePid: pid, vk: vk ? 1 : 0, roster: roster, acc: Object.keys(acc).map(function (k) { return [k, Math.round(acc[k].sum / acc[k].n * 100)]; }), esc: { phase: escPhase(st, t), startAt: st.escStartAt, limit: st.escLimit, N: st.escN, hints: st.escHintsMax, joined: esc.length }, now: t };
};
TEACHER.saveSettings = function (p) {
  tauth(p); var v = p.settings || {}, lim = { minutes: [1, 60], count: [1, 40], csat: [0, 10], retries: [0, 3], escMinutes: [3, 60], escCount: [5, 15], escHints: [0, 20], escRetries: [0, 3], teamOn: [0, 1], rwT1: [0, 1000], rwT2: [0, 1000], rwT3: [0, 1000], rwWq: [0, 1], rwPt: [0, 1], rwQz: [0, 1], teamN: [2, 10], wqRetries: [0, 3], ptRetries: [0, 3], ptCount: [3, 30], ptTime: [10, 120], ptFrom: [0, 9999], ptTo: [0, 9999], ptLimit: [8, 40], wqCount: [5, 40], wqTimeMc: [5, 60], wqTimeTy: [10, 120], wqTimeMatch: [20, 180], wqKo: [0, 1], wqClzT: [0, 15], wqClzC: [0, 15], wqFrom: [0, 9999], wqTo: [0, 9999], pinFixedOk: [0, 1], rpStepSec: [5, 300], rpFastMs: [500, 20000], rpFastPct: [10, 100], rpSamePct: [30, 100], hlMinN: [1, 30], hlTop: [1, 10] }, tmBefore = JSON.stringify(tmLive());
  if (v.wqFrom !== undefined || v.wqTo !== undefined) { var cw = S(), wf = v.wqFrom === undefined ? Number(cw.wqFrom) : Math.round(Number(v.wqFrom)), wt = v.wqTo === undefined ? Number(cw.wqTo) : Math.round(Number(v.wqTo)); if (wf > 0 && wt > 0 && wf > wt) fail('출제 범위의 시작 번호가 끝 번호보다 클 수 없어요.'); }
  if (v.ptFrom !== undefined || v.ptTo !== undefined) { var cp0 = S(), pf = v.ptFrom === undefined ? Number(cp0.ptFrom) : Math.round(Number(v.ptFrom)), pt0 = v.ptTo === undefined ? Number(cp0.ptTo) : Math.round(Number(v.ptTo)); if (pf > 0 && pt0 > 0 && pf > pt0) fail('지문테스트 문장 범위의 시작 번호가 끝 번호보다 클 수 없어요.'); }
  Object.keys(lim).forEach(function (k) { if (v[k] !== undefined) { var n = Math.round(Number(v[k])); if (!(n >= lim[k][0] && n <= lim[k][1])) fail(k + ' 값은 ' + lim[k][0] + '~' + lim[k][1] + ' 사이여야 해요.'); setSetting(k, n); } });
  if (v.ptTypes !== undefined) { var pty = String(v.ptTypes).split(',').filter(function (x) { return PT_TYPES.some(function (t) { return t[0] === x; }); }); if (!pty.length) fail('지문테스트 문제 유형을 하나 이상 골라 주세요.'); setSetting('ptTypes', pty.join(',')); }
  if (v.rwT1 !== undefined || v.rwT2 !== undefined || v.rwT3 !== undefined) { var rc = S(), r1 = v.rwT1 === undefined ? Number(rc.rwT1) : Math.round(Number(v.rwT1)), r2 = v.rwT2 === undefined ? Number(rc.rwT2) : Math.round(Number(v.rwT2)), r3 = v.rwT3 === undefined ? Number(rc.rwT3) : Math.round(Number(v.rwT3)); if (!(r1 <= r2 && r2 <= r3)) fail('응모권 점수 기준은 1장 ≤ 2장 ≤ 3장 순서여야 해요.'); }
  var WK = ['wWord', 'wPass', 'wQuiz', 'wEsc'];
  if (WK.some(function (k) { return v[k] !== undefined; })) {
    var cur0 = S(), wv = {}, wsum = 0;
    WK.forEach(function (k) { var n = v[k] === undefined ? Number(cur0[k]) : Math.round(Number(v[k])); if (!(n >= 0 && n <= 100)) fail('점수 비율은 0~100 사이여야 해요.'); wv[k] = n; wsum += n; });
    if (wsum !== 100) fail('점수 비율의 합이 100이 되어야 해요. (지금 ' + wsum + ')');
    WK.forEach(function (k) { setSetting(k, wv[k]); }); cdel('ov');
  }
  if (v.teamMode !== undefined) { if (TEAM_MODES.indexOf(String(v.teamMode)) < 0) fail('팀 나누는 방법이 올바르지 않아요.'); setSetting('teamMode', String(v.teamMode)); }
  if (v.qReq !== undefined) { var qr = String(v.qReq).split(',').filter(function (x) { return PR_MODES_OK.indexOf(x) >= 0 || x === 'all'; }); setSetting('qReq', qr.join(',')); }
  if (v.qPct !== undefined) { var qp = Math.round(Number(v.qPct)); if (!(qp >= 0 && qp <= 100)) fail('맞힌 비율은 0~100 사이여야 해요.'); setSetting('qPct', qp); }
  if (v.teamBal !== undefined) setSetting('teamBal', Number(v.teamBal) ? 1 : 0);
  if (v.rdMode !== undefined) { if (RD_MODES.indexOf(String(v.rdMode)) < 0) fail('보기 방식이 올바르지 않아요.'); setSetting('rdMode', String(v.rdMode)); }
  if (v.rdPick !== undefined) setSetting('rdPick', Number(v.rdPick) ? 1 : 0);
  ['gWq', 'gPt', 'gSx', 'gFl'].forEach(function (k) { if (v[k] !== undefined) setSetting(k, Number(v[k]) ? 1 : 0); });
  if (v.gMin !== undefined) { var gm = Math.round(Number(v.gMin)); if (!(gm >= 1 && gm <= 4)) fail('달성해야 하는 조건 수는 1~4 사이여야 해요.'); setSetting('gMin', gm); }   /* 문제 풀기가 열리는 조건 4가지를 하나씩 켜고 끄기 */
  if (v.studentUrl !== undefined) setSetting('studentUrl', String(v.studentUrl).trim().slice(0, 200));
  if (JSON.stringify(tmLive()) !== tmBefore) classes().forEach(function (c) { tmReassign(c.id); });
  return TEACHER.state(p);
};
TEACHER.classSave = function (p) {
  tauth(p); var name = nickShow(p.name), pin = String(p.pin == null ? '' : p.pin).trim(), cls = classes(), me = p.id ? String(p.id) : '';
  if (!name || name.length > 20) fail('반 이름은 1~20글자로 해 주세요.');
  if (!pin || pin.length > 12) fail('PIN은 1~12글자로 해 주세요.');
  if (cls.some(function (c) { return c.pin === pin && c.id !== me; })) fail('다른 반이 이미 쓰는 PIN이에요. 반마다 PIN이 달라야 해요.');
  if (cls.some(function (c) { return c.name === name && c.id !== me; })) fail('같은 이름의 반이 이미 있어요.');
  var c;
  if (me) { c = getClass(me); c.name = name; c.pin = pin; putClass(c); }
  else {
    if (cls.length >= 12) fail('반은 12개까지 만들 수 있어요.');
    c = { id: 'c' + now().toString(36) + rnd(3), name: name, pin: pin, activePid: cls[0] ? cls[0].activePid : '', lobbyId: 0, escStartAt: 0, escLimit: 0, escN: 0, escHintsMax: 0 }; newLobby(c);
  }
  p.cid = c.id; return TEACHER.state(p);
};
TEACHER.classDelete = function (p) {
  tauth(p); var cls = classes(), id = String(p.id); if (cls.length <= 1) fail('반은 최소 한 개는 있어야 해요.');
  var c = getClass(id);
  ['학생', '진행', '퀴즈기록', '방탈출', '게임', '복습', '오늘의질문', '연습기록', '단어퀴즈', '지문테스트', '구문기록', '흐름기록', '퀴즈완료', '보기방식', '배틀', '추첨기록', '듣기기록', '자율선택'].forEach(function (n) { delWhere(n, function (r) { return String(r.cid) === id; }); });
  rows('학생').filter(function (r) { return String(r.cid) === id; }).forEach(function (r) { cdel('au:' + Number(r.no) + ':' + String(r.token)); });
  delRow('반', c._r); cdel('cl'); cdel('lobby:' + id); if (String(p.cid) === id) p.cid = ''; return TEACHER.state(p);
};
/* 팀원 빼기/되돌리기: 시작해서 팀이 정해진 뒤에만 쓸 수 있어요 */
/* 자유선택으로 들어온 학생들의 팀 이동을 고정하거나 풀어요 */
/* 학생화면 테스트: 지금 반의 99번(홍길동) 계정을 (없으면) 만들어요. 99번은 숨은 번호라 통계·명단에는 안 잡혀요 */
TEACHER.testStudent = function (p) {
  tauth(p); var cl = getClass(cidOf(p));
  if (!cl.activePid) fail('이 반에는 열린 자료가 없어요. 먼저 자료를 열어 주세요.');
  var me = rows('학생').filter(function (r) { return String(r.cid) === cl.id && Number(r.no) === 99; })[0];
  if (!me) { me = { cid: cl.id, no: 99, nick: '홍길동', nickKey: nickKey('홍길동'), token: rnd(16), joinedAt: now(), lastSeen: now(), avatar: avRandom(), pw: pwHash(cl.id, 99, '0000') }; putRow('학생', me); }
  return { cid: cl.id, no: 99, token: String(me.token), nick: String(me.nick), className: cl.name };
};
TEACHER.teamLock = function (p) {
  tauth(p); var cid = cidOf(p), rec = tmRead(cid); rec.lk = p.on ? 1 : 0; tmWrite(cid, rec); return TEACHER.state(p);
};
TEACHER.teamExclude = function (p) {
  tauth(p); var cid = getClass(cidOf(p)).id, rec = tmRead(cid), no = Math.round(Number(p.no));
  if (!rec.fz || !rec.cfg || !rec.cfg.on) fail('팀이 정해진 뒤(방탈출 시작 후)에만 쓸 수 있어요.');
  var mem = false; Object.keys(rec.mem || {}).forEach(function (k) { if ((rec.mem[k] || []).map(Number).indexOf(no) >= 0) mem = true; });
  if (!mem) fail('이 반의 팀원이 아니에요.');
  rec.ex = rec.ex || {}; if (p.undo) delete rec.ex[no]; else rec.ex[no] = 1;
  tmWrite(cid, rec); return TEACHER.state(p);
};
/* 노트북 서버에서는 공개 사전 데이터로 발음·유의어·반의어·예문의 빈 칸을 채워요 (구글만 쓸 때는 건너뜀) */
function fillDict_(o) { try { if (typeof DictLib !== 'undefined' && o && typeof o === 'object') DictLib.enrich(o); } catch (e) {} }
TEACHER.passageCheck = function (p) {
  tauth(p); var inp = passageInput(p); if (inp.errors) return { ok: false, errors: inp.errors };
  var o = J(inp.text, undefined);
  if (o === undefined) { try { JSON.parse(inp.text); } catch (e) { return { ok: false, errors: ['JSON을 읽을 수 없어요: ' + e.message + ' (코드블록 안의 내용만 붙여 넣었는지 확인해 주세요)'] }; } }
  var errs = PassageLib.validate(o); if (errs.length) return { ok: false, errors: errs };
  if (o.kind !== 'vocab') fillDict_(o);
  return { ok: true, title: o.title, kind: o.kind === 'vocab' ? 'vocab' : 'passage', count: o.kind === 'vocab' ? o.vocab.length : undefined, warnings: PassageLib.warnings(o) };
};
TEACHER.passageSave = function (p) {
  tauth(p); var chk = TEACHER.passageCheck(p); if (!chk.ok) return chk;
  var inp = passageInput(p), o = JSON.parse(inp.text); if (o.kind !== 'vocab') fillDict_(o); var text = JSON.stringify(o), id = p.id ? String(p.id) : 'p' + now().toString(36);
  if (p.id && !p.create && !loadPassage(id)) fail('수정할 자료를 찾을 수 없어요.');
  var prev = p.id ? findRowBy('지문', 1, function (v) { return String(v[0]) === id; }) : null;
  savePassage(id, o.title, prev ? prev.status : 'draft', text, inp.vocabText ? '' : (p.num === undefined ? undefined : String(p.num))); return { ok: true, id: id };
};
TEACHER.passageGet = function (p) { tauth(p); var o = loadPassage(p.id); if (!o) fail('자료를 찾을 수 없어요.'); return { json: o, quiz: expandQuiz(o) }; };
TEACHER.passagePublish = function (p) {
  tauth(p); var o = loadPassage(p.id); if (!o) fail('자료를 찾을 수 없어요.');
  savePassage(String(p.id), o.title, 'published', JSON.stringify(strip_(o)));
  var targets = (p.target && p.target !== 'all') ? [getClass(p.target)] : classes();
  targets.forEach(function (c) { c.activePid = String(p.id); setKindPid(c.id, p.id); newLobby(c); cbDel('gpool:' + c.id); });
  resetReveal(targets.map(function (c) { return c.id; }));
  return TEACHER.state(p);
};
function strip_(o) { var c = JSON.parse(JSON.stringify(o)); delete c._id; delete c._status; delete c._num; return c; }
TEACHER.passageDelete = function (p) { tauth(p); if (classes().some(function (c) { var kp = kindPids(c.id); return PASS_KINDS.some(function (k) { return kp[k] === String(p.id); }); })) fail('지금 학생에게 열려 있는 자료는 지울 수 없어요.'); var hit = findRowBy('지문', 1, function (v) { return String(v[0]) === String(p.id); }); if (hit) delRow('지문', hit._r); cbDel('pj:' + String(p.id)); cbDel('gpool'); return TEACHER.state(p); };
/* ===================== 지문분석 앱(선생님용): 교사 계정 · 자료실 · 공유 =====================
 * 교사 계정은 아이디+비밀번호. 계정 탭이 비어 있으면 아이디 admin + config.json 의 teacherPw 가 관리자예요.
 * 새 탭은 구글로 동기화하지 않아요(SYNC_KEYS에 없음). 자료 권한이 없는 옛 자료는 '관리자 소유 · 공유'로 봐요. */
TABS['교사계정'] = ['id', 'name', 'pw', 'role', 'at']; LAZY_TABS['교사계정'] = 1;
TABS['자료권한'] = ['pid', 'owner', 'shared', 'at']; LAZY_TABS['자료권한'] = 1;
var PA_OK = 0;   /* 우리 함수가 로그인 확인을 이미 마친 동안만 1 (옛 passageCheck/passageSave 를 재사용하려고) */
function paRun(fn, p) { PA_OK = 1; try { return fn(p); } finally { PA_OK = 0; } }
function pAcct(id) { id = String(id == null ? '' : id).trim().toLowerCase(); var r = rows('교사계정').filter(function (x) { return String(x.id) === id; })[0]; return r || null; }
function pMe(a) { return { id: String(a.id), name: String(a.name || a.id), role: a.role === 'admin' ? 'admin' : 'teacher' }; }
function pauth(p) {
  var id = String(p.uid == null || p.uid === '' ? 'admin' : p.uid).trim().toLowerCase(), a = pAcct(id), bad = '아이디 또는 교사 비밀번호가 맞지 않아요.';
  if (a) { if (!tpwEq(p.pw, a.pw)) fail(bad); return pMe(a); }
  var st = S(); if (id === 'admin' && st.teacherPw && tpwEq(p.pw, st.teacherPw)) return { id: 'admin', name: '관리자', role: 'admin' };
  fail(bad);
}
function pAdmin(p) { var me = pauth(p); if (me.role !== 'admin') fail('관리자만 할 수 있어요.'); return me; }
function pPerm(pid) { var r = rows('자료권한').filter(function (x) { return String(x.pid) === String(pid); })[0]; return r || null; }
function pInfo(pid, me) {
  var r = pPerm(pid), owner = r ? String(r.owner) : 'admin', shared = r ? String(r.shared) !== '0' : true;
  return { owner: owner, shared: shared, mine: owner === me.id, canEdit: me.role === 'admin' || owner === me.id, visible: me.role === 'admin' || owner === me.id || shared };
}
function pSetPerm(pid, owner, shared) { var r = pPerm(pid) || { pid: String(pid) }; r.owner = owner; r.shared = shared ? '1' : '0'; r.at = now(); putRow('자료권한', r); }
function pNames() { var m = { admin: '관리자' }; rows('교사계정').forEach(function (a) { m[String(a.id)] = String(a.name || a.id); }); return m; }
TEACHER.pLogin = function (p) { var me = pauth(p); return { me: me }; };
TEACHER.pList = function (p) {
  var me = pauth(p), nm = pNames(), perm = {}; rows('자료권한').forEach(function (r) { perm[String(r.pid)] = r; });
  var list = passageList().filter(function (x) { return x.kind === 'passage'; }).map(function (x) {
    var r = perm[x.id], owner = r ? String(r.owner) : 'admin', shared = r ? String(r.shared) !== '0' : true;
    var o = { id: x.id, title: x.title, num: x.num, createdAt: x.createdAt, owner: owner, ownerName: nm[owner] || owner, shared: shared, mine: owner === me.id, canEdit: me.role === 'admin' || owner === me.id, visible: me.role === 'admin' || owner === me.id || shared };
    return o;
  }).filter(function (x) { return x.visible; });
  list.forEach(function (x) { var j = loadPassage(x.id); x.n = j && j.sentences ? j.sentences.length : 0; x.game = !!(j && j.quiz && j.quiz.length); });
  return { me: me, list: list };
};
TEACHER.pGet = function (p) {
  var me = pauth(p), inf = pInfo(p.pid, me); if (!inf.visible) fail('볼 수 없는 자료예요.');
  var o = loadPassage(p.pid); if (!o) fail('자료를 찾을 수 없어요.');
  return { json: strip_(o), id: String(p.pid), num: String(o._num || ''), info: inf, ownerName: pNames()[inf.owner] || inf.owner };
};
TEACHER.pCheck = function (p) { pauth(p); return paRun(TEACHER.passageCheck, p); };
TEACHER.pSave = function (p) {
  var me = pauth(p), id = p.id ? String(p.id) : '';
  if (id) { var inf = pInfo(id, me); if (!inf.canEdit) fail('내 자료가 아니라서 고칠 수 없어요. "내 것으로 복사"를 눌러 주세요.'); if (!loadPassage(id)) fail('수정할 자료를 찾을 수 없어요.'); }
  var out = paRun(TEACHER.passageSave, p); if (!out.ok) return out;
  if (!id) pSetPerm(out.id, me.id, p.shared === undefined ? true : !!p.shared);
  return out;
};
/* 공용 자료실에서 받은 자료를 같은 번호로 저장(없으면 새로 만들고, 있으면 덮어써요) — 브라우저 앱(PWA)용 */
TEACHER.pPut = function (p) {
  var me = pauth(p); if (!p.id) fail('자료 번호가 없어요.'); p.create = 1;
  var out = paRun(TEACHER.passageSave, p); if (!out.ok) return out;
  if (!pPerm(out.id)) pSetPerm(out.id, me.id, true); return out;
};
TEACHER.pShare = function (p) {
  var me = pauth(p), inf = pInfo(p.pid, me); if (!inf.canEdit) fail('내 자료만 공유를 바꿀 수 있어요.');
  pSetPerm(p.pid, inf.owner, !!p.shared); return { ok: true, shared: !!p.shared };
};
TEACHER.pCopy = function (p) {
  var me = pauth(p), inf = pInfo(p.pid, me); if (!inf.visible) fail('볼 수 없는 자료예요.');
  var o = loadPassage(p.pid); if (!o) fail('자료를 찾을 수 없어요.');
  var c = strip_(o), id = 'p' + now().toString(36); c.title = String(c.title).replace(/ \(복사\)$/, '') + ' (복사)';
  savePassage(id, c.title, 'draft', JSON.stringify(c), ''); pSetPerm(id, me.id, false); return { ok: true, id: id };
};
TEACHER.pDelete = function (p) {
  var me = pauth(p), inf = pInfo(p.pid, me); if (!inf.canEdit) fail('내 자료만 지울 수 있어요.');
  var hit = findRowBy('지문', 1, function (v) { return String(v[0]) === String(p.pid); }); if (hit) delRow('지문', hit._r);
  var pr = pPerm(p.pid); if (pr) delRow('자료권한', pr._r); cbDel('pj:' + String(p.pid)); return { ok: true };
};
/* ----- 선생님 계정 관리(관리자) ----- */
function pIdOk(id) { return /^[a-z0-9_]{2,20}$/.test(id) && id !== 'admin'; }
function pNewPw(pw) { pw = String(pw || ''); if (pw.length < 4) fail('비밀번호는 4글자 이상이어야 해요.'); pwWeakFail(pw, 0); return teacherPwMake(pw); }
TEACHER.acctList = function (p) {
  var me = pAdmin(p), list = rows('교사계정').filter(function (a) { return String(a.id) !== 'admin'; }).map(function (a) { return { id: String(a.id), name: String(a.name || a.id), role: a.role === 'admin' ? 'admin' : 'teacher' }; });
  var cnt = {}; rows('자료권한').forEach(function (r) { cnt[String(r.owner)] = (cnt[String(r.owner)] || 0) + 1; });
  list.forEach(function (a) { a.n = cnt[a.id] || 0; });
  return { me: me, list: list };
};
TEACHER.acctAdd = function (p) {
  pAdmin(p); var id = String(p.nid || '').trim().toLowerCase(), name = String(p.nname || '').trim().slice(0, 20);
  if (!pIdOk(id)) fail('아이디는 영어 소문자·숫자·밑줄(_) 2~20글자로 정해 주세요. (admin은 쓸 수 없어요)');
  if (!name) fail('선생님 이름을 적어 주세요.'); if (pAcct(id)) fail('이미 있는 아이디예요.');
  putRow('교사계정', { id: id, name: name, pw: pNewPw(p.npw), role: 'teacher', at: now() }); return { ok: true };
};
TEACHER.acctReset = function (p) {
  pAdmin(p); var a = pAcct(p.nid); if (!a || String(a.id) === 'admin') fail('그 선생님을 찾을 수 없어요.');
  a.pw = pNewPw(p.npw); putRow('교사계정', a); return { ok: true };
};
TEACHER.acctDel = function (p) {
  pAdmin(p); var a = pAcct(p.nid); if (!a || String(a.id) === 'admin') fail('그 선생님을 찾을 수 없어요.');
  rows('자료권한').forEach(function (r) { if (String(r.owner) === String(a.id)) { r.owner = 'admin'; putRow('자료권한', r); } });   /* 그 선생님 자료는 관리자 소유로 넘어가요 */
  delRow('교사계정', a._r); return { ok: true };
};
TEACHER.acctPw = function (p) {   /* 내 비밀번호 바꾸기 (현재 비밀번호 p.pw 로 로그인 확인) */
  var me = pauth(p), a = pAcct(me.id), pw = pNewPw(p.npw);
  if (a) { a.pw = pw; putRow('교사계정', a); } else putRow('교사계정', { id: 'admin', name: '관리자', pw: pw, role: 'admin', at: now() });   /* 처음 관리자가 비밀번호를 바꾸면 그때부터 계정 탭의 값을 써요 */
  return { ok: true };
};
TEACHER.escStart = function (p) {
  var st = tauth(p), c = getClass(cidOf(p)); if (escPhase(c) !== 'lobby') fail('이미 시작했어요. 먼저 "대기실로 되돌리기"를 눌러 주세요.');
  if (!c.activePid) fail('이 반에는 열린 자료가 없어요.');
  tmFreeze(c.id, SC(c.id));
  cdel('lobby:' + c.id); c.escStartAt = now() + COUNTDOWN_MS; c.escLimit = st.escMinutes * 60; c.escN = st.escCount; c.escHintsMax = st.escHints; putClass(c); return TEACHER.state(p);
};
TEACHER.escExtend = function (p) {
  tauth(p); var c = getClass(cidOf(p)), m = Math.round(Number(p.minutes)), t = now();
  if (!(m >= 1 && m <= 30)) fail('늘릴 시간은 1~30분 사이로 해 주세요.');
  var ph = escPhase(c, t); if (ph !== 'running' && ph !== 'countdown') fail('진행 중인 방탈출만 시간을 늘릴 수 있어요.');
  if (c.escLimit + m * 60 > 180 * 60) fail('방탈출 전체 시간은 180분을 넘길 수 없어요.');
  c.escLimit += m * 60; putClass(c); cdel('lobby:' + c.id); return TEACHER.state(p);
};
TEACHER.quizExtend = function (p) {
  tauth(p); var c = getClass(cidOf(p)), m = Math.round(Number(p.minutes)), t = now(), n = 0;
  if (!(m >= 1 && m <= 30)) fail('늘릴 시간은 1~30분 사이로 해 주세요.');
  rows('진행').filter(function (r) { return String(r.cid) === c.id && String(r.pid) === c.activePid; }).forEach(function (r) {
    var run = J(r.quizRun, null); if (run && !run.done && run.deadline > t) { run.deadline += m * 60000; r.quizRun = JSON.stringify(run); putRow('진행', r); n++; }
  });
  var d = TEACHER.state(p); d.extended = n; return d;
};
TEACHER.quizEnd = function (p) {
  tauth(p); var c = getClass(cidOf(p)), t = now(), n = 0;
  rows('진행').filter(function (r) { return String(r.cid) === c.id && String(r.pid) === c.activePid; }).forEach(function (r) {
    var run = J(r.quizRun, null); if (run && !run.done && run.deadline > t) { run.deadline = t; run.forced = true; r.quizRun = JSON.stringify(run); putRow('진행', r); n++; }
  });
  var d = TEACHER.state(p); d.ended = n; return d;
};
TEACHER.escEnd = function (p) {
  tauth(p); var c = getClass(cidOf(p)), t = now(), ph = escPhase(c, t);
  if (ph !== 'running') fail('진행 중인 방탈출만 강제로 종료할 수 있어요.');
  c.escLimit = Math.max(1, Math.floor((t - c.escStartAt) / 1000)); putClass(c); cdel('lobby:' + c.id); return TEACHER.state(p);
};
TEACHER.quizReveal = function (p) {
  tauth(p); var c = getClass(cidOf(p)); setSetting('rv_' + c.id, p.on ? '1' : '0'); return TEACHER.state(p);
};
TEACHER.escReveal = function (p) {
  tauth(p); var c = getClass(cidOf(p)); setSetting('re_' + c.id, p.on ? '1' : '0'); return TEACHER.state(p);
};
/* ---------- 수업 미러링: 교사(발표자) 화면 상태를 반 학생 화면에 실시간으로 따라가게 해요 (교실 서버에서만 동작, 구글에서는 꺼짐) ---------- */
/* 모드: off 학생주도 · page 페이지잠금(페이지는 선생님이 정하고 그 안은 학생 자유) · lock 교사주도(모두잠금) */
var LIVE_MODES = { off: 1, page: 1, lock: 1 }; /* off 학생주도 · page 페이지잠금 · lock 교사주도(모두잠금). 예전 반주도(follow)는 학생주도로 취급해요 */
var LIVE_ST = {}; /* 반별 현재 발표 상태(메모리에만 둬요: 시트·캐시를 건드리지 않아서 자주 바뀌어도 가벼워요) */
var LIVE_SCREENS = ['home', 'vocab', 'analysis', 'core', 'syntax', 'hub', 'mypage', 'hl'];
var LIVE_SCREENS_T = LIVE_SCREENS.concat(['quiz', 'wq', 'prac', 'qz', 'wqp']);   /* qz = 학습퀴즈 페이지, wqp = 단어테스트 페이지 (페이지잠금에서 학생이 따라가는 곳) */   /* 교사가 퀴즈 미리보기를 학생에게 노출 허용했을 때만 따라가요 */
function liveQuizOut(pid) { try { var o = loadPassage(pid); if (!o) return null; return expandQuiz(o).map(function (q) { var c = JSON.parse(JSON.stringify(q)); delete c.answer; delete c.exp; return c; }); } catch (e) { return null; } }
var INK_COL = { '#e11d48': 1, '#2563eb': 1, '#111827': 1, '#facc15': 1, '#4ade80': 1, '#f472b6': 1 };
function liveMode(cid) { var m = String(setting('lv_' + cid) || 'off'); return LIVE_MODES[m] ? m : 'off'; }
function liveRec(cid) {
  cid = String(cid); var r = LIVE_ST[cid];
  if (!r) r = LIVE_ST[cid] = { seq: 0, screen: 'home', pid: '', sno: 0, frac: 0, dict: null, at: 0, phase: 'explain', ph: 0, until: 0, tm: 0, tp: 0, ie: 0, ink: [], done: {}, op: null, ex: 0, pk: null, pkd: [] };
  return r;
}
/* 활동 단계는 시간이 지나면 저절로 설명 단계로 돌아가요 (서버 시각 기준이라 모든 화면이 같게 판단) */
function livePhaseNow(r) { return (r.phase === 'activity' && (!r.until || now() < r.until)) ? 'activity' : 'explain'; }
function liveState(cid, withInk) {
  var r = liveRec(cid), d = r.dict && typeof r.dict === 'object' ? { i: Number(r.dict.i), t: String(r.dict.t || ''), s: Number(r.dict.s) || 0 } : null;
  var o = { cid: String(cid), mode: liveMode(cid), seq: Number(r.seq) || 0, screen: LIVE_SCREENS_T.indexOf(r.screen) >= 0 ? r.screen : 'home', pid: String(r.pid || ''), sno: Number(r.sno) || 0, frac: Number(r.frac) || 0, dict: d, hl: null, at: Number(r.at) || 0,
    phase: livePhaseNow(r), ph: Number(r.ph) || 0, until: Number(r.until) || 0, tm: Number(r.tm) || 0, tp: Number(r.tm) ? 0 : (Number(r.tp) || 0), ie: Number(r.ie) || 0, inkn: r.ink.length, op: r.op || null, ex: r.ex ? 1 : 0, pk: (r.pk && now() - Number(r.pk.at) < (r.pk.kind ? 900000 : 90000)) ? { nick: r.pk.nick, list: r.pk.list, at: Number(r.pk.at), ti: r.pk.ti, kind: r.pk.kind || '', rows: r.pk.rows || null, total: r.pk.total || 0, got: r.pk.got || null, n: r.pk.n || 0 } : null, now: now() };
  if (withInk) o.ink = r.ink;
  o.memo = memoInfo(cid);   /* 교사 메모: 이 수업의 개수와 가장 새 번호 */
  if (o.screen === 'quiz') { o.qz = liveQuizOut(o.pid); if (!o.qz) o.screen = 'home'; }
  if (o.screen === 'prac') { o.prac = o.mode === 'lock' ? (r.prac || null) : null; if (!o.prac) o.screen = 'home'; }   /* 교사주도 중 선생님 연습 문제 (정답 없음) */
  if (o.screen === 'wq') { o.wq = r.wqset && r.wqset.pid === o.pid ? r.wqset.items : null; if (!o.wq) o.screen = 'home'; }   /* 강의식수업모드의 단어테스트 문제 목록 (정답은 빼고) */
  return o;
}
/* 학생에게 보여 주는 값: 구글(앱)에서는 항상 꺼짐 */
function liveView(cid, withInk) { if (RUNTIME !== 'server') return { cid: String(cid), mode: 'off', seq: 0 }; return liveState(cid, withInk); }
function liveCast(cid) { if (typeof __liveCast === 'function') { try { __liveCast(String(cid), JSON.stringify(liveView(cid))); } catch (e) {} } }
function liveCastOp(cid, obj) { if (typeof __liveCast === 'function') { try { __liveCast(String(cid), JSON.stringify(obj)); } catch (e) {} } }
function liveStats(cid) {
  var st = { conn: 0, follow: 0 }; if (typeof __liveStats === 'function') { try { st = __liveStats(String(cid)) || st; } catch (e) {} }
  var r = liveRec(cid);
  return { conn: Number(st.conn) || 0, follow: Number(st.follow) || 0, total: stuRows().filter(function (x) { return String(x.cid) === String(cid); }).length,
    cm: classModeOf(cid), done: livePhaseNow(r) === 'activity' ? Object.keys(r.done).length : 0, phase: livePhaseNow(r), ph: Number(r.ph) || 0, until: Number(r.until) || 0, tm: Number(r.tm) || 0, tp: Number(r.tm) ? 0 : (Number(r.tp) || 0) };
}
/* 필기 한 획을 검사해서 깨끗하게 만들어요 (색은 정해진 것만, 점은 400개까지) */
function inkClean(s) {
  if (!s || typeof s !== 'object') return null;
  var id = String(s.id || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12); if (!id) return null;
  var t = s.t === 'hl' ? 'hl' : 'pen', c = INK_COL[s.c] ? s.c : (t === 'hl' ? '#facc15' : '#e11d48');
  var a = Math.max(0, Math.min(99999, Math.round(Number(s.a)) || 0)), w0 = Math.max(1, Math.min(4000, Math.round(Number(s.w0)) || 720)), p = [], src = Array.isArray(s.p) ? s.p : [];
  for (var i = 0; i < src.length && p.length < 400; i++) {
    var q = src[i]; if (!q || q.length < 2) continue; var x = Math.round(Number(q[0])), y = Math.round(Number(q[1])); if (isNaN(x) || isNaN(y)) continue;
    var pt = [Math.max(-4000, Math.min(8000, x)), Math.max(-4000, Math.min(20000, y))];
    if (q.length >= 4) { var qa = Math.round(Number(q[2])), qw = Math.round(Number(q[3])); if (!isNaN(qa) && !isNaN(qw)) pt.push(Math.max(0, Math.min(99999, qa)), Math.max(1, Math.min(4000, qw))); }
    p.push(pt);
  }
  return p.length ? { id: id, t: t, c: c, a: a, w0: w0, p: p } : null;
}
/* 선생님 화면의 학습 옵션(해석·직독직해·끊어읽기·설명·뜻/단어 가리기·펼친 흐름·가림 풀기·연습 고르기)을 검사해서 담아요 */
function liveOpClean(o) {
  if (!o || typeof o !== 'object') return null;
  var ints = function (a, max, n) { var out = [], i; if (!Array.isArray(a)) return out; for (i = 0; i < a.length && out.length < n; i++) { var v = Math.round(Number(a[i])); if (v >= 0 && v <= max && out.indexOf(v) < 0) out.push(v); } return out.sort(function (x, y) { return x - y; }); };
  return { ko: o.ko ? 1 : 0, rd: o.rd ? 1 : 0, ch: o.ch ? 1 : 0, nt: o.nt ? 1 : 0, hm: o.hm ? 1 : 0, hw: o.hw ? 1 : 0, fo: ints(o.fo, 99, 40), rv: ints(o.rv, 999, 300), pm: String(o.pm || '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 16), rm: RD_MODES.indexOf(String(o.rm)) >= 0 ? String(o.rm) : '', hs: Math.max(0, Math.min(99, Math.round(Number(o.hs)) || 0)), vp: [10, 20, 30, 50, 100].indexOf(Math.round(Number(o.vp))) >= 0 ? Math.round(Number(o.vp)) : 0, vg: Math.max(0, Math.min(999, Math.round(Number(o.vg)) || 0)), vv: [1, 2].indexOf(Math.round(Number(o.vv))) >= 0 ? Math.round(Number(o.vv)) : 0, vs: Number(o.vs) ? 1 : 0, vc: Math.max(0, Math.min(9999, Math.round(Number(o.vc)) || 0)), vf: Number(o.vf) ? 1 : 0, ss: Math.max(0, Math.min(999, Math.round(Number(o.ss)) || 0)), sl: Math.max(0, Math.min(7, Math.round(Number(o.sl)) || 0)), th: Number(o.th) ? 1 : 0,
    sz: Array.isArray(o.sz) && o.sz.length === 4 ? o.sz.map(function (v) { return Math.max(5, Math.min(20, Math.round(Number(v)) || 10)); }) : [],
    pt: Array.isArray(o.pt) && o.pt.length === 2 ? [Math.max(0, Math.min(1000, Math.round(Number(o.pt[0])) || 0)), Math.max(0, Math.min(1000, Math.round(Number(o.pt[1])) || 0))] : null,
    sk: (Array.isArray(o.sk) ? o.sk : []).slice(0, 60).map(function (r) { if (!Array.isArray(r) || r.length < 4) return null; var out = [Math.max(0, Math.min(2, Math.round(Number(r[0])) || 0)), Math.max(0, Math.min(4, Math.round(Number(r[1])) || 0))], a; for (a = 2; a < r.length && out.length < 402; a++) out.push(Math.max(0, Math.min(1000, Math.round(Number(r[a])) || 0))); return out.length >= 4 ? out : null; }).filter(function (r) { return r; }) };   /* ss·sl·th·sz·sk·pt = 선생님 슬라이드쇼(문장·층·밝기·글자 크기·필기·포인터) */
}
/* 입장 코드: 교사 첫 화면의 '수업시작'(p.start)을 누를 때만 만들어져요(코드가 아직 살아 있으면 그대로, 끝났으면 새 수업·새 코드). 수업 화면(리모컨)은 4초마다 불러서 보기만 해요. p.extend = 연장, p.close = 닫기 */
TEACHER.joinCode = function (p) {
  tauth(p); if (RUNTIME !== 'server') return { server: 0 };
  var cid = cidOf(p), r = JC_ST[cid], t = now();
  function out(rr) { var lv = jcLive(rr); return { server: 1, cid: cid, code: rr ? rr.code : '', live: lv ? 1 : 0, exp: rr && rr.code && !lv ? 1 : 0, sid: rr ? rr.sid : 0, at: rr ? rr.at : 0, left: lv ? Math.max(0, rr.at + JC_TTL_MS + (rr.ext || 0) - t) : 0, ttl: Math.round(JC_TTL_MS / 1000) }; }
  if (p.peek) return out(r);   /* 교사 첫 화면이 코드를 새로 만들거나 수업 시작 시각을 건드리지 않고 지금 코드만 봐요 */
  if (p.close) { if (r) { r.at = 0; jcSave(); } return out(r); }
  if (p.extend) {   /* 코드를 10분 연장: 아직 살아 있으면 끝나는 때에 10분 더, 이미 끝났으면 지금부터 10분 */
    if (!r || !r.code || !r.at) fail('연장할 입장 코드가 없어요. 교사 첫 화면에서 "수업시작"을 눌러 주세요.');
    var end0 = r.at + JC_TTL_MS + (r.ext || 0); r.ext = (r.ext || 0) + (t > end0 ? t - end0 : 0) + 10 * 60000; r.hb = t; jcSave(); return out(r);
  }
  /* 코드는 만든 때부터 50분(= 수업 한 시간). 수업시작(p.start)만 코드를 만들어요: 아직 살아 있으면 그대로 두고, 끝났거나 없으면 새 수업(수업 시작 시각 sid = 지금)과 새 코드를 만들어요. 그냥 불러보는 것(수업 화면의 4초 확인)은 만들지 않아요 */
  if (p.start) {
    if (jcLive(r)) return out(r);
    JC_ST[cid] = { code: jcNewCode(), sid: t, at: t, hb: t }; jcSave(); return out(JC_ST[cid]);
  }
  return out(r);
};
TEACHER.liveBoot = function (p) {
  tauth(p); var cid = cidOf(p), c = getClass(cid); if (!c.activePid) fail('이 반에는 열린 자료가 없어요. "오늘 수업 설정"에서 자료를 먼저 열어 주세요.');
  var pass = loadPassage(c.activePid); if (!pass) fail('열려 있는 자료를 찾을 수 없어요.');
  return { cid: cid, className: c.name, pid: String(c.activePid), passage: studyView(pass), settings: publicSettings(), mode: liveMode(cid), state: liveState(cid, true), stats: liveStats(cid), now: now() };
};
TEACHER.liveInfo = function (p) { tauth(p); var cid = cidOf(p), c = getClass(cid); return { cid: cid, pid: String(c.activePid || ''), mode: liveMode(cid), stats: liveStats(cid), ie: liveRec(cid).ie, tm: Number(liveRec(cid).tm) || 0, tp: Number(liveRec(cid).tm) ? 0 : (Number(liveRec(cid).tp) || 0), now: now() }; };
TEACHER.liveMode = function (p) {
  tauth(p); var cid = cidOf(p), m = String(p.mode || 'off'); if (!LIVE_MODES[m]) fail('알 수 없는 모드예요.');
  var cm0 = classModeOf(cid); if (cm0 === 'free' && m !== 'off') fail('자율모드에서는 학생주도로 고정돼요. 모드를 바꾸려면 기본모드로 바꿔 주세요.'); if (cm0 === 'lecture' && m !== 'lock') fail('강의모드에서는 교사주도로 고정돼요. 모드를 바꾸려면 기본모드로 바꿔 주세요.');
  setSetting('lv_' + cid, m);
  var r = liveRec(cid); r.seq = Math.max((Number(r.seq) || 0) + 1, now()); /* 모드가 바뀌면 학생 화면이 다시 맞추도록 번호를 올려요 */
  if (m === 'off') { r.phase = 'explain'; r.until = 0; }
  if (m !== 'lock') r.ex = 0; /* 강의식수업모드는 교사주도(모두잠금)에서만 써요 */
  liveCast(cid); return TEACHER.state(p);
};
/* 선생님이 연습으로 푸는 문제 한 개: 문제·보기만 받아요 (정답 칸은 받지 않아요) */
function livePracClean(x) {
  if (!x || typeof x !== 'object' || !x.q || typeof x.q !== 'object') return null;
  var kind = x.kind === 'quiz' ? 'quiz' : 'wq', o = { kind: kind, i: Math.max(0, Math.round(Number(x.i)) || 0), n: Math.max(0, Math.round(Number(x.n)) || 0), q: {} };
  (kind === 'quiz' ? ['id', 'type', 'label', 'prompt', 'stem', 'choices'] : ['t', 'p', 'o', 'ko', 'L', 'R']).forEach(function (k) { if (x.q[k] !== undefined && x.q[k] !== null) o.q[k] = x.q[k]; });
  var s = JSON.stringify(o); return s.length > 12000 ? null : JSON.parse(s);
}
TEACHER.liveSet = function (p) {
  tauth(p); var cid = cidOf(p), c = getClass(cid), r = liveRec(cid);
  var scr = String(p.screen || 'home'); if (LIVE_SCREENS_T.indexOf(scr) < 0) scr = 'home';
  if (scr === 'prac' && liveMode(cid) !== 'lock') scr = 'home';   /* 페이지잠금은 '페이지'만 따라가요 (화면 안은 따라가지 않아요) */
  var fr = Number(p.frac); if (!(fr >= 0)) fr = 0; if (fr > 1) fr = 1;
  var d = null; if (p.dict && typeof p.dict === 'object') d = { i: Math.round(Number(p.dict.i)), t: String(p.dict.t || '').slice(0, 60), s: Math.round(Number(p.dict.s)) || 0 }; if (d && !(d.i >= -1)) d = null;
  var pid = String(c.activePid || '');
  if (scr !== r.screen || pid !== r.pid) { r.ink = []; r.ie = (Number(r.ie) || 0) + 1; } /* 화면이 바뀌면 필기는 지워져요 */
  r.seq = Math.max((Number(r.seq) || 0) + 1, now()); r.screen = scr; r.pid = pid; r.sno = Math.max(0, Math.round(Number(p.sno)) || 0); r.frac = fr; r.dict = d; r.at = now();
  r.prac = scr === 'prac' ? livePracClean(p.prac) : null;
  if (p.op !== undefined) r.op = liveOpClean(p.op);
  if (p.ex !== undefined) r.ex = (p.ex && liveMode(cid) === 'lock') ? 1 : 0;   /* 강의식수업모드: 교사주도(모두잠금)에서만 써요 */
  liveCast(cid); return { seq: r.seq, ie: r.ie, stats: liveStats(cid) };
};
/* 활동 단계: 학생이 자유롭게 공부하는 시간 (분을 주면 그 시간이 지나면 자동으로 끝나요) */
TEACHER.livePhase = function (p) {
  tauth(p); var cid = cidOf(p), r = liveRec(cid);
  if (p.phase === 'activity') { var mins = Math.max(0, Math.min(60, Number(p.minutes) || 0)); r.phase = 'activity'; r.ph = now(); r.until = mins ? r.ph + Math.round(mins * 60000) : 0; r.done = {}; }
  else { r.phase = 'explain'; r.until = 0; }
  r.seq = Math.max((Number(r.seq) || 0) + 1, now()); liveCast(cid); return { phase: livePhaseNow(r), ph: r.ph, until: r.until, stats: liveStats(cid) };
};
/* 타이머: op = start(초, 처음 시작) | add(초 늘리기·줄이기, 시간이 없으면 새로 시작) | stop. 끝나는 시각(서버 시각)을 모든 화면이 같이 써요 */
TEACHER.liveTimer = function (p) {
  tauth(p); var cid = cidOf(p), r = liveRec(cid), op = String(p.op || 'add'), sec = Math.round(Number(p.sec) || 0), t = now(), run = Number(r.tm) > t, pz = !run && Number(r.tp) > 0;
  if (!run && Number(r.tm)) r.tm = 0;
  if (op === 'stop') { r.tm = 0; r.tp = 0; }
  else if (op === 'start') { r.tm = t + Math.max(1, Math.min(10800, sec || 300)) * 1000; r.tp = 0; }
  else if (op === 'pause') { if (run) { r.tp = Math.max(1000, Number(r.tm) - t); r.tm = 0; } }
  else if (op === 'resume') { if (pz) { r.tm = t + Number(r.tp); r.tp = 0; } }
  else if (run) { r.tm = Number(r.tm) + sec * 1000; if (r.tm - t < 1000) r.tm = 0; if (r.tm - t > 10800000) r.tm = t + 10800000; }
  else if (pz) { r.tp = Number(r.tp) + sec * 1000; if (r.tp < 1000) r.tp = 0; if (r.tp > 10800000) r.tp = 10800000; }
  else if (sec > 0) r.tm = t + Math.min(10800, sec) * 1000;
  r.seq = Math.max((Number(r.seq) || 0) + 1, t); liveCast(cid); return { tm: Number(r.tm) || 0, tp: Number(r.tp) || 0, now: now(), stats: liveStats(cid) };
};
/* 필기: a = set(새 획 또는 고친 획) | del(한 획 지우기) | undo(마지막 획 취소) | clr(전부 지우기). 지금 화면 번호(ie)가 다르면 무시해요 */
TEACHER.liveInk = function (p) {
  tauth(p); var cid = cidOf(p), r = liveRec(cid);
  if (Number(p.ie) !== (Number(r.ie) || 0)) return { stale: 1, ie: r.ie };
  var a = String(p.a || ''), i, s;
  if (a === 'set') {
    s = inkClean(p.s); if (!s) return { ie: r.ie, n: r.ink.length };
    for (i = 0; i < r.ink.length; i++) if (r.ink[i].id === s.id) break;
    if (i < r.ink.length) r.ink[i] = s; else { r.ink.push(s); if (r.ink.length > 80) r.ink.shift(); }
    liveCastOp(cid, { op: 'ink', ie: r.ie, a: 'set', s: s });
  } else if (a === 'del' || a === 'undo') {
    var id = a === 'undo' ? (r.ink.length ? r.ink[r.ink.length - 1].id : '') : String(p.id || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
    var before = r.ink.length; r.ink = r.ink.filter(function (x) { return x.id !== id; });
    if (r.ink.length !== before) liveCastOp(cid, { op: 'ink', ie: r.ie, a: 'del', id: id });
  } else if (a === 'clr') { r.ink = []; liveCastOp(cid, { op: 'ink', ie: r.ie, a: 'clr' }); }
  return { ie: r.ie, n: r.ink.length };
};
/* 발표자 뽑기: 서버가 학생을 뽑고, 같은 결과(닉네임과 돌아가는 목록)를 반 학생 화면에도 보내 줘요. 반·번호는 교사에게만 돌려줘요 */
TEACHER.livePick = function (p) {
  tauth(p); var cid = cidOf(p), c = getClass(cid), r = liveRec(cid), a = String(p.a || 'spin');
  var studs = stuRows().filter(function (x) { return String(x.cid) === String(cid); });
  if (a === 'close') { r.pk = null; r.seq = Math.max((Number(r.seq) || 0) + 1, now()); liveCast(cid); return { ok: 1 }; }
  if (a === 'reset') { r.pkd = []; return { left: studs.length, total: studs.length }; }
  if (!studs.length) fail('이 반에는 학생이 없어요.');
  var ex = !!p.ex, done = Array.isArray(r.pkd) ? r.pkd : (r.pkd = []), pool = studs;
  if (ex) { pool = studs.filter(function (x) { return done.indexOf(Number(x.no)) < 0; }); if (!pool.length) { done = r.pkd = []; pool = studs; } }
  var w = pool[Math.floor(Math.random() * pool.length)], list = [], i;
  for (i = 0; i < 28; i++) list.push(String(studs[Math.floor(Math.random() * studs.length)].nick));
  if (ex) done.push(Number(w.no));
  r.pk = { nick: String(w.nick), list: list, at: now(), ti: '발표자 뽑기' };
  liveCastOp(cid, { op: 'pick', a: 'spin', nick: r.pk.nick, list: list, at: r.pk.at });   /* 상태(liveCast)를 같이 보내면 학생 화면이 결과만 바로 보여 줘서 슬롯 효과가 사라져요 */
  return { no: Number(w.no), nick: r.pk.nick, cn: String(c.name), list: list, at: r.pk.at, left: ex ? studs.length - done.length : studs.length, total: studs.length };
};

/* ---------- 보상: 응모권 · 사탕 추첨 · 수업 최종 상위 3명 (설계안_보상_응모권.md) ----------
 * 교실 서버 수업용(구글 버전에서는 꺼져 있어요). '한 수업' = 입장 코드를 시작한 때부터(코드가 없으면 오늘) — 수업 리포트와 같은 범위(rpWindow).
 * 시험(단어테스트 wq · 지문테스트 pt · 학습퀴즈 qz)마다 점수 구간에 따라 응모권 0~3장, 시험마다 한 명을 서버가 뽑아요(방탈출은 제외).
 * 응모권·추첨은 '지금 수업 중인 자료(지문) 하나' 기준이에요: 그 지문의 기록은 언제 봤든 전부 세고(집 복습은 서버에 없음), 그 지문에서 이미 뽑힌 학생은 다른 시험 추첨에서 응모권이 최대 1장이에요. 수업 최종 상위 3명만 '한 수업' 기록이에요. 99번·가상 학생은 빠져요. 계산·추첨은 모두 서버가 해요. */
var RW_EX = [['wq', '단어테스트', 'rwWq'], ['pt', '지문테스트', 'rwPt'], ['qz', '학습퀴즈', 'rwQz']];
function rwCfg() { var s = S(), t = [Number(s.rwT1) || 0, Number(s.rwT2) || 0, Number(s.rwT3) || 0].sort(function (a, b) { return a - b; }); return { t: t, on: { wq: !!Number(s.rwWq), pt: !!Number(s.rwPt), qz: !!Number(s.rwQz) } }; }
function rwTickets(score, t) { return score >= t[2] ? 3 : score >= t[1] ? 2 : score >= t[0] ? 1 : 0; }
function rwNext(score, t) { for (var i = 0; i < 3; i++) if (score < t[i]) return { need: Math.ceil(t[i] - score), tickets: i + 1 }; return null; }
/* 이 수업(창) 안에서 학생별 시험 점수: {wq:{no:{s(평균),n,fin(마지막 기록 시각)}}, pt:…, qz:…, es:{no:{s,fin}}} */
function rwScores(cid, win, pid) {
  var ok = {}; stuRows().filter(function (s) { return String(s.cid) === String(cid); }).forEach(function (s) { ok[Number(s.no)] = s; });
  var out = { wq: {}, pt: {}, qz: {}, es: {} }, lo = win.start, hi = win.end + 60000, SSX = ssExclude(), byP = !!pid;   /* pid가 있으면 시간 범위 없이 그 지문(자료)의 기록 전부, 방탈출은 수업 범위 그대로 */
  function add(map, r, tf, sc) { var no = Number(r.no), t = Number(r[tf]) || 0; if (!ok[no] || (byP ? String(r.pid) !== String(pid) : (t < lo || t > hi)) || ssSkipRow(SSX[String(cid) + ':' + no + ':' + String(r.pid)], r)) return; var a = map[no] = map[no] || { s: 0, n: 0, fin: 0 }; a.s += sc; a.n++; if (t > a.fin) a.fin = t; }
  rows('단어퀴즈').filter(function (r) { return String(r.cid) === String(cid) && (r.state === 'done' || r.state === 'closed'); }).forEach(function (r) { add(out.wq, r, 'updatedAt', Number(r.score) || 0); });
  rows('지문테스트').filter(function (r) { return String(r.cid) === String(cid) && (r.state === 'done' || r.state === 'closed'); }).forEach(function (r) { add(out.pt, r, 'updatedAt', Number(r.score) || 0); });
  rows('퀴즈기록').filter(function (r) { return String(r.cid) === String(cid); }).forEach(function (r) { add(out.qz, r, 'submittedAt', Number(r.score) || 0); });
  rows('방탈출').filter(function (r) { return String(r.cid) === String(cid) && (r.status === 'escaped' || r.status === 'timeout') && r.score !== ''; }).forEach(function (r) {
    var no = Number(r.no), t = Number(r.updatedAt) || 0, sc = Number(r.score) || 0; if (!ok[no] || t < lo || t > hi) return; var a = out.es[no]; if (!a || sc > a.s) out.es[no] = { s: sc, n: 1, fin: t };
  });
  ['wq', 'pt', 'qz'].forEach(function (k) { Object.keys(out[k]).forEach(function (no) { var a = out[k][no]; a.s = Math.round(a.s / a.n); }); });
  out.ok = ok; return out;
}
function rwDrawn(cid, pid) { return rows('추첨기록').filter(function (r) { return String(r.cid) === String(cid) && String(r.pid || '') === String(pid); }); }
function rwDrawnG(cid, g) { return rows('추첨기록').filter(function (r) { return String(r.cid) === String(cid) && String(r.pid || r.sid) === String(g); }); }   /* 지난 추첨 묶음: 지문(pid), 예전 기록은 수업(sid) */
function rwPidOf(cid) { return String(getClass(cid).activePid || ''); }
function rwPTitle(pid) { try { var x = pid ? loadPassage(pid) : null; return x ? String(x.title || '') : ''; } catch (e) { return ''; } }
/* 시험 하나의 응모권 표 (이미 뽑힌 학생은 1장 이하) */
function rwTable(ex, sc, cfg, drawn) {
  var won = {}; drawn.forEach(function (r) { if (r.exam !== ex) won[Number(r.no)] = 1; });
  var list = Object.keys(sc[ex]).map(function (no) {
    var a = sc[ex][no], raw = rwTickets(a.s, cfg.t), eff = won[no] ? Math.min(raw, 1) : raw, nx = rwNext(a.s, cfg.t);
    return { no: Number(no), nick: String(sc.ok[no].nick), score: a.s, raw: raw, tickets: eff, won: won[no] ? 1 : 0, need: nx ? nx.need : 0 };
  });
  list.sort(function (a, b) { return b.tickets - a.tickets || b.score - a.score || a.no - b.no; });
  return list;
}
TEACHER.rwState = function (p) {
  tauth(p); if (RUNTIME !== 'server') return { server: 0 };
  var cid = String(cidOf(p)), win = rpWindow(cid, false), pid = rwPidOf(cid), cfg = rwCfg(), sc = rwScores(cid, win, pid), drawn = rwDrawn(cid, pid), cn = String(getClass(cid).name), exams = [];
  RW_EX.forEach(function (e) {
    var list = rwTable(e[0], sc, cfg, drawn), d = drawn.filter(function (r) { return r.exam === e[0]; })[0], tot = 0; list.forEach(function (x) { tot += x.tickets; });
    var win1 = null; if (d) { var s1 = sc.ok[Number(d.no)]; win1 = { no: Number(d.no), nick: s1 ? String(s1.nick) : '', tickets: Number(d.tickets) || 0, at: Number(d.at) || 0 }; }
    exams.push({ ex: e[0], name: e[1], on: cfg.on[e[0]] ? 1 : 0, n: list.length, tickets: tot, list: list, winner: win1 });
  });
  return { server: 1, cid: cid, cn: cn, sid: win.sid, pid: pid, ptitle: rwPTitle(pid), start: win.start, t: cfg.t, exams: exams, now: now() };
};
/* 지난 수업 추첨: 수업(입장 코드)이 끝나거나 서버를 다시 켜서 '이번 수업'이 사라져도, 이 반에서 이미 뽑은 수업을 목록으로 보고(rwPast),
 * 그 수업의 추첨을 누르면 '당시 응모권 현황'과 뽑힌 결과를 다시 보여 줘요(rwPastView). 기록에는 당첨자만 남아 있어서 응모권 현황은 그때까지의 시험 기록으로 다시 계산해요. */
function rwDayLabel(at) { var d = new Date(Number(at) + 9 * 3600000), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getUTCFullYear() + '-' + z(d.getUTCMonth() + 1) + '-' + z(d.getUTCDate()) + ' ' + z(d.getUTCHours()) + ':' + z(d.getUTCMinutes()); }
TEACHER.rwPast = function (p) {
  tauth(p); if (RUNTIME !== 'server') return { server: 0, sessions: [] };
  var cid = String(cidOf(p)), nick = {}, exn = {}, by = {}; stuRows().forEach(function (s) { if (String(s.cid) === cid) nick[Number(s.no)] = String(s.nick); }); RW_EX.forEach(function (e) { exn[e[0]] = e[1]; });
  rows('추첨기록').filter(function (r) { return String(r.cid) === cid; }).forEach(function (r) {
    var g = String(r.pid || r.sid), at = Number(r.at) || 0, o = by[g] = by[g] || { sid: g, pid: String(r.pid || ''), title: r.pid ? rwPTitle(String(r.pid)) : '', first: at, last: at, exams: [] }; if (at && at < o.first) o.first = at; if (at > o.last) o.last = at;
    o.exams.push({ ex: String(r.exam), name: exn[r.exam] || String(r.exam), no: Number(r.no), nick: nick[Number(r.no)] || '', tickets: Number(r.tickets) || 0, score: Number(r.score) || 0, at: at });
  });
  var list = Object.keys(by).map(function (k) { var o = by[k]; o.exams.sort(function (a, b) { return a.at - b.at; }); o.label = rwDayLabel(o.first); o.day = o.label.slice(0, 10); return o; }).sort(function (a, b) { return b.last - a.last; }).slice(0, 60);
  return { server: 1, cid: cid, cn: String(getClass(cid).name), sessions: list };
};
TEACHER.rwPastView = function (p) {
  tauth(p); if (RUNTIME !== 'server') fail('사탕 추첨은 교실 서버에서만 쓸 수 있어요.');
  var cid = String(cidOf(p)), sid = String(p.sid || ''), ex = String(p.ex || ''), def = RW_EX.filter(function (e) { return e[0] === ex; })[0]; if (!def) fail('어느 시험인지 알 수 없어요.');
  var dr = rwDrawnG(cid, sid), me = dr.filter(function (r) { return r.exam === ex; })[0]; if (!me) fail('그 자료의 ' + def[1] + ' 추첨 기록을 찾을 수 없어요.');
  var at = Number(me.at) || now(), sd = String(me.sid || ''), start = /^s\d+$/.test(sd) ? Number(sd.slice(1)) : rpDayStart(at), win = { sid: sd, start: start, end: at }, gp = String(me.pid || '');
  var before = dr.filter(function (r) { return r !== me && (Number(r.at) || 0) < at; });   /* 그 시험을 뽑기 전에 이미 뽑혔던 학생은 응모권 최대 1장 */
  var cfg = rwCfg(), sc = rwScores(cid, win, gp), table = rwTable(ex, sc, cfg, before).filter(function (x) { return x.tickets > 0; }), total = 0, rowsOut = [], w = null;
  table.forEach(function (x) { total += x.tickets; rowsOut.push({ nick: x.nick, n: x.tickets }); if (x.no === Number(me.no)) w = x; });
  var nm = (sc.ok[Number(me.no)] || {}).nick || ''; if (!w) { w = { no: Number(me.no), nick: nm, tickets: Number(me.tickets) || 0, score: Number(me.score) || 0 }; if (w.tickets) { total += w.tickets; rowsOut.push({ nick: w.nick, n: w.tickets }); } }
  function pickOne() { if (!table.length) return w; var r = Math.random() * total, acc = 0, i; for (i = 0; i < table.length; i++) { acc += table[i].tickets; if (r < acc) return table[i]; } return table[table.length - 1]; }
  var list = [], i; for (i = 0; i < 28; i++) list.push(pickOne().nick || w.nick);
  return { ex: ex, name: def[1], ti: '지난 추첨 · ' + (gp ? rwPTitle(gp) + ' · ' : '') + def[1] + ' · ' + rwDayLabel(at), rows: rowsOut, total: total, no: Number(me.no), nick: w.nick || nm, cn: String(getClass(cid).name), tickets: Number(me.tickets) || w.tickets, score: Number(me.score) || w.score, list: list, at: at, day: rwDayLabel(at), wheel: rwWheelBuild(rowsOut, w.nick || nm) };
};
/* 지난 수업의 '수업 최종 상위 3명': 기록은 따로 안 남기고 그 수업 시간대(입장 코드를 시작한 때부터 다음 수업 전·최대 6시간)의 시험 기록으로 다시 계산해요 */
TEACHER.rwPastFinal = function (p) {
  tauth(p); if (RUNTIME !== 'server') fail('수업 최종 상위 3명은 교실 서버에서만 쓸 수 있어요.');
  var cid = String(cidOf(p)), g = String(p.sid || ''), dr = rwDrawnG(cid, g); if (!dr.length) fail('그 자료의 추첨 기록을 찾을 수 없어요.');
  var sid = String(dr[0].sid || '');   /* 수업 최종 상위 3명은 그 추첨을 한 수업의 기록으로 계산해요 */
  var last = 0, first = 0; dr.forEach(function (r) { var a = Number(r.at) || 0; if (a > last) last = a; if (!first || a < first) first = a; });
  var start = /^s\d+$/.test(sid) ? Number(sid.slice(1)) : rpDayStart(first), end = Math.min(now(), start + 6 * 3600000);
  rows('추첨기록').filter(function (r) { return String(r.cid) === cid && /^s\d+$/.test(String(r.sid)) && Number(String(r.sid).slice(1)) > start; }).forEach(function (r) { var s2 = Number(String(r.sid).slice(1)); if (s2 < end) end = s2; });
  if (end < last) end = last;
  var list = rwFinal(cid, { sid: sid, start: start, end: end }), studs = stuRows().filter(function (x) { return String(x.cid) === cid; }).map(function (x) { return String(x.nick); }), names = [], i;
  for (i = 0; i < 28; i++) names.push(studs[Math.floor(Math.random() * studs.length)] || '');
  return { top: list.slice(0, 3), n: list.length, names: names, label: rwDayLabel(first), cn: String(getClass(cid).name), req: rwReqNames() };
};
/* 사탕 추첨 회전판: 응모권 1장 = 칸 1개. 같은 닉네임이 이웃하지 않게 늘어놓고, 당첨 칸 · 멈추는 자리(칸 안 위치) · 뒤로 굴러올지를 서버가 한 번에 정해서 교사·학생 화면이 똑같이 돌아요. */
var RW_WH_EDGE = 0.3, RW_WH_BACK = 0.3;   /* 경계선에 거의 붙어서 멈출 확률 · 지나쳤다가 뒤로 굴러올 확률 */
function rwWheelBuild(entries, winNick) {
  var left = entries.map(function (e) { return { nick: String(e.nick), n: Number(e.n) || 0 }; }).filter(function (e) { return e.n > 0; }), seq = [], last = '', total = 0, i, j;
  left.forEach(function (e) { total += e.n; });
  for (i = 0; i < total; i++) {
    left.sort(function (a, b) { return b.n - a.n || (Math.random() < 0.5 ? -1 : 1); });
    var pick = null; for (j = 0; j < left.length; j++) if (left[j].n > 0 && left[j].nick !== last) { pick = left[j]; break; }
    if (!pick) for (j = 0; j < left.length; j++) if (left[j].n > 0) { pick = left[j]; break; }
    pick.n--; seq.push(pick.nick); last = pick.nick;
  }
  var L = seq.length;
  if (L > 3 && seq[0] === seq[L - 1]) { for (j = 1; j < L - 1; j++) if (seq[j] !== seq[0] && seq[j - 1] !== seq[0] && seq[j + 1] !== seq[0]) { var t = seq[L - 1]; seq[L - 1] = seq[j]; seq[j] = t; break; } }
  var cands = []; seq.forEach(function (n, k) { if (n === String(winNick)) cands.push(k); });
  if (!cands.length) { seq.push(String(winNick)); cands.push(seq.length - 1); }
  var wi = cands[Math.floor(Math.random() * cands.length)], edge = Math.random() < RW_WH_EDGE, sg = Math.random() < 0.5 ? -1 : 1;
  var off = sg * (edge ? 0.46 + Math.random() * 0.03 : Math.random() * 0.36), back = Math.random() < RW_WH_BACK;
  return { names: seq, wi: wi, off: Math.round(off * 1000) / 1000, edge: edge ? 1 : 0, back: back ? 1 : 0, over: Math.round((0.8 + Math.random() * 1.4) * 100) / 100 };
}
TEACHER.rwDraw = function (p) {
  tauth(p); if (RUNTIME !== 'server') fail('사탕 추첨은 교실 서버에서만 쓸 수 있어요.');
  var ex = String(p.ex || ''), def = RW_EX.filter(function (e) { return e[0] === ex; })[0]; if (!def) fail('어느 시험인지 알 수 없어요.');
  var cid = String(cidOf(p)), win = rpWindow(cid, false), pid = rwPidOf(cid), cfg = rwCfg(); if (!cfg.on[ex]) fail(def[1] + '은(는) 사탕 추첨 대상이 아니에요. (옵션 > 보상에서 켤 수 있어요)');
  if (!pid) fail('열린 자료가 없어요. 먼저 수업 자료를 열어 주세요.');
  var drawn = rwDrawn(cid, pid), old = drawn.filter(function (r) { return r.exam === ex; })[0];
  if (old && !p.redo) fail('이 자료에서 ' + def[1] + ' 추첨은 이미 했어요. 다시 뽑으려면 "다시 뽑기"를 눌러 주세요.');
  if (old) { delRow('추첨기록', old._r); drawn = drawn.filter(function (r) { return r !== old; }); }
  var sc = rwScores(cid, win, pid), table = rwTable(ex, sc, cfg, drawn).filter(function (x) { return x.tickets > 0; }), total = 0;
  if (!table.length) fail('아직 ' + def[1] + ' 응모권이 있는 학생이 없어요.');
  table.forEach(function (x) { total += x.tickets; });
  function pickOne() { var r = Math.random() * total, acc = 0, i; for (i = 0; i < table.length; i++) { acc += table[i].tickets; if (r < acc) return table[i]; } return table[table.length - 1]; }
  var w = pickOne(), list = [], i; for (i = 0; i < 28; i++) list.push(pickOne().nick);   /* 응모권이 많을수록 릴에도 자주 나와요 */
  putRow('추첨기록', { cid: cid, no: w.no, sid: win.sid, exam: ex, tickets: w.tickets, score: w.score, at: now(), pid: pid });
  var wheel = rwWheelBuild(table.map(function (x) { return { nick: x.nick, n: x.tickets }; }), w.nick);
  var r = liveRec(cid), ti = '사탕 추첨 · ' + def[1]; r.pk = { nick: w.nick, list: list, at: now(), ti: ti, wheel: wheel };
  liveCastOp(cid, { op: 'pick', a: 'spin', nick: w.nick, list: list, at: r.pk.at, ti: ti, wheel: wheel });   /* 학생 화면에도 같은 릴이 돌아요(반·번호는 교사에게만) */
  return { ex: ex, name: def[1], no: w.no, nick: w.nick, cn: String(getClass(cid).name), tickets: w.tickets, score: w.score, list: list, at: r.pk.at, ti: ti, total: total, wheel: wheel };
};
/* 추첨 전 '응모권 현황': 교사가 추첨 단추를 누르면 먼저 닉네임·장수만(0장 제외) 교사·학생 화면에 보여 줘요. 실제 추첨은 이 화면 안의 '추첨 시작'(= rwDraw)을 눌러야 해요 */
TEACHER.rwTickets = function (p) {
  tauth(p); if (RUNTIME !== 'server') fail('사탕 추첨은 교실 서버에서만 쓸 수 있어요.');
  var ex = String(p.ex || ''), def = RW_EX.filter(function (e) { return e[0] === ex; })[0]; if (!def) fail('어느 시험인지 알 수 없어요.');
  var cid = String(cidOf(p)), win = rpWindow(cid, false), pid = rwPidOf(cid), cfg = rwCfg(); if (!cfg.on[ex]) fail(def[1] + '은(는) 사탕 추첨 대상이 아니에요. (옵션 > 보상에서 켤 수 있어요)');
  if (!pid) fail('열린 자료가 없어요. 먼저 수업 자료를 열어 주세요.');
  var drawn = rwDrawn(cid, pid), old = drawn.filter(function (r) { return r.exam === ex; })[0];
  if (old && !p.redo) fail('이 자료에서 ' + def[1] + ' 추첨은 이미 했어요. 다시 뽑으려면 "다시 뽑기"를 눌러 주세요.');
  if (old) drawn = drawn.filter(function (r) { return r !== old; });   /* 다시 뽑기면 지난 당첨은 없던 것으로 세요 (rwDraw와 같게) */
  var table = rwTable(ex, rwScores(cid, win, pid), cfg, drawn).filter(function (x) { return x.tickets > 0; }), total = 0, rows = [];
  if (!table.length) fail('아직 ' + def[1] + ' 응모권이 있는 학생이 없어요.');
  table.forEach(function (x) { total += x.tickets; rows.push({ nick: x.nick, n: x.tickets }); });
  var r = liveRec(cid), ti = '응모권 현황 · ' + def[1]; r.pk = { kind: 'tk', ti: ti, rows: rows, total: total, at: now() };
  liveCastOp(cid, { op: 'pick', a: 'tk', ti: ti, rows: rows, total: total, at: r.pk.at });   /* 학생 화면에도 같은 목록이 떠요(번호 없음) */
  return { ex: ex, name: def[1], ti: ti, rows: rows, total: total, at: r.pk.at };
};
/* 수업 최종 상위 3명 공개: step 0 = 빈 시상대 열기, 그다음 rank 3 → 2 → 1 순서로 한 명씩(교사가 '다음 공개'를 누를 때마다). 아직 공개 안 한 순위는 학생에게 안 보내요 */
TEACHER.rwPodium = function (p) {
  tauth(p); if (RUNTIME !== 'server') fail('수업 최종 상위 3명 공개는 교실 서버에서만 쓸 수 있어요.');
  var cid = String(cidOf(p)), r = liveRec(cid), ti = '🏅 수업 최종 상위 3명';
  if (!Number(p.rank)) {
    var top = rwFinal(cid, rpWindow(cid, false)).slice(0, 3); if (!top.length) fail('아직 이 수업의 기록이 없어요.');
    r.pkTop = top; r.pk = { kind: 'pod', ti: ti, n: top.length, got: [], at: now() };
    liveCastOp(cid, { op: 'pick', a: 'pod', ti: ti, n: top.length, got: [], at: r.pk.at });
    return { n: top.length, ti: ti, at: r.pk.at };
  }
  if (!r.pk || r.pk.kind !== 'pod' || !r.pkTop) fail('먼저 "공개하기"를 눌러 주세요.');
  var rank = Number(p.rank), n = Number(r.pk.n), got = r.pk.got.slice();
  if (rank !== n - got.length) fail('공개 순서가 맞지 않아요. (3등 → 2등 → 1등 순서예요)');
  var w = r.pkTop[rank - 1], studs = stuRows().filter(function (x) { return String(x.cid) === String(cid); }), list = [], i;
  for (i = 0; i < 28; i++) list.push(String(studs[Math.floor(Math.random() * studs.length)].nick));
  var item = { rank: rank, nick: String(w.nick), score: w.score };
  r.pk.got = got.concat([item]); r.pk.at = now();
  liveCastOp(cid, { op: 'pick', a: 'pod', ti: ti, n: n, got: got, rank: rank, nick: item.nick, score: item.score, list: list, at: r.pk.at });
  return { rank: rank, nick: item.nick, score: item.score, no: Number(w.no), cn: String(getClass(cid).name), list: list, at: r.pk.at, left: rank - 1 };
};
/* 수업 최종 점수: 종합 랭킹과 같은 가중(단어테스트·지문테스트·퀴즈·방탈출)을 이 수업 기록만으로. 안 한 시험은 빼고 다시 나눠요. 동점은 먼저 끝낸 학생이 앞이에요 */
function rwReqNames() { var on = rwCfg().on; return RW_EX.filter(function (e) { return on[e[0]]; }).map(function (e) { return e[1]; }); }
function rwFinal(cid, win) {
  var st = S(), W = { wq: Number(st.wWord) || 0, pt: Number(st.wPass) || 0, qz: Number(st.wQuiz) || 0, es: Number(st.wEsc) || 0 }, sc = rwScores(cid, win), full = { wq: 1000, pt: 1000, qz: QUIZ_PTS + QUIZ_TIME_PTS, es: ESC_Q + ESC_T }, list = [], on = rwCfg().on;
  var need = ['wq', 'pt', 'qz'].filter(function (k) { return on[k]; });   /* 옵션 > 보상에서 '추첨 대상'으로 켠 시험만 자격·점수에 넣어요 (꺼 둔 시험은 대상에서 빠져요) */
  Object.keys(sc.ok).forEach(function (no) {
    var num = 0, den = 0, fin = 0, c = {}; ['wq', 'pt', 'qz', 'es'].forEach(function (k) { if (k !== 'es' && !on[k]) return; var a = sc[k][no]; if (!a) return; var v = Math.min(1, a.s / full[k]); c[k] = Math.round(v * 100); num += W[k] * v; den += W[k]; if (a.fin > fin) fin = a.fin; });
    if (!den || need.some(function (k) { return c[k] == null; })) return;   /* 자격: 추첨 대상으로 켠 시험의 점수가 모두 있어야 해요 (방탈출은 있으면 반영) */
    list.push({ no: Number(no), nick: String(sc.ok[no].nick), score: Math.round(num / den * 1000) / 10, c: c, fin: fin });
  });
  list.sort(function (a, b) { return b.score - a.score || a.fin - b.fin || a.no - b.no; });
  list.forEach(function (r, i) { r.rank = i + 1; }); return list;
}
TEACHER.rwFinal = function (p) {
  tauth(p); if (RUNTIME !== 'server') return { server: 0 };
  var cid = String(cidOf(p)), win = rpWindow(cid, false), list = rwFinal(cid, win);
  return { server: 1, cid: cid, cn: String(getClass(cid).name), sid: win.sid, start: win.start, top: list.slice(0, 3), list: list.slice(0, 10), n: list.length, req: rwReqNames(), now: now() };
};
/* 학생: 내 응모권 (시험별 점수·장수·다음 구간까지) */
STUDENT.rwMine = function (p) {
  var me = auth(p); if (RUNTIME !== 'server' || isHidNo(me.no)) return { server: 0 };
  var cid = String(me.cid), win = rpWindow(cid, false), pid = rwPidOf(cid), cfg = rwCfg(), sc = rwScores(cid, win, pid), drawn = rwDrawn(cid, pid), no = Number(me.no), won = drawn.filter(function (r) { return Number(r.no) === no; });
  var out = [];
  RW_EX.forEach(function (e) {
    if (!cfg.on[e[0]]) return; var a = sc[e[0]][no], mineWon = won.some(function (r) { return r.exam === e[0]; });
    var raw = a ? rwTickets(a.s, cfg.t) : 0, cap = won.some(function (r) { return r.exam !== e[0]; }), eff = cap ? Math.min(raw, 1) : raw, nx = a ? rwNext(a.s, cfg.t) : { need: cfg.t[0], tickets: 1 };
    out.push({ ex: e[0], name: e[1], score: a ? a.s : null, tickets: eff, capped: cap && raw > eff ? 1 : 0, won: mineWon ? 1 : 0, next: nx && !(cap && nx.tickets > 1) ? nx : null });
  });
  return { server: 1, t: cfg.t, ptitle: rwPTitle(pid), list: out };
};
/* 발표자(교사) 화면에서 게임을 해 볼 수 있게: 기록은 저장하지 않아요 */
TEACHER.gameState = function (p) { tauth(p); return { open: true, locked: false, best: {}, day: '' }; };
TEACHER.gameWords = function (p) { tauth(p); return { words: gamePool(cidOf(p)) }; };
TEACHER.gameSubmit = function (p) { tauth(p); var sc = Math.max(0, Math.round(Number(p.score)) || 0); return { best: sc, improved: false }; };
TEACHER.gameRank = function (p) { tauth(p); return { list: [], total: 0, mine: null }; };
STUDENT.liveGet = function (p) { var me = auth(p); return liveView(me.cid, !!p.ink); };
STUDENT.liveFollow = function (p) { var me = auth(p); if (typeof __liveFlag === 'function') { try { __liveFlag(String(me.cid), Number(me.no), p.on ? 1 : 0); } catch (e) {} } return { ok: 1 }; };
/* ===================== 메모 (교사 → 학생에게 글·필기 그림·사진·파일·링크 전달, 교실 서버 전용) =====================
 * 교사가 리모컨 '메모' 창에서 보내면 '메모' 탭에 한 줄이 생기고, 학생 화면에 팝업이 떠요. 학생은 '그 수업'(수업 시작 시각이 같은 것)의 메모만 다시 볼 수 있어요.
 * 파일은 서버 컴퓨터의 data/memo 폴더에 따로 두고(server_src.js), 이 탭에는 파일 번호·이름만 적어요. 보낸 지 1주일이 지나면 메모와 파일이 자동으로 지워져요. */
var MEMO_KEEP_MS = 7 * 86400000;
function memoLesson(cid) { return rpWindow(cid).sid; }
function memoClean(list) { return (Array.isArray(list) ? list : []).slice(0, 3); }
function memoLinkOk(u) { u = String(u || '').trim(); return u.length <= 500 && /^https?:\/\/[^\s<>"']+$/i.test(u) ? u : ''; }
function memoFiles(r) { try { var f = JSON.parse(String(r.files || '[]')); return Array.isArray(f) ? f : []; } catch (e) { return []; } }
function memoLinks(r) { try { var f = JSON.parse(String(r.links || '[]')); return Array.isArray(f) ? f : []; } catch (e) { return []; } }
function memoView(r) { return { id: String(r.id), at: Number(r.at) || 0, text: String(r.text || ''), files: memoFiles(r), links: memoLinks(r), full: Number(r.full) ? 1 : 0 }; }   /* full=1: 학생 화면 전체에 글만 크게 */
function memoAll(cid) { var t = now(); return rows('메모').filter(function (r) { return String(r.cid) === String(cid) && t - Number(r.at) < MEMO_KEEP_MS; }).sort(function (a, b) { return Number(b.at) - Number(a.at) || Number(b._r) - Number(a._r); }); }   /* 같은 시각이면 나중에 저장된 것이 위 */
function memoInfo(cid) {   /* 학생 화면 신호: 지금 수업의 메모 개수와 가장 새 메모 번호 */
  if (RUNTIME !== 'server') return { n: 0, last: '' };
  var sid = memoLesson(cid), l = memoAll(cid).filter(function (r) { return String(r.sid) === sid; });
  return { n: l.length, last: l.length ? String(l[0].id) : '' };
}
TEACHER.memoAuth = function (p) { tauth(p); if (RUNTIME !== 'server') fail('메모는 교실 서버에서만 쓸 수 있어요.'); return { ok: 1 }; };
TEACHER.memoSend = function (p) {
  tauth(p); if (RUNTIME !== 'server') fail('메모는 교실 서버에서만 쓸 수 있어요.');
  var cid = cidOf(p), text = String(p.text == null ? '' : p.text).replace(/\r\n/g, '\n').slice(0, 3000), files = [], links = [];
  memoClean(p.files).forEach(function (f) {
    var m = typeof __memoFile === 'function' ? __memoFile(String(f && f.id || '')) : null;
    if (!m) fail('올린 파일을 찾을 수 없어요. 파일을 다시 올려 주세요.');
    files.push({ id: String(m.id), name: String(m.name), type: String(m.type), size: Number(m.size) || 0, img: m.img ? 1 : 0 });
  });
  memoClean(p.links).forEach(function (u) { var k = memoLinkOk(u); if (!k) fail('링크 주소가 올바르지 않아요. http:// 나 https:// 로 시작해야 해요.'); links.push(k); });
  if (!text.trim() && !files.length && !links.length) fail('보낼 내용이 없어요.');
  var id = 'm' + now().toString(36) + Math.floor(Math.random() * 1296).toString(36), t = now();
  putRow('메모', { id: id, cid: String(cid), sid: memoLesson(cid), at: t, text: text, files: JSON.stringify(files), links: JSON.stringify(links), full: p.full && text.trim() ? 1 : 0 });
  var info = memoInfo(cid); liveCastOp(cid, { op: 'memo', id: id, n: info.n, last: info.last });
  return { id: id, n: info.n };
};
TEACHER.memoList = function (p) {
  tauth(p); if (RUNTIME !== 'server') return { list: [] };
  var cid = cidOf(p), sid = memoLesson(cid);
  return { list: memoAll(cid).slice(0, 60).map(function (r) { var v = memoView(r); v.cur = String(r.sid) === sid ? 1 : 0; return v; }) };
};
TEACHER.memoDel = function (p) {
  tauth(p); var cid = cidOf(p), id = String(p.id || ''), hit = rows('메모').filter(function (r) { return String(r.cid) === String(cid) && String(r.id) === id; })[0];
  if (hit) delRow('메모', hit._r);
  var info = memoInfo(cid); liveCast(cid); return { ok: 1, n: info.n };
};
STUDENT.memoGet = function (p) {
  var me = auth(p); if (RUNTIME !== 'server') return { list: [], last: '' };
  var sid = memoLesson(me.cid), l = memoAll(me.cid).filter(function (r) { return String(r.sid) === sid; }).slice(0, 40);
  return { list: l.map(memoView), last: l.length ? String(l[0].id) : '' };
};
STUDENT.memoFileOk = function (p) {   /* 서버가 파일을 내려 주기 전에 '내 반 메모에 들어 있는 파일인지' 확인해요 */
  var me = auth(p), id = String(p.id || ''), hit = null;
  if (RUNTIME !== 'server') fail('없는 파일이에요.');
  memoAll(me.cid).forEach(function (r) { memoFiles(r).forEach(function (f) { if (String(f.id) === id) hit = f; }); });
  if (!hit) fail('없는 파일이에요.');
  return { id: id };
};
/* 1주일이 지난 메모를 지우고, 아직 메모에 쓰이는 파일 번호 목록을 돌려줘요(서버 프로그램이 그 밖의 오래된 파일을 지워요) */
function memoPurge() {
  var t = now(), keep = [];
  rows('메모').sort(function (a, b) { return b._r - a._r; }).forEach(function (r) {
    if (t - Number(r.at) >= MEMO_KEEP_MS) delRow('메모', r._r); else memoFiles(r).forEach(function (f) { keep.push(String(f.id)); });
  });
  return keep;
}
/* 활동 단계에서 해석·영작 연습을 저장했다고 알려요 (선생님 화면의 "저장 n/N명") */
STUDENT.liveDone = function (p) { var me = auth(p), r = liveRec(me.cid); if (RUNTIME === 'server' && Number(p.ph) === r.ph && livePhaseNow(r) === 'activity') r.done[Number(me.no)] = 1; return { ok: 1 }; };
/* 아직 대기실에 안 들어온 학생을 포함해 반 전체를 대기실로 불러요 (학생 화면은 몇 초 안에 신호를 받고 스스로 입장해요) */
TEACHER.escGate = function (p) {
  tauth(p); var c = getClass(cidOf(p)); setSetting('eo_' + c.id, p.open ? String(c.lobbyId) : ''); cdel('lobby:' + c.id); return TEACHER.state(p);
};
/* 대기실로 모두 부르기 전에: 학생이 지금 '다른' 대기실(방탈출 <-> 단어/지문배틀)에 있는지 알려 줘요. target = 'esc'(방탈출로 부를 때) | 'bt'(배틀로 부를 때) */
function lobbyOtherOf(cid, target) {
  var out = { other: '', n: 0, nicks: [], nos: [] }, c = getClass(cid);
  if (target === 'esc') {
    var bt = (typeof BT_ST !== 'undefined') ? BT_ST[String(cid)] : null;
    if (bt && bt.phase === 'lobby') { btList(bt).forEach(function (pl) { if (isHidNo(pl.no) || pl.bot || Number(pl.no) >= 101) return; out.nos.push(Number(pl.no)); out.nicks.push(String(pl.nick || '')); }); out.other = bt.cfg && bt.cfg.src === 'pass' ? '지문배틀' : '단어배틀'; }
  } else if (target === 'bt') {
    try {
      if (c.activePid && escPhase(c) === 'lobby') { var lid = c.lobbyId; rows('방탈출').forEach(function (r) { if (Number(r.lid) === Number(lid) && String(r.cid) === String(c.id) && !r.state && !isHidNo(r.no) && lobbyHere(r.lid, r.no)) { out.nos.push(Number(r.no)); out.nicks.push(String(nickOfNo(c.id, r.no) || '')); } }); out.other = '방탈출'; }
    } catch (e) {}
  }
  out.n = out.nos.length; if (!out.n) out.other = ''; out.nicks = out.nicks.slice(0, 12); return out;
}
function nickOfNo(cid, no) { var r = stuRows().filter(function (x) { return String(x.cid) === String(cid) && Number(x.no) === Number(no); })[0]; return r ? r.nick : ''; }
TEACHER.lobbyOther = function (p) { tauth(p); var o = lobbyOtherOf(cidOf(p), String(p.target)); return { other: o.other, n: o.n, nicks: o.nicks }; };
/* 확인을 받은 뒤: 다른 대기실에 있던 학생을 그쪽에서 빼 줘요 */
function lobbyTakeOver(p, target) {
  var cid = String(cidOf(p)), o = lobbyOtherOf(cid, target); if (!o.n) return;
  if (target === 'esc') { var bt = BT_ST[cid]; if (bt && bt.phase === 'lobby') o.nos.forEach(function (n) { delete bt.players[n]; }); }
  else if (target === 'bt') { TEACHER.escKick(Object.assign({}, p, { all: 1 })); }
}
TEACHER.escForce = function (p) {
  tauth(p); var c = getClass(cidOf(p)); if (!c.activePid) fail('이 반에는 열린 자료가 없어요.'); if (escPhase(c) !== 'lobby') fail('대기실이 열려 있을 때만 쓸 수 있어요.');
  if (p.takeOver) lobbyTakeOver(p, 'esc');
  setSetting('fe_' + c.id, now()); setSetting('eo_' + c.id, String(c.lobbyId));
  /* 어떤 모드였든 대기실로 입장시키는 순간 학생주도 모드가 돼요 (잠금이 학생의 입장을 막지 않게) */
  setSetting('lv_' + c.id, 'off'); var lr = liveRec(c.id); lr.phase = 'explain'; lr.until = 0; lr.ex = 0; lr.seq = Math.max((Number(lr.seq) || 0) + 1, now()); liveCast(c.id);
  return TEACHER.state(p);
};
/* 대기실에 있는 학생을 내보내요 (p.no 한 명, 또는 p.all 전체). 대기실이 열려 있을 때만 가능하고, 학생 화면은 몇 초 안에 신호를 받고 홈으로 나가요. 다시 들어오는 건 자유예요. */
TEACHER.escKick = function (p) {
  tauth(p); var c = getClass(cidOf(p)); if (escPhase(c) !== 'lobby') fail('대기실이 열려 있을 때만 내보낼 수 있어요.');
  var lid = c.lobbyId, one = p.all ? 0 : Number(p.no); if (!p.all && !one) fail('내보낼 학생을 골라 주세요.');
  var list = rows('방탈출').filter(function (r) { return Number(r.lid) === Number(lid) && String(r.cid) === String(c.id) && !r.state && (p.all || Number(r.no) === one); });
  var rec = tmRead(c.id), tmChanged = false;
  list.forEach(function (r) {
    var no = Number(r.no); cput('kk:' + lid + ':' + no, now(), 600); cdel('lp:' + lid + ':' + no); escForget(lid, no);
    if (!rec.fz && rec.a[no]) { delete rec.a[no]; tmChanged = true; }
  });
  if (list.length) { var gone = {}; list.forEach(function (r) { gone[Number(r.no)] = 1; }); delWhere('방탈출', function (r) { return Number(r.lid) === Number(lid) && String(r.cid) === String(c.id) && !r.state && gone[Number(r.no)]; }); }
  if (list.length) { if (tmChanged) tmWrite(c.id, rec); cdel('lobby:' + c.id); }
  return TEACHER.state(p);
};
/* ---------- 오늘의 질문 (수업 시작 때 던지는 질문, 학생 답은 반 안에서 함께 봐요) ---------- */
var DQ_MAX_IMG = 135000, DQ_PART = 45000;
function dqText(v) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim(); }
function dqYtId(link) {
  var t = String(link || '').trim(), m;
  if (/^[A-Za-z0-9_-]{11}$/.test(t)) return t;
  m = t.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
  return m ? m[1] : '';
}
/* ---------- 즉석질문: 반마다 따로 저장해요 (자료에 붙은 사전제작질문은 다른 선생님과 공유되지만, 즉석질문은 이 반에만 적용돼요) ----------
 * 설정 dqx_<반> = { mode: 'pre'(사전제작) | 'live'(즉석), cur: 지금 쓰는 즉석질문 번호, list: [{id, at}] }
 * 즉석질문 하나는 번호(qx-반-시각)를 '지문 번호' 자리에 넣어 사전제작질문과 같은 틀(질문 글·그림/영상·학생 답·마감)로 저장해요. */
function dqxRec(cid) { var r = J(setting('dqx_' + cid), null); if (!r || typeof r !== 'object') r = {}; return { mode: r.mode === 'live' ? 'live' : 'pre', cur: String(r.cur || ''), list: Array.isArray(r.list) ? r.list : [] }; }
function dqxSave(cid, rec) { setSetting('dqx_' + cid, JSON.stringify(rec)); }
function dqKey(cid, pid) { var r = dqxRec(cid); return r.mode === 'live' && r.cur ? r.cur : String(pid || ''); }
function dqCfgRow(pid) { return rows('오늘의질문설정').filter(function (r) { return String(r.pid) === String(pid); })[0] || null; }
/* 질문 글과 그림/영상 정보. 설정이 없으면 자료에 적힌 question과 기본 그림을 써요 */
function dqInfo(pid, withImg) {
  var pass = loadPassage(String(pid || '')), cfg = pid ? dqCfgRow(pid) : null;
  var q = cfg ? dqText(cfg.q) : dqText(pass && pass.question), kind = cfg ? (String(cfg.kind) || 'none') : 'def', media = { kind: kind };
  if (kind === 'url' || kind === 'yt') media.ref = String(cfg.ref || '');
  if (kind === 'img') { var data = String(cfg.d1 || '') + String(cfg.d2 || '') + String(cfg.d3 || ''); if (data) { media.has = true; if (withImg) media.src = data; } else media.kind = 'none'; }
  return { q: q, media: media, own: !!cfg };
}
function dqAnswers(cid, pid) { return rows('오늘의질문').filter(function (r) { return String(r.cid) === String(cid) && String(r.pid) === String(pid); }); }
/* ---------- 화면 이탈 기록: 학생이 다른 창·탭으로 나가거나 전체 화면을 벗어난 횟수와 시간 (하루 단위) ---------- */
function leaveRow(cid, no, day) { return findRowBy('이탈기록', 3, function (v) { return String(v[0]) === String(cid) && Number(v[1]) === Number(no) && String(v[2]) === day; }); }
/* 교사 화면의 덤이라서, 여기서 문제가 생겨도 교사 화면 전체가 멈추지 않게 해요 */
function leaveMap(cid) { var m = {}; try { var day = gameDay(); rows('이탈기록').forEach(function (r) { if (String(r.cid) === String(cid) && String(r.day) === day) m[Number(r.no)] = { n: Number(r.n) || 0, ms: Number(r.ms) || 0 }; }); } catch (e) {} return m; }
STUDENT.leave = function (p) {
  var me = auth(p), day = gameDay(), ms = Math.max(0, Math.min(3600000, Math.round(Number(p.ms) || 0))), row = leaveRow(me.cid, me.no, day);
  if (row) { row.n = (Number(row.n) || 0) + 1; row.ms = (Number(row.ms) || 0) + ms; row.at = now(); putRow('이탈기록', row); }
  else putRow('이탈기록', { cid: me.cid, no: me.no, day: day, n: 1, ms: ms, at: now() });
  return { ok: true };
};
/* 욕설 가리기: 저장할 때 ***로 바꾸고, 예전에 저장된 답도 보여 줄 때 같이 가려요 (워드 클라우드에는 *** 가 낱말로 안 들어가요) */
var BAD_WORDS = ['시발', '씨발', '씨팔', '시팔', '쉬발', '씨바', '시바', '병신', '븅신', '지랄', '좆', '존나', '졸라게', '개새끼', '개세끼', '쌍놈', '쌍년', '미친놈', '미친년', '미친새끼', '꺼져', '닥쳐', '느금마', '니미', '애미', '창녀', '썅', '염병', '엿먹', 'ㅅㅂ', 'ㅆㅂ', 'ㅂㅅ', 'ㅈㄹ', 'ㅅㅍ', 'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'pussy', 'cunt', 'nigger', 'slut', 'whore'];
var BAD_RE = new RegExp(BAD_WORDS.map(function (w) { return Array.from(w).map(function (ch) { return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('[\\s._*~\\-]{0,2}'); }).join('|'), 'giu');
function dqClean(t) { return String(t || '').replace(BAD_RE, '***'); }
function dqDeadline(cid, pid) { return Number(setting('dqd_' + cid + ':' + pid)) || 0; }
STUDENT.dqGet = function (p) {
  var me = auth(p), pid = getClass(me.cid).activePid; if (!pid) return { q: '' };
  var key = dqKey(me.cid, pid), info = dqInfo(key, true); if (!info.q) return { pid: pid, key: key, q: '' };
  var mine = dqAnswers(me.cid, key).filter(function (r) { return Number(r.no) === Number(me.no); })[0];
  return { pid: pid, key: key, q: info.q, media: info.media, mine: mine ? dqClean(mine.text) : '', deadline: dqDeadline(me.cid, key), now: now() };
};
STUDENT.dqSave = function (p) {
  var me = auth(p), pid0 = getClass(me.cid).activePid; if (!pid0) fail('아직 선생님이 오늘의 자료를 열지 않았어요.');
  var pid = dqKey(me.cid, pid0);   /* 사전제작질문이면 자료 번호, 즉석질문이면 즉석질문 번호 */
  if (!dqInfo(pid).q) fail('오늘은 질문이 없어요.');
  var dl = dqDeadline(me.cid, pid); if (dl && now() > dl) fail('답변 시간이 끝났어요. 이제는 저장할 수 없어요.');
  var text0 = dqText(p.text), text = dqClean(text0); if (!text0) fail('답을 써 주세요.'); if (Array.from(text0).length > 100) fail('답은 100글자 이하로 써 주세요.');
  var row = dqAnswers(me.cid, pid).filter(function (r) { return Number(r.no) === Number(me.no); })[0];
  if (row) { row.text = text; row.at = now(); putRow('오늘의질문', row); } else putRow('오늘의질문', { cid: me.cid, pid: pid, no: me.no, text: text, at: now() });
  cdel('dq:' + me.cid + ':' + pid); return { mine: text, filtered: text !== text0 };
};
STUDENT.dqCloud = function (p) {
  var me = auth(p), pid0 = getClass(me.cid).activePid; if (!pid0) fail('아직 선생님이 오늘의 자료를 열지 않았어요.');
  var pid = dqKey(me.cid, pid0);
  var all = cget('dq:' + me.cid + ':' + pid);
  if (!all) { all = dqAnswers(me.cid, pid).map(function (r) { return { no: Number(r.no), t: dqClean(r.text) }; }); cput('dq:' + me.cid + ':' + pid, all, 5); }
  var dl0 = dqDeadline(me.cid, pid), over = dl0 && now() > dl0;
  if (!over && !all.some(function (x) { return x.no === Number(me.no); })) fail('먼저 내 답을 저장해 주세요.');
  return { q: dqInfo(pid).q, answers: all.map(function (x) { return x.t; }), n: all.length };
};
TEACHER.dqState = function (p) {
  tauth(p); var cid = cidOf(p), c = getClass(cid); if (!c.activePid) return { on: false, msg: '이 반에는 열린 자료가 없어요. "오늘 수업 설정"에서 자료를 열어 주세요.' };
  var pass = loadPassage(c.activePid); if (!pass) return { on: false, msg: '열려 있는 자료를 찾을 수 없어요.' };
  var rec = dqxRec(cid), pubKey = dqKey(cid, c.activePid), pubMode = rec.mode === 'live' && rec.cur ? 'live' : 'pre';
  /* 보는 질문: 기본은 지금 학생에게 게시 중인 질문. 'pre' 사전제작 · 'live' 현재 즉석 · 즉석질문 번호 */
  var view = String(p.view || ''), vkey, vmode;
  if (view === 'pre') { vkey = String(c.activePid); vmode = 'pre'; }
  else if (view === 'live') { vkey = rec.cur; vmode = 'live'; }
  else if (view && rec.list.some(function (x) { return x.id === view; })) { vkey = view; vmode = 'live'; }
  else { vkey = pubKey; vmode = pubMode; }
  var info = vkey ? dqInfo(vkey, true) : { q: '', media: { kind: 'none' }, own: false }, nicks = {}, total = 0;
  var online = 0;   /* 지금 들어와 있는 학생(30초 안에 소식이 있었던 사람) — 99번·가상은 stuRows가 이미 뺌 */
  stuRows().filter(function (r) { return String(r.cid) === String(cid); }).forEach(function (r) { nicks[Number(r.no)] = String(r.nick); total++; if (presenceOf(r)) online++; });
  var ans = vkey ? dqAnswers(cid, vkey).map(function (r) { return { no: Number(r.no), nick: nicks[Number(r.no)] || (r.no + '번'), text: dqClean(r.text), at: Number(r.at) || 0 }; }).sort(function (a, b) { return a.no - b.no; }) : [];
  var past = rec.list.map(function (x) { var i = dqInfo(x.id); return { id: x.id, at: Number(x.at) || 0, q: i.q, n: dqAnswers(cid, x.id).length, cur: x.id === rec.cur }; }).filter(function (x) { return x.q; });
  return { on: true, cid: cid, pid: String(c.activePid), key: vkey, mode: pubMode, view: vmode, viewId: vkey, canOp: vkey === pubKey, title: String(pass.title || ''), label: pLabel(pass._num, pass.title), q: info.q, passageQ: dqText(pass.question), own: info.own, media: info.media, total: total, online: online, answers: ans, deadline: vkey ? dqDeadline(cid, vkey) : 0, now: now(), live: { cur: rec.cur, list: past.slice(-20) } };
};
TEACHER.dqDeadline = function (p) {
  tauth(p); var c = getClass(cidOf(p)); if (!c.activePid) fail('이 반에는 열린 자료가 없어요.'); var k = 'dqd_' + c.id + ':' + dqKey(c.id, c.activePid);   /* 지금 게시 중인 질문에만 적용 */
  if (p.clear) setSetting(k, ''); else if (p.now) setSetting(k, String(now() - 1)); else { var m = Math.round(Number(p.minutes)); if (!(m >= 1 && m <= 180)) fail('시간은 1~180분 사이로 정해 주세요.'); setSetting(k, String(now() + m * 60000)); }
  return TEACHER.dqState(p);
};
/* 지문 하나의 질문·그림 정보 (반과 상관없이 지문별로 고르는 편집용) */
function dqPassInfo(pid) {
  var pass = loadPassage(String(pid || '')); if (!pass) fail('자료를 찾을 수 없어요.');
  var info = dqInfo(pid, true); return { pid: String(pid), title: String(pass.title || ''), label: pLabel(pass._num, pass.title), q: info.q, passageQ: dqText(pass.question), own: info.own, media: info.media };
}
TEACHER.dqGetPass = function (p) { tauth(p); return dqPassInfo(p.pid); };
TEACHER.dqConfig = function (p) {
  tauth(p); var pid = String(p.pid || ''); if (!pid) { var cid0 = cidOf(p); pid = getClass(cid0).activePid || ''; } if (!pid) fail('질문을 넣을 지문을 골라 주세요.');
  if (!loadPassage(pid)) fail('자료를 찾을 수 없어요.');
  dqConfigWrite(pid, p); return dqPassInfo(pid);
};
function dqConfigWrite(pid, p) {
  var q = dqText(p.q); if (Array.from(q).length > 200) fail('질문은 200글자 이하로 써 주세요.');
  var kind = String(p.kind || 'none'), ref = '', data = '';
  if (['def', 'none', 'img', 'url', 'yt'].indexOf(kind) < 0) fail('그림 종류를 다시 골라 주세요.');
  if (kind === 'url') { ref = String(p.ref || '').trim(); if (!/^https:\/\/[^\s"'<>]+$/i.test(ref)) fail('이미지 주소는 https:// 로 시작하는 주소여야 해요.'); if (ref.length > 1500) fail('이미지 주소가 너무 길어요.'); }
  if (kind === 'yt') { ref = dqYtId(p.ref); if (!ref) fail('유튜브 링크를 읽을 수 없어요. 주소 전체를 붙여 넣어 주세요. (예: https://youtu.be/…)'); }
  if (kind === 'img') {
    if (p.data) { data = String(p.data); if (!/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(data)) fail('이미지 파일 형식을 읽을 수 없어요. (jpg, png, webp, gif)'); if (data.length > DQ_MAX_IMG) fail('이미지가 너무 커요. 더 작은 사진을 올려 주세요.'); }
    else { var old = dqCfgRow(pid); if (!old || String(old.kind) !== 'img' || !old.d1) fail('올릴 이미지를 골라 주세요.'); data = String(old.d1) + String(old.d2 || '') + String(old.d3 || ''); }
  }
  var row = dqCfgRow(pid) || { pid: pid };
  row.q = q; row.kind = kind; row.ref = ref; row.d1 = data.slice(0, DQ_PART); row.d2 = data.slice(DQ_PART, DQ_PART * 2); row.d3 = data.slice(DQ_PART * 2, DQ_PART * 3);
  putRow('오늘의질문설정', row);
}
/* 즉석질문 보기 (질문 글·그림/영상·지금 게시 중인 방식) */
function dqLiveInfo(cid) {
  var rec = dqxRec(cid), info = rec.cur ? dqInfo(rec.cur, true) : { q: '', media: { kind: 'def' }, own: false };
  return { pid: 'live:' + cid + ':' + rec.cur, cid: String(cid), label: '즉석질문', title: '즉석질문', q: info.q, passageQ: '', own: true, media: info.media, mode: rec.mode, cur: rec.cur, n: rec.cur ? dqAnswers(cid, rec.cur).length : 0 };
}
TEACHER.dqLiveGet = function (p) { tauth(p); return dqLiveInfo(cidOf(p)); };
function dqxNew(cid, rec) {
  var id = 'qx-' + cid + '-' + now().toString(36); rec.cur = id; rec.list.push({ id: id, at: now() });
  while (rec.list.length > 20) { var old = rec.list.shift(); if (old.id === rec.cur) continue; delWhere('오늘의질문', function (r) { return String(r.pid) === old.id; }); delWhere('오늘의질문설정', function (r) { return String(r.pid) === old.id; }); }
}
/* 즉석질문 저장: 지금 쓰는 즉석질문을 고쳐요 (없으면 새로 만들어요) */
TEACHER.dqLiveConfig = function (p) {
  tauth(p); var cid = cidOf(p), rec = dqxRec(cid), q = dqText(p.q);
  if (rec.mode === 'live' && rec.cur && !q) fail('학생에게 게시 중인 즉석질문은 비울 수 없어요. 먼저 사전제작질문으로 되돌려 주세요.');
  if (!rec.cur) dqxNew(cid, rec);
  dqConfigWrite(rec.cur, p); dqxSave(cid, rec); cdel('dq:' + cid + ':' + rec.cur); return dqLiveInfo(cid);
};
/* 새 즉석질문 시작: 이전 즉석질문과 그 답은 남겨 두고 빈 질문으로 시작해요 */
TEACHER.dqLiveNew = function (p) {
  tauth(p); var cid = cidOf(p), rec = dqxRec(cid);
  if (rec.mode === 'live') fail('학생에게 게시 중이에요. 먼저 사전제작질문으로 되돌린 뒤 새 질문을 만들어 주세요.');
  dqxNew(cid, rec); dqxSave(cid, rec); return dqLiveInfo(cid);
};
/* 이 반 홈화면에 게시: 사전제작질문('pre') 또는 즉석질문('live') */
TEACHER.dqPublish = function (p) {
  tauth(p); var cid = cidOf(p), rec = dqxRec(cid), m = String(p.mode);
  if (m !== 'pre' && m !== 'live') fail('게시할 질문을 골라 주세요.');
  if (m === 'live' && !(rec.cur && dqInfo(rec.cur).q)) fail('즉석질문을 먼저 써서 저장해 주세요.');
  rec.mode = m; dqxSave(cid, rec); return dqLiveInfo(cid);
};
TEACHER.dqInfo = function (p) {
  tauth(p); var pid = String(p.pid || ''), i = dqInfo(pid, true);
  /* 선생님 수업 화면 홈에도 학생과 같은 마감 시간을 보여 주려고, 반이 정해지면 그 반의 마감 시각을 함께 줘요 */
  if (p.cid) { var key = dqKey(String(p.cid), pid), i2 = key === pid ? i : dqInfo(key, true), o = {}; Object.keys(i2 || {}).forEach(function (k) { o[k] = i2[k]; }); o.key = key; o.deadline = dqDeadline(String(p.cid), key); o.now = now(); return o; }
  return i;
};
TEACHER.dqDelete = function (p) {
  tauth(p); var cid = cidOf(p), pid0 = getClass(cid).activePid; if (!pid0) fail('이 반에는 열린 자료가 없어요.'); var pid = dqKey(cid, pid0);   /* 지금 게시 중인 질문의 답만 */
  delWhere('오늘의질문', function (r) { return String(r.cid) === String(cid) && String(r.pid) === String(pid) && (p.all || Number(r.no) === Number(p.no)); });
  cdel('dq:' + cid + ':' + pid); return TEACHER.dqState(p);
};
/* 부적절한 닉네임을 교사가 직접 바꿔 줘요 (규칙은 학생이 바꿀 때와 같아요: 2~10글자, 모든 반에서 하나뿐) */
TEACHER.nickSet = function (p) {
  tauth(p); var cid = cidOf(p), no = Number(p.no), row = rows('학생').filter(function (r) { return String(r.cid) === String(cid) && Number(r.no) === no; })[0];
  if (!row) fail('학생을 찾을 수 없어요.');
  var prob = nickProblem(cid, p.nick, no); if (prob) fail(prob);
  var nick = nickShow(p.nick); row.nick = nick; row.nickKey = nickKey(nick); row.lastSeen = now(); putRow('학생', row);
  cdel('au:' + no + ':' + String(row.token)); cdel('lobby:' + cid); cdel('rvagg'); Object.keys(GAMES).forEach(function (g) { cdel('gr:' + g); });
  return TEACHER.state(p);
};
/* 반 닉네임 초기화: 이 반 학생 모두의 닉네임을 "반이름+번호+번"(예: 1반3번)으로 되돌려요. 모든 반에서 겹치지 않게 맞추고, 학생은 내 정보에서 다시 바꿀 수 있어요 */
TEACHER.nickResetAll = function (p) {
  tauth(p); var cid = cidOf(p), cl = getClass(cid), all = stuRows(), mine = all.filter(function (r) { return String(r.cid) === String(cid); }).sort(function (a, b) { return Number(a.no) - Number(b.no); });
  if (!mine.length) fail('이 반에는 입장한 학생이 없어요.');
  var used = {}; all.forEach(function (r) { if (String(r.cid) !== String(cid)) used[String(r.nickKey)] = 1; });
  var base = String(cl.name || '').replace(/\s+/g, ''); if (Array.from(base).length > 5) base = '';
  mine.forEach(function (r) {
    var stem = (base || '학생') + Number(r.no) + '번', nick = stem, i = 2;
    while (used[nickKey(nick)] || Array.from(nick).length > 10) { nick = (base || '학생') + Number(r.no) + '번' + i; if (Array.from(nick).length > 10) nick = '학생' + Number(r.no) + '번' + i; i++; if (i > 99) break; }
    used[nickKey(nick)] = 1; r.nick = nick; r.nickKey = nickKey(nick); putRow('학생', r);
    cdel('au:' + r.no + ':' + String(r.token));
  });
  cdel('lobby:' + cid); cdel('rvagg'); Object.keys(GAMES).forEach(function (g) { cdel('gr:' + g); });
  return TEACHER.state(p);
};
TEACHER.escReset = function (p) { tauth(p); newLobby(getClass(cidOf(p))); return TEACHER.state(p); };
TEACHER.grantRetry = function (p) {
  tauth(p); var c = getClass(cidOf(p)), row = rows('진행').filter(function (r) { return String(r.pid) === c.activePid && String(r.cid) === c.id && Number(r.no) === Number(p.no); })[0];
  if (row) { row.attempts = Math.max(0, (Number(row.attempts) || 0) - 1); var run = J(row.quizRun, null); if (run && !run.done) { run.done = true; row.quizRun = JSON.stringify(run); } putRow('진행', row); }
  return TEACHER.state(p);
};
TEACHER.pwReset = function (p) {
  tauth(p); var cid = cidOf(p), no = Number(p.no), row = rows('학생').filter(function (r) { return String(r.cid) === cid && Number(r.no) === no; })[0]; if (!row) fail('학생을 찾을 수 없어요.');
  cdel('au:' + no + ':' + String(row.token)); row.pw = ''; row.token = rnd(16); putRow('학생', row); cdel('pwf:' + cid + ':' + no); /* 새 입장권으로 바꿔서 지금 들어와 있던 기기는 다시 입장하게 해요 */
  return TEACHER.state(p);
};
/* 닉네임이 겹치는 학생들 중 먼저 들어온 한 명만 두고, 나머지는 뒤에 숫자를 붙여 하나뿐인 닉네임으로 바꿔요 (학생은 "내 정보"에서 다시 바꿀 수 있어요) */
TEACHER.nickDedupe = function (p) {
  tauth(p); var all = stuRows(), used = {}, groups = {}, changed = 0;
  all.forEach(function (r) { var k = nickKey(r.nick); (groups[k] = groups[k] || []).push(r); });
  Object.keys(groups).forEach(function (k) { used[k] = 1; });
  Object.keys(groups).forEach(function (k) {
    var g = groups[k]; if (g.length < 2) return;
    g.sort(function (a, b) { return (Number(a.joinedAt) || 0) - (Number(b.joinedAt) || 0) || String(a.cid).localeCompare(String(b.cid)) || Number(a.no) - Number(b.no); });
    g.slice(1).forEach(function (r) {
      var base = Array.from(nickShow(r.nick)), n = 2, cand, ck;
      do { var suf = String(n++); cand = base.slice(0, Math.max(1, 10 - suf.length)).join('') + suf; ck = nickKey(cand); } while (used[ck] && n < 500);
      used[ck] = 1; r.nick = cand; r.nickKey = ck; putRow('학생', r); cdel('au:' + Number(r.no) + ':' + String(r.token)); changed++;
    });
  });
  var out = TEACHER.state(p); out.nickFixed = changed; return out;
};
/* ---------- 기록 지우기 (보존·삭제): 학생 한 명 / 반 전체. 번호(no)와 반(cid) 칸이 있는 모든 탭에서 지워요 ---------- */
function studentTabs() { return Object.keys(TABS).filter(function (n) { return TABS[n].indexOf('cid') >= 0 && TABS[n].indexOf('no') >= 0; }); }
function eraseWhere(cid, noList) {
  var out = { rows: 0 }, want = noList ? noList.map(Number) : null;
  rows('학생').filter(function (r) { return String(r.cid) === cid && (!want || want.indexOf(Number(r.no)) >= 0); }).forEach(function (r) { cdel('au:' + Number(r.no) + ':' + String(r.token)); });
  rows('방탈출').filter(function (r) { return String(r.cid) === cid && (!want || want.indexOf(Number(r.no)) >= 0); }).forEach(function (r) { escForget(r.lid, r.no); });
  studentTabs().forEach(function (n) {
    var pred = function (r) { return String(r.cid) === cid && (!want || want.indexOf(Number(r.no)) >= 0); }, c = 0;
    delWhere(n, function (r) { var m = pred(r); if (m) c++; return m; }); out.rows += c;
  });
  if (!want) ['수업회차', '배틀흐름'].forEach(function (n) { delWhere(n, function (r) { return String(r.cid) === cid; }); });   /* 반 전체를 지울 때는 반 단위 기록(수업 회차·배틀 점수 흐름)도 */
  /* 메모리에만 있는 기록(체류·접속·단어배틀)도 지워요 */
  try { Object.keys(DW).forEach(function (dk) { var R = DW[dk]; if (R && (dk === cid || dk.indexOf(cid + '#') === 0)) Object.keys(R.m).forEach(function (k) { if (!want || want.indexOf(Number(k)) >= 0) delete R.m[k]; }); }); } catch (e) {}
  try { var bt = BT_ST[cid]; if (bt) Object.keys(bt.players).forEach(function (k) { if (!want || want.indexOf(Number(k)) >= 0) delete bt.players[k]; }); } catch (e) {}
  ['rvagg', 'ov'].forEach(function (k) { cdel(k); }); cdel('btav:' + cid);
  return out;
}
TEACHER.removeStudent = function (p) {
  tauth(p); var no = Number(p.no), cid = cidOf(p);
  eraseWhere(cid, [no]);
  return TEACHER.state(p);
};
/* 학기 말 정리: 이 반 학생 전체의 기록을 지워요 (반 이름·PIN·지문 자료는 그대로). 실수 방지로 반 이름을 똑같이 써야 해요 */
TEACHER.classWipe = function (p) {
  tauth(p); var cid = cidOf(p), c = getClass(cid);
  if (String(p.confirm || '').trim() !== String(c.name).trim()) fail('확인을 위해 반 이름("' + c.name + '")을 똑같이 입력해 주세요.');
  var o = eraseWhere(cid, null);
  return { ok: true, rows: o.rows, state: TEACHER.state(p) };
};
/* ---------- 학생 고유 번호(uid): 반·번호가 해마다 바뀌어도 분석·이월에서 같은 학생을 가리키는 값. 처음 입장한 시각으로 만들어서 시트 칸을 늘리지 않아도 돼요 ---------- */
function uidOf(cid, no, joinedAt) {
  var t = 'uid|' + cid + '|' + Number(no) + '|' + String(joinedAt);
  if (typeof Utilities !== 'undefined' && Utilities.computeDigest) { var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8); return 'u' + d.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('').slice(0, 10); }
  return 'u' + hashSeed(t).toString(16) + hashSeed(t + '#').toString(16).slice(0, 4);
}
/* 명단 내보내기용: uid ↔ 반·번호·닉네임 연결표. 99번(테스트)은 빼요. 이 표는 선생님 컴퓨터의 비공개 폴더에만 두세요 */
TEACHER.roster = function (p) {
  tauth(p); var names = {}; classes().forEach(function (c) { names[c.id] = c.name; });
  var list = stuRows().filter(function (r) { return !p.cid || String(r.cid) === String(p.cid); }).map(function (r) { return { uid: uidOf(r.cid, r.no, r.joinedAt), cid: String(r.cid), className: names[String(r.cid)] || '', no: Number(r.no), nick: String(r.nick || '') }; });
  list.sort(function (a, b) { return a.className < b.className ? -1 : a.className > b.className ? 1 : a.no - b.no; });
  return { list: list, note: '이 표에는 반·번호가 들어 있어요. 학생 정보이므로 "비공개" 폴더에만 보관하세요.' };
};

/* ---------- 모든 요청의 입구 ---------- */
/* ---------- 단어 게임 (기다리는 시간에 하는 놀이: 반별 오늘 랭킹, 최고 기록만 남겨요) ---------- */
var GAMES = { rain: 6000, spell: 6000, match: 1000, rush: 4000 }; /* 게임 이름 → 점수 상한 (이보다 큰 점수는 받지 않아요) */
function gameOpen(cid) { return String(setting('gm_' + cid)) === '1'; }
function gameDay() { return new Date(now() + 9 * 3600000).toISOString().slice(0, 10); }
/* 지난 지문들의 단어를 모두 모아 섞을 수 있게 해요 (10분 동안 기억해 둬요) */
function gamePool(cid) {
  var gk = 'gpool:' + cid, c = cbGet(gk); if (c) { var j = J(c, null); if (j) return j; }
  var seen = {}, out = [], op = openedPids(cid);
  rows('지문').forEach(function (r) {
    if (!op[String(r.id)]) return;
    var p = J(String(r.j1) + String(r.j2) + String(r.j3), null); if (!p || !p.vocab) return;
    p.vocab.forEach(function (v) {
      var w = String(v.w == null ? '' : v.w).trim(), m = String(v.m == null ? '' : v.m).trim(), k = w.toLowerCase();
      if (!w || !m || w.length > 30 || m.length > 40 || seen[k]) return; seen[k] = 1; out.push({ w: w, m: m });
    });
  });
  if (out.length > 600) out = out.slice(out.length - 600);
  cbPut(gk, JSON.stringify(out)); return out;
}
function gameRow(cid, no, game) { return findRowBy('게임', 4, function (v) { return String(v[0]) === String(cid) && Number(v[1]) === Number(no) && String(v[2]) === game; }); }
/* 게임 기록은 (반, 번호, 게임)마다 가장 높은 점수 하나만 남겨요. 랭킹은 수업·집 복습에서 참여한 모든 반 학생이 함께 봐요 */
/* 수업 중 단어 게임은 '문제 풀러 가기' 퀴즈를 한 번 이상 끝까지 제출한 학생만 할 수 있어요 (집에서 복습은 해당 없음) */
function quizDone(cid, no) {
  var pass = activePassage(cid), key = 'qd:' + pass._id + ':' + cid + ':' + no, nkey = 'qn:' + pass._id + ':' + cid + ':' + no; if (cget(key)) return true; if (cget(nkey)) return false;
  var row = progRow(pass._id, cid, no), ok = row.best !== '' && row.best !== undefined; if (ok) cput(key, 1, 21600); else cput(nkey, 1, 20); return ok;
}
function gameAllowed(me, review) { return review ? reviewOpen() : gameOpen(me.cid) && quizDone(me.cid, me.no); }
function gameStateOf(me, review) {
  var best = {};
  rows('게임').forEach(function (r) { if (String(r.cid) === String(me.cid) && Number(r.no) === Number(me.no)) best[String(r.game)] = Math.max(best[String(r.game)] || 0, Number(r.score)); });
  return { open: gameAllowed(me, review), locked: !review && gameOpen(me.cid) && !quizDone(me.cid, me.no), best: best };
}
function gameWordsOf(me, review) { if (!gameAllowed(me, review)) fail(review ? '지금은 복습이 닫혀 있어요.' : (gameOpen(me.cid) ? '문제 풀러 가기에서 퀴즈를 모두 풀면 게임을 할 수 있어요.' : '지금은 선생님이 게임을 닫아 두었어요.')); return { words: gamePool(me.cid) }; }
function gameSubmitOf(me, p, review) {
  var g = String(p.game || ''), sc = Math.round(Number(p.score));
  if (!GAMES[g]) fail('알 수 없는 게임이에요.');
  if (!gameAllowed(me, review)) fail(review ? '지금은 복습이 닫혀 있어요. 이번 기록은 저장되지 않아요.' : '선생님이 게임을 닫았어요. 이번 기록은 저장되지 않아요.');
  if (!(sc >= 0)) sc = 0; if (sc > GAMES[g]) sc = GAMES[g];
  var day = gameDay(), hit = gameRow(me.cid, me.no, g), improved = false, best = sc;
  if (hit) {
    if (sc > Number(hit.score)) { improved = true; hit.day = day; hit.score = sc; hit.updatedAt = now(); putRow('게임', hit); }
    else best = Number(hit.score);
  } else { putRow('게임', { cid: me.cid, no: me.no, game: g, day: day, score: sc, updatedAt: now() }); improved = sc > 0; }
  if (improved) cdel('gr:' + g);
  return { best: best, improved: improved };
}
function gameRankOf(me, p) {
  var g = String(p.game || ''); if (!GAMES[g]) fail('알 수 없는 게임이에요.');
  var all = cget('gr:' + g);
  if (!all) {
    var info = {};
    stuRows().forEach(function (r) { info[String(r.cid) + ':' + Number(r.no)] = { nick: String(r.nick), av: avNorm(r.avatar) }; });   /* 99번(테스트)은 게임 랭킹에서 빠져요 */
    all = rows('게임').filter(function (r) { return String(r.game) === g && Number(r.score) > 0 && info[String(r.cid) + ':' + Number(r.no)]; })
      .map(function (r) { var i = info[String(r.cid) + ':' + Number(r.no)]; return { k: String(r.cid) + ':' + Number(r.no), nick: i.nick, av: i.av, score: Number(r.score), at: Number(r.updatedAt) || 0 }; });
    all.sort(function (a, b) { return b.score - a.score || a.at - b.at || (a.k < b.k ? -1 : 1); });
    /* 같은 학생(반·번호)이나 같은 닉네임이 두 번 올라오지 않게, 점수 순으로 먼저 나온 최고점 하나만 남겨요 */
    var seenK = {}, seenN = {}; all = all.filter(function (r) { var nk = nickKey(r.nick); if (seenK[r.k] || seenN[nk]) return false; seenK[r.k] = 1; seenN[nk] = 1; return true; });
    cput('gr:' + g, all, 8);
  }
  var mk = String(me.cid) + ':' + Number(me.no), mine = null;
  var out = all.map(function (r, i) { return { rank: i + 1, nick: r.nick, av: r.av, score: r.score, me: r.k === mk }; });
  out.forEach(function (r) { if (r.me) mine = r; });
  return { game: g, list: out.slice(0, 10), total: out.length, mine: mine && mine.rank > 10 ? mine : null };
}
STUDENT.nickCheck = accNickCheck; STUDENT.nickChange = accNickChange; STUDENT.pwChange = accPwChange;
STUDENT.gameState = function (p) { return gameStateOf(auth(p), false); };
STUDENT.gameWords = function (p) { return gameWordsOf(auth(p), false); };
STUDENT.gameSubmit = function (p) { return gameSubmitOf(auth(p), p, false); };
STUDENT.gameRank = function (p) { return gameRankOf(auth(p), p); };
/* ---------- 종합 랭킹 (해석·영작 / 퀴즈 / 방탈출 / 게임 비율은 교사 옵션) ---------- */
STUDENT.practiceSave = function (p) {
  var me = auth(p), pass = activePassage(me.cid), sno = Math.round(Number(p.sno)), total = Math.round(Number(p.total));
  if (!(sno >= 1 && sno <= 500) || !(total >= 1 && total <= 500)) return { ok: true };
  var pm = String(p.mode || ''), pp = Math.max(0, Math.min(100, Math.round(Number(p.pct)) || 0));
  if (PR_MODES_OK.indexOf(pm) >= 0) {   /* 퀴즈 자격용: 문장마다 가장 높은 맞힘 비율을 진도 행에 적어요 (예: ko1:3=80) */
    var pr0 = progRow(pass._id, me.cid, me.no), tk = String(pr0.steps || '').split('|').filter(Boolean), pre = pm + ':' + sno + '=', old0 = 0;
    tk = tk.filter(function (x) { if (x.indexOf(pre) === 0) { old0 = Math.max(old0, Number(x.slice(pre.length)) || 0); return false; } return true; });
    tk.push(pre + Math.max(old0, pp)); pr0.steps = tk.join('|'); pr0.updatedAt = now(); putRow('진행', pr0);
  }
  var hit = findRowBy('연습기록', 3, function (v) { return String(v[0]) === String(me.cid) && Number(v[1]) === Number(me.no) && String(v[2]) === String(pass._id); });
  var done = hit ? String(hit.done).split(',').filter(function (x) { return x !== ''; }) : [];
  if (done.indexOf(String(sno)) < 0) done.push(String(sno)); else if (hit && Number(hit.total) === total) return { ok: true };
  var row = hit || { cid: me.cid, no: me.no, pid: pass._id };
  row.done = done.join(','); row.total = total; row.updatedAt = now(); putRow('연습기록', row); cdel('ov');
  return { ok: true };
};
/* ---------- 단어테스트 (혼자 풀기 · 교실 서버 전용) ---------- */
/* 정답은 학생 화면으로 보내지 않아요. 문제·채점·시간은 모두 서버가 맡고, 진행 상태는 '단어퀴즈' 탭에 저장해서 새로고침해도 이어 풀 수 있어요.
 * 점수(1000점): 정답 700 + 속도 150(정답일 때만) + 연속 정답 150. 타이핑은 1.5배, 짝맞추기 한 판은 5문제로 계산해요. */
var WQ_SPEED_FULL = 0.25, WQ_HINT_SEC = 10, WQ_SKIP_SEC = 20, WQ_SKIP_WRONG = 3, WQ_GRACE = 2500, WQ_MIN_WORDS = 5;
function wqRevealed(cid) { return String(setting('wr_' + cid)) === '1'; }
function wqCfg() { var s = S(); return { retries: s.wqRetries, count: s.wqCount, tMc: s.wqTimeMc, tTy: s.wqTimeTy, tMatch: s.wqTimeMatch, ko: s.wqKo ? 1 : 0, clzT: s.wqClzT, clzC: s.wqClzC }; }
function wqShuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function wqPick(a) { return a[Math.floor(Math.random() * a.length)]; }
function wqTrim(s) { return String(s == null ? '' : s).replace(/^\s+|\s+$/g, ''); }
function wqList(x) { if (x == null || x === '') return []; var a = Array.isArray(x) ? x : String(x).split(/[,;]/); return a.map(wqTrim).filter(function (s) { return s; }); }
function wqMeanings(m) { return String(m == null ? '' : m).split(/[,;，；]/).map(wqTrim).filter(function (s) { return s; }); }
function wqPlain(s) { return wqTrim((s.chunks || []).join(' ').replace(/\[\[/g, '').replace(/\|\d+\]\]/g, '').replace(/\s+/g, ' ')); }
function wqNorm(s) { return wqTrim(String(s == null ? '' : s).toLowerCase().replace(/[^a-z' -]/g, '').replace(/\s+/g, ' ')); }
function wqEsc(x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function wqForms(w, f) {
  var b = String(w).toLowerCase(), o = [b], add = function (x) { if (x && o.indexOf(x) < 0) o.push(x); };
  (f || []).forEach(function (x) { add(String(x).toLowerCase()); });
  add(b + 's'); add(b + 'es'); add(b + 'd'); add(b + 'ed'); add(b + 'ing');
  if (/e$/.test(b)) add(b.slice(0, -1) + 'ing');
  if (/[^aeiou]y$/.test(b)) { add(b.slice(0, -1) + 'ies'); add(b.slice(0, -1) + 'ied'); }
  if (/[^aeiou][aeiou][^aeiouwxy]$/.test(b)) { add(b + b.slice(-1) + 'ed'); add(b + b.slice(-1) + 'ing'); }
  return o;
}
/* 지문의 단어를 문제 만들기 좋게 정리해요: 뜻 나누기, 본문에서 그 단어가 나오는 문장 찾기(모양이 바뀐 것 포함) */
function wqWords(pass) {
  var sents = (pass.sentences || []).map(function (s) { return { en: wqPlain(s), ko: wqTrim(s.ko) }; }), out = [], seen = {}, st0 = S(), rFrom = Number(st0.wqFrom) || 0, rTo = Number(st0.wqTo) || 0, ranged = pass.kind === 'vocab' && (rFrom > 0 || rTo > 0);
  (pass.vocab || []).forEach(function (v, vi) {
    if (ranged) { var vn = Number(v.n) > 0 ? Number(v.n) : vi + 1; if ((rFrom > 0 && vn < rFrom) || (rTo > 0 && vn > rTo)) return; }
    var w = wqTrim(v.w), ms = wqMeanings(v.m), k = w.toLowerCase();
    if (!w || !ms.length || seen[k]) return; seen[k] = 1;
    var idiom = String(v.pos) === '숙어' || /\s/.test(w), o = { i: out.length, w: w, pos: String(v.pos || ''), ms: ms, syn: wqList(v.syn), ant: wqList(v.ant), f: wqList(v.f), idiom: idiom, hits: [] };
    if (!idiom) {
      var forms = wqForms(w, o.f).sort(function (a, b) { return b.length - a.length; }), re = new RegExp('(^|[^A-Za-z])(' + forms.map(wqEsc).join('|') + ')(?![A-Za-z])', 'i');
      sents.forEach(function (s) { var m = re.exec(s.en); if (m) o.hits.push({ en: s.en, ko: s.ko, at: m.index + m[1].length, form: m[2] }); });
      var exs = Array.isArray(v.ex) ? v.ex : (v.ex ? [{ en: String(v.ex), ko: String(v.exKo || '') }] : []);   /* 단어 자신의 예문(어휘 자료의 예문 칸)도 빈칸 문제에 써요 */
      exs.forEach(function (x) { if (!x || !x.en) return; var en2 = wqTrim(x.en), m2 = re.exec(en2); if (m2) o.hits.push({ en: en2, ko: wqTrim(x.ko), at: m2.index + m2[1].length, form: m2[2] }); });
    }
    out.push(o);
  });
  return out;
}
function wqShare(a, b) { a = String(a); b = String(b); return a === b || (a.length >= 2 && b.indexOf(a) >= 0) || (b.length >= 2 && a.indexOf(b) >= 0); }
function wqShareAny(m, list) { return list.some(function (x) { return wqShare(m, x); }); }
function wqOthers(words, wi) { var me = words[wi], same = [], diff = []; words.forEach(function (o) { if (o.i === wi) return; (o.pos === me.pos ? same : diff).push(o); }); return wqShuffle(same).concat(wqShuffle(diff)); }
function wqLow(a) { return a.map(function (x) { return String(x).toLowerCase(); }); }
function wqFinishQ(q, opts, rightIdx) { q.o = opts.map(function (x) { return x.t; }); q.a = rightIdx; return q; }
/* 보기 만들기: 영어 보기. 정답 + (있으면) 반의어 + 다른 지문 단어. 정답과 뜻이 같은 단어(유의어 등)는 오답 보기에 넣지 않아요 */
function wqEnOpts(words, wi, correct, avoidLow, extraWrong, needNonIdiom) {
  var w = words[wi], opts = [{ t: correct, ok: 1 }], used = {};
  used[String(correct).toLowerCase()] = 1;
  extraWrong.forEach(function (x) { if (opts.length < 2 && !used[String(x).toLowerCase()]) { used[String(x).toLowerCase()] = 1; opts.push({ t: x }); } });
  avoidLow.forEach(function (x) { used[x] = 1; });
  wqOthers(words, wi).forEach(function (o) {
    if (opts.length >= 4) return; var k = o.w.toLowerCase();
    if (used[k] || (needNonIdiom && o.idiom) || wqLow(o.syn).indexOf(w.w.toLowerCase()) >= 0 || o.ms.some(function (m) { return wqShareAny(m, w.ms); })) return;
    used[k] = 1; opts.push({ t: o.w });
  });
  if (opts.length < 4) return null;
  opts = wqShuffle(opts); var ri = 0; opts.forEach(function (x, i) { if (x.ok) ri = i; });
  return { opts: opts, ri: ri };
}
function wqQuestion(words, wi, type, cfg) {
  var w = words[wi], q, r, ant = w.ant, antPick;
  if (type === 'w2m') {
    var right = wqPick(w.ms), opts = [{ t: right, ok: 1 }], used = {}; used[right] = 1; w.ms.forEach(function (m) { used[m] = 1; });
    wqOthers(words, wi).forEach(function (o) { if (opts.length >= 4) return; var c = o.ms.filter(function (m) { return !used[m] && !wqShareAny(m, w.ms); }); if (!c.length) return; var m = wqPick(c); used[m] = 1; opts.push({ t: m }); });
    if (opts.length < 4) return null;
    opts = wqShuffle(opts); var ri = 0; opts.forEach(function (x, i) { if (x.ok) ri = i; });
    return wqFinishQ({ t: 'w2m', wi: wi, w: 1, lim: cfg.tMc, p: w.w, ans: right }, opts, ri);
  }
  if (type === 'm2w') {
    var mean = wqPick(w.ms); antPick = ant.length && Math.random() < 0.5 ? [wqPick(ant)] : [];
    r = wqEnOpts(words, wi, w.w, wqLow(w.syn), antPick, false); if (!r) return null;
    return wqFinishQ({ t: 'm2w', wi: wi, w: 1, lim: cfg.tMc, p: mean, ans: w.w }, r.opts, r.ri);
  }
  if (type === 'clzC' || type === 'clzT') {
    if (!w.hits.length) return null;
    var h = wqPick(w.hits), blank = h.en.slice(0, h.at) + '_____' + h.en.slice(h.at + h.form.length);
    if (type === 'clzC') {
      antPick = ant.length && Math.random() < 0.5 ? [wqPick(ant)] : [];
      r = wqEnOpts(words, wi, w.w, wqLow(w.syn), antPick, true); if (!r) return null;
      q = wqFinishQ({ t: 'clzC', wi: wi, w: 1, lim: cfg.tMc, p: blank, ko: h.ko, ans: w.w }, r.opts, r.ri); return q;
    }
    var ac = [wqNorm(h.form), wqNorm(w.w)]; w.f.forEach(function (x) { var n = wqNorm(x); if (n && ac.indexOf(n) < 0) ac.push(n); });
    return { t: 'clzT', wi: wi, w: 1.5, lim: cfg.tTy, p: blank, ko: h.ko, ac: ac, f: h.form, ans: h.form };
  }
  if (type === 'syn' || type === 'ant') {
    var pool = type === 'syn' ? w.syn : w.ant, wrongPool = type === 'syn' ? w.ant : w.syn; if (!pool.length) return null;
    var good = wqPick(pool); r = wqEnOpts(words, wi, good, wqLow(w.syn).concat(wqLow(w.ant)).concat([w.w.toLowerCase()]), wrongPool.length ? [wqPick(wrongPool)] : [], false); if (!r) return null;
    return wqFinishQ({ t: type, wi: wi, w: 1, lim: cfg.tMc, p: w.w, ans: good }, r.opts, r.ri);
  }
  return null;
}
function wqMatchQ(words, ids, cfg) {
  for (var tries = 0; tries < 6; tries++) {
    var seen = {}, L = ids.map(function (wi) { return { wi: wi, t: wqPick(words[wi].ms) }; }), okd = L.every(function (x) { if (seen[x.t]) return false; seen[x.t] = 1; return true; });
    if (!okd) continue;
    return { t: 'match', wi: -1, ids: ids, w: 5, lim: cfg.tMatch, L: wqShuffle(L), R: wqShuffle(ids.map(function (wi) { return { wi: wi, t: words[wi].w }; })), lm: [], rm: [], mm: 0, ans: ids.map(function (wi) { return words[wi].w; }).join(', ') };
  }
  return null;
}
/* step1: 지문 단어를 한 번씩. 단어마다 유형을 돌려 가며 정하고, 짝맞추기로 정해진 단어는 5개씩 묶어 한 판으로 만들어요 */
function wqStep1(words, cfg, N) {
  var order = wqShuffle(words.map(function (w) { return w.i; })).slice(0, Math.max(1, Math.min(N, words.length))), qs = [], seen = {};
  /* 단어가 6개 이상이면 짝맞추기 한 판(5단어)을 꼭 넣어요 (단어가 16개 이상이면 두 판) */
  var groups = order.length >= 6 ? Math.min(2, Math.max(1, Math.floor(order.length / 8))) : 0, mids = order.slice(0, groups * 5), rest = order.slice(groups * 5);
  /* 빈칸 문제는 교사가 정한 개수만큼만 (본문에 그 단어가 나오는 단어 중에서). 나머지는 단어→뜻 / 뜻→단어 */
  var plan = {}, withHit = rest.filter(function (wi) { return words[wi].hits.length; }), alt = ['w2m', 'm2w'], k = Math.floor(Math.random() * 2);
  withHit.slice(0, cfg.clzT).forEach(function (wi) { plan[wi] = 'clzT'; });
  withHit.slice(cfg.clzT, cfg.clzT + cfg.clzC).forEach(function (wi) { plan[wi] = 'clzC'; });
  rest.forEach(function (wi) {
    var t = plan[wi] || alt[k++ % 2];
    var q = wqQuestion(words, wi, t, cfg) || wqQuestion(words, wi, 'w2m', cfg) || wqQuestion(words, wi, 'm2w', cfg); if (q) { q.step = 1; qs.push(q); (seen[wi] = seen[wi] || []).push(q.t); }
  });
  while (mids.length >= 5) { var ids = mids.splice(0, 5), mq = wqMatchQ(words, ids, cfg); if (mq) { mq.step = 1; qs.push(mq); ids.forEach(function (wi) { (seen[wi] = seen[wi] || []).push('match'); }); } else { ids.forEach(function (wi) { var q2 = wqQuestion(words, wi, 'w2m', cfg); if (q2) { q2.step = 1; qs.push(q2); (seen[wi] = seen[wi] || []).push('w2m'); } }); } }
  mids.forEach(function (wi) { var q3 = wqQuestion(words, wi, 'w2m', cfg); if (q3) { q3.step = 1; qs.push(q3); (seen[wi] = seen[wi] || []).push('w2m'); } });
  return { qs: wqShuffle(qs), seen: seen, units: order.length };
}
function wqUnits(q) { return q.t === 'match' ? 5 : 1; }
/* 한 바퀴가 끝났는데 문제가 더 필요하면: step2(유의어·반의어, 자료가 있는 단어만) → step3(틀린 단어부터 다시, 다른 방식으로) */
function wqExtend(run, words, cfg) {
  if (run.ex <= 0) return 0;
  var qs = [], i, stage = 0;
  if (run.stage < 2) {
    wqShuffle(words.map(function (w) { return w.i; })).forEach(function (wi) {
      if (qs.length >= run.ex) return; var w = words[wi], t = null;
      if (w.syn.length && w.ant.length) t = Math.random() < 0.5 ? 'syn' : 'ant'; else if (w.syn.length) t = 'syn'; else if (w.ant.length) t = 'ant'; else return;
      var q = wqQuestion(words, wi, t, cfg); if (q) { q.step = 2; qs.push(q); (run.seen[wi] = run.seen[wi] || []).push(t); }
    });
    if (qs.length) stage = 2;
  }
  if (!qs.length) {
    var missed = Object.keys(run.miss).map(Number), rest = words.map(function (w) { return w.i; }).filter(function (x) { return missed.indexOf(x) < 0; }), order = wqShuffle(missed).concat(wqShuffle(rest)), cap = run.cap || { T: 99, C: 99 }, cnt = run.cnt || (run.cnt = { T: 0, C: 0 });
    var allowed = function (wi) { var a = ['w2m', 'm2w']; if (words[wi].hits.length) { if (cnt.C < cap.C) a.push('clzC'); if (cnt.T < cap.T) a.push('clzT'); } return a; };
    order.forEach(function (wi) {
      if (qs.length >= run.ex) return; var used = run.seen[wi] || [], al = allowed(wi), c = al.filter(function (t) { return used.indexOf(t) < 0; });
      if (!c.length) c = al;
      var q = wqQuestion(words, wi, wqPick(c), cfg); if (q) { q.step = 3; qs.push(q); (run.seen[wi] = run.seen[wi] || []).push(q.t); if (q.t === 'clzT') cnt.T++; if (q.t === 'clzC') cnt.C++; }
    });
    if (qs.length) stage = 3;
  }
  if (!qs.length) return 0;
  for (i = 0; i < qs.length; i++) run.qs.push(qs[i]);
  var prevStage = run.stage; run.ex -= qs.length; run.stage = stage;
  if (stage !== prevStage) run.notice = stage === 2 ? 'step 2! 이제 유의어·반의어 문제가 나와요.' : (Object.keys(run.miss).length ? 'step 3! 틀렸던 단어를 다른 방식으로 다시 풀어 봐요.' : 'step 3! 같은 단어를 다른 방식으로 한 번 더 풀어 봐요.');
  return stage;
}
function wqNewRun(me, pass, words, cfg, attempt, practice) {
  var N = cfg.count, s1 = wqStep1(words, cfg, N), t = now(), run = { v: 1, cid: String(me.cid), no: Number(me.no), pid: String(pass._id), attempt: attempt, practice: practice ? 1 : 0, N: N, startedAt: t, qs: s1.qs, qi: 0, qStart: t, ex: Math.max(0, N - s1.units), stage: 1, seen: s1.seen, cap: { T: cfg.clzT, C: cfg.clzC }, cnt: { T: s1.qs.filter(function (q) { return q.t === 'clzT'; }).length, C: s1.qs.filter(function (q) { return q.t === 'clzC'; }).length }, miss: {}, rec: [], log: [], streak: 0, wrong: 0, hint: 0, hl: '', ko: cfg.ko, fe: Number(setting('fe_' + me.cid)) || 0, bf: Number(setting('bf_' + me.cid)) || 0, notice: '', finished: 0 };
  if (!run.qs.length) fail('문제를 만들 수 없어요. 지문의 단어를 확인해 주세요.');
  return run;
}
function wqAdvance(run, words, cfg) { if (run.qi >= run.qs.length) { if (!wqExtend(run, words, cfg)) { run.ex = 0; run.finished = 1; } } }
function wqMatchCr(q) { return Math.max(0, q.lm.length / 5 - 0.1 * q.mm); }
/* 단어별 기록: 이 문제에 나온 단어마다 '나온 횟수 · 틀린 횟수 · 걸린 시간'을 더해요 (단어테스트·단어배틀 공통) */
function wsAdd(ws, q, ok, el) {
  var ids = q.t === 'match' ? q.ids : [q.wi];
  ids.forEach(function (wi) {
    var miss = 0; if (!ok) miss = q.t === 'match' ? (q.L.some(function (x, i) { return x.wi === wi && q.lm.indexOf(i) >= 0; }) ? 0 : 1) : 1;
    var o = ws[wi] || (ws[wi] = { n: 0, m: 0, ms: 0 }); o.n++; o.m += miss; o.ms += Math.round(el / ids.length);
  });
}
function wsRows(cid, no, src, ref, ws, words, t) {
  Object.keys(ws || {}).forEach(function (wi) { var w = words[Number(wi)], o = ws[wi]; if (w) putRow('단어기록', { cid: String(cid), no: Number(no), src: src, ref: String(ref), w: w.w, n: o.n, miss: o.m, ms: o.ms, at: t }); });
}
function wqResolve(run, q, cr, ok, t, tNext, why) {
  var el = Math.max(0, t - run.qStart), lim = q.lim * 1000, sp = cr > 0 ? (el <= lim * WQ_SPEED_FULL ? 1 : Math.max(0, 1 - (el - lim * WQ_SPEED_FULL) / (lim * (1 - WQ_SPEED_FULL)))) : 0;
  run.streak = ok ? run.streak + 1 : 0;
  run.rec.push({ w: q.w, cr: cr, sp: sp, sk: ok ? Math.min(run.streak, 3) / 3 : 0, h: run.hint ? 1 : 0, ok: ok ? 1 : 0 });
  run.ws = run.ws || {}; wsAdd(run.ws, q, ok, el);
  run.log.push({ t: q.t, p: q.t === 'match' ? q.L.map(function (x) { return x.t; }).join(' / ') : q.p, a: q.ans, ok: ok ? 1 : 0, why: why || '' });
  if (!ok) { var ids = q.t === 'match' ? q.ids.filter(function (wi) { return !q.L.some(function (x, i) { return x.wi === wi && q.lm.indexOf(i) >= 0; }); }) : [q.wi]; ids.forEach(function (wi) { run.miss[wi] = (run.miss[wi] || 0) + 1; }); }
  run.qi++; run.qStart = tNext; run.wrong = 0; run.hint = 0; run.hl = '';
}
/* 시간이 지난 문제는 틀린 것으로 처리하고 다음 문제로 넘겨요 (정답은 알려 주지 않아요) */
function wqTick(run, words, cfg, t) {
  var guard = 0;
  while (!run.finished && run.qi < run.qs.length && guard++ < 80) {
    var q = run.qs[run.qi], endAt = run.qStart + q.lim * 1000;
    if (t <= endAt + WQ_GRACE) break;
    wqResolve(run, q, q.t === 'match' ? wqMatchCr(q) : 0, false, endAt, endAt, 'time'); wqAdvance(run, words, cfg);
  }
}
function wqScore(run) {
  var W = 0, c = 0, s = 0, k = 0, km = 0, ws = [], i;
  run.rec.forEach(function (r) { W += r.w; c += r.w * r.cr * (r.h ? 0.5 : 1); s += r.w * r.cr * r.sp; k += r.w * r.sk; ws.push(r.w); });
  for (i = run.qi; i < run.qs.length; i++) { W += run.qs[i].w; ws.push(run.qs[i].w); }
  for (i = 0; i < run.ex; i++) { W += 1; ws.push(1); }
  ws.forEach(function (w, j) { km += w * Math.min(j + 1, 3) / 3; });
  if (!W) return 0;
  return Math.max(0, Math.min(1000, Math.round(700 * c / W + 150 * s / W + (km ? 150 * k / km : 0))));
}
/* 방금 끝난 문제가 최종 1000점 중 몇 점을 벌었는지: 정답 700 + 속도 150 + 연속 정답 150 의 몫 (wqScore 와 같은 계산) */
function wqLastPts(run) {
  var rec = run.rec[run.rec.length - 1]; if (!rec) return null;
  var W = 0, ws = [], km = 0, i;
  run.rec.forEach(function (r) { W += r.w; ws.push(r.w); });
  for (i = run.qi; i < run.qs.length; i++) { W += run.qs[i].w; ws.push(run.qs[i].w); }
  for (i = 0; i < run.ex; i++) { W += 1; ws.push(1); }
  ws.forEach(function (w, j) { km += w * Math.min(j + 1, 3) / 3; });
  if (!W) return null;
  var pts = 700 * rec.w * rec.cr * (rec.h ? 0.5 : 1) / W + 150 * rec.w * rec.cr * rec.sp / W + (km ? 150 * rec.w * rec.sk / km : 0);
  return { pts: Math.round(pts), pmax: Math.round(1000 * rec.w / W), streak: run.streak, score: wqScore(run) };
}
function wqRowsOf(cid, no, pid) { return rows('단어퀴즈').filter(function (r) { return String(r.cid) === String(cid) && Number(r.no) === Number(no) && String(r.pid) === String(pid) && r.state !== 'void'; }); }
function wqAvgOf(rs, kind) { var d = rs.filter(function (r) { return r.state === 'done' || r.state === 'closed'; }); if (!d.length) return null; if (ssHasRun(d[0].cid, d[0].no, kind || 'wq', d[0].pid)) return ssBestOf(d); var t = 0; d.forEach(function (r) { t += Number(r.score) || 0; }); return Math.round(t / d.length); }
function wqSave(ctx) {
  var run = ctx.run;
  if (ctx.practice) { cput('wqp:' + run.cid + ':' + run.no, run, 7200); return; }
  ctx.row.run = JSON.stringify(run); ctx.row.updatedAt = now(); putRow('단어퀴즈', ctx.row);
}
/* 도전 하나를 끝내요 (끝까지 풀었거나, 학생이 닫았을 때). 기록은 도전마다 한 줄 */
function wqFinalize(ctx, closed) {
  var run = ctx.run, score = wqScore(run), okN = run.rec.filter(function (r) { return r.ok; }).length, miss = {};
  Object.keys(run.miss).forEach(function (wi) { var w = ctx.words[Number(wi)]; if (w) miss[w.w] = run.miss[wi]; });
  ctx.fin = { score: score, correct: okN, count: run.qs.length, attempt: run.attempt, practice: ctx.practice ? 1 : 0, closed: closed ? 1 : 0, log: run.log };
  if (ctx.practice) { cdel('wqp:' + run.cid + ':' + run.no); }
  else {
    if (!isHidNo(run.no)) wsRows(run.cid, run.no, 'q', run.pid + ':' + run.attempt, run.ws, ctx.words, now());
    var row = ctx.row; row.state = closed ? 'closed' : 'done'; row.score = score; row.correct = okN; row.count = run.qs.length; row.miss = JSON.stringify(miss); row.log = JSON.stringify(run.log); row.run = ''; row.updatedAt = now(); putRow('단어퀴즈', row);
    cdel('wqr:' + run.pid); cdel('ov');
  }
  ctx.run = null;
}
function wqVoided(run, cid) { return liveMode(cid) === 'lock' || (Number(setting('fe_' + cid)) || 0) !== Number(run.fe || 0) || (Number(setting('bf_' + cid)) || 0) !== Number(run.bf || 0); }
function wqTeacherMe(p) { return { cid: String(cidOf(p)), no: 0, nick: '선생님' }; }
/* tch=true: 선생님 수업 화면의 연습. 도전 횟수·기록·랭킹에 영향이 없고, 시트에 아무것도 남기지 않아요 */
function wqCtx(me, tch) {
  if (RUNTIME !== 'server') fail('단어테스트는 교실 서버에서만 할 수 있어요.');
  var pass = activePassage(me.cid), cfg = wqCfg(), words = wqWords(pass), ctx = { me: me, pass: pass, cfg: cfg, words: words, t: now(), practice: false, run: null, row: null, rs: tch ? [] : wqRowsOf(me.cid, me.no, pass._id), tch: !!tch, revealAll: 0 };
  var act = ctx.rs.filter(function (r) { return r.state === 'run'; })[0];
  if (act) { var rr = J(act.run, null); if (rr) { ctx.row = act; ctx.run = rr; } }
  else { var pr = cget('wqp:' + me.cid + ':' + me.no); if (pr && String(pr.pid) === String(pass._id)) { ctx.run = pr; ctx.practice = true; } }
  if (ctx.run && !tch && wqVoided(ctx.run, me.cid)) {   /* 선생님이 교사주도로 바꾸거나 모두를 대기실로 불렀을 때: 그 도전은 없던 일로 하고 기회도 돌려줘요 */
    if (ctx.practice) cdel('wqp:' + me.cid + ':' + me.no); else { ctx.row.state = 'void'; ctx.row.run = ''; ctx.row.updatedAt = now(); putRow('단어퀴즈', ctx.row); }
    ctx.run = null; ctx.voided = 1; return ctx;
  }
  if (ctx.run) { wqTick(ctx.run, words, cfg, ctx.t); if (ctx.run.finished) wqFinalize(ctx, false); else wqSave(ctx); }
  return ctx;
}
function wqPub(ctx) {
  var run = ctx.run, q = run.qs[run.qi], t = ctx.t, o = { i: run.qi, t: q.t, step: q.step || 1, lim: q.lim, left: Math.max(0, q.lim * 1000 - (t - run.qStart)), wrong: run.wrong || 0 };
  if (q.t === 'match') { o.L = q.L.map(function (x) { return x.t; }); o.R = q.R.map(function (x) { return x.t; }); o.lm = q.lm.slice(); o.rm = q.rm.slice(); }
  else { o.p = q.p; if (q.o) o.o = q.o; if (q.ko && run.ko) o.ko = q.ko; }
  if (q.t === 'clzT') { o.hl = run.hl || ''; o.canHint = (t - run.qStart) >= WQ_HINT_SEC * 1000; o.canSkip = (run.wrong || 0) >= WQ_SKIP_WRONG || (t - run.qStart) >= WQ_SKIP_SEC * 1000; }
  return o;
}
function wqProg(run) { var d = 0, tot = 0; run.qs.forEach(function (q, i) { tot += wqUnits(q); if (i < run.qi) d += wqUnits(q); }); return { done: d, total: tot + Math.max(0, run.ex) }; }
function wqResultOf0(ctx, fin) {
  var rs = ctx.tch ? [] : wqRowsOf(ctx.me.cid, ctx.me.no, ctx.pass._id), rev = wqRevealed(ctx.me.cid) || ctx.revealAll, max = ctx.tch ? 0 : 1 + ctx.cfg.retries;
  return { score: fin.score, correct: fin.correct, count: fin.count, attempt: fin.attempt, practice: fin.practice, closed: fin.closed, avg: wqAvgOf(rs), used: rs.filter(function (r) { return r.state !== 'run'; }).length, max: max, revealed: rev ? 1 : 0, teacher: ctx.tch ? 1 : 0,
    wrong: fin.log.filter(function (x) { return !x.ok; }).map(function (x) { var o = { t: x.t, p: x.p }; if (rev) o.a = x.a; return o; }) };
}
function wqOut(ctx, extra) {
  var o = extra || {}; o.ok = true; if (ctx.tch) o.teacher = 1;
  if (ctx.voided) { o.voided = 1; o.msg = '선생님이 화면을 바꿔서 이번 도전은 없던 일로 했어요. 도전 기회는 그대로예요.'; return o; }
  if (ctx.fin) { o.done = 1; o.result = wqResultOf(ctx, ctx.fin); return o; }
  var run = ctx.run; o.q = wqPub(ctx); o.prog = wqProg(run); o.streak = run.streak; o.attempt = run.attempt; o.practice = run.practice ? 1 : 0;
  if (run.notice) { o.notice = run.notice; run.notice = ''; wqSave(ctx); }
  return o;
}
function wqCfgOut(cfg) { return { tMc: cfg.tMc, tTy: cfg.tTy, tMatch: cfg.tMatch, ko: cfg.ko, hint: WQ_HINT_SEC, skip: WQ_SKIP_SEC }; }
STUDENT.wqState = function (p) {
  var me = auth(p), pass = activePassage(me.cid), cfg = wqCfg(), words = wqWords(pass), rs = wqRowsOf(me.cid, me.no, pass._id), used = rs.filter(function (r) { return r.state !== 'run'; }).length, act = rs.some(function (r) { return r.state === 'run'; });
  return { server: RUNTIME === 'server' ? 1 : 0, locked: RUNTIME === 'server' && liveMode(me.cid) === 'lock' ? 1 : 0, words: words.length, enough: words.length >= WQ_MIN_WORDS ? 1 : 0, max: 1 + cfg.retries, used: used, active: act ? 1 : 0, avg: wqAvgOf(rs), scores: rs.filter(function (r) { return r.state === 'done' || r.state === 'closed'; }).map(function (r) { return Number(r.score) || 0; }), revealed: wqRevealed(me.cid) ? 1 : 0, cfg: wqCfgOut(cfg) };
};
TEACHER.wqState = function (p) {
  tauth(p); var me = wqTeacherMe(p), pass = activePassage(me.cid), cfg = wqCfg(), words = wqWords(pass), pr = cget('wqp:' + me.cid + ':0');
  return { server: RUNTIME === 'server' ? 1 : 0, locked: 0, words: words.length, enough: words.length >= WQ_MIN_WORDS ? 1 : 0, max: 0, used: 0, active: pr && String(pr.pid) === String(pass._id) ? 1 : 0, avg: null, scores: [], revealed: 0, teacher: 1, cfg: wqCfgOut(cfg) };
};
function wqStartOf(me, tch) {
  if (RUNTIME !== 'server') fail('단어테스트는 교실 서버에서만 할 수 있어요.');
  if (!tch && liveMode(me.cid) === 'lock') fail('지금은 선생님 화면을 따라가는 시간이라 단어테스트를 할 수 없어요.');
  var ctx = wqCtx(me, tch);
  if (ctx.run || ctx.fin) { if (ctx.run) ctx.resumed = 1; return wqOut(ctx, { resumed: ctx.resumed ? 1 : 0 }); }
  if (ctx.words.length < WQ_MIN_WORDS) fail('이 지문은 단어가 ' + WQ_MIN_WORDS + '개보다 적어서 단어테스트를 할 수 없어요.');
  var used = ctx.rs.filter(function (r) { return r.state !== 'run'; }).length, practice = tch ? true : (used >= 1 + ctx.cfg.retries && !ssFree(me.cid)), run = wqNewRun(me, ctx.pass, ctx.words, ctx.cfg, tch ? 0 : used + 1, practice);
  ctx.run = run; ctx.practice = practice; ctx.t = now();
  if (!practice && !tch && ssFree(me.cid)) ssStartLog(me, 'wq', String(ctx.pass._id), run.attempt);   /* 자율학습 무제한 도전 기록(정답 확인 후인지도) */
  if (!practice) { ctx.row = { cid: me.cid, no: me.no, pid: String(ctx.pass._id), attempt: run.attempt, state: 'run', score: '', correct: '', count: run.qs.length, miss: '', log: '', run: JSON.stringify(run), updatedAt: now() }; putRow('단어퀴즈', ctx.row); ctx.row = findRowBy('단어퀴즈', 5, function (v) { return String(v[0]) === String(me.cid) && Number(v[1]) === Number(me.no) && String(v[2]) === String(ctx.pass._id) && Number(v[3]) === run.attempt && String(v[4]) === 'run'; }); }
  else wqSave(ctx);
  return wqOut(ctx, { resumed: 0 });
}
function wqAnswerOf(me, p, tch) {
  var ctx = wqCtx(me, tch); ctx.revealAll = tch && p.rev ? 1 : 0; if (!ctx.run) return wqOut(ctx, { gone: ctx.fin ? 0 : 1 });
  var run = ctx.run, q = run.qs[run.qi], t = ctx.t;
  if (Number(p.i) !== run.qi) return wqOut(ctx, { stale: 1 });
  var ex = { correct: false };
  if (q.t === 'match') {
    var l = Math.floor(Number(p.l)), r = Math.floor(Number(p.r));
    if (!(l >= 0 && l < 5 && r >= 0 && r < 5) || q.lm.indexOf(l) >= 0 || q.rm.indexOf(r) >= 0) return wqOut(ctx, { ignored: 1 });
    if (q.L[l].wi === q.R[r].wi) {
      q.lm.push(l); q.rm.push(r); ex.correct = true;
      if (q.lm.length === 5) { var okm = q.mm <= 1; wqResolve(run, q, wqMatchCr(q), okm, t, t, ''); wqAdvance(run, ctx.words, ctx.cfg); ex.next = 1; }
    } else { q.mm++; ex.mm = q.mm; }
  } else if (q.t === 'clzT') {
    var tx = wqNorm(p.t); if (!tx) return wqOut(ctx, { empty: 1 });
    if (q.ac.indexOf(tx) >= 0) { ex.correct = true; if (tx !== wqNorm(q.f)) ex.actual = q.f; wqResolve(run, q, 1, true, t, t, ''); wqAdvance(run, ctx.words, ctx.cfg); ex.next = 1; }
    else { run.wrong = (run.wrong || 0) + 1; if (ctx.revealAll) ex.ans = q.f; }
  } else {
    var c = Math.floor(Number(p.c)); if (!(c >= 0 && c < q.o.length)) return wqOut(ctx, { ignored: 1 });
    ex.correct = c === q.a; if (ctx.revealAll) ex.right = q.a; wqResolve(run, q, ex.correct ? 1 : 0, ex.correct, t, t, ex.correct ? '' : 'wrong'); wqAdvance(run, ctx.words, ctx.cfg); ex.next = 1;
  }
  if (ex.next) { var inf = wqLastPts(run); if (inf) { ex.pts = inf.pts; ex.pmax = inf.pmax; ex.streak = inf.streak; ex.score = inf.score; } }
  if (run.finished) wqFinalize(ctx, false); else wqSave(ctx);
  return wqOut(ctx, ex);
}
function wqHintOf(me, p, tch) {
  var ctx = wqCtx(me, tch); if (!ctx.run) return wqOut(ctx, {});
  var run = ctx.run, q = run.qs[run.qi];
  if (q.t !== 'clzT') return wqOut(ctx, { ignored: 1 });
  if (ctx.t - run.qStart < WQ_HINT_SEC * 1000) return wqOut(ctx, { early: 1 });
  run.hint = 1; run.hl = String(q.f).charAt(0).toLowerCase(); wqSave(ctx); return wqOut(ctx, {});
}
/* 넘기기: 정답은 알려 주지 않고 다음 문제로 가요 (틀린 것으로 치고, 그 단어는 뒤에서 다시 나올 수 있어요) */
function wqSkipOf(me, p, tch) {
  var ctx = wqCtx(me, tch); ctx.revealAll = tch && p.rev ? 1 : 0; if (!ctx.run) return wqOut(ctx, {});
  var run = ctx.run, q = run.qs[run.qi];
  if (q.t !== 'clzT') return wqOut(ctx, { ignored: 1 });
  if (!((run.wrong || 0) >= WQ_SKIP_WRONG || ctx.t - run.qStart >= WQ_SKIP_SEC * 1000)) return wqOut(ctx, { early: 1 });
  var ex = { skipped: 1 }; if (ctx.revealAll) ex.prevAns = q.f;
  wqResolve(run, q, 0, false, ctx.t, ctx.t, 'skip'); wqAdvance(run, ctx.words, ctx.cfg);
  if (run.finished) wqFinalize(ctx, false); else wqSave(ctx);
  return wqOut(ctx, ex);
}
/* 닫기: 이번 도전은 끝난 것으로 치고, 지금까지의 점수만 반영해요 (안 푼 문제는 0점, 기회는 한 번 쓴 것) */
function wqCloseOf(me, p, tch) {
  var ctx = wqCtx(me, tch); ctx.revealAll = tch && p.rev ? 1 : 0; if (!ctx.run) return wqOut(ctx, {});
  var run = ctx.run, q = run.qs[run.qi];
  if (q) wqResolve(run, q, q.t === 'match' ? wqMatchCr(q) : 0, false, ctx.t, ctx.t, 'close');
  wqFinalize(ctx, true); return wqOut(ctx, {});
}
STUDENT.wqStart = function (p) { return wqStartOf(auth(p), false); };
STUDENT.wqAnswer = function (p) { return wqAnswerOf(auth(p), p, false); };
STUDENT.wqHint = function (p) { return wqHintOf(auth(p), p, false); };
STUDENT.wqSkip = function (p) { return wqSkipOf(auth(p), p, false); };
STUDENT.wqClose = function (p) { return wqCloseOf(auth(p), p, false); };
TEACHER.wqStart = function (p) { tauth(p); return wqStartOf(wqTeacherMe(p), true); };
TEACHER.wqAnswer = function (p) { tauth(p); return wqAnswerOf(wqTeacherMe(p), p, true); };
TEACHER.wqHint = function (p) { tauth(p); return wqHintOf(wqTeacherMe(p), p, true); };
TEACHER.wqSkip = function (p) { tauth(p); return wqSkipOf(wqTeacherMe(p), p, true); };
TEACHER.wqClose = function (p) { tauth(p); return wqCloseOf(wqTeacherMe(p), p, true); };
STUDENT.wqResult = function (p) {
  var me = auth(p), pass = activePassage(me.cid), rs = wqRowsOf(me.cid, me.no, pass._id).filter(function (r) { return r.state === 'done' || r.state === 'closed'; });
  if (!rs.length) return { ok: true, none: 1 };
  rs.sort(function (a, b) { return Number(b.attempt) - Number(a.attempt); });
  var r = rs[0], log = J(r.log, []), ctx = { me: me, pass: pass, cfg: wqCfg() };
  if (p.rev) ssAnsMark(me, 'wq', String(pass._id), Number(r.attempt));
  return { ok: true, result: wqResultOf(ctx, { score: Number(r.score) || 0, correct: Number(r.correct) || 0, count: Number(r.count) || 0, attempt: Number(r.attempt), practice: 0, closed: r.state === 'closed' ? 1 : 0, log: log }) };
};
function wqBoard(pid) {
  var hit = cget('wqr:' + pid); if (hit) return hit;
  var info = {}, acc = {};
  stuRows().forEach(function (r) { info[String(r.cid) + ':' + Number(r.no)] = { nick: String(r.nick), av: avNorm(r.avatar) }; });
  rows('단어퀴즈').forEach(function (r) {
    if (String(r.pid) !== String(pid) || (r.state !== 'done' && r.state !== 'closed')) return;
    var k = String(r.cid) + ':' + Number(r.no); if (!info[k]) return; var a = acc[k] = acc[k] || { s: 0, n: 0, at: 0, mx: 0, bt: ssHasRun(r.cid, r.no, 'wq', pid) };
    a.s += Number(r.score) || 0; a.n++; a.mx = Math.max(a.mx, Number(r.score) || 0); a.at = Math.max(a.at, Number(r.updatedAt) || 0);
  });
  var list = Object.keys(acc).map(function (k) { return { k: k, nick: info[k].nick, av: info[k].av, score: acc[k].bt ? acc[k].mx : Math.round(acc[k].s / acc[k].n), at: acc[k].at }; });
  list.sort(function (a, b) { return b.score - a.score || a.at - b.at || (a.k < b.k ? -1 : 1); });
  list.forEach(function (r, i) { r.rank = i + 1; });
  cput('wqr:' + pid, list, 30); return list;
}
STUDENT.wqRank = function (p) {
  var me = auth(p), pass = activePassage(me.cid), all = wqBoard(pass._id), mk = String(me.cid) + ':' + Number(me.no), mine = null;
  all.forEach(function (r) { if (r.k === mk) mine = { rank: r.rank, score: r.score }; });
  return { pid: String(pass._id), list: all.slice(0, 10).map(function (r) { return { rank: r.rank, nick: r.nick, av: r.av, score: r.score, me: r.k === mk }; }), total: all.length, mine: mine };
};
TEACHER.wqReveal = function (p) { tauth(p); var c = getClass(cidOf(p)); setSetting('wr_' + c.id, p.on ? '1' : '0'); return TEACHER.state(p); };
/* 단어테스트현황: 반의 학생별 상태, 요약, 단어별로 많이 틀린 정도 (99번은 빼요) */
/* 반의 접속 중인 학생 수(30초 안에 소식이 있었던 사람, 99번 제외)와 반 전체 학생 수 */
function classOnline(cid) { var on = 0, tot = 0; stuRows().forEach(function (r) { if (String(r.cid) !== String(cid)) return; tot++; if (presenceOf(r)) on++; }); return { online: on, total: tot }; }
/* ===== 지문퀴즈·지문테스트·지문배틀: 지문 문장으로 문제 만들기 (pt*) =====
 * 자료(지문 JSON)의 영어 조각(chunks, [[핵심표현|번호]] 표시)·조각별 우리말(rd)·해석(ko)·표시 해석(kom)·설명(notes)으로 만들어요.
 * 선택 칸 sentences[].traps = [{chunk:조각번호(1부터, 0=문장 전체), span:'핵심표현'(선택), ko:[[오답,이유]…], en:[[오답,이유]…]}] 가 있으면 그 오답(매력오답)을 먼저 써요. */
var PT_TYPES = [['ord', '문장 순서'], ['clz', '핵심 표현 빈칸'], ['ko', '해석 고르기'], ['en', '영어 고르기'], ['mean', '표현 뜻 맞히기']];
var PT_LIMIT = 14;   /* 영어 단어 수가 이보다 많은 문장은 문장 전체 대신 일부분만 물어요 */
var PT_PREP = ['with', 'to', 'of', 'as', 'for', 'from', 'in', 'on', 'by', 'at', 'about'];
function ptTrim(s) { return String(s === undefined || s === null ? '' : s).replace(/^[\s,.;:!?]+|[\s,.;:!?]+$/g, ''); }
function ptNorm(s) { return ptTrim(s).toLowerCase().replace(/\s+/g, ' '); }
function ptLen(s, ko) { s = String(s || ''); return ko ? s.replace(/\s+/g, '').length : (s.trim() ? s.trim().split(/\s+/).length : 0); }
function ptSents(pass) {
  var out = [];
  (pass.sentences || []).forEach(function (s, si) {
    var ch = [], spans = [], full = '';
    (s.chunks || []).forEach(function (raw, ci) {
      raw = String(raw); var plain = '', last = 0, re = /\[\[(.+?)\|(\d+)\]\]/g, m, base = full.length ? full.length + 1 : 0;
      while ((m = re.exec(raw))) { plain += raw.slice(last, m.index); spans.push({ id: Number(m[2]), t: ptTrim(m[1]), raw: m[1], ci: ci, at: plain.length }); plain += m[1]; last = m.index + m[0].length; }
      plain += raw.slice(last); ch.push(plain); full += (full.length ? ' ' : '') + plain;
    });
    var kom = {}; String(s.kom || '').replace(/\[\[(.+?)\|(\d+)\]\]/g, function (a, t, id) { if (!kom[id]) kom[id] = ptTrim(t); return a; });
    var rd = Array.isArray(s.rd) && s.rd.length === ch.length ? s.rd.map(function (x) { return ptTrim(x); }) : null, notes = {};
    (s.notes || []).forEach(function (n) { notes[n.id] = n; });
    var offs = [], o = 0; ch.forEach(function (c) { offs.push(o); o += c.length + 1; });
    out.push({ no: Number(s.no) || si + 1, i: si, ch: ch, offs: offs, en: full, ko: String(s.ko || '').trim(), kom: kom, rd: rd, notes: notes, spans: spans.filter(function (sp) { return sp.t.length >= 2 && ptLen(sp.t) <= 7; }), traps: Array.isArray(s.traps) ? s.traps : [] });
  });
  return out;
}
function ptPool(sents) {
  var P = { enCh: [], rd: [], komSp: [], sp: [], ko: [], en: [] };
  sents.forEach(function (s) {
    s.ch.forEach(function (c, ci) { P.enCh.push({ t: ptTrim(c), si: s.i, ci: ci }); if (s.rd) P.rd.push({ t: s.rd[ci], si: s.i, ci: ci }); });
    s.spans.forEach(function (sp) { P.sp.push({ t: sp.t, si: s.i, id: sp.id }); });
    Object.keys(s.kom).forEach(function (id) { P.komSp.push({ t: s.kom[id], si: s.i, id: Number(id) }); });
    if (s.ko) P.ko.push({ t: s.ko, si: s.i }); P.en.push({ t: s.en, si: s.i });
  });
  return P;
}
function ptIng(w) { var m = /^([A-Za-z]+)(.*)$/.exec(w); if (!m) return w; var b = m[1]; if (/ing$/i.test(b)) return w; b = /[^e]e$/i.test(b) ? b.slice(0, -1) : b; return b + 'ing' + m[2]; }
/* 규칙으로 만드는 영어 오답: 전치사 바꾸기 · 어순 바꾸기 · to 뒤 -ing · be동사 빼기 */
function ptEnVariants(t) {
  var w = String(t).split(/\s+/), out = [];
  w.forEach(function (x, i) {
    var k = x.toLowerCase().replace(/[^a-z]/g, '');
    if (PT_PREP.indexOf(k) >= 0) { var alt = PT_PREP.filter(function (p) { return p !== k; }), r = alt[Math.floor(Math.random() * alt.length)], c = w.slice(); if (/^[A-Z]/.test(x)) r = r.charAt(0).toUpperCase() + r.slice(1); c[i] = x.replace(/[A-Za-z]+/, r); out.push(c.join(' ')); }
    if (/^to$/i.test(x) && w[i + 1] && /^[A-Za-z]+[,.;]?$/.test(w[i + 1])) { var c3 = w.slice(); c3[i + 1] = ptIng(w[i + 1]); out.push(c3.join(' ')); }
  });
  if (w.length >= 3) { var j = Math.floor(Math.random() * (w.length - 1)), c2 = w.slice(), tmp = c2[j]; c2[j] = c2[j + 1]; c2[j + 1] = tmp; out.push(c2.join(' ')); }
  w.forEach(function (x, i) {   /* 동사 끝 바꾸기: -ed 빼기, -s 빼기 */
    var k = x.replace(/[^A-Za-z]/g, ''), c5 = w.slice();
    if (/^[a-z]{4,}ed$/i.test(k)) { c5[i] = x.replace(/ed(?=[^A-Za-z]*$)/i, ''); out.push(c5.join(' ')); }
    else if (/^[a-z]{3,}s$/i.test(k) && !/(ss|us|is)$/i.test(k)) { c5[i] = x.replace(/s(?=[^A-Za-z]*$)/i, ''); out.push(c5.join(' ')); }
  });
  if (w.length >= 3) { out.push(w.slice(1).join(' ')); out.push(w.slice(0, -1).join(' ')); }   /* 앞·뒤 단어 하나 빼기 */
  var c4 = w.filter(function (x) { return !/^(were|was|is|are|be|been|being|do|does|did|not|have|has|had)$/i.test(x.replace(/[^A-Za-z]/g, '')); }); if (c4.length && c4.length < w.length) out.push(c4.join(' '));
  return out.filter(function (x) { return ptNorm(x) !== ptNorm(t); });
}
/* 매력오답: 자료에 적힌 것(pri 0) → 규칙(1) → 같은 지문의 다른 조각(2). 길이가 비슷한 것을 고르고, 정답이 가장 길거나 가장 짧게 되지 않게 해요. */
function ptPickDis(correct, cands, ko, n) {
  var seen = {}, pool = []; seen[ptNorm(correct)] = 1;
  cands.forEach(function (c) { var o = typeof c === 'string' ? { t: c, pri: 2 } : c, k = ptNorm(o.t); if (!o.t || seen[k]) return; seen[k] = 1; pool.push({ t: o.t, why: o.why || '', pri: o.pri === undefined ? 2 : o.pri }); });
  var L0 = ptLen(correct, ko), tol = Math.max(ko ? 3 : 1, Math.round(L0 * 0.25));
  pool.forEach(function (c) { c.d = ptLen(c.t, ko) - L0; c.r = Math.random(); });
  var near = pool.filter(function (c) { return c.pri !== 0 && Math.abs(c.d) <= tol; }).sort(function (a, b) { return a.pri - b.pri || a.r - b.r; }), pick = [];
  function take(arr) { arr.forEach(function (c) { if (pick.length < n && pick.indexOf(c) < 0) pick.push(c); }); }
  take(pool.filter(function (c) { return c.pri === 0; })); take(near);
  take(pool.slice().sort(function (a, b) { return Math.abs(a.d) - Math.abs(b.d); }));
  if (pick.length >= 2) {
    var allNeg = pick.every(function (c) { return c.d < 0; }), allPos = pick.every(function (c) { return c.d > 0; });
    if (allNeg || allPos) {
      var opp = pool.filter(function (c) { return pick.indexOf(c) < 0 && (allNeg ? c.d >= 0 : c.d <= 0) && Math.abs(c.d) <= Math.max(tol * 2, 4); }).sort(function (a, b) { return Math.abs(a.d) - Math.abs(b.d); })[0];
      if (opp) { var idx = -1, far = -1; pick.forEach(function (c, i) { if (c.pri !== 0 && Math.abs(c.d) > far) { far = Math.abs(c.d); idx = i; } }); if (idx >= 0) pick[idx] = opp; }
    }
  }
  return pick;
}
function ptTraps(s, ci, kind, span) {
  var out = [];
  (s.traps || []).forEach(function (t) {
    if (Number(t.chunk) - 1 !== ci && !(ci === -1 && Number(t.chunk) === 0)) return;
    if (span !== undefined ? !(t.span && ptNorm(t.span) === ptNorm(span)) : !!t.span) return;
    (Array.isArray(t[kind]) ? t[kind] : []).forEach(function (x) { var tx = Array.isArray(x) ? x[0] : x, why = Array.isArray(x) ? String(x[1] || '') : ''; if (tx) out.push({ t: String(tx), why: why, pri: 0 }); });
  });
  return out;
}
function ptWithPri(list, pri) { return list.map(function (x) { return { t: typeof x === 'string' ? x : x.t, pri: pri }; }); }
/* 보기 4개를 만들고 섞어요 (정답 자리 = ans) */
function ptChoices(correct, dis) {
  var arr = [{ t: correct, why: '', c: 1 }].concat(dis.map(function (d) { return { t: d.t, why: d.why || '', c: 0 }; })); arr = shuffleArr(arr);
  var ans = 0; arr.forEach(function (x, i) { if (x.c) ans = i; });
  return { choices: arr.map(function (x) { return x.t; }), whys: arr.map(function (x) { return x.why; }), ans: ans };
}
function ptPickSpan(s, needKom) { var l = s.spans.filter(function (sp) { return !needKom || s.kom[sp.id]; }); return l.length ? l[Math.floor(Math.random() * l.length)] : null; }
function ptChunkFor(s) {   /* 일부분을 물을 조각: 핵심 표현이 든 조각을 먼저 */
  if (!s.rd) return -1; var withSp = {}, ok = [], pref = [];
  s.spans.forEach(function (sp) { withSp[sp.ci] = 1; });
  s.ch.forEach(function (c, ci) { if (s.rd[ci] && ptLen(c) >= 2) { ok.push(ci); if (withSp[ci]) pref.push(ci); } });
  var l = pref.length ? pref : ok; return l.length ? l[Math.floor(Math.random() * l.length)] : -1;
}
function ptSplit(s, sp) { var off = s.offs[sp.ci] + sp.at; return { pre: s.en.slice(0, off), mid: sp.raw, post: s.en.slice(off + sp.raw.length) }; }
function ptKeyOf(s, ci) { var l = s.spans.filter(function (sp) { return sp.ci === ci; }); return l.length ? l[0].t : ''; }
function ptExp(s, id) { var n = s.notes[id]; return n ? String(n.text || '') : ''; }
function ptMake(type, s, P, limit) {
  var q = null, d, c;
  if (type === 'ord') {
    if (s.ch.length < 3 || s.ch.length > 8) return null;
    var n = s.ch.length, perm = [], g = 0, same = true; for (var i = 0; i < n; i++) perm.push(i);
    while (same && g++ < 20) { perm = shuffleArr(perm); same = perm.every(function (v, k) { return v === k; }); }
    if (same) return null;
    var ans = []; for (var j = 0; j < n; j++) ans.push(perm.indexOf(j));
    return { k: 'ord', sn: s.no, ko: s.ko, parts: perm.map(function (p) { return s.ch[p]; }), ans: ans, en: s.en };
  }
  if (type === 'clz') {
    var sp = ptPickSpan(s, false); if (!sp) return null;
    var cand = ptTraps(s, sp.ci, 'en', sp.t).concat(ptWithPri(ptEnVariants(sp.t), 1), ptWithPri(P.sp.filter(function (x) { return x.si !== s.i || x.id !== sp.id; }).map(function (x) { return x.t; }), 2));
    d = ptPickDis(sp.t, cand, false, 3); if (d.length < 3) return null; c = ptChoices(sp.t, d); var sx = ptSplit(s, sp);
    return { k: 'clz', sn: s.no, pre: sx.pre, post: sx.post, ko: s.ko, choices: c.choices, whys: c.whys, ans: c.ans, ref: sp.t, key: sp.t, exp: ptExp(s, sp.id), en: s.en };
  }
  if (type === 'ko') {
    if (ptLen(s.en) > limit && s.rd) {
      var ci = ptChunkFor(s); if (ci < 0) return null; var cr = s.rd[ci];
      d = ptPickDis(cr, ptTraps(s, ci, 'ko').concat(ptWithPri(P.rd.filter(function (x) { return x.si !== s.i || x.ci !== ci; }).map(function (x) { return x.t; }), 2)), true, 3); if (d.length < 3) return null; c = ptChoices(cr, d);
      return { k: 'ko', part: 1, sn: s.no, ch: s.ch, ci: ci, choices: c.choices, whys: c.whys, ans: c.ans, ref: cr, key: ptKeyOf(s, ci), ko: s.ko, en: s.en };
    }
    if (!s.ko) return null;
    d = ptPickDis(s.ko, ptTraps(s, -1, 'ko').concat(ptWithPri(P.ko.filter(function (x) { return x.si !== s.i; }).map(function (x) { return x.t; }), 2)), true, 3); if (d.length < 3) return null; c = ptChoices(s.ko, d);
    return { k: 'ko', part: 0, sn: s.no, en: s.en, choices: c.choices, whys: c.whys, ans: c.ans, ref: s.ko, ko: s.ko };
  }
  if (type === 'en') {
    if (ptLen(s.en) > limit && s.rd) {
      var cj = ptChunkFor(s); if (cj < 0) return null; var ce = ptTrim(s.ch[cj]);
      d = ptPickDis(ce, ptTraps(s, cj, 'en').concat(ptWithPri(ptEnVariants(ce), 1), ptWithPri(P.enCh.filter(function (x) { return x.si !== s.i || x.ci !== cj; }).map(function (x) { return x.t; }), 2)), false, 3); if (d.length < 3) return null; c = ptChoices(ce, d);
      return { k: 'en', part: 1, sn: s.no, ko: s.ko, hint: s.rd[cj], choices: c.choices, whys: c.whys, ans: c.ans, ref: ce, key: ptKeyOf(s, cj), en: s.en };
    }
    if (!s.ko) return null;
    d = ptPickDis(s.en, ptTraps(s, -1, 'en').concat(ptWithPri(ptEnVariants(s.en), 1), ptWithPri(P.en.filter(function (x) { return x.si !== s.i; }).map(function (x) { return x.t; }), 2)), false, 3); if (d.length < 3) return null; c = ptChoices(s.en, d);
    return { k: 'en', part: 0, sn: s.no, ko: s.ko, choices: c.choices, whys: c.whys, ans: c.ans, ref: s.en, en: s.en };
  }
  if (type === 'mean') {
    var sm = ptPickSpan(s, true); if (!sm) return null; var kt = s.kom[sm.id];
    d = ptPickDis(kt, ptTraps(s, sm.ci, 'ko', sm.t).concat(ptWithPri(P.komSp.filter(function (x) { return x.si !== s.i || x.id !== sm.id; }).map(function (x) { return x.t; }), 2)), true, 3); if (d.length < 3) return null; c = ptChoices(kt, d); var sy = ptSplit(s, sm);
    return { k: 'mean', sn: s.no, pre: sy.pre, mid: sy.mid, post: sy.post, choices: c.choices, whys: c.whys, ans: c.ans, ref: kt, key: sm.t, exp: ptExp(s, sm.id), ko: s.ko, en: s.en };
  }
  return q;
}
/* 문제 묶음 만들기: cfg = { types:[], n, from, to, limit } — 유형을 돌아가며, 같은 (유형, 문장)은 한 번만 */
function ptBuild(pass, cfg) {
  var sents = ptSents(pass), P = ptPool(sents), limit = Number(cfg.limit) || PT_LIMIT, from = Number(cfg.from) || 0, to = Number(cfg.to) || 0, n = Math.max(1, Math.min(60, Math.round(Number(cfg.n)) || 10));
  var types = (cfg.types && cfg.types.length ? cfg.types : PT_TYPES.map(function (t) { return t[0]; })).slice(), onlySet = null, shuf = cfg.shuf === undefined || Number(cfg.shuf) !== 0;
  if (Array.isArray(cfg.only) && cfg.only.length) { onlySet = {}; cfg.only.forEach(function (x) { onlySet[Number(x)] = 1; }); }   /* '틀린 문장만 다시': 이 문장 번호들로만 */
  var scope = sents.filter(function (s) { return (!from || s.no >= from) && (!to || s.no <= to) && (!onlySet || onlySet[s.no]); });
  var left = {}; types.forEach(function (t) { left[t] = shuf ? shuffleArr(scope) : scope.slice(); });   /* 섞기를 끄면 문장 번호 순서대로 */
  var out = [], ti = 0, guard = 0;
  while (out.length < n && types.length && guard++ < 600) {
    var t = types[ti % types.length], made = null;
    while (left[t].length && !made) { var s = left[t].shift(); made = ptMake(t, s, P, limit); }
    if (made) { made.t = t; out.push(made); ti++; } else { types.splice(ti % types.length, 1); }
  }
  return out;
}
function ptAvail(pass, from, to) {
  var sents = ptSents(pass), P = ptPool(sents), out = {}, f = Number(from) || 0, t0 = Number(to) || 0;
  PT_TYPES.forEach(function (ty) { var c = 0; sents.forEach(function (s) { if ((f && s.no < f) || (t0 && s.no > t0)) return; if (ptMake(ty[0], s, P, PT_LIMIT)) c++; }); out[ty[0]] = c; });
  return out;
}
function ptPracticeOf(pass, p) {
  var sentsN = (pass.sentences || []).length;
  if (!sentsN) fail('이 자료에는 지문 문장이 없어요.');
  if (p.test) {   /* 선생님 연습: 지문테스트와 같은 설정으로 문제를 만들어 주고, 풀이·채점은 화면에서만 해요 (기록 없음) */
    var tc = ptCfg(), tav = ptAvail(pass, tc.from, tc.to), tt = tc.types.filter(function (k) { return tav[k] > 0; });
    var tq = tt.length ? ptBuild(pass, { types: tt, n: tc.count, from: tc.from, to: tc.to, limit: tc.limit, shuf: 1 }) : [];
    if (tq.length < PT_MIN_Q) fail('이 지문으로는 지문테스트를 만들 수 없어요. (만들 수 있는 문제가 ' + PT_MIN_Q + '개보다 적어요)');
    tq.forEach(function (q) { q.lim = tc.time * (q.k === 'ord' ? 2 : 1); });
    return { pid: pass._id, title: pass.title || '', qs: tq, cfg: { time: tc.time, count: tq.length } };
  }
  var from = Number(p.from) || 0, to = Number(p.to) || 0, avail = ptAvail(pass, from, to);
  if (p.infoOnly) return { pid: pass._id, title: pass.title || '', sents: sentsN, avail: avail };
  var m = String(p.mode || 'mix'), types;
  if (m === 'mix') types = PT_TYPES.map(function (t) { return t[0]; }).filter(function (k) { return avail[k] > 0; });
  else if (PT_TYPES.some(function (t) { return t[0] === m; })) types = [m]; else fail('알 수 없는 방식이에요.');
  var qs = ptBuild(pass, { types: types, n: p.n, from: from, to: to, shuf: p.shuf, only: p.only });
  if (!qs.length) fail('이 방식으로 만들 수 있는 문제가 없어요. 다른 방식이나 범위를 골라 보세요.');
  return { pid: pass._id, title: pass.title || '', sents: sentsN, avail: avail, qs: qs };
}
STUDENT.ptPractice = function (p) { var me = auth(p); return ptPracticeOf(activePassage(me.cid), p); };
TEACHER.ptPractice = function (p) { tauth(p); return ptPracticeOf(activePassage(cidOf(p)), p); };
/* ===== 지문테스트: 지문 문장으로 점수가 기록되는 시험 (ptt*) =====
 * 문제는 ptBuild가 만들고, 정답·채점·시간은 서버가 맡아요(정답은 학생 화면으로 안 보내요). 진행은 '지문테스트' 탭에 저장해서 새로고침해도 이어 풀어요.
 * 점수(1000점): 정답 700 + 속도 150(정답일 때만) + 연속 정답 150. 도전 횟수의 평균이 점수예요. */
var PT_GRACE = 2500, PT_MIN_Q = 3;
function ptRevealed(cid) { return String(setting('pv_' + cid)) === '1'; }
function ptCfg() {
  var s = S(), ty = String(s.ptTypes || '').split(',').filter(function (x) { return PT_TYPES.some(function (t) { return t[0] === x; }); });
  if (!ty.length) ty = PT_TYPES.map(function (t) { return t[0]; });
  return { retries: Number(s.ptRetries) || 0, count: Number(s.ptCount) || 10, time: Number(s.ptTime) || 40, from: Number(s.ptFrom) || 0, to: Number(s.ptTo) || 0, limit: Number(s.ptLimit) || PT_LIMIT, types: ty };
}
function ptRowsOf(cid, no, pid) { return rows('지문테스트').filter(function (r) { return String(r.cid) === String(cid) && Number(r.no) === Number(no) && String(r.pid) === String(pid) && r.state !== 'void'; }); }
function ptSummary(q) {
  var t = '';
  if (q.k === 'clz') t = q.pre + '____' + q.post; else if (q.k === 'mean') t = q.pre + '[' + q.mid + ']' + q.post;
  else if (q.k === 'ko') t = q.part ? q.ch.map(function (c, i) { return i === q.ci ? '[' + c + ']' : c; }).join(' ') : q.en;
  else if (q.k === 'en') t = q.ko + (q.part ? ' ▶ ' + q.hint : ''); else t = q.ko;
  return t.length > 140 ? t.slice(0, 140) + '…' : t;
}
function ptAnswerText(q) { return q.k === 'ord' ? q.en : (q.choices ? q.choices[q.ans] : ''); }
/* 학생 화면에 보내는 문제 (정답·설명·원문은 빼요) */
function ptPubQ(q, i, left) {
  var o = { i: i, k: q.k, lim: q.lim, left: left };
  if (q.choices) o.choices = q.choices;
  if (q.k === 'ord') { o.ko = q.ko; o.parts = q.parts; }
  else if (q.k === 'clz') { o.pre = q.pre; o.post = q.post; o.ko = q.ko; }
  else if (q.k === 'mean') { o.pre = q.pre; o.mid = q.mid; o.post = q.post; }
  else if (q.k === 'ko') { o.part = q.part; if (q.part) { o.ch = q.ch; o.ci = q.ci; } else o.en = q.en; }
  else if (q.k === 'en') { o.part = q.part; o.ko = q.ko; if (q.part) o.hint = q.hint; }
  return o;
}
function ptNewRun(me, pass, cfg, attempt) {
  var qs = ptBuild(pass, { types: cfg.types, n: cfg.count, from: cfg.from, to: cfg.to, limit: cfg.limit, shuf: 1 });
  if (qs.length < PT_MIN_Q) fail('이 지문으로는 지문테스트를 만들 수 없어요. (만들 수 있는 문제가 ' + PT_MIN_Q + '개보다 적어요)');
  qs.forEach(function (q) { q.lim = cfg.time * (q.k === 'ord' ? 2 : 1); });
  return { cid: String(me.cid), no: me.no, pid: String(pass._id), attempt: attempt, qs: qs, qi: 0, qStart: now(), rec: [], miss: {}, log: [], streak: 0, fe: Number(setting('fe_' + me.cid)) || 0, bf: Number(setting('bf_' + me.cid)) || 0 };
}
function ptScore(run) {
  var N = run.qs.length, c = 0, s = 0, k = 0, km = 0, j;
  if (!N) return 0;
  run.rec.forEach(function (r) { if (r.ok) { c++; s += r.sp; k += r.sk; } });
  for (j = 0; j < N; j++) km += Math.min(j + 1, 3) / 3;
  return Math.max(0, Math.min(1000, Math.round(700 * c / N + 150 * s / N + (km ? 150 * k / km : 0))));
}
/* 문제 하나를 끝내요 (ms = 걸린 시간, tNext = 다음 문제를 시작한 시각) */
function ptResolve(run, q, ok, ms, tNext, why) {
  var L = q.lim * 1000, sp = 0, sk = 0, key = q.key || ('문장 ' + q.sn + '번');
  if (ok) { run.streak = (run.streak || 0) + 1; sk = Math.min(run.streak, 3) / 3; sp = ms <= L * 0.25 ? 1 : Math.max(0, 1 - (ms - L * 0.25) / (L * 0.75)); } else { run.streak = 0; run.miss[key] = (run.miss[key] || 0) + 1; }
  run.rec.push({ ok: ok ? 1 : 0, sp: sp, sk: sk, ms: Math.round(ms) });
  run.log.push({ ok: ok ? 1 : 0, k: q.k, sn: q.sn, key: key, p: ptSummary(q), a: ptAnswerText(q), why: why || '' });
  run.qi++; run.qStart = tNext;
}
function ptTick(run, t) {   /* 시간이 지난 문제는 틀린 것으로 넘겨요 (화면을 닫았다 와도 시간은 흘러요) */
  while (run.qi < run.qs.length) { var q = run.qs[run.qi], end = run.qStart + q.lim * 1000 + PT_GRACE; if (t <= end) break; ptResolve(run, q, false, q.lim * 1000, end, 'time'); }
}
function ptSave(ctx) { ctx.row.run = JSON.stringify(ctx.run); ctx.row.updatedAt = now(); putRow('지문테스트', ctx.row); }
function ptFinalize(ctx, closed) {
  var run = ctx.run, score = ptScore(run), okN = run.rec.filter(function (r) { return r.ok; }).length;
  ctx.fin = { score: score, correct: okN, count: run.qs.length, attempt: run.attempt, closed: closed ? 1 : 0, log: run.log };
  var row = ctx.row; row.state = closed ? 'closed' : 'done'; row.score = score; row.correct = okN; row.count = run.qs.length; row.miss = JSON.stringify(run.miss); row.log = JSON.stringify(run.log); row.run = ''; row.updatedAt = now(); putRow('지문테스트', row);
  cdel('ptr:' + run.pid); cdel('ov'); ctx.run = null;
}
function ptCtx(me) {
  if (RUNTIME !== 'server') fail('지문테스트는 교실 서버에서만 할 수 있어요.');
  var pass = activePassage(me.cid), ctx = { me: me, pass: pass, cfg: ptCfg(), t: now(), run: null, row: null, rs: ptRowsOf(me.cid, me.no, pass._id) };
  var act = ctx.rs.filter(function (r) { return r.state === 'run'; })[0];
  if (act) { var rr = J(act.run, null); if (rr) { ctx.row = act; ctx.run = rr; } }
  if (ctx.run && wqVoided(ctx.run, me.cid)) {   /* 선생님이 교사주도로 바꾸거나 모두를 대기실로 불렀을 때: 그 도전은 없던 일로 하고 기회도 돌려줘요 */
    ctx.row.state = 'void'; ctx.row.run = ''; ctx.row.updatedAt = now(); putRow('지문테스트', ctx.row); ctx.run = null; ctx.voided = 1; return ctx;
  }
  if (ctx.run) { ptTick(ctx.run, ctx.t); if (ctx.run.qi >= ctx.run.qs.length) ptFinalize(ctx, false); else ptSave(ctx); }
  return ctx;
}
function ptResultOf0(ctx, fin) {
  var rs = ptRowsOf(ctx.me.cid, ctx.me.no, ctx.pass._id), rev = ptRevealed(ctx.me.cid) || ssRevNow(ctx.me, 'pt', ctx.pass._id, fin.attempt);
  return { score: fin.score, correct: fin.correct, count: fin.count, attempt: fin.attempt, closed: fin.closed, avg: wqAvgOf(rs, 'pt'), used: rs.filter(function (r) { return r.state !== 'run'; }).length, max: 1 + ctx.cfg.retries, revealed: rev ? 1 : 0,
    wrong: fin.log.filter(function (x) { return !x.ok; }).map(function (x) { var o = { k: x.k, sn: x.sn, p: x.p }; if (rev) o.a = x.a; return o; }) };
}
function ptOut(ctx, extra) {
  var o = extra || {}; o.ok = true;
  if (ctx.voided) { o.voided = 1; o.msg = '선생님이 화면을 바꿔서 이번 도전은 없던 일로 했어요. 도전 기회는 그대로예요.'; return o; }
  if (ctx.fin) { o.done = 1; o.result = ptResultOf(ctx, ctx.fin); return o; }
  var run = ctx.run, q = run.qs[run.qi]; o.q = ptPubQ(q, run.qi, Math.max(0, q.lim * 1000 - (ctx.t - run.qStart))); o.prog = { done: run.qi, total: run.qs.length }; o.streak = run.streak || 0; o.attempt = run.attempt;
  return o;
}
STUDENT.ptState = function (p) {
  var me = auth(p), pass = activePassage(me.cid), cfg = ptCfg(), rs = ptRowsOf(me.cid, me.no, pass._id), used = rs.filter(function (r) { return r.state !== 'run'; }).length, act = rs.some(function (r) { return r.state === 'run'; });
  var av = ptAvail(pass, cfg.from, cfg.to), can = 0; cfg.types.forEach(function (k) { can += av[k] || 0; });
  return { server: RUNTIME === 'server' ? 1 : 0, locked: RUNTIME === 'server' && liveMode(me.cid) === 'lock' ? 1 : 0, enough: can >= PT_MIN_Q ? 1 : 0, max: 1 + cfg.retries, used: used, active: act ? 1 : 0, avg: wqAvgOf(rs), scores: rs.filter(function (r) { return r.state === 'done' || r.state === 'closed'; }).map(function (r) { return Number(r.score) || 0; }), revealed: ptRevealed(me.cid) ? 1 : 0, cfg: { time: cfg.time, count: cfg.count } };
};
STUDENT.ptStart = function (p) {
  var me = auth(p);
  if (RUNTIME !== 'server') fail('지문테스트는 교실 서버에서만 할 수 있어요.');
  if (liveMode(me.cid) === 'lock') fail('지금은 선생님 화면을 따라가는 시간이라 지문테스트를 할 수 없어요.');
  var ctx = ptCtx(me);
  if (ctx.run || ctx.fin) return ptOut(ctx, { resumed: ctx.run ? 1 : 0 });
  if (ctx.voided) return ptOut(ctx);
  var used = ctx.rs.filter(function (r) { return r.state !== 'run'; }).length;
  if (used >= 1 + ctx.cfg.retries && !ssFree(me.cid)) fail('도전 기회를 모두 썼어요. 지문퀴즈로 연습해 보세요.');
  var run = ptNewRun(me, ctx.pass, ctx.cfg, used + 1); ctx.run = run; ctx.t = now();
  if (ssFree(me.cid)) ssStartLog(me, 'pt', String(ctx.pass._id), run.attempt);
  ctx.row = { cid: me.cid, no: me.no, pid: String(ctx.pass._id), attempt: run.attempt, state: 'run', score: '', correct: '', count: run.qs.length, miss: '', log: '', run: JSON.stringify(run), updatedAt: now() };
  putRow('지문테스트', ctx.row);
  ctx.row = findRowBy('지문테스트', 5, function (v) { return String(v[0]) === String(me.cid) && Number(v[1]) === Number(me.no) && String(v[2]) === String(ctx.pass._id) && Number(v[3]) === run.attempt && String(v[4]) === 'run'; });
  return ptOut(ctx, { resumed: 0 });
};
STUDENT.ptAnswer = function (p) {
  var me = auth(p), ctx = ptCtx(me); if (!ctx.run) return ptOut(ctx, { gone: ctx.fin || ctx.voided ? 0 : 1 });
  var run = ctx.run, q = run.qs[run.qi], t = ctx.t;
  if (Number(p.i) !== run.qi) return ptOut(ctx, { stale: 1 });
  var late = p.timeout ? true : t - run.qStart > q.lim * 1000 + PT_GRACE, ok = false;
  if (!late) {
    if (q.k === 'ord') { var sq = Array.isArray(p.seq) ? p.seq.map(Number) : []; ok = sq.length === q.ans.length && sq.every(function (v, i) { return v === q.ans[i]; }); }
    else { var c = Math.floor(Number(p.c)); if (!(c >= 0 && c < q.choices.length)) return ptOut(ctx, { ignored: 1 }); ok = c === q.ans; }
  }
  ptResolve(run, q, ok, Math.min(t - run.qStart, q.lim * 1000), t, late ? 'time' : '');
  var ex = { correct: ok ? 1 : 0, timeout: late ? 1 : 0 };
  if (run.qi >= run.qs.length) ptFinalize(ctx, false); else { ctx.t = t; ptSave(ctx); }
  return ptOut(ctx, ex);
};
STUDENT.ptClose = function (p) {
  var me = auth(p), ctx = ptCtx(me); if (!ctx.run) return ptOut(ctx, {});
  var run = ctx.run; while (run.qi < run.qs.length) ptResolve(run, run.qs[run.qi], false, run.qs[run.qi].lim * 1000, ctx.t, 'close');
  ptFinalize(ctx, true); return ptOut(ctx, {});
};
STUDENT.ptResult = function (p) {
  var me = auth(p), pass = activePassage(me.cid), rs = ptRowsOf(me.cid, me.no, pass._id).filter(function (r) { return r.state === 'done' || r.state === 'closed'; });
  if (!rs.length) return { ok: true, none: 1 };
  rs.sort(function (a, b) { return Number(b.attempt) - Number(a.attempt); });
  var r = rs[0], ctx = { me: me, pass: pass, cfg: ptCfg() };
  if (p.rev) ssAnsMark(me, 'pt', String(pass._id), Number(r.attempt));
  return { ok: true, result: ptResultOf(ctx, { score: Number(r.score) || 0, correct: Number(r.correct) || 0, count: Number(r.count) || 0, attempt: Number(r.attempt), closed: r.state === 'closed' ? 1 : 0, log: J(r.log, []) }) };
};
function ptBoard(pid) {
  var hit = cget('ptr:' + pid); if (hit) return hit;
  var info = {}, acc = {};
  stuRows().forEach(function (r) { info[String(r.cid) + ':' + Number(r.no)] = { nick: String(r.nick), av: avNorm(r.avatar) }; });
  rows('지문테스트').forEach(function (r) {
    if (String(r.pid) !== String(pid) || (r.state !== 'done' && r.state !== 'closed')) return;
    var k = String(r.cid) + ':' + Number(r.no); if (!info[k]) return; var a = acc[k] = acc[k] || { s: 0, n: 0, at: 0, mx: 0, bt: ssHasRun(r.cid, r.no, 'pt', pid) };
    a.s += Number(r.score) || 0; a.n++; a.mx = Math.max(a.mx, Number(r.score) || 0); a.at = Math.max(a.at, Number(r.updatedAt) || 0);
  });
  var list = Object.keys(acc).map(function (k) { return { k: k, nick: info[k].nick, av: info[k].av, score: acc[k].bt ? acc[k].mx : Math.round(acc[k].s / acc[k].n), at: acc[k].at }; });
  list.sort(function (a, b) { return b.score - a.score || a.at - b.at || (a.k < b.k ? -1 : 1); });
  list.forEach(function (r, i) { r.rank = i + 1; });
  cput('ptr:' + pid, list, 30); return list;
}
STUDENT.ptRank = function (p) {
  var me = auth(p), pass = activePassage(me.cid), all = ptBoard(pass._id), mk = String(me.cid) + ':' + Number(me.no), mine = null;
  all.forEach(function (r) { if (r.k === mk) mine = { rank: r.rank, score: r.score }; });
  return { pid: String(pass._id), list: all.slice(0, 10).map(function (r) { return { rank: r.rank, nick: r.nick, av: r.av, score: r.score, me: r.k === mk }; }), total: all.length, mine: mine };
};
/* 지문테스트 현황(선생님): 숫자 띠 · 많이 틀린 핵심표현 TOP · 핵심표현별 틀린 정도 · 학생별 표 */
TEACHER.ptBoard = function (p) {
  tauth(p); var cid = String(cidOf(p)), c = getClass(cid), cfg = ptCfg(), max = 1 + cfg.retries;
  var out = { cid: cid, className: c.name, pid: '', title: '', max: max, unl: ssFree(cid) ? 1 : 0, roster: [], stats: { students: 0, tried: 0, running: 0, done: 0, avg: null, attempts: 0, online: 0 }, top: [], keys: [], revealed: ptRevealed(cid) ? 1 : 0, at: now() };
  if (!c.activePid) return out;
  var pid = String(c.activePid), pass = null; try { pass = loadPassage(pid); } catch (e) {}
  out.pid = pid; out.title = pass ? String(pass.title || '') : ''; out.vocab = pass && pass.kind === 'vocab' ? 1 : 0;
  var rs = rows('지문테스트').filter(function (r) { return String(r.cid) === cid && String(r.pid) === pid && !isHidNo(r.no) && r.state !== 'void'; }), byNo = {}, kk = {}, sum = 0, sn = 0, onm = classOnMap(cid);
  rs.forEach(function (r) { (byNo[Number(r.no)] = byNo[Number(r.no)] || []).push(r); });
  stuRows().filter(function (r) { return String(r.cid) === cid; }).sort(function (a, b) { return Number(a.no) - Number(b.no); }).forEach(function (s0) {
    var a = (byNo[Number(s0.no)] || []).sort(function (x, y) { return Number(x.attempt) - Number(y.attempt); }), done = a.filter(function (r) { return r.state === 'done' || r.state === 'closed'; }), run = a.filter(function (r) { return r.state === 'run'; })[0], avg = wqAvgOf(a);
    var o = { no: Number(s0.no), nick: String(s0.nick), status: run ? 'run' : done.length ? 'done' : 'none', scores: done.map(function (r) { return Number(r.score) || 0; }), closed: done.map(function (r) { return r.state === 'closed' ? 1 : 0; }), avg: avg, used: a.length, max: max, prog: null, on: onm[Number(s0.no)] ? 1 : 0, at: Number((run || done[done.length - 1] || {}).updatedAt) || 0 };
    if (run) { var rr = J(run.run, null); if (rr) o.prog = { done: rr.qi, total: rr.qs.length }; }
    o.aft = ssAftOf(cid, o.no, 'pt', pid, done);
    done.forEach(function (r) { J(r.log, []).forEach(function (x) { var k = String(x.key || ''); if (!k) return; var e = kk[k] = kk[k] || { key: k, n: 0, miss: 0 }; e.n++; if (!x.ok) e.miss++; }); });
    if (avg != null) { sum += avg; sn++; }
    out.roster.push(o); out.stats.attempts += a.length; if (o.status !== 'none') out.stats.tried++; if (o.status === 'run') out.stats.running++; if (o.status === 'done') out.stats.done++;
  });
  out.stats.students = out.roster.length; out.stats.avg = sn ? Math.round(sum / sn) : null; out.stats.online = classOnline(cid).online;
  var list = Object.keys(kk).map(function (k) { return kk[k]; }).filter(function (e) { return e.miss > 0; }).sort(function (x, y) { return y.miss - x.miss || y.miss / y.n - x.miss / x.n; });
  out.top = list.slice(0, 5).map(function (e) { return { key: e.key, n: e.miss, of: e.n }; }); out.keys = list.slice(0, 12).map(function (e) { return { key: e.key, n: e.miss, of: e.n }; });
  return out;
};
TEACHER.ptReveal = function (p) { tauth(p); var c = getClass(cidOf(p)); setSetting('pv_' + c.id, p.on ? '1' : '0'); return TEACHER.state(p); };

/* ===================== 글의 흐름 배열(기차 놀이) + 문제 풀기가 열리는 조건 =====================
 * 핵심 화면 맨 아래 "확인하기"에서 글의 흐름(core.flow) 설명 카드를 순서대로 놓아요. 서버는 '흐름기록' 탭에 학생·자료마다 한 줄:
 * tries = 틀린 횟수(출발을 눌러 틀린 번호), done = 완성. 점수·랭킹은 없어요. 교사는 시도 횟수만 봐요. */
function flowCount(pass) { return ((pass && pass.core && pass.core.flow) || []).length; }
function flowRowOf(cid, no, pid) { return rows('흐름기록').filter(function (r) { return String(r.cid) === String(cid) && Number(r.no) === Number(no) && String(r.pid) === String(pid); })[0]; }
STUDENT.flowAnswer = function (p) {
  var me = auth(p); if (RUNTIME !== 'server') return { ok: true, rec: 0 };
  var pass = activePassage(me.cid), n = flowCount(pass); if (n < 3) fail('이 자료에는 글의 흐름 문제가 없어요.');
  var order = Array.isArray(p.order) ? p.order.map(function (v) { return v === null || v === undefined || v === '' ? -1 : Math.floor(Number(v)); }) : [];
  if (order.length !== n) fail('모든 칸에 카드를 놓아야 해요.');
  var slots = order.map(function (v, k) { return v === k; }), ok = slots.every(Boolean);
  var row = flowRowOf(me.cid, me.no, pass._id) || { cid: String(me.cid), no: Number(me.no), pid: String(pass._id), tries: 0, done: 0 };
  if (Number(row.done)) return { ok: ok, slots: slots, done: 1, tries: Number(row.tries) || 0 };
  if (ok) row.done = 1; else row.tries = (Number(row.tries) || 0) + 1;
  row.updatedAt = now(); putRow('흐름기록', row);
  return { ok: ok, slots: slots, done: ok ? 1 : 0, tries: Number(row.tries) || 0 };
};
/* 단어퀴즈·지문퀴즈(학생이 혼자 연습하는 퀴즈)를 끝까지 풀었다고 알려 오면 기록해요. 끝까지 = 결과 화면까지 간 것(틀린 문제만 다시는 안 셈). 너무 짧은 퀴즈(5문제 미만)는 안 쳐요. */
/* 지문 분석 보기 방식: 학생이 고른 것(읽기·대조·한 문장)을 서버에 기억해서 다른 기기에서 들어와도 그대로예요 */
function rmOf(me) { var r = rows('보기방식').filter(function (x) { return String(x.cid) === String(me.cid) && Number(x.no) === Number(me.no); })[0]; return r && RD_MODES.indexOf(String(r.mode)) >= 0 ? String(r.mode) : ''; }
STUDENT.readMode = function (p) {
  var me = auth(p), m = String(p.mode || ''); if (RD_MODES.indexOf(m) < 0) fail('보기 방식이 올바르지 않아요.');
  var row = rows('보기방식').filter(function (x) { return String(x.cid) === String(me.cid) && Number(x.no) === Number(me.no); })[0] || { cid: String(me.cid), no: Number(me.no), mode: '' };
  row.mode = m; row.updatedAt = now(); putRow('보기방식', row);
  return { mode: m };
};
STUDENT.quizDone = function (p) {
  var me = auth(p); if (RUNTIME !== 'server') return { ok: true, rec: 0 };
  var kind = String(p.kind), total = Math.floor(Number(p.total)), right = Math.floor(Number(p.right));
  if (kind !== 'wq' && kind !== 'pq') fail('알 수 없는 퀴즈예요.');
  if (!(total >= 1 && total <= 200) || !(right >= 0 && right <= total)) fail('결과가 올바르지 않아요.');
  var pass = activePassage(me.cid), pid = String(pass._id), need = 5;
  if (kind === 'wq') need = Math.min(5, (pass.vocab || []).length);
  else { var av = ptAvail(pass, 0, 0), can = 0; PT_TYPES.forEach(function (t) { can += av[t[0]] || 0; }); need = Math.max(1, Math.min(5, can)); }
  if (total < need) return { ok: false, short: 1, need: need };
  var row = rows('퀴즈완료').filter(function (r) { return String(r.cid) === String(me.cid) && Number(r.no) === Number(me.no) && String(r.pid) === pid && String(r.kind) === kind; })[0] || { cid: String(me.cid), no: Number(me.no), pid: pid, kind: kind, n: 0, best: 0 };
  row.n = (Number(row.n) || 0) + 1; row.best = Math.max(Number(row.best) || 0, Math.round(right / total * 100)); row.updatedAt = now(); putRow('퀴즈완료', row);
  return { ok: true, n: Number(row.n), best: Number(row.best) };
};
/* 문제 풀기(STEP 5)가 열리는 조건 4가지: 단어테스트 · 지문테스트(끝내거나 그만둔 기록) · 구문 익힘 · 글의 흐름 배열. 그중 N가지(교사 옵션 gMin) 이상 달성하면 열려요.
 * 교사 옵션(gWq·gPt·gSx·gFl)으로 조건을 하나씩 뺄 수 있고, 자료에 해당 문제가 없으면 저절로 빠져요. 서버 수업에서만(집 복습·구글은 예전 규칙). */
STUDENT.quizGate = function (p) {
  var me = auth(p), out0 = { on: 0, items: [], need: 0, flow: { done: 0, tries: 0 } };
  if (RUNTIME !== 'server') return out0;
  var pass; try { pass = activePassage(me.cid); } catch (e) { return out0; }
  return gateCalc(me, pass, null, null);
};
/* 문제 풀기 조건 계산. mineX(탭)·frX(흐름 줄)를 주면 미리 모아 둔 기록으로 계산해요(자율학습 현황이 한꺼번에 셀 때) */
function gateCalc(me, pass, mineX, frX) {
  var out = { on: 0, items: [], need: 0, flow: { done: 0, tries: 0 } };
  if (pass.kind === 'vocab') return out;
  var st = S(), pid = String(pass._id), mine = mineX || function (tab) { return rows(tab).filter(function (r) { return String(r.cid) === String(me.cid) && Number(r.no) === Number(me.no) && String(r.pid) === pid; }); };
  var fr = mineX ? frX : flowRowOf(me.cid, me.no, pid); out.flow = { done: fr && Number(fr.done) ? 1 : 0, tries: fr ? Number(fr.tries) || 0 : 0 };
  out.on = 1;
  var qd = mine('퀴즈완료'), qn = function (k) { return qd.filter(function (r) { return String(r.kind) === k; }).reduce(function (a, r) { return a + (Number(r.n) || 0); }, 0); };
  var tn = function (tab) { return mine(tab).filter(function (r) { return r.state === 'done' || r.state === 'closed'; }).length; };   /* 끝낸(또는 그만둔) 시험 기록 수 */
  if (Number(st.gWq) && (pass.vocab || []).length >= 4) { var wd = tn('단어퀴즈'); out.items.push({ k: 'wq', label: '단어테스트 보기', done: wd > 0, sub: wd > 0 ? '단어테스트를 봤어요 (' + wd + '번)' : '단어 화면의 단어테스트를 끝까지 봐요' }); }
  if (Number(st.gPt)) { var cfg = ptCfg(), av = ptAvail(pass, cfg.from, cfg.to), can = 0; cfg.types.forEach(function (k) { can += av[k] || 0; });
    if (can >= PT_MIN_Q) { var pd = tn('지문테스트'); out.items.push({ k: 'pt', label: '지문테스트 보기', done: pd > 0, sub: pd > 0 ? '지문테스트를 봤어요 (' + pd + '번)' : '지문 화면의 지문테스트를 끝까지 봐요' }); } }
  if (Number(st.gSx)) { var X = pass.syntax || [], lists = X.map(sxDrillList), rs = mine('구문기록'), tot = 0, dn = 0;
    X.forEach(function (x, i) { var L = lists[i]; if (!L.length) return; tot++; if (L.every(function (it) { return rs.some(function (r) { return Number(r.si) === i && Number(r.k) === it.k && Number(r.done); }); })) dn++; });
    if (tot) out.items.push({ k: 'sx', label: '구문 ' + tot + '개 익히기', done: dn >= tot, sub: dn + ' / ' + tot + '개 익혔어요' }); }
  if (Number(st.gFl) && flowCount(pass) >= 3) out.items.push({ k: 'fl', label: '글의 흐름 배열 완성', done: !!out.flow.done, sub: out.flow.done ? '완성했어요' : '핵심 화면 맨 아래에서' });
  out.need = Math.max(1, Math.min(out.items.length, Number(st.gMin) || out.items.length));
  if (!out.items.length) out.on = 0;
  return out;
}
/* ===================== 구문 확인하기 (구문 보기의 틀린 곳 고치기 · 해석 보고 영작) =====================
 * 자료의 syntax[].drill 문제를 학생이 풀면 '구문기록' 탭에 (학생·자료·구문·문제)마다 한 줄씩 남겨요: tries = 틀린 횟수, done = 맞힘.
 * 정답 판정은 서버가 자기 자료로 다시 해요(화면이 보낸 "맞았다"는 말은 믿지 않아요). 한 구문의 문제를 모두 맞히면 그 구문은 '익힌 구문'. 점수·랭킹에는 안 넣어요. */
function sxNormTxt(s) { return String(s || '').toLowerCase().replace(/[.,!?;:"“”]/g, '').replace(/\s+/g, ' ').trim(); }
function sxFixParts(d) { var m = /\[\[([^\]|]+)\|([^\]|]+)\]\]/.exec(String((d && d.text) || '')); return m ? { bad: m[1].trim(), right: m[2].trim() } : null; }
function sxDrillList(x) { var out = []; ((x && x.drill) || []).forEach(function (d, k) { if (d && (d.type === 'fix' || d.type === 'write')) out.push({ k: k, d: d }); }); return out; }
function sxRowsOf(cid, pid) { return rows('구문기록').filter(function (r) { return String(r.cid) === String(cid) && String(r.pid) === String(pid); }); }
/* ---- 구문 확인 문제를 학생에게 보낼 때 정답을 가리는 도구 ---- */
function sxSeedShuffle(arr, seed) {   /* 같은 (자료·구문·문제)면 늘 같은 순서로 섞어요 → 다시 불러도 보기 순서가 안 바뀌어요 */
  var a = arr.slice(), x = hashSeed(String(seed)) || 1, i, j, t;
  for (i = a.length - 1; i > 0; i--) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; j = x % (i + 1); t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function sxChunksOf(d) { return (d.chunks && d.chunks.length) ? d.chunks.map(String) : String(d.en || '').trim().split(/\s+/).filter(Boolean); }
function sxWritePerm(pid, si, k, n) {   /* perm[j] = 원래 조각 번호가 j번째 자리에 놓임 (원래 순서 그대로는 피함) */
  var idx = [], i, p, t; for (i = 0; i < n; i++) idx.push(i);
  p = sxSeedShuffle(idx, pid + '|w|' + si + '|' + k);
  if (n > 1 && p.every(function (v, q) { return v === q; })) { t = p[0]; p[0] = p[1]; p[1] = t; }
  return p;
}
function sxFixOpts(pid, si, k, d, fp) {
  var o = (d.opts && d.opts.length) ? d.opts.map(String) : [fp.bad];
  if (o.indexOf(fp.right) < 0) o.push(fp.right);
  o = o.filter(function (x, i) { return o.indexOf(x) === i; });
  var sh = sxSeedShuffle(o, pid + '|o|' + si + '|' + k);
  if (sh.length > 1 && sh.join('|') === o.join('|')) sh.push(sh.shift());   /* 원래 순서(정답이 앞일 수 있음) 그대로는 피함 */
  return sh;
}
/* 틀린 부분이 들어 있는 문장(표시 없이)과, 그 틀린 부분이 몇 번째 낱말인지(서버만 알아요) */
function sxFixPlain(d) {
  var t = String((d && d.text) || ''), m = /^([\s\S]*?)\[\[([^\]|]+)\|([^\]|]+)\]\]([\s\S]*)$/.exec(t); if (!m) return null;
  var bad = m[2].trim(), right = m[3].trim(), plain = m[1] + bad + m[4], b0 = m[1].length, b1 = b0 + bad.length, toks = [], re = /\S+/g, x, at = -1, n = 0, fixed = '';
  while ((x = re.exec(plain))) { var s0 = x.index, e0 = s0 + x[0].length; if (e0 > b0 && s0 < b1) { if (at < 0) at = toks.length; n++; } toks.push(x[0]); }
  if (at < 0) return null;
  fixed = toks.slice(at, at + n).join(' ').replace(bad, right);
  return { plain: plain, bad: bad, right: right, at: at, n: n, fixed: fixed, why: String(d.why || '') };
}
function sxPublic(pass) {
  var pid = String(pass._id);
  return (pass.syntax || []).map(function (x, si) {
    var o = {}, key; for (key in x) o[key] = x[key];
    o.drill = (x.drill || []).map(function (d, k) {
      if (!d) return d;
      if (d.type === 'fix') { var fx = sxFixPlain(d); return { type: 'fix', sv: 1, text: fx ? fx.plain : '', opts: fx ? sxFixOpts(pid, si, k, d, { bad: fx.bad, right: fx.right }) : [] }; }
      if (d.type === 'write') { var ch = sxChunksOf(d), pm = sxWritePerm(pid, si, k, ch.length); return { type: 'write', sv: 1, ko: String(d.ko || ''), chunks: pm.map(function (i) { return ch[i]; }) }; }
      return d;
    });
    return o;
  });
}
/* 맞힌 문제에만 돌려주는 정답 정보(정답 낱말·해설·영작 순서) */
function sxReveal(pass, si, k) {
  var d = ((pass.syntax || [])[si] || {}).drill; d = d && d[k]; if (!d) return {};
  if (d.type === 'fix') { var fx = sxFixPlain(d); return fx ? { right: fx.right, why: fx.why, at: fx.at, n: fx.n, fixed: fx.fixed } : {}; }
  var ch = sxChunksOf(d), pm = sxWritePerm(String(pass._id), si, k, ch.length), seq = [], i;
  for (i = 0; i < ch.length; i++) seq.push(pm.indexOf(i));
  return { seq: seq };
}
STUDENT.synState = function (p) {
  var me = auth(p), pass = activePassage(me.cid), items = {};
  sxRowsOf(me.cid, pass._id).filter(function (r) { return Number(r.no) === Number(me.no); }).forEach(function (r) { var o = items[r.si] = items[r.si] || {}; var one = o[r.k] = { done: Number(r.done) ? 1 : 0, tries: Number(r.tries) || 0 }; if (one.done && RUNTIME === 'server') { var rv = sxReveal(pass, Number(r.si), Number(r.k)), kk; for (kk in rv) one[kk] = rv[kk]; } });
  return { server: RUNTIME === 'server' ? 1 : 0, pid: String(pass._id), items: items };
};
STUDENT.synAnswer = function (p) {
  var me = auth(p); if (RUNTIME !== 'server') return { ok: true, rec: 0 };
  var pass = activePassage(me.cid), si = Math.floor(Number(p.si)), k = Math.floor(Number(p.k)), x = (pass.syntax || [])[si], d = x && (x.drill || [])[k];
  if (!d || (d.type !== 'fix' && d.type !== 'write')) fail('없는 확인 문제예요.');
  var ok = false;
  if (d.type === 'fix' && p.tok !== undefined && p.tok !== null && p.tok !== '') {   /* 틀린 낱말 찾기: 눌린 낱말이 틀린 곳인지만 알려 줘요(기록 안 함, 정답은 안 알려 줌) */
    var fq = sxFixPlain(d), tk = Math.floor(Number(p.tok)); if (!fq) fail('없는 확인 문제예요.');
    var hit = tk >= fq.at && tk < fq.at + fq.n; return hit ? { hit: 1, at: fq.at, n: fq.n } : { hit: 0 };
  }
  if (d.type === 'fix') { var fp = sxFixParts(d); ok = !!fp && String(p.pick || '').trim() === fp.right; }
  else { var t = sxNormTxt(p.text); ok = !!t && (t === sxNormTxt(d.en) || (d.alts || []).some(function (a) { return t === sxNormTxt(a); })); }
  var row = sxRowsOf(me.cid, pass._id).filter(function (r) { return Number(r.no) === Number(me.no) && Number(r.si) === si && Number(r.k) === k; })[0];
  if (!row) row = { cid: String(me.cid), no: Number(me.no), pid: String(pass._id), si: si, k: k, ty: d.type, tries: 0, done: 0 };
  if (Number(row.done)) return Object.assign({ ok: ok, done: 1, tries: Number(row.tries) || 0 }, sxReveal(pass, si, k));   /* 이미 맞힌 문제는 그대로 */
  if (ok) row.done = 1; else row.tries = (Number(row.tries) || 0) + 1;
  row.updatedAt = now(); putRow('구문기록', row);
  return Object.assign({ ok: ok, done: ok ? 1 : 0, tries: Number(row.tries) || 0 }, ok ? sxReveal(pass, si, k) : {});   /* 맞힌 뒤에야 정답·해설을 보내요 */
};
TEACHER.synBoard = function (p) {
  tauth(p); var cid = String(cidOf(p)), c = getClass(cid);
  var out = { cid: cid, className: c.name, pid: '', title: '', syntax: [], roster: [], stats: { students: 0, tried: 0, mastered: 0, online: 0 }, per: [], top: [], at: now() };
  if (!c.activePid) return out;
  var pid = String(c.activePid), pass = null; try { pass = loadPassage(pid); } catch (e) {}
  out.pid = pid; out.title = pass ? String(pass.title || '') : ''; if (!pass || pass.kind === 'vocab') { out.vocab = 1; return out; }
  var X = pass.syntax || [], lists = X.map(sxDrillList); out.syntax = X.map(function (x, i) { return { title: String(x.title || ''), n: lists[i].length }; });
  var flowOn = flowCount(pass) >= 3, flowBy = {}; rows('흐름기록').forEach(function (r) { if (String(r.cid) === cid && String(r.pid) === pid) flowBy[Number(r.no)] = r; });
  out.flow = { on: flowOn ? 1 : 0, done: 0, tried: 0 };
  var rs = sxRowsOf(cid, pid).filter(function (r) { return !isHidNo(r.no); }), byNo = {}, onm = classOnMap(cid), per = X.map(function () { return { tried: 0, mastered: 0, fix: 0, write: 0 }; }), miss = {};
  rs.forEach(function (r) { (byNo[Number(r.no)] = byNo[Number(r.no)] || []).push(r); });
  var rosterRows = stuRows().filter(function (r) { return String(r.cid) === cid; }).sort(function (a, b) { return Number(a.no) - Number(b.no); });
  rosterRows.forEach(function (s0) {
    var mine = byNo[Number(s0.no)] || [], o = { no: Number(s0.no), nick: String(s0.nick), on: onm[Number(s0.no)] ? 1 : 0, sx: [], tries: 0 }, allDone = true, any = false;
    X.forEach(function (x, i) {
      var L = lists[i], rr = mine.filter(function (r) { return Number(r.si) === i; }), tr = 0, dn = 0;
      rr.forEach(function (r) { tr += Number(r.tries) || 0; if (Number(r.done)) dn++; if ((Number(r.tries) || 0) > 0) { var key = i + ':' + r.k, e = miss[key] = miss[key] || { si: i, k: Number(r.k), ty: String(r.ty), miss: 0, of: 0 }; e.miss += Number(r.tries) || 0; } });
      rr.forEach(function (r) { var key = i + ':' + r.k; (miss[key] = miss[key] || { si: i, k: Number(r.k), ty: String(r.ty), miss: 0, of: 0 }).of++; });
      var st = !L.length ? 'none' : (dn >= L.length ? 'done' : rr.length ? 'run' : 'none');
      if (L.length) { if (rr.length) { per[i].tried++; any = true; } if (st === 'done') per[i].mastered++; else allDone = false; rr.forEach(function (r) { if (String(r.ty) === 'fix') per[i].fix += Number(r.tries) || 0; else per[i].write += Number(r.tries) || 0; }); }
      o.sx.push({ st: st, tries: tr, done: dn, of: L.length }); o.tries += tr;
    });
    var hasAny = lists.some(function (L) { return L.length; });
    o.status = !hasAny ? 'none' : allDone ? 'done' : any ? 'run' : 'none';
    var fr0 = flowBy[Number(s0.no)]; o.fl = fr0 ? { st: Number(fr0.done) ? 'done' : 'run', tries: Number(fr0.tries) || 0 } : { st: 'none', tries: 0 };
    if (flowOn) { if (o.fl.st === 'done') out.flow.done++; if (o.fl.st !== 'none') out.flow.tried++; }
    out.roster.push(o); if (any) out.stats.tried++; if (hasAny && allDone) out.stats.mastered++;
  });
  out.per = per; out.stats.students = out.roster.length; out.stats.online = classOnline(cid).online;
  out.top = Object.keys(miss).map(function (k) { return miss[k]; }).filter(function (e) { return e.miss > 0; }).sort(function (a, b) { return b.miss - a.miss || b.miss / Math.max(1, b.of) - a.miss / Math.max(1, a.of); }).slice(0, 5).map(function (e) {
    var x = X[e.si] || {}, d = (x.drill || [])[e.k] || {}, fp = d.type === 'fix' ? sxFixParts(d) : null;
    return { si: e.si, title: String(x.title || ''), ty: e.ty, miss: e.miss, of: e.of, text: d.type === 'fix' ? String(d.text || '').replace(/\[\[([^\]|]+)\|([^\]|]+)\]\]/, '$1') : String(d.ko || '') };
  });
  return out;
};
/* 하이라이트: 구문 확인하기에서 많이 틀린 문제 (한 문제를 푼 학생 중 틀린 적 있는 학생 비율) */
function hlSynSection(cid, pass, win, hp) {
  var X = pass.syntax || [], by = {};
  sxRowsOf(cid, pass._id).filter(function (r) { return !isHidNo(r.no) && Number(r.updatedAt) >= win.start; }).forEach(function (r) { var key = r.si + ':' + r.k, e = by[key] = by[key] || { si: Number(r.si), k: Number(r.k), n: 0, wrong: 0, tries: 0 }; e.n++; if ((Number(r.tries) || 0) > 0) { e.wrong++; e.tries += Number(r.tries) || 0; } });
  return Object.keys(by).map(function (k) { return by[k]; }).filter(function (e) { return e.n >= hp.minN && e.wrong > 0; }).sort(function (a, b) { return b.wrong / b.n - a.wrong / a.n || b.tries - a.tries; }).slice(0, hp.top).map(function (e) {
    var x = X[e.si] || {}, d = (x.drill || [])[e.k]; if (!d) return null; var fp = d.type === 'fix' ? sxFixParts(d) : null, text = String(d.text || '');
    return { kind: 'syn', si: e.si, k: e.k, ty: d.type, title: String(x.title || ''), n: e.n, wrong: e.wrong, wrongPct: Math.round(e.wrong / e.n * 100), tries: e.tries,
      q: d.type === 'fix' ? text.replace(/\[\[([^\]|]+)\|([^\]|]+)\]\]/, '$1') : String(d.ko || ''), a: d.type === 'fix' ? text.replace(/\[\[([^\]|]+)\|([^\]|]+)\]\]/, '$2') : String(d.en || ''), bad: fp ? fp.bad : '', right: fp ? fp.right : '', why: String(d.why || ''), points: (x.points || []).slice(0, 2), sent: hlSentOf(pass, x.sent) };
  }).filter(Boolean);
}
/* 지금 접속 중인 학생 번호표 {번호:1} (화면보기 단추를 켤지 정할 때 써요) */
function classOnMap(cid) { var m = {}; stuRows().forEach(function (r) { if (String(r.cid) === String(cid) && presenceOf(r)) m[Number(r.no)] = 1; }); return m; }
TEACHER.wqBoard = function (p) {
  tauth(p); var cid = String(cidOf(p)), c = getClass(cid), st = S(), max = 1 + st.wqRetries;
  var out = { cid: cid, className: c.name, pid: '', title: '', max: max, unl: ssFree(cid) ? 1 : 0, roster: [], stats: { students: 0, tried: 0, running: 0, done: 0, avg: null, attempts: 0 }, top: [], words: [], revealed: wqRevealed(cid), at: now() };
  if (!c.activePid) return out;
  var pid = String(c.activePid), pass = null; try { pass = loadPassage(pid); } catch (e) {}
  out.pid = pid; out.title = pass ? String(pass.title || '') : '';
  var rs = rows('단어퀴즈').filter(function (r) { return String(r.cid) === cid && String(r.pid) === pid && !isHidNo(r.no) && r.state !== 'void'; }), byNo = {}, miss = {}, sum = 0, sn = 0;
  rs.forEach(function (r) { (byNo[Number(r.no)] = byNo[Number(r.no)] || []).push(r); });
  var onm = classOnMap(cid);
  stuRows().filter(function (r) { return String(r.cid) === cid; }).sort(function (a, b) { return Number(a.no) - Number(b.no); }).forEach(function (s0) {
    var a = (byNo[Number(s0.no)] || []).sort(function (x, y) { return Number(x.attempt) - Number(y.attempt); }), done = a.filter(function (r) { return r.state === 'done' || r.state === 'closed'; }), run = a.filter(function (r) { return r.state === 'run'; })[0], avg = wqAvgOf(a);
    var o = { no: Number(s0.no), nick: String(s0.nick), status: run ? 'run' : done.length ? 'done' : 'none', scores: done.map(function (r) { return Number(r.score) || 0; }), closed: done.map(function (r) { return r.state === 'closed' ? 1 : 0; }), avg: avg, used: a.length, max: max, prog: null, on: onm[Number(s0.no)] ? 1 : 0, at: Number((run || done[done.length - 1] || {}).updatedAt) || 0 };
    if (run) { var rr = J(run.run, null); if (rr) o.prog = wqProg(rr); }
    o.aft = ssAftOf(cid, o.no, 'wq', pid, done);
    done.forEach(function (r) { var m = J(r.miss, {}); Object.keys(m).forEach(function (w) { miss[w] = (miss[w] || 0) + 1; }); });
    if (avg != null) { sum += avg; sn++; }
    out.roster.push(o); out.stats.attempts += a.length; if (o.status !== 'none') out.stats.tried++; if (o.status === 'run') out.stats.running++; if (o.status === 'done') out.stats.done++;
  });
  out.stats.students = out.roster.length; out.stats.avg = sn ? Math.round(sum / sn) : null; out.stats.online = classOnline(cid).online;
  var words = pass ? wqWords(pass) : [];
  out.words = words.map(function (w) { return { w: w.w, m: w.ms[0], n: miss[w.w] || 0 }; });
  out.top = out.words.filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n || (a.w < b.w ? -1 : 1); }).slice(0, 5);
  return out;
};
/* 강의식수업모드: 단어테스트 한 세트를 전체 목록으로 보여 줘요. 학생 화면에는 정답 없이 따라가고, 정답은 선생님 화면으로만 돌려줘요 */
function wqListItem(q, i, ko, withAns) {
  var o = { i: i, t: q.t, step: q.step || 1 };
  if (q.t === 'match') {
    o.L = q.L.map(function (x) { return x.t; }); o.R = q.R.map(function (x) { return x.t; });
    if (withAns) o.pairs = q.L.map(function (x, li) { var ri = 0; q.R.forEach(function (y, k) { if (y.wi === x.wi) ri = k; }); return [li, ri]; });
  } else {
    o.p = q.p; if (q.o) o.o = q.o; if (q.ko && ko) o.ko = q.ko;
    if (withAns) { if (q.o) o.a = q.a; o.ans = q.t === 'clzT' ? q.f : q.ans; }
  }
  return o;
}
TEACHER.wqSet = function (p) {
  tauth(p); if (RUNTIME !== 'server') fail('단어테스트는 교실 서버에서만 할 수 있어요.');
  var cid = String(cidOf(p)), pass = activePassage(cid), cfg = wqCfg(), words = wqWords(pass);
  if (words.length < WQ_MIN_WORDS) fail('이 지문은 단어가 ' + WQ_MIN_WORDS + '개보다 적어서 단어테스트를 할 수 없어요.');
  var run = wqNewRun({ cid: cid, no: 0 }, pass, words, cfg, 0, true), g = 0;
  while (run.ex > 0 && g++ < 6) { if (!wqExtend(run, words, cfg)) break; }
  var items = run.qs.map(function (q, i) { return wqListItem(q, i, run.ko, false); }), ans = run.qs.map(function (q, i) { return wqListItem(q, i, run.ko, true); });
  var r = liveRec(cid); r.wqset = { pid: String(pass._id), items: items }; r.seq = Math.max((Number(r.seq) || 0) + 1, now()); liveCast(cid);
  return { title: String(pass.title || ''), items: items, ans: ans };
};
/* 선생님 수업 화면의 학습퀴즈 연습: 학생이 푸는 것과 같은 방식으로 문제를 뽑되, 기록·횟수·랭킹에는 아무 영향이 없어요 */
TEACHER.quizPracticeStart = function (p) {
  tauth(p); var cid = cidOf(p), pass = activePassage(cid), st = S(), pool = expandQuiz(pass), t = now();
  var picked = pickItems(pool, st.count, st.csat), items = shuffleArr(picked.filter(function (x) { return x.group !== 'csat'; })).concat(shuffleArr(picked.filter(function (x) { return x.group === 'csat'; }))), perm = {};
  items.forEach(function (x) { if (canShuffle(x)) { var pm = shuffleArr(x.choices.map(function (c, i) { return i; })), g = 0; if (x.type === 'order') while (g++ < 30 && x.ord && isAscSents(x.ord, pm)) pm = shuffleArr(pm); perm[x.id] = pm; } });
  return { items: items.map(function (x) { return publicItemP(x, perm[x.id]); }), ids: items.map(function (x) { return x.id; }), perm: perm, startedAt: t, deadline: t + st.minutes * 60000, now: t, resumed: false, attemptsUsed: 0 };
};
TEACHER.quizPracticeSubmit = function (p) {
  tauth(p); var cid = cidOf(p), pass = activePassage(cid), st = S(), pool = expandQuiz(pass), ids = Array.isArray(p.ids) ? p.ids : [], perm = p.perm && typeof p.perm === 'object' ? p.perm : {}, answers = p.answers || {}, t = now(), reveal = !!p.rev;
  var items = ids.map(function (id) { return pool.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
  if (!items.length) fail('제출할 퀴즈가 없어요.');
  var sumW = items.reduce(function (s, i) { return s + i.weight; }, 0), rowsOut = [], total = 0, correct = 0, by = {};
  items.forEach(function (it) {
    var pm = perm[it.id], ans = answers[it.id], f = gradeItem(it, toOrig(it, ans, pm)), pts = it.weight / sumW * QUIZ_PTS, earned = f * pts;
    total += earned; if (f) correct++;
    var k = kindOf(it); by[k] = by[k] || { n: 0, sum: 0 }; by[k].n++; by[k].sum += f;
    rowsOut.push(quizRow(it, pm, ans, f, pts, earned, reveal));
  });
  var limit = Math.max(1, st.minutes * 60), started = Number(p.startedAt) || t, elapsed = Math.max(0, Math.min(limit, Math.round((t - started) / 1000)));
  var accFrac = total / QUIZ_PTS, timePart = QUIZ_TIME_PTS * accFrac * Math.max(0, 1 - elapsed / limit), score = Math.round(total + timePart);
  return { revealed: reveal, late: false, forced: false, parts: { acc: Math.round(total), time: Math.round(timePart) }, rows: rowsOut, score: score, avg: null, tries: 0, correct: correct, count: items.length, elapsed: elapsed, by: by, me: null, rank: 0, teacher: 1 };
};
/* 반 전체 통계: 이번 지문에서 가장 많이 틀린 단어 (개인이 아니라 반 단위라서 답을 몰아주는 데 쓸 수 없어요) */
TEACHER.wqStats = function (p) {
  tauth(p); var cid = cidOf(p), c = getClass(cid); if (!c.activePid) return { pid: '', students: 0, attempts: 0, avg: null, top: [] };
  var pid = String(c.activePid), rs = rows('단어퀴즈').filter(function (r) { return String(r.cid) === String(cid) && String(r.pid) === pid && !isHidNo(r.no) && (r.state === 'done' || r.state === 'closed'); }), who = {}, miss = {}, tot = 0, per = {};
  rs.forEach(function (r) { who[Number(r.no)] = 1; (per[Number(r.no)] = per[Number(r.no)] || []).push(Number(r.score) || 0); var m = J(r.miss, {}); Object.keys(m).forEach(function (w) { miss[w] = (miss[w] || 0) + 1; }); });
  var avgs = Object.keys(per).map(function (n) { var a = per[n], s = 0; a.forEach(function (x) { s += x; }); return s / a.length; }); avgs.forEach(function (x) { tot += x; });
  var top = Object.keys(miss).map(function (w) { return { w: w, n: miss[w] }; }).sort(function (a, b) { return b.n - a.n || (a.w < b.w ? -1 : 1); }).slice(0, 5);
  return { pid: pid, students: Object.keys(who).length, attempts: rs.length, avg: avgs.length ? Math.round(tot / avgs.length) : null, top: top };
};

/* ---------- 단어배틀 (반 전체가 대기실에 모여 겨루는 게임 · 교실 서버 전용) ----------
 * 지금은 개인전 + 경주 트랙. 끝나는 조건 3가지: 목표 점수(먼저 도착) / 제한 시간(최고점) / 문제 수(가장 빨리·정확히).
 * 문제는 학생마다 따로 뽑고, 채점·시간·쉬는 시간은 모두 서버가 해요 (정답은 학생 화면으로 가지 않아요).
 * 한 문제 100점 = 정답 70 + 속도 15 + 연속 정답 15. 틀리면 잠깐(1.5초) 쉬어요. 99번(테스트)은 들어올 수 있지만 순위·완료 판단에서 빠져요.
 * 배틀 상태는 서버 메모리에 있고(서버를 껐다 켜면 사라져요), 끝난 결과만 '배틀' 탭에 적어요. 종합 랭킹에는 들어가지 않아요. */
var BT_ST = {}, BT_SEQ = 0, BT_COUNT_MS = 5000, BT_COOL_MS = 1500, BT_MAX_MS = 20 * 60000, BT_TYPES = ['w2m', 'm2w', 'clzC', 'clzT', 'match'], BT_RANGES = ['cur', 'curAll', 'all', 'recent'], BT_ENDS = ['score', 'time', 'count'], BT_HOWS = ['random', 'number', 'entry', 'free'], BT_MODES = ['solo', 'team', 'boss'];
function btDefCfg() { return { mode: 'solo', range: 'cur', recentN: 3, end: 'score', target: 1000, timeSec: 180, count: 20, types: ['w2m', 'm2w', 'clzC', 'clzT'], teamN: 2, teamHow: 'random', bossHp: 800, src: 'word', ptypes: ['clz', 'ko', 'en', 'mean'], qTime: 30 }; }
function btCfgClean(x, base) {
  var c = JSON.parse(JSON.stringify(base || btDefCfg())); x = x && typeof x === 'object' ? x : {};
  if (BT_RANGES.indexOf(x.range) >= 0) c.range = x.range;
  if (x.recentN !== undefined) c.recentN = Math.max(1, Math.min(12, Math.round(Number(x.recentN)) || c.recentN));
  if (BT_ENDS.indexOf(x.end) >= 0) c.end = x.end;
  if (x.target !== undefined) c.target = Math.max(100, Math.min(10000, Math.round(Number(x.target)) || c.target));
  if (x.timeSec !== undefined) c.timeSec = Math.max(30, Math.min(1800, Math.round(Number(x.timeSec)) || c.timeSec));
  if (x.count !== undefined) c.count = Math.max(5, Math.min(100, Math.round(Number(x.count)) || c.count));
  if (Array.isArray(x.types)) { var ty = BT_TYPES.filter(function (t) { return x.types.indexOf(t) >= 0; }); if (ty.length) c.types = ty; }
  if (BT_MODES.indexOf(x.mode) >= 0) c.mode = x.mode; else if (BT_MODES.indexOf(c.mode) < 0) c.mode = 'solo';
  if (x.bossHp !== undefined) c.bossHp = Math.max(200, Math.min(3000, Math.round(Number(x.bossHp)) || c.bossHp || 800));
  if (!c.bossHp) c.bossHp = 800;
  if (c.mode === 'boss') c.end = 'time';   /* 협동 보스전은 제한 시간 안에 보스를 쓰러뜨리는 방식이에요 */
  if (x.teamN !== undefined) c.teamN = Math.max(2, Math.min(6, Math.round(Number(x.teamN)) || c.teamN || 2));
  if (BT_HOWS.indexOf(x.teamHow) >= 0) c.teamHow = x.teamHow;
  if (!c.teamN) c.teamN = 2; if (BT_HOWS.indexOf(c.teamHow) < 0) c.teamHow = 'random';
  if (x.src === 'word' || x.src === 'pass') c.src = x.src; if (c.src !== 'pass') c.src = 'word';   /* 단어배틀 / 지문배틀 */
  if (Array.isArray(x.ptypes)) { var py = PT_TYPES.map(function (t) { return t[0]; }).filter(function (t) { return x.ptypes.indexOf(t) >= 0; }); if (py.length) c.ptypes = py; }
  if (!Array.isArray(c.ptypes) || !c.ptypes.length) c.ptypes = ['clz', 'ko', 'en', 'mean'];
  if (x.qTime !== undefined) c.qTime = Math.max(10, Math.min(120, Math.round(Number(x.qTime)) || c.qTime || 30)); if (!c.qTime) c.qTime = 30;
  return c;
}
function btNew(cid, cfg) { return { id: now() * 1000 + (++BT_SEQ % 1000), cid: String(cid), phase: 'lobby', gate: false, cfg: btCfgClean(cfg, cfg), startAt: 0, endAt: 0, doneAt: 0, players: {}, words: null, qcfg: null, rank: null, teams: null, teamFin: {}, teamRank: null, boss: null }; }
function btPhase(bt, t) { t = t || now(); if (bt.phase === 'run') return t < bt.startAt ? 'countdown' : 'run'; return bt.phase; }
function btNeedServer() { if (RUNTIME !== 'server') fail('단어배틀은 교실 서버에서만 할 수 있어요.'); }
/* 범위: 현재 지문 / 열린 지문 전체 / 최근 N개 → 그 지문들의 단어와 본문 문장을 합쳐요 */
function btPool(cid, cfg) {
  var c = getClass(cid); if (!c.activePid) fail('이 반에는 열린 자료가 없어요.');
  /* 어휘 수업 중이면 어휘 자료만, 지문 수업 중이면 지문 자료만 범위에 넣어요. cur = 현재 자료(어휘면 단어 옵션의 번호 범위 적용), curAll = 현재 자료 전체 */
  var vk = kindOfPid(c.activePid) === 'vocab', op = openedPids(cid), list = passageList().filter(function (x) { return op[x.id] && (x.kind === 'vocab') === vk; }).map(function (x) { return x.id; });
  var ids = cfg.range === 'cur' || cfg.range === 'curAll' ? [String(c.activePid)] : cfg.range === 'all' ? list : list.slice(-cfg.recentN);
  if (!ids.length) ids = [String(c.activePid)];
  var vocab = [], sents = [];
  ids.forEach(function (id) { var p = loadPassage(id); if (!p) return; (p.vocab || []).forEach(function (v) { vocab.push(v); }); (p.sentences || []).forEach(function (s) { sents.push(s); }); });
  var only = cfg.range === 'cur' && ids.length === 1 && (loadPassage(ids[0]) || {}).kind === 'vocab';
  return wqWords({ vocab: vocab, sentences: sents, kind: only ? 'vocab' : '' });
}
function btAvMap(cid) {
  var k = 'btav:' + cid, hit = cget(k); if (hit) return hit; var m = {};
  rows('학생').forEach(function (r) { if (String(r.cid) === String(cid)) m[Number(r.no)] = avNorm(r.avatar); });
  cput(k, m, 5); return m;
}
function btJoin(bt, me) {
  var pl = bt.players[me.no]; if (pl) return pl;
  pl = (bt.players[me.no] = { no: Number(me.no), nick: String(me.nick || ''), joinedAt: now(), score: 0, streak: 0, correct: 0, wrong: 0, answered: 0, q: null, qStart: 0, tries: 0, hint: 0, hl: '', cd: 0, fin: 0, lastAt: 0, last: null, bag: [], team: 0 });
  if (bt.cfg.mode === 'team' && bt.phase === 'lobby') btPlace(bt, pl);
  return pl;
}
/* ----- 지문배틀: 단어배틀과 같은 판(경주·팀전·줄다리기·계주·보스전)인데 문제만 지문 문장에서 나와요 (cfg.src = 'pass') ----- */
function btPassPools(cid, cfg) {
  var c = getClass(cid); if (!c.activePid) fail('이 반에는 열린 자료가 없어요.');
  var op = openedPids(cid), list = passageList().filter(function (x) { return op[x.id] && x.kind !== 'vocab'; }).map(function (x) { return x.id; });
  var ids = cfg.range === 'cur' || cfg.range === 'curAll' ? [String(c.activePid)] : cfg.range === 'all' ? list : list.slice(-cfg.recentN), pools = [];
  if (!ids.length) ids = [String(c.activePid)];
  ids.forEach(function (id) { var p = loadPassage(id); if (!p || p.kind === 'vocab' || !(p.sentences || []).length) return; var se = ptSents(p); pools.push({ sents: se, P: ptPool(se) }); });
  return pools;
}
/* ptMake가 만든 문제를 배틀 모양으로: t='pq', o=보기, a=정답(보기 번호 또는 문장 순서), pub=학생에게 보낼 문제 내용 */
function ptToBt(q, qTime) {
  var pub = ptPubQ(q, 0, 0); delete pub.i; delete pub.lim; delete pub.left; delete pub.choices;
  return { t: 'pq', k: q.k, lim: Math.max(10, Number(qTime) || 30) * (q.k === 'ord' ? 2 : 1), key: q.key || ('문장 ' + q.sn + '번'), sn: q.sn, pub: pub, o: q.choices || null, a: q.ans, p: '' };
}
function btMakePassQ(bt, pl) {
  var pools = bt.pp || [], types = bt.cfg.ptypes && bt.cfg.ptypes.length ? bt.cfg.ptypes : ['clz', 'ko', 'en', 'mean'], k, q;
  if (!pools.length) fail('이 지문으로는 지문배틀을 만들 수 없어요.');
  for (k = 0; k < 60; k++) {
    var po = pools[Math.floor(Math.random() * pools.length)], s = po.sents[Math.floor(Math.random() * po.sents.length)], ty = types[Math.floor(Math.random() * types.length)];
    q = ptMake(ty, s, po.P, PT_LIMIT); if (q) return ptToBt(q, bt.cfg.qTime);
  }
  for (k = 0; k < pools.length; k++) for (var i = 0; i < pools[k].sents.length; i++) for (var j = 0; j < PT_TYPES.length; j++) { q = ptMake(PT_TYPES[j][0], pools[k].sents[i], pools[k].P, PT_LIMIT); if (q) return ptToBt(q, bt.cfg.qTime); }
  fail('이 지문으로는 지문배틀 문제를 만들 수 없어요.');
}
function btMakeQ(bt, pl) {
  if (bt.cfg.src === 'pass') return btMakePassQ(bt, pl);
  var words = bt.words, types = bt.cfg.types;
  for (var k = 0; k < 30; k++) {
    if (!pl.bag.length) pl.bag = wqShuffle(words.map(function (w) { return w.i; }));
    var ty0 = types.length && types.indexOf('match') >= 0 && words.length >= 5 && Math.random() < 1 / types.length;
    if (ty0) {
      var ids = [];
      while (ids.length < 5) { if (!pl.bag.length) pl.bag = wqShuffle(words.map(function (w0) { return w0.i; })); var c0 = pl.bag.pop(); if (ids.indexOf(c0) < 0) ids.push(c0); }
      var mq = wqMatchQ(words, ids, bt.qcfg); if (mq) return mq; continue;
    }
    var wi = pl.bag.pop(), w = words[wi], ok = types.filter(function (t0) { return t0 !== 'match'; }).filter(function (t) { return !((t === 'clzC' || t === 'clzT') && !w.hits.length); });
    if (!ok.length) continue;
    var q = wqQuestion(words, wi, wqPick(ok), bt.qcfg); if (q) return q;
  }
  return wqQuestion(words, 0, 'w2m', bt.qcfg) || wqQuestion(words, 0, 'm2w', bt.qcfg);
}
function btServe(bt, pl, at) {
  pl.q = btMakeQ(bt, pl); pl.qStart = at; pl.tries = 0; pl.hint = 0; pl.hl = '';
  if (pl.bot) { var lim = pl.q.lim * 1000; pl.botAt = at + Math.min(lim * 0.9, lim * (0.12 + 0.55 * Math.random()) * pl.spd); pl.botOk = Math.random() < pl.acc; }
}
/* 문제 하나가 끝났을 때(맞음·틀림·시간 초과·넘기기): 점수 계산 → 도착했는지 → 다음 문제 */
function btResolve(bt, pl, ok, t) {
  var q = pl.q, mt = q.t === 'match', cr = ok ? 1 : (mt ? wqMatchCr(q) : 0), lim = q.lim * 1000, el = Math.max(0, t - pl.qStart), sp = cr > 0 ? (el <= lim * WQ_SPEED_FULL ? 1 : Math.max(0, 1 - (el - lim * WQ_SPEED_FULL) / (lim * (1 - WQ_SPEED_FULL)))) : 0, pts = 0;
  if (mt) {   /* 짝맞추기: 5문제로 세요. 맞힌 짝 수만큼 점수를 받고, 한 번 이하로 틀리며 다 맞히면 연속 정답이에요 */
    pl.answered += 5; pl.correct += q.lm.length; pl.wrong += 5 - q.lm.length;
    if (ok) pl.streak++; else pl.streak = 0;
    pts = Math.round(5 * (70 * cr + 15 * sp + (ok ? 15 * Math.min(pl.streak, 3) / 3 : 0)));
  } else {
    pl.answered++;
    if (ok) { pl.streak++; pl.correct++; pts = (pl.hint ? 35 : 70) + Math.round(15 * sp) + Math.round(15 * Math.min(pl.streak, 3) / 3); }
    else { pl.streak = 0; pl.wrong++; pl.cd = Math.max(pl.cd, t + BT_COOL_MS); }
  }
  pl.score += pts; pl.lastAt = t; pl.last = { ok: ok ? 1 : 0, pts: pts, pmax: mt ? 500 : 100 };
  if (q.t === 'pq') { pl.pm = pl.pm || {}; var pe = pl.pm[q.key] = pl.pm[q.key] || { n: 0, m: 0 }; pe.n++; if (!ok) pe.m++; }   /* 지문배틀: 핵심표현·문장별 기록 */
  else { pl.ws = pl.ws || {}; wsAdd(pl.ws, q, ok, el); }
  var c = bt.cfg;
  if ((c.end === 'score' && !bt.teams && pl.score >= c.target) || (c.end === 'count' && pl.answered >= c.count)) { pl.fin = t; pl.q = null; return; }
  btServe(bt, pl, ok || mt ? t : pl.cd);
}
/* 시간이 지난 문제는 틀린 것으로 (정답은 알려 주지 않아요) */
function btTick(bt, pl, t) {
  var guard = 0;
  while (pl.q && !pl.fin && guard++ < 60) {
    var endAt = pl.qStart + pl.q.lim * 1000;
    if (t <= endAt + WQ_GRACE || endAt > bt.endAt) break;
    btResolve(bt, pl, false, endAt);
  }
}
/* ----- 팀전: 시작할 때 팀을 나눠요 (랜덤·번호순·입장순). 팀 점수 = 팀원 점수의 평균 (99번 테스트 학생은 빠져요) ----- */
/* 대기실에서 들어오는 순간 팀 배정: 랜덤(사람이 적은 팀 가운데 무작위) · 입장순(Team1, Team2, … 돌아가며). 번호순·자유 선택은 따로 정해요 */
function btPlace(bt, pl) {
  if (isHidNo(pl.no)) { pl.team = 1; return; }
  var n = bt.cfg.teamN, how = bt.cfg.teamHow;
  if (how === 'entry') { bt.seq = bt.seq || 0; pl.team = (bt.seq++ % n) + 1; }
  else if (how === 'random') {
    var cnt = [], t; for (t = 1; t <= n; t++) cnt[t] = 0;
    btReal(bt).forEach(function (p) { if (p !== pl && cnt[p.team] !== undefined) cnt[p.team]++; });
    var min = 1e9, pick = []; for (t = 1; t <= n; t++) if (cnt[t] < min) min = cnt[t];
    for (t = 1; t <= n; t++) if (cnt[t] === min) pick.push(t);
    pl.team = pick[Math.floor(Math.random() * pick.length)];
  } else pl.team = 0;
}
/* 옵션(팀 수·나누는 방법)이 바뀌면 대기실에 있는 학생을 다시 나눠요 */
function btReteam(bt) {
  bt.seq = 0; var all = btList(bt).sort(function (a, b) { return a.joinedAt - b.joinedAt || a.no - b.no; });
  all.forEach(function (p) { p.team = 0; if (bt.cfg.mode === 'team') btPlace(bt, p); });
}
/* 대기실에서 보여 줄 팀 방 (번호순은 지금 모인 사람 기준으로 계산) */
function btRooms(bt, mePl) {
  var cfg = bt.cfg, real = btReal(bt), n = cfg.teamN, map = null;
  if (cfg.teamHow === 'number') { var k = Math.max(1, Math.min(n, Math.floor(real.length / 2))); map = tmBlocks(real.map(function (p) { return p.no; }), k); }
  var av = btAvMap(bt.cid), rooms = [], free = [], t, my = 0;
  for (t = 1; t <= n; t++) rooms.push({ t: t, name: 'Team ' + t, members: [] });
  real.slice().sort(function (a, b) { return a.joinedAt - b.joinedAt || a.no - b.no; }).forEach(function (p) {
    var tt = map ? map[p.no] : p.team, me = !!mePl && p === mePl, m = { nick: p.nick, av: av[p.no] || '', me: me };
    if (me) my = tt || 0;
    if (tt >= 1 && tt <= n) rooms[tt - 1].members.push(m); else free.push(m);
  });
  if (mePl && isHidNo(mePl.no)) my = 1;
  return { mode: cfg.teamHow, rooms: rooms, free: free, my: my, cap: Math.max(4, Math.ceil(real.length / n)), n: n };
}
function btAssign(bt) {
  var real = btReal(bt), m = real.length, n = Math.max(1, Math.min(bt.cfg.teamN, Math.floor(m / 2))), map = {}, how = bt.cfg.teamHow;
  if (n < 2) fail('팀전은 학생이 4명 이상 들어와야 시작할 수 있어요. (지금 ' + m + '명) 개인전으로 바꾸거나 더 기다려 주세요.');
  if (how === 'number') map = tmBlocks(real.map(function (p) { return p.no; }), n);
  else if (n !== bt.cfg.teamN) {   /* 사람이 적어서 팀 수가 줄었으면 처음부터 다시 나눠요 */
    var order = how === 'entry' ? real.slice().sort(function (a, b) { return a.joinedAt - b.joinedAt || a.no - b.no; }) : wqShuffle(real.slice());
    order.forEach(function (p, i) { map[p.no] = (i % n) + 1; });
  } else {   /* 대기실에서 정해진 팀을 그대로 쓰고, 아직 팀이 없는 학생(자유 선택을 안 한 학생)은 사람이 적은 팀으로 */
    var cnt = []; for (var t = 1; t <= n; t++) cnt[t] = 0;
    real.forEach(function (p) { if (p.team >= 1 && p.team <= n) { map[p.no] = p.team; cnt[p.team]++; } });
    real.forEach(function (p) { if (map[p.no]) return; var best = 1; for (var u = 2; u <= n; u++) if (cnt[u] < cnt[best]) best = u; map[p.no] = best; cnt[best]++; });
  }
  btList(bt).forEach(function (p) { p.team = isHidNo(p.no) ? 1 : (map[p.no] || 1); });
  bt.teams = { n: n }; bt.teamFin = {}; bt.teamRank = null;
}
function btLateTeam(bt, pl) {
  if (pl.team) return; var cnt = [], t; for (t = 1; t <= bt.teams.n; t++) cnt[t] = 0;
  btReal(bt).forEach(function (p) { if (p.team && p !== pl) cnt[p.team]++; });
  var best = 1; for (t = 2; t <= bt.teams.n; t++) if (cnt[t] < cnt[best]) best = t; pl.team = best;
}
function btTeamStats(bt) {
  var out = [], c = bt.cfg, t, real = btReal(bt);
  for (t = 1; t <= bt.teams.n; t++) {
    var mem = real.filter(function (p) { return p.team === t; }), sum = 0, ans = 0, last = 0, finAt = 0, allFin = mem.length > 0;
    mem.forEach(function (p) { sum += p.score; ans += p.answered; last = Math.max(last, p.lastAt || 0); if (p.fin) finAt = Math.max(finAt, p.fin); else allFin = false; });
    var fin = c.end === 'score' ? !!bt.teamFin[t] : c.end === 'count' ? allFin : false;
    out.push({ t: t, n: mem.length, score: mem.length ? Math.round(sum / mem.length) : 0, ans: mem.length ? ans / mem.length : 0, fin: fin, finAt: c.end === 'score' ? (bt.teamFin[t] || 0) : finAt, lastAt: last, rank: 0, p: 0 });
  }
  return out;
}
function btTeamRank(bt) {
  var arr = btTeamStats(bt), c = bt.cfg, byFin = c.end === 'score', top = arr.reduce(function (a, x) { return Math.max(a, x.score); }, 0);
  arr.sort(function (a, b) {
    if (a.fin !== b.fin) return a.fin ? -1 : 1;
    if (a.fin) return byFin ? (a.finAt - b.finAt || b.score - a.score || a.t - b.t) : (b.score - a.score || a.finAt - b.finAt || a.t - b.t);
    return b.score - a.score || (a.lastAt || 1e15) - (b.lastAt || 1e15) || a.t - b.t;
  });
  arr.forEach(function (x, i) {
    x.rank = i + 1;
    x.p = x.fin && c.end !== 'time' ? 1 : c.end === 'score' ? Math.min(0.98, x.score / c.target) : c.end === 'count' ? Math.min(0.98, x.ans / c.count) : Math.min(0.98, x.score / Math.max(300, top * 1.15));
  });
  return arr;
}
/* 목표 점수(팀전): 팀 평균이 목표에 닿으면 그 팀이 도착 → 바로 끝나요 */
function btTeamCheck(bt, t) {
  if (!bt.teams || bt.cfg.end !== 'score') return false;
  btTeamStats(bt).forEach(function (x) { if (x.n && x.score >= bt.cfg.target && !bt.teamFin[x.t]) bt.teamFin[x.t] = t; });
  return Object.keys(bt.teamFin).length > 0;
}
/* ----- 가상 학생(테스트용): 서버 메모리의 배틀 안에서만 살아요. 시트에 적지 않고 종합 랭킹·단어테스트 기록에 안 들어가요 ----- */
var BT_BOT_ACC = { low: [0.35, 0.55], mid: [0.55, 0.8], high: [0.8, 0.95], mix: [0.35, 0.95] };
function btBotsRun(bt, t) {
  btList(bt).forEach(function (pl) {
    if (!pl.bot) return; var g = 0;
    while (pl.q && !pl.fin && g++ < 80 && pl.botAt <= t && pl.botAt <= bt.endAt) {
      var q = pl.q, at = pl.botAt, ok = pl.botOk;
      if (q.t === 'match') { var k = ok ? 5 : 2 + Math.floor(Math.random() * 3); if (!ok) q.mm = 2; for (var l = 0; l < k; l++) { q.lm.push(l); q.rm.push(q.R.findIndex(function (r) { return r.wi === q.L[l].wi; })); } }
      btResolve(bt, pl, ok, at);
    }
  });
}
function btList(bt) { return Object.keys(bt.players).map(function (k) { return bt.players[k]; }); }
function btReal(bt) { return btList(bt).filter(function (p) { return !isHidNo(p.no); }); }
/* 순위: 도착한 사람이 먼저(목표 점수는 먼저 도착한 순, 문제 수는 점수 높은 순), 나머지는 점수 순 */
function btRanking(bt) {
  var byFin = bt.cfg.end === 'score', arr = btReal(bt);
  arr.sort(function (a, b) {
    if (!!a.fin !== !!b.fin) return a.fin ? -1 : 1;
    if (a.fin) return byFin ? (a.fin - b.fin || b.score - a.score || a.no - b.no) : (b.score - a.score || a.fin - b.fin || a.no - b.no);
    return b.score - a.score || (a.lastAt || 1e15) - (b.lastAt || 1e15) || a.no - b.no;
  });
  arr.forEach(function (p, i) { p.rank = i + 1; });
  return arr;
}
function btProgress(bt, pl, top) {
  var c = bt.cfg; if (pl.fin && c.end !== 'time') return 1;
  if (c.end === 'score') return Math.min(0.98, pl.score / c.target);
  if (c.end === 'count') return Math.min(0.98, pl.answered / c.count);
  return Math.min(0.98, pl.score / Math.max(300, top * 1.15));
}
/* ----- 협동 보스전: 반 전체의 점수를 모두 더한 만큼 보스 체력이 깎여요 (체력 = 학생 수 × 1인당 체력). 시간 안에 0이 되면 모두의 승리 ----- */
function btBossDmg(bt) { var d = 0; btReal(bt).forEach(function (p) { d += p.score; }); return d; }
function btBossView(bt) { if (!bt.boss) return null; var d = btBossDmg(bt); return { hp: bt.boss.hp, dmg: d, win: bt.phase === 'done' && d >= bt.boss.hp ? 1 : 0, ico: Number(bt.id) % 6 }; }
function btFinish(bt, t) {
  if (bt.phase === 'done') return; bt.phase = 'done'; bt.doneAt = t; bt.gate = false;
  btList(bt).forEach(function (p) { p.q = null; });
  var rk = btRanking(bt); bt.rank = rk.map(function (p) { return p.no; }); if (bt.teams) bt.teamRank = btTeamRank(bt);
  rk.forEach(function (p) { if (p.bot) return; try { wsRows(bt.cid, p.no, 'b', bt.id, p.ws, bt.words || [], t); } catch (e) {} });
  try { putRow('배틀흐름', { cid: bt.cid, bid: (bt.cfg.src === 'pass' ? 'p' : '') + bt.id, flow: JSON.stringify((bt.flow || []).slice(0, 200)) }); } catch (e) {}
  rk.forEach(function (p) { if (p.bot) return; try { putRow('배틀', { cid: bt.cid, bid: bt.id, no: p.no, rank: p.rank, score: p.score, correct: p.correct, wrong: p.wrong, answered: p.answered, fin: p.fin ? 1 : 0, at: t }); } catch (e) {} });
}
/* 점수 흐름: 8초마다 상위 5명(팀전은 팀 점수)을 적어 둬요 (끝난 뒤 복기에서 순위가 뒤집힌 순간을 찾아요) */
function btFlowTick(bt, t) {
  if (t < bt.startAt || (bt.flowAt && t - bt.flowAt < 8000)) return; bt.flowAt = t; bt.flow = bt.flow || [];
  var s = bt.teams ? btTeamStats(bt).map(function (x) { return ['Team ' + x.t, x.score]; }) : btReal(bt).slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 5).map(function (p) { return [p.nick, p.score]; });
  bt.flow.push({ t: Math.round((t - bt.startAt) / 1000), s: s });
}
function btCheckEnd(bt, t) {
  if (bt.phase !== 'run') return;
  btFlowTick(bt, Math.min(t, bt.endAt));
  btBotsRun(bt, Math.min(t, bt.endAt));
  var real = btReal(bt), allFin = bt.cfg.end !== 'time' && !(bt.teams && bt.cfg.end === 'score') && real.length > 0 && real.every(function (p) { return p.fin; });
  var teamWin = btTeamCheck(bt, t), bossDead = !!bt.boss && btBossDmg(bt) >= bt.boss.hp;
  if (t >= bt.endAt) btFinish(bt, bt.endAt); else if (allFin || teamWin || bossDead) btFinish(bt, t);
}
function btCtx(me) {
  btNeedServer(); var bt = BT_ST[String(me.cid)], t = now(); if (!bt) return { bt: null, t: t };
  btCheckEnd(bt, t); var pl = bt.players[me.no] || null;
  if (pl && bt.phase === 'run') { btTick(bt, pl, t); btCheckEnd(bt, t); }
  return { bt: bt, pl: pl, t: t };
}
function btPubQ(bt, pl, t) {
  var q = pl.q; if (!q || btPhase(bt, t) !== 'run' || pl.fin) return null;
  var el = t - pl.qStart, o = { qi: pl.answered, t: q.t, p: q.p, lim: q.lim, left: Math.max(0, Math.min(q.lim * 1000, q.lim * 1000 - el)), wait: Math.max(0, pl.cd - t), tries: pl.tries };
  if (q.o) o.o = q.o; if (q.ko && bt.qcfg.ko) o.ko = q.ko; if (q.t === 'pq') o.pq = q.pub;
  if (q.t === 'match') { o.L = q.L.map(function (x) { return x.t; }); o.R = q.R.map(function (x) { return x.t; }); o.lm = q.lm.slice(); o.rm = q.rm.slice(); }
  if (q.t === 'clzT') { o.hl = pl.hl || ''; o.canHint = el >= WQ_HINT_SEC * 1000; o.canSkip = pl.tries >= WQ_SKIP_WRONG || el >= WQ_SKIP_SEC * 1000; }
  return o;
}
function btRacers(bt, mine) {
  var rk = btRanking(bt), top = rk.reduce(function (a, p) { return Math.max(a, p.score); }, 0), av = btAvMap(bt.cid);
  return rk.map(function (p) { return { no: p.no, nick: p.nick, av: av[p.no] || '', p: btProgress(bt, p, top), rank: p.rank, score: p.score, me: mine !== undefined && p.no === Number(mine), fin: p.fin ? 1 : 0 }; });
}
function btPubCfg(c) { return { end: c.end, target: c.target, timeSec: c.timeSec, count: c.count, range: c.range, recentN: c.recentN, mode: c.mode, types: c.types, teamN: c.teamN, teamHow: c.teamHow, bossHp: c.bossHp, src: c.src || 'word', ptypes: c.ptypes, qTime: c.qTime }; }
function btStudentView(ctx, me) {
  var bt = ctx.bt, pl = ctx.pl, t = ctx.t;
  if (!bt) return { server: 1, none: 1, now: t };
  var ph = btPhase(bt, t), rs = btRacers(bt, me.no), mine = null; rs.forEach(function (r) { if (r.me) mine = r; });
  var tk = bt.teams && (ph === 'run' || ph === 'countdown' || ph === 'done') ? (ph === 'done' && bt.teamRank ? bt.teamRank : btTeamRank(bt)) : null, myT = pl && pl.team ? pl.team : 0, myTR = null;
  if (tk) tk.forEach(function (x) { if (x.t === myT) myTR = x; });
  var o = { server: 1, id: bt.id, phase: ph, gate: bt.gate ? 1 : 0, joined: pl ? 1 : 0, cfg: btPubCfg(bt.cfg), startAt: bt.startAt, endAt: bt.endAt, now: t, n: btReal(bt).length, hid: isHidNo(me.no) ? 1 : 0 };
  if (ph === 'lobby' && bt.cfg.mode === 'team' && pl) o.rooms = btRooms(bt, pl);
  if (ph === 'lobby') { var av = btAvMap(bt.cid); o.names = btReal(bt).slice(0, 60).map(function (p) { return { nick: p.nick, av: av[p.no] || '' }; }); if (isHidNo(me.no) && pl) o.names.unshift({ nick: pl.nick, av: av[pl.no] || '', me: 1 }); }
  if (pl) o.me = { score: pl.score, streak: pl.streak, answered: pl.answered, correct: pl.correct, wrong: pl.wrong, fin: pl.fin ? 1 : 0, rank: mine ? mine.rank : 0, last: pl.last };
  if (tk && pl) { o.me.team = myT; o.me.trank = myTR ? myTR.rank : 0; o.me.tscore = myTR ? myTR.score : 0; }
  if (tk && (ph === 'run' || ph === 'countdown')) o.racers = tk.map(function (x) { return { nick: 'Team ' + x.t, av: '', p: x.p, rank: x.rank, me: x.t === myT, fin: x.fin ? 1 : 0, score: x.score }; });
  else if (ph === 'run' || ph === 'countdown') o.racers = rs.filter(function (r, i) { return i < 5 || r.me; }).map(function (r) { return { nick: r.nick, av: r.av, p: r.p, rank: r.rank, me: r.me, fin: r.fin, score: r.score }; });
  if (ph === 'run' && pl) o.q = btPubQ(bt, pl, t);
  if (bt.boss && ph !== 'lobby') o.boss = btBossView(bt);
  var myC = null;
  var ind = null;
  if (ph === 'done' && tk && pl) {
    var tm0 = btReal(bt).filter(function (p0) { return p0.team === pl.team && p0 !== pl; });   /* 99번(테스트)은 팀 평균에는 안 들어가지만, 내 기여도는 볼 수 있어요 */
    myC = { score: pl.score, contrib: 1 + tm0.filter(function (p0) { return p0.score > pl.score; }).length, size: tm0.length + 1 };
    var myRow = mine || { rank: 1 + rs.filter(function (r0) { return r0.score > pl.score; }).length, nick: pl.nick, av: '', score: pl.score, me: true };
    ind = { list: rs.slice(0, 10).map(function (r) { return { rank: r.rank, nick: r.nick, av: r.av, score: r.score, me: r.me }; }), mine: myRow.rank > 10 || !mine ? { rank: myRow.rank, nick: myRow.nick, av: myRow.av, score: myRow.score, me: true } : null, total: rs.length };
  }
  if (ph === 'done' && tk) o.result = { team: 1, my: myC, ind: ind, list: tk.map(function (x) { return { rank: x.rank, nick: 'Team ' + x.t, av: '', score: x.score, me: x.t === myT }; }), mine: null, total: tk.length };
  else if (ph === 'done') o.result = { list: rs.slice(0, 10).map(function (r) { return { rank: r.rank, nick: r.nick, av: r.av, score: r.score, me: r.me }; }), mine: mine && mine.rank > 10 ? { rank: mine.rank, nick: mine.nick, av: mine.av, score: mine.score, me: true } : null, total: rs.length };
  if (o.result && bt.boss) o.result.boss = btBossView(bt);
  return o;
}
STUDENT.btState = function (p) { var me = auth(p); return btStudentView(btCtx(me), me); };
STUDENT.btEnter = function (p) {
  var me = auth(p), ctx = btCtx(me), bt = ctx.bt;
  if (!bt) fail('아직 선생님이 단어배틀 대기실을 열지 않았어요.');
  if (bt.phase === 'done') fail('이번 단어배틀은 끝났어요.');
  if (!ctx.pl) {
    if (!bt.gate) fail('아직 입장할 수 없어요. 선생님이 입장을 열어 주면 들어갈 수 있어요.');
    ctx.pl = btJoin(bt, me); if (bt.teams) btLateTeam(bt, ctx.pl); if (bt.phase === 'run') btServe(bt, ctx.pl, Math.max(ctx.t, bt.startAt));
  }
  return btStudentView(ctx, me);
};
STUDENT.btTeamPick = function (p) {
  var me = auth(p), ctx = btCtx(me), bt = ctx.bt, pl = ctx.pl, t = Math.round(Number(p.team));
  if (!bt || !pl || bt.phase !== 'lobby' || bt.cfg.mode !== 'team' || bt.cfg.teamHow !== 'free') fail('지금은 팀을 고를 수 없어요.');
  var n = bt.cfg.teamN; if (!(t >= 1 && t <= n)) fail('팀 번호가 올바르지 않아요.');
  var rm = btRooms(bt, pl), here = rm.rooms[t - 1].members.length - (rm.my === t ? 1 : 0);
  if (here >= rm.cap) fail('그 팀은 가득 찼어요. 다른 팀을 골라 주세요.');
  if (tmLive().bal && !isHidNo(me.no)) {   /* 인원을 균등하게: 다른 팀보다 사람이 더 많은 팀으로는 들어갈 수 없어요 */
    var cn = rm.rooms.map(function (r) { return r.members.length - (rm.my === r.t ? 1 : 0); }), mn = Math.min.apply(null, cn);
    if (cn[t - 1] > mn) fail('팀 인원을 균등하게 맞추는 중이에요. 사람이 더 적은 팀을 골라 주세요.');
  }
  pl.team = t; return btStudentView(ctx, me);
};
STUDENT.btAnswer = function (p) {
  var me = auth(p), ctx = btCtx(me), bt = ctx.bt, pl = ctx.pl, t = ctx.t;
  if (!bt || !pl || btPhase(bt, t) !== 'run' || !pl.q) return btStudentView(ctx, me);
  var ex = {};
  if (Number(p.qi) !== pl.answered) { ex.stale = 1; }
  else if (t < pl.cd || t < pl.qStart) { ex.wait = Math.max(pl.cd, pl.qStart) - t; }
  else {
    var q = pl.q;
    if (q.t === 'match') {
      var ml = Math.floor(Number(p.l)), mr = Math.floor(Number(p.r));
      if (!(ml >= 0 && ml < 5 && mr >= 0 && mr < 5) || q.lm.indexOf(ml) >= 0 || q.rm.indexOf(mr) >= 0) ex.ignored = 1;
      else if (q.L[ml].wi === q.R[mr].wi) {
        q.lm.push(ml); q.rm.push(mr); ex.pair = 1; ex.correct = true;
        if (q.lm.length === 5) { delete ex.pair; btResolve(bt, pl, q.mm <= 1, t); ex.correct = true; }
      } else { q.mm++; ex.pair = 1; ex.correct = false; }
    } else if (q.t === 'clzT') {
      var tx = wqNorm(p.t);
      if (!tx) ex.empty = 1;
      else if (q.ac.indexOf(tx) >= 0) { ex.correct = true; if (tx !== wqNorm(q.f)) ex.actual = q.f; btResolve(bt, pl, true, t); }
      else { ex.correct = false; pl.tries++; pl.wrong++; pl.streak = 0; pl.cd = t + BT_COOL_MS; }
    } else if (q.t === 'pq' && q.k === 'ord') {
      var sq = Array.isArray(p.seq) ? p.seq.map(Number) : [];
      if (sq.length !== q.a.length) ex.ignored = 1; else { ex.correct = sq.every(function (v, i) { return v === q.a[i]; }); btResolve(bt, pl, ex.correct, t); }
    } else {
      var c = Math.floor(Number(p.c));
      if (!(c >= 0 && c < q.o.length)) ex.ignored = 1;
      else { ex.correct = c === q.a; btResolve(bt, pl, ex.correct, t); }
    }
    btCheckEnd(bt, t);
  }
  var v = btStudentView(ctx, me); Object.keys(ex).forEach(function (k) { v[k] = ex[k]; }); if (pl.last && ex.correct !== undefined && !ex.pair) v.pts = ex.correct ? pl.last.pts : 0;
  return v;
};
STUDENT.btHint = function (p) {
  var me = auth(p), ctx = btCtx(me), bt = ctx.bt, pl = ctx.pl, t = ctx.t, ex = {};
  if (bt && pl && pl.q && btPhase(bt, t) === 'run' && pl.q.t === 'clzT') {
    if (t - pl.qStart < WQ_HINT_SEC * 1000) ex.early = 1; else { pl.hint = 1; pl.hl = String(pl.q.f).charAt(0).toLowerCase(); }
  }
  var v = btStudentView(ctx, me); Object.keys(ex).forEach(function (k) { v[k] = ex[k]; }); return v;
};
STUDENT.btSkip = function (p) {
  var me = auth(p), ctx = btCtx(me), bt = ctx.bt, pl = ctx.pl, t = ctx.t, ex = {};
  if (bt && pl && pl.q && btPhase(bt, t) === 'run' && pl.q.t === 'clzT') {
    if (!(pl.tries >= WQ_SKIP_WRONG || t - pl.qStart >= WQ_SKIP_SEC * 1000)) ex.early = 1; else { btResolve(bt, pl, false, t); ex.skipped = 1; btCheckEnd(bt, t); }
  }
  var v = btStudentView(ctx, me); Object.keys(ex).forEach(function (k) { v[k] = ex[k]; }); return v;
};
/* ----- 선생님 ----- */
function btTeacherView(bt, t) {
  var ph = btPhase(bt, t), rk = btRanking(bt), top = rk.reduce(function (a, p) { return Math.max(a, p.score); }, 0), av = btAvMap(bt.cid), rows0 = [];
  rk.forEach(function (p) { rows0.push(btTRow(bt, p, p.rank, av, top, ph)); });
  btList(bt).filter(function (p) { return isHidNo(p.no); }).forEach(function (p) { rows0.push(btTRow(bt, p, 0, av, top, ph)); });
  var onm = classOnMap(bt.cid); rows0.forEach(function (r) { r.on = !r.bot && onm[Number(r.no)] ? 1 : 0; });
  var teams = bt.teams ? (ph === 'done' && bt.teamRank ? bt.teamRank : btTeamRank(bt)).map(function (x) { return { t: x.t, n: x.n, score: x.score, rank: x.rank, p: x.p, fin: x.fin ? 1 : 0 }; }) : null;
  return { server: 1, none: 0, cid: bt.cid, id: bt.id, phase: ph, gate: bt.gate ? 1 : 0, cfg: bt.cfg, startAt: bt.startAt, endAt: bt.endAt, doneAt: bt.doneAt, now: t, joined: btReal(bt).length, players: rows0, teams: teams, boss: bt.phase === 'lobby' ? null : btBossView(bt), words: bt.words ? bt.words.length : 0 };
}
function btTRow(bt, p, rank, av, top, ph) {
  return { no: p.no, bot: p.bot ? 1 : 0, team: p.team || 0, nick: p.nick, av: av[p.no] || '', rank: rank, score: p.score, streak: p.streak, correct: p.correct, wrong: p.wrong, answered: p.answered, fin: p.fin ? 1 : 0, p: btProgress(bt, p, top), hid: isHidNo(p.no) ? 1 : 0, status: ph === 'lobby' ? 'wait' : p.fin ? 'fin' : ph === 'done' ? 'done' : 'play' };
}
function btOf(p, create) {
  btNeedServer(); var cid = String(cidOf(p)), bt = BT_ST[cid];
  if (create && (!bt || bt.phase === 'done')) bt = BT_ST[cid] = btNew(cid, bt ? bt.cfg : null);
  return { cid: cid, bt: bt || null };
}
TEACHER.btState = function (p) {
  tauth(p); if (RUNTIME !== 'server') return { server: 0, none: 1, cid: String(cidOf(p)), cfg: btDefCfg(), now: now() };
  var o = btOf(p, false), t = now(); if (!o.bt) { var co0 = classOnline(o.cid); return { server: 1, none: 1, cid: o.cid, cfg: btDefCfg(), now: t, online: co0.online, total: co0.total }; }
  btCheckEnd(o.bt, t); var v = btTeacherView(o.bt, t), co = classOnline(o.cid); v.online = co.online; v.total = co.total; return v;
};
TEACHER.btCfg = function (p) {
  tauth(p); var o = btOf(p, true); if (o.bt.phase !== 'lobby') fail('시작한 뒤에는 옵션을 바꿀 수 없어요.');
  var before = JSON.stringify([o.bt.cfg.mode, o.bt.cfg.teamN, o.bt.cfg.teamHow]);
  o.bt.cfg = btCfgClean(p.cfg, o.bt.cfg);
  if (JSON.stringify([o.bt.cfg.mode, o.bt.cfg.teamN, o.bt.cfg.teamHow]) !== before) btReteam(o.bt);
  return btTeacherView(o.bt, now());
};
TEACHER.btGate = function (p) {
  tauth(p); var o = btOf(p, true); if (o.bt.phase !== 'lobby') fail('이미 시작했거나 끝났어요. "대기실로 되돌리기"를 누른 뒤에 입장을 열 수 있어요.');
  o.bt.gate = !!p.open; return btTeacherView(o.bt, now());
};
/* 반 전체를 대기실로 불러요 (학생 화면은 몇 초 안에 신호를 받고 스스로 입장해요). 진행 중이던 단어테스트 도전은 없던 일로 돼요 */
TEACHER.btForce = function (p) {
  tauth(p); var o = btOf(p, true), cid = o.cid; if (o.bt.phase !== 'lobby') fail('대기실이 열려 있을 때만 쓸 수 있어요.');
  if (p.takeOver) lobbyTakeOver(p, 'bt');
  o.bt.gate = true; setSetting('bf_' + cid, now());
  setSetting('lv_' + cid, 'off'); var lr = liveRec(cid); lr.phase = 'explain'; lr.until = 0; lr.ex = 0; lr.seq = Math.max((Number(lr.seq) || 0) + 1, now()); liveCast(cid);
  return btTeacherView(o.bt, now());
};
TEACHER.btStart = function (p) {
  tauth(p); var o = btOf(p, false), bt = o.bt; if (!bt || bt.phase !== 'lobby') fail('대기실이 열려 있을 때만 시작할 수 있어요.');
  if (!btList(bt).length) fail('아직 대기실에 들어온 학생이 없어요.');
  if (bt.cfg.src === 'pass') {   /* 지문배틀: 지문 문장으로 문제를 만들 수 있는지 먼저 확인해요 */
    bt.pp = btPassPools(o.cid, bt.cfg); bt.words = [];
    var okq = 0; for (var tq = 0; tq < 12; tq++) { try { if (btMakePassQ(bt, {})) okq++; } catch (e0) { break; } } if (okq < 3) fail('이 지문으로는 지문배틀 문제를 만들 수 없어요. (문장이 너무 적거나 지문이 아니에요)');
  } else { bt.words = btPool(o.cid, bt.cfg); if (bt.words.length < WQ_MIN_WORDS) fail('단어가 ' + WQ_MIN_WORDS + '개보다 적어서 시작할 수 없어요.'); }
  bt.teams = null; bt.teamFin = {}; bt.teamRank = null; bt.boss = null;
  if (bt.cfg.mode === 'team') btAssign(bt);
  if (bt.cfg.mode === 'boss') bt.boss = { hp: Math.max(200, bt.cfg.bossHp * Math.max(1, btReal(bt).length)) };
  bt.qcfg = wqCfg(); var t = now(); bt.phase = 'run'; bt.startAt = t + BT_COUNT_MS; bt.endAt = bt.startAt + (bt.cfg.end === 'time' ? bt.cfg.timeSec * 1000 : BT_MAX_MS);
  btList(bt).forEach(function (pl) { btServe(bt, pl, bt.startAt); });
  return btTeacherView(bt, t);
};
/* 가상 학생 N명으로 맞춰요 (대기실에서만, 0이면 모두 빼요). 번호는 101번부터라 실제 학생(1~98)·테스트(99)와 안 섞여요 */
TEACHER.btBots = function (p) {
  tauth(p); var o = btOf(p, true), bt = o.bt; if (bt.phase !== 'lobby') fail('대기실일 때만 가상 학생을 넣고 뺄 수 있어요.');
  var n = Math.max(0, Math.min(30, Math.round(Number(p.n)) || 0)), rg = BT_BOT_ACC[p.skill] || BT_BOT_ACC.mix;
  Object.keys(bt.players).forEach(function (k) { if (bt.players[k].bot) delete bt.players[k]; });
  for (var i = 1; i <= n; i++) {
    var pl = btJoin(bt, { no: 100 + i, nick: '봇' + i + '(가상)' }); pl.bot = 1; pl.acc = rg[0] + Math.random() * (rg[1] - rg[0]); pl.spd = 0.5 + Math.random() * 0.9; pl.botAt = 0; pl.botOk = false;
  }
  if (bt.cfg.mode === 'team') btReteam(bt);
  return btTeacherView(bt, now());
};
TEACHER.btEnd = function (p) { tauth(p); var o = btOf(p, false); if (!o.bt || o.bt.phase !== 'run') fail('진행 중인 단어배틀이 없어요.'); btFinish(o.bt, now()); return btTeacherView(o.bt, now()); };
TEACHER.btReset = function (p) { tauth(p); var o = btOf(p, false); BT_ST[o.cid] = btNew(o.cid, o.bt ? o.bt.cfg : null); return btTeacherView(BT_ST[o.cid], now()); };

/* ===================== 수업 리포트 (설계안 §4) =====================
 * 수업이 끝나면 '학급 / 개인' 두 층의 리포트를 만들어요. 한 수업의 점수만이 아니라 학습 시간·반응·문제 푸는 속도·참여를 함께 봐요.
 * 유형은 '판정'이 아니라 관찰 신호예요: 학생용 부드러운 이름(s)과 교사용 솔직한 의미(mean)를 따로 두고, 근거를 항상 같이 보여 줘요.
 * 입력(rpCollect: 진짜 기록 / rpDemo: 가상 데이터)을 같은 만들기 함수(rpBuild)에 넣어서, 가상 수업으로 미리 모양을 볼 수 있어요. */
var RP_TYPES = {
  absent:   { s: '아직 기록이 없어요', t: '참여 기록 없음', mean: '이번 수업에서 학습·퀴즈·단어·게임 기록이 거의 없어요. 결석이거나 접속만 한 상태일 수 있어요.', warn: '결석·지각·기기 문제일 수 있어요. 판단하지 마세요.' },
  steady:   { s: '꾸준히 해내는 친구', t: '성실형', mean: '단계마다 시간을 들여 끝까지 하고 퀴즈 점수도 안정적이에요.', warn: '거의 없어요. 점수가 낮아도 성실할 수 있어요.' },
  growth:   { s: '쑥쑥 크는 친구', t: '성장형', mean: '지난 수업들보다 눈에 띄게 올랐어요.', warn: '이번 회차가 유난히 쉬웠던 우연일 수 있어요. 한두 번 더 지켜보세요.' },
  quiettop: { s: '차분한 실력자', t: '조용한 상위권', mean: '퀴즈는 아주 정확한데 단어테스트·배틀·질문 같은 참여가 적어요.', warn: '이미 아는 내용이라 빨리 끝낸 학생이거나 원래 조용한 학생일 수 있어요.' },
  sloppy:   { s: '속도를 조금 늦춰 볼 친구', t: '건성·찍기 의심', mean: '문제를 읽지 않고 빨리 넘기거나 같은 번호를 계속 고르는 것으로 보여요. 정답률도 낮아요.', warn: '원래 빠르고 정확한 학생이면 해당하지 않아요. 정답률이 낮을 때만 이 유형이 돼요.' },
  click:    { s: '학습 단계를 더 꼼꼼히 볼 친구', t: '클릭만 하고 학습 안 함', mean: '학습 단계를 완료했다고 눌렀지만 단계마다 머문 시간과 화면 반응이 거의 없어요. 읽지 않고 넘긴 것으로 보여요.', warn: '앞에서 이미 공부해 본 학생이거나 화면이 느려 시간이 짧게 잡혔을 수 있어요.' },
  help:     { s: '함께 힘내 볼 친구', t: '도움 필요(면담 대상)', mean: '정답률이 낮고 참여도 약해요. 내용을 잘 이해하지 못했거나 중간에 이탈했을 수 있어요. 짧은 면담을 권해요.', warn: '그날 컨디션이 나빴을 수 있어요. 다음 수업에서도 반복되는지 확인하세요.' },
  normal:   { s: '차근차근 가는 친구', t: '특이 신호 없음', mean: '눈에 띄는 신호는 없어요. 평균적인 참여예요.', warn: '' }
};
var RP_STEPS = ['vocab', 'analysis', 'core', 'syntax'], RP_STEP_KO = { vocab: '단어', analysis: '지문 분석', core: '글의 핵심', syntax: '구문 보기' };
function rpTh() { var s = S(); return { stepSec: Number(s.rpStepSec) || 20, fastMs: Number(s.rpFastMs) || 4000, fastPct: Number(s.rpFastPct) || 60, samePct: Number(s.rpSamePct) || 70 }; }
function rpDayStart(t) { return Math.floor((t + 9 * 3600000) / 86400000) * 86400000 - 9 * 3600000; }
function rpWindow(cid, whole) {
  var r = JC_ST[cid], t = now(), d0 = rpDayStart(t), start = d0, sid = 'd' + gameDay();
  if (!whole && r && r.at && r.at >= d0 - 6 * 3600000) { start = r.at; sid = 's' + r.sid; }
  return { sid: sid, start: start, end: t };
}
function rpMed(a) { if (!a.length) return null; var b = a.slice().sort(function (x, y) { return x - y; }), m = Math.floor(b.length / 2); return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; }
function rpPct(x) { return Math.round(x * 100); }
/* ----- 진짜 기록 모으기 ----- */
function rpCollect(cid, win) {
  var c = getClass(cid), pid = String(c.activePid || ''), pass = pid ? loadPassage(pid) : null, R = dwCls(cid), lv = leaveMap(cid), st0 = win.start;
  var studs = stuRows().filter(function (s) { return String(s.cid) === String(cid); }).sort(function (a, b) { return Number(a.no) - Number(b.no); });
  function mine(tab, tf) { return rows(tab).filter(function (r) { return String(r.cid) === String(cid) && Number(r[tf]) >= st0 && Number(r[tf]) <= win.end + 60000; }); }
  var qrec = mine('퀴즈기록', 'submittedAt').filter(function (r) { return String(r.pid) === pid; }), qi = mine('문항기록', 'at').filter(function (r) { return String(r.pid) === pid; });
  var wq = mine('단어퀴즈', 'updatedAt').filter(function (r) { return String(r.pid) === pid && (r.state === 'done' || r.state === 'closed'); }), wd = mine('단어기록', 'at');
  var bt = mine('배틀', 'at'), es = mine('방탈출', 'updatedAt').filter(function (r) { return String(r.pid) === pid; }), dq = mine('오늘의질문', 'at').filter(function (r) { return String(r.pid) === pid || String(r.pid).indexOf('qx-') === 0; });
  var out = { cid: String(cid), pid: pid, title: pass ? String(pass.title || '') : '', kind: pass && pass.kind === 'vocab' ? 'vocab' : 'passage', start: win.start, end: win.end, demo: 0, students: [] };
  studs.forEach(function (s) {
    var no = Number(s.no); if (isHidNo(no)) return;
    var r = R.m[no], prog = progRow(pid, cid, no), steps = stepsOf(prog), o = { no: no, nick: String(s.nick || ''), uid: uidOf(s.cid, no, s.joinedAt), steps: steps, dwell: r ? r.t.map(function (x) { return Math.round(x); }) : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ac: r && r.ac ? r.ac.slice() : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], leave: lv[no] || { n: 0, ms: 0 }, quiz: null, wq: null, bt: null, esc: null, dq: 0 };
    var q = qrec.filter(function (x) { return Number(x.no) === no; }).sort(function (a, b) { return Number(a.attempt) - Number(b.attempt); });
    if (q.length) { var f = q[0], its = qi.filter(function (x) { return Number(x.no) === no && Number(x.attempt) === Number(f.attempt); });
      o.quiz = { attempts: q.length, score: Number(f.score) || 0, correct: Number(f.correct) || 0, count: Number(f.count) || 0, timeSec: Number(f.timeSec) || 0, best: Math.max.apply(null, q.map(function (x) { return Number(x.score) || 0; })), items: its.map(function (x) { return { qid: x.qid, n: Number(x.n) || 0, grp: x.grp, ok: Number(x.ok) ? 1 : 0, pick: String(x.pick || ''), sh: String(x.sh || ''), ms: Number(x.ms) || 0 }; }) }; }
    var w = wq.filter(function (x) { return Number(x.no) === no; });
    if (w.length) { var ws = wd.filter(function (x) { return Number(x.no) === no && x.src === 'q'; }), sn = 0, sm = 0; ws.forEach(function (x) { sn += Number(x.n) || 0; sm += Number(x.miss) || 0; });
      o.wq = { attempts: w.length, avg: Math.round(w.reduce(function (a, x) { return a + (Number(x.score) || 0); }, 0) / w.length), shown: sn, miss: sm }; }
    var b = bt.filter(function (x) { return Number(x.no) === no; }).sort(function (a, c) { return Number(c.at) - Number(a.at); })[0];
    if (b) { var all = bt.filter(function (x) { return String(x.bid) === String(b.bid); }).length; o.bt = { rank: Number(b.rank) || 0, of: all, score: Number(b.score) || 0, correct: Number(b.correct) || 0, wrong: Number(b.wrong) || 0 }; }
    var e = es.filter(function (x) { return Number(x.no) === no; })[0];
    if (e) o.esc = { status: String(e.status), solved: Number(e.solved) || 0, N: Number(e.N) || 0, wrong: Number(e.wrong) || 0, hints: Number(e.hints) || 0, score: Number(e.score) || 0 };
    o.dq = dq.some(function (x) { return Number(x.no) === no; }) ? 1 : 0;
    out.students.push(o);
  });
  return out;
}
/* ----- 한 학생의 지표 · 유형 · 근거 · 학생에게 줄 말 ----- */
function rpMetrics(s, th) {
  var m = { stepsDone: RP_STEPS.filter(function (k) { return s.steps && s.steps[k]; }).length, studySec: 0, acTotal: 0 }, i;
  for (i = 1; i <= 4; i++) { m.studySec += Number(s.dwell[i]) || 0; m.acTotal += Number(s.ac[i]) || 0; }
  m.leaveN = Number(s.leave && s.leave.n) || 0; m.leaveSec = Math.round((Number(s.leave && s.leave.ms) || 0) / 1000); m.dq = s.dq ? 1 : 0;
  var q = s.quiz;
  m.qHas = q ? 1 : 0;
  if (q) {
    m.qScore = q.score; m.qCount = q.count; m.qCorrect = q.correct; m.qAcc = q.count ? Math.round(q.correct / q.count * 100) / 100 : 0; m.qTime = q.timeSec; m.qAttempts = q.attempts;
    var ms = q.items.filter(function (x) { return x.ms > 0; }).map(function (x) { return x.ms; }), mc = q.items.filter(function (x) { return x.sh; }), freq = {}, mx = 0;
    m.qMedMs = ms.length ? Math.round(rpMed(ms)) : null; m.qFast = ms.length ? Math.round(ms.filter(function (x) { return x < th.fastMs; }).length / ms.length * 100) : null;
    mc.forEach(function (x) { freq[x.sh] = (freq[x.sh] || 0) + 1; if (freq[x.sh] > mx) mx = freq[x.sh]; }); m.qSame = mc.length >= 4 ? Math.round(mx / mc.length * 100) : null;
    var g = {}; q.items.forEach(function (x) { var k = x.grp || 'etc'; g[k] = g[k] || { n: 0, ok: 0 }; g[k].n++; g[k].ok += x.ok; });
    var best = null, worst = null; Object.keys(g).forEach(function (k) { var a = g[k].ok / g[k].n; if (g[k].n >= 1) { if (!best || a > best.a) best = { k: k, a: a, n: g[k].n }; if (!worst || a < worst.a) worst = { k: k, a: a, n: g[k].n }; } });
    m.qBest = best ? { k: best.k, acc: Math.round(best.a * 100) } : null; m.qWorst = worst && worst.a < 1 ? { k: worst.k, acc: Math.round(worst.a * 100) } : null;
  }
  m.wqHas = s.wq ? 1 : 0; if (s.wq) { m.wqAvg = s.wq.avg; m.wqMiss = s.wq.shown ? Math.round(s.wq.miss / s.wq.shown * 100) : null; m.wqAttempts = s.wq.attempts; }
  m.btHas = s.bt ? 1 : 0; if (s.bt) { m.btRank = s.bt.rank; m.btOf = s.bt.of; m.btScore = s.bt.score; }
  m.escHas = s.esc ? 1 : 0; if (s.esc) { m.escSolved = s.esc.N ? Math.round(s.esc.solved / s.esc.N * 100) : 0; m.escHints = s.esc.hints; m.escWrong = s.esc.wrong; m.escStatus = s.esc.status; }
  return m;
}
function rpType(m, hist, th, isVocab) {
  var part = m.wqHas + m.btHas + m.escHas + m.dq, any = m.stepsDone || m.qHas || m.wqHas || m.btHas || m.escHas;
  if (!any) return 'absent';
  var need = Math.max(1, m.stepsDone) * th.stepSec, studyOK = m.stepsDone === 0 || (m.studySec >= need && m.acTotal >= m.stepsDone * 2);
  if (m.stepsDone >= (isVocab ? 1 : 3) && !studyOK && m.studySec < need * 0.75) return 'click';
  if (m.qHas && m.qAcc < 0.6 && ((m.qFast != null && m.qFast >= th.fastPct) || (m.qSame != null && m.qSame >= th.samePct))) return 'sloppy';
  var accLow = m.qHas ? m.qAcc < 0.4 : (m.wqHas ? m.wqAvg < 300 : false);
  if (accLow && (part <= 1 || m.leaveN >= 5 || !studyOK)) return 'help';
  if (m.qHas && m.qAcc >= 0.85 && part === 0) return 'quiettop';
  var prev = (hist || []).filter(function (h) { return h && h.qAcc != null; });
  if (m.qHas && prev.length >= 2) { var pa = prev.reduce(function (a, h) { return a + h.qAcc; }, 0) / prev.length; if (m.qAcc - pa >= 0.15 && m.qAcc >= 0.5) return 'growth'; }
  if (studyOK && (!m.qHas || m.qAcc >= 0.6)) return 'steady';
  return 'normal';
}
function rpEvidence(m, hist, th) {
  var e = [];
  e.push('학습 ' + m.stepsDone + '단계 완료 · 머문 시간 ' + Math.floor(m.studySec / 60) + '분 ' + (m.studySec % 60) + '초 · 화면 반응 ' + m.acTotal + '번' + (m.stepsDone ? ' (단계당 평균 ' + Math.round(m.studySec / m.stepsDone) + '초, 기준 ' + th.stepSec + '초)' : ''));
  if (m.qHas) {
    e.push('학습퀴즈 ' + m.qCorrect + '/' + m.qCount + ' 정답(' + rpPct(m.qAcc) + '%) · ' + m.qScore + '점' + (m.qAttempts > 1 ? ' (첫 도전 기준, ' + m.qAttempts + '번 도전)' : ''));
    if (m.qMedMs != null) e.push('문제당 중간 ' + (m.qMedMs / 1000).toFixed(1) + '초 · ' + th.fastMs / 1000 + '초보다 빠르게 넘긴 문제 ' + m.qFast + '%' + (m.qSame != null ? ' · 같은 번호만 고른 비율 ' + m.qSame + '%' : ''));
    if (m.qBest && m.qWorst && m.qBest.k !== m.qWorst.k) e.push('잘한 유형: ' + (GROUP_LABEL[m.qBest.k] || m.qBest.k) + ' ' + m.qBest.acc + '% · 약한 유형: ' + (GROUP_LABEL[m.qWorst.k] || m.qWorst.k) + ' ' + m.qWorst.acc + '%');
  } else e.push('학습퀴즈는 아직 안 풀었어요.');
  if (m.wqHas) e.push('단어테스트 평균 ' + m.wqAvg + '점 (' + m.wqAttempts + '번)' + (m.wqMiss != null ? ' · 단어 오답률 ' + m.wqMiss + '%' : ''));
  if (m.btHas) e.push('단어배틀 ' + m.btRank + '위/' + m.btOf + '명 · ' + m.btScore + '점');
  if (m.escHas) e.push('방탈출 ' + m.escSolved + '% 해결 · 힌트 ' + m.escHints + '개 · 오답 ' + m.escWrong + '번');
  if (m.leaveN) e.push('화면을 벗어난 횟수 ' + m.leaveN + '번 (' + m.leaveSec + '초)');
  var prev = (hist || []).filter(function (h) { return h && h.qAcc != null; });
  if (prev.length) e.push('지난 ' + prev.length + '번 평균 정답률 ' + rpPct(prev.reduce(function (a, h) { return a + h.qAcc; }, 0) / prev.length) + '%');
  return e;
}
/* 학생에게 줄 말: 칭찬 1 · 보완 1 · 다음에 해 볼 일 1 (근거가 있는 구체적인 문장만, 낙인이 될 말은 쓰지 않아요) */
function rpMessage(m, type, nick) {
  var p, i, n;
  if (type === 'absent') return nick + ' 학생, 오늘은 기록이 거의 없어요. 다음 시간에 같이 해 봐요!';
  if (m.qHas && m.qBest && m.qAcc >= 0.6) p = '오늘 학습퀴즈에서 ' + m.qCount + '문제 중 ' + m.qCorrect + '문제를 맞혔고, 특히 "' + (GROUP_LABEL[m.qBest.k] || m.qBest.k) + '" 유형을 잘 풀었어요.';
  else if (m.wqHas && m.wqAvg >= 600) p = '단어테스트에서 평균 ' + m.wqAvg + '점을 받았어요. 단어를 꽤 잘 알고 있어요.';
  else if (m.stepsDone >= 3 && m.studySec >= m.stepsDone * 20) p = '학습 단계를 ' + m.stepsDone + '개 차분히 살펴봤어요. 끝까지 해 보려는 모습이 좋아요.';
  else if (m.btHas) p = '단어배틀에 끝까지 참여했어요. 도전하는 모습이 멋져요.';
  else p = '오늘 수업에 함께해 줘서 고마워요.';
  var q;
  if (m.qHas && m.qWorst && m.qWorst.acc < 100) q = '"' + (GROUP_LABEL[m.qWorst.k] || m.qWorst.k) + '" 유형(' + m.qWorst.acc + '%)이 조금 어려웠어요. 해설을 한 번 더 읽어 보면 좋아요.';
  else if (m.wqHas && m.wqMiss != null && m.wqMiss >= 30) q = '단어 중에서 헷갈린 것이 ' + m.wqMiss + '% 정도예요. 틀린 단어만 한 번 더 모아서 봐요.';
  else q = '모르는 단어나 문장은 사전 기능으로 바로 찾아보면 더 오래 기억에 남아요.';
  var nx;
  if (type === 'click') nx = '다음 시간에는 단어와 지문 화면에서 모르는 단어를 눌러 보면서 천천히 읽어 봐요. 오늘은 단계마다 평균 ' + (m.stepsDone ? Math.round(m.studySec / m.stepsDone) : 0) + '초만 머물렀어요.';
  else if (type === 'sloppy') nx = '문제를 풀 때 보기를 끝까지 읽고 근거 문장을 찾아 표시해 보세요. 오늘은 문제당 중간 ' + (m.qMedMs != null ? (m.qMedMs / 1000).toFixed(1) : '?') + '초였어요. 조금만 천천히 해도 점수가 올라갈 거예요.';
  else if (type === 'help') nx = '선생님과 5분만 이야기해 봐요. 어려웠던 부분을 같이 짚어 보면 금방 좋아질 수 있어요.';
  else if (type === 'quiettop') nx = '틀린 문제가 없어도 좋아요. 단어배틀이나 오늘의 질문에도 참여해서 실력을 더 키워 봐요.';
  else if (type === 'growth') nx = '지난 시간보다 훌쩍 올랐어요! 이 방법을 계속 이어 가 봐요.';
  else nx = '다음에는 틀린 문제를 친구에게 설명해 보는 것에 도전해 봐요.';
  return p + '\n' + q + '\n' + nx;
}
/* ----- 반 전체 요약 + 학생별 결과 ----- */
function rpBuild(input, hists) {
  var th = rpTh(), isV = input.kind === 'vocab', list = [], cls = { n: input.students.length, types: {}, steps: {}, dwellAvg: {}, grp: {}, acc: null, distr: { top: 0, mid: 0, low: 0 }, part: { wq: 0, bt: 0, esc: 0, dq: 0, quiz: 0 }, leave: 0 };
  RP_STEPS.forEach(function (k) { cls.steps[k] = 0; });
  var accs = [], scores = [];
  input.students.forEach(function (s) {
    var m = rpMetrics(s, th), hist = hists && hists[s.no] || [], ty = rpType(m, hist, th, isV), T = RP_TYPES[ty];
    list.push({ no: s.no, nick: s.nick, uid: s.uid, type: ty, label: T.s, name: T.t, mean: T.mean, warn: T.warn, m: m, evidence: rpEvidence(m, hist, th), msg: rpMessage(m, ty, s.nick) });
    cls.types[ty] = (cls.types[ty] || 0) + 1;
    RP_STEPS.forEach(function (k, i) { if (s.steps && s.steps[k]) cls.steps[k]++; });
    if (m.qHas) { accs.push(m.qAcc); scores.push(m.qScore); cls.part.quiz++; s.quiz.items.forEach(function (x) { var g = cls.grp[x.grp] = cls.grp[x.grp] || { n: 0, ok: 0 }; g.n++; g.ok += x.ok; }); }
    if (m.wqHas) cls.part.wq++; if (m.btHas) cls.part.bt++; if (m.escHas) cls.part.esc++; if (m.dq) cls.part.dq++; cls.leave += m.leaveN ? 1 : 0;
  });
  if (accs.length) cls.acc = Math.round(accs.reduce(function (a, x) { return a + x; }, 0) / accs.length * 100);
  scores.sort(function (a, b) { return b - a; }); var t3 = Math.ceil(scores.length / 3);
  scores.forEach(function (x, i) { if (i < t3) cls.distr.top++; else if (i < scores.length - t3) cls.distr.mid++; else cls.distr.low++; });
  cls.dwellAvg = RP_STEPS.map(function (k, i) { var a = input.students.filter(function (s) { return s.dwell[i + 1] > 0; }); return { k: k, sec: a.length ? Math.round(a.reduce(function (x, s) { return x + s.dwell[i + 1]; }, 0) / a.length) : 0 }; });
  var gl = Object.keys(cls.grp).map(function (k) { return { k: k, label: GROUP_LABEL[k] || k, n: cls.grp[k].n, acc: Math.round(cls.grp[k].ok / cls.grp[k].n * 100) }; }).sort(function (a, b) { return a.acc - b.acc; });
  cls.grpList = gl; cls.weak = gl.slice(0, 2).filter(function (g) { return g.acc < 80; });
  return { th: th, demo: input.demo ? 1 : 0, cid: input.cid, pid: input.pid, title: input.title, kind: input.kind, start: input.start, end: input.end, cls: cls, students: list };
}
/* 지난 수업 요약(수업요약 탭)에서 학생별 기록 읽기 — 성장 판단에 써요 */
function rpHistory(cid, beforeSid) {
  var h = {}; rows('수업요약').filter(function (r) { return String(r.cid) === String(cid) && String(r.sid) !== String(beforeSid); }).sort(function (a, b) { return Number(a.at) - Number(b.at); }).forEach(function (r) { var m = J(r.m, null); if (m) (h[Number(r.no)] = h[Number(r.no)] || []).push(m); });
  Object.keys(h).forEach(function (k) { h[k] = h[k].slice(-5); }); return h;
}
TEACHER.lessonReport = function (p) {
  tauth(p); var cid = cidOf(p), win = rpWindow(cid, !!p.whole), input;
  if (p.demo) input = rpDemo(p.demo, cid); else input = rpCollect(cid, win);
  var rep = rpBuild(input, p.demo ? input.hist : rpHistory(cid, win.sid)); rep.sid = win.sid; rep.window = win;
  if (!p.demo) ssAttach(rep, cid, win);
  return rep;
};
/* 수업 마무리: 지금까지의 기록으로 리포트를 만들어 저장해요 (같은 회차는 덮어써요). 가상 데이터는 저장하지 않아요 */
TEACHER.lessonClose = function (p) {
  tauth(p); if (p.demo) fail('가상 데이터는 저장할 수 없어요.');
  var cid = cidOf(p), win = rpWindow(cid, !!p.whole), input = rpCollect(cid, win), rep = rpBuild(input, rpHistory(cid, win.sid)), t = now(), day = gameDay();
  if (!input.students.length) fail('이 반에는 아직 입장한 학생이 없어요.');
  ssAttach(rep, cid, win);   /* 자율학습 기록을 학생 요약(m.ss)에 함께 저장 → 프로필의 자기주도성 */
  var old = rows('수업회차').filter(function (r) { return String(r.sid) === win.sid && String(r.cid) === String(cid); })[0], prev = {};
  rows('수업요약').filter(function (r) { return String(r.sid) === win.sid && String(r.cid) === String(cid); }).forEach(function (r) { prev[Number(r.no)] = r; });
  var row = { sid: win.sid, cid: String(cid), pid: input.pid, startAt: win.start, endAt: t, n: rep.students.length, report: JSON.stringify({ cls: rep.cls, th: rep.th, title: rep.title, kind: rep.kind }) };
  if (old) row._r = old._r; putRow('수업회차', row);
  rep.students.forEach(function (s) {
    var r0 = prev[s.no], o = { sid: win.sid, cid: String(cid), no: s.no, uid: s.uid, pid: input.pid, day: day, m: JSON.stringify(s.m), type: s.type, msg: r0 && r0.msg ? r0.msg : s.msg, pub: r0 ? Number(r0.pub) || 0 : 0, ok: r0 ? r0.ok : '', at: t };
    if (r0) o._r = r0._r; putRow('수업요약', o);
  });
  rep.sid = win.sid; rep.window = win; rep.saved = 1; return rep;
};
TEACHER.lessonList = function (p) {
  tauth(p); var cid = cidOf(p);
  return { list: rows('수업회차').filter(function (r) { return String(r.cid) === String(cid); }).sort(function (a, b) { return Number(b.endAt) - Number(a.endAt); }).slice(0, 40).map(function (r) { return { sid: String(r.sid), pid: String(r.pid), start: Number(r.startAt), end: Number(r.endAt), n: Number(r.n), title: (J(r.report, {}) || {}).title || '' }; }) };
};
TEACHER.lessonGet = function (p) {
  tauth(p); var cid = cidOf(p), sid = String(p.sid), rec = rows('수업회차').filter(function (r) { return String(r.sid) === sid && String(r.cid) === String(cid); })[0]; if (!rec) fail('그 수업 기록을 찾을 수 없어요.');
  var base = J(rec.report, {}), nicks = {}; stuRows().filter(function (s) { return String(s.cid) === String(cid); }).forEach(function (s) { nicks[Number(s.no)] = String(s.nick || ''); });
  var list = rows('수업요약').filter(function (r) { return String(r.sid) === sid && String(r.cid) === String(cid); }).sort(function (a, b) { return Number(a.no) - Number(b.no); }).map(function (r) {
    var m = J(r.m, {}), T = RP_TYPES[r.type] || RP_TYPES.normal; return { no: Number(r.no), nick: nicks[Number(r.no)] || '', uid: String(r.uid), type: String(r.type), label: T.s, name: T.t, mean: T.mean, warn: T.warn, m: m, evidence: rpEvidence(m, [], rpTh()), msg: String(r.msg || ''), pub: Number(r.pub) ? 1 : 0, ok: String(r.ok || '') };
  });
  return { sid: sid, cid: cid, pid: String(rec.pid), start: Number(rec.startAt), end: Number(rec.endAt), cls: base.cls, th: base.th, title: base.title, kind: base.kind, students: list, saved: 1 };
};
/* 교사가 확인·수정: 유형이 맞는지(ok y/n) · 학생에게 줄 말 고치기 · 마이페이지 공개 */
TEACHER.lessonSet = function (p) {
  tauth(p); var cid = cidOf(p), no = Number(p.no), r = rows('수업요약').filter(function (x) { return String(x.sid) === String(p.sid) && String(x.cid) === String(cid) && Number(x.no) === no; })[0]; if (!r) fail('학생 기록을 찾을 수 없어요.');
  if (p.ok !== undefined) r.ok = p.ok === 'y' || p.ok === 'n' ? p.ok : '';
  if (p.msg !== undefined) r.msg = String(p.msg).slice(0, 800);
  if (p.pub !== undefined) r.pub = p.pub ? 1 : 0;
  putRow('수업요약', r); return { ok: true };
};
/* 학생: 선생님이 공개한 한마디 */
STUDENT.feedback = function (p) {
  var me = auth(p);
  return { list: rows('수업요약').filter(function (r) { return String(r.cid) === String(me.cid) && Number(r.no) === Number(me.no) && Number(r.pub) === 1 && String(r.msg || ''); }).sort(function (a, b) { return Number(b.at) - Number(a.at); }).slice(0, 8).map(function (r) { return { day: String(r.day), msg: String(r.msg) }; }) };
};

/* ===================== 학생 프로필 · 종·횡 분석 (설계안 §5) =====================
 * 수업마다 저장된 `수업요약`(학생별 지표)을 시간순으로 모아 영역 × 지표를 만들어요. 최근 5번을 최근일수록 무겁게 평균하고,
 * 몇 번의 수업으로 만든 값인지(신뢰도)를 함께 보여 줘요. 3번 미만이면 단정하지 않아요. 교사만 보는 참고 자료이고 성적·생기부와 연결하지 않아요. */
var PF_AREAS = [['quiz', '내용 · 문제(학습퀴즈)'], ['word', '단어(단어테스트)'], ['esc', '방탈출'], ['bt', '단어배틀']];
var PF_HYP = {
  fmtQ: { label: '형식 차이', text: '학습퀴즈는 잘하는데 단어테스트는 약해요. 단어를 따로 외울 시간이 모자라거나 단어 문제 형식이 낯설 수 있어요.' },
  fmtW: { label: '형식 차이', text: '단어는 잘하는데 학습퀴즈는 약해요. 긴 지문·문장 문제에서 막히는지 확인해 보세요.' },
  time: { label: '시간 압박 · 팀의 영향', text: '학습퀴즈보다 방탈출이 많이 낮아요. 제한 시간이나 팀 안에서의 역할 때문일 수 있어요.' },
  fmtE: { label: '형식 차이', text: '방탈출은 잘하는데 학습퀴즈는 약해요. 게임 형식에서 더 몰입하는 학생일 수 있어요.' },
  lucky: { label: '찍기로 맞음 가능성', text: '아주 빨리 넘겼는데 정답률이 높았어요. 이미 아는 내용이거나 우연일 수 있어요.' }
};
function pfVal(m, k) {
  if (!m) return null;
  if (k === 'quiz') return m.qHas && m.qAcc != null ? Math.round(Number(m.qAcc) * 100) : null;
  if (k === 'word') return m.wqHas && m.wqMiss != null ? 100 - Number(m.wqMiss) : null;
  if (k === 'esc') return m.escHas ? Math.round(Number(m.escSolved) || 0) : null;
  if (k === 'bt') return m.btHas && Number(m.btOf) > 1 ? Math.round((1 - (Number(m.btRank) - 1) / (Number(m.btOf) - 1)) * 100) : null;
  return null;
}
function pfWavg(vals) {
  var v = vals.filter(function (x) { return x != null; }).slice(-5); if (!v.length) return null;
  var s = 0, w = 0; v.forEach(function (x, i) { s += x * (i + 1); w += i + 1; }); return Math.round(s / w);
}
function pfTrend(vals) {
  var v = vals.filter(function (x) { return x != null; }); if (v.length < 4) return null;
  var mean = function (a) { return a.reduce(function (p, c) { return p + c; }, 0) / a.length; };
  var d = mean(v.slice(-2)) - mean(v.slice(-5, -2)); return d >= 8 ? 'up' : d <= -8 ? 'down' : 'flat';
}
function pfStd(vals) {
  var v = vals.filter(function (x) { return x != null; }); if (v.length < 3) return null;
  var mu = v.reduce(function (p, c) { return p + c; }, 0) / v.length; return Math.round(Math.sqrt(v.reduce(function (p, c) { return p + (c - mu) * (c - mu); }, 0) / v.length));
}
/* 한 학생의 수업별 지표(오래된 것부터) → 프로필 */
function pfCompute(series, th) {
  var N = series.length, areas = {}, i;
  PF_AREAS.forEach(function (a) { var vals = series.map(function (m) { return pfVal(m, a[0]); }); areas[a[0]] = { k: a[0], label: a[1], val: pfWavg(vals), n: vals.filter(function (x) { return x != null; }).length, trend: pfTrend(vals), vals: vals }; });
  var qv = areas.quiz.vals, ms = series.map(function (m) { return m && m.qMedMs != null ? Number(m.qMedMs) : null; }).filter(function (x) { return x != null; });
  var med = ms.length ? Math.round(rpMed(ms)) : null, std = pfStd(qv);
  var dl = series.filter(function (m) { return m && m.stepsDone > 0; }).map(function (m) { return (Number(m.studySec) || 0) / m.stepsDone / th.stepSec; });
  var dil = dl.length ? Math.round(dl.reduce(function (p, c) { return p + c; }, 0) / dl.length * 100) : null;
  var at = series.filter(function (m) { return m && m.qHas && m.qAttempts; }).map(function (m) { return Number(m.qAttempts); }), att = at.length ? Math.round(at.reduce(function (p, c) { return p + c; }, 0) / at.length * 10) / 10 : null;
  var met = {
    speedMs: med, speed: med == null ? '' : med < th.fastMs ? '아주 빠름' : med < 15000 ? '빠른 편' : med < 40000 ? '보통' : '신중함',
    std: std, stable: std == null ? '' : std < 12 ? '안정' : std < 22 ? '보통' : '들쭉날쭉',
    dil: dil, diligence: dil == null ? '' : dil >= 100 ? '충분' : dil >= 60 ? '보통' : '짧음',
    att: att, grit: att == null ? '' : att >= 1.5 ? '다시 도전함' : '한 번에 끝냄'
  };
  var cnt = {}, ev = {};
  series.forEach(function (m, idx) {
    var q = pfVal(m, 'quiz'), w = pfVal(m, 'word'), e = pfVal(m, 'esc'), hit = function (k) { cnt[k] = (cnt[k] || 0) + 1; (ev[k] = ev[k] || []).push((idx + 1) + '번째 수업'); };
    if (q != null && w != null) { if (q - w >= 25) hit('fmtQ'); else if (w - q >= 25) hit('fmtW'); }
    if (q != null && e != null) { if (q - e >= 30) hit('time'); else if (e - q >= 30) hit('fmtE'); }
    if (q != null && q >= 80 && m.qFast != null && m.qFast >= th.fastPct) hit('lucky');
  });
  var hyps = Object.keys(cnt).map(function (k) { return { key: k, label: PF_HYP[k].label, text: PF_HYP[k].text, count: cnt[k], level: cnt[k] >= 3 ? '경향' : '관찰 중', at: ev[k].slice(-3) }; }).sort(function (a, b) { return b.count - a.count; });
  var vs = PF_AREAS.map(function (a) { return areas[a[0]].val; }).filter(function (x) { return x != null; });
  var n = series.filter(function (m) { return PF_AREAS.some(function (a) { return pfVal(m, a[0]) != null; }); }).length;
  return { lessons: N, n: n, conf: n < 3 ? '자료 부족' : n < 5 ? '관찰 중' : '어느 정도 믿을 만', sure: n >= 5 ? 1 : 0,
    composite: vs.length ? Math.round(vs.reduce(function (p, c) { return p + c; }, 0) / vs.length) : null,
    areas: PF_AREAS.map(function (a) { var x = areas[a[0]]; return { k: x.k, label: x.label, val: x.val, n: x.n, trend: x.trend, vals: x.vals }; }),
    metrics: met, hyps: hyps };
}
function pfBuild(byNo, nicks, th) {
  var list = Object.keys(byNo).map(function (no) { var p = pfCompute(byNo[no].series, th); p.self = pfSelf(byNo[no].series); p.no = Number(no); p.nick = nicks[no] || ''; p.absent = byNo[no].absent || 0; return p; }).sort(function (a, b) { return a.no - b.no; });
  list.forEach(function (p) {
    p.peers = p.composite == null ? [] : list.filter(function (o) { return o.no !== p.no && o.composite != null && Math.abs(o.composite - p.composite) <= 5; })
      .sort(function (a, b) { return Math.abs(a.composite - p.composite) - Math.abs(b.composite - p.composite); }).slice(0, 3)
      .map(function (o) { return { no: o.no, nick: o.nick, composite: o.composite, areas: o.areas.map(function (a) { return { k: a.k, val: a.val }; }) }; });
  });
  return list;
}
TEACHER.profiles = function (p) {
  tauth(p); var cid = cidOf(p), d = pfData(cid, p.demo), list = d.list;
  if (!p.demo) rows('이월프로필').filter(function (r) { return String(r.cid) === String(cid); }).forEach(function (r) { var s = list.filter(function (x) { return x.no === Number(r.no); })[0]; if (s) { var o = J(r.prof, null); if (o) s.prior = { from: String(r.from || ''), rel: o.rel, trend: o.trend, hyps: o.hyps, n: o.n }; } });
  return { cid: String(cid), demo: p.demo ? 1 : 0, th: d.th, students: list, note: '교사만 보는 참고 자료예요. 성적·생활기록부에 직접 연결하지 않아요. 자료가 5번 미만이면 단정하지 말고 "관찰 중"으로만 보세요.' };
};
/* 학생 본인만 보는 "나의 성장": 남과 비교 없이 자기 기록만 */
STUDENT.growth = function (p) {
  var me = auth(p), th = rpTh(), series = [], days = [];
  rows('수업요약').filter(function (r) { return String(r.cid) === String(me.cid) && Number(r.no) === Number(me.no) && String(r.type) !== 'absent'; }).sort(function (a, b) { return Number(a.at) - Number(b.at); }).forEach(function (r) { var m = J(r.m, null); if (m) { series.push(m); days.push(String(r.day || '')); } });
  series = series.slice(-8); days = days.slice(-8);
  var pr = pfCompute(series, th), lines = [];
  pr.areas.forEach(function (a) {
    if (a.n < 3 || !a.trend) return; var nm = a.k === 'quiz' ? '학습퀴즈' : a.k === 'word' ? '단어테스트' : a.k === 'esc' ? '방탈출' : '단어배틀';
    lines.push(a.trend === 'up' ? nm + ': 요즘 점점 좋아지고 있어요!' : a.trend === 'flat' ? nm + ': 꾸준히 유지하고 있어요.' : nm + ': 요즘 조금 어려웠어요. 한 번 더 복습해 볼까요?');
  });
  var sf = pfSelf(series); if (sf && sf.sure) lines.push('자율학습: 스스로 고른 지문으로 수업마다 평균 ' + sf.mins + '분 공부하고 도장을 ' + sf.done + '개씩 받았어요. 멋져요!');   /* 유형 이름은 학생에게 안 보여 줘요 */
  return { n: series.length, days: days, quiz: pr.areas[0].vals, word: pr.areas[1].vals, esc: pr.areas[2].vals, lines: lines, note: series.length < 3 ? '수업이 3번 이상 쌓이면 나의 성장이 나와요.' : '' };
};
/* 가상 프로필: 서버 메모리에서만 만들고 어디에도 저장하지 않아요 */
function pfDemo(o) {
  o = o && typeof o === 'object' ? o : {}; var n = Math.max(6, Math.min(34, Math.round(Number(o.n)) || 20)), rnd = rpRng(o.seed || 7), byNo = {}, nicks = {};
  var kinds = ['steady', 'steady', 'growth', 'quiettop', 'click', 'sloppy', 'help', 'gap', 'steady', 'growth'], j = function (a) { return a * (rnd() * 2 - 1); }, cl = function (x) { return Math.max(0, Math.min(100, Math.round(x))); };
  for (var i = 1; i <= n; i++) {
    var ty = kinds[(i - 1) % kinds.length], series = [], L = 8;
    for (var t = 0; t < L; t++) {
      var q = 72 + j(8), w = 72 + j(8), e = 65 + j(10), fast = 10, sec = 90 * 4;
      if (ty === 'growth') { q = 38 + t * 6 + j(5); w = 50 + t * 3 + j(6); }
      else if (ty === 'quiettop') { q = 90 + j(5); w = 86 + j(6); e = null; }
      else if (ty === 'click') { q = 56 + j(10); w = 58 + j(10); sec = 40 * 4; }
      else if (ty === 'sloppy') { q = 42 + j(10); w = 50 + j(10); fast = 75; }
      else if (ty === 'help') { q = 28 + j(8); w = 36 + j(8); e = 20 + j(10); }
      else if (ty === 'gap') { q = 86 + j(6); w = 40 + j(10); e = t >= 5 ? 45 : 70; }
      series.push({ stepsDone: 4, studySec: sec, acTotal: 14, qHas: 1, qAcc: cl(q) / 100, qMedMs: fast >= 50 ? 3500 : 18000 + Math.round(j(6000)), qFast: fast, qAttempts: 1, wqHas: 1, wqMiss: 100 - cl(w), escHas: e == null ? 0 : 1, escSolved: e == null ? 0 : cl(e), btHas: 0 });
    }
    byNo[i] = { series: series, absent: 0 }; nicks[i] = demoNickOf(i);
  }
  return { byNo: byNo, nicks: nicks };
}

/* ===================== Claude 익명 내보내기 · 학년 이월 (설계안 §4 · §7-3) =====================
 * 이름 · 닉네임 · 번호 · uid는 내보내는 글에 넣지 않아요. 학생마다 서버 비밀 소금으로 만든 별칭(S1234)만 쓰고, 점수는 구간으로 뭉개요.
 * Claude의 답에 나온 별칭은 교사 PC(이 서버)에서만 번호 · 닉네임으로 되돌려요. 내보낸 글은 `비공개/` 폴더에만 두세요. */
function cxSalt() { var s = readSettings(); if (!s.cxSalt) { setSetting('cxSalt', 'x' + Math.floor(Math.random() * 1e9).toString(36) + now().toString(36)); s = readSettings(); } return String(s.cxSalt); }
function cxAliasMap(list, uids) {
  var salt = cxSalt(), used = {}, out = {};
  list.forEach(function (p) { var key = uids[p.no] || ('n' + p.no), k = hashSeed(salt + '|' + key) % 9000 + 1000, g = 0; while (used[k] && g++ < 9000) k = (k - 999) % 9000 + 1000; used[k] = 1; out[p.no] = 'S' + k; });
  return out;
}
function cxBin(v) { return v == null ? '없음' : v >= 80 ? '80이상' : v >= 60 ? '60~79' : v >= 40 ? '40~59' : '40미만'; }
function pfData(cid, demo) {
  var th = rpTh(), byNo = {}, nicks = {}, uids = {};
  stuRows().filter(function (s) { return String(s.cid) === String(cid); }).forEach(function (s) { nicks[Number(s.no)] = String(s.nick || ''); });
  if (demo) { var d = pfDemo(demo); Object.keys(d.byNo).forEach(function (k) { nicks[k] = d.nicks[k]; }); byNo = d.byNo; }
  else rows('수업요약').filter(function (r) { return String(r.cid) === String(cid) && !isHidNo(r.no); }).sort(function (a, b) { return Number(a.at) - Number(b.at); }).forEach(function (r) {
    var k = Number(r.no), o = byNo[k] = byNo[k] || { series: [], absent: 0 }; if (r.uid) uids[k] = String(r.uid);
    if (String(r.type) === 'absent') { o.absent++; return; } var m = J(r.m, null); if (m) o.series.push(m);
  });
  return { th: th, byNo: byNo, nicks: nicks, uids: uids, list: pfBuild(byNo, nicks, th) };
}
var CX_PROMPT = '아래는 고등학교 영어 수업 기록을 익명으로 요약한 자료입니다. 학생은 별칭(S1234 같은 이름)으로만 나옵니다. 실명이나 개인을 추측하지 마세요.\n' +
  '규칙: ① 별칭만 쓰세요. ② 한 번의 기록으로 단정하지 말고, 수업이 5번 미만인 학생은 "관찰 중"이라고만 쓰세요. ③ 점수는 구간(80이상·60~79·40~59·40미만)입니다.\n' +
  '요청: (1) 학생마다 학습 특성을 2~3문장으로 요약해 주세요. (2) 영역 사이에 어긋나는 점(가설)이 있으면 가능한 이유를 여러 개 적고, 어떻게 확인할 수 있을지 적어 주세요. (3) 교사가 다음 수업에서 시도해 볼 개입을 학생별로 1~2개 제안해 주세요. (4) 마지막에 반 전체의 눈에 띄는 경향을 3줄로 정리해 주세요.\n' +
  '자료는 참고용이며 성적이나 평가에 직접 쓰이지 않습니다.';
TEACHER.claudeExport = function (p) {
  tauth(p); var cid = cidOf(p), d = pfData(cid, p.demo), al = cxAliasMap(d.list, d.uids);
  var arr = d.list.filter(function (s) { return s.n > 0; }).map(function (s) {
    return { alias: al[s.no], lessons: s.n, confidence: s.conf,
      areas: s.areas.map(function (a) { return { area: a.label, score: cxBin(a.val), trend: a.trend ? { up: '오름', flat: '정체', down: '내림' }[a.trend] : '추세 없음', recordedLessons: a.n }; }),
      speed: s.metrics.speed || '', stability: s.metrics.stable || '', diligence: s.metrics.diligence || '', grit: s.metrics.grit || '',
      hypotheses: s.hyps.map(function (h) { return h.label + ' (' + h.level + ', ' + h.count + '번)'; }), absentLessons: s.absent };
  }).sort(function (a, b) { return a.alias < b.alias ? -1 : 1; });
  var text = CX_PROMPT + '\n\n=== 자료 (JSON) ===\n' + JSON.stringify(arr, null, 1);
  return { text: text, count: arr.length, demo: p.demo ? 1 : 0, map: d.list.filter(function (s) { return s.n > 0; }).map(function (s) { return { alias: al[s.no], no: s.no, nick: s.nick }; }).sort(function (a, b) { return a.no - b.no; }),
    note: '이 글에는 이름 · 닉네임 · 번호가 없어요. 별칭표(map)는 이 PC에서만 쓰고 `비공개/` 폴더에만 보관하세요.' };
};
/* Claude의 답을 붙여 넣으면 별칭을 번호 · 닉네임으로 되돌리고, 찾은 별칭과 모르는 별칭을 알려 줘요 (검증 표) */
TEACHER.claudeRestore = function (p) {
  tauth(p); var cid = cidOf(p), d = pfData(cid, p.demo), al = cxAliasMap(d.list, d.uids), back = {}, text = String(p.text || ''), found = {}, unknown = {};
  if (text.length > 200000) fail('글이 너무 길어요.');
  d.list.forEach(function (s) { back[al[s.no]] = s; });
  var out = text.replace(/S\d{4}/g, function (a) { var s = back[a]; if (!s) { unknown[a] = (unknown[a] || 0) + 1; return a; } found[a] = (found[a] || 0) + 1; return s.no + '번 ' + (s.nick || ''); });
  return { text: out, found: Object.keys(found).map(function (a) { return { alias: a, no: back[a].no, nick: back[a].nick, count: found[a] }; }), unknown: Object.keys(unknown).map(function (a) { return { alias: a, count: unknown[a] }; }) };
};
/* ----- 학년 이월: 반 안 상대 위치만 담은 파일 ----- */
TABS['이월프로필'] = ['cid', 'no', 'uid', 'from', 'prof', 'at']; LAZY_TABS['이월프로필'] = 1;
function cxPct(list, k, s) {
  var a = s.areas.filter(function (x) { return x.k === k; })[0]; if (!a || a.val == null) return null;
  var vs = list.map(function (o) { var x = o.areas.filter(function (y) { return y.k === k; })[0]; return x && x.val != null ? x.val : null; }).filter(function (x) { return x != null; });
  if (vs.length < 3) return null; var below = vs.filter(function (v) { return v < a.val; }).length; return Math.round(below / (vs.length - 1 || 1) * 100);
}
TEACHER.carryExport = function (p) {
  tauth(p); var cid = cidOf(p), d = pfData(cid, p.demo);
  var arr = d.list.filter(function (s) { return s.n > 0; }).map(function (s) {
    var rel = {}; PF_AREAS.forEach(function (a) { var v = cxPct(d.list, a[0], s); if (v != null) rel[a[0]] = v; });
    return { uid: d.uids[s.no] || '', no: s.no, nick: s.nick, n: s.n, rel: rel, trend: s.areas.map(function (a) { return a.trend || ''; }), hyps: s.hyps.filter(function (h) { return h.level === '경향'; }).map(function (h) { return h.key; }) };
  });
  return { file: { app: 'yushin-escape', kind: 'carry', v: 1, year: String(p.year || ''), made: now(), students: arr }, count: arr.length,
    note: '이 파일은 학생 정보예요. `비공개/` 폴더에만 보관하고 깃허브에 올리지 마세요. 점수는 같은 반 안의 상대 위치(0~100)만 들어 있어요.' };
};
function cxCheck(f) {
  if (!f || typeof f !== 'object' || f.app !== 'yushin-escape' || f.kind !== 'carry') fail('이월 파일이 아니에요.');
  if (Number(f.v) > 1) fail('이 프로그램보다 새로운 이월 파일이에요. 프로그램을 먼저 새 버전으로 바꿔 주세요.');
  if (!Array.isArray(f.students)) fail('이월 파일이 손상됐어요.'); return f;
}
TEACHER.carryPreview = function (p) {
  tauth(p); var cid = cidOf(p), f = cxCheck(p.file), cur = stuRows().filter(function (s) { return String(s.cid) === String(cid); }).map(function (s) { return { no: Number(s.no), nick: String(s.nick || '') }; });
  return { year: f.year, count: f.students.length, students: cur,
    entries: f.students.map(function (e, i) { return { idx: i, oldNo: e.no, nick: e.nick, n: e.n, cand: cur.filter(function (c) { return c.nick && c.nick === e.nick; }).map(function (c) { return c.no; }) }; }) };
};
TEACHER.carryApply = function (p) {
  tauth(p); var cid = cidOf(p), f = cxCheck(p.file), links = Array.isArray(p.links) ? p.links : [], n = 0, seen = {};
  links.forEach(function (l) {
    var e = f.students[Number(l.idx)], no = Number(l.no); if (!e || !no || isHidNo(no) || seen[no]) return;
    var s = stuRows().filter(function (x) { return String(x.cid) === String(cid) && Number(x.no) === no; })[0]; if (!s) return; seen[no] = 1;
    var old = rows('이월프로필').filter(function (r) { return String(r.cid) === String(cid) && Number(r.no) === no; })[0], row = { cid: String(cid), no: no, uid: String(e.uid || ''), from: String(f.year || ''), prof: JSON.stringify({ rel: e.rel || {}, trend: e.trend || [], hyps: e.hyps || [], n: e.n || 0 }), at: now() };
    if (old) row._r = old._r; putRow('이월프로필', row); n++;
  });
  return { applied: n };
};

/* ===================== 가상 수업 데이터 (설계안 §6) =====================
 * 진짜 기록과 섞이지 않게 서버 메모리에서 계산만 하고 어디에도 저장하지 않아요. 수업 전에 리포트·하이라이트가 어떻게 나오는지,
 * 기준값을 어떻게 잡을지 시험해 볼 때 써요. opts: { n: 학생 수(6~34), level: high|mid|low|mix, mix: { 유형: 비율 }, seed } */
var RP_DEMO_MIX = { steady: 35, click: 15, sloppy: 15, quiettop: 10, growth: 10, help: 10, absent: 5 };
var RP_DEMO_GRP = [['vocab_meaning', 3, 0.78], ['vocab_context', 2, 0.72], ['vocab_spelling', 2, 0.6], ['content', 2, 0.75], ['syntax', 2, 0.52], ['order', 1, 0.5]];
function rpRng(seed) { var x = (Number(seed) || 7) % 2147483647; if (x <= 0) x += 2147483646; return function () { x = x * 16807 % 2147483647; return (x - 1) / 2147483646; }; }
function rpDemo(o, cid) {
  o = o && typeof o === 'object' ? o : {}; var n = Math.max(6, Math.min(34, Math.round(Number(o.n)) || 24)), rnd = rpRng(o.seed), lv = { high: 0.1, mid: 0, low: -0.12, mix: 0 }[o.level] || 0, mix = o.mix && typeof o.mix === 'object' ? o.mix : RP_DEMO_MIX;
  var keys = Object.keys(mix).filter(function (k) { return RP_TYPES[k] && Number(mix[k]) > 0; }), sum = keys.reduce(function (a, k) { return a + Number(mix[k]); }, 0) || 1, plan = [];
  keys.forEach(function (k) { var c = Math.round(n * Number(mix[k]) / sum); for (var i = 0; i < c; i++) plan.push(k); });
  while (plan.length < n) plan.push('steady'); plan = plan.slice(0, n);
  for (var i = plan.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = plan[i]; plan[i] = plan[j]; plan[j] = t; }
  var r = function (a, b) { return a + (b - a) * rnd(); }, ri = function (a, b) { return Math.round(r(a, b)); }, hist = {}, studs = [];
  plan.forEach(function (ty, idx) {
    var no = 101 + idx, s = { no: no, nick: demoNickOf(idx), uid: 'udemo' + (idx + 1), steps: {}, dwell: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ac: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], leave: { n: 0, ms: 0 }, quiz: null, wq: null, bt: null, esc: null, dq: 0 };
    var A = { stepsN: 4, dw: [40, 90], ac: [20, 60], acc: 0.78, ms: [8000, 18000], fixed: 0, wqAvg: [550, 900], wqN: 2, bt: 1, esc: 1, dq: 1, leaveN: 0, none: 0 };
    if (ty === 'click') A = { stepsN: 4, dw: [3, 9], ac: [0, 2], acc: 0.6, ms: [5000, 9000], fixed: 0, wqAvg: [300, 600], wqN: 1, bt: 1, esc: 0, dq: 0, leaveN: 1 };
    else if (ty === 'sloppy') A = { stepsN: 4, dw: [12, 28], ac: [3, 8], acc: 0.32, ms: [1200, 2800], fixed: 1, wqAvg: [150, 350], wqN: 1, bt: 1, esc: 0, dq: 0, leaveN: 2 };
    else if (ty === 'quiettop') A = { stepsN: 4, dw: [25, 55], ac: [10, 30], acc: 0.95, ms: [6000, 10000], fixed: 0, wqAvg: 0, wqN: 0, bt: 0, esc: 0, dq: 0, leaveN: 0 };
    else if (ty === 'growth') { A.acc = 0.74; hist[no] = [{ qAcc: 0.4 }, { qAcc: 0.45 }, { qAcc: 0.5 }]; }
    else if (ty === 'help') A = { stepsN: 2, dw: [10, 22], ac: [2, 8], acc: 0.25, ms: [6000, 12000], fixed: 0, wqAvg: [80, 220], wqN: 1, bt: 0, esc: 0, dq: 0, leaveN: 6 };
    else if (ty === 'absent') A.none = 1;
    else hist[no] = [{ qAcc: Math.min(0.95, A.acc + lv) }, { qAcc: Math.min(0.95, A.acc + lv - 0.03) }];
    if (!A.none) {
      var si; for (si = 0; si < A.stepsN; si++) { s.steps[RP_STEPS[si]] = true; s.dwell[si + 1] = ri(A.dw[0], A.dw[1]); s.ac[si + 1] = ri(A.ac[0], A.ac[1]); }
      s.leave = { n: A.leaveN, ms: A.leaveN * 20000 };
      var acc = Math.max(0.05, Math.min(0.98, A.acc + (ty === 'quiettop' ? 0 : lv))), items = [], q = 0, correct = 0;
      RP_DEMO_GRP.forEach(function (g) { for (var k = 0; k < g[1]; k++) { q++; var pOk = Math.max(0.05, Math.min(0.98, acc + (g[2] - 0.7) * 0.8)), ok = rnd() < pOk ? 1 : 0; correct += ok; items.push({ qid: 'd' + q, n: q, grp: g[0], ok: ok, pick: String(ri(1, 4)), sh: A.fixed ? (rnd() < 0.8 ? '2' : String(ri(1, 4))) : String(ri(1, 4)), ms: ri(A.ms[0], A.ms[1]) }); } });
      s.quiz = { attempts: 1, score: Math.round(correct / q * 800 + 100), correct: correct, count: q, timeSec: Math.round(items.reduce(function (a, x) { return a + x.ms; }, 0) / 1000), best: 0, items: items }; s.quiz.best = s.quiz.score;
      if (A.wqN) { var sh = A.wqN * 20; s.wq = { attempts: A.wqN, avg: ri(A.wqAvg[0], A.wqAvg[1]), shown: sh, miss: Math.round(sh * (1 - Math.max(0.1, Math.min(0.95, acc))) * 0.8) }; }
      if (A.bt) s.bt = { rank: idx + 1, of: n, score: ri(300, 1500), correct: ri(3, 20), wrong: ri(1, 12) };
      if (A.esc) { var N = 10, sv = Math.round(N * Math.max(0.2, Math.min(1, acc))); s.esc = { status: sv >= N ? 'escaped' : 'timeout', solved: sv, N: N, wrong: ri(0, 6), hints: ri(0, 3), score: ri(200, 900) }; }
      s.dq = A.dq ? 1 : 0;
    }
    studs.push(s);
  });
  var tn = now();
  return { cid: String(cid || ''), pid: 'demo', title: '(가상 수업) 연습용 지문', kind: 'passage', start: tn - 45 * 60000, end: tn, demo: 1, students: studs, hist: hist };
}

/* ===================== 오늘의 하이라이트 = 복기 (설계안 §3) =====================
 * 수업이 끝난 뒤 '많이 틀린 곳·승부처'만 골라 다시 가르치는 자료를 만들어요. 반 전체 비율만 쓰고 학생 개인은 드러내지 않아요(99번·가상 제외).
 * 학습퀴즈: 문항별 오답률 + 가장 많이 고른 오답(원래 보기 번호) / 단어: 단어별 오답률 / 단어배틀: 순위가 뒤집힌 순간 / 방탈출: 오래 걸리고 틀린 문제.
 * 학생에게는 선생님이 '하이라이트 수업'을 열었을 때만 보여요(hlOpen). 응시자가 적은 문항은 minN 미만이면 빼요. */
function hlOpen(cid) { return String(setting('hl_' + cid)) === '1'; }
function hlParams() { var s = S(); return { minN: Math.max(1, Number(s.hlMinN) || 3), top: Math.max(1, Math.min(10, Number(s.hlTop) || 5)) }; }
function hlSentOf(pass, no) { var s = (pass.sentences || []).filter(function (x) { return x.no === Number(no); })[0]; return s ? { no: s.no, en: PassageLib.sentEn(pass, s.no), ko: s.ko, notes: (s.notes || []).map(function (n) { return { phrase: n.phrase, text: n.text, color: n.color }; }) } : null; }
/* "윗글의 …" 같은 문제는 윗글이 보여야 풀 수 있어요: 문제 칸에 본문이 따로 없으면(내용 일치 등) 지문 전체를 붙여 줘요. 순서 배열·단어 문제는 필요 없어요 */
function hlPassageOf(pass, it) { return (!it.stem && it.type === 'mcq') ? passageText(pass) : ''; }
function hlQuizSection(cid, pass, win, hp) {
  var pid = String(pass._id), pool = expandQuiz(pass), by = {}, first = {};
  var rs = rows('문항기록').filter(function (r) { return String(r.cid) === String(cid) && String(r.pid) === pid && Number(r.at) >= win.start && !isHidNo(r.no); });
  rs.forEach(function (r) { var k = Number(r.no); if (first[k] === undefined || Number(r.attempt) < first[k]) first[k] = Number(r.attempt); });
  rs.filter(function (r) { return Number(r.attempt) === first[Number(r.no)]; }).forEach(function (r) {
    var a = by[r.qid] = by[r.qid] || { n: 0, wrong: 0, pick: {}, ms: 0, msN: 0 }; a.n++; if (!Number(r.ok)) a.wrong++; if (r.pick !== '' && r.pick !== undefined) a.pick[r.pick] = (a.pick[r.pick] || 0) + 1; if (Number(r.ms) > 0) { a.ms += Number(r.ms); a.msN++; }
  });
  var list = Object.keys(by).filter(function (k) { return by[k].n >= hp.minN && by[k].wrong > 0; }).sort(function (x, y) { return by[y].wrong / by[y].n - by[x].wrong / by[x].n || by[y].n - by[x].n; }).slice(0, hp.top);
  return list.map(function (qid) {
    var a = by[qid], it = pool.filter(function (x) { return x.id === qid; })[0]; if (!it) return null;
    var o = { kind: 'quiz', qid: qid, n: it.n, grp: it.group, label: kindOf(it), prompt: it.prompt, stem: it.stem || '', passage: hlPassageOf(pass, it), type: it.type, choices: it.choices || null, answer: it.answer, exp: it.exp || '', ev: hlSentOf(pass, it.ev), attempts: a.n, wrong: a.wrong, wrongPct: Math.round(a.wrong / a.n * 100), avgMs: a.msN ? Math.round(a.ms / a.msN) : null, dist: null, topWrong: null };
    if (it.type === 'mcq' && it.choices) { o.dist = it.choices.map(function (c, i) { var n = a.pick[String(i + 1)] || 0; return { n: n, pct: Math.round(n / a.n * 100) }; });
      var tw = -1; o.dist.forEach(function (d, i) { if (i + 1 !== it.answer && (tw < 0 || d.n > o.dist[tw].n)) tw = i; }); if (tw >= 0 && o.dist[tw].n > 0) o.topWrong = { idx: tw + 1, pct: o.dist[tw].pct, text: it.choices[tw] }; }
    return o;
  }).filter(Boolean);
}
function hlWordSection(cid, pass, win, hp) {
  var rs = rows('단어기록').filter(function (r) { return String(r.cid) === String(cid) && Number(r.at) >= win.start && !isHidNo(r.no); }), by = {};
  rs.forEach(function (r) { var a = by[r.w] = by[r.w] || { n: 0, miss: 0, ms: 0 }; a.n += Number(r.n) || 0; a.miss += Number(r.miss) || 0; a.ms += Number(r.ms) || 0; });
  var vocab = pass && pass.vocab || [];
  return Object.keys(by).filter(function (w) { return by[w].n >= hp.minN && by[w].miss > 0; }).sort(function (x, y) { return by[y].miss / by[y].n - by[x].miss / by[x].n || by[y].miss - by[x].miss; }).slice(0, hp.top).map(function (w) {
    var a = by[w], v = vocab.filter(function (x) { return String(x.w).toLowerCase() === String(w).toLowerCase(); })[0] || {}, ex = Array.isArray(v.ex) ? v.ex[0] : v.ex;
    return { kind: 'word', w: w, m: v.m || '', pos: v.pos || '', shown: a.n, miss: a.miss, missPct: Math.round(a.miss / a.n * 100), avgMs: a.n ? Math.round(a.ms / a.n) : null, syn: v.syn || [], ant: v.ant || [], ex: ex && ex.en ? { en: ex.en, ko: ex.ko || '' } : null, sent: v.s ? hlSentOf(pass, v.s) : null };
  });
}
/* 지문 하이라이트: 지문테스트에서 반 전체가 많이 틀린 핵심표현·문장 (지문테스트 기록의 문제별 log에서 모아요) */
function hlPassSection(cid, pass, win, hp) {
  var rs = rows('지문테스트').filter(function (r) { return String(r.cid) === String(cid) && String(r.pid) === String(pass._id) && Number(r.updatedAt) >= win.start && !isHidNo(r.no) && (r.state === 'done' || r.state === 'closed'); }), by = {};
  rs.forEach(function (r) { J(r.log, []).forEach(function (x) { var k = String(x.key || ''); if (!k) return; var a = by[k] = by[k] || { key: k, n: 0, miss: 0, sn: {} }; a.n++; if (!x.ok) a.miss++; a.sn[x.sn] = (a.sn[x.sn] || 0) + 1; }); });
  return Object.keys(by).map(function (k) { return by[k]; }).filter(function (a) { return a.n >= hp.minN && a.miss > 0; }).sort(function (x, y) { return y.miss / y.n - x.miss / x.n || y.miss - x.miss; }).slice(0, hp.top).map(function (a) {
    var sn = Number(Object.keys(a.sn).sort(function (x, y) { return a.sn[y] - a.sn[x]; })[0]), sent = hlSentOf(pass, sn), low = a.key.toLowerCase(), note = null;
    if (sent) (sent.notes || []).forEach(function (n) { if (!note && String(n.phrase || '').toLowerCase().indexOf(low) >= 0) note = n; });
    if (sent && !note && sent.notes && sent.notes.length && !/^문장 \d+번$/.test(a.key)) note = sent.notes[0];
    return { kind: 'pexp', key: a.key, sn: sn, attempts: a.n, wrong: a.miss, wrongPct: Math.round(a.miss / a.n * 100), sent: sent, exp: note ? String(note.text || '') : '' };
  });
}
function hlBattleSection(cid, win, passMode) {
  var fr = rows('배틀흐름').filter(function (r) { return String(r.cid) === String(cid) && /^p/.test(String(r.bid)) === !!passMode; }).sort(function (a, b) { return Number(String(b.bid).replace(/\D/g, '')) - Number(String(a.bid).replace(/\D/g, '')); })[0]; if (!fr) return null;
  var flow = J(fr.flow, []); if (!flow.length) return null;
  var changes = [], last = null; flow.forEach(function (pt, i) { var lead = pt.s && pt.s[0] ? pt.s[0][0] : null; if (lead && last && lead !== last) changes.push({ t: pt.t, from: last, to: lead, gap: pt.s[1] ? Math.abs(pt.s[0][1] - pt.s[1][1]) : 0 }); if (lead) last = lead; });
  var final = flow[flow.length - 1].s || [];
  return { kind: 'battle', src: passMode ? 'pass' : 'word', changes: changes.slice(0, 5), leaders: flow.map(function (p) { return { t: p.t, lead: p.s && p.s[0] ? p.s[0][0] : '', score: p.s && p.s[0] ? p.s[0][1] : 0 }; }), finalTop: final.slice(0, 3), points: flow.length, lastT: flow[flow.length - 1].t };
}
function hlEscSection(cid, pass, win, hp) {
  var rs = rows('방탈출').filter(function (r) { return String(r.cid) === String(cid) && String(r.pid) === String(pass._id) && Number(r.updatedAt) >= win.start && !isHidNo(r.no); }), by = {};
  rs.forEach(function (r) {
    var st = J(r.state, null); if (!st || !st.items) return; var prevT = Number(st.startedAt) || 0;
    st.items.forEach(function (it, i) {
      var k = it.type + ':' + it.j, a = by[k] = by[k] || { type: it.type, j: it.j, n: 0, wrong: 0, hints: 0, ms: 0, msN: 0, solved: 0 };
      a.n++; a.wrong += Number(st.iw && st.iw[i]) || 0; a.hints += Number(st.hintLvl && st.hintLvl[i]) || 0; if (st.solved && st.solved[i]) a.solved++;
      var tt = Number(st.itm && st.itm[i]); if (tt > 0 && prevT) { a.ms += Math.max(0, tt - prevT); a.msN++; prevT = tt; }
    });
  });
  var pool = function (t) { return (pass.escape && pass.escape[t]) || []; };
  return Object.keys(by).map(function (k) { return by[k]; }).filter(function (a) { return a.n >= hp.minN && (a.wrong > 0 || a.hints > 0); })
    .sort(function (x, y) { return (y.wrong + y.hints * 0.5) / y.n - (x.wrong + x.hints * 0.5) / x.n; }).slice(0, hp.top).map(function (a) {
      var d = pool(a.type)[a.j] || {};
      return { kind: 'esc', type: a.type, q: d.q || d.def || d.clue || (a.type === 'order' ? '문장을 알맞은 순서로 놓기' : ''), answer: d.answer !== undefined ? d.answer : '', choices: d.choices || null, players: a.n, wrongAvg: Math.round(a.wrong / a.n * 10) / 10, hintAvg: Math.round(a.hints / a.n * 10) / 10, solvedPct: Math.round(a.solved / a.n * 100), avgMs: a.msN ? Math.round(a.ms / a.msN) : null };
    });
}
/* ===== 듣기 방탈출 하이라이트 (교실 서버 전용): 많이 막힌 자물쇠 · 방마다 통과율 · 다시 듣기를 많이 쓴 장면 =====
   기록(듣기탈출 시트)에는 '몇 번 틀렸는지(tries)'만 있고 '무엇을 골랐는지'는 없어서 보기별 비율은 못 만들어요. */
function hlKind(cid) { return String(setting('hlk_' + cid)) === 'lx' ? 'lx' : ''; }
function hlLxTurns(set, si) { return (set.scenes[si].turns || []).map(function (t) { return { spk: t.spk, en: t.en, ko: t.ko }; }); }
function hlLxLock(set, si, k, st) {
  var q = set.scenes[si].qs[k], it = { kind: 'lxq', si: si, k: k, ty: q.ty, scene: String(set.scenes[si].title || ''), cast: set.cast, turns: hlLxTurns(set, si), prompt: String(q.q || q.en || ''), why: String(q.why || '') };
  if (q.ty === 'dict') { it.en = String(q.en || ''); it.ko = String(q.ko || ''); it.answer = String(q.blank || ''); it.choices = null; }
  else if (q.ty === 'tf') { it.choices = ['O 진짜', 'X 가짜']; it.answer = q.real ? 1 : 2; if (!q.real) it.orig = String(q.orig || ''); }
  else { it.choices = (q.opts || []).slice(); it.answer = Number(q.a) || 1; }
  it.n = st.n; it.wrong = st.wrongStu; it.wrongPct = st.n ? Math.round(st.wrongStu / st.n * 100) : 0; it.avgTries = st.n ? Math.round(st.tries / st.n * 10) / 10 : 0; return it;
}
function hlLxBuild(cid) {
  var hp = hlParams(), u = RUNTIME === 'server' ? lxUseOf(cid) : null, set = u ? lsLoad(u.sid) : null, none = { sections: [], meta: { kind: 'lx', minN: hp.minN, top: hp.top, none: 1, open: hlOpen(cid) ? 1 : 0, openKind: hlKind(cid), title: '' } };
  if (!set || set.kind !== 'lsesc') return none;
  var last = {}, lock = {}, room = {}, play = {};   /* 기록은 도전할 때마다 한 줄씩 쌓이므로 (번호, 문제)마다 마지막 줄만 써요 */
  lxRowsOf(cid, u.sid).forEach(function (r) { if (!isHidNo(r.no)) last[r.no + '|' + r.k] = r; });
  Object.keys(last).map(function (x) { return last[x]; }).forEach(function (r) {
    var k = Number(r.k), no = Number(r.no);
    if (k >= 0) {
      var si = Math.floor(k / 100), qi = k % 100; if (!set.scenes[si] || !set.scenes[si].qs[qi]) return;
      var a = lock[k] = lock[k] || { si: si, k: qi, n: 0, wrongStu: 0, tries: 0 }, tr = Number(r.tries) || 0; a.n++; a.tries += tr; if (tr > 0) a.wrongStu++;
      var rm = room[si] = room[si] || { reach: {}, ok: {} }; rm.reach[no] = (rm.reach[no] || 0) + 1; if (Number(r.ok)) rm.ok[no] = (rm.ok[no] || 0) + 1;
    } else if (k <= -1 && k >= -50) { var pi = -k - 1, pp = play[pi] = play[pi] || { n: 0, sum: 0 }, pl = Number(r.plays) || 0; if (pl > 0) { pp.n++; pp.sum += pl; var rp0 = room[pi] = room[pi] || { reach: {}, ok: {} }; if (rp0.reach[no] === undefined) rp0.reach[no] = 0; } }
  });
  var secs = [], locks = Object.keys(lock).map(function (k) { return lock[k]; }).filter(function (a) { return a.n >= hp.minN && a.wrongStu > 0; })
    .sort(function (x, y) { return (y.wrongStu / y.n - x.wrongStu / x.n) || (y.tries / y.n - x.tries / x.n); }).slice(0, hp.top).map(function (a) { return hlLxLock(set, a.si, a.k, a); });
  if (locks.length) secs.push({ key: 'lxlock', title: '듣기 방탈출에서 많이 막힌 자물쇠', items: locks });
  var rooms = set.scenes.map(function (s, i) { var rm = room[i], reached = rm ? Object.keys(rm.reach).length : 0, done = 0; if (rm) Object.keys(rm.reach).forEach(function (no) { if ((rm.ok[no] || 0) >= s.qs.length) done++; }); return { i: i, title: String(s.title || ''), reached: reached, done: done, pct: reached ? Math.round(done / reached * 100) : 0 }; });
  if (rooms.some(function (r) { return r.reached >= hp.minN; }) && rooms.some(function (r) { return r.reached && r.pct < 100; })) secs.push({ key: 'lxroom', title: '방마다 통과율', items: [{ kind: 'lxrooms', rooms: rooms }] });
  var tot = 0, totN = 0; Object.keys(play).forEach(function (i) { tot += play[i].sum; totN += play[i].n; });
  var avgAll = totN ? tot / totN : 0, reps = Object.keys(play).map(function (i) { return { si: Number(i), n: play[i].n, avg: play[i].n ? play[i].sum / play[i].n : 0 }; })
    .filter(function (x) { return set.scenes[x.si] && x.n >= hp.minN && x.avg > 1.2 && x.avg > avgAll * 1.15; }).sort(function (a, b) { return b.avg - a.avg; }).slice(0, Math.min(2, hp.top)).map(function (x) {
      return { kind: 'lxrep', si: x.si, scene: String(set.scenes[x.si].title || ''), cast: set.cast, turns: hlLxTurns(set, x.si), n: x.n, avgPlays: Math.round(x.avg * 10) / 10, allAvg: Math.round(avgAll * 10) / 10 };
    });
  if (reps.length) secs.push({ key: 'lxrep', title: '다시 듣기를 많이 쓴 장면', items: reps });
  return { sections: secs, meta: { kind: 'lx', minN: hp.minN, top: hp.top, title: String(set.title || ''), open: hlOpen(cid) ? 1 : 0, openKind: hlKind(cid), students: stuRows().filter(function (s) { return String(s.cid) === String(cid) && !isHidNo(s.no); }).length } };
}
/* 가상: 지금 쓰는 듣기 방탈출 자료의 문제로 모양만 보여 줘요 (저장하지 않음) */
function hlLxDemo(cid) {
  var u = RUNTIME === 'server' ? lxUseOf(cid) : null, set = u ? lsLoad(u.sid) : null;
  if (!set || set.kind !== 'lsesc') return { sections: [], meta: { kind: 'lx', demo: 1, none: 1, minN: 3, top: 5, title: '' } };
  var picks = [], wr = [0.52, 0.41, 0.33];
  set.scenes.forEach(function (s, si) { if (picks.length < 3 && s.qs.length) picks.push([si, Math.min(s.qs.length - 1, 1)]); });
  var locks = picks.map(function (p, i) { var n = 18; return hlLxLock(set, p[0], p[1], { n: n, wrongStu: Math.round(n * wr[i]), tries: Math.round(n * wr[i] * 1.6) }); });
  var rooms = set.scenes.map(function (s, i) { var pct = Math.max(60, 96 - i * 8), r = Math.max(3, 18 - i * 2); return { i: i, title: String(s.title || ''), reached: r, done: Math.round(r * pct / 100), pct: pct }; });
  var si2 = Math.min(set.scenes.length - 1, 1), secs = [];
  if (locks.length) secs.push({ key: 'lxlock', title: '듣기 방탈출에서 많이 막힌 자물쇠', items: locks });
  secs.push({ key: 'lxroom', title: '방마다 통과율', items: [{ kind: 'lxrooms', rooms: rooms }] });
  secs.push({ key: 'lxrep', title: '다시 듣기를 많이 쓴 장면', items: [{ kind: 'lxrep', si: si2, scene: String(set.scenes[si2].title || ''), cast: set.cast, turns: hlLxTurns(set, si2), n: 14, avgPlays: 2.8, allAvg: 1.1 }] });
  return { sections: secs, meta: { kind: 'lx', demo: 1, minN: 3, top: 5, title: String(set.title || '') + ' (가상)', open: 0, students: 24 } };
}
function hlBuild(cid, kind) {
  if (kind === 'lx') return hlLxBuild(cid);
  var c = getClass(cid), pid = String(c.activePid || ''), pass = pid ? loadPassage(pid) : null, win = rpWindow(cid, false), hp = hlParams();
  if (!pass) return { sections: [], meta: { minN: hp.minN, top: hp.top, none: 1 } };
  var secs = [], vk = pass.kind === 'vocab', q = vk ? [] : hlQuizSection(cid, pass, win, hp), w = hlWordSection(cid, pass, win, hp), e = vk ? [] : hlEscSection(cid, pass, win, hp), px = vk ? [] : hlPassSection(cid, pass, win, hp), sy = vk ? [] : hlSynSection(cid, pass, win, hp);
  if (q.length) secs.push({ key: 'quiz', title: '학습퀴즈에서 많이 틀린 문제', items: q });
  if (w.length) secs.push({ key: 'word', title: '많이 틀린 단어', items: w });
  if (px.length) secs.push({ key: 'pass', title: '지문테스트에서 많이 틀린 핵심표현', items: px });
  if (sy.length) secs.push({ key: 'syn', title: '구문 확인하기에서 많이 틀린 문제', items: sy });
  if (e.length) secs.push({ key: 'esc', title: '방탈출에서 막힌 문제', items: e });
  return { sections: secs, meta: { minN: hp.minN, top: hp.top, title: String(pass.title || ''), start: win.start, open: hlOpen(cid) ? 1 : 0, openKind: hlKind(cid), students: stuRows().filter(function (s) { return String(s.cid) === String(cid) && !isHidNo(s.no); }).length } };
}
/* 가상 하이라이트: 지금 자료의 문제를 써서 모양만 보여 줘요 (저장하지 않음) */
function hlDemo(cid) {
  var c = getClass(cid), pid = String(c.activePid || ''), pass = pid ? loadPassage(pid) : null, rnd = rpRng(9); if (!pass || pass.kind === 'vocab') return { sections: [], meta: { demo: 1, none: 1 } };
  var pool = expandQuiz(pass).filter(function (x) { return x.type === 'mcq'; }).slice(0, 12), q = pool.slice(0, 4).map(function (it, i) {
    var n = 24, wr = [0.7, 0.58, 0.46, 0.38][i], wrong = Math.round(n * wr), dist = it.choices.map(function (c0, k) { return k + 1 === it.answer ? { n: n - wrong, pct: 0 } : { n: 0, pct: 0 }; }), wi = -1, left = wrong;
    it.choices.forEach(function (c0, k) { if (k + 1 === it.answer) return; var x = left > 0 ? Math.max(1, Math.round(left * (wi < 0 ? 0.6 : 0.5))) : 0; if (wi < 0) wi = k; dist[k].n = Math.min(left, x); left -= dist[k].n; }); if (left > 0) { var f = dist.findIndex(function (d, k) { return k + 1 !== it.answer; }); dist[f].n += left; }
    dist.forEach(function (d) { d.pct = Math.round(d.n / n * 100); }); var tw = -1; dist.forEach(function (d, k) { if (k + 1 !== it.answer && (tw < 0 || d.n > dist[tw].n)) tw = k; });
    return { kind: 'quiz', qid: it.id, n: it.n, grp: it.group, label: kindOf(it), prompt: it.prompt, stem: it.stem || '', passage: hlPassageOf(pass, it), type: 'mcq', choices: it.choices, answer: it.answer, exp: it.exp || '', ev: hlSentOf(pass, it.ev), attempts: n, wrong: wrong, wrongPct: Math.round(wr * 100), avgMs: 9000 + i * 2500, dist: dist, topWrong: tw >= 0 ? { idx: tw + 1, pct: dist[tw].pct, text: it.choices[tw] } : null };
  });
  var words = (pass.vocab || []).slice(0, 3).map(function (v, i) { return { kind: 'word', w: v.w, m: v.m, pos: v.pos || '', shown: 20 + i * 3, miss: 11 - i * 3, missPct: Math.round((11 - i * 3) / (20 + i * 3) * 100), avgMs: 6000, syn: v.syn || [], ant: v.ant || [], ex: null, sent: v.s ? hlSentOf(pass, v.s) : null }; });
  var secs = []; if (q.length) secs.push({ key: 'quiz', title: '학습퀴즈에서 많이 틀린 문제', items: q }); if (words.length) secs.push({ key: 'word', title: '많이 틀린 단어', items: words });
  var sn0 = (pass.sentences || [])[3] || (pass.sentences || [])[0], se0 = sn0 ? hlSentOf(pass, sn0.no) : null, nt0 = se0 && se0.notes && se0.notes[0];
  if (se0) secs.push({ key: 'pass', title: '지문테스트에서 많이 틀린 핵심표현', items: [{ kind: 'pexp', key: nt0 ? String(nt0.phrase || '').split(' / ')[0] : '문장 ' + sn0.no + '번', sn: sn0.no, attempts: 22, wrong: 13, wrongPct: 59, sent: se0, exp: nt0 ? String(nt0.text || '') : '' }, { kind: 'pexp', key: '문장 ' + (se0.no === 1 ? 2 : 1) + '번', sn: se0.no === 1 ? 2 : 1, attempts: 22, wrong: 9, wrongPct: 41, sent: hlSentOf(pass, se0.no === 1 ? 2 : 1), exp: '' }] });
  var sx0 = (pass.syntax || []).map(function (x, i) { var d = (x.drill || [])[0]; return d ? { x: x, i: i, d: d } : null; }).filter(Boolean)[0];
  if (sx0) { var t0 = String(sx0.d.text || ''), fp0 = sx0.d.type === 'fix' ? sxFixParts(sx0.d) : null; secs.push({ key: 'syn', title: '구문 확인하기에서 많이 틀린 문제', items: [{ kind: 'syn', si: sx0.i, k: 0, ty: sx0.d.type, title: String(sx0.x.title || ''), n: 22, wrong: 14, wrongPct: 64, tries: 21, q: sx0.d.type === 'fix' ? t0.replace(/\[\[([^\]|]+)\|([^\]|]+)\]\]/, '$1') : String(sx0.d.ko || ''), a: sx0.d.type === 'fix' ? t0.replace(/\[\[([^\]|]+)\|([^\]|]+)\]\]/, '$2') : String(sx0.d.en || ''), bad: fp0 ? fp0.bad : '', right: fp0 ? fp0.right : '', why: String(sx0.d.why || ''), points: (sx0.x.points || []).slice(0, 2), sent: hlSentOf(pass, sx0.x.sent) }] }); }
  return { sections: secs, meta: { demo: 1, minN: 3, top: 5, title: String(pass.title || '') + ' (가상)', open: 0, students: 24 } };
}
/* p.lx: 1 = 듣기 방탈출 하이라이트, 0 = 일반, 안 보내면 지금 열어 둔 수업의 종류 */
TEACHER.highlights = function (p) { tauth(p); var cid = cidOf(p), kind = (p.lx === undefined || p.lx === null) ? hlKind(cid) : (Number(p.lx) ? 'lx' : ''); return kind === 'lx' ? (p.demo ? hlLxDemo(cid) : hlBuild(cid, 'lx')) : (p.demo ? hlDemo(cid) : hlBuild(cid)); };
TEACHER.hlSet = function (p) { tauth(p); var cid = cidOf(p); if (p.open) setSetting('hlk_' + cid, p.k === 'lx' ? 'lx' : ''); setSetting('hl_' + cid, p.open ? '1' : '0'); return { open: p.open ? 1 : 0, k: p.open ? (p.k === 'lx' ? 'lx' : '') : hlKind(cid) }; };
STUDENT.hlGet = function (p) {
  var me = auth(p); if (!hlOpen(me.cid)) return { open: 0 };
  var d = hlBuild(me.cid, hlKind(me.cid)); d.open = 1; return d;
};
function overallAll() {
  var hit = cget('ov'); if (hit) return hit;
  var st = S(), W = { w: Number(st.wWord) || 0, p: Number(st.wPass) || 0, q: Number(st.wQuiz) || 0, e: Number(st.wEsc) || 0 }, wsum = (W.w + W.p + W.q + W.e) || 1;
  var info = {}, P = {}, PQ = {}, qz = {}, pt = {}, es = {}, wq = {}, voc = {}, SSX = ssExclude();
  passageList().forEach(function (x) { if (x.kind === 'vocab') voc[x.id] = 1; });   /* 어휘 자료: 단어테스트 점수에만 반영 (퀴즈·해석·영작 평균을 깎지 않고, 어휘만 한 학생을 순위 인원에 넣지 않아요) */
  var key = function (r) { return String(r.cid) + ':' + Number(r.no); };
  stuRows().forEach(function (r) { info[key(r)] = { nick: String(r.nick), av: avNorm(r.avatar) }; });   /* 99번(테스트)은 종합 랭킹 분모에서 빠져요 */
  var touch = function (k, pid, isWq) { if (!info[k]) return false; if (voc[pid]) { if (!isWq) return false; (P[k] = P[k] || {})[pid] = 1; return true; } (P[k] = P[k] || {})[pid] = 1; (PQ[k] = PQ[k] || {})[pid] = 1; return true; };
  rows('진행').forEach(function (r) { var k = key(r); if (SSX[k + ':' + r.pid]) return; if (touch(k, String(r.pid))) { (qz[k] = qz[k] || {})[String(r.pid)] = r.best === '' ? 0 : Number(r.best) || 0; } });
  rows('방탈출').forEach(function (r) { var k = key(r); if (!info[k] || !(r.status === 'escaped' || r.status === 'timeout') || r.score === '') return; var m = (es[k] = es[k] || {}), pid = String(r.pid), sc = Number(r.score) || 0; if (!(m[pid] >= sc)) m[pid] = sc; });
  /* 단어테스트: 지문마다 도전들의 평균 점수 (1000점 만점) */
  var wqAcc = {}; rows('단어퀴즈').forEach(function (r) { if (r.state !== 'done' && r.state !== 'closed') return; var k = key(r), pid = String(r.pid); if (!info[k] || ssSkipRow(SSX[k + ':' + pid], r)) return; var a = ((wqAcc[k] = wqAcc[k] || {})[pid] = (wqAcc[k][pid] || { s: 0, n: 0 })); a.s += Number(r.score) || 0; a.n++; });
  Object.keys(wqAcc).forEach(function (k) { wq[k] = {}; Object.keys(wqAcc[k]).forEach(function (pid) { wq[k][pid] = Math.min(1, wqAcc[k][pid].s / wqAcc[k][pid].n / 1000); touch(k, pid, true); }); });
  /* 지문테스트: 지문마다 도전들의 평균 점수 (1000점 만점). 한 번도 안 본 학생은 이 칸을 빼고 계산해요(깎지 않아요) */
  var ptAcc = {}; rows('지문테스트').forEach(function (r) { if (r.state !== 'done' && r.state !== 'closed') return; var k = key(r), pid = String(r.pid); if (!info[k] || ssSkipRow(SSX[k + ':' + pid], r)) return; var a = ((ptAcc[k] = ptAcc[k] || {})[pid] = (ptAcc[k][pid] || { s: 0, n: 0 })); a.s += Number(r.score) || 0; a.n++; });
  Object.keys(ptAcc).forEach(function (k) { pt[k] = {}; Object.keys(ptAcc[k]).forEach(function (pid) { pt[k][pid] = Math.min(1, ptAcc[k][pid].s / ptAcc[k][pid].n / 1000); touch(k, pid, true); }); });
  var mean = function (o, f) { var ks = Object.keys(o || {}); if (!ks.length) return 0; var t = 0; ks.forEach(function (x) { t += f(o[x], x); }); return t / ks.length; };
  var list = [];
  Object.keys(info).forEach(function (k) {
    var pids = P[k] || {}, pq = PQ[k] || {}, cq = mean(pq, function (v, pid) { return Math.min(1, ((qz[k] || {})[pid] || 0) / (QUIZ_PTS + QUIZ_TIME_PTS)); }), cp = pt[k] ? mean(pt[k], function (v) { return v; }) : null;
    var ce = mean(es[k], function (v) { return Math.min(1, v / (ESC_Q + ESC_T)); });
    var cw = mean(pids, function (v, pid) { return ((wq[k] || {})[pid]) || 0; });
    var wuse = cp === null ? wsum - W.p : wsum, total = (W.w * cw + (cp === null ? 0 : W.p * cp) + W.q * cq + W.e * ce) / (wuse || 1) * 100;
    if (Object.keys(pids).length || es[k]) list.push({ k: k, nick: info[k].nick, av: info[k].av, score: Math.round(total * 10) / 10, c: [Math.round(cw * 100), cp === null ? null : Math.round(cp * 100), Math.round(cq * 100), Math.round(ce * 100)] });
  });
  list.sort(function (a, b) { return b.score - a.score || (a.k < b.k ? -1 : 1); });
  var N = list.length, out = {}, rk = 0;
  list.forEach(function (r, i) { if (i === 0 || r.score < list[i - 1].score) rk = i + 1; r.rank = rk; r.pct = Math.max(1, Math.ceil(rk / N * 100)); out[r.k] = i; });
  var res = { list: list.map(function (r) { return { k: r.k, nick: r.nick, av: r.av, score: r.score, c: r.c, rank: r.rank, pct: r.pct }; }), idx: out, N: N, w: [W.w, W.p, W.q, W.e] };
  cput('ov', res, 60); return res;
}
function overallOf(me) { var o = overallAll(), i = o.idx[String(me.cid) + ':' + Number(me.no)]; if (i === undefined) return null; var r = o.list[i]; return { pct: r.pct, rank: r.rank, N: o.N, score: r.score, c: r.c }; }
STUDENT.overallRank = function (p) {
  var me = auth(p), o = overallAll(), mk = String(me.cid) + ':' + Number(me.no), mine = overallOf(me);
  return { list: o.list.slice(0, 30).map(function (r) { return { rank: r.rank, nick: r.nick, av: r.av, score: r.score, me: r.k === mk }; }), total: o.N, mine: mine, w: o.w };
};
TEACHER.gameToggle = function (p) { tauth(p); var c = getClass(cidOf(p)); setSetting('gm_' + c.id, p.on ? '1' : '0'); return TEACHER.state(p); };
TEACHER.gameClear = function (p) { tauth(p); var cid = cidOf(p); delWhere('게임', function (r) { return String(r.cid) === cid; }); return TEACHER.state(p); };


/* ---------- 집에서 복습하기 (수업 기록·랭킹·방탈출과 완전히 따로예요) ---------- */
var REVIEW = {};
/* 반마다 복습·게임에서 볼 수 있는 지문: 교사 화면의 지문 목록 순서에서, 그 반에 지금 열린 지문까지(그 지문 포함). 그보다 아래 지문은 미리 볼 수 없어요 */
function openedPids(cid) {
  var c = getClass(String(cid)), o = {}; if (!c || !c.activePid) return o;
  var list = passageList(), idx = -1; list.forEach(function (x, i) { if (x.id === String(c.activePid)) idx = i; });
  for (var i = 0; i <= idx; i++) o[list[i].id] = 1;
  return o;
}
function reviewOpen() { return String(setting('reviewOpen')) === '1'; }
function reviewCode() { return String(setting('reviewCode') || '').trim(); }
function rvAuth(p) { var me = auth(p); if (!reviewOpen()) fail('지금은 복습이 닫혀 있어요. 선생님이 열면 다시 들어올 수 있어요.'); return me; }
function rvPassage(pid, cid) { var o = loadPassage(String(pid || '')); if (!o || o._status !== 'published' || !openedPids(cid)[String(pid)]) fail('복습할 수 있는 지문이 아니에요. 선생님이 우리 반에 열어 준 지문만 볼 수 있어요.'); return o; }
function rvList(cid) { var op = openedPids(cid); return passageList().filter(function (x) { return x.status === 'published' && op[x.id]; }).map(function (x) { return { id: x.id, title: x.title, num: x.num, label: x.label }; }); }
function rvAgg() {
  var a = cget('rvagg'); if (a) return a; a = {};
  rows('복습').forEach(function (r) {
    var k = String(r.cid) + ':' + Number(r.no), o = a[k] || (a[k] = { n: 0, last: 0, sum: 0, pids: {} });
    o.n++; o.sum += Number(r.score) || 0; o.last = Math.max(o.last, Number(r.at) || 0); var q = o.pids[String(r.pid)] || (o.pids[String(r.pid)] = { n: 0, best: 0 }); q.n++; q.best = Math.max(q.best, Number(r.score) || 0);
  });
  cput('rvagg', a, 30); return a;
}
function rvStat(me) { var o = rvAgg()[String(me.cid) + ':' + Number(me.no)] || { n: 0, last: 0, sum: 0, pids: {} }; return { n: o.n, last: o.last, avg: o.n ? Math.round(o.sum / o.n) : null, pids: o.pids }; }
function rvPayload(me) {
  var st = S(); return { me: { cid: String(me.cid), no: Number(me.no), nick: String(me.nick), avatar: avNorm(me.avatar) }, className: getClass(me.cid).name, list: rvList(me.cid), stat: rvStat(me), settings: { count: st.count, csat: st.csat }, now: now() };
}
REVIEW.info = function (p) { return { open: reviewOpen(), classes: classes().map(function (c) { return { id: c.id, name: c.name }; }), now: now() }; };
REVIEW.join = function (p) {
  if (!reviewOpen()) fail('지금은 복습이 닫혀 있어요. 선생님이 열면 들어올 수 있어요.');
  var code = reviewCode(); if (!code) fail('복습 코드가 아직 정해지지 않았어요. 선생님께 물어봐 주세요.');
  if (String(p.code || '').trim().toLowerCase() !== code.toLowerCase()) fail('복습 코드가 맞지 않아요. 선생님이 알려 준 코드를 다시 확인해 주세요.');
  var cl = classes().filter(function (c) { return c.id === String(p.cid); })[0]; if (!cl) fail('반을 골라 주세요.');
  var J1 = loginWho(cl, p); if (J1.step) return { step: J1.step, className: cl.name };
  var out = rvPayload(J1.me); out.token = String(J1.me.token); out.renamed = J1.renamed; out.nickBlocked = J1.blocked; return out;
};
REVIEW.state = function (p) { return rvPayload(rvAuth(p)); };
REVIEW.stat = function (p) { return { stat: rvStat(rvAuth(p)) }; };
REVIEW.ptPractice = function (p) { var me = rvAuth(p); return ptPracticeOf(rvPassage(p.pid, me.cid), p); };
REVIEW.passage = function (p) { var me = rvAuth(p); return { passage: studyView(rvPassage(p.pid, me.cid), true) }; };   /* 집 복습은 기록 없는 연습이라 구문 확인 문제를 그대로(화면에서 채점) */
REVIEW.quizStart = function (p) {
  var me0 = rvAuth(p), pass = rvPassage(p.pid, me0.cid), st = S(), pool = expandQuiz(pass), items, perm = {};
  if (Array.isArray(p.ids) && p.ids.length) { var want = {}; p.ids.slice(0, 60).forEach(function (i) { want[String(i)] = 1; }); items = pool.filter(function (x) { return want[String(x.id)]; }); if (!items.length) fail('다시 풀 문제를 찾을 수 없어요.'); }
  else { var n = Math.round(Number(p.count)) || st.count; n = Math.max(3, Math.min(40, n)); items = pickItems(shuffleArr(pool), n, st.csat); }
  items = shuffleArr(items.filter(function (x) { return x.group !== 'csat'; })).concat(shuffleArr(items.filter(function (x) { return x.group === 'csat'; })));
  items.forEach(function (x) { if (canShuffle(x)) { var pm = shuffleArr(x.choices.map(function (c, i) { return i; })), g = 0; if (x.type === 'order') while (g++ < 30 && x.ord && isAscSents(x.ord, pm)) pm = shuffleArr(pm); perm[x.id] = pm; } });
  return { pid: pass._id, ids: items.map(function (x) { return x.id; }), perm: perm, items: items.map(function (x) { return publicItemP(x, perm[x.id]); }), poolSize: pool.length };
};
function rvPermOk(pm, n) { if (!Array.isArray(pm) || pm.length !== n) return false; var seen = {}; return pm.every(function (v) { v = Number(v); if (!(v >= 0 && v < n) || seen[v]) return false; seen[v] = 1; return true; }); }
REVIEW.quizSubmit = function (p) {
  var me = rvAuth(p), pass = rvPassage(p.pid, me.cid), pool = expandQuiz(pass), ids = Array.isArray(p.ids) ? p.ids.slice(0, 60) : [], answers = p.answers || {}, permIn = p.perm || {};
  var items = ids.map(function (id) { return pool.filter(function (x) { return String(x.id) === String(id); })[0]; }).filter(Boolean); if (!items.length) fail('제출할 문제가 없어요.');
  var sumW = items.reduce(function (s0, i) { return s0 + i.weight; }, 0), out = [], total = 0, correct = 0, by = {};
  items.forEach(function (it) {
    var pm = canShuffle(it) && rvPermOk(permIn[it.id], it.choices.length) ? permIn[it.id].map(Number) : null, ans = answers[it.id];
    if (canShuffle(it) && !pm) pm = it.choices.map(function (c, i) { return i; });
    var f = gradeItem(it, toOrig(it, ans, pm)), pts = it.weight / sumW * 100;
    total += f * pts; if (f) correct++; var k = kindOf(it); by[k] = by[k] || { n: 0, sum: 0 }; by[k].n++; by[k].sum += f;
    out.push(quizRow(it, pm, ans, f, pts, f * pts, true));
  });
  var score = Math.round(total);
  putRow('복습', { cid: me.cid, no: me.no, pid: pass._id, score: score, correct: correct, count: items.length, at: now() }); cdel('rvagg');
  return { rows: out, score: score, correct: correct, count: items.length, by: by, stat: rvStat(me) };
};
REVIEW.setAvatar = STUDENT.setAvatar; REVIEW.nickCheck = accNickCheck; REVIEW.nickChange = accNickChange; REVIEW.pwChange = accPwChange;
REVIEW.gameState = function (p) { return gameStateOf(rvAuth(p), true); };
REVIEW.gameWords = function (p) { return gameWordsOf(rvAuth(p), true); };
REVIEW.gameSubmit = function (p) { return gameSubmitOf(rvAuth(p), p, true); };
REVIEW.gameRank = function (p) { return gameRankOf(rvAuth(p), p); };
TEACHER.reviewSet = function (p) {
  tauth(p);
  if (p.code !== undefined) { var c = String(p.code).trim(); if (c.length > 20) fail('복습 코드는 20글자 이하로 해 주세요.'); if (/\s/.test(c)) fail('복습 코드에는 띄어쓰기를 넣을 수 없어요.'); setSetting('reviewCode', c); }
  if (p.open !== undefined) { if (p.open && !reviewCode()) fail('먼저 복습 코드를 정해 주세요.'); setSetting('reviewOpen', p.open ? '1' : '0'); }
  return TEACHER.state(p);
};

/* ---------- 관제탑: 학생이 지금 어느 단계에 있는지, 단계마다 몇 분 머물렀는지 (교실 서버에서만 모아요) ----------
 * 단계 번호: 0 기타(홈·랭킹 등) · 1 단어 · 2 지문분석 · 3 글의 핵심 · 4 구문보기 · 5 문제풀기 · 6 방탈출 대기실 · 7 방탈출 진행 · 8 게임
 * 학생 화면이 5초마다 알려 주는 위치를 메모리에 쌓고, 1분마다 '체류기록' 탭에 하루치를 저장해요 (서버를 껐다 켜도 이어져요). */
var DW = {};
var DW_NAMES = ['기타', '단어', '지문분석', '글의 핵심', '구문보기', '문제풀기', '방탈출 대기실', '방탈출 진행', '게임', '홈'];
var DW_IDLE_STUDY = 180, DW_IDLE_QUIZ = 120;   /* 반응이 없다고 보는 시간(초): 학습 3분, 문제 풀이 2분 */
var DW_GAP_MS = 20000, DW_FLUSH_MS = 60000, DW_OFF_MS = 180000, DW_STUCK_MS = 180000, DW_DUP_MS = 25000;
function dwCls(cid) {
  cid = String(cid); var day = gameDay(), pid = '', key = cid; try { pid = String(SS_ACT && SS_ACT.cid === cid ? SS_ACT.old : getClass(cid).activePid || ''); } catch (e) {}
  /* 자율모드에서 반의 진도와 다른 지문을 고른 학생은 그 지문 몫을 따로 모아요(키 '반#지문') */
  if (SS_ACT && SS_ACT.cid === cid && SS_ACT.pid !== pid) { pid = SS_ACT.pid; key = cid + '#' + pid; }
  var R = DW[key];
  /* 진도(자료)가 바뀌면 새로 집계해요: 저장 키를 '날짜|진도'로 달리 해서 진도마다 따로 쌓아요 */
  if (R && (R.day !== day || R.pid !== pid)) { dwFlush(key, true); R = DW[key] = null; }
  if (!R) { R = DW[key] = { key: key, cid: cid, day: day, pid: pid, sk: day + (pid ? '|' + pid : ''), m: {}, flushAt: now() }; dwLoad(R, cid); }
  return R;
}
/* 이 반의 모든 집계(반 진도 + 자율모드에서 학생들이 고른 지문들) */
function dwAll(cid) { cid = String(cid); var out = [dwCls(cid)]; Object.keys(DW).forEach(function (k) { if (k.indexOf(cid + '#') === 0 && DW[k]) out.push(DW[k]); }); return out; }
/* 학생마다 가장 최근에 소식이 온 집계를 위치로 쓰고, 단계별 머문 시간은 지문을 모두 더해요 */
function dwMerged(cid) {
  var map = {}, all = dwAll(cid);
  all.forEach(function (R) { Object.keys(R.m).forEach(function (n) {
    var r = R.m[n], o = map[n];
    if (!o) { o = map[n] = Object.assign({}, r, { t: r.t.slice(), ac: (r.ac || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]).slice(), pid: R.pid, pids: {} }); o.pids[R.pid] = Math.round(r.t.reduce(function (a, b) { return a + b; }, 0)); return; }
    var sec = Math.round(r.t.reduce(function (a, b) { return a + b; }, 0)); o.pids[R.pid] = (o.pids[R.pid] || 0) + sec;
    for (var i = 0; i < 10; i++) o.t[i] += r.t[i];
    if (r.ac) for (i = 0; i < 10; i++) o.ac[i] += r.ac[i] || 0;
    if ((r.at || 0) > (o.at || 0)) { var t2 = o.t, ac2 = o.ac, pids2 = o.pids; Object.keys(r).forEach(function (k) { if (k !== 't' && k !== 'ac') o[k] = r[k]; }); o.pid = R.pid; o.t = t2; o.ac = ac2; o.pids = pids2; }
  }); });
  return map;
}
function dwLoad(R, cid) {
  try {
    rows('체류기록').forEach(function (x) {
      if (String(x.cid) !== String(cid) || String(x.day) !== R.sk) return;
      var t = [], i; for (i = 0; i < 10; i++) t.push(Number(x['t' + i]) || 0);
      R.m[Number(x.no)] = { no: Number(x.no), k: Math.max(0, Math.min(9, Number(x.lk) || 0)), d: Number(x.ld) || 0, since: 0, at: 0, t: t, view: null, dirty: false };
    });
  } catch (e) {}
}
function dwReport(me, p) {
  var R = dwCls(me.cid), t = now(), no = Number(me.no);
  var k = Math.max(0, Math.min(9, Math.round(Number(p.pk)) || 0)), d = Math.max(0, Math.min(99, Math.round(Number(p.pd)) || 0));
  var r = R.m[no];
  if (!r) r = R.m[no] = { no: no, k: k, d: d, since: t, at: t, t: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], view: null, dirty: true, hid: 0, hidAt: 0 };
  else {
    var gap = t - r.at;
    if (r.at && gap > 0 && gap < DW_GAP_MS) { r.t[r.k] += gap / 1000; r.dirty = true; }  /* 끊겼던 시간은 세지 않아요 */
    if (!r.at || gap >= DW_GAP_MS || k !== r.k) r.since = t;
    r.k = k; r.d = d; r.at = t;
  }
  r.nick = String(me.nick || '');
  var dv = String(p.dv || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 24);   /* 기기 표식: 같은 번호가 서로 다른 기기에서 동시에 접속하면 알려요 */
  if (dv) {
    r.dvs = r.dvs || {}; var d0 = r.dvs[dv] || (r.dvs[dv] = { first: t, last: t }); d0.last = t;
    var live0 = Object.keys(r.dvs).filter(function (k) { if (t - r.dvs[k].last > DW_DUP_MS) { delete r.dvs[k]; return false; } return true; });
    if (live0.length > 1) { r.dup = 1; r.dupAt = t; r.dupOwner = live0.sort(function (a, b) { return r.dvs[a].first - r.dvs[b].first; })[0]; } else r.dup = 0;
  }
  var hd = p.hid ? 1 : 0; if (hd && !r.hid) r.hidAt = t; if (!hd) r.hidAt = 0; r.hid = hd;
  r.ia = Math.max(0, Math.min(86400, Math.round(Number(p.ia)) || 0)); r.iaAt = t;
  r.act = String(p.pa || '').replace(/[^0-9A-Za-z가-힣 ·()\/%.:-]/g, '').slice(0, 30);   /* 지금 하는 활동 이름(자율모드 관제탑) */
  r.ac = r.ac || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; r.ac[k] += Math.max(0, Math.min(500, Math.round(Number(p.ac)) || 0));   /* 단계마다 화면 반응(클릭·스크롤·입력) 횟수 */   /* 학생이 마지막으로 반응한 지 ia초 */
  var v = p.vw; if (v && typeof v === 'object' && LIVE_SCREENS.indexOf(String(v.sc)) >= 0) {
    var dd = v.dict && typeof v.dict === 'object' ? { i: Math.round(Number(v.dict.i)), t: String(v.dict.t || '').slice(0, 60), s: Math.round(Number(v.dict.s)) || 0 } : null; if (dd && !(dd.i >= -1)) dd = null;
    r.view = { sc: String(v.sc), sno: Math.max(0, Math.round(Number(v.sno)) || 0), frac: Math.max(0, Math.min(1, Number(v.frac) || 0)), dict: dd, at: t };
  } else r.view = null;
  dwFlush(R.key, false);
}
function dwFlush(key, force) {
  var R = DW[String(key)]; if (!R) return; var cid = R.cid, t = now(); if (!force && t - R.flushAt < DW_FLUSH_MS) return; R.flushAt = t;
  var nos = Object.keys(R.m).filter(function (n) { return R.m[n].dirty; }); if (!nos.length) return;
  var ex = {}; rows('체류기록').forEach(function (x) { if (String(x.cid) === String(cid) && String(x.day) === R.sk) ex[Number(x.no)] = x._r; });
  nos.forEach(function (n) {
    var r = R.m[n], o = { day: R.sk, cid: String(cid), no: r.no, lk: r.k, ld: r.d, updatedAt: t }, i; for (i = 0; i < 10; i++) o['t' + i] = Math.round(r.t[i]);
    if (ex[r.no]) o._r = ex[r.no]; putRow('체류기록', o); r.dirty = false;
  });
}
/* 관제탑 한 번 읽기: 번호순 학생 한 줄씩 + 반 평균 + 단계별 인원 + 확인이 필요한 학생 */
/* 가상 미리보기 학생 닉네임: '졸린고양이'처럼 랜덤(같은 화면을 보는 동안은 같은 이름이 유지돼요, 서로 안 겹쳐요) */
var DEMO_NICK_ORDER = null;
function demoNickOf(i) {
  var A = ['졸린', '빠른', '용감한', '수줍은', '반짝이는', '느긋한', '엉뚱한', '씩씩한', '다정한', '똘똘한', '듬직한', '말랑한', '깜찍한', '든든한', '포근한', '날쌘'], N = ['고양이', '토끼', '여우', '펭귄', '다람쥐', '코알라', '수달', '고래', '부엉이', '판다', '오리', '사슴', '너구리', '햄스터', '알파카', '돌고래'];
  if (!DEMO_NICK_ORDER) { var all = [], k, j, t; for (k = 0; k < A.length * N.length; k++) all.push(k); for (k = all.length - 1; k > 0; k--) { j = Math.floor(Math.random() * (k + 1)); t = all[k]; all[k] = all[j]; all[j] = t; } DEMO_NICK_ORDER = all; }
  var v = DEMO_NICK_ORDER[Math.abs(Number(i) || 0) % DEMO_NICK_ORDER.length];
  return A[Math.floor(v / N.length)] + N[v % N.length];
}
TEACHER.watch = function (p) {
  tauth(p); var cid = cidOf(p), c = getClass(cid), R = dwCls(cid), t = now(), act = livePhaseNow(liveRec(cid)) === 'activity', i;
  var RM = classModeOf(cid) === 'free' ? dwMerged(cid) : R.m;   /* 자율모드: 학생마다 가장 최근 지문 위치 + 지문 합친 머문 시간 */
  var studs = stuRows().filter(function (s) { return String(s.cid) === String(cid); }).sort(function (a, b) { return Number(a.no) - Number(b.no); }), lvMap = leaveMap(cid);
  var sum = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], cnt = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  studs.forEach(function (s) { var r = RM[Number(s.no)]; if (!r) return; for (i = 0; i < 10; i++) if (r.t[i] > 0) { sum[i] += r.t[i]; cnt[i]++; } });
  var avg = sum.map(function (x, k) { return cnt[k] ? x / cnt[k] : 0; });
  var here = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], onN = 0, idleN = 0, alerts = [];
  /* 비교 기준은 '나를 뺀 다른 학생들'의 평균이에요 (나 자신이 평균을 끌어올려 알림이 안 울리는 일을 막아요) */
  var othAvg = function (k, own) { var n = cnt[k] - (own > 0 ? 1 : 0); return n > 0 ? (sum[k] - own) / n : 0; };
  var stpMap = {}; try { rows('진행').forEach(function (r0) { if (String(r0.pid) === String(c.activePid || '') && String(r0.cid) === String(cid)) { var so = stepsOf(r0), n0 = 0; STEPS.forEach(function (k0) { if (so[k0]) n0++; }); stpMap[Number(r0.no)] = n0; } }); } catch (eS) {}   /* 도장(단계 완료) 개수: 성실한 학생 순서에 써요 */
  var list = studs.map(function (s) {
    var no = Number(s.no), r = RM[no], o = { no: no, stp: stpMap[no] || 0, nick: String(s.nick || ''), k: -1, d: 0, run: 0, t: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], hi: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], conn: 'never', age: 0, flag: '', hid: 0, hs: 0, leave: lvMap[no] || { n: 0, ms: 0 } };
    if (!r) return o;
    for (i = 0; i < 10; i++) { o.t[i] = Math.round(r.t[i]); var oa = othAvg(i, r.t[i]); o.hi[i] = (r.t[i] >= DW_STUCK_MS / 1000 && oa > 0 && r.t[i] >= 2 * oa) ? 1 : 0; }
    o.k = r.k; o.d = r.d; if (r.pid) { o.pid = r.pid; o.act = r.act || ''; }
    if (!r.at) { o.conn = 'left'; return o; }
    o.age = Math.round((t - r.at) / 1000);
    if (t - r.at >= DW_OFF_MS) { o.conn = 'off'; o.flag = 'off'; alerts.push({ no: no, nick: o.nick, kind: 'off', k: r.k, d: r.d, sec: o.age, avg: 0 }); return o; }
    o.conn = 'on'; onN++; here[r.k]++; o.run = Math.round((t - r.since) / 1000);
    if (r.dup && t - (r.dupAt || 0) < 30000) { o.dup = 1; alerts.push({ no: no, nick: o.nick, kind: 'dup', k: r.k, d: r.d, sec: 0, avg: 0 }); }   /* 같은 번호가 두 기기에서 접속 중 (번호 도용 의심) */
    if (r.hid && r.hidAt) { o.hid = 1; o.hs = Math.round((t - r.hidAt) / 1000); return o; }   /* 전체 화면을 벗어난 학생은 '이탈'로 따로 세요 */
    if (o.hi[r.k] && (r.k === 5 || r.k === 7 || r.k === 3 || r.k === 4)) alerts.push({ no: no, nick: o.nick, kind: 'stuck', k: r.k, d: r.d, sec: Math.round(r.t[r.k]), avg: Math.round(othAvg(r.k, r.t[r.k])) });   /* 관전 포인트: 다른 학생들보다 훨씬 오래 한 곳에 머물러요(막힘) */
    var idle = Math.round((Number(r.ia) || 0) + (t - (Number(r.iaAt) || t)) / 1000), thr = r.k === 5 ? DW_IDLE_QUIZ : DW_IDLE_STUDY;
    o.idle = idle;
    if (!act && liveMode(cid) === 'off' && r.k !== 6 && r.k !== 7 && r.k !== 8 && idle >= thr) { o.flag = 'idle'; idleN++; alerts.push({ no: no, nick: o.nick, kind: 'idle', k: r.k, d: r.d, sec: idle, avg: 0 }); }
    return o;
  });
  /* 반 학생 대부분이 동시에 반응이 없으면 설명·활동 시간이라서 판정하지 않아요 */
  if (onN >= 3 && idleN / onN >= 0.7) { alerts = alerts.filter(function (a) { return a.kind !== 'idle'; }); list.forEach(function (o) { if (o.flag === 'idle') o.flag = ''; }); }
  var ssi = classModeOf(cid) === 'free' ? ssWatchInfo(cid, list) : null;
  if (ssi) ssi.hop.forEach(function (h0) { alerts.push({ no: h0.no, nick: h0.nick, kind: 'hop', k: 0, d: 0, sec: h0.n, avg: 0 }); });   /* 자율모드: 지문을 자주 바꾸는데 도장이 없는 학생 */
  var ordK = { stuck: 0, idle: 0, hop: 1, dup: 1, off: 2 };
  alerts.sort(function (a, b) { return ordK[a.kind] - ordK[b.kind] || b.sec - a.sec; });
  return { cid: cid, className: c.name, now: t, act: act, avg: avg.map(function (x) { return Math.round(x); }), here: here, onN: onN, total: studs.length, rows: list, alerts: alerts, names: DW_NAMES, cm: classModeOf(cid), ss: ssi };
};
/* 화면보기: 그 학생이 지금 보고 있는 지문 화면(메뉴·스크롤·사전)을 읽기 전용으로 */
TEACHER.peek = function (p) {
  tauth(p); var cid = cidOf(p), c = getClass(cid), R = dwCls(cid), no = Number(p.no), s = rows('학생').filter(function (x) { return String(x.cid) === String(cid) && Number(x.no) === no; })[0];
  if (!s) fail('학생을 찾을 수 없어요.');
  var r = dwMerged(cid)[no], t = now(), o = { cid: cid, no: no, nick: String(s.nick || ''), pid: String(c.activePid || ''), k: -1, d: 0, conn: 'never', age: 0, view: null, now: t };
  if (r) { o.k = r.k; o.d = r.d; if (!r.at) o.conn = 'left'; else { o.age = Math.round((t - r.at) / 1000); o.conn = (t - r.at) >= DW_OFF_MS ? 'off' : 'on'; } if (o.conn === 'on') o.view = r.view; dwAll(cid).forEach(function (R2) { if (R2.m[no]) R2.m[no].want = t; }); o.hid = r.hid ? 1 : 0; o.hs = r.hid && r.hidAt ? Math.round((t - r.hidAt) / 1000) : 0;
    if (r.snap) { var sn = r.snap; o.snap = { at: sn.at, age: Math.round((t - sn.at) / 1000), w: sn.w, hh: sn.hh, y: sn.y, bc: sn.bc, ac: sn.ac, sc: sn.sc }; if (Number(p.have) !== sn.at) o.html = sn.h; } }
  return o;
};
TEACHER.suggestions = function (p) {
  tauth(p); var names = {}; rows('반').forEach(function (c) { names[String(c.id)] = String(c.name || ''); });
  var list = rows('제안').map(function (r) { return { cid: String(r.cid), cn: names[String(r.cid)] || '', no: Number(r.no), nick: String(r.nick || ''), text: String(r.text || ''), at: Number(r.at) || 0, read: Number(r.read) ? 1 : 0 }; });
  list.sort(function (a, b) { return b.at - a.at; }); return { list: list.slice(0, 300), unread: list.filter(function (x) { return !x.read; }).length };
};
TEACHER.suggestRead = function (p) {
  tauth(p); var r = rows('제안').filter(function (x) { return String(x.cid) === String(p.cid) && Number(x.no) === Number(p.no) && Number(x.at) === Number(p.at); })[0];
  if (r) { r.read = p.read ? 1 : 0; putRow('제안', r); } return { ok: true };
};
var READONLY = { 's.ptPractice': 1, 'r.ptPractice': 1, 't.ptPractice': 1, 't.carryExport': 1, 't.carryPreview': 1, 't.profiles': 1, 's.growth': 1, 't.livePick': 1, 't.gameState': 1, 't.gameWords': 1, 't.gameSubmit': 1, 't.gameRank': 1, 't.livePhase': 1, 't.liveTimer': 1, 't.liveInk': 1, 's.liveDone': 1, 't.liveSet': 1, 't.liveInfo': 1, 't.liveBoot': 1, 't.watch': 1, 't.peek': 1, 's.snap': 1, 's.liveGet': 1, 's.liveFollow': 1, 's.dqGet': 1, 's.dqCloud': 1, 's.pidCheck': 1, 'r.info': 1, 'r.nickCheck': 1, 's.nickCheck': 1, 'r.state': 1, 'r.stat': 1, 'r.passage': 1, 'r.quizStart': 1, 'r.gameState': 1, 'r.gameWords': 1, 'r.gameRank': 1, 's.escRank': 1, 's.quizClock': 1, 's.escClock': 1, 's.lobbyPoll': 1, 's.rank': 1, 's.gameState': 1, 's.gameWords': 1, 's.gameRank': 1, 's.escPrepare': 1, 's.escStart': 1, 's.escState': 1, 's.escAnswer': 1, 't.state': 1, 't.passageGet': 1, 't.passageCheck': 1 };
/* ---------- 접속 경로 표시: 학생이 교실 서버로 들어왔는지(서버), 구글 앱스크립트로 들어왔는지(앱) ---------- */
var RUNTIME = (typeof __NODE__ !== 'undefined') ? 'server' : 'app';
function seenKey(no, tok) { return String(Number(no)) + ':' + String(tok || '').slice(0, 10); }
function seenTouch(p) { if (p && p.no && p.token) cput('seen:' + seenKey(p.no, p.token), now(), 120); }
/* 이쪽(서버 또는 구글)에서 최근 2분 안에 소식이 있었던 학생 목록 [[번호, 토큰앞부분, 시각], …] — 반대쪽에 알려 줘요 */
function localSeenList() {
  var out = [], t = now(); stuRows().forEach(function (r) { var k = seenKey(r.no, r.token), v = Number(cget('seen:' + k) || 0); if (v && t - v < 120000) out.push([Number(r.no), String(r.token || '').slice(0, 10), v]); });
  return out;
}
function remoteSeenSet(list, via) { (list || []).forEach(function (e) { if (e && e.length >= 3) cput('rem:' + seenKey(e[0], e[1]), { v: via, t: Number(e[2]) || 0 }, 150); }); }
/* 학생 한 명이 지금 어디로 들어와 있는지: 'server' | 'app' | '' (둘 다면 더 최근 쪽) */
function presenceOf(s) {
  var k = seenKey(s.no, s.token), t = now(), lo = Number(cget('seen:' + k) || 0), rm = cget('rem:' + k), best = '', bt = 0;
  if (lo && t - lo < 30000) { best = RUNTIME; bt = lo; }
  if (rm && rm.t && t - rm.t < 60000 && rm.t > bt) { best = rm.v; bt = rm.t; }
  return best;
}
function api(action, p) {
  p = p || {}; var parts = String(action).split('.'), table = parts[0] === 's' ? STUDENT : parts[0] === 'r' ? REVIEW : parts[0] === 't' ? TEACHER : null, fn = table && table[parts[1]];
  if (typeof fn !== 'function') return { ok: false, err: '알 수 없는 요청이에요.' };
  var lock = null, ssr = null;
  try {
    if (!READONLY[action]) { lock = LockService.getScriptLock(); lock.waitLock(20000); LOCK_STATE = 1; }
    if (parts[0] === 's' && !SS_SKIP.test(action)) ssr = ssEnter(p);   /* 자율모드: 학생이 고른 지문으로 이 요청만 처리해요 (방탈출·배틀·게임·실시간 따라가기처럼 반 전체가 함께 하는 것은 반 진도 그대로) */
    var out = fn(p);
    if (parts[0] !== 't' && p.token) seenTouch(p);
    if (parts[0] === 's' && action !== 's.join' && out && typeof out === 'object' && p.token) { try { var au = auth(p), cx = au.cid; out.pid = getClass(cx).activePid; out.dqd = out.pid ? dqDeadline(cx, out.pid) : 0; out.dqnow = now(); if (!gameOpen(cx)) { out.game = false; out.gameWait = false; } else if (cget('qd:' + out.pid + ':' + cx + ':' + au.no)) { out.game = true; out.gameWait = false; } else if (action === 's.state' || action === 's.quizSubmit' || action === 's.gameState' || action === 's.pidCheck') { var qd = quizDone(cx, au.no); out.game = qd; out.gameWait = !qd; } out.force = Number(setting('fe_' + cx)) || 0; out.bforce = Number(setting('bf_' + cx)) || 0; if (action === 's.state' || action === 's.pidCheck') out.ss = ssOn(cx) ? 1 : 0; } catch (e0) {} } /* 선생님이 지문을 바꿨는지 학생 화면이 알아차리게 해요 */
    if (action === 's.join' && out && out.token) { try { var au3 = auth({ no: out.me.no, token: out.token }); out.ss = ssOn(au3.cid) ? 1 : 0; } catch (e3) {} }   /* 자율모드면 입장 직후 지난번에 고른 지문으로 이어가도록 알려요 */
    return { ok: true, data: out };
  } catch (e) {
    if (e && e.user) return { ok: false, err: e.message };
    return { ok: false, err: '서버에서 문제가 생겼어요. 잠시 뒤 다시 해 보세요. (' + (e && e.message) + ')' };
  } finally { ssLeave(ssr); LOCK_STATE = 0; if (lock) { try { lock.releaseLock(); } catch (e2) {} } }
}


/* ---------- 교실 서버 ↔ 구글 동기화 ---------- */
/* 같은 코드를 구글(앱스크립트)과 교실 서버(노트북)가 함께 써요. 탭마다 '줄을 구분하는 칸'이 있고, 바뀐 줄만 서로 주고받아요 */
var SYNC_KEYS = { '설정': [0], '지문': [0], '반': [0], '학생': [0, 1], '진행': [0, 1, 2], '퀴즈기록': [0, 1, 2, 3], '방탈출': [0, 1, 3], '게임': [0, 1, 2, 3], '복습': [0, 1, 2, 6], '오늘의질문': [0, 1, 2], '오늘의질문설정': [0], '이탈기록': [0, 1, 2], '체류기록': [0, 1, 2] , '제안': [0, 1, 4], '연습기록': [0, 1, 2], '단어퀴즈': [0, 1, 2, 3], '지문테스트': [0, 1, 2, 3], '구문기록': [0, 1, 2, 3, 4], '흐름기록': [0, 1, 2], '퀴즈완료': [0, 1, 2, 3], '보기방식': [0, 1], '배틀': [0, 1, 2], '문항기록': [0, 1, 2, 3, 4], '단어기록': [0, 1, 2, 3, 4], '배틀흐름': [0, 1], '수업회차': [0], '수업요약': [0, 1, 2], '추첨기록': [0, 1, 2, 3, 7] };
var SYNC_SKIP = { liveUrl: 1, liveAt: 1, teacherPw: 1, examPw: 1, jcst: 1, studentUrl: 1 }; /* 설정 탭에서 동기화하지 않는 칸 */
function syncStr(v) { return v === null || v === undefined ? '' : String(v); }
function syncKey(tab, row) { return SYNC_KEYS[tab].map(function (i) { return syncStr(row[i]); }).join('|'); }
function syncEq(a, b) { if (!a || !b || a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
/* 탭 하나를 {keys:[순서], map:{키:줄}} 로 읽어요 */
function syncTab(tab) {
  var H = TABS[tab], vals = sh(tab).getDataRange().getValues(), keys = [], map = {};
  for (var i = 1; i < vals.length; i++) {
    var row = []; for (var c = 0; c < H.length; c++) row.push(syncStr(vals[i][c]));
    if (tab === '설정' && SYNC_SKIP[row[0]]) continue;
    if (row.every(function (x) { return x === ''; })) continue;
    var k = syncKey(tab, row); if (map[k] === undefined) keys.push(k); map[k] = row;
  }
  return { keys: keys, map: map };
}
function syncAll() { var o = {}; Object.keys(SYNC_KEYS).forEach(function (t) { o[t] = syncTab(t); }); return o; }
function syncDigest(str) {
  if (typeof Utilities !== 'undefined' && Utilities.computeDigest) { var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, str, Utilities.Charset.UTF_8); return d.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
  var h1 = 5381, h2 = 52711; for (var i = 0; i < str.length; i++) { var ch = str.charCodeAt(i); h1 = ((h1 * 33) ^ ch) >>> 0; h2 = ((h2 * 31) + ch) >>> 0; } return h1.toString(16) + h2.toString(16) + str.length;
}
/* 줄 순서와 상관없이 같은 내용이면 같은 값이 나오는 탭 지문 */
function syncHash(map) { return syncDigest(JSON.stringify(Object.keys(map).sort().map(function (k) { return [k, map[k]]; }))); }
function syncWriteTab(tab, t) {
  var s = sh(tab), H = TABS[tab], rows2 = t.keys.map(function (k) { return t.map[k]; }), n = rows2.length, last = s.getLastRow();
  if (tab === '설정') { /* 동기화 제외 칸(liveUrl 등)은 그대로 두고 아래에 다시 붙여요 */
    var keep = []; var vals = s.getDataRange().getValues(); for (var i = 1; i < vals.length; i++) if (SYNC_SKIP[syncStr(vals[i][0])]) keep.push([syncStr(vals[i][0]), syncStr(vals[i][1])]);
    rows2 = rows2.concat(keep); n = rows2.length;
  }
  if (n && typeof s.getMaxRows === 'function' && typeof s.insertRowsAfter === 'function' && s.getMaxRows() < n + 1) s.insertRowsAfter(s.getMaxRows(), n + 1 - s.getMaxRows());
  if (n) s.getRange(2, 1, n, H.length).setValues(rows2);
  if (last > n + 1) { if (typeof s.deleteRows === 'function') s.deleteRows(n + 2, last - n - 1); else for (var r = last; r >= n + 2; r--) s.deleteRow(r); }
}
/* 두 쪽이 같은 줄을 다르게 바꿨을 때 어느 쪽을 남길지 (a=구글, b=교실 서버) */
function syncPick(tab, a, b) {
  var num = function (r, i) { return Number(r[i]) || 0; };
  if (tab === '설정') return (a[0] === 'reviewOpen' || a[0] === 'reviewCode') ? a : b;
  if (tab === '학생') return num(a, 6) > num(b, 6) ? a : b;
  if (tab === '진행') return num(a, 8) > num(b, 8) ? a : b;
  if (tab === '방탈출') return num(a, 13) > num(b, 13) ? a : b;
  if (tab === '게임') return num(a, 4) > num(b, 4) ? a : b;
  if (tab === '연습기록') return num(a, 5) > num(b, 5) ? a : b;
  if (tab === '단어퀴즈' || tab === '지문테스트') return num(a, 11) > num(b, 11) ? a : b;
  if (tab === '배틀') return num(a, 9) > num(b, 9) ? a : b;
  if (tab === '구문기록') return num(a, 8) > num(b, 8) ? a : b;
  if (tab === '흐름기록') return num(a, 5) > num(b, 5) ? a : b;
  if (tab === '퀴즈완료') return num(a, 6) > num(b, 6) ? a : b;
  if (tab === '보기방식') return num(a, 3) > num(b, 3) ? a : b;
  if (tab === '추첨기록') return num(a, 6) > num(b, 6) ? a : b;
  if (tab === '듣기기록') return num(a, 12) > num(b, 12) ? a : b;
  if (tab === '체류기록') return num(a, 13) > num(b, 13) ? a : b;
  return b;
}
function syncCacheReset(changed) {
  cdel('st'); cdel('cl'); cdel('rvagg'); Object.keys(GAMES).forEach(function (g) { cdel('gr:' + g); });
  rows('반').forEach(function (c) { cdel('lobby:' + c.id); });
  (changed['학생'] || []).forEach(function (r) { cdel('au:' + Number(r[1]) + ':' + String(r[4])); });
}
/* 구글 쪽: 교실 서버가 보낸 변경을 반영하고, 바뀐 탭의 전체 내용을 돌려줘요 */
function syncAuth(b) { var pw = String(setting('teacherPw') || ''); if (!pw) fail('구글 쪽 설정 탭에 teacherPw 가 비어 있어요.'); if (!tpwEq(b.pw, pw)) fail('교사 비밀번호가 구글 쪽과 달라요.'); }
function syncExchange(b) {
  syncAuth(b); pepperAccept(b.pepper); var changed = {}, any = false, out = { tabs: {}, hashes: {}, ts: now(), pepperOk: 1 };
  Object.keys(SYNC_KEYS).forEach(function (tab) {
    var list = (b.patch && b.patch[tab]) || [], t = syncTab(tab), dirtyTab = false;
    list.forEach(function (e) {
      var c = t.map[e.k], same = !!(c && e.base && syncEq(c, e.base));
      if (e.row === null) { if (c && same) { delete t.map[e.k]; t.keys = t.keys.filter(function (x) { return x !== e.k; }); dirtyTab = true; (changed[tab] = changed[tab] || []).push(c); } return; }
      if (!c) { t.map[e.k] = e.row; t.keys.push(e.k); dirtyTab = true; (changed[tab] = changed[tab] || []).push(e.row); return; }
      var win = same ? e.row : syncPick(tab, c, e.row);
      if (!syncEq(win, c)) { t.map[e.k] = win; dirtyTab = true; (changed[tab] = changed[tab] || []).push(c, win); }
    });
    if (dirtyTab) { syncWriteTab(tab, t); any = true; }
    var h = syncHash(t.map); out.hashes[tab] = h;
    if (!b.have || b.have[tab] !== h) out.tabs[tab] = t.keys.map(function (k) { return t.map[k]; });
  });
  if (any) syncCacheReset(changed);
  return out;
}
function syncPing(b) {
  syncAuth(b); var urls = (b.live && b.live.urls) || [];
  if (urls.length) { setSetting('liveUrl', JSON.stringify(urls)); setSetting('liveAt', String(now())); } else { setSetting('liveUrl', ''); setSetting('liveAt', '0'); }
  remoteSeenSet(b.seen, 'server');
  return { ts: now(), seen: localSeenList() };
}
function liveInfo() {
  var at = Number(setting('liveAt') || 0); if (!at || now() - at > 150000) return null;
  try { var u = JSON.parse(String(setting('liveUrl') || '[]')); return u.length ? u : null; } catch (e) { return null; }
}
function liveHtml(urls) {
  var cloud = ''; try { cloud = ScriptApp.getService().getUrl() + '?mode=cloud'; } catch (e) {}
  var esc = function (x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  /* 입장 버튼: 누르면 "입장하는 중입니다."만 깜빡이고 서버 화면으로 바로 이동해요 (로그·새 창 없음). 오래 걸리면 다시 시도/구글 버전 링크만 보여 줘요 */
  var script = '(function(){var b=document.getElementById("btn"),m=document.getElementById("wait"),f=document.getElementById("fb");' +
    'b.addEventListener("click",function(){b.style.display="none";m.style.display="block";setTimeout(function(){m.style.display="none";b.style.display="block";f.style.display="block"},15000)});})();';
  return '<!doctype html><meta charset="utf-8"><body style="font-family:sans-serif;text-align:center;padding:32px 16px;background:#0f172a;color:#fff"><h1 style="margin:0 0 6px">유신고 방탈출영어</h1><p style="color:#cbd5e1">지금은 교실 서버로 수업해요.</p>' +
    '<style>@keyframes bl{50%{opacity:.25}}</style>' +
    '<a id="btn" href="' + esc(urls[0]) + '" target="_top" style="display:block;margin:28px auto;max-width:360px;padding:22px;border-radius:16px;background:#22c55e;color:#052e16;font-size:24px;font-weight:800;text-decoration:none">교실 서버로 입장</a>' +
    '<div id="wait" style="display:none;margin:36px auto;font-size:26px;font-weight:800;color:#86efac;animation:bl 1s infinite">입장하는 중입니다.</div>' +
    '<div id="fb" style="display:none"><p style="color:#fca5a5">아직 연결이 안 됐어요. 다시 눌러 보거나 아래 링크를 쓰세요.</p>' +
    urls.slice(1).map(function (u) { return '<p><a href="' + esc(u) + '" target="_top" style="color:#93c5fd">다른 주소: ' + esc(u) + '</a></p>'; }).join('') + '</div>' +
    (cloud ? '<p style="margin-top:40px"><a href="' + esc(cloud) + '" target="_top" style="color:#94a3b8">집이거나 교실 서버가 안 열리면: 구글 버전으로 계속하기</a></p>' : '') +
    '<script>' + script + '</script></body>';
}
function doPost(e) {
  var out, lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000); var b = JSON.parse(e.postData.contents);
    if (b.action === 'sync.exchange') out = { ok: true, data: syncExchange(b) };
    else if (b.action === 'sync.ping') out = { ok: true, data: syncPing(b) };
    else out = { ok: false, err: '알 수 없는 요청이에요.' };
  } catch (err) { out = { ok: false, err: String(err && err.message || err) }; }
  finally { try { lock.releaseLock(); } catch (x) {} }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
/* 교실 서버 쪽: 마지막으로 맞춘 상태(base)와 지금을 비교해 바뀐 줄만 모아요 */
function syncBaseOf(snap) { var o = {}; Object.keys(snap).forEach(function (t) { o[t] = snap[t].map; }); return o; }
function syncLocalPatch(base) {
  var snap = syncAll(), patch = {};
  Object.keys(snap).forEach(function (tab) {
    var cur = snap[tab].map, bs = (base && base[tab]) || {}, list = [];
    Object.keys(cur).forEach(function (k) { if (!bs[k]) list.push({ k: k, base: null, row: cur[k] }); else if (!syncEq(bs[k], cur[k])) list.push({ k: k, base: bs[k], row: cur[k] }); });
    Object.keys(bs).forEach(function (k) { if (!cur[k]) list.push({ k: k, base: bs[k], row: null }); });
    if (list.length) patch[tab] = list;
  });
  var have = {}; Object.keys(SYNC_KEYS).forEach(function (t) { have[t] = syncHash((base && base[t]) || {}); });
  return { patch: patch, have: have, snap: syncBaseOf(snap) };
}
/* 구글이 돌려준 내용을 반영해요. 그 사이(요청 중) 교실 서버에서 또 바뀐 줄은 그대로 두었다가 다음에 보내요 */
function syncApplyResponse(resp, snapAtSend, base, replaceAll) {
  if (resp && resp.pepperOk) PEPPER_READY = true;   /* 구글이 새 코드(비밀값을 아는 코드)라는 뜻 */
  var newBase = {}, changed = {};
  Object.keys(SYNC_KEYS).forEach(function (tab) {
    if (!resp.tabs[tab]) { newBase[tab] = (base && base[tab]) || {}; return; }
    var s2 = { keys: [], map: {} }; resp.tabs[tab].forEach(function (row) { var k = syncKey(tab, row); if (s2.map[k] === undefined) s2.keys.push(k); s2.map[k] = row; });
    newBase[tab] = s2.map;
    var cur = syncTab(tab), sent = snapAtSend[tab] || {}, keys = [], map = {}, same = true;
    var union = {}; cur.keys.concat(s2.keys).forEach(function (k) { union[k] = 1; });
    cur.keys.concat(s2.keys.filter(function (k) { return cur.map[k] === undefined; })).forEach(function (k) {
      var c = cur.map[k], was = sent[k], untouched = replaceAll || (c ? (was && syncEq(c, was)) : !was), fin = untouched ? s2.map[k] : c;
      if (fin) { keys.push(k); map[k] = fin; }
      if (!syncEq(fin, c) && !(fin === undefined && c === undefined)) { same = false; (changed[tab] = changed[tab] || []).push(c || fin, fin || c); }
    });
    if (!same) syncWriteTab(tab, { keys: keys, map: map });
  });
  syncCacheReset(changed);
  return newBase;
}


/* ===================== 99번(학생화면 테스트) 가상 데이터 =====================
 * 99번은 통계·랭킹·팀·응모권에서 빠지는 숨은 학생이라, 그냥 두면 랭킹 창에 내 줄이 없고 응모권·한마디·성장이 비어 일반 학생과 다르게 보여요.
 * 그래서 99번이 자기 화면을 부를 때만 가상 데이터를 얹어서 보내요. 시트·통계·랭킹 계산에는 아무것도 저장하거나 섞지 않아요. 결과에는 demo:1 이 붙어요. */
var DEMO_NICKS = ['달리는토끼', '푸른고래', '별똥별', '초코우유', '노을', '하늘다람쥐', '민트초코', '새벽', '구름빵', '모카'];
function demoRankFill(r, me, kind, opt) {
  opt = opt || {}; var ref = { rank: 1000, wqRank: 1000, ptRank: 1000, escRank: 1000, gameRank: 1500, overallRank: 100 }[kind] || 1000;
  var real = (r.list || []).filter(function (x) { return !x.me; }).map(function (x) { return Object.assign({}, x, { me: false }); }), fk = [], i, n = Math.max(0, 9 - real.length);
  for (i = 0; i < n; i++) { var f = { nick: DEMO_NICKS[i % DEMO_NICKS.length], av: '', score: Math.round(ref * (0.94 - i * 0.055)), me: false }; if (opt.time) f.time = 240 + i * 17; if (opt.esc) f.escaped = true; fk.push(f); }
  var mine = { nick: String(me.nick || '홍길동'), av: avNorm(me.avatar), score: Math.round(ref * 0.78), me: true }; if (opt.time) mine.time = 410; if (opt.esc) mine.escaped = true;
  var all = real.concat(fk, [mine]).sort(function (a, b) { return b.score - a.score || (a.me ? 1 : 0) - (b.me ? 1 : 0); });
  all.forEach(function (x, k) { x.rank = k + 1; }); var my = all.filter(function (x) { return x.me; })[0];
  var o = Object.assign({}, r, { list: all, total: all.length, demo: 1 });
  if (kind === 'wqRank' || kind === 'ptRank') o.mine = { rank: my.rank, score: my.score };
  else if (kind === 'overallRank') o.mine = { pct: Math.max(1, Math.ceil(my.rank / all.length * 100)), rank: my.rank, N: all.length, score: my.score, c: [78, 70, 80, 75] };
  else o.mine = my.rank > 10 ? my : null;
  return o;
}
function demoEscTeams(r, me) {
  if ((r.list || []).length >= 3) return r;
  var mk = function (t, sc, tm) { var mm = [0, 1, 2].map(function (j) { return { nick: j === 0 && t === 1 ? String(me.nick || '홍길동') : DEMO_NICKS[(t * 3 + j) % DEMO_NICKS.length], av: '', score: sc + (1 - j) * 20, out: false, me: j === 0 && t === 1 }; }); return { t: t, name: 'Team ' + t, score: sc, time: tm, escaped: true, pending: false, size: 3, members: mm, me: t === 1 }; };
  var list = [mk(2, 900, 300), mk(1, 780, 380), mk(3, 640, 520)]; list.forEach(function (x, i) { x.rank = i + 1; });
  return Object.assign({}, r, { list: list, my: { score: 800, contrib: 1, size: 3 }, demo: 1 });
}
['rank', 'wqRank', 'ptRank', 'gameRank', 'overallRank', 'escRank'].forEach(function (k) {
  var f = STUDENT[k]; if (typeof f !== 'function') return;
  STUDENT[k] = function (p) {
    var r = f(p), me = auth(p); if (!isHidNo(me.no)) return r;
    if (k === 'escRank') return r.team ? demoEscTeams(r, me) : demoRankFill(r, me, k, { time: 1, esc: 1 });
    return demoRankFill(r, me, k, k === 'rank' ? { time: 1 } : {});
  };
});
(function () {
  var f = STUDENT.rwMine; STUDENT.rwMine = function (p) {
    var me = auth(p); if (!isHidNo(me.no)) return f(p); if (RUNTIME !== 'server') return { server: 0 };
    var cfg = rwCfg(), sc = { wq: 820, pt: 760, qz: 905 }, out = [];
    RW_EX.forEach(function (e) {
      if (!cfg.on[e[0]]) return; var s = sc[e[0]] === undefined ? 800 : sc[e[0]], tk = rwTickets(s, cfg.t), nx = rwNext(s, cfg.t);
      out.push({ ex: e[0], name: e[1], score: s, tickets: tk, capped: 0, won: 0, next: nx || null });
    });
    return { server: 1, t: cfg.t, list: out, demo: 1 };
  };
  var f2 = STUDENT.feedback; STUDENT.feedback = function (p) {
    var me = auth(p); if (!isHidNo(me.no)) return f2(p);
    return { list: [{ day: '가상', msg: '단어를 끝까지 꼼꼼히 보고, 틀린 문제를 다시 풀어 본 점이 좋았어요. (가상 한마디예요)' }, { day: '가상', msg: '발표할 때 목소리가 또렷해서 친구들이 잘 들었어요. (가상 한마디예요)' }], demo: 1 };
  };
  var f3 = STUDENT.growth; STUDENT.growth = function (p) {
    var me = auth(p); if (!isHidNo(me.no)) return f3(p);
    return { n: 8, days: ['9/08', '9/15', '9/22', '9/29', '10/06', '10/13', '10/20', '10/27'], quiz: [62, 66, 70, 74, 79, 83, 86, 90], word: [70, 72, 69, 75, 78, 80, 82, 85], esc: [55, null, 63, null, 70, null, 74, 80], lines: ['학습퀴즈: 요즘 점점 좋아지고 있어요!', '단어테스트: 꾸준히 유지하고 있어요.'], note: '', demo: 1 };
  };
  var f4 = STUDENT.lobbyPoll; STUDENT.lobbyPoll = function (p) {
    var r = f4(p), me = auth(p); if (!isHidNo(me.no) || !r || !r.roster) return r;
    if (!r.roster.some(function (x) { return x.me; })) { r.roster = r.roster.slice(); r.roster.push({ nick: String(me.nick || '홍길동'), av: avNorm(me.avatar), joined: !!r.inLobby, me: true }); }
    return r;
  };
})();

/* ======================================================================
   시험 문제 만들기 (교사 '문제' 메뉴, 교사 전용)
   - 글과 문제는 claude.ai 가 만들고, 프로그램은 지시문 만들기 · 결과 검사 · 선지 섞기 · 한글 파일 변환을 맡아요.
   - 서버에 문제를 저장하지 않아요(교사 브라우저에 두고, 한글 파일이 필요할 때만 서버로 보내요). 학생 쪽 API 와 전혀 섞이지 않아요.
   - 한글(.hwpx) 만들기 자체는 server_src.js 의 t.examHwpx 가 하고, 여기서는 examNormalize 로 모양을 정돈해 줘요.
   ====================================================================== */
var EXAM_KINDS = [
  ['agree', '찬성 의견', '원문의 주장에 찬성하며 자기 경험·근거를 덧붙인 글', 'op'], ['oppose', '반대 의견', '원문의 주장에 정중히 반대하며 근거를 든 글', 'op'], ['add', '추가 의견', '원문에 없는 관점을 덧붙이는 글', 'op'],
  ['reverse', '반대편 입장에서 쓴 글', '원문과 반대편 입장의 사람이 쓴 글', 'op'], ['advice', '후배에게 하는 조언', '원문의 교훈을 후배에게 조언하는 글', 'op'],
  ['related', '연관된 내 경험', '원문과 연결되는 유신이의 개인 경험담(1인칭 이야기)', 'ex'], ['digest', '요약 노트', '원문을 요약하고 느낀 점을 덧붙인 노트', 'ex'], ['review', '독서 후기', '원문을 읽은 뒤 쓴 후기', 'ex'], ['diary', '일기', '하루의 일과 감정을 쓴 일기', 'ex'],
  ['debate', '토론 발언문', '토론에서 입장을 밝히는 발언문', 'us'], ['column', '신문 칼럼', '신문 칼럼 형식의 글', 'us'], ['notice', '공지문', '학교·단체의 공지문(실용문)', 'pr'], ['letter', '편지·이메일', '편지 또는 이메일(실용문)', 'pr'], ['poster', '포스터·안내문', '항목이 나뉜 포스터·안내문(실용문)', 'pr']
];
/* 수능 유형: [id, 묶음, 이름, 문항번호, 발문(<A> 글에 대한 질문), 만드는 규칙, 어울리는 글 종류, 선지 섞기 여부] */
var EXAM_CSAT = [
  ['purpose', '대의 파악', '글의 목적', '18', '<A>를 쓴 목적으로 가장 적절한 것은?', '<A>를 130~150단어의 편지·이메일·공지 형식으로 쓴다. 앞쪽에 인사·배경, 중후반에 요구나 목적을 드러낸다. 선지는 한국어 5개, 모두 "~하려고"로 끝낸다. 오답은 글에 나온 부수적 소재를 목적처럼 보이게 만든다.', ['letter', 'notice', 'poster'], 1],
  ['mood', '대의 파악', '심경 변화', '19', '<A>에 드러난 유신이의 심경 변화로 가장 적절한 것은?', '<A>를 사건 하나를 계기로 감정이 뚜렷하게 바뀌는 1인칭 일화로 쓴다. 전반부와 후반부의 감정 어휘를 선명히 대비시킨다. 선지는 영어 "감정 형용사 → 감정 형용사" 5쌍. 오답 중에는 전반부만 맞고 후반부가 틀린 것을 섞는다.', ['related', 'diary'], 1],
  ['claim', '대의 파악', '필자의 주장', '20', '<A>에서 유신이가 주장하는 바로 가장 적절한 것은?', '<A>에 당위 표현(must, should, need to 등)이나 명령문으로 주장이 드러나게 쓴다. 선지는 한국어 "~해야 한다" 5개.', ['agree', 'oppose', 'advice', 'column', 'debate'], 1],
  ['implied', '대의 파악', '함축 의미 추론', '21', '<A>의 밑줄 친 부분이 의미하는 바로 가장 적절한 것은?', '<A>(150~180단어)의 핵심 주제를 비유·관용·역설로 압축한 3~10단어 구절 하나를 <u>…</u> 로 밑줄 친다. 정답은 글 전체 주제를 쉬운 영어로 재진술한 것. 오답에는 밑줄 표현의 사전적·문자적 뜻을 그대로 푼 함정을 반드시 넣는다. 선지는 영어 5개.', ['agree', 'oppose', 'add', 'column', 'advice'], 1],
  ['gist', '대의 파악', '요지', '22', '<A>의 요지로 가장 적절한 것은?', '<A>를 하나의 중심 생각이 근거와 예시로 뒷받침되는 150~180단어 글로 쓴다. 선지는 한국어 완결 문장 5개. 오답은 지엽적 예시만 다룬 것·방향(긍정/부정, 인과)을 뒤집은 것·지나치게 일반화한 것.', ['agree', 'oppose', 'add', 'column', 'advice', 'digest'], 1],
  ['topic', '대의 파악', '주제', '23', '<A>의 주제로 가장 적절한 것은?', '<A>를 150~180단어 설명·논설로 쓴다. 선지는 영어 명사구 5개(the importance of ~, ways to ~, factors influencing ~ 등). 핵심어 두 개의 관계(원인-결과, 대조)가 정확히 반영된 것이 정답.', ['agree', 'oppose', 'add', 'column', 'digest'], 1],
  ['title', '대의 파악', '제목', '24', '<A>의 제목으로 가장 적절한 것은?', '<A>를 150~180단어로 쓴다. 선지는 영어 5개(명사구·의문문·은유·콜론 부제 등 함축적 형태). 오답 원칙은 주제와 같다.', ['agree', 'oppose', 'add', 'column', 'digest', 'review'], 1],
  ['match', '세부 정보', '내용 일치·불일치', '26', '<A>의 내용과 일치하지 않는 것은?', '<A>를 사실 정보가 풍부한 설명글(인물·생태·역사·제도 등)로 쓴다. 선지는 한국어 5개를 글의 전개 순서대로 배열하고, 그중 하나만 부정어·시제·주체·수량을 교묘히 바꿔 불일치하게 만든다.', ['digest', 'column', 'review', 'related'], 0],
  ['practical', '세부 정보', '실용문 안내 일치', '27', '<A>의 내용과 일치하는 것은?', '<A>를 제목·일시·장소·참가비·신청 방법·주의사항 등 항목으로 나뉜 안내문으로 쓴다(항목은 줄바꿈으로 구분). 선지는 영어 5개이고 조건(무료 여부, 마감일, 환불, 연령) 하나만 본문과 다르게 바꾼다.', ['notice', 'poster', 'letter'], 1],
  ['grammar', '어법·어휘', '어법성 판단', '29', '<A>의 밑줄 친 부분 중, 어법상 틀린 것은?', '<A>(150~170단어)에 ①~⑤ 다섯 곳을 "①<u>단어</u>" 처럼 번호 뒤에 밑줄을 붙여 표시한다. 수일치, 본동사/준동사, 관계사, 대명사, 병렬, 대동사, 형용사/부사 등 구조 분석이 필요한 것만 출제하고, 틀린 곳은 문맥이 아니라 구조상 명백한 비문이어야 한다. 선지는 정확히 ["①","②","③","④","⑤"].', [], 0],
  ['wordctx', '어법·어휘', '문맥상 낱말의 쓰임', '30', '<A>의 밑줄 친 부분 중, 문맥상 낱말의 쓰임이 적절하지 않은 것은?', '<A>(150~180단어)에 논리의 핵심인 형용사·동사·부사 5곳을 "①<u>단어</u>" 처럼 표시한다. 정답 위치는 원래 단어를 정확한 반의어로 바꿔(예: increase→decrease) 앞뒤 문맥과 충돌하게 하고, 나머지 4곳은 원문 그대로 둔다. 선지는 정확히 ["①","②","③","④","⑤"].', [], 0],
  ['refer', '어법·어휘', '지칭 추론', '44', '<A>의 밑줄 친 ①~⑤ 중에서 가리키는 대상이 나머지 넷과 다른 것은?', '<A>를 유신이가 쓴 이야기(150~180단어)로, 유신이 말고 다른 인물 두 명 이상(친구·가족·선생님 등)이 나오게 쓴다. 인물을 가리키는 대명사·명사 다섯 곳을 "①<u>she</u>" 처럼 번호 뒤에 밑줄로 표시한다. 네 곳은 같은 인물을 가리키고 **한 곳만 다른 인물**을 가리켜야 한다(수능 44번처럼 같은 성별 인물을 섞으면 더 헷갈린다). 문맥을 읽으면 누구인지 분명히 가려지게 쓴다. 선지는 정확히 ["①","②","③","④","⑤"].', ['related', 'diary'], 0],
  ['blank_short', '빈칸 추론', '단어·짧은 구 빈칸', '31', '빈칸에 들어갈 말로 가장 적절한 것은?', '<A>(150~170단어)에서 핵심 개념어(명사·형용사·짧은 명사구) 자리를 [[정답]] 으로 비운다. 같은 개념을 풀어 쓴 단서를 글 안에 2번 이상 둔다. 선지는 영어 5개, 품사·길이가 같게.', ['agree', 'oppose', 'add', 'column', 'advice', 'digest'], 1],
  ['blank_long', '빈칸 추론', '긴 구·절 빈칸', '33', '빈칸에 들어갈 말로 가장 적절한 것은?', '<A>(160~190단어)의 주제문·결론·핵심 인과의 5~12단어 구절을 [[정답]] 으로 비운다. 정답은 글의 표현을 그대로 쓰지 말고 추상화·재진술한다. 오답은 글의 키워드를 쓰되 주체/객체를 바꾸거나 인과를 뒤집거나 일부 사례를 전체 결론처럼 과장한다. 선지는 영어 5개.', ['agree', 'oppose', 'add', 'column', 'advice', 'reverse'], 1],
  ['irrelevant', '간접 쓰기', '무관한 문장', '35', '<A>에서 전체 흐름과 관계 없는 문장은?', '<A>(150~170단어)의 첫 1~2문장으로 화제를 정하고, 뒤의 다섯 문장 앞에 ①~⑤ 를 붙인다. 정답 문장은 핵심 키워드는 공유하지만 다른 화제(기원, 부작용, 상업적 이용 등)로 빗나간다. 정답은 ②~④ 위치에 둔다(①·⑤는 피한다). 선지는 정확히 ["①","②","③","④","⑤"].', [], 0],
  ['order', '간접 쓰기', '글의 순서', '36', '<A>에서 주어진 글 다음에 이어질 글의 순서로 가장 적절한 것은?', '<A>를 150~180단어로 쓴다. 먼저 "주어진 글" 1~2문장(화제 제시)을 쓰고, 그 뒤 나머지 글을 **논리 흐름이 바뀌는 곳에서 세 덩어리**로 나눈다. 세 덩어리를 올바른 순서대로 쓴 뒤 라벨 (A)(B)(C)를 **일부러 뒤섞어** 붙인다(올바른 순서가 (A)-(B)-(C)가 되면 안 된다. 수능에서는 한 번도 안 나왔다). 각 덩어리는 줄바꿈으로 나누고 "(A) …" 처럼 시작한다. 덩어리 사이에 지시어(this/these/such+명사)·대명사·정관사·연결사·예시 표지 같은 연결 단서를 둔다. "options" 는 다음 5개를 그대로 이 순서로 적는다: ["(A) - (C) - (B)","(B) - (A) - (C)","(B) - (C) - (A)","(C) - (A) - (B)","(C) - (B) - (A)"]. "answer" 는 올바른 순서가 이 5개 중 몇 번인지 적는다(프로그램이 선지를 섞지 않는다).', [], 0],
  ['order_long', '간접 쓰기', '장문 줄거리 순서', '43', '<A>에서 주어진 글 (A)에 이어질 내용을 순서에 맞게 배열한 것으로 가장 적절한 것은?', '<A>를 사건이 시간 순서로 이어지는 이야기(180~230단어)로 쓴다. 먼저 "(A) …" 로 시작하는 도입 단락(주어진 글, 2~4문장)을 쓰고, 이어지는 사건을 세 단락으로 나눠 올바른 순서대로 쓴 뒤 라벨 (B)(C)(D)를 **일부러 뒤섞어** 붙인다(올바른 순서가 (B)-(C)-(D)가 되면 안 된다). 각 단락은 줄바꿈으로 나누고 "(B) …" 처럼 시작한다. 시간 표현·대명사·인물 소개·"그 후" 같은 연결 단서를 둔다. "options" 는 다음 5개를 그대로 이 순서로 적는다: ["(B) - (D) - (C)","(C) - (B) - (D)","(C) - (D) - (B)","(D) - (B) - (C)","(D) - (C) - (B)"]. "answer" 는 올바른 순서가 이 5개 중 몇 번인지 적는다.', ['related', 'diary'], 0],
  ['insert', '간접 쓰기', '주어진 문장의 위치', '38', '<A>에서 주어진 문장이 들어가기에 가장 적절한 곳은?', '<A> 맨 첫 줄에 "주어진 문장"을 쓰고(줄바꿈 후) 본문 문장 사이 5곳에 "( ① )" ~ "( ⑤ )" 를 표시한다. 정답 위치는 앞뒤 연결(지시어·대명사·내용)이 완벽하고, 문장을 빼면 논리 비약이 느껴져야 한다. 선지는 정확히 ["①","②","③","④","⑤"].', [], 0],
  ['summary', '간접 쓰기', '요약문 완성', '40', '<A>를 한 문장으로 요약하고자 한다. 빈칸 (A), (B)에 들어갈 말로 가장 적절한 것은?', '<A> 본문 뒤에 줄바꿈하고 한 문장 요약문을 붙인다. 요약문의 핵심 대비어·인과어 두 곳을 "(A)" "(B)" 로 비운다. 선지는 영어 "(A) 어휘 - (B) 어휘" 5쌍. 지문의 구체 표현을 추상 어휘로 바꾼 것이 정답. 요약문의 어휘는 본문에 그대로 없는 추상어로 쓰고, 선지의 (A)·(B) 어휘는 서로 유의어·반의어 짝이 되게 해서 하나만 맞는 쌍이 되게 한다.', ['digest', 'column', 'agree', 'oppose', 'add'], 1]
];
var EXAM_STEM0 = '유신이는 다음 글을 읽고, <A>와 같이 자신의 의견을 작성하였다. ';
/* 지문연계 문제: 학교에서 배운 지문을 그대로·조금 바꿔서 본문으로 쓰는 방식 [id, 이름, 설명, 지시문] */
var EXAM_LINK = [
  ['para', '핵심 구문 패러프레이징', '직접 연계 · 정답을 원문 단어 없이 재진술, 함정 선지에 원문 단어 (빈칸·함축에 알맞음)', 'D', '원문(연계 지문)의 주제문·결론 등 핵심 구문에 빈칸(또는 밑줄)을 만듭니다. **정답 선지에는 원문의 단어를 그대로 쓰지 말고** 같은 뜻의 유의어·이중부정·상위 개념 표현으로 재진술합니다. 오답 선지 중 하나는 원문의 핵심 단어를 그대로 조합하되 논리(인과·주객)만 뒤집은 "함정 선지"로 반드시 넣습니다. 본문은 지문 문장을 거의 그대로 두세요.'],
  ['subst', '어휘·구문 치환 후 어법·어휘', '직접 연계 · 어휘·문장 구조를 바꾼 뒤 밑줄 (어법·문맥상 낱말에 알맞음)', 'D', '원문 문장을 가져오되 (1) 핵심 어휘를 같은 뜻의 다른 단어로 미리 바꾸거나 흐름을 해치는 반의어로 교체하고, (2) 문장 구조를 능동↔수동, 분사구문↔접속사절, 관계사절 등으로 일부 바꾼 상태에서 밑줄을 긋습니다. 원문 모양만 외운 학생이 헷갈리고 실제 구조·문맥을 이해한 학생만 풀 수 있어야 합니다.'],
  ['recon', '연결사 삭제·논리 재구성', '직접 연계 · 연결사·도입부를 바꿔서 (순서·삽입·무관한 문장에 알맞음)', 'D', '원문의 연결사(However, For example, Therefore 등)나 지시어를 지우거나 다른 표현으로 바꿉니다. 또는 도입부 1~2문장을 새로 요약해 다시 쓴 글을 "주어진 글"로 제시해, 첫 문장 암기로 순서를 맞추는 꼼수를 막습니다. 나머지 문장은 원문 그대로 둡니다.'],
  ['summ', '요약문·핵심 구조 확인', '직접 연계 · 수업에서 정리한 글의 구조(원인-결과·대조)를 요약문 빈칸으로', 'D', '수업에서 정리한 글의 핵심 구조(예: A가 B를 일으키는 과정, X와 Y의 대조)를 한 문장 요약문으로 만들어 빈칸을 채우게 합니다. 지문을 외우지 않았어도 수업에서 요지를 이해하고 필기한 학생은 바로 풀 수 있어야 합니다. 본문은 지문 문장 그대로 쓰세요.'],
  ['append', '새로 쓴 문장 추가', '직접 연계 · 배운 지문 뒤에 새로 쓴 문장 2~3개를 이어 붙임', 'D', '지문 문장을 그대로 두고 맨 끝에 "새로 쓴 문장" 2~3개를 이어 붙입니다. 새 문장은 지문의 핵심 표현·구문·어휘를 다시 활용하되 지문에 없던 예시·결과·결론을 덧붙입니다. 정답 근거나 빈칸이 새로 쓴 문장에 걸치도록 문제를 내면 더 좋습니다.'],
  ['ex', '새로운 사례 적용', '간접 연계 · 같은 원리·이론, 전혀 다른 사례의 새 글', 'I', '수업 지문의 이론·원리·현상의 정의는 그대로 유지하고, 그 원리가 적용되는 **전혀 다른 구체적 사례·실험**을 새 글로 씁니다. 지문 문장을 베끼지 마세요. 수업에서 원리를 이해한 학생은 처음 보는 글이어도 쉽게 풀어야 합니다.'],
  ['cmp', '상반·보완 관점', '간접 연계 · 같은 현상의 한계·반론을 다룬 새 글', 'I', '수업 지문이 긍정적 측면을 다뤘다면 같은 현상의 한계점·반론을(반대면 반대로) 다룬 새 글을 씁니다. 지문 문장을 베끼지 말고, 같은 소재·핵심 개념이 이어지게 하세요.'],
  ['xfer', '핵심 어휘·구문 전이', '간접 연계 · 배운 다의어·추상 어휘·숙어를 새 문맥에서', 'I', '수업 지문의 핵심 다의어·추상 어휘·숙어·구문이 그대로 쓰인 **새로운 문맥의 짧은 글**을 씁니다. 어휘의 본질적 뉘앙스를 배운 학생은 풀 수 있고, 해석만 외운 학생은 새 문맥에서 의미를 못 잡게 하세요.']
];
function examLink(id) { for (var i = 0; i < EXAM_LINK.length; i++) if (EXAM_LINK[i][0] === id) return EXAM_LINK[i]; return null; }
/* 글의 첫 문장에 빈칸·밑줄·선택지 번호가 있으면 true (첫 문장은 늘 그대로 둬야 해요) */
function examFirstBad(t) {
  var first = examS(t).split(/[\r\n]/)[0], m = /^[\s\S]*?[.?!](?=\s|$)/.exec(first), sent = m ? m[0] : first;
  return /\[\[|<u>|[①-⑤]/.test(sent);
}
/* 지문연계 문제의 발문: <A> 글 대신 '다음 글'로 */
function examLinkStem(cs) { return (/^빈칸/.test(cs[4]) ? '다음 ' : '') + String(cs[4]).replace(/<A>를 쓴/g, '다음 글을 쓴').replace(/<A>에 드러난 유신이의/g, '다음 글에 드러난 필자의').replace(/<A>에서 유신이가/g, '다음 글에서 필자가').replace(/<A>/g, '다음 글').replace(/유신이/g, '필자'); }
function examToks(t) { return String(t || '').toLowerCase().replace(/\[\[|\]\]|<\/?u>|[①-⑤]/g, ' ').replace(/[^a-z0-9']+/g, ' ').split(' ').filter(function (x) { return x; }); }
/* 본문 문장 중 배운 지문 문장과 얼마나 닮았는지(%) */
function examLinkRate(body, srcSents, method) {
  var ss = String(body || '').replace(/[\r\n]+/g, ' ').split(/(?<=[.?!])\s+/).map(examToks).filter(function (x) { return x.length >= 3; }), pool = (srcSents || []).map(function (x) { var a = examToks(x), o = {}; a.forEach(function (w) { o[w] = 1; }); return o; }), th = method === 'subst' ? 0.55 : 0.85, kept = 0;
  if (!ss.length || !pool.length) return 0;
  ss.forEach(function (tk) { var best = 0; pool.forEach(function (o) { var c = 0; tk.forEach(function (w) { if (o[w]) c++; }); best = Math.max(best, c / tk.length); }); if (best >= th) kept++; });
  return Math.round(kept * 100 / ss.length);
}
var EXAM_FIRST_MSG = '첫 문장에 빈칸·밑줄·선택지 번호가 있어요. 글의 첫 문장은 그대로 두어야 해요.';
function examCsat(id) { for (var i = 0; i < EXAM_CSAT.length; i++) if (EXAM_CSAT[i][0] === id) return EXAM_CSAT[i]; return null; }
function examKind(id) { for (var i = 0; i < EXAM_KINDS.length; i++) if (EXAM_KINDS[i][0] === id) return EXAM_KINDS[i]; return null; }
function examNum(v, d, lo, hi) { v = Number(v); if (!isFinite(v)) v = d; return Math.max(lo, Math.min(hi, Math.round(v))); }
function examBlankCount(s) { return (String(s || '').match(/\[\[[\s\S]*?\]\]/g) || []).length; }
/* 선택한 지문·어휘 자료에서 학습 내용을 모아요 */
function examGather(spec) {
  var out = { passages: [], vocab: [], vpid: '' };
  (spec.pids || []).forEach(function (pid) {
    var pass = loadPassage(String(pid)); if (!pass || pass.kind === 'vocab') return;
    var sents = ptSents(pass), expr = [], seen = {}, text = [];
    sents.forEach(function (s) { text.push(s.en); s.spans.forEach(function (sp) { var k = sp.t.toLowerCase(); if (!seen[k]) { seen[k] = 1; expr.push(sp.t); } }); });
    out.passages.push({ id: String(pid), title: String(pass.title || ''), text: text.join(' '), textKo: sents.map(function (s) { return s.ko; }).filter(function (z) { return z; }).join(' '), sents: text.slice(), words: (pass.vocab || []).map(function (v) { return { w: wqTrim(v.w), m: wqTrim(v.m) }; }).filter(function (v) { return v.w; }), expr: expr, syntax: (pass.syntax || []).map(function (x) { var se = sents[(Number(x.sent) || 1) - 1]; return { title: String(x.title || ''), ex: se ? se.en : '' }; }), head: pass.core ? String(pass.core.head || pass.core.one || '') : '' });
  });
  if (spec.vpid) {
    var vp = loadPassage(String(spec.vpid));
    if (vp && vp.kind === 'vocab') {
      out.vpid = String(spec.vpid); var lo = examNum(spec.vFrom, 0, 0, 99999), hi = examNum(spec.vTo, 0, 0, 99999);
      (vp.vocab || []).forEach(function (v, i) { var n = Number(v.n) > 0 ? Number(v.n) : i + 1; if ((lo && n < lo) || (hi && n > hi)) return; var w = wqTrim(v.w), m = wqMeanings(v.m); if (w && m.length) out.vocab.push({ n: n, w: w, m: m[0], mAll: m, syn: wqList(v.syn), ant: wqList(v.ant) }); });
    }
  }
  return out;
}
/* 문제 메뉴에 들어갈 때 서버가 교사 비밀번호 + 시험 전용 비밀번호를 한꺼번에 확인해요 (한글 파일 만들기도 server_src.js 가 examAuth 로 확인) */
TEACHER.examUnlock = function (p) { xauth(p); return { ok: 1 }; };
TEACHER.examAuth = TEACHER.examUnlock;
TEACHER.examScope = function (p) {
  xauth(p); if (RUNTIME !== 'server') return { server: 0 };
  var g = examGather(p.spec || {}), lite = g.passages.map(function (x) { return { id: x.id, title: x.title, words: x.words.length, expr: x.expr.length, syntax: x.syntax.length }; });
  return { server: 1, passages: lite, links: EXAM_LINK.map(function (k) { return { id: k[0], name: k[1], desc: k[2] }; }), vocab: g.vocab.length, kinds: EXAM_KINDS.map(function (k) { return { id: k[0], name: k[1], desc: k[2], grp: k[3] }; }), csat: EXAM_CSAT.map(function (c) { return { id: c[0], grp: c[1], name: c[2], no: c[3], fit: c[6] }; }) };
};
/* 문항마다 (수능 유형, 글 종류) 짝을 정해 줘요: 유형은 돌아가며, 글 종류는 그 유형에 어울리는 것 중 선택한 것에서 돌아가며 */
function examPlan(b) {
  var n = examNum(b.n, 0, 0, 30), types = (b.types || []).filter(examCsat), kinds = (b.kinds || []).filter(examKind), plan = [], k, ki = 0;
  if (!n) return plan; if (!types.length) types = ['blank_long'];
  for (k = 0; k < n; k++) {
    var tid = types[k % types.length], c = examCsat(tid), fit = c[6] || [], pool = fit.length ? kinds.filter(function (x) { return fit.indexOf(x) >= 0; }) : kinds.slice(), auto = false, kid;
    if (!pool.length) { pool = fit.length ? fit : (kinds.length ? kinds : ['agree']); auto = true; }
    kid = pool[ki % pool.length]; ki++;
    plan.push({ csat: tid, kind: kid, auto: auto });
  }
  return plan;
}
function examPlanLink(l, g) {
  var n = examNum(l.n, 0, 0, 30), types = (l.types || []).filter(examCsat), ms = (l.methods || []).filter(examLink), plan = [], k, P = (g.passages || []).length;
  if (!n || !P) return plan; if (!types.length) types = ['blank_long']; if (!ms.length) ms = ['append'];
  for (k = 0; k < n; k++) plan.push({ csat: types[k % types.length], method: ms[k % ms.length], pi: k % P });
  return plan;
}
/* 단어 문항 난이도: 난이도별 문항 수 [쉬움, 보통, 어려움] → 문항 차례대로 난이도 목록(섞어서). rev 면 어려움부터 돌려서 글 난이도와 짝이 겹치지 않게 */
var EX_DG_P = ['교과서 수준 — 짧고 쉬운 문장, 기본 어휘 위주', '모의고사 수준 — 접속사·관계사가 섞인 문장, 범위 밖 단어는 조금', '수능 수준 — 추상적인 주제와 긴 문장(분사구문 등), 문맥으로 뜻을 추론해야 함'];
var EX_DG_O = ['오답 4개는 정답과 품사·뜻이 뚜렷이 다른 쉬운 단어(정답과 헷갈릴 수 없게)', '오답 4개는 정답과 같은 품사이면서 서로 뜻이 겹치지 않는 단어', '오답 4개는 정답과 같은 품사이면서 뜻이나 철자가 비슷해 헷갈리는 단어(단, 그 빈칸 문맥에서 정답은 반드시 하나뿐. 오답이 빈칸 뒤에 오는 형태 — to부정사·-ing·전치사·목적어 유형 — 에서 문법적으로 안 맞아야 하고, 한국어 번역의 빈칸에도 오답이 자연스럽게 들어가면 안 됨)'];
function examDiffSeq(cnt, total, rev) {
  var q = [[], [], []], k, i, out = [], more = true, order = rev ? [2, 1, 0] : [0, 1, 2];
  for (k = 0; k < 3; k++) for (i = 0; i < examNum(cnt && cnt[k], 0, 0, 30); i++) q[k].push(k);
  while (more) { more = false; order.forEach(function (x) { if (q[x].length) { out.push(q[x].shift()); more = true; } }); }
  while (out.length < total) out.push(1);
  return out.slice(0, total);
}
TEACHER.examPrompt = function (p) {
  xauth(p); if (RUNTIME !== 'server') fail('문제 만들기는 교실 서버에서만 쓸 수 있어요.');
  var spec = p.spec || {}, g = examGather(spec), a = spec.a || {}, b = spec.b || {}, c = spec.c || {}, plan = examPlan(b), lcfg = spec.l || {}, lp = examPlanLink(lcfg, g), na = examNum(a.n, 0, 0, 30), nc = examNum(c.n, 0, 0, 30), L = [];
  if (!g.passages.length && !g.vocab.length) fail('지문이나 어휘 범위를 먼저 골라 주세요.');
  if (nc && !g.vocab.length && !g.passages.length) fail('단어 문제를 만들려면 어휘 범위가 필요해요.');
  if (examNum(lcfg.n, 0, 0, 30) && !g.passages.length) fail('지문연계 문제를 만들려면 지문 자료를 하나 이상 골라 주세요.');
  if (!na + !plan.length + !lp.length + !nc === 4) fail('문항 수가 모두 0이에요.');
  var len = String(b.len || '150~180'), vmin = examNum(b.vocabMin, 8, 0, 40), npct = examNum(b.newPct, 5, 0, 30), smin = examNum(b.synMin, 2, 0, 10), level = String(b.level || '모의고사 수준').slice(0, 20);
  L.push('당신은 대한민국 고등학교 영어 지필평가를 만드는 숙련된 출제 위원입니다. 아래 "학습 범위"는 학생이 수업에서 이미 배운 내용입니다. 이 범위의 단어·핵심 표현·구문을 활용해 **새로 쓴 글**로 시험 문제를 만들어 주세요. (이미 배운 글을 그대로 베끼지 말고, 같은 주제 근처의 새 글을 쓰세요.)');
  L.push('');
  L.push('# 학습 범위');
  g.passages.forEach(function (x, i) {
    L.push('## 지문 ' + (i + 1) + ': ' + x.title);
    if (x.head) L.push('- 글의 핵심: ' + x.head);
    if (x.words.length) L.push('- 학습 단어: ' + x.words.map(function (w) { return w.w; }).join(', '));
    if (x.expr.length) L.push('- 학습 핵심 표현: ' + x.expr.join(' / '));
    if (x.syntax.length) L.push('- 학습 구문: ' + x.syntax.map(function (s) { return s.title + (s.ex ? ' (예: ' + s.ex + ')' : ''); }).join(' / '));
    L.push('- 지문 전문(주제 참고용, 문제에 그대로 쓰지 말 것): ' + x.text);
  });
  if (g.vocab.length) { L.push('## 어휘 범위 (번호. 단어 = 뜻)'); L.push(g.vocab.map(function (v) { return v.n + '. ' + v.w + ' = ' + v.m; }).join('\n')); }
  L.push('');
  L.push('# 공통 원칙');
  L.push('1. 새 글의 어휘는 학습 범위 안의 단어를 적극 사용하고, 범위 밖 단어는 전체의 ' + npct + '% 이하로 제한합니다. 난이도는 ' + level + '.');
  if (vmin) L.push('2. 유신이 문제의 글(<A>와 원문) 한 문항마다 학습 단어·핵심 표현을 ' + vmin + '개 이상 자연스럽게 넣습니다.');
  if (smin) L.push('3. 학습 구문을 문항마다 ' + smin + '개 이상 활용합니다.');
  L.push('4. 정답은 단 하나여야 하고, 오답은 매력적이되 명백히 틀려야 합니다. 정답 선지가 가장 길거나 가장 짧지 않게 길이를 비슷하게 맞추세요.');
  L.push('5. 정답 번호는 신경 쓰지 마세요(프로그램이 선지 순서를 섞습니다). 선지는 정답을 포함해 항상 5개입니다.');
  L.push('6. 글 안에서 정답이 들어갈 자리는 [[ ]] 로 감쌉니다. 밑줄은 <u>…</u>, 줄바꿈은 \\n 으로 씁니다. 그 외 마크다운(굵게·목록 등)은 쓰지 마세요.');
  L.push('7. **모든 글(단어 문항의 글, 원문, <A> 글, 지문연계 본문, 새로 쓴 글)의 첫 문장에는 빈칸 [[ ]]·밑줄 <u>·번호(①~⑤)를 절대 넣지 마세요.** 첫 문장은 화제를 소개하는 평범한 문장으로 둡니다.');
  L.push('8. 어법성 판단·문맥상 낱말의 쓰임·지칭 추론·무관한 문장·주어진 문장의 위치처럼 글 안에 ①~⑤ 번호가 이미 있는 유형은 "options"를 정확히 ["①","②","③","④","⑤"] 로 두세요(프로그램이 선지를 따로 적지 않고 글 속 번호만 보여 줍니다). "optionsKo"는 비워 둬도 됩니다.');
  L.push('9. **단어 문항(A·D)의 정답 단어는 다른 어떤 문항의 글(다른 단어 문항, 지문연계 본문, 유신이 원문·<A> 글)에도 쓰지 마세요.** 한 문항의 정답이 다른 문항 글 속에 나오면 정답을 알려 주는 힌트가 됩니다. (그 단어의 활용형도 쓰지 마세요.)');
  L.push('');
  L.push('# 만들 문제');
  var no = 0;
  if (na) {
    L.push('## A. 단어 객관식 ' + na + '문항 (type: "word_mc")');
    L.push('- 어휘 범위에서 서로 다른 단어 ' + na + '개를 고릅니다(문항마다 정답 단어가 다름).');
    L.push('- 한 문항은 영어 글 4~6문장(60~90단어)으로, 정답 단어가 **3~4번 반복되도록** 쓰고 그 자리를 모두 [[ ]] 로 감쌉니다. 각 빈칸마다 그 단어가 자연스러운 서로 다른 문맥이어야 합니다.');
    L.push('- **빈칸에 들어갈 단어는 "word"와 똑같은 원형(사전형) 하나뿐입니다.** 활용형(-s, -ed, -ing, 복수형, 비교급 등)은 절대 쓰지 마세요. 동사는 조동사(can, should, will…) 뒤·to 뒤·복수 주어의 현재형·명령문처럼 원형이 문법에 맞는 자리에 넣고, 명사는 단수형이 자연스러운 자리(a/an/the/my/this + 명사)에 넣으세요. 형용사·부사도 원형 그대로 씁니다.');
    L.push('- "ko"는 그 글의 자연스러운 한국어 번역이며, 정답 단어에 해당하는 말을 [[ ]] 로 감쌉니다(빈칸 개수는 en과 같게).');
    L.push('- "options"는 어휘 범위 안의 영어 단어 5개(정답 포함). 오답 4개는 품사가 같고 서로 뜻이 겹치지 않게. "word"는 정답 단어, "answer"는 정답의 번호(1~5).');
    var VN = g.vocab.length, VB = Math.min(5, VN);
    if (VB >= 2 && na >= 2) {
      var vb = [], vi; for (vi = 0; vi < VB; vi++) vb.push(g.vocab[Math.floor(vi * VN / VB)].n + '~' + g.vocab[Math.floor((vi + 1) * VN / VB) - 1].n + '번');
      L.push('- **선택지 어휘는 출제 범위 전체에서 골고루**: ' + na + '문항의 선택지 ' + (na * 5) + '개(정답·오답 모두)를 합쳤을 때, 어휘 범위를 ' + VB + '구간(' + vb.join(' / ') + ')으로 나눈 **각 구간에서 비슷한 개수**가 나오게 하세요. 어느 구간도 비거나 한 구간에 몰리면 안 됩니다. 한 문항 안의 선택지 5개가 같은 구간이어도 되고 여러 구간이어도 됩니다(문항별 분산은 필요 없음, 전체 분산이 중요).');
    }
  }
  if (lp.length) {
    var lrate = examNum(lcfg.rate, 80, 0, 100);
    L.push('## B. 지문연계 문제 ' + lp.length + '문항 (type: "link")');
    L.push('학생이 학교에서 배운 지문이 **시험에 그대로 이어져 나온다**는 느낌을 주는 문제입니다. 한 문항은 아래 [연계 지문]을 바탕으로 만든 영어 **본문(body)** 한 편과 수능 유형 문제로 이루어집니다. 유신이 글은 쓰지 않고, 문제는 본문(body)을 대상으로 합니다. "bodyKo"는 본문의 한국어 번역(정답 자리는 [[ ]]), "from"은 연계 지문 번호(숫자), "method"는 아래 변형 방식 id, "options"는 5개, "optionsKo"는 선지의 한국어 뜻, "answer"는 정답 번호, "why"는 정답 근거(한국어 한 줄).');
    L.push('**핵심 철학: 수업을 잘 들으면 반드시 연계된다고 느끼되, 지문을 통째로 외운 것만으로는 풀 수 없어야 합니다.** 수업의 핵심 개념·논리 흐름·강조 구문을 이해한 학생이 유리해야 하고, 원문의 단어 배열·첫 문장·빈칸 위치만 외운 학생은 오답을 고르도록 문장 구조와 어휘를 변형하세요.');
    L.push('**직접연계율 ' + lrate + '%** (직접 연계 방식에만 적용): 본문 문장 중 약 ' + lrate + '%는 연계 지문 문장과 같거나 거의 같게 두고(어법·어휘 치환 방식은 구조·어휘만 일부 바꾼 상태), 나머지는 새로 쓰거나 크게 바꾼 문장으로 채웁니다. 간접 연계 방식은 지문 문장을 쓰지 않고 새 글을 쓰되 소재·핵심 개념으로 연결합니다.');
    L.push('**출력 전 자가 점검**: (1) 지문을 한 번도 안 읽고 원문 암기만으로 10초 안에 풀 수 있는가? 그렇다면 선지를 재진술하거나 문장 구조를 바꿔 다시 만들 것 (2) 수업을 성실히 들은 학생이 처음 보는 학생보다 분명히 유리한 단서가 있는가 (3) 변형된 본문·선지 안에 정답의 근거가 오해 없이 완결되게 들어 있는가.');
    L.push('본문 길이는 연계 지문 길이를 기준으로 하되 수능 유형에 맞게 조절하세요(유형 설명의 단어 수는 참고만).');
    lp.forEach(function (x, i) {
      var cs = examCsat(x.csat), lm = examLink(x.method), ps = g.passages[x.pi];
      L.push('');
      L.push('### B-' + (i + 1) + '. 연계 지문 ' + (x.pi + 1) + ' "' + ps.title + '" / 변형 방식 "' + lm[0] + '" (' + lm[1] + ') / 수능 유형 "' + cs[0] + '" (' + cs[2] + ', 수능 ' + cs[3] + '번형)');
      L.push('- 변형 방식(' + (lm[3] === 'D' ? '직접 연계: 연계 지문 문장을 바탕으로' : '간접 연계: 연계 지문의 소재·원리는 유지하되 새 글') + '): ' + lm[4]);
      L.push('- 문제 만드는 규칙(여기서 <A>는 본문(body)을 뜻함): ' + cs[5].replace(/<A>/g, '본문(body)'));
      L.push('- 연계 지문 문장 목록: ' + ps.sents.map(function (z, k) { return '(' + (k + 1) + ') ' + z; }).join(' '));
      L.push('- JSON 필드: "csat":"' + cs[0] + '", "method":"' + lm[0] + '", "from":' + (x.pi + 1));
    });
    L.push('');
  }
  if (plan.length) {
    var yrate = examNum(b.rate, 0, 0, 100);
    L.push('## C. 유신이 문제 ' + plan.length + '문항 (type: "yushin")');
    if (yrate) L.push('**학습 반영률 ' + yrate + '%**: 원문과 <A> 글의 문장 중 최소 ' + yrate + '%는 위 학습 범위의 핵심 표현이나 학습 구문을 포함해야 합니다.');
    L.push('"유신이"는 고등학생입니다. 한 문항은 (1) **원문** "src": 아래 각 문항에 지정된 **배운 지문의 영어 본문을 한 글자도 바꾸지 않고 그대로**(새로 쓰거나 요약·변형 금지)와 (2) **<A> 글** "boxA": 유신이가 그 원문을 읽고 자신의 생각을 쓴 영어 글(' + len + '단어) 로 이루어지며, 문제는 <A> 글(boxA)을 대상으로 합니다. <A> 글은 그 원문의 내용·소재에 맞게 쓰고, 학습 어휘·구문이 골고루 들어가야 합니다. 원문을 가리킬 때는 "The passage"(또는 "The article")라고 쓰고 "Above passage"·"The reading"처럼 어색한 표현은 쓰지 마세요. "from"은 원문으로 쓴 지문 번호(숫자)입니다. "srcKo"(원문 번역)는 비워 두세요(서버가 지문의 저장된 해석으로 채웁니다). "boxAKo"는 <A> 글의 한국어 번역(번역에서도 정답 자리는 [[ ]]). "options"는 5개, "optionsKo"는 그 선지의 한국어 뜻 5개, "answer"는 정답 번호, "why"는 정답 근거(한국어 한 줄).');
    plan.forEach(function (x, i) {
      var cs = examCsat(x.csat), kd = examKind(x.kind); no++;
      L.push('');
      L.push('### C-' + (i + 1) + '. 수능 유형 "' + cs[0] + '" (' + cs[2] + ', 수능 ' + cs[3] + '번형) / <A> 글 종류 "' + kd[0] + '" (' + kd[1] + ': ' + kd[2] + ')' + (x.auto ? ' ※ 고른 글 종류가 이 유형과 안 맞아 자동으로 정함' : ''));
      L.push('- ' + cs[5]);
      var yps = g.passages.length ? g.passages[i % g.passages.length] : null;
      if (yps) { L.push('- 원문(src)은 배운 지문 ' + ((i % g.passages.length) + 1) + ' "' + yps.title + '"의 본문 그대로: ' + yps.text); }
      L.push('- JSON 필드: "csat":"' + cs[0] + '", "kind":"' + kd[0] + '"' + (yps ? ', "from":' + ((i % g.passages.length) + 1) : ''));
    });
  }
  if (nc) {
    L.push('## D. 단어 단답형 ' + nc + '문항 (type: "word_sa")');
    L.push('- 어휘 범위에서 철자를 쓸 만한 단어(영어 5~12글자, 숙어 제외) ' + nc + '개를 고릅니다.');
    L.push('- 한 문항은 영어 글 4~6문장에 정답 단어가 **3번 반복**되며 그 자리를 모두 [[ ]] 로 감쌉니다. "word"는 정답 단어이고 빈칸 3곳 모두 **이 원형 그대로**(활용형·복수형 금지) 들어가는 문장으로 씁니다. "ko"는 한국어 번역(정답 자리는 [[ ]]).');
  }
  if ((na || nc) && spec.dg) {   /* 단어 문항 난이도(문항별) */
    var DN = ['쉬움', '보통', '어려움'], sp = examDiffSeq(spec.dg.p, na + nc, false), so = examDiffSeq(spec.dg.o, na, true), ai = 0, di = 0, pa = [], pd = [], kk, dl = [];
    for (kk = 0; kk < sp.length; kk++) { if (ai < na && (di >= nc || ai * Math.max(nc, 1) <= di * Math.max(na, 1))) { pa.push(sp[kk]); ai++; } else { pd.push(sp[kk]); di++; } }
    L.push('');
    L.push('## 단어 문항별 난이도 (아래 A-번호·D-번호는 위 A·D 항목에서 몇 번째로 만드는 문항인지를 뜻합니다)');
    var usedP = {}, usedO = {}; pa.concat(pd).forEach(function (x) { usedP[x] = 1; }); if (na) so.forEach(function (x) { usedO[x] = 1; });
    L.push('- 글 난이도: ' + [0, 1, 2].filter(function (x) { return usedP[x]; }).map(function (x) { return DN[x] + '=' + EX_DG_P[x]; }).join(' / '));
    if (na) L.push('- 선택지 난이도(A만): ' + [0, 1, 2].filter(function (x) { return usedO[x]; }).map(function (x) { return DN[x] + '=' + EX_DG_O[x]; }).join(' / ') + ' (문항별 선택지 난이도는 위 A 항목의 오답 규칙보다 우선합니다)');
    pa.forEach(function (x, i) { dl.push('- A-' + (i + 1) + ': 글 ' + DN[x] + ' / 선택지 ' + DN[so[i] == null ? 1 : so[i]]); });
    pd.forEach(function (x, i) { dl.push('- D-' + (i + 1) + ': 글 ' + DN[x]); });
    L.push(dl.join('\n'));
  }
  L.push('');
  L.push('# 출력 형식');
  L.push('설명 없이 **JSON 한 덩어리만** 코드 블록 안에 출력하세요. 모양:');
  L.push('```json');
  L.push('{ "items": [');
  L.push('  { "type": "word_mc", "word": "imprint", "en": "…[[imprint]]…[[imprint]]…", "ko": "…[[날인]]…", "options": ["attach","deposit","imprint","discard","detach"], "answer": 3 },');
  if (lp.length) L.push('  { "type": "link", "csat": "blank_long", "method": "append", "from": 1, "body": "배운 지문 문장 …[[정답 구간]]… 새로 쓴 문장", "bodyKo": "…", "options": ["…","…","…","…","…"], "optionsKo": ["…","…","…","…","…"], "answer": 2, "why": "…" },');
  L.push('  { "type": "yushin", "csat": "blank_long", "kind": "oppose", "from": 1, "src": "배운 지문 본문 그대로", "srcKo": "…", "boxA": "유신이 글 영어 …[[정답 구간]]…", "boxAKo": "…", "options": ["…","…","…","…","…"], "optionsKo": ["…","…","…","…","…"], "answer": 4, "why": "…" },');
  L.push('  { "type": "word_sa", "word": "handicap", "en": "…[[handicap]]…[[handicap]]…[[handicap]]…", "ko": "…[[장애]]…" }');
  L.push('] }');
  L.push('```');
  L.push('문항은 A → B(B-1, B-2 …) → C(C-1 …) → D 순서로 나열하세요. 출력하기 전에 각 문항을 직접 풀어 정답이 하나뿐인지 확인하세요.');
  return { text: L.join('\n'), plan: plan, counts: { a: na, l: lp.length, b: plan.length, c: nc }, lplan: lp, vocab: g.vocab.length, words: g.passages.reduce(function (s, x) { return s + x.words.length; }, 0), expr: g.passages.reduce(function (s, x) { return s + x.expr.length; }, 0) };
};
/* Claude 가 준 글에서 JSON 을 꺼내요 (코드 블록·앞뒤 설명이 있어도 됨) */
function examParse(text) {
  var t = String(text == null ? '' : text).replace(/^﻿/, ''), m = /```(?:json)?\s*([\s\S]*?)```/i.exec(t); if (m) t = m[1];
  var i = t.search(/[\[{]/), k = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']')); if (i < 0 || k < i) fail('JSON 을 찾지 못했어요. Claude 가 준 결과를 통째로 붙여 넣어 주세요.');
  var o; try { o = JSON.parse(t.slice(i, k + 1)); } catch (e) { fail('JSON 모양이 올바르지 않아요(' + e.message + '). Claude 에게 "JSON 만 다시 출력해 줘"라고 해 보세요.'); }
  return Array.isArray(o) ? o : (o && Array.isArray(o.items) ? o.items : fail('"items" 목록이 없어요.'));
}
function examS(v) { return String(v == null ? '' : v).replace(/\r/g, '').replace(/^\s+|\s+$/g, ''); }
function examOpts(v) { return Array.isArray(v) ? v.map(function (x) { return examS(x); }) : []; }
/* 글의 순서 유형: 선지는 수능처럼 5개 순열(원래 순서 (A)-(B)-(C) 는 빼고)로 고정해요 */
var EXAM_ORDER = { order: ['A', 'B', 'C'], order_long: ['B', 'C', 'D'] };
var EXAM_NUMBERED = { grammar: 1, wordctx: 1, irrelevant: 1, insert: 1, refer: 1 };   /* 글 속에 ①~⑤ 가 들어 있어 선지를 따로 안 적는 유형 */
function examPerms(labels) {
  var out = [], a = labels;
  [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].forEach(function (p) { out.push(p.map(function (i) { return a[i]; })); });
  return out.slice(1);   /* 맨 앞(원래 순서)은 뺌 */
}
function examPermStr(p) { return p.map(function (x) { return '(' + x + ')'; }).join(' - '); }
function examPermOf(txt, labels) { var m = String(txt || '').match(/[A-D]/g) || []; return m.length === 3 && labels.every(function (l) { return m.indexOf(l) >= 0; }) ? m.join('') : ''; }
/* 순서 유형 문항을 고쳐서 선지를 다시 만들어요. text = 단락이 든 글 */
function examFixOrder(it, csId, text, add) {
  var labels = EXAM_ORDER[csId], perms = examPerms(labels), std = perms.map(examPermStr), i, ans = '';
  var ok = labels.every(function (l) { return new RegExp('(^|\\n)\\s*\\(' + l + '\\)\\s').test(String(text || '')); });
  if (!ok) add('err', '글에 ' + labels.map(function (l) { return '(' + l + ')'; }).join('')+ ' 단락이 줄바꿈으로 나뉘어 있지 않아요. 각 단락은 "(' + labels[0] + ') …" 처럼 시작해야 해요.');
  var a = it.answer;
  if (a >= 1 && a <= it.options.length) ans = examPermOf(it.options[a - 1], labels);
  if (!ans) { add('err', '정답 순서를 알 수 없어요. options 에 ' + std[0] + ' 같은 모양으로 적고 answer 로 정답을 알려 주세요.'); return; }
  if (ans === labels.join('')) { add('err', '정답이 ' + examPermStr(labels) + ' 이에요. 수능처럼 원래 순서가 아닌 배열이 정답이어야 해요. 단락 라벨을 섞어 달라고 요청하세요.'); return; }
  for (i = 0; i < perms.length; i++) if (perms[i].join('') === ans) break;
  it.options = std; it.optionsKo = []; it.answer = i + 1;
}
/* 단어 문항: 빈칸에 들어갈 단어는 원형 그대로만 허용(활용형 금지) */
function examOrigForm(it, add) {
  var w = String(it.word || '').toLowerCase(), bad = [];
  if (!w) return;
  (String(it.en || '').match(/\[\[[\s\S]*?\]\]/g) || []).forEach(function (b) { var t = b.slice(2, -2).trim().toLowerCase(); if (t !== w && bad.indexOf(t) < 0) bad.push(t); });
  if (bad.length) add('err', '빈칸 안 단어(' + bad.join(', ') + ')가 원형(' + it.word + ')과 달라요. 원형 그대로 들어가는 문장으로 다시 써 달라고 요청하세요(동사는 조동사·to 뒤, 명사는 단수).');
}
/* 유형별 구조 정돈: 순서 유형은 선지를 5개 순열로, ①~⑤ 가 글 속에 있는 유형은 선지를 번호만으로 */
function examTypeFix(it, csId, text, add) {
  if (EXAM_ORDER[csId]) { examFixOrder(it, csId, text, add); return; }
  if (EXAM_NUMBERED[csId]) {
    var N = ['①', '②', '③', '④', '⑤'], miss = N.filter(function (c) { return String(text || '').indexOf(c) < 0; });
    if (miss.length) add('err', '글 속에 ' + miss.join('') + ' 번호가 없어요. 유형에 맞게 ①~⑤ 다섯 곳이 모두 글 안에 있어야 해요.');
    it.options = N.slice(); it.optionsKo = [];
  }
}
/* 정답 선지가 원문(배운 글)의 표현을 그대로 베낀 건지 */
function examCopied(ans, src) {
  var a = examToks(ans), s = examToks(src), i, j, best = 0, set = {}, hit = 0;
  if (a.length < 2 || !s.length) return false;
  for (i = 0; i < a.length; i++) for (j = 0; j < s.length; j++) { var k = 0; while (i + k < a.length && j + k < s.length && a[i + k] === s[j + k]) k++; if (k > best) best = k; }
  if (a.length <= 3) return best === a.length;
  if (best >= 4) return true;
  s.forEach(function (w) { set[w] = 1; }); a.forEach(function (w) { if (set[w]) hit++; });
  return hit / a.length >= 0.8;
}
/* 한 문항을 정돈하고 문제점을 모아요. 반환: {it, issues:[{lv:'err'|'warn', msg}]} */
function examClean(raw, vmap) {
  var ty = String(raw && raw.type || '').toLowerCase(), is = [], it, add = function (lv, msg) { is.push({ lv: lv, msg: msg }); };
  if (ty === 'word_mc' || ty === 'mc') {
    it = { type: 'mc', word: examS(raw.word), en: examS(raw.en), ko: examS(raw.ko), options: examOpts(raw.options), answer: Number(raw.answer) || 0 };
    if (!it.en) add('err', '영어 글(en)이 비었어요.'); if (!it.ko) add('warn', '한국어 번역(ko)이 비었어요.');
    if (it.en && examFirstBad(it.en)) add('err', EXAM_FIRST_MSG);
    var nb = examBlankCount(it.en); if (nb < 2) add('err', '빈칸([[ ]])이 ' + nb + '개예요. 같은 단어가 들어갈 빈칸이 2개 이상 필요해요.'); else if (nb > 5) add('warn', '빈칸이 ' + nb + '개로 많아요.');
    if (it.ko && examBlankCount(it.ko) !== nb) add('warn', '한국어의 빈칸 수(' + examBlankCount(it.ko) + ')가 영어(' + nb + ')와 달라요.');
    examOrigForm(it, add);
    if (it.options.length !== 5) add('err', '선지가 ' + it.options.length + '개예요(5개여야 해요).');
    if (it.answer < 1 || it.answer > it.options.length) add('err', '정답 번호(answer)가 이상해요.');
    else if (it.word && it.options[it.answer - 1].toLowerCase() !== it.word.toLowerCase()) add('err', '정답 번호의 선지(' + it.options[it.answer - 1] + ')가 정답 단어(' + it.word + ')와 달라요.');
    if (new Set(it.options.map(function (x) { return x.toLowerCase(); })).size !== it.options.length) add('err', '같은 선지가 두 번 나와요.');
    if (vmap) { var miss = it.options.filter(function (o) { return !vmap[o.toLowerCase()]; }); if (miss.length) add('warn', '선지 ' + miss.length + '개(' + miss.join(', ') + ')가 고른 어휘 범위에 없어요(해설에 번호·뜻을 못 붙여요).'); }
  } else if (ty === 'yushin' || ty === 'yu') {
    var cs = examCsat(String(raw.csat || '')), kd = examKind(String(raw.kind || ''));
    it = { type: 'yu', csat: cs ? cs[0] : '', kind: kd ? kd[0] : '', stem: examS(raw.stem), src: examS(raw.src), srcKo: examS(raw.srcKo), from: Number(raw.from) || 0, boxA: examS(raw.boxA), boxAKo: examS(raw.boxAKo), options: examOpts(raw.options), optionsKo: examOpts(raw.optionsKo), answer: Number(raw.answer) || 0, why: examS(raw.why) };
    if (cs) examTypeFix(it, cs[0], it.boxA, add);
    if (!cs) add('warn', '수능 유형(csat)을 알 수 없어요. 발문을 직접 적어 주세요.'); if (!it.stem && cs) it.stem = EXAM_STEM0 + cs[4]; if (!it.stem) it.stem = EXAM_STEM0 + '빈칸에 들어갈 말로 가장 적절한 것은?';
    if (!it.src) add('err', '원문(src)이 비었어요.'); if (!it.boxA) add('err', '유신이 글(boxA)이 비었어요.');
    if (it.src && examFirstBad(it.src)) add('err', '원문의 ' + EXAM_FIRST_MSG); if (it.boxA && examFirstBad(it.boxA)) add('err', '유신이 글의 ' + EXAM_FIRST_MSG);
    if (it.options.length !== 5) add('err', '선지가 ' + it.options.length + '개예요(5개여야 해요).');
    if (it.answer < 1 || it.answer > it.options.length) add('err', '정답 번호(answer)가 이상해요.');
    if (new Set(it.options).size !== it.options.length) add('err', '같은 선지가 두 번 나와요.');
    if (it.optionsKo.length && it.optionsKo.length !== it.options.length) add('warn', '선지 한국어(optionsKo) 개수가 선지와 달라요.');
    if (cs && (cs[0] === 'blank_short' || cs[0] === 'blank_long') && examBlankCount(it.boxA) < 1) add('err', '유신이 글에 빈칸([[ ]])이 없어요.');
    if (cs && (cs[0] === 'grammar' || cs[0] === 'wordctx') && (it.boxA.match(/<u>/g) || []).length < 5) add('warn', '밑줄(<u>)이 5곳보다 적어요.');
    if (cs && cs[0] === 'implied' && (it.boxA.match(/<u>/g) || []).length < 1) add('err', '밑줄 친 표현(<u>)이 없어요.');
    if (cs && /^(blank_short|blank_long|implied)$/.test(cs[0]) && it.options.length === 5 && it.answer >= 1 && it.answer <= 5 && it.src && examCopied(it.options[it.answer - 1], it.src)) add('warn', '정답 선지가 원문 표현을 거의 그대로 써서, 원문을 외운 학생이 바로 풀 수 있어요. 말을 바꿔 재진술해 달라고 요청해 보세요.');
    if (cs && cs[7] === 1 && it.answer >= 1 && it.options.length === 5) {   /* 정답이 눈에 띄게 길면 알려 줘요 */
      var ls = it.options.map(function (x) { return x.length; }), al = ls[it.answer - 1], mx = Math.max.apply(null, ls), sorted = ls.slice().sort(function (a, b) { return a - b; }), med = sorted[2];
      if (al === mx && al > med * 1.3) add('warn', '정답 선지가 다른 선지보다 눈에 띄게 길어요(' + al + '자, 중간값 ' + med + '자).');
    }
  } else if (ty === 'link') {
    var cs3 = examCsat(String(raw.csat || '')), lm3 = examLink(String(raw.method || ''));
    it = { type: 'link', csat: cs3 ? cs3[0] : '', method: lm3 ? lm3[0] : '', from: Number(raw.from) || 0, stem: examS(raw.stem), body: examS(raw.body), bodyKo: examS(raw.bodyKo), options: examOpts(raw.options), optionsKo: examOpts(raw.optionsKo), answer: Number(raw.answer) || 0, why: examS(raw.why) };
    if (cs3) examTypeFix(it, cs3[0], it.body, add);
    if (!cs3) add('warn', '수능 유형(csat)을 알 수 없어요. 발문을 직접 적어 주세요.'); if (!lm3) add('warn', '변형 방식(method)을 알 수 없어요.');
    if (!it.stem) it.stem = cs3 ? examLinkStem(cs3) : '다음 글의 빈칸에 들어갈 말로 가장 적절한 것은?';
    if (!it.body) add('err', '본문(body)이 비었어요.'); else if (examFirstBad(it.body)) add('err', '본문의 ' + EXAM_FIRST_MSG);
    if (it.options.length !== 5) add('err', '선지가 ' + it.options.length + '개예요(5개여야 해요).');
    if (it.answer < 1 || it.answer > it.options.length) add('err', '정답 번호(answer)가 이상해요.');
    if (new Set(it.options).size !== it.options.length) add('err', '같은 선지가 두 번 나와요.');
    if (it.optionsKo.length && it.optionsKo.length !== it.options.length) add('warn', '선지 한국어(optionsKo) 개수가 선지와 달라요.');
    if (cs3 && (cs3[0] === 'blank_short' || cs3[0] === 'blank_long') && examBlankCount(it.body) < 1) add('err', '본문에 빈칸([[ ]])이 없어요.');
    if (cs3 && (cs3[0] === 'grammar' || cs3[0] === 'wordctx') && (it.body.match(/<u>/g) || []).length < 5) add('warn', '밑줄(<u>)이 5곳보다 적어요.');
    if (cs3 && cs3[0] === 'implied' && (it.body.match(/<u>/g) || []).length < 1) add('err', '밑줄 친 표현(<u>)이 없어요.');
  } else if (ty === 'word_sa' || ty === 'sa') {
    it = { type: 'sa', word: examS(raw.word), en: examS(raw.en), ko: examS(raw.ko) };
    if (it.en && examFirstBad(it.en)) add('err', EXAM_FIRST_MSG);
    if (!it.word) add('err', '정답 단어(word)가 비었어요.'); else if (!/^[A-Za-z]{3,16}$/.test(it.word)) add('warn', '정답 단어가 철자 칸으로 만들기 어려운 모양이에요(' + it.word + ').');
    var nb2 = examBlankCount(it.en); if (nb2 < 2) add('err', '빈칸([[ ]])이 ' + nb2 + '개예요(2~3개 필요).');
    examOrigForm(it, add);
    if (it.ko && examBlankCount(it.ko) !== nb2) add('warn', '한국어의 빈칸 수가 영어와 달라요.');
  } else { it = { type: 'bad', raw: String(JSON.stringify(raw) || '').slice(0, 300) }; add('err', 'type 을 알 수 없어요("' + ty + '"). word_mc · link · yushin · word_sa 중 하나여야 해요.'); }
  return { it: it, issues: is };
}
function examVocabMap(spec) {
  var g = examGather(spec || {}), m = {}; g.vocab.forEach(function (v) { m[v.w.toLowerCase()] = v; }); return m;
}
/* 정답 번호가 골고루 나오게 선지를 섞어요(번호 순서가 정해진 유형은 안 섞음) */
function examShuffle(items) {
  var slots = [], pos = [];
  items.forEach(function (it, i) { if (it.type === 'mc' || ((it.type === 'yu' || it.type === 'link') && (examCsat(it.csat) ? examCsat(it.csat)[7] === 1 : true))) slots.push(i); });
  while (pos.length < slots.length) pos = pos.concat(wqShuffle([1, 2, 3, 4, 5]));
  slots.forEach(function (idx, k) {
    var it = items[idx], n = it.options.length, a = it.answer; if (n !== 5 || a < 1 || a > n) return;
    var target = pos[k], ro = [], rk = [], i, order = [];
    for (i = 0; i < n; i++) if (i !== a - 1) order.push(i);
    order = wqShuffle(order); order.splice(target - 1, 0, a - 1);
    order.forEach(function (j) { ro.push(it.options[j]); if (it.optionsKo && it.optionsKo.length === n) rk.push(it.optionsKo[j]); });
    it.options = ro; if (rk.length) it.optionsKo = rk; it.answer = target;
  });
  return items;
}
TEACHER.examCheck = function (p) {
  xauth(p); if (RUNTIME !== 'server') fail('문제 만들기는 교실 서버에서만 쓸 수 있어요.');
  var spec = p.spec || {}, raws = examParse(p.text), vmap = examVocabMap(spec), items = [], issues = [], g = examGather(spec);
  if (!raws.length) fail('문항이 하나도 없어요.');
  var rk = function (r) { var t = String(r && r.type || '').toLowerCase(); return t === 'word_mc' || t === 'mc' ? 0 : (t === 'link' ? 1 : (t === 'yushin' || t === 'yu' ? 2 : (t === 'word_sa' || t === 'sa' ? 3 : 4))); };
  raws = raws.map(function (r, i) { return { r: r, i: i }; }).sort(function (x, y) { return rk(x.r) - rk(y.r) || x.i - y.i; }).map(function (x) { return x.r; });   /* 객관식 → 유신이 → 서술형 순서(한글 파일의 번호와 같게) */
  raws.forEach(function (r, i) { var c = examClean(r, vmap); items.push(c.it); c.issues.forEach(function (x) { issues.push({ q: i + 1, lv: x.lv, msg: x.msg }); }); });
  if (p.shuffle !== false) examShuffle(items.filter(function (x) { return x.type !== 'bad'; }));
  /* 학습 어휘 사용 점검: 유신이 문항마다 범위 안 단어가 몇 개 쓰였는지 */
  var learn = {}; g.passages.forEach(function (x) { x.words.forEach(function (w) { learn[w.w.toLowerCase()] = 1; }); x.expr.forEach(function (e) { learn[e.toLowerCase()] = 1; }); });
  var vmin = examNum((spec.b || {}).vocabMin, 8, 0, 40), used = [], rates = [], lrate = examNum((spec.l || {}).rate, 80, 0, 100), yrate = examNum((spec.b || {}).rate, 0, 0, 100), srcAll = []; g.passages.forEach(function (x) { srcAll = srcAll.concat(x.sents || []); });
  items.forEach(function (it, i) {
    if (it.type === 'link') {   /* 직접연계율: 본문 문장 중 배운 지문 문장과 닮은 비율 */
      var lr = examLinkRate(it.body, srcAll, it.method); rates.push(lr); used.push(null);
      if (/^(blank_short|blank_long|implied)$/.test(it.csat) && it.options.length === 5 && it.answer >= 1 && it.answer <= 5) { var ps0 = g.passages[(Number(it.from) || 1) - 1], pt = ps0 ? ps0.text : srcAll.join(' '); if (examCopied(it.options[it.answer - 1], pt)) issues.push({ q: i + 1, lv: 'warn', msg: '정답 선지가 배운 지문 표현을 거의 그대로 써서, 지문을 외운 학생이 바로 풀 수 있어요. 말을 바꿔 재진술해 달라고 요청해 보세요.' }); }
      if (examLink(it.method) && examLink(it.method)[3] === 'D' && lrate && srcAll.length && lr < lrate - 20) issues.push({ q: i + 1, lv: 'warn', msg: '직접연계율이 약 ' + lr + '%로 목표(' + lrate + '%)보다 낮아요. 배운 지문 문장을 더 살려 달라고 요청해 보세요.' });
      return;
    }
    if (it.type === 'yu' && it.from && g.passages[it.from - 1]) {   /* 원문은 배운 지문 그대로 */
      var op = g.passages[it.from - 1], nz = function (z) { return String(z || '').replace(/[^A-Za-z0-9]+/g, '').toLowerCase(); };
      if (nz(it.src) !== nz(op.text)) issues.push({ q: i + 1, lv: 'warn', msg: 'AI가 쓴 원문이 배운 지문 "' + op.title + '"과 달라서, 지문 원본(영어)으로 바꿨어요.' });
      it.src = op.text; if (op.textKo) it.srcKo = op.textKo;   /* 원문과 해석은 저장된 지문 그대로 */
    }
    if (it.type === 'yu' && yrate) {   /* 학습 반영률: 문장 중 학습 표현을 담은 비율 */
      var ys = (it.src + ' ' + it.boxA).replace(/[\r\n]+/g, ' ').split(/(?<=[.?!])\s+/).filter(function (z) { return z.length > 10; }), lk = Object.keys(learn), have = ys.filter(function (z) { var lz = z.toLowerCase(); return lk.some(function (w) { return lz.indexOf(w) >= 0; }); }).length, yr = ys.length ? Math.round(have * 100 / ys.length) : 0;
      rates.push(yr); if (lk.length && yr < yrate - 15) issues.push({ q: i + 1, lv: 'warn', msg: '학습 표현을 담은 문장이 약 ' + yr + '%로 목표(' + yrate + '%)보다 낮아요.' });
    } else rates.push(null);
    if (it.type !== 'yu') { used.push(null); return; }
    var txt = (it.src + ' ' + it.boxA).toLowerCase(), hit = Object.keys(learn).filter(function (w) { return new RegExp('(^|[^a-z])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([a-z]{0,3})(?![a-z])').test(txt); });
    used.push(hit.length); if (vmin && Object.keys(learn).length && hit.length < vmin) issues.push({ q: i + 1, lv: 'warn', msg: '학습 단어·표현이 ' + hit.length + '개만 쓰였어요(목표 ' + vmin + '개). "단어를 더 넣어서 다시"라고 요청해 보세요.' });
  });
  /* 단어 문항 선택지 어휘가 출제 범위 전체에 골고루 퍼졌는지 */
  (function () {
    var mcs = items.filter(function (x) { return x && x.type === 'mc'; }), VN = g.vocab.length, VB = Math.min(5, VN), pos = {}, cnt = [], k, tot = 0;
    if (mcs.length < 2 || VB < 2) return;
    g.vocab.forEach(function (v, ix) { pos[v.w.toLowerCase()] = ix; });
    for (k = 0; k < VB; k++) cnt.push(0);
    mcs.forEach(function (x) { (x.options || []).forEach(function (o) { var ix = pos[String(o).toLowerCase()]; if (ix != null) { cnt[Math.min(VB - 1, Math.floor(ix * VB / VN))]++; tot++; } }); });
    if (!tot) return;
    var avg = tot / VB, mx = Math.max.apply(null, cnt), empty = cnt.filter(function (c) { return !c; }).length;
    if (empty || mx > avg * 2) issues.push({ q: items.indexOf(mcs[0]) + 1, lv: 'warn', msg: '단어 문항 선택지 전체가 출제 범위에 고르게 퍼지지 않았어요(범위를 ' + VB + '구간으로 나눈 선택지 수: ' + cnt.join('·') + '). "구간마다 비슷하게 골라 다시"라고 요청해 보세요.' });
  })();
  /* 단어 문항의 정답 단어가 다른 문항의 글에 나오면 그 글이 정답 힌트가 돼요 */
  var exTxt = function (o) { return !o ? '' : (o.type === 'mc' || o.type === 'sa') ? String(o.en || '') : o.type === 'link' ? String(o.body || '') : o.type === 'yu' ? String(o.src || '') + ' ' + String(o.boxA || '') : ''; };
  items.forEach(function (it, i) {
    if (!it || (it.type !== 'mc' && it.type !== 'sa') || !it.word) return;
    var re = new RegExp('(^|[^a-z])' + String(it.word).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([a-z]{0,3})(?![a-z])', 'i'), where = [];
    items.forEach(function (o, j) { if (j !== i && re.test(exTxt(o))) where.push(j + 1); });
    if (where.length) issues.push({ q: i + 1, lv: 'warn', msg: '정답 단어(' + it.word + ')가 ' + where.map(function (n) { return n + '번'; }).join(', ') + ' 문항의 글에도 나와요. 정답 힌트가 되니 그 글에서 이 단어를 빼 달라고 요청하세요.' });
  });
  return { items: items, issues: issues, used: used, rates: rates, nErr: issues.filter(function (x) { return x.lv === 'err'; }).length };
};
/* 2차 검토: Claude 가 문제를 정답 없이 직접 풀어 보고, 프로그램이 정답과 맞춰 봐요 */
TEACHER.examReviewPrompt = function (p) {
  xauth(p); var items = p.items || [], L = [];
  L.push('아래 영어 시험 문항을 정답을 모르는 상태에서 직접 풀어 주세요. 각 문항에 대해 (1) 고른 번호, (2) 정답이 정확히 하나뿐인지(unique), (3) 문제점(없으면 빈 문자열)을 JSON 으로만 답하세요.');
  L.push('형식: {"results":[{"q":1,"answer":3,"unique":true,"note":""}]}'); L.push('');
  items.forEach(function (it, i) {
    L.push('[문항 ' + (i + 1) + ']');
    if (it.type === 'mc') { L.push('다음 빈칸에 공통으로 들어갈 단어로 가장 적절한 것은?'); L.push(it.en.replace(/\[\[[\s\S]*?\]\]/g, '________')); }
    else if (it.type === 'link') { L.push(it.stem); L.push(it.body.replace(/\[\[[\s\S]*?\]\]/g, '________')); }
    else if (it.type === 'yu') { L.push(it.stem); L.push('원문: ' + it.src); L.push('<A>: ' + it.boxA.replace(/\[\[[\s\S]*?\]\]/g, '________')); }
    else if (it.type === 'sa') { L.push('빈칸에 공통으로 들어갈 단어를 쓰시오(서술형).'); L.push(it.en.replace(/\[\[[\s\S]*?\]\]/g, '________')); L.push('(이 문항은 answer 에 단어를 적으세요)'); }
    if (it.type !== 'sa') (it.options || []).forEach(function (o, k) { L.push((k + 1) + ') ' + o); });
    L.push('');
  });
  return { text: L.join('\n') };
};
TEACHER.examReviewCheck = function (p) {
  xauth(p); var items = p.items || [], t = String(p.text || ''), m = /```(?:json)?\s*([\s\S]*?)```/i.exec(t); if (m) t = m[1];
  var i = t.indexOf('{'), k = t.lastIndexOf('}'), o; if (i < 0 || k < i) fail('검토 결과(JSON)를 찾지 못했어요.');
  try { o = JSON.parse(t.slice(i, k + 1)); } catch (e) { fail('검토 결과의 모양이 올바르지 않아요.'); }
  var out = [];
  (o.results || []).forEach(function (r) {
    var q = Number(r.q), it = items[q - 1]; if (!it) return;
    if (it.type === 'sa') { var ok0 = String(r.answer || '').toLowerCase() === String(it.word).toLowerCase(); out.push({ q: q, ok: ok0 && r.unique !== false, said: String(r.answer || ''), answer: it.word, note: String(r.note || '') }); }
    else out.push({ q: q, ok: Number(r.answer) === it.answer && r.unique !== false, said: Number(r.answer) || 0, answer: it.answer, note: String(r.note || ''), unique: r.unique !== false });
  });
  return { results: out, bad: out.filter(function (x) { return !x.ok; }).length };
};
/* 한글 파일로 내보내기 전에 모양을 정돈해요(서버 프로그램이 부름). exam = {info, mode, items} */
function examNormalize(spec) {
  if (!examOn()) fail('이 서버에서는 문제 메뉴가 꺼져 있어요.');
  var items = (spec.items || []).filter(function (x) { return x && x.type !== 'bad'; }), info = spec.info || {}, vmap = examVocabMap(spec), groups = [], g, no, mcN = 0, yuN = 0, saN = 0;
  if (!items.length) fail('내보낼 문항이 없어요.');
  var NUMC = ['①', '②', '③', '④', '⑤'];
  /* 객관식 단어: 해설에 (번호. 뜻) 을 붙여요 */
  var mcs = items.filter(function (x) { return x.type === 'mc'; }), yus = items.filter(function (x) { return x.type === 'yu'; }), sas = items.filter(function (x) { return x.type === 'sa'; });
  no = 0;
  if (mcs.length) {
    g = { kind: 'mc', items: [] };
    mcs.forEach(function (x) {
      no++; var notes = x.options.map(function (o, i) { var v = vmap[String(o).toLowerCase()]; return { t: NUMC[i] + ' ' + o + (v ? ' (' + v.n + '번. ' + v.m + ')' : ''), ok: x.answer === i + 1 }; });
      g.items.push({ no: no, en: x.en, ko: x.ko, options: x.options, answer: x.answer, notes: notes });
    });
    g.title = '[1' + (mcs.length > 1 ? '~' + mcs.length : '') + '] 다음 빈칸에 공통으로 들어갈 단어로 가장 적절한 것은?'; groups.push(g);
  }
  var cur = null, lks = items.filter(function (x) { return x.type === 'link'; }), gp = lks.length ? examGather(spec).passages : [];
  lks.forEach(function (x) {
    no++;
    if (!cur || cur.stem !== x.stem) { cur = { kind: 'yu', stem: x.stem, items: [], first: no }; groups.push(cur); }
    var ps = gp[(Number(x.from) || 1) - 1], lm = examLink(x.method);
    cur.items.push({ no: no, src: x.body, srcKo: x.bodyKo, boxA: '', boxAKo: '', options: x.options, optionsKo: x.optionsKo, answer: x.answer, why: x.why, tag: '연계: ' + (ps ? ps.title : '지문 ' + (x.from || '?')) + (lm ? ' · ' + lm[1] : '') }); cur.last = no;
  });
  cur = null;
  yus.forEach(function (x) {
    no++;
    if (!cur || cur.stem !== x.stem) { cur = { kind: 'yu', stem: x.stem, items: [], first: no }; groups.push(cur); }
    cur.items.push({ no: no, src: x.src, srcKo: x.srcKo, boxA: x.boxA, boxAKo: x.boxAKo, options: x.options, optionsKo: x.optionsKo, answer: x.answer, why: x.why }); cur.last = no;
  });
  groups.forEach(function (gr) { if (gr.kind === 'yu') gr.title = '[' + gr.first + (gr.last > gr.first ? '~' + gr.last : '') + '] ' + gr.stem; });
  if (sas.length) {
    g = { kind: 'sa', items: [], title: '[서술형 1' + (sas.length > 1 ? '~' + sas.length : '') + '] 다음 글의 네모 칸에 공통으로 들어갈 단어로 가장 적절한 것을 쓰시오.' };
    sas.forEach(function (x, i) { var v = vmap[String(x.word || '').toLowerCase()]; g.items.push({ no: i + 1, en: x.en, ko: x.ko, word: x.word, note: x.word + (v ? ' (' + v.n + '번. ' + v.m + ')' : '') }); }); groups.push(g);
  }
  var au = (info.authors || []).map(function (a) { return String(a || '').slice(0, 10); });
  var inf = { grade: String(info.grade || '').slice(0, 2), year: String(info.year || '').slice(0, 4), term: String(info.term || '').slice(0, 2), round: String(info.round || '').slice(0, 2), date: String(info.date || '').slice(0, 12), period: String(info.period || '').slice(0, 8), subject: String(info.subject || '영어Ⅰ').slice(0, 12), authors: au };
  var mode = spec.mode === 'teacher' ? 'teacher' : 'student';
  var fname = (inf.year + '학년도 ' + inf.term + '학기 ' + inf.round + '차 ' + inf.subject + ' 시험문제 ' + (mode === 'teacher' ? '교사용' : '학생용')).replace(/[\\\/:*?"<>|]/g, '');
  return { info: inf, mode: mode, groups: groups, counts: { mc: mcs.length, yu: yus.length + lks.length, sa: sas.length }, fileName: fname };
}

/* ===================== 듣기 (리딩 뒤에 이어서 하는 활동) =====================
 * 선생님이 배운 표현·기능을 고르면 Claude 가 그 표현이 들어간 연속극식 짧은 대본(에피소드 × 레벨 1·2·3)을 JSON 으로 만들어요.
 * 자료는 새 탭 '듣기자료'(지문 탭과 따로)에 저장하고, 반마다 설정 칸 ls_<반> = {sid, open:[열린 에피소드 번호]} 로 지금 쓰는 세트를 정해요.
 * 학생이 푼 문제는 '듣기기록'에 (학생·세트·에피소드·레벨·문제)마다 한 줄. k=-1 줄은 그 (에피소드·레벨)에서 들은 횟수(plays).
 * 정답은 서버가 갖고 있다가 학생이 답을 보낸 뒤에만 알려 줘요. 점수·랭킹에는 안 넣어요(듣기 현황만). 99번은 기록을 안 남겨요. */
TABS['듣기자료'] = ['id', 'title', 'createdAt', 'j1', 'j2', 'j3']; LAZY_TABS['듣기자료'] = 1; SYNC_KEYS['듣기자료'] = [0];
TABS['듣기기록'] = ['cid', 'no', 'sid', 'ep', 'lv', 'k', 'ty', 'tg', 'ok', 'tries', 'plays', 'ms', 'updatedAt', 'sc']; LAZY_TABS['듣기기록'] = 1; SYNC_KEYS['듣기기록'] = [0, 1, 2, 3, 4, 5];
var LS_LV = [1, 2, 3], LS_TYPES = { pick: 1, intent: 1, dict: 1, tf: 1 };
var LS_RANGE = { 1: [35, 120], 2: [60, 160], 3: [90, 220] };   /* 레벨별 영어 단어 수 (벗어나면 경고) */
function lsNum(v, lo, hi, def) { var n = Number(v); if (n !== n || v === '' || v === null || v === undefined) n = def; return Math.max(lo, Math.min(hi, n)); }
function lsCfg() {
  var o = J(String(setting('ls_cfg') || ''), null) || {};
  return { p1: Math.round(lsNum(o.p1, 1, 8, 3)), p2: Math.round(lsNum(o.p2, 1, 8, 3)), p3: Math.round(lsNum(o.p3, 1, 8, 2)), pick: o.pick === 0 || o.pick === '0' ? 0 : 1, auto: o.auto === 0 || o.auto === '0' ? 0 : 1,
    c1: lsNum(o.c1, 0.5, 1.5, 0.8), c2: lsNum(o.c2, 0.5, 1.5, 1), c3: lsNum(o.c3, 0.5, 1.5, 1.1), s1: lsNum(o.s1, 0.5, 1.5, 0.85), s2: lsNum(o.s2, 0.5, 1.5, 1), s3: lsNum(o.s3, 0.5, 1.5, 1.1) };
}
TEACHER.lsCfgGet = function (p) { tauth(p); return lsCfg(); };
TEACHER.lsCfgSet = function (p) {
  tauth(p); var v = p.cfg || {}, c = lsCfg(); ['p1', 'p2', 'p3'].forEach(function (k) { if (v[k] !== undefined) c[k] = Math.round(lsNum(v[k], 1, 8, c[k])); });
  ['c1', 'c2', 'c3', 's1', 's2', 's3'].forEach(function (k) { if (v[k] !== undefined) c[k] = lsNum(v[k], 0.5, 1.5, c[k]); });
  if (v.pick !== undefined) c.pick = Number(v.pick) ? 1 : 0; if (v.auto !== undefined) c.auto = Number(v.auto) ? 1 : 0;
  setSetting('ls_cfg', JSON.stringify(c)); return c;
};
function lsStr(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
function lsWords(s) { var m = String(s || '').match(/[A-Za-z0-9'’-]+/g); return m ? m.length : 0; }
function lsNormTxt(s) { return String(s || '').toLowerCase().replace(/[’]/g, "'").replace(/[.,!?;:"“”]/g, '').replace(/\s+/g, ' ').trim(); }
/* 표현 글('be supposed to ~', 'It takes A B to ~')에서 ~·... 로 나뉜 영어 조각을 뽑아 대본에 실제로 들어갔는지 봐요 */
function lsFrags(text) { return String(text || '').split(/~|\.\.\.|…|\bA\b|\bB\b|\bO\b|\bC\b|\(.*?\)/).map(function (x) { return lsNormTxt(x); }).filter(function (x) { return x.length >= 2 && /[a-z]/.test(x); }); }
/* 붙여 넣은 JSON 을 검사하고 깨끗한 모양으로 바꿔요. errors 가 있으면 저장 못 해요, warnings 는 눈여겨보라는 뜻이에요 */
function lsNormalize(src) {
  var errors = [], warns = [], o = typeof src === 'string' ? J(src.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, ''), null) : src;
  if (!o || typeof o !== 'object') return { ok: false, errors: ['JSON 모양이 아니에요. Claude 가 준 글을 통째로 붙여 넣었는지 확인해 주세요.'], warnings: [] };
  var set = { kind: 'listen', title: lsStr(o.title, 60), series: lsStr(o.series, 80), targets: [], cast: [], episodes: [] }, tid = {}, cid0 = {};
  if (!set.title) errors.push('title(제목)이 없어요.');
  (Array.isArray(o.targets) ? o.targets : []).slice(0, 12).forEach(function (t, i) {
    var id = lsStr(t && t.id, 60) || ('t' + (i + 1)), text = lsStr(t && t.text, 90); if (!text) { errors.push('targets ' + (i + 1) + '번에 text 가 없어요.'); return; }
    if (tid[id]) { errors.push('targets 의 id "' + id + '" 가 겹쳐요.'); return; } tid[id] = 1; set.targets.push({ id: id, text: text, fn: lsStr(t.fn, 40), ko: lsStr(t.ko, 80) });
  });
  if (!set.targets.length) errors.push('targets(익힐 표현)가 없어요.');
  (Array.isArray(o.cast) ? o.cast : []).slice(0, 5).forEach(function (c, i) {
    var id = lsStr(c && c.id, 20) || ('c' + (i + 1)), nm = lsStr(c && c.name, 20); if (!nm) { errors.push('cast ' + (i + 1) + '번에 name 이 없어요.'); return; } if (cid0[id]) { errors.push('cast 의 id "' + id + '" 가 겹쳐요.'); return; } cid0[id] = 1;
    var vo = lsStr(c.voice, 6); set.cast.push({ id: id, name: nm, voice: vo === 'm' || vo === 'kid' ? vo : 'f' });
  });
  if (set.cast.length < 2) errors.push('cast(등장인물)는 2명 이상이어야 해요.');
  var eps = Array.isArray(o.episodes) ? o.episodes : []; if (!eps.length) errors.push('episodes(에피소드)가 없어요.');
  eps.slice(0, 8).forEach(function (e, ei) {
    var en = { title: lsStr(e && e.title, 60), recap: lsStr(e && e.recap, 200), levels: {} }, E = '에피소드 ' + (ei + 1) + ' ';
    if (!en.title) errors.push(E + '제목이 없어요.');
    var any = 0;
    LS_LV.forEach(function (lv) {
      var L = e && e.levels && (e.levels[lv] || e.levels[String(lv)]); if (!L) return; any++;
      var X = E + '레벨 ' + lv + ' ', turns = [], qs = [], text = '', cover = {};
      (Array.isArray(L.turns) ? L.turns : []).slice(0, 30).forEach(function (t, ti) {
        var spk = lsStr(t && t.spk, 20), eng = lsStr(t && t.en, 240), ko = lsStr(t && t.ko, 240);
        if (!cid0[spk]) { errors.push(X + '대사 ' + (ti + 1) + '의 spk "' + spk + '" 가 cast 에 없어요.'); return; } if (!eng || !ko) { errors.push(X + '대사 ' + (ti + 1) + '에 en 또는 ko 가 비었어요.'); return; }
        var tg = (Array.isArray(t.tg) ? t.tg : []).map(function (x) { return lsStr(x, 60); }).filter(function (x) { return tid[x]; }); tg.forEach(function (x) { cover[x] = (cover[x] || 0) + 1; });
        turns.push({ spk: spk, en: eng, ko: ko, tg: tg }); text += ' ' + eng;
      });
      if (turns.length < 4) errors.push(X + '대사가 4개 이상이어야 해요.');
      var wc = lsWords(text), rg = LS_RANGE[lv]; if (turns.length >= 4 && (wc < rg[0] || wc > rg[1])) warns.push(X + '영어 ' + wc + '단어 (권장 ' + rg[0] + '~' + rg[1] + ').');
      var nt = text.toLowerCase().replace(/[’]/g, "'");
      set.targets.forEach(function (t) {
        if ((cover[t.id] || 0) < 2) warns.push(X + '"' + t.text + '" 가 서로 다른 대사에 ' + (cover[t.id] || 0) + '번만 표시됐어요 (2번 이상 권장).');
        var fr = lsFrags(t.text), miss = fr.filter(function (f) { return lsNormTxt(nt).indexOf(f) < 0; }); if (fr.length && miss.length) warns.push(X + '대본에서 "' + t.text + '" 의 "' + miss[0] + '" 를 못 찾았어요.');
      });
      var qBy = {};
      (Array.isArray(L.qs) ? L.qs : []).slice(0, 40).forEach(function (q, qi) {
        var ty = lsStr(q && q.ty, 8), Q = X + '문제 ' + (qi + 1) + ' '; if (!LS_TYPES[ty]) { errors.push(Q + '의 ty 는 pick·intent·dict·tf 중 하나예요.'); return; }
        var tg = lsStr(q.tg, 60); if (!tid[tg]) { errors.push(Q + '의 tg 가 targets 에 없어요.'); return; }
        var o2 = { ty: ty, tg: tg, q: lsStr(q.q, 240), why: lsStr(q.why, 240) };
        if (ty === 'dict') {
          o2.en = lsStr(q.en, 240); o2.blank = lsStr(q.blank, 80); o2.ko = lsStr(q.ko, 240); o2.alts = (Array.isArray(q.alts) ? q.alts : []).map(function (x) { return lsStr(x, 80); }).filter(Boolean).slice(0, 4);
          if (!o2.en || !o2.blank) { errors.push(Q + '(받아쓰기)에 en 과 blank 가 필요해요.'); return; } if (lsNormTxt(o2.en).indexOf(lsNormTxt(o2.blank)) < 0) { errors.push(Q + '(받아쓰기)의 blank "' + o2.blank + '" 가 en 안에 없어요.'); return; }
        } else if (ty === 'tf') {   /* 진짜/가짜: q = 화면에 보여 줄 문장, real = 진짜(대본에 있던 말)인지, 가짜면 orig = 진짜 문장 */
          o2.real = (q.real === 1 || q.real === true || q.real === '1' || q.real === 'true') ? 1 : 0; o2.orig = lsStr(q.orig, 240);
          if (!o2.q) { errors.push(Q + '(진짜/가짜)에 q(문장)가 없어요.'); return; }
          if (!o2.real && (!o2.orig || lsNormTxt(o2.orig) === lsNormTxt(o2.q))) { errors.push(Q + '(가짜)에는 진짜 문장 orig 가 있어야 하고 q 와 달라야 해요.'); return; }
        } else {
          o2.opts = (Array.isArray(q.opts) ? q.opts : []).map(function (x) { return lsStr(x, 160); }); o2.a = Math.round(Number(q.a));
          if (!o2.q) { errors.push(Q + '에 q 가 없어요.'); return; } if (o2.opts.length !== 4 || o2.opts.some(function (x) { return !x; })) { errors.push(Q + '의 opts 는 4개여야 해요.'); return; }
          if (!(o2.a >= 1 && o2.a <= 4)) { errors.push(Q + '의 a(정답)는 1~4 번호예요.'); return; } if (o2.opts.some(function (x, i) { return o2.opts.indexOf(x) !== i; })) { errors.push(Q + '의 보기가 서로 겹쳐요.'); return; }
        }
        qBy[tg] = (qBy[tg] || 0) + 1; qs.push(o2);
      });
      if (!qs.length) errors.push(X + '문제가 없어요.');
      set.targets.forEach(function (t) { if (qs.length && !qBy[t.id]) warns.push(X + '"' + t.text + '" 문제가 하나도 없어요.'); });
      en.levels[lv] = { turns: turns, qs: qs };
    });
    if (!any) errors.push(E + '에 레벨(1·2·3)이 하나도 없어요.');
    set.episodes.push(en);
  });
  var stat = { targets: set.targets.length, episodes: set.episodes.length, levels: {} };
  LS_LV.forEach(function (lv) { stat.levels[lv] = set.episodes.filter(function (e) { return e.levels[lv]; }).length; });
  return { ok: !errors.length, errors: errors.slice(0, 40), warnings: warns.slice(0, 40), set: errors.length ? null : set, stats: stat };
}
TEACHER.lsCheck = function (p) { tauth(p); var r = lsNormalize(String(p.text || '')); return { ok: r.ok, errors: r.errors, warnings: r.warnings, stats: r.stats || null, title: r.set ? r.set.title : '' }; };
function lsSets() {
  return rows('듣기자료').map(function (r) { return { id: String(r.id), title: String(r.title), createdAt: Number(r.createdAt), _r: r._r, r: r }; }).sort(function (a, b) { return b.createdAt - a.createdAt; });
}
function lsLoad(sid) {
  var key = 'ls:' + sid, c = cbGet(key); if (c) { var o0 = J(c, null); if (o0) return o0; }
  var hit = findRowBy('듣기자료', 1, function (v) { return String(v[0]) === String(sid); }); if (!hit) return null;
  var o = J(String(hit.j1) + String(hit.j2) + String(hit.j3), null); if (o) { o.id = String(hit.id); cbPut(key, JSON.stringify(o)); } return o;
}
TEACHER.lsSave = function (p) {
  tauth(p); var r = lsNormalize(String(p.text || '')); if (!r.ok) fail('검사에서 고칠 곳이 있어요. 먼저 "검사"를 눌러 확인해 주세요.');
  var txt = JSON.stringify(r.set); if (txt.length > CHUNK * 3) fail('대본이 너무 길어요. 에피소드를 줄여 주세요.');
  var id = 'ls' + now().toString(36), title = String(p.title || '').trim().slice(0, 60) || r.set.title;
  putRow('듣기자료', { id: id, title: title, createdAt: now(), j1: txt.slice(0, CHUNK), j2: txt.slice(CHUNK, CHUNK * 2), j3: txt.slice(CHUNK * 2, CHUNK * 3) });
  return { id: id, title: title, warnings: r.warnings };
};
function lsUseOf(cid) { var o = J(String(setting('ls_' + cid) || ''), null); return o && o.sid ? { sid: String(o.sid), open: (o.open || []).map(Number) } : null; }
TEACHER.lsList = function (p) {
  tauth(p); var cid = String(cidOf(p)), use = lsUseOf(cid);
  return { cid: cid, use: use, cfg: lsCfg(), sets: lsSets().filter(function (x) { var o = lsLoad(x.id); return o && o.kind !== 'lsesc'; }).map(function (x) { var o = lsLoad(x.id) || {}; return { id: x.id, title: x.title, createdAt: x.createdAt, episodes: (o.episodes || []).map(function (e) { return { title: e.title, levels: Object.keys(e.levels).map(Number) }; }), targets: (o.targets || []).map(function (t) { return t.text; }) }; }) };
};
TEACHER.lsGet = function (p) { tauth(p); var o = lsLoad(String(p.id)); if (!o) fail('듣기 자료를 찾을 수 없어요.'); return o; };
TEACHER.lsDelete = function (p) {
  tauth(p); var id = String(p.id); classes().forEach(function (c) { var u = lsUseOf(c.id); if (u && u.sid === id) fail('"' + c.name + '"에서 쓰고 있어요. 먼저 그 반에서 해제해 주세요.'); });
  delWhere('듣기자료', function (r) { return String(r.id) === id; }); delWhere('듣기기록', function (r) { return String(r.sid) === id; }); cbDel('ls:' + id); return { ok: 1 };
};
TEACHER.lsUse = function (p) {
  tauth(p); var cid = String(cidOf(p)); getClass(cid);
  if (!p.sid) { setSetting('ls_' + cid, ''); return { cid: cid, use: null }; }
  var o = lsLoad(String(p.sid)); if (!o || o.kind === 'lsesc') fail('듣기 자료를 찾을 수 없어요.');
  var open = (Array.isArray(p.open) ? p.open : []).map(Number).filter(function (n) { return n >= 0 && n < o.episodes.length; });
  setSetting('ls_' + cid, JSON.stringify({ sid: String(p.sid), open: open })); return { cid: cid, use: { sid: String(p.sid), open: open } };
};
/* 선생님 화면: 배운 표현 목록 (지문 분석의 번호 설명 + 구문). id = 지문번호:문장:설명번호 */
TEACHER.lsExprList = function (p) {
  tauth(p); var out = [];
  passageList().filter(function (x) { return x.kind === 'passage'; }).forEach(function (x) {
    var pass = null; try { pass = loadPassage(x.id); } catch (e) {} if (!pass) return;
    var items = [];
    (pass.sentences || []).forEach(function (s) { (s.notes || []).forEach(function (n) { if (!n || !n.phrase) return; items.push({ id: x.id + ':' + s.no + ':' + n.id, phrase: String(n.phrase), text: String(n.text || '').slice(0, 120), sent: Number(s.no), kind: 'note' }); }); });
    (pass.syntax || []).forEach(function (sx, i) { if (sx && sx.title) items.push({ id: x.id + ':x' + i, phrase: String(sx.title), text: String((sx.points || [])[0] || '').slice(0, 120), sent: Number(sx.sent) || 0, kind: 'syntax' }); });
    if (items.length) out.push({ pid: x.id, num: x.num, label: x.label, items: items });
  });
  return { passages: out };
};
TEACHER.lsPrompt = function (p) {
  tauth(p); var ts = (Array.isArray(p.targets) ? p.targets : []).slice(0, 12).map(function (t, i) { return { id: lsStr(t.id, 60) || ('t' + (i + 1)), text: lsStr(t.text, 90), fn: lsStr(t.fn, 40), note: lsStr(t.note, 140) }; }).filter(function (t) { return t.text; });
  if (!ts.length) fail('익힐 표현을 하나 이상 골라 주세요.');
  var neps = Math.round(lsNum(p.eps, 1, 6, 3)), lvs = (Array.isArray(p.levels) ? p.levels : [1, 2, 3]).map(Number).filter(function (n) { return n >= 1 && n <= 3; }); if (!lvs.length) lvs = [1, 2, 3];
  var mood = lsStr(p.mood, 60) || '학교 생활 · 가벼운 유머', ncast = Math.round(lsNum(p.cast, 2, 4, 3)), qper = Math.round(lsNum(p.qper, 1, 4, 3)), weak = (Array.isArray(p.weak) ? p.weak : []).map(function (x) { return lsStr(x, 90); }).filter(Boolean).slice(0, 6);
  var L = [];
  L.push('너는 한국 고등학생을 위한 영어 듣기 교재 작가야. 아래 "익힐 표현"을 학생이 귀로 자연스럽게 익히도록, 에피소드가 있는 쉽고 재미있는 대본을 만들어 줘.', '');
  L.push('[익힐 표현·기능]'); ts.forEach(function (t) { L.push('- id=' + t.id + ' | ' + t.text + (t.fn ? ' (기능: ' + t.fn + ')' : '') + (t.note ? ' | 참고: ' + t.note : '')); });
  if (weak.length) { L.push('', '[지난 수업에서 학생들이 특히 약했던 표현 — 이번 에피소드에서 더 자주, 다른 상황으로 넣어 줘]'); weak.forEach(function (w) { L.push('- ' + w); }); }
  L.push('', '[만들 것]', '- 에피소드 ' + neps + '개. 같은 등장인물 ' + ncast + '명이 이어지는 연속극이야. 2번째부터는 recap 에 지난 줄거리를 한국어 한 줄로 써 줘. 분위기: ' + mood + '.',
    '- 각 에피소드마다 레벨 ' + lvs.join('·') + ' 대본을 모두 만들어 줘. 세 레벨은 줄거리·사건이 같고 말의 난이도만 달라.',
    '  · 레벨 1(기초): 영어 55~90단어, 대사 6~8개, 짧고 쉬운 문장, 쉬운 단어.', '  · 레벨 2(표준): 영어 80~125단어, 대사 8~12개.', '  · 레벨 3(도전): 영어 115~175단어, 대사 10~14개, 줄임말(gonna, wanna 등)과 자연스러운 구어 허용.',
    '- 모든 "익힐 표현"은 각 레벨의 대본에서 서로 다른 상황에서 2번 이상 자연스럽게 나와야 해. 표현의 모양(예: be supposed to)은 그대로 쓰고, 시제·인칭만 바꿔도 돼. 억지로 끼워 넣지 말고 이야기가 재미있어야 해.',
    '- 어휘는 고등학교 1~2학년이 아는 쉬운 단어 위주로. 이야기는 고등학생이 공감할 일상(학교, 친구, 가족, 동아리, 오해와 소동)으로 짧은 반전이나 웃음 포인트를 넣어 줘.',
    '- 대본 첫 문장에는 빈칸이나 번호 같은 표시를 넣지 마.', '- 대사 하나는 한 사람의 말 한 번이야. en 은 소리 내어 읽을 영어 문장만(괄호 지문·효과음 금지). ko 는 자연스러운 우리말 해석.',
    '', '[문제] 각 레벨마다 표현 하나당 ' + qper + '개 정도(유형을 골고루):',
    '- pick: 우리말로 상황을 주고(q) 알맞은 영어 표현을 4개 보기(opts) 중에서 고르게 해. 오답 3개는 비슷하지만 틀린 표현.',
    '- intent: 들은 대사(q 안에 영어 대사를 인용)의 의도·기능을 우리말 보기 4개(opts) 중에서 고르게 해.',
    '- dict: 대본에 나온 문장(en)에서 핵심 표현 부분(blank)을 학생이 듣고 받아 쓰게 해. blank 는 en 안에 그대로 들어 있어야 해. ko 에 우리말 해석을 줘. 다르게 써도 맞는 표현이 있으면 alts 에.',
    '- tf: 진짜/가짜. 방금 들은 이야기에 이 말이 있었는지 묻는 문제야. 표현마다 하나씩, 진짜(대본 문장을 그대로 q 에, real=true)와 가짜(대본 문장에서 한두 단어만 바꾼 문장을 q 에, real=false, 원래 문장은 orig)를 섞어 줘. 가짜는 문법이 틀린 문장이 아니라 그럴듯하지만 대본과 다른 문장이어야 해.',
    '- 보기 정답 위치(a)는 1~4 골고루. a 는 1부터 시작하는 번호야. 각 문제에 why(한국어 한 줄 해설)와 tg(어느 표현의 문제인지 id)를 꼭 넣어 줘.', '',
    '[출력] 설명 없이 아래 모양의 JSON 하나만 출력해. (코드 블록 ``` 도 쓰지 마)', '{', '  "kind": "listen", "title": "시리즈 제목", "series": "한 줄 소개",',
    '  "targets": [ {"id": "위 id 그대로", "text": "표현", "fn": "기능(예: 제안하기)", "ko": "뜻"} ],',
    '  "cast": [ {"id": "c1", "name": "이름", "voice": "f 또는 m 또는 kid"} ],', '  "episodes": [ { "title": "에피소드 제목", "recap": "지난 줄거리(1화는 빈 글)",', '    "levels": { "1": { "turns": [ {"spk": "c1", "en": "...", "ko": "...", "tg": ["표현 id", "…"]} ],',
    '      "qs": [ {"ty": "pick", "tg": "표현 id", "q": "...", "opts": ["","","",""], "a": 2, "why": "..."}, {"ty": "intent", "tg": "표현 id", "q": "...", "opts": ["","","",""], "a": 1, "why": "..."}, {"ty": "dict", "tg": "표현 id", "en": "전체 문장", "blank": "빈칸이 될 부분", "ko": "해석", "alts": [], "why": "..."}, {"ty": "tf", "tg": "표현 id", "q": "화면에 보여 줄 문장", "real": false, "orig": "진짜 문장(real 이 true 면 생략)", "why": "..."} ] },',
    '      "2": {…}, "3": {…} } } ]', '}', '', '※ tg(대사)에는 그 대사에 쓰인 표현 id 를 넣어. 표현이 없는 대사는 빈 목록 [].');
  return { prompt: L.join('\n'), n: ts.length };
};
/* ---------- 학생 ---------- */
function lsRowsOf(cid, sid) { return rows('듣기기록').filter(function (r) { return String(r.cid) === String(cid) && String(r.sid) === String(sid); }); }
function lsMax(cfg, lv) { return lv === 1 ? cfg.p1 : lv === 2 ? cfg.p2 : cfg.p3; }
function lsRecLevel(mine, sets) {
  var by = {}; mine.filter(function (r) { return (Number(r.k) >= 0 && Number(r.k) < 100); }).forEach(function (r) { var key = r.ep + '|' + r.lv, e = by[key] = by[key] || { ep: Number(r.ep), lv: Number(r.lv), n: 0, ok: 0, at: 0 }; e.n++; if (Number(r.ok)) e.ok++; e.at = Math.max(e.at, Number(r.updatedAt) || 0); });
  var last = null; Object.keys(by).forEach(function (k) { var e = by[k], tot = ((sets.episodes[e.ep] || {}).levels[e.lv] || { qs: [] }).qs.length; if (tot && e.n >= tot && (!last || e.at > last.at)) last = e; });
  if (!last) return 2; var acc = last.ok / last.n; return acc >= 0.9 ? Math.min(3, last.lv + 1) : acc < 0.6 ? Math.max(1, last.lv - 1) : last.lv;
}
function lsMyLv(me, set, cfg, mine) { return cfg.auto ? lsRecLevel(mine, set) : 2; }
STUDENT.lsState = function (p) {
  var me = auth(p), u = lsUseOf(me.cid), cfg = lsCfg(); if (!u) return { on: 0 };
  var set = lsLoad(u.sid); if (!set) return { on: 0 };
  var mine = lsRowsOf(me.cid, u.sid).filter(function (r) { return Number(r.no) === Number(me.no); }), rec = lsMyLv(me, set, cfg, mine), eps = [];
  set.episodes.forEach(function (e, i) {
    var lv = {}; Object.keys(e.levels).forEach(function (l) {
      var n = e.levels[l].qs.length, rr = mine.filter(function (r) { return Number(r.ep) === i && Number(r.lv) === Number(l); }), ans = rr.filter(function (r) { return (Number(r.k) >= 0 && Number(r.k) < 100); }), ok = ans.filter(function (r) { return Number(r.ok); }).length, pl = rr.filter(function (r) { return Number(r.k) === -1; })[0];
      lv[l] = { n: n, done: ans.length, ok: ok, plays: pl ? Number(pl.plays) || 0 : 0, max: lsMax(cfg, Number(l)), score: n && ans.length >= n ? Math.round(1000 * ok / n * cfg['c' + l]) : null };
    });
    eps.push({ i: i, title: e.title, recap: e.recap, open: u.open.indexOf(i) >= 0 ? 1 : 0, lv: lv });
  });
  return { on: 1, sid: u.sid, title: set.title, series: set.series, targets: set.targets, cast: set.cast, eps: eps, rec: rec, pick: cfg.pick ? 1 : 0, speed: { 1: cfg.s1, 2: cfg.s2, 3: cfg.s3 }, srv: RUNTIME === 'server' ? 1 : 0 };
};
function lsGate(me, p) {
  var u = lsUseOf(me.cid); if (!u) fail('아직 선생님이 듣기를 열지 않았어요.'); var set = lsLoad(u.sid); if (!set) fail('듣기 자료를 찾을 수 없어요.');
  var ep = Math.floor(Number(p.ep)); if (!(ep >= 0 && ep < set.episodes.length) || u.open.indexOf(ep) < 0) fail('아직 열리지 않은 에피소드예요.');
  var cfg = lsCfg(), lv = Math.floor(Number(p.lv)) || 2, E = set.episodes[ep];
  if (!cfg.pick) lv = lsMyLv(me, set, cfg, lsRowsOf(me.cid, u.sid).filter(function (r) { return Number(r.no) === Number(me.no); }));
  if (!E.levels[lv]) { var f = LS_LV.filter(function (l) { return E.levels[l]; }); lv = f.indexOf(lv + 1) >= 0 ? lv + 1 : f.indexOf(lv - 1) >= 0 ? lv - 1 : f[0]; }
  return { u: u, set: set, ep: ep, E: E, lv: lv, cfg: cfg, L: E.levels[lv] };
}
function lsRow(cid, no, sid, ep, lv, k) {
  return rows('듣기기록').filter(function (r) { return String(r.cid) === String(cid) && Number(r.no) === Number(no) && String(r.sid) === String(sid) && Number(r.ep) === ep && Number(r.lv) === lv && Number(r.k) === k; })[0];
}
/* 레벨 2 '빈칸 듣기': 대사에서 오늘의 표현이 든 자리({i,n})를 알려 줘요 (화면이 그 자리를 빈칸으로 가려요) */
function lsBlankPos(t, targets) {
  var low = String(t.en).toLowerCase();
  for (var a = 0; a < (t.tg || []).length; a++) {
    var tt = (targets || []).filter(function (x) { return x.id === t.tg[a]; })[0]; if (!tt) continue;
    var fr = String(tt.text).split(/~|\.\.\.|…|\bA\b|\bB\b|\bO\b|\bC\b|\(.*?\)/).map(function (x) { return x.replace(/^[\s,.?!]+|[\s,.?!]+$/g, ''); }).filter(function (x) { return x.length >= 2 && /[a-z]/i.test(x); });
    for (var b = 0; b < fr.length; b++) {
      var w = fr[b].split(/\s+/), L, st2;   /* 표현이 그대로 없으면(예: be supposed to → were supposed to) 더 짧은 부분 표현을 찾아요 */
      for (L = w.length; L >= 1; L--) for (st2 = 0; st2 + L <= w.length; st2++) { var ph = w.slice(st2, st2 + L).join(' '); if (L === 1 && ph.length < 5) continue; var i = low.indexOf(ph.toLowerCase()); if (i >= 0) return { i: i, n: ph.length }; }
    }
  }
  return null;
}
function lsMaskDict(q) { var i = lsNormTxt(q.en).indexOf(lsNormTxt(q.blank)); var re = new RegExp(String(q.blank).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); return re.test(q.en) ? q.en.replace(re, '____') : q.en + ' (____)'; }
STUDENT.lsEp = function (p) {
  var me = auth(p), g = lsGate(me, p), mine = lsRowsOf(me.cid, g.u.sid).filter(function (r) { return Number(r.no) === Number(me.no) && Number(r.ep) === g.ep && Number(r.lv) === g.lv; }), by = {}, pl = 0;
  mine.forEach(function (r) { if (Number(r.k) === -1) pl = Number(r.plays) || 0; else by[Number(r.k)] = r; });
  var tgs = {}; g.set.targets.forEach(function (t) { tgs[t.id] = t; });
  var qs = g.L.qs.map(function (q, k) {
    var r = by[k], o = { k: k, ty: q.ty, tg: q.tg, tt: (tgs[q.tg] || {}).text || '', q: q.q };
    if (q.ty === 'dict') { o.en = lsMaskDict(q); o.ko = q.ko; } else if (q.ty === 'tf') o.opts = ['O 진짜', 'X 가짜']; else o.opts = q.opts;
    if (r) { o.done = 1; o.ok = Number(r.ok) ? 1 : 0; o.ans = q.ty === 'dict' ? q.blank : q.ty === 'tf' ? (q.real ? 1 : 2) : q.a; o.why = q.why || ''; if (q.ty === 'tf' && !q.real) o.orig = q.orig; }
    return o;
  });
  var all = qs.length && qs.every(function (q) { return q.done; });
  var turns = g.L.turns.map(function (t) { var o = { spk: t.spk, en: t.en }; var hb = lsBlankPos(t, g.set.targets); if (hb) o.hb = hb; if (all) { o.ko = t.ko; o.tg = t.tg; } return o; });
  return { ep: g.ep, lv: g.lv, title: g.E.title, recap: g.E.recap, cast: g.set.cast, turns: turns, qs: qs, plays: pl, max: lsMax(g.cfg, g.lv), speed: g.cfg['s' + g.lv], finished: all ? 1 : 0, srv: RUNTIME === 'server' ? 1 : 0 };
};
STUDENT.lsPlay = function (p) {
  var me = auth(p), g = lsGate(me, p), hid = isHidNo(me.no), mx = lsMax(g.cfg, g.lv);
  if (RUNTIME !== 'server') return { ok: 1, plays: 0, max: mx };
  var row = lsRow(me.cid, me.no, g.u.sid, g.ep, g.lv, -1) || { cid: String(me.cid), no: Number(me.no), sid: g.u.sid, ep: g.ep, lv: g.lv, k: -1, ty: 'play', tg: '', ok: 0, tries: 0, plays: 0, ms: 0 };
  var n = Number(row.plays) || 0; if (n >= mx && !hid) return { ok: 0, plays: n, max: mx };
  if (!hid) { row.plays = n + 1; row.updatedAt = now(); putRow('듣기기록', row); n++; } return { ok: 1, plays: n, max: mx };
};
STUDENT.lsAnswer = function (p) {
  var me = auth(p), g = lsGate(me, p), k = Math.floor(Number(p.k)), q = g.L.qs[k]; if (!q) fail('없는 문제예요.');
  var hid = isHidNo(me.no), ok = false, ans;
  if (q.ty === 'dict') { var t = lsNormTxt(p.text); ok = !!t && (t === lsNormTxt(q.blank) || (q.alts || []).some(function (a) { return t === lsNormTxt(a); })); ans = q.blank; }
  else if (q.ty === 'tf') { ans = q.real ? 1 : 2; ok = Math.floor(Number(p.pick)) === ans; }
  else { ok = Math.floor(Number(p.pick)) === q.a; ans = q.a; }
  var res = { ok: ok ? 1 : 0, ans: ans, why: q.why || '' }; if (q.ty === 'tf' && !q.real) res.orig = q.orig;
  if (RUNTIME !== 'server' || hid) return res;
  var row = lsRow(me.cid, me.no, g.u.sid, g.ep, g.lv, k); if (row) { res.ok = Number(row.ok) ? 1 : 0; return res; }   /* 한 문제는 한 번만 풀어요 */
  var pr = lsRow(me.cid, me.no, g.u.sid, g.ep, g.lv, -1); if (!pr || !(Number(pr.plays) >= 1)) fail('먼저 이야기를 한 번 들어 보세요.');
  putRow('듣기기록', { cid: String(me.cid), no: Number(me.no), sid: g.u.sid, ep: g.ep, lv: g.lv, k: k, ty: q.ty, tg: q.tg, ok: ok ? 1 : 0, tries: 1, plays: Number(pr.plays) || 0, ms: Math.max(0, Math.min(600000, Math.round(Number(p.ms) || 0))), updatedAt: now() });
  return res;
};
/* ---------- 선생님 현황 ---------- */
TEACHER.lsBoard = function (p) {
  tauth(p); var cid = String(cidOf(p)), c = getClass(cid), u = lsUseOf(cid), cfg = lsCfg();
  var out = { cid: cid, className: c.name, on: 0, stats: { students: 0, started: 0, finished: 0, running: 0, online: 0, avg: null }, lv: { 1: 0, 2: 0, 3: 0 }, weak: [], per: [], roster: [], eps: [], at: now() };
  if (!u) return out; var set = lsLoad(u.sid); if (!set) return out;
  out.on = 1; out.title = set.title; out.sid = u.sid; out.open = u.open; out.eps = set.episodes.map(function (e, i) { return { i: i, title: e.title, open: u.open.indexOf(i) >= 0 ? 1 : 0, levels: Object.keys(e.levels).map(Number) }; });
  var rs = lsRowsOf(cid, u.sid).filter(function (r) { return !isHidNo(r.no); }), byNo = {}, onm = classOnMap(cid), tgs = {};
  rs.forEach(function (r) { (byNo[Number(r.no)] = byNo[Number(r.no)] || []).push(r); });
  set.targets.forEach(function (t) { tgs[t.id] = { id: t.id, text: t.text, fn: t.fn, n: 0, ok: 0 }; });
  rs.forEach(function (r) { if ((Number(r.k) >= 0 && Number(r.k) < 100) && tgs[r.tg]) { tgs[r.tg].n++; if (Number(r.ok)) tgs[r.tg].ok++; } });
  var openEps = u.open.length ? u.open : [], sumAcc = 0, nAcc = 0;
  var scoreMap = lsScoreMap(cid, set, u.sid, cfg), gSum = 0, gN = 0;
  stuRows().filter(function (s) { return String(s.cid) === cid; }).sort(function (a, b) { return Number(a.no) - Number(b.no); }).forEach(function (s) {
    var mine = byNo[Number(s.no)] || [], ans = mine.filter(function (r) { return (Number(r.k) >= 0 && Number(r.k) < 100); }), ok = ans.filter(function (r) { return Number(r.ok); }).length, plays = 0, lvNow = 0, at = 0;
    mine.forEach(function (r) { if (Number(r.k) === -1) plays += Number(r.plays) || 0; if (Number(r.updatedAt) >= at) { at = Number(r.updatedAt); lvNow = Number(r.lv); } });
    var doneEps = 0, runEps = 0; openEps.forEach(function (ei) { var E = set.episodes[ei]; if (!E) return; var best = 0, anyAns = 0; Object.keys(E.levels).forEach(function (l) { var n = E.levels[l].qs.length, a = ans.filter(function (r) { return Number(r.ep) === ei && Number(r.lv) === Number(l); }).length; if (a) anyAns = 1; if (n && a >= n) best = 1; }); if (best) doneEps++; else if (anyAns) runEps++; });
    var gsm = scoreMap[Number(s.no)], o = { no: Number(s.no), nick: String(s.nick), on: onm[Number(s.no)] ? 1 : 0, gs: gsm ? gsm.total : 0, lv: lvNow || 0, n: ans.length, ok: ok, pct: ans.length ? Math.round(ok / ans.length * 100) : null, plays: plays, doneEps: doneEps, st: !ans.length && !plays ? 'none' : (openEps.length && doneEps >= openEps.length ? 'done' : 'run') };
    if (o.gs > 0) { gSum += o.gs; gN++; } out.roster.push(o); out.stats.students++; if (o.st !== 'none') out.stats.started++; if (o.st === 'done') out.stats.finished++; if (o.st === 'run') out.stats.running++; if (lvNow) out.lv[lvNow]++; if (o.pct != null) { sumAcc += o.pct; nAcc++; }
  });
  out.stats.avg = nAcc ? Math.round(sumAcc / nAcc) : null; out.stats.gAvg = gN ? Math.round(gSum / gN) : null; out.stats.online = classOnline(cid).online;
  out.per = Object.keys(tgs).map(function (k) { var e = tgs[k]; return { id: e.id, text: e.text, fn: e.fn, n: e.n, pct: e.n ? Math.round(e.ok / e.n * 100) : null }; });
  out.weak = out.per.filter(function (e) { return e.n >= 1; }).sort(function (a, b) { return a.pct - b.pct || b.n - a.n; }).slice(0, 5);
  return out;
};

/* ---------- 받아쓰기 레이스 · 듣기 점수 · 듣기 랭킹 (종합 랭킹·응모권에는 안 들어가요) ---------- */
var LS_RACE_N = 10;
function lsLev(a, b) { var m = a.length, n = b.length, d = [], i, j; for (j = 0; j <= n; j++) d[j] = j; for (i = 1; i <= m; i++) { var prev = d[0]; d[0] = i; for (j = 1; j <= n; j++) { var t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)); prev = t; } } return d[n]; }
function lsRaceAcc(user, ans) { var u = lsNormTxt(user), a = lsNormTxt(ans); if (!u || !a) return 0; return Math.max(0, 1 - lsLev(u, a) / Math.max(u.length, a.length)); }
function lsRaceRows(cid, no, sid, ep, lv) { return lsRowsOf(cid, sid).filter(function (r) { return Number(r.no) === Number(no) && Number(r.ep) === ep && Number(r.lv) === lv && String(r.ty) === 'race'; }).sort(function (a, b) { return Number(a.k) - Number(b.k); }); }
STUDENT.lsRaceState = function (p) {
  var me = auth(p), g = lsGate(me, p), n = Math.min(LS_RACE_N, g.L.turns.length), done = [];
  lsRaceRows(me.cid, me.no, g.u.sid, g.ep, g.lv).forEach(function (r) { var i = Number(r.k) - 100; if (i >= 0 && i < n) done.push({ i: i, pts: Number(r.sc) || 0, acc: Math.round((Number(r.ok) ? 1 : 0) * 100), ac: Number(r.tries) || 0, ans: g.L.turns[i].en }); });
  return { n: n, done: done };
};
STUDENT.lsRace = function (p) {
  var me = auth(p), g = lsGate(me, p), n = Math.min(LS_RACE_N, g.L.turns.length), i = Math.floor(Number(p.i)); if (!(i >= 0 && i < n)) fail('없는 문장이에요.');
  var hid = isHidNo(me.no), ans = g.L.turns[i].en, rows0 = hid || RUNTIME !== 'server' ? [] : lsRaceRows(me.cid, me.no, g.u.sid, g.ep, g.lv);
  var old = rows0.filter(function (r) { return Number(r.k) === 100 + i; })[0]; if (old) return { acc: Number(old.tries) || 0, pts: Number(old.sc) || 0, speed: 0, bonus: 0, ans: ans, ok: Number(old.ok) ? 1 : 0, again: 1 };
  var acc = lsRaceAcc(p.text, ans), ms = Math.max(0, Math.min(60000, Math.round(Number(p.ms) || 0))), good = acc >= 0.9, streak = 0;
  for (var q = i - 1; q >= 0; q--) { var pr = rows0.filter(function (r) { return Number(r.k) === 100 + q; })[0]; if (pr && Number(pr.ok)) streak++; else break; }
  var speed = acc >= 0.8 ? Math.round(30 * Math.max(0, 1 - ms / 40000)) : 0, bonus = good ? Math.min(30, 5 * streak) : 0, pts = Math.round(100 * acc * acc) + speed + bonus;
  if (RUNTIME === 'server' && !hid) putRow('듣기기록', { cid: String(me.cid), no: Number(me.no), sid: g.u.sid, ep: g.ep, lv: g.lv, k: 100 + i, ty: 'race', tg: '', ok: good ? 1 : 0, tries: Math.round(acc * 100), plays: Math.max(0, Math.min(9, Math.round(Number(p.plays) || 0))), ms: ms, updatedAt: now(), sc: pts });
  return { acc: Math.round(acc * 100), pts: pts, speed: speed, bonus: bonus, ans: ans, ok: good ? 1 : 0 };
};
/* 학생마다 듣기 점수: 에피소드별 최고 문제 점수(정답률×1000×레벨 계수) 합 + 받아쓰기 레이스 점수×계수 합 */
function lsScoreMap(cid, set, sid, cfg) {
  var by = {};
  lsRowsOf(cid, sid).filter(function (r) { return !isHidNo(r.no); }).forEach(function (r) {
    var no = Number(r.no), o = by[no] = by[no] || { q: {}, r: 0, lv: 0, at: 0 }, k = Number(r.k), lv = Number(r.lv), ep = Number(r.ep), at = Number(r.updatedAt) || 0;
    if (at >= o.at) { o.at = at; if (lv) o.lv = lv; }
    if (String(r.ty) === 'race') o.r += (Number(r.sc) || 0) * (cfg['c' + lv] || 1);
    else if (k >= 0 && k < 100) { var key = ep + '|' + lv, e = o.q[key] = o.q[key] || { n: 0, ok: 0, ep: ep, lv: lv }; e.n++; if (Number(r.ok)) e.ok++; }
  });
  Object.keys(by).forEach(function (no) {
    var o = by[no], best = {};
    Object.keys(o.q).forEach(function (key) { var e = o.q[key], tot = (((set.episodes[e.ep] || {}).levels || {})[e.lv] || { qs: [] }).qs.length; if (tot && e.n >= tot) { var sc = Math.round(1000 * e.ok / tot * (cfg['c' + e.lv] || 1)); if (!(best[e.ep] >= sc)) best[e.ep] = sc; } });
    o.qs = 0; Object.keys(best).forEach(function (ep) { o.qs += best[ep]; }); o.total = Math.round(o.qs + o.r);
  });
  return by;
}
STUDENT.lsRank = function (p) {
  var me = auth(p), u = lsUseOf(me.cid); if (!u) return { on: 0, list: [], me: null, n: 0 }; var set = lsLoad(u.sid); if (!set) return { on: 0, list: [], me: null, n: 0 };
  var map = lsScoreMap(me.cid, set, u.sid, lsCfg()), nick = {}; stuRows().forEach(function (s) { if (String(s.cid) === String(me.cid)) nick[Number(s.no)] = String(s.nick); });
  var arr = Object.keys(map).map(function (no) { return { no: Number(no), nick: nick[Number(no)] || '', lv: map[no].lv, score: map[no].total, at: map[no].at }; }).filter(function (x) { return x.score > 0; }).sort(function (a, b) { return b.score - a.score || a.at - b.at; });
  arr.forEach(function (x, i) { x.rank = i + 1; }); var mine = arr.filter(function (x) { return x.no === Number(me.no); })[0] || null;
  return { on: 1, title: set.title, n: arr.length, list: arr.slice(0, 10).map(function (x) { return { rank: x.rank, nick: x.nick, lv: x.lv, score: x.score, me: x.no === Number(me.no) ? 1 : 0 }; }), me: mine ? { rank: mine.rank, score: mine.score, lv: mine.lv } : null };
};


/* ===================== 듣기 방탈출 (교실 서버 전용) =====================
 * 방탈출 지문의 시놉시스(escape.story: 제목·시작·방 5개·탈출/실패)를 그대로 따라가되, 리딩 문제 대신 '듣기'로 푸는 방탈출이에요.
 * 장면(방)마다 짧은 대화를 듣고 자물쇠 문제를 풀어야 다음 장면이 열려요. 자료는 '듣기자료' 탭에 kind:'lsesc' 로 저장해요(듣기 에피소드 자료와 섞이지 않게 목록에서 가려요).
 * 학생 기록은 새 탭 '듣기탈출'(문제마다 한 줄 k=장면*100+문제, 재생 횟수 k=-(장면+1), 시작 k=-100, 끝 k=-101). 99번(테스트 학생)은 기록을 안 남기고 순서도 안 막아요.
 * 틀리면 다시 풀 수 있고(정답은 안 알려 줘요), 처음에 맞히면 1, 한 번 틀리면 0.5, 두 번 이상 0.25 점으로 쳐요. 다시 듣기는 코인을 써요(첫 번째 듣기는 공짜). */
TABS['듣기탈출'] = ['cid', 'no', 'sid', 'k', 'ty', 'ok', 'tries', 'plays', 'ms', 'updatedAt']; LAZY_TABS['듣기탈출'] = 1; SYNC_KEYS['듣기탈출'] = [0, 1, 2, 3];
function lxCfg() { var o = J(String(setting('lx_cfg') || ''), null) || {}; return { coins: Math.round(lsNum(o.coins, 1, 12, 6)), minutes: Math.round(lsNum(o.minutes, 3, 60, 15)) }; }
TEACHER.lxCfgGet = function (p) { tauth(p); return lxCfg(); };
TEACHER.lxCfgSet = function (p) { tauth(p); var v = p.cfg || {}, c = lxCfg(); if (v.coins !== undefined) c.coins = Math.round(lsNum(v.coins, 1, 12, c.coins)); if (v.minutes !== undefined) c.minutes = Math.round(lsNum(v.minutes, 3, 60, c.minutes)); setSetting('lx_cfg', JSON.stringify(c)); return c; };
function lxUseOf(cid) { var o = J(String(setting('lx_' + cid) || ''), null); return o && o.sid ? { sid: String(o.sid) } : null; }
function lxStages() { return ['ox', 'mcq', 'word', 'scramble', 'order']; }
/* 붙여 넣은 JSON 검사: 장면을 '에피소드 1개짜리(레벨 1)'로 바꿔 듣기 검사를 그대로 빌려 써요 */
function lxNormalize(src) {
  var o = typeof src === 'string' ? J(src.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, ''), null) : src;
  if (!o || typeof o !== 'object') return { ok: false, errors: ['JSON 모양이 아니에요. Claude 가 준 글을 통째로 붙여 넣었는지 확인해 주세요.'], warnings: [] };
  var sc = Array.isArray(o.scenes) ? o.scenes.slice(0, 6) : [], story = o.story && typeof o.story === 'object' ? o.story : {};
  var conv = { title: o.title, series: lsStr(story.title, 80), targets: o.targets, cast: o.cast, episodes: sc.map(function (s) { return { title: s && s.title, recap: '', levels: { 1: { turns: s && s.turns, qs: s && s.qs } } }; }) };
  var r = lsNormalize(conv), errors = [], warns = [];
  function fix(m) { return String(m).replace(/에피소드 (\d+) 레벨 1 /g, '장면 $1 ').replace(/에피소드 (\d+) /g, '장면 $1 ').replace('episodes(에피소드)가 없어요.', 'scenes(장면)가 없어요.'); }
  r.errors.forEach(function (m) { errors.push(fix(m)); });
  r.warnings.forEach(function (m) { if (/서로 다른 대사에|문제가 하나도 없어요/.test(m)) return; warns.push(fix(m)); });
  if (sc.length && sc.length < 3) errors.push('장면(scenes)은 3개 이상이어야 해요.');
  if (!lsStr(story.title, 80)) errors.push('story.title(방탈출 제목)이 없어요.');
  var scenes = sc.map(function (s) { return { place: lsStr(s && s.place, 40), intro: lsStr(s && s.intro, 240), unlock: lsStr(s && s.unlock, 240) }; });
  scenes.forEach(function (s, i) { if (!s.intro) errors.push('장면 ' + (i + 1) + '에 intro(시작 상황)가 없어요.'); if (!s.unlock) errors.push('장면 ' + (i + 1) + '에 unlock(문이 열린 뒤 이야기)이 없어요.'); });
  if (r.ok && !errors.length) {   /* 표현마다 전체 이야기에서 2번 이상 들리고 문제가 하나 이상 */
    r.set.targets.forEach(function (t) {
      var n = 0, q = 0; r.set.episodes.forEach(function (e) { var L = e.levels[1]; L.turns.forEach(function (x) { if (x.tg.indexOf(t.id) >= 0) n++; }); L.qs.forEach(function (x) { if (x.tg === t.id) q++; }); });
      if (n < 2) warns.push('"' + t.text + '" 가 전체 이야기에서 ' + n + '번만 표시됐어요 (2번 이상 권장).'); if (!q) warns.push('"' + t.text + '" 문제가 하나도 없어요.');
    });
  }
  if (errors.length) return { ok: false, errors: errors.slice(0, 40), warnings: warns.slice(0, 40) };
  var set = { kind: 'lsesc', title: r.set.title, pid: lsStr(o.pid, 60), story: { title: lsStr(story.title, 80), opening: lsStr(story.opening, 400), win: lsStr(story.win, 300), lose: lsStr(story.lose, 300) }, targets: r.set.targets, cast: r.set.cast, scenes: [] };
  r.set.episodes.forEach(function (e, i) { var L = e.levels[1]; set.scenes.push({ title: e.title, place: scenes[i].place, intro: scenes[i].intro, unlock: scenes[i].unlock, turns: L.turns, qs: L.qs }); });
  var nq = 0; set.scenes.forEach(function (s) { nq += s.qs.length; });
  return { ok: true, errors: [], warnings: warns.slice(0, 40), set: set, stats: { scenes: set.scenes.length, targets: set.targets.length, questions: nq } };
}
TEACHER.lxCheck = function (p) { tauth(p); var r = lxNormalize(String(p.text || '')); return { ok: r.ok, errors: r.errors, warnings: r.warnings, stats: r.stats || null, title: r.set ? r.set.title : '' }; };
TEACHER.lxSave = function (p) {
  tauth(p); var r = lxNormalize(String(p.text || '')); if (!r.ok) fail('검사에서 고칠 곳이 있어요. 먼저 "검사"를 눌러 확인해 주세요.');
  var txt = JSON.stringify(r.set); if (txt.length > CHUNK * 3) fail('대본이 너무 길어요. 장면이나 문제를 줄여 주세요.');
  var id = 'lx' + now().toString(36), title = String(p.title || '').trim().slice(0, 60) || r.set.title;
  putRow('듣기자료', { id: id, title: title, createdAt: now(), j1: txt.slice(0, CHUNK), j2: txt.slice(CHUNK, CHUNK * 2), j3: txt.slice(CHUNK * 2, CHUNK * 3) });
  return { id: id, title: title, warnings: r.warnings };
};
/* 시놉시스를 가져올 수 있는 지문(방탈출 이야기가 있는 지문)과 그 지문의 배운 표현 */
TEACHER.lxSources = function (p) {
  tauth(p); var ex = TEACHER.lsExprList(p).passages, by = {}; ex.forEach(function (x) { by[x.pid] = x; }); var out = [];
  passageList().filter(function (x) { return x.kind === 'passage'; }).forEach(function (x) {
    var pass = null; try { pass = loadPassage(x.id); } catch (e) {} if (!pass || !pass.escape || !pass.escape.story || !pass.escape.story.title) return;
    var S0 = pass.escape.story, st = S0.stages || {};
    out.push({ pid: x.id, num: x.num, label: x.label, story: { title: S0.title, opening: S0.opening, win: S0.win, lose: S0.lose, stages: lxStages().map(function (k) { return { k: k, name: (st[k] || {}).name || '', intro: (st[k] || {}).intro || '', unlock: (st[k] || {}).unlock || '' }; }) }, items: by[x.id] ? by[x.id].items : [] });
  });
  return { passages: out };
};
TEACHER.lxPrompt = function (p) {
  tauth(p); var src = TEACHER.lxSources(p).passages.filter(function (x) { return x.pid === String(p.pid); })[0]; if (!src) fail('방탈출 이야기가 있는 지문을 골라 주세요.');
  var ts = (Array.isArray(p.targets) ? p.targets : []).slice(0, 12).map(function (t, i) { return { id: lsStr(t.id, 60) || ('t' + (i + 1)), text: lsStr(t.text, 90), fn: lsStr(t.fn, 40), note: lsStr(t.note, 140) }; }).filter(function (t) { return t.text; });
  if (!ts.length) fail('익힐 표현을 하나 이상 골라 주세요.');
  var qper = Math.round(lsNum(p.qper, 1, 3, 2)), ncast = Math.round(lsNum(p.cast, 2, 4, 3)), S0 = src.story, st = S0.stages, L = [];
  L.push('너는 한국 고등학생을 위한 영어 듣기 방탈출 시나리오 작가야. 아래 "방탈출 시놉시스"의 이야기와 방(장면) 순서를 그대로 따라가면서, 학생이 귀로 듣고 자물쇠 문제를 풀어 다음 방으로 나아가는 영어 대화 장면을 만들어 줘. 영어 대사는 새로 써야 해(지문을 그대로 베끼지 마).', '');
  L.push('[방탈출 시놉시스]', '- 제목: ' + S0.title, '- 시작: ' + S0.opening, '- 탈출 성공: ' + S0.win, '- 실패: ' + S0.lose);
  st.forEach(function (s, i) { L.push('- 방 ' + (i + 1) + ' [' + s.name + '] 상황: ' + s.intro + ' / 열리는 순간: ' + s.unlock); });
  L.push('', '[익힐 표현·기능]'); ts.forEach(function (t) { L.push('- id=' + t.id + ' | ' + t.text + (t.fn ? ' (기능: ' + t.fn + ')' : '') + (t.note ? ' | 참고: ' + t.note : '')); });
  L.push('', '[만들 것]',
    '- 장면은 정확히 ' + st.length + '개. 방 1~' + st.length + ' 순서대로 한 장면씩이야. 같은 등장인물 ' + ncast + '명(탈출하는 학생들과 이야기에 어울리는 인물)이 이어서 나와.',
    '- 한 장면 = 영어 대사 6~10개(영어 45~100단어). 대화 속에서 사건이 진행되고, 문제를 풀어야 알 수 있는 단서(숫자·장소·사람·이유 등)가 한두 개 들어 있어야 해. 마지막 장면은 탈출 성공(또는 시놉시스의 결말)으로 끝나.',
    '- 모든 "익힐 표현"은 전체 이야기에서 서로 다른 대사로 2번 이상 자연스럽게 나와야 해. 한 장면에 몰아넣지 말고 장면마다 골고루 나눠. 표현의 모양은 그대로 쓰고 시제·인칭만 바꿔도 돼. 억지로 끼워 넣지 마.',
    '- 어휘는 고등학교 1~2학년이 아는 쉬운 단어 위주. 대본 첫 문장에는 빈칸이나 번호 같은 표시를 넣지 마. en 은 소리 내어 읽을 영어 문장만(괄호 지문·효과음 금지). ko 는 자연스러운 우리말 해석.',
    '- 장면마다 한국어 intro(듣기 전에 보여 줄 상황 한두 문장)와 unlock(문제를 다 풀어 문이 열린 뒤 이어지는 이야기 한두 문장)을 써 줘. 시놉시스의 방 이름·분위기를 살려.',
    '', '[문제] 장면마다 ' + qper + '개(전체 ' + (qper * st.length) + '개). 모든 문제는 그 장면의 대화를 듣고 풀 수 있어야 해. 표현마다 최소 1문제가 있게 장면에 나눠 줘.',
    '- pick: 우리말로 상황을 주고(q) 알맞은 영어 표현을 4개 보기(opts) 중에서 고르게 해. 오답 3개는 비슷하지만 틀린 표현.',
    '- intent: 들은 대사(q 안에 영어 대사를 인용)의 의도·기능이나 그 장면에서 알아낸 단서를 우리말 보기 4개(opts)에서 고르게 해.',
    '- dict: 대본에 나온 문장(en)에서 핵심 표현 부분(blank)을 학생이 듣고 받아 쓰게 해. blank 는 en 안에 그대로 들어 있어야 해. ko 에 우리말 해석을 줘. 다르게 써도 맞는 표현이 있으면 alts 에.',
    '- tf: 진짜/가짜. 방금 들은 말이 대본에 있었는지 묻는 문제. 진짜(대본 문장 그대로 q, real=true)와 가짜(한두 단어만 바꾼 문장 q, real=false, 원래 문장은 orig)를 섞어 줘. 가짜는 문법이 틀린 문장이 아니라 그럴듯하지만 대본과 다른 문장이어야 해.',
    '- 보기 정답 위치(a)는 1~4 골고루(1부터 시작). 각 문제에 why(한국어 한 줄 해설)와 tg(어느 표현의 문제인지 id)를 꼭 넣어 줘. 한 장면의 문제 유형은 서로 다르게.',
    '', '[출력] 설명 없이 아래 모양의 JSON 하나만 출력해. (코드 블록 ``` 도 쓰지 마)', '{', '  "kind": "lsesc", "title": "듣기 방탈출 제목", "pid": "' + src.pid + '",',
    '  "story": { "title": "' + S0.title.replace(/"/g, '\\"') + '", "opening": "시작 이야기(한국어 2~3문장)", "win": "탈출 성공 한 줄", "lose": "실패 한 줄" },',
    '  "targets": [ {"id": "위 id 그대로", "text": "표현", "fn": "기능", "ko": "뜻"} ],', '  "cast": [ {"id": "c1", "name": "이름", "voice": "f 또는 m 또는 kid"} ],',
    '  "scenes": [ { "title": "방 이름", "place": "장소 한 단어", "intro": "듣기 전 상황(한국어)", "unlock": "문이 열린 뒤 이야기(한국어)",', '    "turns": [ {"spk": "c1", "en": "...", "ko": "...", "tg": ["표현 id"]} ],',
    '    "qs": [ {"ty": "pick", "tg": "표현 id", "q": "...", "opts": ["","","",""], "a": 2, "why": "..."}, {"ty": "intent", "tg": "표현 id", "q": "...", "opts": ["","","",""], "a": 1, "why": "..."}, {"ty": "dict", "tg": "표현 id", "en": "전체 문장", "blank": "빈칸이 될 부분", "ko": "해석", "alts": [], "why": "..."}, {"ty": "tf", "tg": "표현 id", "q": "화면에 보여 줄 문장", "real": false, "orig": "진짜 문장(real 이 true 면 생략)", "why": "..."} ] } ]', '}', '', '※ tg(대사)에는 그 대사에 쓰인 표현 id 를 넣어. 표현이 없는 대사는 빈 목록 [].');
  return { prompt: L.join('\n'), n: ts.length, scenes: st.length };
};
TEACHER.lxList = function (p) {
  tauth(p); var cid = String(cidOf(p)), use = lxUseOf(cid), sets = [];
  lsSets().forEach(function (x) { var o = lsLoad(x.id); if (!o || o.kind !== 'lsesc') return; sets.push({ id: x.id, title: x.title, createdAt: x.createdAt, scenes: o.scenes.map(function (s) { return s.title; }), targets: o.targets.map(function (t) { return t.text; }) }); });
  return { cid: cid, use: use, cfg: lxCfg(), sets: sets };
};
TEACHER.lxGet = function (p) { tauth(p); var o = lsLoad(String(p.id)); if (!o || o.kind !== 'lsesc') fail('듣기 방탈출 자료를 찾을 수 없어요.'); return o; };
TEACHER.lxUse = function (p) {
  tauth(p); var cid = String(cidOf(p)); getClass(cid);
  if (!p.sid) { setSetting('lx_' + cid, ''); return { cid: cid, use: null }; }
  var o = lsLoad(String(p.sid)); if (!o || o.kind !== 'lsesc') fail('듣기 방탈출 자료를 찾을 수 없어요.');
  setSetting('lx_' + cid, JSON.stringify({ sid: String(p.sid) })); return { cid: cid, use: { sid: String(p.sid) } };
};
TEACHER.lxDelete = function (p) {
  tauth(p); var id = String(p.id), o = lsLoad(id); if (!o || o.kind !== 'lsesc') fail('듣기 방탈출 자료를 찾을 수 없어요.');
  classes().forEach(function (c) { var u = lxUseOf(c.id); if (u && u.sid === id) fail('"' + c.name + '"에서 쓰고 있어요. 먼저 그 반에서 해제해 주세요.'); });
  delWhere('듣기자료', function (r) { return String(r.id) === id; }); delWhere('듣기탈출', function (r) { return String(r.sid) === id; }); cbDel('ls:' + id); return { ok: 1 };
};
/* ---------- 학생 ---------- */
function lxRowsOf(cid, sid) { return rows('듣기탈출').filter(function (r) { return String(r.cid) === String(cid) && String(r.sid) === String(sid); }); }
function lxPut(me, sid, k, o) { var row = { cid: String(me.cid), no: Number(me.no), sid: sid, k: k, ty: '', ok: 0, tries: 0, plays: 0, ms: 0, updatedAt: now() }; Object.keys(o).forEach(function (x) { row[x] = o[x]; }); putRow('듣기탈출', row); }
/* 한 학생의 진행: 문제마다 정리 */
function lxMine(rowsAll, no, set, cfg) {
  var m = { q: {}, plays: {}, start: 0, end: null, endMs: 0, coinsUsed: 0, wrong: 0, solved: 0, total: 0, cur: 0, credit: 0, scene: [] };
  rowsAll.forEach(function (r) {
    if (Number(r.no) !== Number(no)) return; var k = Number(r.k);
    if (k >= 0) m.q[k] = r; else if (k <= -1 && k >= -50) { m.plays[-k - 1] = Number(r.plays) || 0; } else if (k === -100) m.start = Number(r.ms) || Number(r.updatedAt) || 0; else if (k === -101) { m.end = Number(r.updatedAt) || 0; m.endMs = Number(r.ms) || 0; }
  });
  Object.keys(m.plays).forEach(function (i) { m.coinsUsed += Math.max(0, m.plays[i] - 1); });
  var cur = -1;
  set.scenes.forEach(function (s, si) {
    var sv = 0; s.qs.forEach(function (q, qi) { m.total++; var r = m.q[si * 100 + qi]; if (r) m.wrong += Number(r.tries) || 0; if (r && Number(r.ok)) { sv++; m.solved++; var t = Number(r.tries) || 0; m.credit += t === 0 ? 1 : t === 1 ? 0.5 : 0.25; } });
    m.scene.push({ solved: sv, n: s.qs.length, done: sv >= s.qs.length }); if (cur < 0 && sv < s.qs.length) cur = si;
  });
  m.cur = cur < 0 ? set.scenes.length : cur; m.done = cur < 0; m.coinsLeft = Math.max(0, cfg.coins - m.coinsUsed);
  var acc = m.total ? m.credit / m.total : 0, el = m.endMs || 0;
  m.score = m.done ? Math.round(700 * acc + 150 * m.coinsLeft / cfg.coins + 150 * Math.max(0, 1 - el / (cfg.minutes * 60000))) : 0;
  return m;
}
function lxGate(me, p) {
  if (RUNTIME !== 'server') fail('듣기 방탈출은 교실 서버에서만 할 수 있어요.');
  var u = lxUseOf(me.cid); if (!u) fail('아직 선생님이 듣기 방탈출을 열지 않았어요.'); var set = lsLoad(u.sid); if (!set || set.kind !== 'lsesc') fail('듣기 방탈출 자료를 찾을 수 없어요.');
  var cfg = lxCfg(), hid = isHidNo(me.no), all = hid ? [] : lxRowsOf(me.cid, u.sid), mine = lxMine(all, me.no, set, cfg), g = { u: u, set: set, cfg: cfg, hid: hid, all: all, mine: mine };
  if (p && p.i !== undefined) { var i = Math.floor(Number(p.i)); if (!(i >= 0 && i < set.scenes.length)) fail('없는 장면이에요.'); if (!hid && i > mine.cur) fail('앞 장면의 자물쇠를 먼저 풀어야 해요.'); g.i = i; g.S = set.scenes[i]; }
  return g;
}
STUDENT.lxState = function (p) {
  var me = auth(p), u = lxUseOf(me.cid); if (!u || RUNTIME !== 'server') return { on: 0 }; var set = lsLoad(u.sid); if (!set || set.kind !== 'lsesc') return { on: 0 };
  var g = lxGate(me, null), m = g.mine, cfg = g.cfg;
  return { on: 1, hid: g.hid ? 1 : 0, title: set.title, story: set.story, n: set.scenes.length, scenes: set.scenes.map(function (s, i) { return { title: s.title, place: s.place, done: m.scene[i].done ? 1 : 0, solved: m.scene[i].solved, qn: m.scene[i].n }; }), cur: m.cur, done: m.done ? 1 : 0, coins: cfg.coins, coinsLeft: m.coinsLeft, minutes: cfg.minutes, started: m.start ? 1 : 0, elapsed: m.end ? m.endMs : (m.start ? Math.max(0, now() - m.start) : 0), score: m.done ? m.score : null, wrong: m.wrong, targets: set.targets };
};
function lxMaskDict(q) { return lsMaskDict(q); }
STUDENT.lxScene = function (p) {
  var me = auth(p), g = lxGate(me, p), m = g.mine, S0 = g.S, i = g.i, tgs = {}; g.set.targets.forEach(function (t) { tgs[t.id] = t; });
  if (!g.hid && !m.start) { lxPut(me, g.u.sid, -100, { ty: 'start', ms: now() }); m.start = now(); }
  var qs = S0.qs.map(function (q, k) {
    var r = m.q[i * 100 + k], o = { k: k, ty: q.ty, tg: q.tg, tt: (tgs[q.tg] || {}).text || '', q: q.q };
    if (q.ty === 'dict') { o.en = lxMaskDict(q); o.ko = q.ko; } else if (q.ty === 'tf') o.opts = ['O 진짜', 'X 가짜']; else o.opts = q.opts;
    if (r && Number(r.ok)) { o.done = 1; o.ok = 1; o.ans = q.ty === 'dict' ? q.blank : q.ty === 'tf' ? (q.real ? 1 : 2) : q.a; o.why = q.why || ''; if (q.ty === 'tf' && !q.real) o.orig = q.orig; }
    if (r) o.tries = Number(r.tries) || 0; return o;
  });
  var fin = qs.every(function (q) { return q.done; }), turns = S0.turns.map(function (t) { var o = { spk: t.spk, en: t.en }; if (fin) { o.ko = t.ko; o.tg = t.tg; } return o; });
  return { i: i, n: g.set.scenes.length, title: S0.title, place: S0.place, intro: S0.intro, cast: g.set.cast, turns: turns, qs: qs, plays: m.plays[i] || 0, coins: g.cfg.coins, coinsLeft: m.coinsLeft, finished: fin ? 1 : 0, unlock: fin ? S0.unlock : '', last: i === g.set.scenes.length - 1 ? 1 : 0, targets: g.set.targets, elapsed: m.end ? m.endMs : (m.start ? Math.max(0, now() - m.start) : 0), speed: 1 };
};
STUDENT.lxPlay = function (p) {
  var me = auth(p), g = lxGate(me, p), m = g.mine, n = m.plays[g.i] || 0;
  if (g.hid) return { ok: 1, plays: n + 1, coinsLeft: g.cfg.coins };
  if (n >= 1 && m.coinsLeft <= 0) return { ok: 0, plays: n, coinsLeft: 0 };
  lxPut(me, g.u.sid, -(g.i + 1), { ty: 'play', plays: n + 1 }); var used = m.coinsUsed + (n >= 1 ? 1 : 0);
  return { ok: 1, plays: n + 1, coinsLeft: Math.max(0, g.cfg.coins - used) };
};
STUDENT.lxAnswer = function (p) {
  var me = auth(p), g = lxGate(me, p), m = g.mine, k = Math.floor(Number(p.k)), q = g.S.qs[k]; if (!q) fail('없는 문제예요.');
  var ok = false, ans;
  if (q.ty === 'dict') { var t = lsNormTxt(p.text); ok = !!t && (t === lsNormTxt(q.blank) || (q.alts || []).some(function (a) { return t === lsNormTxt(a); })); ans = q.blank; }
  else if (q.ty === 'tf') { ans = q.real ? 1 : 2; ok = Math.floor(Number(p.pick)) === ans; } else { ans = q.a; ok = Math.floor(Number(p.pick)) === q.a; }
  var key = g.i * 100 + k, old = m.q[key];
  if (old && Number(old.ok)) { var r0 = { ok: 1, again: 1, ans: ans, why: q.why || '' }; if (q.ty === 'tf' && !q.real) r0.orig = q.orig; return r0; }
  if (!g.hid && !(m.plays[g.i] >= 1)) fail('먼저 이야기를 한 번 들어 보세요.');
  var tries = (old ? Number(old.tries) || 0 : 0), res = { ok: ok ? 1 : 0 };
  if (!ok) { res.tries = tries + 1; if (!g.hid) lxPut(me, g.u.sid, key, { ty: q.ty, ok: 0, tries: tries + 1 }); return res; }
  res.ans = ans; res.why = q.why || ''; if (q.ty === 'tf' && !q.real) res.orig = q.orig;
  if (g.hid) { res.unlock = g.S.unlock; return res; }
  lxPut(me, g.u.sid, key, { ty: q.ty, ok: 1, tries: tries, ms: Math.max(0, Math.min(600000, Math.round(Number(p.ms) || 0))) });
  var m2 = lxMine(lxRowsOf(me.cid, g.u.sid), me.no, g.set, g.cfg);
  if (m2.scene[g.i].done) { res.sceneDone = 1; res.unlock = g.S.unlock; }
  if (m2.done) {
    var el = Math.max(0, now() - (m2.start || now())); lxPut(me, g.u.sid, -101, { ty: 'end', ms: el }); m2 = lxMine(lxRowsOf(me.cid, g.u.sid), me.no, g.set, g.cfg);
    res.final = { score: m2.score, elapsed: m2.endMs, wrong: m2.wrong, coinsLeft: m2.coinsLeft, coins: g.cfg.coins, win: g.set.story.win || '' };
  }
  return res;
};
function lxScores(cid, set, sid, cfg) {
  var all = lxRowsOf(cid, sid).filter(function (r) { return !isHidNo(r.no); }), nos = {}, out = {}; all.forEach(function (r) { nos[Number(r.no)] = 1; });
  Object.keys(nos).forEach(function (no) { out[no] = lxMine(all, Number(no), set, cfg); }); return out;
}
STUDENT.lxRank = function (p) {
  var me = auth(p), u = lxUseOf(me.cid); if (!u || RUNTIME !== 'server') return { on: 0, list: [], me: null, n: 0 }; var set = lsLoad(u.sid); if (!set || set.kind !== 'lsesc') return { on: 0, list: [], me: null, n: 0 };
  var cfg = lxCfg(), map = lxScores(me.cid, set, u.sid, cfg), nick = {}; stuRows().forEach(function (s) { if (String(s.cid) === String(me.cid)) nick[Number(s.no)] = String(s.nick); });
  var arr = Object.keys(map).filter(function (no) { return map[no].done; }).map(function (no) { return { no: Number(no), nick: nick[Number(no)] || '', score: map[no].score, ms: map[no].endMs, wrong: map[no].wrong }; }).sort(function (a, b) { return b.score - a.score || a.ms - b.ms; });
  arr.forEach(function (x, i) { x.rank = i + 1; }); var mine = arr.filter(function (x) { return x.no === Number(me.no); })[0] || null;
  return { on: 1, title: set.title, n: arr.length, list: arr.slice(0, 10).map(function (x) { return { rank: x.rank, nick: x.nick, score: x.score, ms: x.ms, me: x.no === Number(me.no) ? 1 : 0 }; }), me: mine ? { rank: mine.rank, score: mine.score, ms: mine.ms } : null };
};
/* ---------- 선생님 현황 ---------- */
TEACHER.lxBoard = function (p) {
  tauth(p); var cid = String(cidOf(p)), c = getClass(cid), u = lxUseOf(cid), cfg = lxCfg();
  var out = { cid: cid, className: c.name, on: 0, stats: { students: 0, started: 0, finished: 0, online: 0, avg: null, avgMs: null }, scenes: [], hard: [], roster: [], at: now() };
  if (RUNTIME !== 'server' || !u) return out; var set = lsLoad(u.sid); if (!set || set.kind !== 'lsesc') return out;
  out.on = 1; out.title = set.title; out.sid = u.sid; var map = lxScores(cid, set, u.sid, cfg), onm = classOnMap(cid), all = lxRowsOf(cid, u.sid).filter(function (r) { return !isHidNo(r.no); });
  var sumS = 0, nS = 0, sumMs = 0, nMs = 0;
  out.scenes = set.scenes.map(function (s, i) { return { i: i, title: s.title, place: s.place, reached: 0, done: 0, wrong: 0 }; });
  var hard = {};
  stuRows().filter(function (s) { return String(s.cid) === cid; }).sort(function (a, b) { return Number(a.no) - Number(b.no); }).forEach(function (s) {
    var m = map[Number(s.no)], o = { no: Number(s.no), nick: String(s.nick), on: onm[Number(s.no)] ? 1 : 0, cur: m ? m.cur : 0, solved: m ? m.solved : 0, total: m ? m.total : set.scenes.reduce(function (a, x) { return a + x.qs.length; }, 0), wrong: m ? m.wrong : 0, coinsUsed: m ? m.coinsUsed : 0, score: m && m.done ? m.score : 0, ms: m && m.done ? m.endMs : 0, st: !m ? 'none' : m.done ? 'done' : 'run' };
    out.roster.push(o); out.stats.students++; if (m) out.stats.started++; if (m && m.done) { out.stats.finished++; sumS += m.score; nS++; sumMs += m.endMs; nMs++; }
    if (m) m.scene.forEach(function (sc, i) { if (sc.solved || m.plays[i] || i <= m.cur) out.scenes[i].reached++; if (sc.done) out.scenes[i].done++; });
  });
  all.forEach(function (r) { var k = Number(r.k); if (k < 0) return; var si = Math.floor(k / 100), qi = k % 100, w = Number(r.tries) || 0; if (!w || !set.scenes[si]) return; out.scenes[si].wrong += w; var key = k, q = set.scenes[si].qs[qi]; if (!q) return; var h0 = hard[key] = hard[key] || { scene: si, k: qi, label: String(q.q || q.en || '').slice(0, 60), tt: '', wrong: 0, stu: {} }; h0.wrong += w; h0.stu[r.no] = 1; });
  set.targets.forEach(function () {}); out.hard = Object.keys(hard).map(function (k) { var x = hard[k]; var q = set.scenes[x.scene].qs[x.k], t = set.targets.filter(function (y) { return y.id === q.tg; })[0]; return { scene: x.scene, k: x.k, ty: q.ty, label: x.label, tt: t ? t.text : '', wrong: x.wrong, students: Object.keys(x.stu).length }; }).sort(function (a, b) { return b.wrong - a.wrong; }).slice(0, 5);
  out.stats.avg = nS ? Math.round(sumS / nS) : null; out.stats.avgMs = nMs ? Math.round(sumMs / nMs) : null; out.stats.online = classOnline(cid).online; return out;
};


/* ======================================================================
   자율학습 (자율모드, 교실 서버 전용)
   반마다 '모드'가 있어요: free 자율 · base 기본 · lecture 강의 (설정 칸 cm_<반>).
   - 자율모드: 학생주도로 고정되고, 학생이 선생님이 열어 둔 지문(설정 칸 ss_<반>.pids + 오늘 진도)에서 스스로 골라 공부해요.
     학생 요청마다 'pv'(고른 지문)를 실어 보내면 서버가 그 요청 동안만 반의 진도를 그 지문으로 바꿔 처리해요(getClass가 SS_ACT를 봐요).
     그래서 단어·지문·퀴즈·기록이 모두 '그 학생이 고른 지문' 기준으로 쌓이고, 기존 기능은 고치지 않아도 돼요.
   - 강의모드: 교사주도 + 강의식으로 고정. 기본모드: 지금처럼 셋 중에서 자유롭게.
   - 자율학습 점수는 종합 랭킹·응모권에 따로 넣지 않아요(기록 탭이 지문마다 쌓일 뿐).
   기록: 새 탭 '자율선택'(고른 순서) + 기존 체류기록(지문별 머문 시간)·시험 기록들(지문별) */
TABS['자율선택'] = ['cid', 'no', 'pid', 'at', 'prev', 'day', 'cls']; LAZY_TABS['자율선택'] = 1; SYNC_KEYS['자율선택'] = [0, 1, 3];
var SS_SKIP = /^s\.(teamPick|lobby|esc|bt|game|live|hl|rw)/;
var SS_ACT = null;      /* 지금 처리 중인 학생 요청이 반의 진도 대신 쓰는 지문: { cid, pid, old } */
var CM_MODES = { free: 1, base: 1, lecture: 1 };
function classModeOf(cid) { var m = String(setting('cm_' + cid) || 'base'); return CM_MODES[m] ? m : 'base'; }
function ssOn(cid) { return RUNTIME === 'server' && classModeOf(cid) === 'free'; }
function ssCfg(cid) {
  var o = J(String(setting('ss_' + cid) || ''), null) || {};
  return { pids: (o.pids || []).map(String), unl: o.unl === 0 ? 0 : 1, ans: o.ans === 0 ? 0 : 1, block: o.block === 0 ? 0 : 1, rec: o.rec === 0 ? 0 : 1, goal: Math.max(0, Math.min(20, Math.round(Number(o.goal)) || 0)), show: o.show === 0 ? 0 : 1 };
}
function ssMeta() { var m = {}; passageList().forEach(function (x) { m[x.id] = x; }); return m; }
function ssShort(x) { return x ? String(x.num || x.title || '') : ''; }
/* 학생이 고를 수 있는 지문: 선생님이 열어 준 것 + 오늘 진도(종류마다) */
function ssOpenPids(cid) {
  cid = String(cid); var cfg = ssCfg(cid), set = {}, real = SS_ACT && SS_ACT.cid === cid ? SS_ACT.old : String(getClass(cid).activePid || ''), kp = kpRaw(cid);
  cfg.pids.forEach(function (x) { set[x] = 1; }); PASS_KINDS.forEach(function (k) { if (kp[k]) set[String(kp[k])] = 1; }); if (real) set[real] = 1;
  return passageList().map(function (x) { return x.id; }).filter(function (id) { return set[id]; });
}
function ssLastPid(cid, no) {
  var k = 'ssl:' + cid + ':' + Number(no), v = cget(k); if (v) return String(v);
  var last = null; rows('자율선택').forEach(function (r) { if (String(r.cid) === String(cid) && Number(r.no) === Number(no) && (!last || Number(r.at) > Number(last.at))) last = r; });
  if (last) { cput(k, String(last.pid), 43200); return String(last.pid); } return '';
}
/* 학생 요청 처리 직전: 자율모드면 학생이 고른 지문으로 잠깐 바꿔요 */
function ssEnter(p) {
  if (RUNTIME !== 'server' || !p || !p.token) return null;
  var au; try { au = auth(p); } catch (e) { return null; }
  var cid = String(au.cid); if (classModeOf(cid) !== 'free') return null;
  var old; try { old = String(getClass(cid).activePid || ''); } catch (e2) { return null; }
  var want = String(p.pv || '') || ssLastPid(cid, au.no);
  if (!want || ssOpenPids(cid).indexOf(want) < 0) return null;
  SS_ACT = { cid: cid, pid: want, old: old }; return SS_ACT;
}
function ssLeave(r) { if (r) SS_ACT = null; }

/* 반 한 곳의 시험·활동 기록을 한 번에 모아 두고(자율학습 현황이 학생×지문을 한꺼번에 셀 때) 도장을 계산해요 */
function ssCtx(cid) { var o = {}, c = String(cid); ['단어퀴즈', '지문테스트', '구문기록', '흐름기록', '퀴즈완료'].forEach(function (t) { o[t] = rows(t).filter(function (r) { return String(r.cid) === c; }); }); return o; }
function ssStamps(ctx, cid, no, pass) {
  var pid = String(pass._id), n = Number(no), same = function (r) { return Number(r.no) === n && String(r.pid) === pid; };
  if (pass.kind === 'vocab') { var wd = (ctx['단어퀴즈'] || []).filter(function (r) { return same(r) && (r.state === 'done' || r.state === 'closed'); }).length; return { done: wd > 0 ? 1 : 0, total: 1, need: 1 }; }
  var mine = function (tab) { return (ctx[tab] || []).filter(same); };
  var fr = (ctx['흐름기록'] || []).filter(same)[0], g = gateCalc({ cid: cid, no: n }, pass, mine, fr);
  return { done: g.items.filter(function (it) { return it.done; }).length, total: g.items.length, need: g.need || g.items.length };
}
STUDENT.ssState = function (p) {
  var me = auth(p), cid = String(me.cid); if (!ssOn(cid)) return { on: 0 };
  var cfg = ssCfg(cid), open = ssOpenPids(cid), meta = ssMeta(), ctx = ssCtx(cid), cur = String(getClass(cid).activePid || ''), real = SS_ACT ? SS_ACT.old : cur, picks = {}, list = [], today = gameDay(), goalDone = 0;
  rows('자율선택').forEach(function (r) { if (String(r.cid) === cid && Number(r.no) === Number(me.no)) { var q = picks[r.pid] = picks[r.pid] || { n: 0, at: 0 }; q.n++; if (Number(r.at) > q.at) q.at = Number(r.at); } });
  open.forEach(function (id) {
    var pass = loadPassage(id), m = meta[id]; if (!pass || !m) return; pass._id = pass._id || id;
    var sp = ssStamps(ctx, cid, me.no, pass), full = sp.total > 0 && sp.done >= sp.need;
    if (full) goalDone++;
    list.push({ id: id, num: String(m.num || ''), title: m.title, label: m.label, kind: m.kind, done: sp.done, total: sp.total, full: full, last: (picks[id] || {}).at || 0, today: id === real });
  });
  /* 추천: 하다 만 지문(마지막으로 한 것 먼저) → 안 해 본 지문 순서 */
  var rec = '';
  if (cfg.rec) {
    var started = list.filter(function (x) { return !x.full && x.total > 0 && x.done > 0; }).sort(function (a, b) { return b.last - a.last; });
    var fresh = list.filter(function (x) { return !x.full && x.done === 0; });
    rec = started.length ? started[0].id : (fresh.length ? fresh[0].id : '');
  }
  return { on: 1, cur: cur, real: real, list: list, rec: rec, goal: cfg.goal, goalDone: goalDone, block: cfg.block, show: cfg.show, unl: cfg.unl, ans: cfg.ans, today: today };
};
STUDENT.ssPick = function (p) {
  var me = auth(p), cid = String(me.cid); if (!ssOn(cid)) fail('지금은 자율모드가 아니에요. 선생님이 정한 지문으로 공부해요.');
  var pid = String(p.pid || ''); if (ssOpenPids(cid).indexOf(pid) < 0) fail('지금은 열려 있지 않은 지문이에요.');
  var prev = ssLastPid(cid, me.no) || (SS_ACT ? SS_ACT.old : ''); if (prev === pid && SS_ACT && SS_ACT.pid === pid) return { ok: 1, same: 1, pid: pid };
  if (!isHidNo(me.no)) putRow('자율선택', { cid: cid, no: Number(me.no), pid: pid, at: now(), prev: prev, day: gameDay(), cls: SS_ACT ? SS_ACT.old : String(getClass(cid).activePid || '') });
  cput('ssl:' + cid + ':' + Number(me.no), pid, 43200);
  return { ok: 1, pid: pid };
};

TEACHER.classMode = function (p) {
  tauth(p); var cid = cidOf(p), m = String(p.cm || 'base'); if (!CM_MODES[m]) fail('알 수 없는 모드예요.');
  if (m === 'free' && RUNTIME !== 'server') fail('자율모드는 교실 서버에서만 쓸 수 있어요.');
  var prev = classModeOf(cid); setSetting('cm_' + cid, m);
  var r = liveRec(cid);
  if (m === 'free') { setSetting('lv_' + cid, 'off'); r.phase = 'explain'; r.until = 0; r.ex = 0; }
  else if (m === 'lecture') { setSetting('lv_' + cid, 'lock'); r.ex = 1; }
  else if (prev === 'lecture') r.ex = 0;
  r.seq = Math.max((Number(r.seq) || 0) + 1, now()); liveCast(cid); return TEACHER.state(p);
};
TEACHER.ssGet = function (p) {
  tauth(p); var cid = cidOf(p), cfg = ssCfg(cid), cur = String(getClass(cid).activePid || '');
  cfg.score = String(setting('ssScore')) === '1' ? 1 : 0;
  return { cid: cid, cm: classModeOf(cid), server: RUNTIME === 'server' ? 1 : 0, cfg: cfg, cur: cur, open: ssOpenPids(cid),
    passages: passageList().map(function (x) { return { id: x.id, num: x.num, title: x.title, label: x.label, kind: x.kind, sel: cfg.pids.indexOf(x.id) >= 0 }; }) };
};
TEACHER.ssSet = function (p) {
  tauth(p); var cid = cidOf(p), o = ssCfg(cid), meta = ssMeta();
  if (Array.isArray(p.pids)) { var seen = {}; o.pids = p.pids.map(String).filter(function (x) { if (!meta[x] || seen[x]) return false; seen[x] = 1; return true; }).slice(0, 80); }
  if (p.block !== undefined) o.block = Number(p.block) ? 1 : 0;
  if (p.rec !== undefined) o.rec = Number(p.rec) ? 1 : 0;
  if (p.show !== undefined) o.show = Number(p.show) ? 1 : 0;
  if (p.unl !== undefined) o.unl = Number(p.unl) ? 1 : 0;
  if (p.ans !== undefined) o.ans = Number(p.ans) ? 1 : 0;
  if (p.goal !== undefined) o.goal = Math.max(0, Math.min(20, Math.round(Number(p.goal)) || 0));
  if (p.score !== undefined) { setSetting('ssScore', Number(p.score) ? '1' : '0'); cdel('ov'); }
  setSetting('ss_' + cid, JSON.stringify(o)); cdel('sss:' + cid); return TEACHER.ssGet(p);
};
/* 도장 요약(번호별·지문별)을 15초 동안 기억해요 (관제탑·현황이 4초마다 불러도 가볍게) */
function ssStampSummary(cid) {
  var k = 'sss:' + cid, hit = cget(k); if (hit) return hit;
  var ctx = ssCtx(cid), open = ssOpenPids(cid), by = {}, tot = {};
  open.forEach(function (id) { var pass = loadPassage(id); if (!pass) return; pass._id = pass._id || id;
    stuRows().forEach(function (s) { if (String(s.cid) !== String(cid)) return; var sp = ssStamps(ctx, cid, s.no, pass); var o = by[s.no] = by[s.no] || {}; o[id] = sp; }); });
  var out = { by: by }; cput(k, out, 15); return out;
}
/* 학습 패턴 이름: 자율학습 기록으로 만든 한 줄 */
var SS_TYPES = { none: '자율학습 안 함', hop: '자주 갈아타는 형', start: '시작만 하는 형', steady: '꾸준한 탐구형', hard: '약점 도전형', normal: '무난한 형' };
function ssPattern(x) {
  /* x: { n: 지문 고른 횟수, kinds: 고른 지문 수, mins: 자율학습 분, done: 도장을 받은 지문 수, hard: 반 완료율이 낮은 지문에서 도장 받음 } */
  if (x.mins < 3 && x.n === 0) return 'none';
  if (x.n >= 5 || (x.kinds >= 4 && x.mins / Math.max(1, x.kinds) < 3)) return 'hop';
  if (x.kinds >= 2 && x.done === 0 && x.mins >= 5) return 'start';
  if (x.hard) return 'hard';
  if (x.done >= 1 && x.mins >= 10) return 'steady';
  return 'normal';
}
TEACHER.ssBoard = function (p) {
  tauth(p); var cid = cidOf(p), t = now(), on = ssOn(cid), open = ssOpenPids(cid), meta = ssMeta(), RM = dwMerged(cid), sm = on ? ssStampSummary(cid) : { by: {} }, today = gameDay();
  var studs = stuRows().filter(function (s) { return String(s.cid) === String(cid); }).sort(function (a, b) { return Number(a.no) - Number(b.no); });
  var picks = {}; rows('자율선택').forEach(function (r) { if (String(r.cid) === String(cid)) (picks[Number(r.no)] = picks[Number(r.no)] || []).push(r); });
  var cfg = ssCfg(cid), passages = open.map(function (id) { var m = meta[id] || {}; return { id: id, short: ssShort(m), title: m.title || '', label: m.label || '', kind: m.kind || '', now: 0, today: 0, done: 0, acts: {} }; }), pi = {};
  passages.forEach(function (x) { pi[x.id] = x; });
  var rowsOut = [], onN = 0, hopN = 0;
  /* 반 완료율(지문마다) — '약점 도전형' 판단에 써요 */
  var rate = {}; open.forEach(function (id) { var d = 0, n = 0; studs.forEach(function (s) { var sp = (sm.by[s.no] || {})[id]; if (sp && sp.total) { n++; if (sp.done >= sp.need) d++; } }); rate[id] = n ? d / n : 1; });
  studs.forEach(function (s) {
    var no = Number(s.no), r = RM[no], conn = 'never', pk = picks[no] || [], tk = pk.filter(function (x) { return String(x.day) === today; }), ids = {}, i;
    if (r) { conn = !r.at ? 'left' : (t - r.at >= DW_OFF_MS ? 'off' : 'on'); }
    var stDone = 0, stTot = 0, doneN = 0, hard = 0, bySt = sm.by[no] || {};
    open.forEach(function (id) { var sp = bySt[id]; if (!sp || !sp.total) return; stDone += sp.done; stTot += sp.total; if (sp.done >= sp.need) { doneN++; if (rate[id] < 0.3) hard = 1; } if (sp.done > 0) pi[id].today++; if (sp.done >= sp.need) pi[id].done++; });
    tk.forEach(function (x) { ids[x.pid] = 1; });
    var mins = r ? Math.round(Object.keys(r.pids || {}).reduce(function (a, k) { return a + (open.indexOf(k) >= 0 ? r.pids[k] : 0); }, 0) / 60) : 0;
    var o = { no: no, nick: String(s.nick || ''), conn: conn, k: r ? r.k : -1, pid: r && r.pid ? r.pid : '', act: r && r.act ? r.act : '', short: r && r.pid ? ssShort(meta[r.pid]) : '', done: stDone, total: stTot, full: doneN, n: tk.length, mins: mins, age: r && r.at ? Math.round((t - r.at) / 1000) : 0 };
    if (conn === 'on') { onN++; if (pi[o.pid]) { pi[o.pid].now++; var kn = DW_NAMES[r.k] || ''; pi[o.pid].acts[kn] = (pi[o.pid].acts[kn] || 0) + 1; } }
    o.type = ssPattern({ n: tk.length, kinds: Object.keys(ids).length, mins: mins, done: doneN, hard: hard });
    if (tk.length >= 5) hopN++;
    rowsOut.push(o);
  });
  return { cid: cid, on: on, cm: classModeOf(cid), now: t, goal: cfg.goal, passages: passages, rows: rowsOut, onN: onN, total: studs.length, hop: hopN, types: SS_TYPES };
};

/* 관제탑 자율모드 덧붙임: 지문별 인원 + 학생마다 도장·지문 이름 + '지문을 자주 바꿔요' 알림 대상 */
function ssWatchInfo(cid, list) {
  var open = ssOpenPids(cid), meta = ssMeta(), sm = ssStampSummary(cid), tiles = {}, today = gameDay(), cnt = {};
  open.forEach(function (id) { tiles[id] = { id: id, short: ssShort(meta[id]), n: 0, ks: {} }; });
  rows('자율선택').forEach(function (r) { if (String(r.cid) === String(cid) && String(r.day) === today) cnt[Number(r.no)] = (cnt[Number(r.no)] || 0) + 1; });
  var hop = [];
  list.forEach(function (o) {
    var b = sm.by[o.no] || {}, d = 0, t = 0; open.forEach(function (id) { var sp = b[id]; if (sp && sp.total) { d += sp.done; t += sp.total; } });
    o.sd = d; o.st = t; o.pl = o.pid ? ssShort(meta[o.pid]) : ''; o.sw = cnt[o.no] || 0;
    if (o.conn === 'on' && tiles[o.pid]) { tiles[o.pid].n++; var kn = DW_NAMES[o.k] || ''; tiles[o.pid].ks[kn] = (tiles[o.pid].ks[kn] || 0) + 1; }
    if (o.sw >= 5 && d === 0 && o.conn === 'on') hop.push({ no: o.no, nick: o.nick, n: o.sw });
  });
  return { tiles: open.map(function (id) { return tiles[id]; }), hop: hop };
}

/* ---------- 자율학습 ↔ 수업 리포트 · 학생 프로필 ----------
 * 리포트를 만들 때(미리보기·마무리) 학생마다 이 수업 동안의 자율학습 기록(지문 고른 횟수·머문 시간·도장)을 붙이고, 수업 때 모습과 한 줄로 견줘요.
 * 마무리하면 m.ss 로 저장돼서 프로필의 '자기주도성'(여러 수업의 자율학습 패턴)이 돼요. 8가지 유형 판정(rpType)에는 섞지 않아요. */
function ssAttach(rep, cid, win) {
  if (RUNTIME !== 'server') return;
  var picks = {}, any = 0, free = classModeOf(cid) === 'free';
  rows('자율선택').forEach(function (r) { if (String(r.cid) === String(cid) && Number(r.at) >= win.start && Number(r.at) <= win.end + 60000) { (picks[Number(r.no)] = picks[Number(r.no)] || []).push(r); any++; } });
  if (!free && !any) return;
  var RM = dwMerged(cid), sm = ssStampSummary(cid), open = ssOpenPids(cid), rate = {};
  open.forEach(function (id) { var d = 0, n = 0; Object.keys(sm.by).forEach(function (no) { var sp = sm.by[no][id]; if (sp && sp.total) { n++; if (sp.done >= sp.need) d++; } }); rate[id] = n ? d / n : 1; });
  var counts = {}, joined = 0;
  rep.students.forEach(function (s) {
    var pk = picks[s.no] || [], r = RM[s.no], ids = {}, mins = 0, done = 0, total = 0, hard = 0, bySt = sm.by[s.no] || {};
    pk.forEach(function (x) { ids[x.pid] = 1; });
    if (r) open.forEach(function (id) { mins += (r.pids && r.pids[id]) || 0; }); mins = Math.round(mins / 60);
    open.forEach(function (id) { var sp = bySt[id]; if (!sp || !sp.total) return; total += sp.total; done += sp.done; if (sp.done >= sp.need && rate[id] < 0.3) hard = 1; });
    var full = open.filter(function (id) { var sp = bySt[id]; return sp && sp.total && sp.done >= sp.need; }).length;
    var ty = ssPattern({ n: pk.length, kinds: Object.keys(ids).length, mins: mins, done: full, hard: hard });
    var ss = { has: ty === 'none' && !pk.length ? 0 : 1, type: ty, name: SS_TYPES[ty], n: pk.length, kinds: Object.keys(ids).length, mins: mins, done: done, total: total, full: full };
    ss.cmp = ss.has ? rpSsCmp(s.type, ss) : '';
    s.ss = ss; if (s.m) s.m.ss = { has: ss.has, type: ty, n: ss.n, kinds: ss.kinds, mins: mins, done: done, full: full };
    if (ss.has) { joined++; counts[ty] = (counts[ty] || 0) + 1; }
  });
  rep.cls.ss = { on: free ? 1 : 0, joined: joined, types: counts, names: SS_TYPES };
}
function rpSsCmp(ty, ss) {
  var t = ss.type;
  if (t === 'steady') return (ty === 'quiettop') ? '수업에서는 조용하지만 자율학습에서는 스스로 꾸준히 해요. 혼자 할 때 더 편한 학생일 수 있어요.'
    : (ty === 'sloppy' || ty === 'click' || ty === 'help') ? '수업 때는 약했지만 자율학습에서는 꾸준히 해요. 자기 속도로 할 때 더 잘하는 학생일 수 있어요.' : '수업에서도 자율학습에서도 꾸준해요.';
  if (t === 'hop') return (ty === 'sloppy' || ty === 'click') ? '수업과 자율학습 모두 훑고 넘어가는 경향이 있어요. 한 지문을 끝까지 해 보는 목표를 같이 정해 보세요.' : '자율학습에서 지문을 자주 바꿔요. 어려워서 피하는지, 흥미를 찾는 중인지 물어봐 주세요.';
  if (t === 'start') return '여러 지문을 시작만 하고 도장을 못 받았어요. 한 지문을 끝까지 해 보도록 안내해 주세요.';
  if (t === 'hard') return '반 친구들이 잘 안 하는 어려운 지문에서 도장을 받았어요. 도전한 점을 칭찬해 주세요.';
  if (t === 'none') return ty === 'steady' ? '수업은 성실하지만 자율학습은 아직 하지 않았어요.' : '';
  return '';
}
/* 프로필: 수업 요약에 남은 자율학습 기록으로 만든 '자기주도성' (여러 수업) */
function pfSelf(series) {
  var a = (series || []).filter(function (m) { return m && m.ss && m.ss.has; });
  if (!a.length) return null;
  var cnt = {}, mins = 0, done = 0; a.forEach(function (m) { cnt[m.ss.type] = (cnt[m.ss.type] || 0) + 1; mins += Number(m.ss.mins) || 0; done += Number(m.ss.done) || 0; });
  var top = Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x]; })[0];
  return { n: a.length, type: top, name: SS_TYPES[top], mins: Math.round(mins / a.length), done: Math.round(done / a.length * 10) / 10, sure: a.length >= 3 ? 1 : 0 };
}

/* 자율학습으로 본 시험 기록: 학생이 '오늘 진도가 아닌 지문'을 스스로 골라 공부한 (반·번호·지문)은 설정 ssScore 가 꺼져 있으면(기본) 응모권·종합 랭킹 계산에서 빼요 */
function ssExclude() {
  var m = {}; if (RUNTIME !== 'server') return m; var on = String(setting('ssScore')) === '1';
  /* 무제한 도전 기록이 있는 (반·번호·지문): 반영을 끄면 통째로 빼고, 켜면 '첫 번째 도전'만 점수에 넣어요 */
  var runs = ssRunMap(); Object.keys(runs).forEach(function (k) { if (!runs[k].runs) return; var a = k.split(':'); m[a[0] + ':' + a[1] + ':' + a[3]] = on ? 'first' : 1; });
  if (!on) rows('자율선택').forEach(function (r) { if (String(r.pid) !== String(r.cls || '')) m[String(r.cid) + ':' + Number(r.no) + ':' + String(r.pid)] = 1; });
  return m;
}
function ssSkipRow(x, r) { return x === 1 || (x === 'first' && Number(r.attempt) !== 1); }

/* ---------- 자율모드: 무제한 도전 + 끝난 뒤 정답 보기 ----------
 * 자율모드(옵션 unl)에서는 단어테스트·지문테스트·문제 풀기의 도전 횟수 제한이 없어요. 새 탭 '자율시험'에 (반·번호·종류 wq|pt|qz·지문·도전 번호)마다
 * 'run'(자율모드에서 시작한 도전) · 'runA'(정답을 본 뒤에 시작한 도전) · 'ans'(정답 보기를 누름)를 남겨요.
 * 자율모드로 본 (종류·지문)은 최고 점수가 대표 점수예요. 정답은 학생이 '정답 보기'를 눌러야(옵션 ans) 서버가 보내 줘요. */
TABS['자율시험'] = ['cid', 'no', 'kind', 'pid', 'attempt', 'ev', 'at']; LAZY_TABS['자율시험'] = 1; SYNC_KEYS['자율시험'] = [0, 1, 2, 3, 4, 5];
function ssFree(cid) { return RUNTIME === 'server' && ssOn(cid) && !!ssCfg(cid).unl; }
function ssAns(cid) { return RUNTIME === 'server' && ssOn(cid) && !!ssCfg(cid).ans; }
function ssRunMap() {
  var m = cget('ssr'); if (m) return m; m = {};
  rows('자율시험').forEach(function (r) {
    var k = r.cid + ':' + Number(r.no) + ':' + r.kind + ':' + r.pid, o = m[k] = m[k] || { runs: 0, ans: 0, ad: {}, aft: {} }, at = Number(r.attempt);
    if (r.ev === 'ans') { o.ans = Math.max(o.ans, Number(r.at) || 1); o.ad[at] = 1; } else { o.runs++; if (r.ev === 'runA') o.aft[at] = 1; }
  });
  cput('ssr', m, 20); return m;
}
function ssRunKey(cid, no, kind, pid) { return String(cid) + ':' + Number(no) + ':' + kind + ':' + String(pid); }
function ssHasRun(cid, no, kind, pid) { if (RUNTIME !== 'server') return false; var o = ssRunMap()[ssRunKey(cid, no, kind, pid)]; return !!(o && o.runs); }
function ssBestOf(d) { var b = 0; d.forEach(function (r) { b = Math.max(b, Number(r.score) || 0); }); return b; }
function ssLog(me, kind, pid, attempt, ev) {
  if (isHidNo(me.no)) return;
  putRow('자율시험', { cid: String(me.cid), no: Number(me.no), kind: kind, pid: String(pid), attempt: Number(attempt) || 0, ev: ev, at: now() }); cdel('ssr'); cdel('ov');
}
function ssStartLog(me, kind, pid, attempt) { var o = ssRunMap()[ssRunKey(me.cid, me.no, kind, pid)]; ssLog(me, kind, pid, attempt, o && o.ans ? 'runA' : 'run'); }
/* '정답 보기'를 눌렀어요: 자율모드이고 옵션이 켜져 있을 때만, 그 도전 한 번에 대해 기록해요 */
function ssAnsMark(me, kind, pid, attempt) {
  if (!ssAns(me.cid)) return; var o = ssRunMap()[ssRunKey(me.cid, me.no, kind, pid)];
  if (o && o.ad && o.ad[attempt]) return; ssLog(me, kind, pid, attempt, 'ans');
  if (isHidNo(me.no)) { var k = 'ssa:' + me.cid + ':' + me.no + ':' + kind + ':' + pid + ':' + attempt; cput(k, 1, 3600); }
}
/* 이 도전의 정답을 볼 수 있나(학생이 정답 보기를 눌렀고 옵션이 켜져 있어요) */
function ssRevNow(me, kind, pid, attempt) {
  if (!ssAns(me.cid)) return false; if (isHidNo(me.no)) return !!cget('ssa:' + me.cid + ':' + me.no + ':' + kind + ':' + pid + ':' + attempt);
  var o = ssRunMap()[ssRunKey(me.cid, me.no, kind, pid)]; return !!(o && o.ad && o.ad[Number(attempt)]);
}
/* 교사 현황: 끝난 도전마다 '정답을 본 뒤에 본 것'인지 */
function ssAftOf(cid, no, kind, pid, done) { var o = ssRunMap()[ssRunKey(cid, no, kind, pid)]; return done.map(function (r) { return o && o.aft && o.aft[Number(r.attempt)] ? 1 : 0; }); }
function wqResultOf(ctx, fin) { var o = wqResultOf0(ctx, fin); o.unl = ssFree(ctx.me.cid) ? 1 : 0; if (o.unl) o.max = 0; var rev = o.revealed || (ssRevNow(ctx.me, 'wq', ctx.pass._id, fin.attempt)); if (!o.revealed && rev) { o.revealed = 1; o.wrong = o.wrong.map(function (x, i) { var w = fin.log.filter(function (y) { return !y.ok; })[i]; if (w) x.a = w.a; return x; }); } o.canAns = !rev && ssAns(ctx.me.cid) && o.wrong.length ? 1 : 0; return o; }
function ptResultOf(ctx, fin) { var o = ptResultOf0(ctx, fin); o.unl = ssFree(ctx.me.cid) ? 1 : 0; if (o.unl) o.max = 0; o.canAns = !o.revealed && ssAns(ctx.me.cid) && o.wrong.length ? 1 : 0; return o; }
(function () {
  var f1 = STUDENT.wqState; STUDENT.wqState = function (p) { var o = f1(p), me = auth(p); o.unl = ssFree(me.cid) ? 1 : 0; o.ans = ssAns(me.cid) ? 1 : 0; return o; };
  var f2 = STUDENT.ptState; STUDENT.ptState = function (p) { var o = f2(p), me = auth(p); o.unl = ssFree(me.cid) ? 1 : 0; o.ans = ssAns(me.cid) ? 1 : 0; return o; };
})();
