import { createEngine } from './engine.js';
import { EX, MUS, MUS_EN, ROLE, WEEKS, PLAN, POOL, ROUTINES, CONDS, SWAPS, FOCUS, GROUPS } from './exercises.js';
import * as P from './progression.js';
import * as A from './account.js';
import * as N from './native.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const KEY = 'workout-app-v1';
let S; try { S = JSON.parse(localStorage.getItem(KEY)) || P.newState(); } catch (e) { S = P.newState(); }
S.cond = S.cond || {}; S.rt = S.rt || {};
const save = () => { S.updatedAt = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } A.changed(); };
if (!S.gripV2) { if (S.grip) delete S.grip.chest; S.gripV2 = 1; save(); }   // 체스트 프레스 기본 = 가로 손잡이
const today = () => window.__today || P.ymd(Date.now());

let eng = null, bootP = null, cur = 'squat', screen = 'today';
const boot = () => bootP || (bootP = createEngine().then(e => { eng = e; eng.onFrame = onFrame; eng.onPick = k => { sel = k; selG = null; renderGrp(); renderSel(); }; return e; }));

/* ---------- 공통 ---------- */
const week = () => P.weekOf(S, today());
const W = () => WEEKS[week() - 1];
const cond = () => S.cond[today()];
const plus = () => !!(S.plus || {})[today()];   // 쌩쌩해요: 기본 3세트, 강도 높이기 → 4세트
const setsOf = id => EX[id].track !== 'weight' ? (EX[id].sets || 1) : cond() === 'fresh' ? 3 + (plus() ? 1 : 0) : Math.max(1, W().sets - (cond() === 'normal' ? 1 : 0));
const recOpt = () => ({ noUp: cond() === 'normal' });
const todayHist = id => S.ex[id] && S.ex[id].hist.find(h => h.d === today());
const doneCount = id => { const h = todayHist(id); return h ? h.checks.filter(Boolean).length : 0; };
const isDone = id => doneCount(id) >= setsOf(id);
const OLD_RT = { squat: 'fullA', hinge: 'fullB' };   // 예전 기록 호환
function focusToday() { return (S.fPick && S.fPick[today()]) || S.focusPref || 'full'; }
function nextOf(f) {   // 같은 초점에서 지난번에 A를 했으면 B, 아니면 A
  const past = Object.keys(S.rt).filter(d => d < today()).sort().map(d => OLD_RT[S.rt[d]] || S.rt[d]).filter(k => ROUTINES[k] && ROUTINES[k].f === f);
  const l = past[past.length - 1]; return l === f + 'A' ? f + 'B' : f + 'A';
}
function routineToday() { const c = cond(); if (c === 'tired') return 'easy'; const f = focusToday(), pk = S.rtPick && S.rtPick[today()]; return pk && ROUTINES[pk] && ROUTINES[pk].f === f ? pk : nextOf(f); }
const thisWeek = () => S.days.filter(d => { const g = P.daysBetween(d, today()); return g >= 0 && g < 7; }).length;

function header() {
  $('#weekPill').textContent = `${week()}주차 · ${W().title}`;
  $('#memo').textContent = W().memo;
}

/* ---------- 오늘 ---------- */
function renderToday() {
  header();
  const c = cond();
  $('#conds').innerHTML = Object.entries(CONDS).map(([k, v]) => `<button class="cond ${k === c ? 'on' : ''}" data-c="${k}"><span class="em">${v.em}</span><b>${v.t}</b><span class="lv">${'★'.repeat(v.lv)}<i>${'★'.repeat(3 - v.lv)}</i></span><small>${v.lvT}</small></button>`).join('');
  $$('#conds .cond').forEach(b => b.onclick = () => { S.cond[today()] = b.dataset.c; save(); renderToday(); });
  if (!c) { $('#rtBar').innerHTML = ''; $('#list').innerHTML = '<div class="pick">컨디션을 고르면 오늘 할 운동을 골라 드려요.</div>'; $('#todayLead').textContent = '그날 몸 상태에 맞춰 운동해요'; $('#finishBtn').style.display = 'none'; return; }
  $('#finishBtn').style.display = '';
  const rk = routineToday(), R = ROUTINES[rk], C = CONDS[c], f = focusToday();
  $('#todayLead').textContent = rk === 'easy' ? '가볍게 걷고 풀어 주는 날 · 약 35분' : (c === 'normal' ? FOCUS[f].name + ' · 한 세트씩 덜어서 · 약 35분' : FOCUS[f].lead);
  const alt = rk === f + 'A' ? f + 'B' : f + 'A';
  $('#rtBar').innerHTML = (rk !== 'easy' ? `<div class="focus">${Object.entries(FOCUS).map(([k, v]) => `<button data-f="${k}" class="${k === f ? 'on' : ''}">${v.name}</button>`).join('')}</div>` : '') +
    `<div class="rt"><div class="t"><span style="color:var(--gold)">${'★'.repeat(C.lv)}</span>${R.name}<span class="wk">이번 주 ${thisWeek()}/3회</span></div><p>${R.focus} · ${C.d}</p>` +
    (rk !== 'easy' ? `<div class="sw2"><button id="altBtn">↻ 다른 구성으로 바꾸기</button><button id="mapBtn">부위별로 고르기 →</button></div>` : '') + '</div>';
  $$('#rtBar .focus button').forEach(b => b.onclick = () => { S.fPick = S.fPick || {}; S.fPick[today()] = b.dataset.f; S.focusPref = b.dataset.f; save(); renderToday(); });
  if ($('#altBtn')) $('#altBtn').onclick = () => { S.rtPick = S.rtPick || {}; S.rtPick[today()] = alt; save(); renderToday(); };
  if ($('#mapBtn')) $('#mapBtn').onclick = () => show('map');
  $('#list').innerHTML = R.items.map((row, i) => exRow(row, i)).join('') + (R.extra && c === 'fresh' ? `<div class="xtra"><b>＋ 여유 있으면 (선택)</b><span>안 해도 오늘 운동은 완료돼요</span></div>` + R.extra.map((k, i) => exRow([k], R.items.length + i)).join('') : '');
  bindEx($('#list'));
}
function exRow([k, meta, mus], i) {
  const e = EX[k];
  if (e) {
    const prim = Object.entries(e.roles(e.conc || (e.quad ? 'cat' : 'up'))).filter(([, r]) => r === 'R' || r === 'T').map(([m]) => m);
    const h = todayHist(k), dn = doneCount(k), ss = setsOf(k);
    const rx = e.track === 'weight' ? `${ss} × ${(h && h.reps) || (S.ex[k] && S.ex[k].reps) || 10}${(S.ex[k] && S.ex[k].w != null) ? ' · ' + S.ex[k].w + 'kg' : ''}` : `${ss}세트 × ${e.reps}`;
    return `<button class="ex" data-ex="${k}"><span class="num ${dn >= ss ? 'done' : ''}">${dn >= ss ? '✓' : i + 1}</span><span><div class="nm">${e.name}</div><div class="meta">${rx} · ${prim.map(m => `<span><i class="dot"></i>${MUS[m]}</span>`).join(' ')}${dn && dn < ss ? ` · <b style="color:var(--green)">${dn}/${ss}세트</b>` : ''}</div></span><span class="go">${e.guide ? '타이머' : '3D 동작'}</span></button>`;
  }
  return `<div class="ex soon"><span class="num">${i + 1}</span><span><div class="nm">${k}</div><div class="meta">${meta ? meta + ' · ' : ''}${(mus || []).map(m => `<span><i class="dot" style="background:var(--mute)"></i>${MUS[m]}</span>`).join(' ')}</div></span><span class="go soon">곧 추가</span></div>`;
}
function bindEx(root) { root.querySelectorAll('.ex[data-ex]').forEach(b => b.onclick = () => openEx(b.dataset.ex)); }
$('#finishBtn').onclick = () => openSheet();

/* ---------- 화면 전환 ---------- */
function show(s, noWarp) {
  if (s !== 'detail') stopGuide();
  if (s === 'lib' && !noWarp && screen !== 'lib' && screen !== 'read' && !matchMedia('(prefers-reduced-motion: reduce)').matches) { warp(() => show('lib', true)); return; }
  $('.phone').classList.toggle('night', s === 'lib' || s === 'read');
  $('.phone').classList.toggle('arrive', s === 'lib' && !!noWarp);
  screen = s;
  $$('.scr').forEach(x => x.classList.toggle('on', x.id === 's-' + s));
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.s === (s === 'read' ? 'lib' : s)));
  if (s === 'lib') renderShelf();
  if (s === 'today') renderToday();
  if (s === 'map') boot().then(e => { $('#mapView .loading')?.remove(); e.mount($('#mapView'), 'map'); setRot($('#mapView'), false); e.setView($('#mapView .chip.on').dataset.mv); const G = GROUPS.find(x => x.k === selG); if (G && !sel) e.setSel(G.mus); }); if (s === 'map') renderGrp();
  if (s === 'detail' && !EX[cur].guide) boot().then(e => { $('#exView .loading')?.remove(); e.mount($('#exView'), 'ex'); setRot($('#exView'), false); if (e.S.ex !== cur || e.S.mode !== 'ex' || !e.__seen) { e.setEx(cur); e.setView(EX[cur].view || 'side'); e.__seen = true; } if ((S.grip || {})[cur]) e.setGrip(S.grip[cur]); e.setMistake(false); $('#mBtn').classList.remove('on'); $('#mcue').classList.remove('on'); syncChips(); });
  if (s === 'log') renderLog();
  renderSetbar();
  window.scrollTo(0, 0);
}
$$('#tabs button').forEach(b => b.onclick = () => show(b.dataset.s));
$('#backBtn').onclick = () => show('today');
/* ---------- 첫 화면: 처음 한 번만 보여 주고, 다음부터는 바로 시작 ---------- */
const INTRO = 'workout-intro-seen';
const startApp = () => { $('#cover').classList.add('hide'); try { localStorage.setItem(INTRO, '1'); } catch (e) { } boot(); };
$('#open').onclick = startApp;
try { if (localStorage.getItem(INTRO)) { $('#cover').classList.add('hide'); boot(); } } catch (e) { }

/* ---------- 계정: 구글·카카오로 시작하기, 기록 클라우드 저장 ---------- */
const PROV = {
  google: { t: 'Google로 시작하기', ic: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>' },
  kakao: { t: '카카오로 시작하기', ic: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#000" d="M12 3.2C6.6 3.2 2.2 6.6 2.2 10.9c0 2.8 1.9 5.2 4.6 6.6l-.9 3.4c-.1.3.3.6.6.4l4-2.7c.5.1 1 .1 1.5.1 5.4 0 9.8-3.4 9.8-7.8S17.4 3.2 12 3.2z"/></svg>' },
  apple: { t: 'Apple로 시작하기', ic: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z"/></svg>' }
};
const loginBtns = () => A.CFG.providers.map(p => `<button class="sso ${p}" data-p="${p}">${PROV[p].ic}<span>${PROV[p].t}</span></button>`).join('');
const bindLogin = root => root.querySelectorAll('.sso').forEach(b => b.onclick = async () => {
  try { localStorage.setItem(INTRO, '1'); } catch (e) { }
  b.disabled = true; try { await A.signIn(b.dataset.p); } catch (e) { b.disabled = false; toast('로그인을 시작하지 못했어요. 잠시 뒤 다시 눌러 주세요.'); }
});
document.addEventListener('click', e => {   // 앱에서는 개인정보처리방침을 앱 안 창으로 열기
  const a = e.target.closest && e.target.closest('a.pp'); if (!a || !N.isNative) return;
  e.preventDefault(); N.openUrl('https://juno-studi-o.github.io/workout/privacy.html');
});
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
if (A.enabled()) {
  $('#coverLogin').innerHTML = loginBtns(); bindLogin($('#coverLogin'));
  $('#open').className = 'skipLogin'; $('#open').textContent = '로그인 없이 둘러보기';
}
function setState(d) { for (const k of Object.keys(S)) delete S[k]; Object.assign(S, d); S.cond = S.cond || {}; S.rt = S.rt || {}; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } show(screen); }
const provName = u => ({ google: 'Google', kakao: '카카오', apple: 'Apple' })[(u.app_metadata || {}).provider] || '';
function renderAccount() {
  const box = $('#acct'); if (!box) return;
  if (!A.enabled()) { box.hidden = true; return; }
  box.hidden = false; const u = A.me();
  if (!u) { box.innerHTML = `<b class="at">기록을 안전하게 보관하세요</b><p class="as">로그인하면 기록이 저장돼서, 휴대폰을 바꿔도 이어서 할 수 있어요.</p><div class="ssos">${loginBtns()}</div><a class="pp" href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a>`; bindLogin(box); return; }
  const m = u.user_metadata || {}, nm = m.full_name || m.name || m.nickname || m.user_name || (u.email || '').split('@')[0] || '회원';
  const si = A.syncInfo(), st = si.status === 'syncing' ? '저장하는 중…' : si.status === 'error' ? '저장이 잠시 안 됐어요. 연결되면 다시 저장해요.' : '기록이 저장돼 있어요';
  box.innerHTML = `<div class="arow"><span class="av">${(nm[0] || '?').toUpperCase()}</span><div><b class="at">${nm}님</b><p class="as">${provName(u)} 계정 · ${st}</p></div></div><div class="aact"><button id="aOut">로그아웃</button><button id="aDel" class="del">회원 탈퇴</button></div><a class="pp" href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a>`;
  $('#aOut').onclick = async () => { await A.signOut(); toast('로그아웃했어요. 이 휴대폰의 기록은 그대로 남아 있어요.'); };
  $('#aDel').onclick = () => {
    $('#sheetIn').innerHTML = `<h3>정말 탈퇴할까요?</h3><p class="s">서버에 저장된 계정과 운동 기록이 모두 지워지고 되돌릴 수 없어요. 이 휴대폰에 남은 기록도 함께 지워요.</p><button class="btn dark" id="dYes" style="background:#b3261e">탈퇴하기</button><button class="btn ghost" id="sx" style="margin-top:8px">취소</button>`;
    $('#sheet').classList.add('on'); $('#sx').onclick = closeSheet;
    $('#dYes').onclick = async () => { $('#dYes').disabled = true; try { await A.deleteAccount(); localStorage.removeItem(KEY); setState(P.newState()); closeSheet(); toast('탈퇴가 끝났어요. 그동안 고마웠어요.'); } catch (e) { $('#dYes').disabled = false; toast('탈퇴를 처리하지 못했어요. 잠시 뒤 다시 해 주세요.'); } };
  };
}
N.statusBar(false);
A.init({ getState: () => S, setState, onError: () => toast('로그인을 끝내지 못했어요. 다시 한 번 눌러 주세요.'), onChange: () => { renderAccount(); if (A.me()) { $('#cover').classList.add('hide'); boot(); } } });

/* ---------- 운동 상세 ---------- */
/* 그립 그림: 위에서 본 어깨·손 너비 + 미는 방향 화살표 + 손목 일직선 */
function gripSVG(g) {
  const cx = 110, sh = 34, gw = sh * g.wMul, hy = 34, by = 92;
  const hand = x => g.handle === 'h'
    ? `<rect x="${x - 13}" y="${hy - 5}" width="26" height="10" rx="5" fill="#2b2f36"/><circle cx="${x}" cy="${hy}" r="8" fill="#f2c9a8" stroke="#c99577"/>`
    : `<rect x="${x - 5}" y="${hy - 13}" width="10" height="26" rx="5" fill="#2b2f36"/><circle cx="${x}" cy="${hy}" r="8" fill="#f2c9a8" stroke="#c99577"/>`;
  const arr = g.push === 'pull' ? `<path d="M204 28 V84" stroke="#E8322A" stroke-width="3" marker-end="url(#ah)"/><text x="198" y="104" font-size="10" text-anchor="end" fill="#E8322A" font-weight="700">팔꿈치를 몸 쪽으로</text>` : g.push === 'fwd' ? `<path d="M${cx} 74 V30" stroke="#E8322A" stroke-width="3" marker-end="url(#ah)"/><text x="${cx + 7}" y="40" font-size="10" fill="#E8322A" font-weight="700">정면으로 밀기</text>` : '';
  return `<svg viewBox="0 0 220 128" class="gsvg" aria-label="그립 너비와 미는 방향">
  <defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="#E8322A"/></marker></defs>
  <ellipse cx="${cx}" cy="${by}" rx="${sh + 8}" ry="16" fill="#e9ecf2"/><circle cx="${cx}" cy="${by + 2}" r="11" fill="#d6dae3"/>
  <line x1="${cx - sh}" y1="${by}" x2="${cx - gw}" y2="${hy}" stroke="#9aa3b2" stroke-width="7" stroke-linecap="round"/><line x1="${cx + sh}" y1="${by}" x2="${cx + gw}" y2="${hy}" stroke="#9aa3b2" stroke-width="7" stroke-linecap="round"/>
  ${hand(cx - gw)}${hand(cx + gw)}${arr}
  <path d="M${cx - sh} 116 v-4 M${cx - sh} 114 H${cx + sh} M${cx + sh} 116 v-4" stroke="#7a8496" stroke-width="1.5" fill="none"/><text x="${cx}" y="126" font-size="9" text-anchor="middle" fill="#7a8496">어깨너비</text>
  <text x="4" y="12" font-size="9.5" fill="#7a8496">위에서 본 모습</text><text x="216" y="12" font-size="9.5" text-anchor="end" fill="#3b4250" font-weight="700">${g.wTxt || ''}</text></svg>`;
}
function renderHold(id, e) {
  const gs = e.grips, k = gs && ((S.grip || {})[id] || gs[0].k), g = gs ? gs.find(x => x.k === k) || gs[0] : e.hold;
  if (!g) { $('#hold').innerHTML = ''; return; }
  const chips = gs && gs.length > 1 ? `<div class="gchips">${gs.map(x => `<button class="gchip${x.k === g.k ? ' on' : ''}" data-g="${x.k}">${x.name}</button>`).join('')}</div>` : '';
  $('#hold').innerHTML = `${chips}<span class="ht">${g.t}</span>${g.wMul ? gripSVG(g) : ''}<ul>${g.how.map(h => `<li>${h}</li>`).join('')}</ul><div class="hb">✕ ${g.bad}</div>`;
  $('#hold').querySelectorAll('.gchip').forEach(b => b.onclick = () => {
    S.grip = S.grip || {}; S.grip[id] = b.dataset.g; save();
    eng && eng.setGrip(b.dataset.g); renderHold(id, e);
  });
}
function openEx(id) {
  cur = id; const e = EX[id];
  $('#dName').textContent = e.name;
  $('#s-detail').classList.toggle('guide', !!e.guide); stopGuide();
  if (e.guide) renderGuide(e);
  else { $('#tempo').innerHTML = e.phases.map(() => '<i></i>').join(''); renderHold(id, e); }
  $('#setupWrap').hidden = !e.setup; if (e.setup) $('#setupT').textContent = e.setup.title || '머신 세팅';
  $('#setup').innerHTML = e.setup ? `<ol>${e.setup.steps.map(x => `<li><b>${x[0]}</b><span>${x[1]}</span></li>`).join('')}</ol>${e.setup.tip ? `<div class="tip">💡 ${e.setup.tip}</div>` : ''}` : '';
  $('#cues').innerHTML = e.cues.map((c, i) => `<div class="cue"><b>${i + 1}</b><span>${c}</span></div>`).join('');
  $('#swap').innerHTML = e.swap.map(s => { const w = SWAPS[s] || {}; return `<button class="chip swapc" data-s="${s}">${s}${w.to ? ' <b>3D ›</b>' : ' <b>방법 ›</b>'}</button>`; }).join('');
  $$('#swap .swapc').forEach(b => b.onclick = () => openSwap(b.dataset.s)); $('#swapSec').hidden = $('#swap').hidden = !e.swap.length;
  $('#mBtn').classList.remove('on'); $('#mcue').classList.remove('on'); $('#mcue').textContent = '✕ ' + (e.mcue || '');
  legendKey = '';
  if (eng && eng.S.ex !== id) eng.__seen = false;
  save(); renderLogbox(); show('detail');
}
/* 가이드 카드(3D 없이 타이머로): 횡격막 호흡, 인클라인 걷기 */
let gT = null, gLeft = 0, gRun = false, gBreath = null;
function stopGuide() { clearInterval(gT); clearTimeout(gBreath); gT = null; gRun = false; }
const mmss = v => `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
function renderGuide(e) {
  const g = e.guide; gLeft = g.count ? 0 : g.min * 60;
  const top = g.kind === 'breath' ? `<div class="orb" id="orb">준비</div>` : `<div class="walker">🚶</div><div class="info">${g.info.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
  $('#guideWrap').innerHTML = `<div class="gcard">${top}<div class="tm" id="gTm">${g.count ? `0 / ${g.count}<small style="font-size:15px;font-weight:600;color:var(--mute)"> 호흡</small>` : mmss(gLeft)}</div><div class="row"><button class="pri" id="gGo">시작</button><button id="gRe">다시</button></div></div>`;
  $('#gGo').onclick = () => { if (gRun) { stopGuide(); $('#gGo').textContent = '이어서'; return; } gRun = true; $('#gGo').textContent = '잠깐 멈춤'; if (g.count) breathe(g.pace, g.count); else gT = setInterval(tick, 1000); };
  $('#gRe').onclick = () => { stopGuide(); renderGuide(e); };
}
function breathe([inn, out], n) {   // n번 숨쉬기: 원이 커지면 들이마시기, 작아지면 내쉬기
  const o = $('#orb'); if (!o || !gRun) return;
  o.style.transitionDuration = inn + 's'; o.classList.add('in'); o.textContent = '들이마시기';
  gBreath = setTimeout(() => { if (!gRun) return; o.style.transitionDuration = out + 's'; o.classList.remove('in'); o.textContent = '내쉬기';
    gBreath = setTimeout(() => { gLeft++; const t = $('#gTm'); if (t) t.firstChild.textContent = `${gLeft} / ${n}`;
      if (gLeft >= n) { stopGuide(); o.textContent = '잘했어요'; $('#gGo').textContent = '끝!'; const b = $('#logbox .ck:not(.on)'); if (b) b.click(); return; }
      breathe([inn, out], n); }, out * 1000); }, inn * 1000);
}
function tick() {
  gLeft = Math.max(0, gLeft - 1); const t = $('#gTm'); if (t) t.textContent = mmss(gLeft);
  if (!gLeft) { stopGuide(); $('#gGo').textContent = '끝!'; const b = $('#logbox .ck:not(.on)'); if (b) b.click(); }
}
/* ---------- 서재(웰니스 레터) ---------- */
const LETTERS = [
  { v: 'Vol.01', m: '2026. 08', s: '목은 뇌로 가는 길', t: '목은 뇌로 가는 길', bk: '#5f7f6f', fg: '#fff', h: 214, img: 'letters/vol1.webp', stamp: 86,
    note: '목뼈 안에는 뇌와 온몸을 잇는 <b>척수</b>가 지나가요. 목이 굳으면 어깨·등·허리·골반까지 <b>도미노</b>처럼 무너져요. 담은 근육이 놀라서 생긴 반응이니, 굳히지 말고 <b>부드럽게 자주 움직여</b> 주세요.', links: ['catcow', 'tspine', 'wallang'] },
  { v: 'Vol.02', m: '2026. 09', s: '눈 · 턱 · 귀', t: '목이 안 돌아가는 진짜 이유', bk: '#4f6f94', fg: '#fff', h: 226, img: 'letters/vol2.webp', stamp: 93,
    note: '목을 돌리는 힘의 절반은 <b>위쪽 목뼈(C1·C2)</b>가 맡고, 그 신호는 <b>눈·턱·귀</b>로 뻗어 있어요. 목이 뻐근할 땐 억지로 꺾지 말고 눈동자, 턱, 귀부터 풀어 주세요. 그다음에 등을 돌려 주면 목이 한결 가벼워요.', links: ['tspine', 'catcow', 'wallang'] },
  { v: 'Vol.03', m: '2026. 10', s: '라운드 숄더', t: '내가 정말 라운드 숄더일까?', bk: '#e2c89c', fg: '#2a2520', h: 206, img: 'letters/vol3.webp', stamp: 94,
    note: '라운드 숄더는 느낌이 아니라 <b>구조</b>의 문제예요. 등(흉추)이 굽으면 그 위의 어깨뼈가 앞으로 밀리고, 쇄골 아래·소흉근 밑 <b>좁은 통로</b>가 눌려요. 등을 펴고 날개뼈를 제자리로 돌려놓는 운동부터 시작해요.', links: ['wallang', 'tspine', 'facepull', 'rdfly'] },
  { v: 'Vol.04', m: '2026. 11', s: '호흡', t: '나는 호흡을 제대로 하고 있을까?', bk: '#e8742a', fg: '#fff', h: 232, img: 'letters/vol4.webp', stamp: 95,
    note: '<b>횡격막</b>이 제대로 내려가지 않으면 목과 어깨가 대신 숨을 쉬느라 뻐근해져요. 숨은 앞뒤가 아니라 <b>360°</b>로. 무거운 걸 들 땐 버티는 구간에 들이마시고, 힘쓰는 순간에 내쉬어요.', links: ['breath', 'squat', 'latpd'] },
  { v: 'Vol.05', m: '2026. 12', s: '무릎', t: '무릎이 아파 보신 적 있나요?', bk: '#b4573a', fg: '#fff', h: 200, img: 'letters/vol5.webp', stamp: 95, stampFrom: '2027-01-01',
    note: '무릎은 <b>뼈는 기둥, 연골은 쿠션, 인대는 밧줄</b>처럼 한 덩어리로 움직여요. 앉고 설 땐 무릎이 <b>안으로 꺾이지 않게</b> 엉덩이 힘으로 잡아 주고, 서 있을 땐 <b>뒤로 쫙 펴지 마세요</b>. 연골은 스펀지라 걸을 때 영양을 받으니, 트레드밀에선 <b>보폭은 짧게, 발걸음은 빠르게</b> 걸어 보세요.', links: ['boxsq', 'rlunge', 'hipthrust', 'incwalk'] }
];
function renderShelf() {
  const MUTE = ['#a0623e', '#c48a5c', '#7a4a2e', '#d6a879', '#8c5a3c', '#e2c29a', '#5e3a24', '#b67a4c', '#9a6d4f', '#c9a27a', '#6d4a34', '#e8d2b0', '#8a8a6a', '#7a6f86', '#b2563a'];
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const deco = () => { let h = '', w = 0; while (w < 460) { const r = rnd(); if (r < .07) { h += `<span class="stk">${[0, 1, 2].map(() => `<span style="--bk:${MUTE[Math.floor(rnd() * MUTE.length)]};width:${34 + Math.round(rnd() * 14)}px"></span>`).join('')}</span>`; w += 52; continue; } if (r < .1) { h += '<span class="orb"></span>'; w += 34; continue; } const bw = 11 + Math.round(rnd() * 12), bh = 62 + Math.round(rnd() * 34); h += `<span class="fb ${r > .95 ? 'lean' : ''}" style="--bk:${MUTE[Math.floor(rnd() * MUTE.length)]};width:${bw}px;height:calc(${bh}% - 9px)"></span>`; w += bw + 2; } return `<div class="cr" aria-hidden="true">${h}</div>`; };
  const feat = `<div class="feat"><div class="tagt">WELLNESS LETTER · 2026</div><div class="row">${LETTERS.map((L, i) => `<button class="book ${L.lock ? 'lock' : ''} l${i + 1}" data-i="${i}" style="--bk:${L.bk};--fg:${L.fg};--h:${L.h}px;--i:${i}" aria-label="${L.v} ${L.t}"><span class="band b1"></span><span class="band b2"></span><span class="band b3"></span><span class="band b4"></span><span class="v">${L.v.replace('Vol.0', '')}</span><span class="lbl"><span class="t">${L.s}</span></span>${L.lock ? '<span class="seal">🔒</span>' : `<span class="m">${L.m.slice(6)}월</span>`}</button>`).join('')}</div><div class="plate tag">Vol.01 ─ 05 · 웰니스 레터</div></div>`;
  const sh = $('#shelf');
  const fit = () => {   // 화면 높이에 맞춰 위·아래 칸 수를 정해 책장이 세로를 꽉 채우게
    seed = 7; sh.innerHTML = feat; sh.style.height = '';
    const top = sh.getBoundingClientRect().top + window.scrollY, fh = sh.querySelector('.feat').offsetHeight;
    const H = window.innerHeight - top - 112, n = Math.max(2, Math.min(6, Math.floor((H - fh - 26) / 78)));
    const up = Math.ceil(n / 2); sh.innerHTML = Array.from({ length: up }, deco).join('') + feat + Array.from({ length: n - up }, deco).join('');
    sh.style.height = Math.max(fh + 26 + n * 70, H) + 'px';
    $$('#shelf .book').forEach(b => b.onclick = () => { const L = LETTERS[+b.dataset.i]; if (L.lock) { b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 300 }); toastLock(b); return; } b.style.transform = 'translateY(-40px)'; setTimeout(() => openLetter(+b.dataset.i), 260); });
  };
  fit(); window.onresize = () => { if (screen === 'lib') fit(); };
}
function toastLock(b) { const t = document.createElement('div'); t.className = 'tag'; t.textContent = '다음 호는 준비 중이에요. 곧 올라와요!'; const old = $('#shelf .tag'); old.replaceWith(t); setTimeout(() => renderShelf(), 2600); }
function openLetter(i) {
  const L = LETTERS[i];
  $('#rVol').textContent = `${L.m} — ${L.v}`; $('#rTitle').textContent = L.t;
  $('#letter').innerHTML = `<img src="${L.img}" alt="${L.t} 웰니스 레터" loading="lazy">`;
  $('#rNote').innerHTML = `💡 <b>한 줄 요약</b><br>${L.note}`;
  $('#rLinks').innerHTML = L.links.map((k, j) => exRow([k], j)).join(''); bindEx($('#rLinks'));
  $('#rKeepMsg').textContent = ''; $('#rKeep').onclick = () => keepLetter(L);
  show('read');
}
$('#libBack').onclick = () => show('lib', true);
$('#libGo').onclick = () => show('lib');
let warping = false;
async function warp(done) {   // 촤라라락 종이가 흩날리고 → 웅장한 원형 도서관을 위에서부터 훑어 내려와 → 서재 문으로 들어가기
  if (warping) return; warping = true; const w = $('#warp'); w.className = ''; void w.offsetWidth; w.classList.add('go');
  N.tap();
  let arrived = false; const arrive = () => { if (arrived) return; arrived = true; w.classList.add('flash'); setTimeout(done, 260); };
  const end = () => { w.classList.add('flash'); setTimeout(() => { w.className = ''; warping = false; }, 520); };
  $('#warpSkip').onclick = () => { arrive(); end(); };
  try {
    const m = await import('./library3d.js');
    setTimeout(() => w.classList.add('on3d'), 120);
    await m.flyToLibrary($('#stage3d'), arrive, window.__warpMs || 3200);
  } catch (e) { console.error('warp', e); arrive(); }
  end();
}
async function keepLetter(L) {   // 레터 이미지를 휴대폰에 저장(앱 안에서는 저장 확인창, 일반 웹에서는 바로 내려받기)
  const name = `웰니스레터_${L.v}.webp`, msg = $('#rKeepMsg');
  try {
    const blob = await (await fetch(L.img)).blob();
    const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
    if (dl) { await dl.save({ filename: name, data: blob }); msg.textContent = '저장했어요!'; return; }
    const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  } catch (e) { if (e && e.code === 'declined') return; msg.textContent = '저장이 안 되면 레터 이미지를 길게 눌러 저장해 주세요.'; }
}
function subLine() {
  const e = EX[cur], h = todayHist(cur), ss = setsOf(cur);
  return e.guide ? `${e.desc} · ${e.reps}` : e.track === 'weight' ? `${e.desc} · ${ss}세트 × ${h ? h.reps : 10}회 · 휴식 ${restOf(cur, 0) >= 120 ? '2분' : restOf(cur, 0) + '초'}` : `${e.desc} · ${ss}세트 × ${e.reps} · 천천히`;
}
function syncChips() {
  if (!eng) return;
  $$('#exView [data-v]').forEach(x => x.classList.toggle('on', x.dataset.v === eng.S.view));
  $('#jBtn').classList.toggle('on', eng.S.showJ); $('#sBtn').classList.toggle('on', eng.S.slow);
}
$$('#exView [data-v]').forEach(b => b.onclick = () => { eng && eng.setView(b.dataset.v); syncChips(); setRot($('#exView'), b.dataset.v === 'q'); });   // 3D를 누르면 바로 돌려볼 수 있게
$$('#mapView [data-mv]').forEach(b => b.onclick = () => { $$('#mapView [data-mv]').forEach(x => x.classList.toggle('on', x === b)); if (eng) { eng.S.mapView = b.dataset.mv; eng.setView(b.dataset.mv); } });
$('#jBtn').onclick = () => { if (!eng) return; eng.setJoints(!eng.S.showJ); syncChips(); };
$('#sBtn').onclick = () => { if (!eng) return; eng.setSlow(!eng.S.slow); syncChips(); };
$('#mBtn').onclick = () => { if (!eng) return; const v = !eng.S.mk; eng.setMistake(v); $('#mBtn').classList.toggle('on', v); $('#mcue').classList.toggle('on', v); };

let legendKey = '';
function onFrame({ ex, ph, i, roles, q }) {
  if (screen !== 'detail' || EX[cur].guide) return;
  $('#phTxt').textContent = ph[0]; $('#phSub').textContent = ph[1];
  $$('#tempo i').forEach((x, j) => x.classList.toggle('on', j === i));
  $('#checks').innerHTML = ex.checks.map(([lb, ok, badTxt]) => { const g = ok(q); return `<div class="ck2 ${g ? '' : 'bad'}"><i>${g ? '✓' : '!'}</i><span>${g ? lb : badTxt}</span></div>`; }).join('');
  const k = JSON.stringify(roles);
  if (k !== legendKey) {
    legendKey = k;
    $('#legend').innerHTML = ['T', 'R', 'B', 'G'].map(r => { const ms = Object.entries(roles).filter(([, x]) => x === r).map(([m]) => m); return ms.length ? `<div class="row"><span class="tagc" style="background:${ROLE[r].c}">${ROLE[r].t}</span><span>${ms.map(m => MUS[m]).join(' · ')}<br><small>${ms.map(m => MUS_EN[m]).join(' / ')}</small></span></div>` : ''; }).join('');
  }
}

/* 기록 + 추천 */
// 세트 체크(목록의 ✓와 아래 세트 바가 함께 써요)
function checkSet(i) {
  const e = EX[cur], id = cur, h = P.startToday(S, id, e, today(), recOpt()), ss = setsOf(id);
  h.checks[i] = !h.checks[i]; P.markDay(S, today()); if (cond()) S.rt[today()] = routineToday();
  if (h.checks[i]) { S.sess = S.sess || {}; S.tick = S.tick || {}; const t = today(), n = Date.now(), o = S.sess[t]; S.sess[t] = o ? { a: Math.min(o.a, n), b: Math.max(o.b, n) } : { a: n, b: n }; (S.tick[t] = S.tick[t] || []).push(n); }
  h.done = h.checks.filter(Boolean).length >= ss; save(); renderLogbox();
  if (!h.checks[i]) return;
  N.tap(); N.keepAwake();
  if (allDoneToday() && !S.ratings[today()]) { stopRest(); setTimeout(openSheet, 500); return; }
  const left = ss - h.checks.filter(Boolean).length;
  if (left > 0) startRest(restOf(id, i), `다음 ${Array.from({ length: ss }, (_, k) => k).find(k => !h.checks[k]) + 1}세트`);
  else showNext(id);
}
/* ---------- 세트 바: 운동 화면 아래에 늘 떠 있는 실전 조작(무게 ± · 세트 완료) ---------- */
function renderSetbar() {
  let bar = $('#setbar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'setbar'; document.body.appendChild(bar); }
  const on = screen === 'detail' && cur && EX[cur];
  document.body.classList.toggle('has-setbar', !!on);
  if (!on) { bar.classList.remove('on'); return; }
  const e = EX[cur], h = P.startToday(S, cur, e, today(), recOpt()), ss = setsOf(cur);
  const doneN = h.checks.filter(Boolean).length, next = Array.from({ length: ss }, (_, k) => k).find(k => !h.checks[k]);
  const dots = Array.from({ length: ss }, (_, k) => `<i class="${h.checks[k] ? 'on' : k === next ? 'cur' : ''}"></i>`).join('');
  const step = S.step || 2;
  const load = e.track !== 'weight' ? `<b class="sbL">${e.reps}</b>`
    : h.w == null ? `<button class="sbW" id="sbFind">무게 적기</button><b class="sbL">× ${h.reps}회</b>`
    : `<button class="sbPm" id="sbMinus" aria-label="${step}kg 내리기">−</button><b class="sbL"><span id="sbKg">${h.w}</span>kg × ${h.reps}회</b><button class="sbPm" id="sbPlus" aria-label="${step}kg 올리기">+</button>`;
  bar.innerHTML = next == null
    ? `<div class="sbInfo"><small>${e.name}</small><b class="sbL">${ss}세트 다 했어요 👏</b></div><button class="sbGo" id="sbNext">다음 운동</button>`
    : `<div class="sbInfo"><small><span class="sbDots">${dots}</span>${next + 1} / ${ss}세트</small><div class="sbLoad">${load}</div></div><button class="sbGo" id="sbCk" aria-label="${next + 1}세트 완료">✓<span>${next + 1}세트 완료</span></button>`;
  bar.classList.add('on');
  const setW = v => { h.w = Math.max(0, Math.round(v * 10) / 10); S.ex[cur].w = h.w; save(); renderLogbox(); N.tap(); };
  if ($('#sbMinus')) $('#sbMinus').onclick = () => setW(h.w - step);
  if ($('#sbPlus')) $('#sbPlus').onclick = () => setW(h.w + step);
  if ($('#sbFind')) $('#sbFind').onclick = () => { $('#logbox').scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => $('#wIn') && $('#wIn').focus(), 400); };
  if ($('#sbCk')) $('#sbCk').onclick = () => checkSet(next);
  if ($('#sbNext')) $('#sbNext').onclick = () => { const nx = trackables().find(k => k !== cur && !isDone(k)); if (nx) openEx(nx); else show('today'); };
}
function renderLogbox() {
  const e = EX[cur], id = cur, h = P.startToday(S, id, e, today(), recOpt()), ss = setsOf(id);
  $('#dSub').textContent = subLine();
  let html = '';
  if (e.track === 'weight' && cond() === 'fresh') html += `<div class="setpick"><span>오늘 세트</span><button data-p="0" class="${plus() ? '' : 'on'}">3세트 · 기본</button><button data-p="1" class="${plus() ? 'on' : ''}">4세트 · 강도 높이기</button></div>`;
  if (e.track === 'weight') html += `<div class="wrow">오늘 무게 <input inputmode="decimal" id="wIn" value="${h.w ?? ''}" placeholder="kg"> kg<span class="tg">목표 ${h.reps}회 × ${ss}세트</span></div>`;
  html += '<div class="sets">' + Array.from({ length: ss }, (_, i) => `<div class="set"><span>${i + 1}세트</span><em>${e.track === 'weight' ? (h.w ?? '-') + 'kg × ' + h.reps + '회' : e.reps}</em><button class="ck ${h.checks[i] ? 'on' : ''}" data-i="${i}" aria-label="${i + 1}세트 완료">✓</button></div>`).join('') + '</div>';
  $('#logbox').innerHTML = html;
  $('#logbox').querySelectorAll('.setpick button').forEach(b => b.onclick = () => { S.plus = S.plus || {}; S.plus[today()] = b.dataset.p === '1'; save(); renderLogbox(); });
  const wIn = $('#wIn');
  if (wIn) wIn.onchange = () => { const v = parseFloat(wIn.value); h.w = isNaN(v) ? null : v; S.ex[id].w = h.w; save(); renderLogbox(); };
  $$('#logbox .ck').forEach(b => b.onclick = () => checkSet(+b.dataset.i));
  renderSetbar();
  rxBox();
}
function rxBox() {
  const e = EX[cur], h = todayHist(cur);
  if (e.track !== 'weight') { $('#rx').innerHTML = '💡 무게 없이 하는 동작이에요. 아프지 않은 범위에서 매일 해도 좋아요.'; return; }
  if (h.w == null) { $('#rx').innerHTML = '💡 처음이라면 <b>편하게 15번은 될 무게</b>를 찾아 적어 두세요. 오늘은 그 무게로 10번씩 해요.'; return; }
  if (h.rated) { const r = P.recommend(S, cur, e, P.ymd(Date.now() + 864e5)); $('#rx').innerHTML = '💡 다음 번: ' + r.msg; return; }
  $('#rx').innerHTML = h.done ? '💡 다 해냈어요! <b>오늘 운동 마치기</b>에서 어땠는지 알려 주면 다음 무게를 정해 드려요.' : `💡 오늘은 <b>${h.w}kg × ${h.reps}회</b>를 ${setsOf(cur)}세트 해요. 자세가 무너지면 바로 멈추세요.`;
}
/* ---------- 쉬는 시간 타이머: 세트를 체크하면 아래에 살짝 떠요 ---------- */
// 쉬는 시간(ACSM 권고 기반): 큰 하체·전신 다관절 2분, 상체 다관절 90초, 작은 근육 고립 60초, 코어·스트레칭 30초. 4세트째 전엔 +30초
const REST_BIG = ['squat', 'smsquat', 'boxsq', 'rdl', 'smrdl', 'legpress', 'hipthrust', 'rlunge', 'smsplit', 'goodam'], REST_SMALL = ['dbcurl', 'dboh', 'smcalf', 'bwcalf', 'facepull', 'bandfp', 'rdfly', 'bandpa', 'backext', 'lext', 'lcurl', 'hadd', 'habd', 'cfly', 'cflyl', 'cflyh', 'cfrontr', 'clat', 'cshrug', 'ccurl', 'cohtri', 'sapd', 'pallof', 'wchop'];
const restOf = (id, i) => { const e = EX[id]; if (e.rest) return e.rest; if (e.track !== 'weight') return 30;
  const base = REST_BIG.includes(id) ? 120 : REST_SMALL.includes(id) ? 60 : 90; return base + (cond() === 'fresh' && plus() && i >= 2 ? 30 : 0); };
let rEnd = 0, rTot = 0, rT = null;
function restUI(html) { let el = $('#rest'); if (!el) { el = document.createElement('div'); el.id = 'rest'; document.body.appendChild(el); } el.innerHTML = html; el.classList.add('on'); document.body.classList.add('resting'); return el; }
function stopRest() { clearInterval(rT); rT = null; N.restCancel(); const el = $('#rest'); if (el) el.classList.remove('on'); document.body.classList.remove('resting'); }
function startRest(sec, nextLbl) {
  clearInterval(rT); rTot = sec; rEnd = Date.now() + sec * 1000;
  const el = restUI(`<svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="pg" cx="22" cy="22" r="19"/></svg><div class="rtx"><small>숨 고르기 · ${nextLbl}</small><b id="rTm">${mmss(sec)}</b></div><button id="rAdd">+30초</button><button id="rSkip" class="sk">건너뛰기</button>`);
  N.restStart(sec, nextLbl);
  $('#rAdd').onclick = () => { rEnd += 30000; rTot += 30; N.restStart(Math.ceil((rEnd - Date.now()) / 1000), nextLbl); tickRest(); };
  $('#rSkip').onclick = stopRest;
  tickRest(); rT = setInterval(tickRest, 250);
}
function tickRest() {
  const left = Math.max(0, Math.ceil((rEnd - Date.now()) / 1000)), t = $('#rTm'), pg = $('#rest .pg');
  if (t) t.textContent = mmss(left); if (pg) pg.style.strokeDashoffset = String(119.4 * (1 - left / rTot));
  if (!left) { clearInterval(rT); rT = null; N.done();
    restUI('<div class="rtx go"><b>다음 세트 시작!</b><small>자세부터 다시 잡고 천천히</small></div>'); setTimeout(stopRest, 2200); }
}
function showNext(id) {
  clearInterval(rT); rT = null; const list = trackables(), nx = list.find(k => k !== id && !isDone(k));
  if (!nx) { stopRest(); return; }
  const el = restUI(`<div class="rtx nx"><small>${EX[id].name} 끝! 1~2분 쉬고</small><b>다음: ${EX[nx].name}</b></div><button id="rGo" class="gob">가기</button><button id="rX" class="sk" aria-label="닫기">✕</button>`);
  $('#rGo').onclick = () => { stopRest(); openEx(nx); }; $('#rX').onclick = stopRest;
  clearTimeout(showNext.t); showNext.t = setTimeout(() => { if (el.querySelector('#rGo')) stopRest(); }, 12000);
}
function trackables() { return ROUTINES[routineToday()].items.map(r => r[0]).filter(k => EX[k]); }
function allDoneToday() { return trackables().every(isDone); }

/* ---------- 운동 후 질문 ---------- */
function openSheet() {
  N.sleepOk();
  const done = Object.keys(S.ex).filter(id => { const h = todayHist(id); return h && h.checks.some(Boolean); });
  const box = $('#sheetIn');
  if (!done.length) {
    box.innerHTML = `<h3>아직 체크한 세트가 없어요</h3><p class="s">운동 카드에서 세트를 끝낼 때마다 ✓를 눌러 주세요. 그래야 다음 무게를 맞춰 드릴 수 있어요.</p><button class="btn dark" id="sx">알겠어요</button>`;
    $('#sheet').classList.add('on'); $('#sx').onclick = closeSheet; return;
  }
  const opts = [['hard', '😮‍💨'], ['ok', '🙂'], ['easy', '😌']];
  box.innerHTML = `<h3>오늘 운동, 어땠나요?</h3><p class="s">마지막 세트를 끝냈을 때를 떠올려 보세요. 몇 번이나 더 할 수 있었을 것 같나요?</p>` +
    opts.map(([k, em]) => `<button class="opt" data-r="${k}"><span class="em">${em}</span><span><b>${P.RATING[k].t}</b><small>${P.RATING[k].s}</small></span></button>`).join('') +
    `<button class="btn ghost" id="sx" style="margin-top:4px">나중에</button>`;
  $('#sheet').classList.add('on');
  $('#sx').onclick = closeSheet;
  $$('#sheetIn .opt').forEach(b => b.onclick = () => { P.rateDay(S, today(), b.dataset.r); save(); afterRate(b.dataset.r, done); });
}
function afterRate(r, done) {
  const tm = P.ymd(Date.now() + 864e5);
  const lines = done.filter(id => EX[id].track === 'weight' && S.ex[id].w != null).map(id => `<div><b>${EX[id].name}</b><br>${P.recommend(S, id, EX[id], tm).msg}</div>`);
  const head = { hard: '수고했어요. 버거운 날도 있는 법이에요.', ok: '좋아요. 딱 알맞게 했어요.', easy: '여유가 있었네요!' }[r];
  const sub = S.days.length < 3 ? '처음 몇 번은 몸이 익숙해지는 기간이에요. 느낌을 쌓아 가며 맞춰 드릴게요.' : P.mode(S, today()) === 'steady' ? '요즘 꾸준히 하고 있으니 조금 빠르게 올려도 돼요.' : '띄엄띄엄 해도 괜찮아요. 대신 무게는 천천히 올려요.';
  $('#sheetIn').innerHTML = `<h3>${head}</h3><p class="s">${sub}</p>` +
    (lines.length ? `<div class="nextbox">${lines.join('')}</div>` : '') + `<button class="btn dark" id="sx">확인</button>`;
  $('#sx').onclick = () => { closeSheet(); if (screen === 'detail') rxBox(); renderToday(); };
}
/* 대체 운동: 3D 동작이 있으면 그 운동으로, 없으면 방법 카드 */
function openSwap(name) {
  const w = SWAPS[name];
  if (w && w.to) { if (w.grip) { S.grip = S.grip || {}; S.grip[w.to] = w.grip; save(); } openEx(w.to); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const box = $('#sheetIn');
  box.innerHTML = w ? `<h3>${name}</h3><p class="s">${w.what}</p>
    ${w.mus ? `<div class="swmus">${w.mus.map(m => `<span>${MUS[m]}</span>`).join('')}</div>` : ''}
    <ol class="swhow">${w.how.map(h => `<li>${h}</li>`).join('')}</ol>
    <div class="hb">✕ ${w.bad}</div>
    <p class="s" style="margin-top:12px">${w.soon ? '3D 동작은 곧 추가돼요.' : '이 운동은 방법만 안내해요.'}</p>
    <button class="btn dark" id="sx" style="width:100%">닫기</button>`
    : `<h3>${name}</h3><p class="s">방법을 준비 중이에요.</p><button class="btn dark" id="sx" style="width:100%">닫기</button>`;
  $('#sheet').classList.add('on'); $('#sx').onclick = closeSheet;
}
function closeSheet() { $('#sheet').classList.remove('on'); }
$('#sheet').onclick = e => { if (e.target.id === 'sheet') closeSheet(); };

/* ---------- 부위 ---------- */
let sel = null, selG = null;
const GEN = { chest: 'CHEST', back: 'BACK', shoulder: 'SHOULDER', arm: 'ARMS', lower: 'LOWER', core: 'CORE' };
function renderGrp() {
  const g = $('#grpChips'); if (!g) return;
  g.innerHTML = GROUPS.map(G => `<button class="${selG === G.k ? 'on' : ''}" data-g="${G.k}" aria-pressed="${selG === G.k}">${G.name}<small>${GEN[G.k]}</small></button>`).join('');
  g.querySelectorAll('button').forEach(b => b.onclick = () => {
    selG = selG === b.dataset.g ? null : b.dataset.g; sel = null; const G = GROUPS.find(x => x.k === selG);
    eng && eng.setSel(G ? G.mus : null); renderGrp(); renderSel();
    if (G) $('#selbox').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}
function renderSel() {
  const b = $('#selbox');
  if (selG && !sel) {
    const G = GROUPS.find(x => x.k === selG), mus = Object.fromEntries(POOL);
    b.innerHTML = `<div class="ttl"><b>${G.name}</b><small>${G.ids.length}가지 운동</small></div>` + G.ids.filter(k => EX[k]).map((k, i) => exRow([k, '', mus[k] || []], i)).join('');
    bindEx(b); return;
  }
  if (!sel) { b.innerHTML = ''; return; }
  const list = POOL.filter(([, ms]) => ms.includes(sel));
  b.innerHTML = `<div class="ttl"><b>${MUS[sel] || sel}</b><small>${MUS_EN[sel] || ''}</small></div>` + (list.length ? list.map(([k, ms], i) => exRow([k, '', ms], i)).join('') : '<p class="lead">이 부위 운동은 곧 추가될 예정이에요.</p>');
  bindEx(b);
}

/* ---------- 기록 ---------- */
/* ---------- 하루 운동 정리: 세 개의 링 + 숫자 ---------- */
let sumDay = null;
function daySummary(d) {
  let sets = 0, vol = 0; const mus = {}, names = [];
  for (const id in S.ex) for (const h of S.ex[id].hist) {
    if (h.d !== d || !EX[id]) continue; const n = h.checks.filter(Boolean).length; if (!n) continue;
    sets += n; names.push(EX[id].name); if (EX[id].track === 'weight' && h.w) vol += h.w * (h.reps || 10) * n;
    const r = EX[id].roles ? EX[id].roles(EX[id].conc || 'up') : {}; for (const k in r) if (r[k] === 'T' || r[k] === 'R') mus[k] = (mus[k] || 0) + n * (r[k] === 'T' ? 1 : .6);
  }
  const ses = (S.sess || {})[d], tk = ((S.tick || {})[d] || []).slice().sort((x, y) => x - y);
  // 운동 시간: 세트 체크 사이 간격을 더하되, 15분 넘게 비면 쉬다 온 걸로 보고 빼요(묶음마다 준비 2분)
  let min;
  if (tk.length) { let ms = 0, blocks = 1; for (let k = 1; k < tk.length; k++) { const g = tk[k] - tk[k - 1]; if (g <= 15 * 60000) ms += g; else blocks++; } min = Math.round(ms / 60000) + 2 * blocks; }
  else min = ses ? Math.round((ses.b - ses.a) / 60000) + 2 : Math.round(sets * 2.5);
  if (!sets) min = 0; min = Math.min(min, 150);
  const rt = S.rt[d] || (d === today() && cond() ? routineToday() : null);
  const plan = rt && ROUTINES[rt] ? ROUTINES[rt].items.map(r => r[0]).filter(k => EX[k]).reduce((a, k) => a + (d === today() ? setsOf(k) : (EX[k].track === 'weight' ? 3 : (EX[k].sets || 1))), 0) : 0;
  const c = (S.cond || {})[d] || (d === today() ? cond() : null), met = c === 'fresh' ? 5 : c === 'tired' ? 2.8 : 3.5;
  const kcal = S.bw && min ? Math.round(met * S.bw * min / 60) : null;
  const top = Object.entries(mus).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => MUS[k].replace(/\(.*\)/, ''));
  return { sets, plan: Math.max(plan, sets), vol: Math.round(vol), min, kcal, top, names };
}
function renderDaySum() {
  const t = today(); if (!sumDay) sumDay = t;
  const days = Array.from({ length: 7 }, (_, i) => P.ymd(Date.now() - (6 - i) * 864e5));
  const D = daySummary(sumDay), wk = S.days.filter(x => { const g = P.daysBetween(x, sumDay); return g >= 0 && g < 7; }).length;
  const R = [[52, '#6a85f0', D.plan ? D.sets / D.plan : 0], [38, '#e8a93a', D.min / 40], [24, '#5f7f6f', wk / 3]];
  const ring = ([r, col, v]) => { const L = 2 * Math.PI * r, off = L * (1 - Math.min(1, v)); return `<circle class="bg" cx="70" cy="70" r="${r}" stroke="${col}"/><circle class="fg" cx="70" cy="70" r="${r}" stroke="${col}" stroke-dasharray="${L.toFixed(1)}" stroke-dashoffset="${L.toFixed(1)}" data-off="${off.toFixed(1)}"/>`; };
  const wd = ['일', '월', '화', '수', '목', '금', '토'], lbl = d => d === t ? '오늘' : `${+d.slice(5, 7)}/${+d.slice(8)}`;
  const has = d => Object.values(S.ex).some(x => x.hist.some(h => h.d === d && h.checks.some(Boolean)));
  $('#daySum').innerHTML = `<div class="dh"><b>${sumDay === t ? '오늘의 운동 정리' : lbl(sumDay) + ' 운동 정리'}</b><span>${D.names.length ? D.names.length + '가지 운동' : '아직 기록이 없어요'}</span></div>
  <div class="days">${days.map(d => `<button data-d="${d}" class="${d === sumDay ? 'on' : ''}"><b>${+d.slice(8)}</b>${wd[new Date(d + 'T12:00').getDay()]}<i class="${has(d) ? '' : 'no'}"></i></button>`).join('')}</div>
  <div class="rings"><svg viewBox="0 0 140 140" role="img" aria-label="세트 ${D.sets}/${D.plan}, 운동 ${D.min}분, 이번 주 ${wk}일">${R.map(ring).join('')}</svg>
  <div class="lg"><div><small><i style="background:#6a85f0"></i>세트</small><b>${D.sets}<em> / ${D.plan || '-'}세트</em></b></div><div><small><i style="background:#e8a93a"></i>운동 시간</small><b>${D.min}<em> / 40분</em></b></div><div><small><i style="background:#5f7f6f"></i>이번 주</small><b>${wk}<em> / 3일</em></b></div></div></div>
  <div class="tiles"><div><small>들어 올린 무게(총합)</small>${D.vol || !D.sets ? `<b>${D.vol.toLocaleString()}<em> kg</em></b>` : '<div class="bw">운동 화면에서 무게를 적으면 계산돼요</div>'}</div>
  <div><small>소모 칼로리(추정)</small>${S.bw ? `<b>${D.kcal ?? 0}<em> kcal</em></b><button class="bwx" id="bwX">${S.bw}kg 기준 · 바꾸기</button>` : `<div class="bw">몸무게 <input id="bwIn" inputmode="decimal" placeholder="kg" aria-label="몸무게"> kg</div>`}</div>
  <div class="wide"><small>오늘 가장 많이 일한 근육</small><div class="mus">${D.top.length ? D.top.map(m => `<span>${m}</span>`).join('') : '<span>세트를 체크하면 보여요</span>'}</div></div></div>
  <p class="fine">칼로리는 운동 강도(MET)×몸무게×운동 시간으로 계산한 대략값이에요. 근육이 몇 kg 늘었는지는 하루 운동으로 잴 수 없어서, 대신 오늘 자극한 근육을 보여 드려요. 근육량 변화는 테크노짐 체크업으로 확인해 보세요.</p>`;
  $$('#daySum .days button').forEach(b => b.onclick = () => { sumDay = b.dataset.d; renderDaySum(); });
  const bx = $('#bwX'); if (bx) bx.onclick = () => { S.bw = null; save(); renderDaySum(); setTimeout(() => $('#bwIn') && $('#bwIn').focus(), 50); };
  const bw = $('#bwIn'); if (bw) bw.onchange = () => { const v = parseFloat(bw.value); if (v > 25 && v < 250) { S.bw = v; save(); renderDaySum(); } };
  requestAnimationFrame(() => requestAnimationFrame(() => $$('#daySum .fg').forEach(c => c.style.strokeDashoffset = c.dataset.off)));
}
/* ---------- 성장 기록: 주간 운동 일수 · 운동별 무게 변화 ---------- */
const svgTip = (svg, x, y, txt) => {   // 탭한 막대·점 위에 값 말풍선
  svg.querySelector('.tip')?.remove();
  const w = txt.length * 6.4 + 14, g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'tip');
  const bx = Math.min(Math.max(x - w / 2, 0), 320 - w);
  g.innerHTML = `<rect class="tipbox" x="${bx}" y="${y - 26}" width="${w}" height="20" rx="6"/><text class="tiptx" x="${bx + w / 2}" y="${y - 12}" text-anchor="middle">${txt}</text>`;
  svg.appendChild(g); clearTimeout(svgTip.t); svgTip.t = setTimeout(() => g.remove(), 2500);
};
let growPer = 'w';
const PER = { w: '주', m: '월', y: '년', all: '전체' };
// 날짜별 세트 수·들어 올린 무게(kg) 모으기
function dayStats() {
  const m = {};
  for (const id in S.ex) for (const h of S.ex[id].hist) {
    const n = h.checks.filter(Boolean).length; if (!n) continue;
    const o = m[h.d] || (m[h.d] = { sets: 0, vol: 0 }); o.sets += n;
    if (h.w != null && EX[id] && EX[id].track === 'weight') o.vol += h.w * (h.reps || 0) * n;
  }
  for (const d of S.days) m[d] = m[d] || { sets: 0, vol: 0 };
  return m;
}
// 기간 → 시작일과 막대 묶음(일·주·월)
function periodRange(per) {
  const t = new Date(today() + 'T00:00'), add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const first = [...S.days].sort()[0] || today();
  if (per === 'w') return { from: P.ymd(add(t, -6)), unit: 'd', n: 7 };
  if (per === 'm') return { from: P.ymd(add(t, -29)), unit: 'd', n: 30 };
  if (per === 'y') return { from: P.ymd(new Date(t.getFullYear(), t.getMonth() - 11, 1)), unit: 'mo', n: 12 };
  const span = P.daysBetween(first, today());   // 전체: 기간 길이에 맞춰 일·주·월로
  if (span < 14) return { from: first, unit: 'd', n: span + 1 };
  if (span < 120) { const f = new Date(first + 'T00:00'); const mon = add(f, -((f.getDay() + 6) % 7)); return { from: P.ymd(mon), unit: 'wk', n: Math.floor(P.daysBetween(P.ymd(mon), today()) / 7) + 1 }; }
  const f = new Date(first + 'T00:00'); return { from: P.ymd(new Date(f.getFullYear(), f.getMonth(), 1)), unit: 'mo', n: (t.getFullYear() - f.getFullYear()) * 12 + t.getMonth() - f.getMonth() + 1 };
}
function buckets(rg, ds) {
  const out = [], start = new Date(rg.from + 'T00:00'), WD = '일월화수목금토';
  for (let i = 0; i < rg.n; i++) {
    let a, b, lbl;
    if (rg.unit === 'd') { a = new Date(start); a.setDate(start.getDate() + i); b = a; lbl = rg.n <= 7 ? WD[a.getDay()] : (a.getMonth() + 1) + '/' + a.getDate(); }
    else if (rg.unit === 'wk') { a = new Date(start); a.setDate(start.getDate() + 7 * i); b = new Date(a); b.setDate(a.getDate() + 6); lbl = (a.getMonth() + 1) + '/' + a.getDate(); }
    else { a = new Date(start.getFullYear(), start.getMonth() + i, 1); b = new Date(a.getFullYear(), a.getMonth() + 1, 0); lbl = (a.getMonth() + 1) + '월'; }
    const A = P.ymd(a), B = P.ymd(b); let sets = 0, days = 0, vol = 0;
    for (const d in ds) if (d >= A && d <= B) { sets += ds[d].sets; vol += ds[d].vol; days++; }
    out.push({ A, B, lbl, sets, days, vol });
  }
  return out;
}
function renderGrowWeek() {
  const box = $('#growWeek'); if (!box) return;
  const ds = dayStats(), rg = periodRange(growPer), bs = buckets(rg, ds);
  const daily = rg.unit === 'd', val = b => daily ? b.sets : b.days, unitTx = daily ? '세트' : '일';
  const inR = Object.keys(ds).filter(d => d >= rg.from && d <= today());
  const totDays = inR.length, totSets = inR.reduce((s, d) => s + ds[d].sets, 0), totVol = Math.round(inR.reduce((s, d) => s + ds[d].vol, 0));
  const seg = `<div class="seg pseg">${Object.entries(PER).map(([k, v]) => `<button data-k="${k}" class="${growPer === k ? 'on' : ''}">${v}</button>`).join('')}</div>`;
  const per = growPer === 'all' ? `${rg.from.slice(2).replace(/-/g, '.')} 시작부터` : { w: '최근 7일', m: '최근 30일', y: '최근 12개월' }[growPer];
  const sum = `<div class="gsum"><div><b>${totDays}</b><span>운동한 날</span></div><div><b>${totSets}</b><span>완료 세트</span></div><div><b>${totVol >= 10000 ? (totVol / 1000).toFixed(1) + 't' : totVol.toLocaleString() + 'kg'}</b><span>들어 올린 무게</span></div></div>`;
  const W = 320, H = 130, top = 14, bot = 22, maxY = Math.max(daily ? 6 : 4, ...bs.map(val)), y = v => top + (H - top - bot) * (1 - v / maxY);
  const slot = W / bs.length, bw = Math.max(3, Math.min(22, slot * .62)), lblEvery = Math.ceil(bs.length / 7);
  let g = `<line class="gl" x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}"/><line class="gl" x1="0" x2="${W}" y1="${y(maxY)}" y2="${y(maxY)}"/><text class="ax" x="${W}" y="${y(maxY) - 4}" text-anchor="end">${maxY}${unitTx}</text>`;
  if (!daily && rg.unit === 'wk') g += `<line class="goal" x1="0" x2="${W}" y1="${y(3)}" y2="${y(3)}"/><text class="ax" x="0" y="${y(3) - 4}">목표 주 3일</text>`;
  bs.forEach((b, i) => {
    const v = val(b), x = i * slot + (slot - bw) / 2, h = y(0) - y(v), r = Math.min(bw / 2, 4, h / 2), last = i === bs.length - 1;
    if (v) g += `<path class="bar ${last ? '' : 'dim'}" d="M${x},${y(0)} V${y(v) + r} Q${x},${y(v)} ${x + r},${y(v)} H${x + bw - r} Q${x + bw},${y(v)} ${x + bw},${y(v) + r} V${y(0)} Z"/>`;
    if ((i % lblEvery === 0 && bs.length - 1 - i >= lblEvery) || last) g += `<text class="ax" x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${last && growPer !== 'all' ? (daily ? '오늘' : rg.unit === 'mo' ? '이번 달' : '이번 주') : b.lbl}</text>`;
    g += `<rect class="hit" data-i="${i}" x="${i * slot}" y="0" width="${slot}" height="${H}"/>`;
  });
  const title = daily ? '하루 세트 수' : rg.unit === 'wk' ? '주별 운동한 날' : '월별 운동한 날';
  box.innerHTML = `${seg}<div class="gh"><b>${title}</b><span>${per}</span></div>${sum}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}: ${bs.map(b => b.lbl + ' ' + val(b) + unitTx).join(', ')}">${g}</svg>`;
  const svg = box.querySelector('svg');
  box.querySelectorAll('.hit').forEach(r => r.onclick = () => { const i = +r.dataset.i, b = bs[i]; svgTip(svg, i * slot + slot / 2, y(val(b)), daily ? `${b.A.slice(5).replace('-', '/')} · ${b.sets}세트` : `${b.lbl}${rg.unit === 'wk' ? ' 주' : ''} · ${b.days}일 · ${b.sets}세트`); });
  box.querySelectorAll('.pseg button').forEach(b => b.onclick = () => { growPer = b.dataset.k; renderGrowWeek(); renderGrowEx(); });
}
let growPick = null;
function renderGrowEx() {
  const box = $('#growEx'); if (!box) return;
  const series = {};
  for (const id in S.ex) { if (!EX[id] || EX[id].track !== 'weight') continue; const pts = S.ex[id].hist.filter(h => h.w != null && h.checks.some(Boolean)).map(h => ({ d: h.d, w: h.w, r: h.reps })); if (pts.length) series[id] = pts.sort((a, b) => a.d.localeCompare(b.d)); }
  const ids = Object.keys(series).sort((a, b) => series[b].length - series[a].length);
  if (!ids.length) { box.innerHTML = `<div class="gh"><b>운동별 무게 변화</b></div><p class="empty">무게를 적고 세트를 체크하면, 운동마다 무게가 어떻게 늘었는지 여기에 그려져요.</p>`; return; }
  if (!growPick || !series[growPick]) growPick = ids[0];
  const from = periodRange(growPer).from, inP = series[growPick].filter(p => p.d >= from), pts = (inP.length ? inP : series[growPick].slice(-1)).slice(-150), first = pts[0], last = pts[pts.length - 1], best = Math.max(...pts.map(p => p.w)), diff = Math.round((last.w - first.w) * 10) / 10;
  const chips = `<div class="chips">${ids.map(id => `<button data-id="${id}" class="${id === growPick ? 'on' : ''}">${EX[id].name}</button>`).join('')}</div>`;
  const head = `<div class="gh"><b>운동별 무게 변화</b><span>${{ w: '최근 7일', m: '최근 30일', y: '최근 12개월', all: '시작부터' }[growPer]} · ${pts.length}번</span></div>${chips}<p class="gs">${growPer === 'all' ? '처음' : '이 기간 처음'} <b>${first.w}kg</b> → 지금 <b>${last.w}kg</b>${diff > 0 ? ` · <b>+${diff}kg</b> 늘었어요` : diff < 0 ? ` · 자세를 다지는 중이에요` : ''} · 최고 <b>${best}kg</b></p>`;
  if (pts.length < 2) { box.innerHTML = head + `<p class="empty">한 번 더 기록하면 그래프가 생겨요.</p>`; bindChips(); return; }
  const W = 320, H = 130, top = 16, bot = 22, l = 4, r = 4, ws = pts.map(p => p.w), lo = Math.min(...ws), hi = Math.max(...ws), pad = Math.max(1, (hi - lo) * .25);
  const y = v => top + (H - top - bot) * (1 - (v - (lo - pad)) / ((hi + pad) - (lo - pad))), x = i => l + (W - l - r) * (i / (pts.length - 1));
  let g = `<line class="gl" x1="0" x2="${W}" y1="${y(hi)}" y2="${y(hi)}"/><text class="ax" x="0" y="${y(hi) - 4}">${hi}kg</text>`;
  if (lo !== hi) g += `<line class="gl" x1="0" x2="${W}" y1="${y(lo)}" y2="${y(lo)}"/><text class="ax" x="0" y="${y(lo) + 12}">${lo}kg</text>`;
  g += `<path class="ln" d="${pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(p.w).toFixed(1)).join(' ')}"/>`;
  pts.forEach((p, i) => { if (pts.length <= 16 || i === pts.length - 1) g += `<circle class="dot" cx="${x(i)}" cy="${y(p.w)}" r="${i === pts.length - 1 ? 5 : 3.5}"/>`; });
  g += `<text class="vl" x="${x(pts.length - 1)}" y="${y(last.w) - 10}" text-anchor="end">${last.w}kg</text>`;
  g += `<text class="ax" x="${x(0)}" y="${H - 6}">${pts[0].d.slice(5).replace('-', '/')}</text><text class="ax" x="${x(pts.length - 1)}" y="${H - 6}" text-anchor="end">${last.d.slice(5).replace('-', '/')}</text>`;
  const hw = (W - l - r) / (pts.length - 1); pts.forEach((p, i) => { g += `<rect class="hit" data-i="${i}" x="${x(i) - hw / 2}" y="0" width="${hw}" height="${H}"/>`; });
  box.innerHTML = head + `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${EX[growPick].name} 무게 변화: ${pts.map(p => p.d.slice(5) + ' ' + p.w + 'kg').join(', ')}">${g}</svg>`;
  const svg = box.querySelector('svg');
  box.querySelectorAll('.hit').forEach(h => h.onclick = () => { const i = +h.dataset.i, p = pts[i]; svgTip(svg, x(i), y(p.w) - 4, `${p.d.slice(5).replace('-', '/')} · ${p.w}kg × ${p.r}회`); });
  bindChips();
  function bindChips() { box.querySelectorAll('.chips button').forEach(b => b.onclick = () => { growPick = b.dataset.id; renderGrowEx(); }); }
}
function renderLog() {
  renderAccount();
  header(); renderDaySum(); renderGrowWeek(); renderGrowEx();
  const t = today(), wk = S.days.filter(d => { const g = P.daysBetween(d, t); return g >= 0 && g < 7; }).length;
  let sets = 0; for (const id in S.ex) for (const h of S.ex[id].hist) sets += h.checks.filter(Boolean).length;
  const sq = S.ex.squat ? Math.max(0, ...S.ex.squat.hist.filter(h => h.done && h.w).map(h => h.w)) : 0;
  $('#stW').textContent = wk + '일'; $('#stS').textContent = sets; $('#stK').textContent = sq || '-';
  const md = P.mode(S, t);
  $('#modeNote').innerHTML = (S.pace === 'auto' ? `최근 2주 출석을 보니 <b>${md === 'steady' ? '꾸준 모드' : '천천히 모드'}</b>예요. ` : `직접 고른 <b>${P.PACE[S.pace]}</b> 속도예요. `) +
    (md === 'steady' ? '같은 무게로 두 번 연속 깔끔하게 해내거나, "쉬웠어요"가 나오면 바로 올려 드려요.' : '같은 무게로 두 번 연속 해내고 여유가 있을 때, 또는 3주 차에 한 단계 올려요.') +
    ' 올릴 땐 <b>횟수 먼저(+2회), 12회가 되면 무게 한 단계</b>예요.';
  $('#paceSeg').innerHTML = Object.entries(P.PACE).map(([k, v]) => `<button data-k="${k}" class="${S.pace === k ? 'on' : ''}">${v}</button>`).join('');
  $('#paceHint').textContent = { auto: '출석 빈도와 운동 후 느낌을 보고 알아서 정해요. (추천)', slow: '띄엄띄엄 오는 분께. 여유가 확실할 때나 3주 차에만 올려요.', fast: '자주 오는 분께. 깔끔하게 해내면 바로 올려요.' }[S.pace];
  $$('#paceSeg button').forEach(b => b.onclick = () => { S.pace = b.dataset.k; save(); renderLog(); });
  $('#stepSeg').innerHTML = [1, 2, 2.5].map(v => `<button data-v="${v}" class="${S.step === v ? 'on' : ''}">${v}kg</button>`).join('');
  $$('#stepSeg button').forEach(b => b.onclick = () => { S.step = +b.dataset.v; save(); renderLog(); });
  const rows = [];
  for (const id in S.ex) for (const h of S.ex[id].hist) if (h.checks.some(Boolean)) rows.push([h.d, id, h]);
  rows.sort((a, b) => b[0].localeCompare(a[0]));
  $('#hist').innerHTML = rows.slice(0, 12).map(([d, id, h]) => `<div><b>${d.slice(5).replace('-', '/')}</b><span>${EX[id].name}</span><small>${EX[id].track === 'weight' ? `${h.w ?? '-'}kg × ${h.reps}회 · ` : ''}${h.checks.filter(Boolean).length}세트${h.rating ? ' · ' + P.RATING[h.rating].t : ''}</small></div>`).join('') || '<p class="lead">아직 기록이 없어요.</p>';
}

header(); renderToday();
window.__app = { S, openEx, show, openSheet, save };
window.__openEx = openEx;
/* 3D 화면 잠금: 기본은 고정(스크롤해도 안 돌아감), 버튼을 누르면 손가락으로 돌려보기 */
function setRot(view, on) {
  const b = view.querySelector('.rotbtn'); if (!b) return;
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '🔓 돌리는 중' : '🔒 고정';
  view.classList.toggle('rot', on); eng && eng.setRotate(on);
}
document.querySelectorAll('.rotbtn').forEach(b => b.onclick = ev => { ev.stopPropagation(); const v = b.closest('.viewer'); setRot(v, !v.classList.contains('rot')); });
