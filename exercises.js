/* 운동 데이터 — 자세 기준은 국내외 자료 대조 후 다수 기준으로 정함 (README 근거 참고) */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const MUS = {
  quad: '대퇴사두근', glute: '대둔근', ham: '햄스트링', adduct: '내전근', calf: '종아리',
  erector: '척추기립근', abs: '복근', lat: '광배근', trap: '승모근(상·중·하부)', forearm: '전완근',
  delt: '삼각근', tricep: '삼두근', bicep: '이두근', pec: '대흉근'
};
export const MUS_EN = {
  quad: 'Quadriceps', glute: 'Gluteus maximus', ham: 'Hamstrings', adduct: 'Adductors', calf: 'Calves',
  erector: 'Erector spinae', abs: 'Abdominals', lat: 'Latissimus dorsi', trap: 'Trapezius', forearm: 'Forearm',
  delt: 'Deltoid', tricep: 'Triceps', bicep: 'Biceps', pec: 'Pectoralis major'
};
/* R = 힘 쓰며 줄어듦(단축성), B = 늘어나며 버팀(신장성), G = 자세 지지(등척성) */
export const ROLE = {
  R: { t: '힘 쓰며 줄어듦', c: '#D5453B' },
  B: { t: '늘어나며 버팀', c: '#3E5BD6' },
  G: { t: '자세 지지', c: '#3E9B53' },
  T: { t: '운동되는 부위', c: '#E8322A' }   // 반짝이는 빨강: 이 운동의 핵심 부위
};


/* 앉아서 하는 하체 기구(레그 익스텐션·레그 컬·힙 어덕션·어브덕션): 의자·등받이·패드를 몸 위치에 맞춰 그림 */
const LEGM = {
  l2: X => X.bind('lowerleg01.L').distanceTo(X.bind('foot.L')),
  mid: (X, n) => X.wp(n + '.L').add(X.wp(n + '.R')).multiplyScalar(.5),
  hands(q, X) {
    const o = {}, hc = LEGM.mid(X, 'upperleg01').add(X.V(0, -(q.lift || 0), 0));
    for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, sh = X.wp('upperarm01.' + s), H = hc.clone().add(X.V(sg * 2.75, .35, .1)); o[s] = { H, x: H.clone().sub(sh).normalize(), palm: X.V(-sg, 0, 0) }; }
    o.pole = s => X.V((s === 'L' ? 1 : -1) * 1, -.2, -1); return o;
  },
  base(q, X, P) {   // 의자 + 등받이 + 받침 + 손잡이
    const G = X.ground, hc = LEGM.mid(X, 'upperleg01'), kn = LEGM.mid(X, 'lowerleg01'), top = hc.y - .95 - (q.lift || 0);
    const z0 = hc.z - 1.0, z1 = Math.max(hc.z + 1.2, kn.z - .45), sp = X.wp('spine02'), fw = X.fwd(), up = X.up();
    const seatZ = (z0 + z1) / 2;
    P.push({ k: 'box', s: [3.4, .5, z1 - z0], p: X.V(0, top - .25, seatZ), m: 'pad' });
    P.push({ k: 'box', s: [.7, top - .5 - G, .7], p: X.V(0, (top - .5 + G) / 2, seatZ), m: 'frame' });
    P.push({ k: 'box', s: [3.6, .3, 7], p: X.V(0, G + .15, seatZ - .5), m: 'frame' });
    const pr = (q.pw0 ?? q.pw) * Math.PI / 180, hc0 = hc.clone().add(X.V(0, -(q.lift || 0), 0)), up0 = X.V(0, Math.cos(pr), Math.sin(pr)), bk = X.V(0, up0.z, -up0.y);   // 등받이: 기본 자세 기준으로 고정(실수 동작에도 제자리)
    P.push({ k: 'box', s: [3, 6.8, .55], p: hc0.clone().add(up0.clone().multiplyScalar(3.7)).add(bk.multiplyScalar(1.45)), q: X.quatUp(up0), m: 'pad' });
    for (const sg of [-1, 1]) {   // 옆 손잡이
      const H = hc.clone().add(X.V(sg * 2.75, .35 - (q.lift || 0), .1));
      P.push({ k: 'cyl', s: [.15, 1.1, .15], p: H.clone(), rx: 90, m: 'pad' });
      P.push({ k: 'box', s: [.2, .2, 1.6], p: X.V(sg * 2.75, top - .1, H.z - .3), m: 'frame' });
      P.push({ k: 'box', s: [.2, Math.max(.1, H.y - top), .2], p: X.V(sg * 2.75, (H.y + top) / 2, H.z - .9), m: 'frame' });
    }
    return { G, hc, kn, top, seatZ };
  },
  bar(P, a, b, r, m) { const d = b.clone().sub(a); P.push({ k: 'cyl', s: [r, d.length(), r], p: a.clone().add(b).multiplyScalar(.5), q: LEGM.qUp(d), m }); },   // 두 점을 잇는 막대
  qUp: null,
  ext(q, X, kind) {   // 레그 익스텐션(패드: 정강이 앞) / 레그 컬(패드: 종아리 뒤 + 허벅지 위)
    LEGM.qUp = X.quatUp; const P = [], b = LEGM.base(q, X, P), K = b.kn, A = LEGM.mid(X, 'foot'), u = A.clone().sub(K).normalize(), front = X.V(0, u.z, -u.y).normalize();
    const side = kind === 'ext' ? 1 : -1, pc = K.clone().add(A.clone().sub(K).multiplyScalar(.84)).add(front.clone().multiplyScalar(side * .62));
    P.push({ k: 'cyl', s: [.42, 3.8, .42], p: pc, rz: 90, m: 'pad' });   // 발목 패드
    const piv = K.clone().add(X.V(0, 0, 0));
    for (const sg of [-1, 1]) {
      const pv = X.V(sg * 2.3, piv.y, piv.z), e = X.V(sg * 1.9, pc.y, pc.z);
      P.push({ k: 'cyl', s: [.3, .5, .3], p: pv, rz: 90, m: 'steel' });
      LEGM.bar(P, pv, e, .13, 'frame');
      LEGM.bar(P, pv, X.V(sg * 2.3, b.top - .3, b.seatZ + 1.0), .16, 'frame');   // 회전축 받침
    }
    if (kind === 'curl') {   // 허벅지 고정 패드(무릎 바로 위를 위에서 누름)
      const hc = b.hc, v = K.clone().sub(hc).normalize(), topN = X.V(0, v.z, -v.y).normalize(), tp = hc.clone().lerp(K, .8).add(topN.clone().multiplyScalar(1.0));
      const tp0 = q.lift ? tp.clone().add(X.V(0, -(q.lift || 0), 0)) : tp;   // 실수(엉덩이 들림)에도 패드는 제자리
      P.push({ k: 'cyl', s: [.4, 3.6, .4], p: tp0, rz: 90, m: 'pad' });
      for (const sg of [-1, 1]) LEGM.bar(P, X.V(sg * 1.85, tp0.y, tp0.z), X.V(sg * 2.3, b.top - .3, tp0.z), .12, 'frame');
    }
    P.push({ k: 'box', s: [1.5, 7, 1.3], p: X.V(3.9, b.G + 3.5, b.hc.z - 1.2), m: 'frame' });   // 무게 원판 기둥
    return P;
  },
  ab(q, X, dir) {   // 힙 어덕션(패드: 허벅지 안쪽) / 어브덕션(패드: 허벅지 바깥)
    LEGM.qUp = X.quatUp; const P = [], b = LEGM.base(q, X, P);
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, Hp = X.wp('upperleg01.' + s), K = X.wp('lowerleg01.' + s), A = X.wp('foot.' + s), v = K.clone().sub(Hp).normalize();
      const out = X.V(v.z, 0, -v.x).normalize().multiplyScalar(sg), off = dir === 'in' ? -.82 : .82;
      const pc = Hp.clone().lerp(K, .86).add(out.clone().multiplyScalar(off)), ry = Math.atan2(v.x, v.z) * 180 / Math.PI;
      P.push({ k: 'box', s: [.45, 1.9, 1.7], p: pc, ry, m: 'pad' });   // 허벅지 패드
      const pv = X.V(sg * .9, b.top - .75, b.hc.z + .4);
      LEGM.bar(P, pv, pc.clone().add(X.V(0, -.9, 0)), .13, 'frame');
      P.push({ k: 'box', s: [1.3, .22, 1.9], p: A.clone().add(X.V(0, -.62, .55)), ry, m: 'frame' });   // 발판
      LEGM.bar(P, pv, A.clone().add(X.V(0, -.72, .2)), .1, 'frame');
    }
    P.push({ k: 'box', s: [1.5, 7, 1.3], p: X.V(0, b.G + 3.5, b.hc.z - 3.6), m: 'frame' });
    return P;
  }
};

/* 듀얼 케이블 머신(양쪽 타워·높이 조절 도르래): 타워·도르래·케이블·손잡이를 손 위치에 맞춰 그림 */
const CX = {
  sh: (X, s) => X.wp('upperarm01.' + s),
  R: (X, s) => { const A = X.arm(s); return A.l1 + A.l2 + A.gc; },
  orth(v, d) { const n = d.clone().normalize(); return v.clone().sub(n.multiplyScalar(v.dot(n))).normalize(); },
  fly(q, X, a, b) {   // 플라이: 팔꿈치 살짝 굽힌 채 어깨에서 큰 호 (a: 시작 방향, b: 끝 방향, x는 바깥쪽이 +)
    const t = q.t || 0, o = {};
    for (const s of ['L', 'R']) {
      const sg = s === 'L' ? 1 : -1, d0 = X.V(sg * a[0], a[1], a[2]).normalize(), d1 = X.V(sg * b[0], b[1], b[2]).normalize(), dir = d0.clone().lerp(d1, t).normalize();
      const H = CX.sh(X, s).add(dir.clone().multiplyScalar(CX.R(X, s) * (q.bend ? .9 - .28 * t : .9)));
      o[s] = { H, x: dir, palm: CX.orth(X.V(0, 0, 1).lerp(X.V(-sg, 0, 0), t), dir) };
    }
    o.pole = s => X.V((s === 'L' ? 1 : -1) * .35, -.5, -1); return o;
  },
  tower(P, X, pul, face) {   // 타워 기둥 + 도르래 + 원판 + 받침 (face: 도르래가 사람을 보는 방향)
    LEGM.qUp = X.quatUp; const G = X.ground, Ht = Math.max(15, pul.y - G + 1.5), c = pul.clone().sub(face.clone().multiplyScalar(.75)), ry = Math.atan2(face.x, face.z) * 180 / Math.PI;
    P.push({ k: 'box', s: [1.1, Ht, 1.1], p: X.V(c.x, G + Ht / 2, c.z), m: 'frame' });
    P.push({ k: 'box', s: [.75, .75, .75], p: X.V(c.x + face.x * .4, pul.y, c.z + face.z * .4), m: 'frame' });
    P.push({ k: 'cyl', s: [.33, .3, .33], p: pul.clone(), q: X.quatUp(X.V(face.z, 0, -face.x)), m: 'steel' });
    P.push({ k: 'box', s: [1.8, 3, .9], p: X.V(c.x - face.x * 1.05, G + 1.8, c.z - face.z * 1.05), ry, m: 'frame' });
    P.push({ k: 'box', s: [2.8, .3, 2.8], p: X.V(c.x - face.x * .5, G + .15, c.z - face.z * .5), ry, m: 'frame' });
  },
  d(P, X, h, pul) {   // 한 손 D손잡이
    const ax = h.x.clone().cross(h.palm).normalize(), a0 = h.H.clone().sub(ax.clone().multiplyScalar(.42)), a1 = h.H.clone().add(ax.clone().multiplyScalar(.42)), A = h.H.clone().add(pul.clone().sub(h.H).normalize().multiplyScalar(.6));
    LEGM.bar(P, a0, a1, .11, 'pad'); LEGM.bar(P, a0, A, .035, 'steel'); LEGM.bar(P, a1, A, .035, 'steel'); LEGM.bar(P, A, pul, .04, 'steel');
  },
  att(P, X, q, pul, type) {   // 손잡이: bar 일자바 · rope 로프 · v V바 · d1 두 손 D손잡이
    LEGM.qUp = X.quatUp; const L = q.handT.L.H, R = q.handT.R.H, m = L.clone().add(R).multiplyScalar(.5), toP = pul.clone().sub(m).normalize(), d = R.clone().sub(L).normalize();
    if (type === 'bar') {
      LEGM.bar(P, L.clone().sub(d.clone().multiplyScalar(.6)), R.clone().add(d.clone().multiplyScalar(.6)), .09, 'steel');
      for (const H of [L, R]) LEGM.bar(P, H.clone().sub(d.clone().multiplyScalar(.33)), H.clone().add(d.clone().multiplyScalar(.33)), .12, 'pad');
      LEGM.bar(P, m, pul, .04, 'steel');
    } else if (type === 'rope') {
      const K = m.clone().add(toP.clone().multiplyScalar(.9));
      for (const H of [L, R]) { const e = H.clone().add(H.clone().sub(K).normalize().multiplyScalar(.3)); LEGM.bar(P, K, e, .085, 'pad'); P.push({ k: 'cyl', s: [.19, .22, .19], p: e, q: X.quatUp(H.clone().sub(K)), m: 'pad' }); }
      LEGM.bar(P, K, pul, .04, 'steel');
    } else if (type === 'v') {
      const A = m.clone().add(toP.clone().multiplyScalar(.75));
      for (const H of [L, R]) { const u = H.clone().sub(A).normalize(); LEGM.bar(P, A, H.clone().add(u.clone().multiplyScalar(.3)), .08, 'steel'); LEGM.bar(P, H.clone().sub(u.clone().multiplyScalar(.3)), H.clone().add(u.clone().multiplyScalar(.3)), .12, 'pad'); }
      LEGM.bar(P, A, pul, .04, 'steel');
    } else {
      const A = m.clone().add(toP.clone().multiplyScalar(.6)), a0 = L.clone().sub(d.clone().multiplyScalar(.3)), a1 = R.clone().add(d.clone().multiplyScalar(.3));
      LEGM.bar(P, a0, a1, .11, 'pad'); LEGM.bar(P, a0, A, .035, 'steel'); LEGM.bar(P, a1, A, .035, 'steel'); LEGM.bar(P, A, pul, .04, 'steel');
    }
  },
  cross(q, X, lvl, crossed) {   // 양쪽 타워(크로스오버): low 아래 · mid 어깨 · high 위. crossed: 손과 반대쪽 케이블(레터럴)
    const P = [], b = X.bind('upperarm01.L'), G = X.ground, y = lvl === 'low' ? G + 1.0 : lvl === 'high' ? b.y + 4.6 : b.y - .3, z = crossed ? b.z + 1.2 : b.z - 2.8;
    const pL = X.V(8.4, y, z), pR = X.V(-8.4, y, z);
    CX.tower(P, X, pL, X.V(-1, 0, 0)); CX.tower(P, X, pR, X.V(1, 0, 0));
    P.push({ k: 'box', s: [19.4, .6, .8], p: X.V(0, G + 15.3, z), m: 'frame' });
    CX.d(P, X, q.handT.L, crossed ? pR : pL); CX.d(P, X, q.handT.R, crossed ? pL : pR);
    return P;
  }
};

export const EX = {
  squat: {
    setup: {
      title: '시작 세팅',
      steps: [
        ['덤벨 고르기', '컵 그립으로 가슴에 붙여 10회를 깔끔하게 할 수 있는 무게. 처음엔 가볍게.'],
        ['발 위치', '어깨너비, 발끝은 약 15~20° 바깥으로. 무릎은 발끝 방향으로 굽혀요.'],
        ['덤벨 위치', '덤벨을 세워 가슴뼈 앞에 붙이고, 팔꿈치는 아래를 향하게.'],
        ['시작 전 확인', '발바닥 세 점(엄지발가락 뿌리·새끼발가락 뿌리·뒤꿈치)으로 바닥을 누르고, 숨을 들이마셔 배에 힘.']
      ]
    },
    hold: { t: '컵 그립 · 덤벨 세워 받치기', how: ['덤벨을 세로로 세우고 위쪽 원판 아래를 두 손바닥으로 컵처럼 받쳐요. 엄지는 손잡이를 감싸요.', '손목은 전완과 일직선. 무게는 손가락이 아니라 손바닥 아래쪽(손목 바로 위)에 실어요.', '팔꿈치는 아래를 향하게, 덤벨은 가슴에 붙여요.'], bad: '손가락 끝으로만 받치면 덤벨 무게에 손목이 뒤로 꺾여요.' },
    name: '고블릿 스쿼트', load: 'goblet', track: 'weight', range: [8, 12],
    desc: '덤벨 하나를 가슴에 세로로 안고 앉았다 일어서기',
    stance: { x: 2.45, rot: 18 },          // 어깨너비 정도 + 발끝 약 18° 바깥
    phases: [['내려가기', '엉덩이와 무릎을 함께 접어요', 3, 'down'], ['멈춤', '허리 중립 그대로', 1, 'hold'], ['올라오기', '발바닥 전체로 밀어요', 2, 'up'], ['숨 고르기', '', 1, 'rest']],
    pose(t, mk) {
      const b = mk ? clamp((t - .7) / .3, 0, 1) : 0;
      return { knee: 100 * t, ank: 30 * t, L: 4 * t + 26 * b, T: 0, C: -14 * t, P: -16 * b, hip: 'solve', hipRange: [0, 120], sh: -12, el: 128, kneeIn: mk ? 26 * clamp((t - .35) / .65, 0, 1) : 0 };
    },
    roles: () => ({ quad: 'T', glute: 'T', adduct: 'T', ham: 'G', erector: 'G', abs: 'G', calf: 'G' }),   // 대퇴사두근·대둔근·내전근
    checks: [
      ['허리 중립', q => q.L <= 15, '허리가 말려요'],
      ['골반 고정', q => q.P >= -8, '골반이 뒤로 말려요(벗 윙크)'],
      ['무릎은 발끝 방향', q => (q.kneeIn || 0) <= 6, '무릎이 안으로 모여요'],
      ['뒤꿈치는 바닥에', () => true, '']
    ],
    cues: [
      '발은 어깨너비 정도로 서고 발끝은 살짝 바깥으로. 편하면 조금 더 넓혀도 좋아요.',
      '덤벨 한쪽 끝을 두 손으로 받쳐 가슴에 붙여요. 팔꿈치는 아래로.',
      '엉덩이를 뒤로 보내며 고관절과 무릎을 함께 접어요. 무릎은 발끝 방향으로.',
      '허리가 말리기 전까지만 내려가요. 뒤꿈치를 붙이고 발바닥 전체로 밀며 올라와요.'
    ],
    mcue: '바닥에서 골반이 뒤로 말리고(벗 윙크) 무릎이 안으로 모여요',
    swap: ['스미스 머신 스쿼트', '레그 프레스', '박스 스쿼트(맨몸)']
  },
  smsquat: {
    name: '스미스 머신 스쿼트', load: 'smith', smith: { off: -.85, gx: 2.45 }, track: 'weight', range: [8, 12], camD: 60, camY: 1.5,
    desc: '바를 승모근에 얹고 레일을 따라 수직으로 앉았다 일어서기',
    setup: {
      steps: [
        ['바 높이', '바 아래에 서서 무릎을 살짝 굽혔을 때(쿼터 스쿼트) 바가 승모근에 닿는 높이에 걸어요. 까치발로 꺼내거나 깊게 앉아서 꺼내는 높이는 피해요.'],
        ['안전 스토퍼', '가장 깊이 앉았을 때 바 높이보다 조금 아래(보통 무릎~허벅지 중간 높이)에 걸어요. 실패해도 바가 여기서 멈춰요.'],
        ['바 얹기·그립', '바를 목뼈가 아니라 상부 승모근의 두툼한 곳에 얹어요. 손은 어깨보다 조금 넓게 오버핸드로, 팔꿈치는 바 아래로.'],
        ['발 위치', '바 바로 아래가 아니라 바보다 한 발 반 정도(약 8~15cm) 앞에, 어깨너비, 발끝은 살짝 바깥으로. 바를 손목으로 돌려 후크를 푼 뒤에 발을 맞춰요.'],
        ['시작 전 확인', '등 위쪽을 바에 살짝 기대듯 붙이고, 숨을 들이마셔 배에 힘. 발바닥 세 점으로 바닥을 눌러요.']
      ],
      tip: '바는 앞뒤로 못 움직이고 수직으로만 오르내려요. 그래서 발을 바보다 살짝 앞에 둬야 내려갈 때 무릎이 과하게 앞으로 쏠리거나 뒤꿈치가 들리지 않아요.'
    },
    hold: { t: '오버핸드 · 어깨보다 조금 넓게', how: ['바를 손바닥 아래쪽에 걸고 엄지까지 감싸요. 손바닥은 앞을 향해요.', '손목은 전완과 일직선. 바의 무게는 손이 아니라 승모근(등)이 받쳐요. 손은 바가 굴러가지 않게 잡아주는 역할.', '팔꿈치는 바 바로 아래~살짝 뒤로 내려 등 위쪽을 조여 바 받침대를 만들어요.'], bad: '손목을 뒤로 꺾어 바를 손으로 받치면 손목·팔꿈치가 아파요. 팔꿈치를 뒤로 너무 들면 손목이 꺾여요.' },
    stance: { x: 2.3, rot: 14 },
    phases: [['내려가기', '엉덩이와 무릎을 함께, 바는 수직으로', 3, 'down'], ['멈춤', '허리 중립 그대로', 1, 'hold'], ['올라오기', '발바닥 전체로 바닥을 밀어요', 2, 'up'], ['숨 고르기', '', 1, 'rest']],
    pose(t, mk) {   // 발이 바보다 앞 → 상체는 고블릿보다 더 세워짐, 정강이도 덜 기울어짐
      const b = mk ? clamp((t - .7) / .3, 0, 1) : 0;
      return { knee: 102 * t, ank: 22 * t, L: 3 * t + 24 * b, T: 0, C: -8 * t, P: -14 * b, hip: 'solve', hipRange: [-10, 120], kneeIn: mk ? 24 * clamp((t - .35) / .65, 0, 1) : 0 };
    },
    roles: () => ({ quad: 'T', glute: 'T', adduct: 'G', ham: 'G', erector: 'G', abs: 'G', calf: 'G' }),   // 대퇴사두근·대둔근
    checks: [
      ['허리 중립', q => q.L <= 15, '허리가 말려요'],
      ['골반 고정', q => q.P >= -8, '골반이 뒤로 말려요(벗 윙크)'],
      ['무릎은 발끝 방향', q => (q.kneeIn || 0) <= 6, '무릎이 안으로 모여요'],
      ['바는 수직으로', () => true, '']
    ],
    cues: [
      '바를 상부 승모근에 얹고 손은 어깨보다 조금 넓게. 후크를 푼 뒤 발을 바보다 살짝 앞에, 어깨너비로.',
      '숨을 들이마셔 배에 힘을 주고, 엉덩이를 살짝 뒤로 보내며 무릎과 함께 접어요. 무릎은 발끝 방향.',
      '허리가 말리기 전까지만(허벅지가 바닥과 평행 근처) 내려가요. 등 위쪽은 바에 붙인 채.',
      '발바닥 전체로 바닥을 밀며 올라와요. 끝나면 바를 손목으로 돌려 후크에 걸어요.'
    ],
    mcue: '바닥에서 골반이 뒤로 말리고(벗 윙크) 무릎이 안으로 모여요',
    swap: ['고블릿 스쿼트', '레그 프레스', '박스 스쿼트(맨몸)']
  },
  smrdl: {
    grip: 1, name: '스미스 루마니안 데드리프트', load: 'none', smith: { off: .3, gx: 2.0, hang: true }, track: 'weight', range: [8, 12], camD: 56, camY: 1,
    desc: '스미스 바를 허벅지 앞에 붙인 채 엉덩이를 뒤로 접었다 펴기',
    hold: { t: '오버핸드 · 어깨너비', how: ['바를 손바닥이 몸 쪽을 보게 어깨너비로 잡고 엄지까지 감싸요. 손목은 곧게, 팔은 갈고리처럼 늘어뜨려요.'], bad: '팔로 바를 당겨 올리면 등 대신 팔이 일해요.' },
    setup: { title: '머신 세팅', steps: [['바 높이', '후크를 허벅지 중간 높이에 걸어요.'], ['발 위치', '바에 가깝게 서서 바가 발 중앙 위에 오게. 발은 골반너비, 발끝은 정면.'], ['안전 스토퍼', '정강이 중간보다 조금 아래에.']] },
    stance: { x: 1.45, rot: 0 },
    phases: [['내리기', '엉덩이를 뒤로, 바는 허벅지를 스치며', 3, 'down'], ['멈춤', '무릎 바로 아래', .6, 'hold'], ['올라오기', '엉덩이를 앞으로 밀며', 2, 'up'], ['숨 고르기', '', 1, 'rest']],
    pose(t, mk) {
      return mk ? { knee: 2, hip: 50 * t, L: 34 * t, T: 20 * t, C: -26 * t, P: -4 * t, ank: 'solve', ankRange: [-12, 16] }
        : { knee: 15, hip: 8 + 64 * t, L: -2 * t, T: -4 * t, C: 4 * t, P: 0, ank: 'solve', ankRange: [-6, 16], scap: -8 * t };   // 정강이는 수직~살짝 앞(무릎이 뒤로 밀리지 않게), 등 위쪽은 펴고 날개뼈 고정
    },
    hands(q, X) {   // 팔은 수직으로 늘어뜨림, 바는 레일 따라 수직
      const sh = X.wp('upperarm01.L').add(X.wp('upperarm01.R')).multiplyScalar(.5), y = sh.y - X.reach('L') * .97, z = X.smithZ ?? sh.z, o = {};
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1; o[s] = { H: X.V(sg * 2.0, y, z), x: X.V(0, -1, 0), palm: X.V(0, 0, -1) }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * .5, 0, -1); return o;
    },
    roles: () => ({ ham: 'T', glute: 'T', erector: 'T', lat: 'T', trap: 'T', forearm: 'G', abs: 'G' }),
    checks: [['등은 곧게', q => q.L <= 12, '등이 말려요'], ['무릎은 살짝 굽힌 채', q => q.knee >= 8, '무릎을 쫙 펴 잠갔어요']],
    cues: ['바에 가깝게 서서 어깨너비로 잡고, 무릎은 살짝 굽혀 그 각도로 고정. 발바닥 전체(뒤꿈치 앞쪽)로 바닥을 꽉 눌러요.', '가슴을 펴고 겨드랑이로 바를 몸 쪽으로 당겨 등 뒤쪽에 힘을 잡아요. 그 상태로 바가 허벅지를 스치게 내려요. 무릎은 뒤로 밀리지 않게, 엉덩이는 필요한 만큼만 뒤로.', '무릎 바로 아래에서 바닥을 밀며 엉덩이를 앞으로, 바는 허벅지를 타고 올라와요.'],
    mcue: '무릎을 쫙 펴고 등을 둥글게 말며 내려가요',
    swap: ['덤벨 루마니안 데드리프트', '힙 쓰러스트']
  },
  smrow: {
    grip: 1, name: '스미스 벤트오버 로우', load: 'none', conc: 'down', smith: { off: .2, gx: 1.9, hang: true, back: 2 }, track: 'weight', range: [8, 12], camD: 56, camY: 1,
    desc: '상체를 약 45° 숙인 채 스미스 바를 윗배 쪽으로 당기기',
    hold: { t: '오버핸드 · 어깨너비보다 주먹 하나 넓게', how: ['손등이 앞을 보게 바를 잡고 엄지까지 감싸요. 손목은 곧게 펴고 바는 손바닥 아래쪽에.'], bad: '손목을 몸 쪽으로 말아 당기면 등 대신 팔(이두)이 먼저 지쳐요.' },
    setup: { title: '머신 세팅', steps: [['바 높이', '후크를 허벅지 중간 높이에 걸어요.'], ['발 위치', '바가 발 중앙 위에 오게 서요. 발은 골반너비, 발끝은 정면.'], ['안전 스토퍼', '무릎 높이쯤. 숙인 자세에서 팔을 쭉 폈을 때 바보다 조금 아래.']] },
    stance: { x: 1.45, rot: 0 },
    phases: [['당기기', '팔꿈치를 뒤·위로, 바는 윗배로', 1.6, 'down'], ['멈춤', '날개뼈 모으기', .7, 'hold'], ['내리기', '천천히 팔을 펴며', 2.4, 'up'], ['숨 고르기', '자세 그대로', .8, 'rest']],
    pose(t, mk) {   // 상체는 약 45° 숙인 채 고정, 팔만 움직임
      return mk ? { knee: 26, hip: 76 - 28 * t, L: 16, T: 10, C: -22, P: -4, ank: 'solve', ankRange: [-12, 20], elev: 10 * t, scap: 0 }
        : { knee: 26, hip: 76, L: -2, T: 0, C: 2, P: 0, ank: 'solve', ankRange: [-12, 20], elev: -2 * t, scap: -10 * t };
    },
    hands(q, X) {   // 바는 레일 따라 수직: 팔을 늘어뜨린 높이 → 윗배에 닿는 높이
      const t = q.t || 0, sh = X.wp('upperarm01.L').add(X.wp('upperarm01.R')).multiplyScalar(.5), R = X.reach('L'), z = X.smithZ ?? sh.z;
      const r = R * .97, bk = Math.min(sh.z - z, r * .9), y0 = sh.y - Math.sqrt(r * r - bk * bk), y = y0 + R * .47 * t, o = {};
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1; o[s] = { H: X.V(sg * 1.9, y, z), x: X.V(0, -1, 0), palm: X.V(0, 0, -1) }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * .3, 1, -1); return o;
    },
    roles: ph => ph === 'down' || ph === 'hold' ? { lat: 'T', trap: 'T', delt: 'R', bicep: 'R', erector: 'G', ham: 'G', forearm: 'G' } : { lat: 'T', trap: 'T', delt: 'B', bicep: 'B', erector: 'G', ham: 'G', forearm: 'G' },
    checks: [['상체 각도 유지', q => q.hip >= 64, '상체를 들어 올리며 반동을 써요'], ['어깨는 귀에서 멀리', q => (q.elev || 0) <= 3, '어깨가 으쓱 올라가요']],
    cues: ['무릎을 살짝 굽히고 엉덩이를 뒤로 보내 상체를 약 45° 숙여요. 허리는 곧게.', '팔꿈치를 뒤·위로 끌어 바를 윗배(명치 아래)에 붙여요.', '상체 각도는 그대로, 천천히 팔을 펴요.'],
    mcue: '상체를 들어 올리고 허리를 말며 반동으로 당겨요',
    swap: ['원암 덤벨 로우', '시티드 로우 머신']
  },
  smcalf: {
    name: '스미스 카프 레이즈', load: 'smith', conc: 'down', smith: { off: .9, gx: 2.45 }, track: 'weight', range: [12, 15], camD: 52, camY: -1,
    desc: '발판에 발 앞쪽만 올리고, 바를 승모근에 얹은 채 뒤꿈치를 끝까지 들었다 내리기',
    hold: { t: '오버핸드 · 어깨보다 조금 넓게', how: ['바는 상부 승모근에 얹고 손은 바가 구르지 않게만 잡아요. 손목은 곧게.'], bad: '손으로 바를 밀어 올리면 종아리 대신 팔이 일해요.' },
    setup: { title: '머신 세팅', steps: [['발판', '바 아래에 스텝 박스나 원판(약 5~10cm)을 놓고 발 앞쪽(엄지발가락 뿌리)만 올려요. 뒤꿈치는 공중에.'], ['바 높이', '발판 위에 섰을 때 무릎을 살짝 굽혀 바가 승모근에 닿는 높이에 걸어요.'], ['안전 스토퍼', '뒤꿈치를 가장 낮게 내렸을 때 바보다 조금 아래.'], ['발', '골반너비, 발끝은 정면. 바는 발 앞쪽(볼) 위에 오게.']] },
    stance: { x: 1.3, rot: 0 },
    box: { follow: true, at: X => { const f = X.bind('foot.L'); return { x: 0, top: X.ground + .7, h: .7, z: f.z + 1.75, w: 4.4, d: 1.5 }; } },
    phases: [['올리기', '엄지발가락 뿌리로 밀어 끝까지', 1.2, 'down'], ['멈춤', '맨 위에서 꾹', 1, 'hold'], ['내리기', '발판 아래로 천천히 늘이며', 2.5, 'up'], ['숨 고르기', '아래에서 1초 늘이기', 1, 'rest']],
    pose(t, mk) {   // 무릎은 살짝 풀어 고정, 발목만 움직임. 아래: 뒤꿈치가 발판보다 낮게(늘이기)
      return mk ? { knee: 4 + 14 * t, hip: 4 + 10 * t, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-15, 30], plat: .7, heel: 4 + 14 * t, heelRise: true, heelS: { L: 4 + 14 * t, R: 4 + 14 * t }, kneeIn: 0 }
        : { knee: 4, hip: 4, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-15, 30], plat: .7, heel: -10 + 46 * t, heelRise: true, heelS: { L: -10 + 46 * t, R: -10 + 46 * t } };
    },
    roles: ph => ph === 'down' || ph === 'hold' ? { calf: 'T', abs: 'G', erector: 'G', glute: 'G' } : { calf: 'R', abs: 'G', erector: 'G', glute: 'G' },
    checks: [['끝까지 들기', q => (q.heel || 0) >= 25, '뒤꿈치를 반만 들어요'], ['무릎은 고정', q => q.knee <= 8, '무릎을 굽혔다 펴며 반동을 써요']],
    cues: ['발판에 발 앞쪽만 올리고, 바를 승모근에 얹어 무릎은 살짝만 풀어요.', '엄지발가락 뿌리로 밀며 뒤꿈치를 끝까지 들어 1초 멈춰요.', '뒤꿈치를 발판 아래로 천천히 내려 종아리를 늘여요.'],
    mcue: '무릎을 굽혔다 펴며 반동으로 튕기고, 반만 들어요',
    swap: ['맨몸 카프 레이즈']
  },
  bwcalf: {
    name: '맨몸 카프 레이즈', load: 'none', conc: 'down', track: 'reps', reps: '15~20회', camD: 52, camY: -1,
    desc: '계단이나 스텝에 발 앞쪽만 올리고 뒤꿈치를 끝까지 들었다 내리기',
    hold: { t: '손끝만 벽에 · 균형용', how: ['벽이나 난간에 손끝만 가볍게 대요. 체중을 싣지 않아요.'], bad: '손으로 벽을 짚고 버티면 종아리가 덜 일해요.' },
    setup: { title: '시작 세팅', steps: [['발판', '계단·스텝 박스 끝에 발 앞쪽(엄지발가락 뿌리)만 올려요. 뒤꿈치는 공중에.'], ['균형', '벽이나 난간에 손끝만 가볍게 대요. 기대지 않아요.'], ['발', '골반너비, 발끝은 정면.']] },
    stance: { x: 1.3, rot: 0 },
    box: { follow: true, at: X => { const f = X.bind('foot.L'); return { x: 0, top: X.ground + .7, h: .7, z: f.z + 1.75, w: 4.4, d: 1.5 }; } },
    phases: [['올리기', '엄지발가락 뿌리로 밀어 끝까지', 1.2, 'down'], ['멈춤', '맨 위에서 꾹', 1, 'hold'], ['내리기', '발판 아래로 천천히 늘이며', 2.5, 'up'], ['숨 고르기', '아래에서 1초 늘이기', 1, 'rest']],
    pose(t, mk) {   // 무릎은 살짝 풀어 고정, 발목만 움직임. 아래: 뒤꿈치가 발판보다 낮게(늘이기)
      return mk ? { knee: 4 + 14 * t, hip: 4 + 10 * t, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-15, 30], plat: .7, heel: 4 + 14 * t, heelRise: true, heelS: { L: 4 + 14 * t, R: 4 + 14 * t }, kneeIn: 0 }
        : { knee: 4, hip: 4, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-15, 30], plat: .7, heel: -10 + 46 * t, heelRise: true, heelS: { L: -10 + 46 * t, R: -10 + 46 * t } };
    },
    roles: ph => ph === 'down' || ph === 'hold' ? { calf: 'T', abs: 'G', erector: 'G', glute: 'G' } : { calf: 'R', abs: 'G', erector: 'G', glute: 'G' },
    checks: [['끝까지 들기', q => (q.heel || 0) >= 25, '뒤꿈치를 반만 들어요'], ['무릎은 고정', q => q.knee <= 8, '무릎을 굽혔다 펴며 반동을 써요']],
    cues: ['스텝에 발 앞쪽만 올리고 벽에 손끝을 대요. 무릎은 살짝만 풀어요.', '엄지발가락 뿌리로 밀며 뒤꿈치를 끝까지 들어 1초 멈춰요.', '뒤꿈치를 발판 아래로 천천히 내려 종아리를 늘여요.'],
    mcue: '무릎을 굽혔다 펴며 반동으로 튕기고, 반만 들어요',
    swap: ['스미스 카프 레이즈']
  },
  sideplank: {
    name: '사이드 플랭크', load: 'none', conc: 'down', free: true, view: 'front', track: 'reps', reps: '좌우 20~30초', sets: 2, camD: 50, camY: -5.5, camZ: 0,
    desc: '옆으로 누워 팔꿈치와 발로 버티며 머리부터 발까지 일직선 만들기',
    hold: { t: '팔꿈치 · 어깨 바로 아래', how: ['아래쪽 팔꿈치를 어깨 바로 아래에, 전완은 몸 앞쪽으로 바닥에 대요. 주먹은 가볍게, 손목은 곧게.'], bad: '팔꿈치가 어깨보다 앞이나 머리 쪽에 있으면 어깨가 귀 쪽으로 솟아요.' },
    setup: { title: '시작 세팅', steps: [['눕기', '매트에 옆으로 누워 다리를 곧게 펴고 위쪽 발을 아래 발 위에 포개요. 힘들면 위쪽 발을 앞에 내려놓아요.'], ['팔', '팔꿈치는 어깨 바로 아래, 위쪽 손은 골반에.'], ['더 쉽게', '무릎을 90°로 굽혀 무릎으로 버티는 사이드 플랭크부터.']] },
    phases: [['들기', '숨을 내쉬며 골반을 위로', 1.5, 'down'], ['버티기', '머리~발 일직선, 숨은 편하게', 4, 'hold'], ['내리기', '골반을 천천히 바닥으로', 1.5, 'up'], ['쉬기', '반대쪽도 같은 시간', 1, 'rest']],
    pose(t, mk) { return { pw: 0, hipS: { L: 0, R: 0 }, kneeS: { L: 0, R: 0 }, ankS: { L: 0, R: 0 }, L: 0, T: 0, C: 0, P: 0, sag: mk ? 22 - 10 * t : 22 * (1 - t), elev: mk ? 10 * t : 0 }; },
    place: (q, X) => ({ pt: X.wp('root'), to: X.wp('root') }),
    hands(q, X) {   // 서 있는 자세 기준: 왼팔 = 옆으로 90° 벌려 팔꿈치(굴린 뒤 바닥), 전완은 앞으로 / 오른손 = 골반 위
      const A = X.arm('L'), sh = X.wp('upperarm01.L'), up = (q.elev || 0) * .02;
      const HL = sh.clone().add(X.V(A.l1 * .98 + .35, up, A.l2 + A.gc * .7)), hp = X.wp('upperleg01.R');
      return { L: { H: HL, x: X.V(0, 0, 1), palm: X.V(1, 0, 0) }, R: { H: hp.clone().add(X.V(-1.0, 1.0, .5)), x: X.V(.2, -1, .3), palm: X.V(1, 0, 0) },
        pole: s => s === 'L' ? X.V(1, 0, -1.2) : X.V(-1, 0, -.6) };
    },
    roll: (q, X) => ({ a: 'lowerarm01.L', b: 'foot.L', h: .6, ab: { L: -4 - (q.sag || 0), R: 20 - (q.sag || 0) } }),
    roles: ph => ph === 'rest' ? { abs: 'G', glute: 'G', delt: 'G' } : { abs: 'T', glute: 'T', delt: 'G', adduct: 'G' },
    checks: [['머리~발 일직선', q => (q.sag || 0) <= 4, '골반이 바닥 쪽으로 처져요'], ['어깨는 귀에서 멀리', q => (q.elev || 0) <= 3, '아래쪽 어깨가 귀 쪽으로 솟아요']],
    cues: ['팔꿈치를 어깨 바로 아래에 두고 옆으로 누워 발을 포개요.', '숨을 내쉬며 골반을 들어 머리~발을 일직선으로, 바닥을 팔꿈치로 밀어요.', '그대로 버틴 뒤 천천히 내리고, 반대쪽도 같은 시간.'],
    mcue: '골반이 처지고 아래쪽 어깨가 귀 쪽으로 솟아요',
    swap: ['데드버그', '버드독']
  },
  dbcurl: {
    grip: 1, name: '덤벨 컬', load: 'none', conc: 'down', prop: 'dbs', track: 'weight', range: [10, 12], camD: 48, camY: 0,
    desc: '팔꿈치를 옆구리에 고정하고 덤벨을 어깨 쪽으로 감아 올리기',
    grips: [
      { k: 'under', name: '언더핸드', t: '언더핸드 · 손바닥이 앞', how: ['덤벨 손잡이 가운데를 손바닥이 앞을 보게 잡고 엄지까지 감싸요.', '손목은 전완과 일직선. 위로 감거나 뒤로 젖히지 않아요.'], bad: '손목을 몸 쪽으로 말아 올리면 이두 대신 전완이 먼저 지쳐요.' },
      { k: 'hammer', name: '해머', t: '해머 컬 · 손바닥이 서로 마주 봄', how: ['덤벨을 망치 쥐듯 세로로, 손바닥이 몸 쪽을 보게 잡아요.', '손목은 곧게. 상완근·상완요골근까지 같이 써요. 손목이 불편한 분께 좋아요.'], bad: '덤벨을 몸 앞으로 휘두르면 어깨가 대신 들어요.' }
    ],
    setup: { title: '시작 세팅', steps: [['서기', '발은 골반너비, 무릎은 살짝 풀고 배에 힘.'], ['팔', '팔을 몸 옆에 늘어뜨리고 팔꿈치를 옆구리에 가볍게 붙여요.']] },
    stance: { x: 1.45, rot: 6 },
    phases: [['올리기', '팔꿈치는 그 자리, 전완만 위로', 1.5, 'down'], ['멈춤', '이두를 꾹', .5, 'hold'], ['내리기', '팔이 거의 펴질 때까지 천천히', 2.5, 'up'], ['숨 고르기', '', .6, 'rest']],
    pose(t, mk) { return mk ? { knee: 6, hip: -4 - 8 * t, L: -6 * t, T: -6 * t, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], fl: t } : { knee: 6, hip: 0, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15] }; },
    hands(q, X) {   // 팔꿈치는 어깨 아래(살짝 앞)에 고정, 전완만 0° → 약 135° 굽힘. 손바닥은 전완의 앞쪽
      const o = {}, t = q.t || 0, fl = q.fl || 0, ham = (X.grip() || {}).k === 'hammer';
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, A = X.arm(s), sh = X.wp('upperarm01.' + s);
        const ua = X.V(0, -1, .08 + fl * .55).normalize(), E = sh.clone().add(ua.multiplyScalar(A.l1)).add(X.V(sg * .15, 0, 0));   // 실수: 팔꿈치가 앞으로 딸려 나옴
        const a = (8 + 127 * t) * Math.PI / 180, dir = X.V(0, -Math.cos(a), Math.sin(a)), palm = ham ? X.V(-sg, 0, 0) : X.V(0, Math.sin(a), Math.cos(a));
        o[s] = { H: E.clone().add(dir.clone().multiplyScalar((A.l2 + A.gc) * .97)), x: dir, palm };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * .05, -1, -.3); return o;
    },
    roles: ph => ph === 'down' || ph === 'hold' ? { bicep: 'T', forearm: 'R', abs: 'G' } : { bicep: 'T', forearm: 'B', abs: 'G' },
    checks: [['팔꿈치는 옆구리에', q => !q.fl, '팔꿈치가 앞으로 따라 나와요'], ['몸통은 그대로', q => (q.hip || 0) >= -3, '몸을 뒤로 젖히며 반동을 써요']],
    cues: ['팔꿈치를 옆구리에 붙이고 덤벨을 들어요. 손바닥은 앞(해머 컬은 몸 쪽).', '팔꿈치는 그 자리에 두고 전완만 감아 올려요.', '팔이 거의 펴질 때까지 천천히 내려요.'],
    mcue: '몸을 뒤로 젖히며 반동을 쓰고 팔꿈치가 앞으로 딸려 나와요',
    swap: []
  },
  dboh: {
    name: '덤벨 오버헤드 익스텐션', load: 'none', prop: 'dbv', seated: true, ubench: true, backH: 4.4, track: 'weight', range: [10, 12], camD: 50, camY: 1.5,
    desc: '덤벨 하나를 세로로 세워 두 손바닥으로 받치고, 머리 뒤로 내렸다 위로 펴기',
    hold: { t: '두 손바닥으로 받치기 · 덤벨은 항상 세로', how: ['덤벨을 세로로 세우고 위쪽 원판 아래를 두 손바닥으로 받쳐요. 두 손을 겹치고 엄지와 검지로 손잡이를 다이아몬드 모양으로 감싸요.', '손가락은 쫙 펴서 원판을 넓게 받쳐요. 덤벨은 내릴 때도 올릴 때도 세로를 유지해요.'], bad: '덤벨이 기울면 한쪽 손목에 무게가 쏠리고 떨어뜨릴 수 있어요. 손목이 불편하면 손잡이를 양손으로 감싸 쥐거나 덤벨 두 개(손바닥 마주 보게)로 바꿔요.' },
    setup: { title: '시작 세팅', steps: [['벤치', '등받이가 어깨 높이까지 오는 짧은 벤치를 80~85°로 세워요. 등받이가 머리보다 높으면 덤벨이 등받이에 걸려요.'], ['시작', '덤벨을 세로로 허벅지에 세워 위 원판을 두 손바닥으로 받친 뒤, 가슴 앞을 지나 머리 위로 들어 올려요. 팔꿈치는 정면.']] },
    phases: [['내리기', '팔꿈치는 그대로, 머리 뒤로 천천히', 2.5, 'down'], ['아래에서', '삼두가 늘어난 채 잠깐', .5, 'hold'], ['펴기', '숨 내쉬며 위로 곧게', 1.5, 'up'], ['위에서', '팔꿈치 살짝 여유', .6, 'rest']],
    pose(t, mk) { return { lean: 8, P: 0, L: mk ? -14 * t : -2, T: 0, C: 0, elev: 0, fl: mk ? t : 0 }; },
    hands(q, X) {   // 위팔은 거의 수직(살짝 앞), 전완만 약 6°(위) → 115°(머리 뒤). 덤벨은 늘 세로, 위 원판 아래를 두 손바닥이 받침
      const o = { post: {} }, t = q.t || 0, fl = q.fl || 0, a = (6 + 109 * t) * Math.PI / 180, dir = X.V(0, Math.cos(a), -Math.sin(a)), E = {}, W = {}, pc = [];
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, A = X.arm(s), sh = X.wp('upperarm01.' + s); E[s] = sh.clone().add(X.V(-sg * (.22 - fl * .8), 1, .2).normalize().multiplyScalar(A.l1)); }   // 실수: 팔꿈치가 옆으로 벌어짐
      const Em = E.L.clone().add(E.R).multiplyScalar(.5), l2 = X.arm('L').l2;
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, A = X.arm(s), N = X.V(0, 1, 0);
        W[s] = Em.clone().add(dir.clone().multiplyScalar(l2 * .97)).add(X.V(sg * (.32 + fl * .5), 0, 0));
        const fa = W[s].clone().sub(E[s]).normalize(), F = X.V(sg * .4, 0, -.92).add(fa.clone().multiplyScalar(.3)).normalize();   // 손가락은 뒤·바깥, 전완 쪽으로 살짝 세워 손목 젖힘을 약 60~70°로
        o[s] = { H: W[s].clone().add(fa.clone().multiplyScalar(A.gc)), x: fa, palm: X.V(-sg, 0, 0) }; o.post[s] = { F, N };
        pc.push(W[s].clone().add(F.clone().multiplyScalar(.42)).add(N.clone().multiplyScalar(.12)));
      }
      const P = pc[0].add(pc[1]).multiplyScalar(.5); o.db = X.V(0, P.y + .1 - .39, P.z);   // 위 원판 아랫면 = 손바닥
      o.pole = s => X.V((s === 'L' ? 1 : -1) * (.6 + fl * 1.2), .4, 1); return o;
    },
    roles: ph => ph === 'up' || ph === 'rest' ? { tricep: 'T', abs: 'G', delt: 'G', forearm: 'G' } : { tricep: 'R', abs: 'G', delt: 'G', forearm: 'G' },
    checks: [['팔꿈치는 정면', q => !q.fl, '팔꿈치가 옆으로 벌어져요'], ['허리는 등받이에', q => (q.L || 0) >= -6, '허리를 젖혀 갈비뼈가 들려요']],
    cues: ['덤벨을 세로로 세워 위 원판을 두 손바닥으로 받치고 머리 위로. 팔꿈치는 정면.', '팔꿈치는 그 자리, 덤벨이 세로인 채로 머리 뒤로 천천히 내려요.', '숨 내쉬며 팔꿈치를 펴 위로 곧게 올려요.'],
    mcue: '팔꿈치가 옆으로 벌어지고 허리를 젖혀요',
    swap: ['케이블 푸시다운', '인클라인 푸시업']
  },

  tspine: {
    name: '흉추 회전', load: 'none', quad: true, headHand: 'R', view: 'front', track: 'reps', reps: '좌우 8회', sets: 1, camD: 40,
    desc: '네발 자세에서 한 손을 머리 뒤에 두고 팔꿈치를 바닥 쪽에서 천장 쪽으로 열기',
    hold: { t: '손바닥 짚기 + 머리 뒤 손', how: ['짚는 손은 어깨 바로 아래, 손가락을 넓게 펴고 바닥을 밀어요. 다른 손은 손끝을 뒤통수에 가볍게.'], bad: '머리 뒤 손으로 목을 당기면 목이 꺾여요.' },
    setup: { title: '시작 세팅', steps: [['네발', '손은 어깨 아래, 무릎은 골반 아래. 등은 평평하게.'], ['골반 고정', '엉덩이를 살짝 뒤꿈치 쪽으로 보내면 허리가 덜 돌고 등(흉추)만 돌아가요.']] },
    phases: [['열기', '숨 들이마시며 팔꿈치를 천장 쪽으로', 2.5, 'cat'], ['멈춤', '시선은 팔꿈치를 따라', 1, 'hold'], ['닫기', '숨 내쉬며 팔꿈치를 짚은 팔 쪽으로', 2.5, 'back'], ['쉬기', '', .6, 'rest0']],
    pose(t, mk) {
      const c = Math.max(0, t);
      return mk ? { P: 6 * c, L: -14 * c, T: 0, C: -10 * c, scap: 0, knee: 90, ank: -45, lift: 'R', rot: 20 - 40 * c }
        : { P: 0, L: 0, T: 0, C: 0, scap: 0, knee: 90, ank: -45, lift: 'R', rot: 25 - 70 * c };
    },
    roles: () => ({ erector: 'B', trap: 'T', abs: 'G', delt: 'G', tricep: 'G' }),
    checks: [['등(흉추)에서 돌리기', () => true, ''], ['허리는 그대로', q => (q.L || 0) >= -6, '허리가 꺾이며 골반이 같이 돌아가요']],
    cues: ['네발 자세에서 한 손을 뒤통수에, 짚는 손은 어깨 아래.', '숨을 들이마시며 팔꿈치를 천장 쪽으로 열고, 시선은 팔꿈치를 따라요.', '숨 내쉬며 팔꿈치를 짚은 팔 쪽으로 닫아요. 반대쪽도 같은 횟수.'],
    mcue: '허리를 꺾고 골반이 같이 돌아가며 반만 열려요',
    swap: ['캣카우', '벽 천사']
  },
  hipflex: {
    name: '고관절 굴곡근 스트레칭', load: 'none', free: true, stance: { x: 1.45, rot: 4 }, track: 'reps', reps: '좌우 30초', sets: 1, camD: 50,
    desc: '한쪽 무릎을 꿇고 꼬리뼈를 말아 넣어, 뒤쪽 다리 골반 앞을 늘이기',
    hold: { t: '손은 골반에', how: ['손은 골반 위에 가볍게. 엉덩이 앞이 늘어나는지 손으로 느껴요.'], bad: '손으로 앞 무릎을 짚고 기대면 허리가 꺾여요.' },
    setup: { title: '시작 세팅', steps: [['무릎', '뒤 무릎 밑에 매트나 수건을 접어 깔아요.'], ['자세', '앞발은 무릎이 발목 위에 오게, 뒤 무릎은 골반 바로 아래보다 살짝 뒤. 상체는 세워요.']] },
    phases: [['말아 넣기', '꼬리뼈를 말아 넣고 뒤쪽 엉덩이를 조여요', 2.5, 'down'], ['버티기', '숨은 편하게, 골반 앞이 늘어나요', 4, 'hold'], ['풀기', '', 1.5, 'up'], ['쉬기', '반대쪽도 같은 시간', .6, 'rest']],
    pose(t, mk) {   // 오른 무릎이 바닥(뒤), 왼발이 앞. 골반 뒤로 말기(후방경사) + 골반을 살짝 앞으로
      return mk ? { pw: 10 * t, L: -20 * t, T: 0, C: 0, P: 0, hipS: { L: 0, R: 0 }, kneeS: { L: 0, R: 0 }, ankS: { L: 0, R: 0 }, back: 'R', st: 1, dn: 1, sh: .9 * t, heelS: { R: 70, L: 0 } }
        : { pw: -12 * t, L: 12 * t, T: 0, C: -2 * t, P: 0, hipS: { L: 0, R: 0 }, kneeS: { L: 0, R: 0 }, ankS: { L: 0, R: 0 }, back: 'R', st: 1, dn: 1, sh: .5 * t, heelS: { R: 70, L: 0 } };
    },
    place: (q, X) => ({ pt: X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), to: X.V(0, -8.02 + .62 + X.legLen * .985 - 3.6, -2.8 + (q.sh || 0)) }),
    footFn(q, X, s) {
      const sg = s === 'L' ? 1 : -1, h = (q.heelS && q.heelS[s] || 0) * Math.PI / 180;
      return s === 'R' ? X.V(sg * 1.45, -8.02 + .62 + 1.45 * Math.sin(h), -6.6 - 1.45 * (1 - Math.cos(h))) : X.V(sg * 1.45, -8.02 + .62, .4);
    },
    hands(q, X) {
      const o = {}, hp = X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), fw = X.fwd(), up = X.up();
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, H = hp.clone().add(X.V(sg * 2.15, 0, 0)).add(up.clone().multiplyScalar(1.3)).add(fw.clone().multiplyScalar(.2)); o[s] = { H, x: X.V(0, -1, .3), palm: X.V(-sg, 0, 0) }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * 1, 0, -1); return o;
    },
    roles: ph => ph === 'rest' ? { quad: 'G', glute: 'G' } : { quad: 'B', glute: 'T', abs: 'G' },
    checks: [['꼬리뼈 말아 넣기', q => (q.pw || 0) <= 0, '허리가 꺾이고 골반이 앞으로 기울어요'], ['상체는 세운 채', () => true, '']],
    cues: ['한쪽 무릎을 꿇고 앞발은 무릎이 발목 위에 오게. 손은 골반에.', '꼬리뼈를 말아 넣으며 뒤쪽 엉덩이를 조여요. 골반은 살짝만 앞으로.', '허리를 꺾지 말고 30초 버틴 뒤 반대쪽.'],
    mcue: '허리를 꺾고 골반을 앞으로 쭉 밀어 허리만 늘어나요',
    swap: ['캣카우', '흉추 회전']
  },
  wallang: {
    name: '벽 천사', load: 'none', stance: { x: 1.45, rot: 6 }, view: 'front', track: 'reps', reps: '8회', sets: 1, camD: 46, camY: 1,
    desc: '벽에 등을 대고 팔을 W에서 Y로 벽을 따라 미끄러뜨리기',
    box: { at: X => ({ x: 0, top: X.ground + 18, z: X.bind('upperarm01.L').z + -1.64 - .15, w: 9, d: .3 }) },   // 벽은 고정(뒷면 = 등)
    hold: { t: '손등이 벽 · 손가락은 위', how: ['손등과 팔꿈치 뒤쪽을 벽에 대요. 손목은 곧게, 손가락은 천장 쪽.'], bad: '손등을 벽에 붙이려고 허리를 젖히면 효과가 없어요. 닿는 데까지만.' },
    setup: { title: '시작 세팅', steps: [['서기', '벽에서 발 한 개 길이만큼 떨어져 서서 엉덩이·등·뒤통수를 벽에 대요. 무릎은 살짝 풀어요.'], ['허리', '갈비뼈를 살짝 내려 허리와 벽 사이에 손바닥 하나 들어갈 정도로.']] },
    phases: [['올리기', '숨 들이마시며 벽을 따라 Y로', 3, 'down'], ['멈춤', '어깨는 귀에서 멀리', .6, 'hold'], ['내리기', '숨 내쉬며 팔꿈치를 옆구리 쪽으로 W', 3, 'up'], ['숨 고르기', '날개뼈를 아래로 모으기', .8, 'rest']],
    pose(t, mk) { return mk ? { knee: 8, hip: 0, L: -14 * t, T: -4 * t, C: 8 * t, P: 6 * t, ank: 0, elev: 14 * t, off: t } : { knee: 8, hip: 0, L: 0, T: 0, C: 0, P: 0, ank: 0, elev: 4 * t - 4 * (1 - t), off: 0 }; },
    hands(q, X) {   // 앞에서 본 면(벽)에서: 위팔 벌림 약 70°(W, 팔꿈치 90°) → 약 155°(Y, 팔 거의 폄)
      const o = {}, t = q.t || 0, off = q.off || 0, th = (70 + 85 * t) * Math.PI / 180, al = (0 + 22 * t) * Math.PI / 180;
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, A = X.arm(s), sh = X.wp('upperarm01.' + s), wz = X.bind('upperarm01.L').z - 1.64 + .52 + off * 1.1;   // 실수: 손이 벽에서 떨어짐
        const E = sh.clone().add(X.V(sg * Math.sin(th), -Math.cos(th), 0).multiplyScalar(A.l1)); E.z = wz;
        const dir = X.V(sg * Math.sin(al), Math.cos(al), 0), H = E.clone().add(dir.clone().multiplyScalar((A.l2 + A.gc) * .97)); H.z = wz;
        o[s] = { H, x: H.clone().sub(E).normalize(), palm: X.V(0, 0, 1) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1), -.3, 0); return o;
    },
    roles: ph => ph === 'rest' ? { trap: 'G', delt: 'G' } : { trap: 'T', delt: 'G', pec: 'B', abs: 'G' },
    checks: [['허리는 벽 가까이', q => (q.L || 0) >= -6, '허리를 젖혀 갈비뼈가 들려요'], ['어깨는 귀에서 멀리', q => (q.elev || 0) <= 6, '어깨가 으쓱 올라가요']],
    cues: ['엉덩이·등·뒤통수를 벽에 대고, 팔꿈치 90°로 손등을 벽에(W).', '숨 들이마시며 손등이 벽을 스치듯 위로 미끄러뜨려 Y.', '숨 내쉬며 날개뼈를 아래로 모아 팔꿈치를 옆구리 쪽으로 내려요.'],
    mcue: '허리를 젖히고 어깨가 으쓱 올라가며 손이 벽에서 떨어져요',
    swap: ['밴드 풀 어파트', '페이스 풀']
  },
  breath: {
    name: '횡격막 호흡', load: 'none', guide: { kind: 'breath', count: 10, pace: [4, 6] }, track: 'reps', reps: '10호흡(약 2분)', sets: 1,
    desc: '누워서 배와 옆구리가 360°로 부풀었다 가라앉게 천천히 숨쉬기',
    setup: { title: '자세', steps: [['눕기', '바닥에 등을 대고 누워 무릎을 세우고, 발은 골반너비로 바닥에.'], ['손', '한 손은 가슴, 한 손은 배꼽 위에 올려요. 가슴 손은 거의 움직이지 않게.'], ['리듬', '원이 커질 때 4초 들이마시고, 작아질 때 6초 내쉬어요. 이렇게 10번. 내쉬는 숨이 더 길게.']] },
    cues: ['코로 4초 들이마시며 배와 옆구리, 등 아래까지 360°로 부풀려요. 어깨와 가슴은 그대로.', '입을 살짝 오므려 6초 동안 길게 내쉬며 갈비뼈가 아래로 내려가는 것을 느껴요.', '어지러우면 잠시 평소처럼 숨쉬고 다시 시작해요.'],
    roles: () => ({ abs: 'T' }), swap: ['캣카우'], mcue: ''
  },
  incwalk: {
    name: '인클라인 걷기', load: 'none', guide: { kind: 'walk', min: 20, info: [['5~10%', '경사'], ['4.5~5.5', '속도 km/h'], ['20분', '시간']] }, track: 'reps', reps: '20분', sets: 1,
    desc: '트레드밀 경사를 올리고 대화가 가능한 빠르기로 걷기',
    setup: { title: '트레드밀 세팅', steps: [['시작', '경사 0%, 속도 3~4km/h로 2~3분 걸으며 몸을 데워요.'], ['경사·속도', '경사 5~10%, 속도 4.5~5.5km/h. 숨이 차지만 짧은 대화는 되는 정도(10점 중 5~6).'], ['마무리', '마지막 2~3분은 경사 0%로 천천히 걸으며 숨을 골라요.']], tip: '손잡이를 잡고 몸을 뒤로 기대면 운동 효과가 줄고 허리가 굽어요. 팔을 자연스럽게 흔들어요.' },
    cues: ['몸은 세우고 시선은 앞, 손잡이는 잡지 않아요.', '발뒤꿈치부터 닿고 발끝으로 밀어내며 보폭은 평소처럼.', '무릎이나 정강이가 아프면 경사를 먼저 낮춰요.'],
    roles: () => ({ glute: 'T', calf: 'T', ham: 'G', quad: 'G' }), swap: [], mcue: ''
  },
  cpush: {
    grip: 1, name: '케이블 푸시다운', load: 'none', cpush: true, conc: 'down', track: 'weight', range: [10, 15], stance: { x: 1.4, rot: 4 }, camD: 50, camY: 1,
    desc: '위 도르래의 손잡이를 팔꿈치는 옆구리에 둔 채 아래로 밀어 내리기',
    grips: [
      { k: 'rope', name: '로프', t: '로프 · 손바닥이 서로 마주 봄', how: ['로프 끝 매듭 바로 위를 엄지가 위로 오게 쥐어요.', '내리면서 양손을 바깥으로 살짝 벌려 끝에서 주먹이 허벅지 옆으로 가게. 손목은 곧게.'], bad: '끝에서 손목을 꺾어 벌리면 삼두 대신 손목에 힘이 들어가요.' },
      { k: 'bar', name: '일자바', t: '오버핸드 · 손등이 위, 어깨너비', how: ['바를 손등이 위로 오게 어깨너비로 잡고 엄지까지 감싸요.', '손목은 전완과 일직선. 바가 손바닥 아래쪽(손목 주름 바로 위)에 걸리게.'], bad: '손가락 끝으로 걸어 잡으면 끝에서 손목이 뒤로 젖혀져요.' },
      { k: 'v', name: 'V바', t: 'V바(ㅅ자) · 손바닥이 비스듬히 마주 봄', how: ['V바 양쪽 손잡이를 엄지가 위로 오게 잡아요. 두 손이 가까워 팔꿈치를 옆구리에 붙이기 쉬워요.', '손목은 곧게, 바는 몸 가까이 수직으로 내려와요.'], bad: '몸이 바 위로 덮이게 숙이면 몸무게로 누르게 돼요.' }
    ],
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '가장 위(머리보다 높게)에 맞춰요.'], ['손잡이', '로프·일자바·V바 중 하나를 고리에 걸어요(그립 칸에서 바꿔 볼 수 있어요).'], ['서는 위치', '케이블 앞에 한 발짝 떨어져 서서 발은 골반너비, 무릎은 살짝. 상체는 10~15°만 살짝 숙여요.'], ['시작 자세', '팔꿈치를 옆구리에 붙이고, 전완이 바닥과 거의 수평인 데서 시작해요.']] },
    phases: [['밀어 내리기', '팔꿈치는 옆구리에, 손만 아래로', 1.5, 'down'], ['멈춤', '팔을 거의 펴고 삼두를 꾹', .6, 'hold'], ['올리기', '전완이 수평보다 조금 위까지 천천히', 2.5, 'up'], ['숨 고르기', '', .6, 'rest']],
    pose(t, mk) { return mk ? { knee: 14, hip: 12 + 14 * t, L: 6 * t, T: 10 * t, C: 0, P: 0, ank: 4, elev: 8 * t, fl: t } : { knee: 12, hip: 12, L: 0, T: 0, C: 0, P: 0, ank: 4, elev: -2, scap: -4, fl: 0 }; },
    hands(q, X) {   // 위팔은 거의 수직(살짝 앞), 팔꿈치는 옆구리. 전완만 약 90°(수평) → 약 5°(거의 폄)
      const t = q.t || 0, fl = q.fl || 0, g = (X.grip() || { k: 'rope' }).k, o = {}, ph = (92 - 76 * t) * Math.PI / 180;
      const f = X.V(0, -Math.cos(ph), Math.sin(ph)), hw = g === 'bar' ? 1.3 : g === 'v' ? .42 : .45 + .55 * t;
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, A = X.arm(s), sh = X.wp('upperarm01.' + s), ua = X.V(sg * .06, -1, .24 + fl * .9).normalize();   // 실수: 팔꿈치가 앞으로 딸려 나옴
        const E = sh.clone().add(ua.multiplyScalar(A.l1)), H = E.clone().add(f.clone().multiplyScalar((A.l2 + A.gc) * .96)); H.x = sg * hw;
        const fx = H.clone().sub(E).normalize();
        const palm = g === 'bar' ? X.V(0, -Math.sin(ph), -Math.cos(ph)) : g === 'v' ? X.V(-sg * .8, -Math.sin(ph) * .5, -Math.cos(ph) * .5).normalize() : X.V(-sg, -Math.sin(ph) * .15 * (1 - t), -.2 * t).normalize();
        o[s] = { H, x: fx, palm };
      }
      const pul = X.V(0, X.bind('upperarm01.L').y + 5.2, X.bind('upperarm01.L').z + 2.6), mid = o.L.H.clone().add(o.R.H).multiplyScalar(.5);
      const toP = pul.clone().sub(mid).normalize(), att = g === 'bar' ? mid.clone().add(X.V(0, .05, 0)) : mid.clone().add(toP.multiplyScalar(g === 'v' ? .75 : 1.1));
      o.cable = { L: o.L.H.clone(), R: o.R.H.clone(), att, pul, type: g, len0: 4 };
      o.pole = s => X.V((s === 'L' ? 1 : -1) * .15, -.2, -1); return o;
    },
    roles: ph => ph === 'down' || ph === 'hold' ? { tricep: 'T', forearm: 'G', abs: 'G', lat: 'G' } : { tricep: 'R', forearm: 'G', abs: 'G', lat: 'G' },
    checks: [['팔꿈치는 옆구리에', q => !q.fl, '팔꿈치가 앞으로 나와 어깨로 눌러요'], ['상체는 살짝만', q => (q.hip || 0) <= 16, '몸을 숙여 몸무게로 눌러요']],
    cues: ['도르래를 가장 위로, 팔꿈치를 옆구리에 붙이고 상체는 살짝만 숙여요.', '팔꿈치는 그 자리, 손만 아래로 밀어 팔을 거의 펴요. 로프는 끝에서 살짝 벌려요.', '전완이 수평보다 조금 위까지 천천히 올라와요.'],
    mcue: '팔꿈치가 앞으로 나오고 몸을 숙여 몸무게로 눌러요',
    swap: ['덤벨 오버헤드 익스텐션']
  },
  rdl: {
    setup: {
      title: '시작 세팅',
      steps: [
        ['덤벨 고르기', '허리를 곧게 유지한 채 8~10회 할 수 있는 무게. 처음엔 가볍게.'],
        ['발 위치', '골반너비, 발끝은 정면. 무릎은 처음부터 살짝만 굽힌 채 고정해요.'],
        ['덤벨 위치', '양손에 하나씩, 손바닥이 허벅지 쪽. 덤벨은 허벅지 앞에 붙여요.'],
        ['시작 전 확인', '가슴을 펴고 날개뼈를 살짝 모아 등을 고정, 배에 힘. 엉덩이를 뒤로 보내며 시작해요.']
      ]
    },
    hold: { t: '오버핸드 · 손바닥이 허벅지 쪽', how: ['손잡이를 손바닥 깊숙이(손가락 뿌리~손바닥 아래쪽) 두고 엄지까지 감싸 꽉 쥐어요.', '손목은 곧게. 안으로 말거나 뒤로 젖히지 않아요.', '팔은 힘을 빼고 갈고리처럼 매달아, 덤벨이 다리를 스치게 해요.'], bad: '덤벨을 감아올리듯 손목을 안으로 말면 전완이 먼저 지치고 손목에 부담이 가요.' },
    name: '덤벨 루마니안 데드리프트', load: 'hang', track: 'weight', range: [8, 12],
    desc: '덤벨 두 개를 허벅지에 붙여 들고 엉덩이를 뒤로 접었다 펴기',
    stance: { x: 1.45, rot: 0 },           // 골반 너비, 발끝 정면
    phases: [['내려가기', '엉덩이를 뒤로, 덤벨은 다리를 타고', 3, 'down'], ['멈춤', '햄스트링이 당기는 지점', 1, 'hold'], ['올라오기', '엉덩이를 앞으로 밀어요', 2, 'up'], ['숨 고르기', '무릎은 살짝 굽힌 그대로', 1, 'rest']],
    pose(t, mk) {   // 무릎은 처음부터 끝까지 약 15° 고정, 고관절만 접힘(약 80°)
      return mk ? { knee: 0, hip: 50 * t, L: 34 * t, T: 20 * t, C: -26 * t, P: -4 * t, ank: 'solve', ankRange: [-10, 14] }
        : { knee: 15, hip: 8 + 66 * t, L: -2 * t, T: -4 * t, C: 4 * t, P: 0, ank: 'solve', ankRange: [-6, 14], scap: -8 * t };   // 정강이는 수직~살짝 앞, 등 위쪽은 펴고 날개뼈 고정
    },
    roles: () => ({ ham: 'T', glute: 'T', erector: 'T', lat: 'T', trap: 'T', calf: 'G', forearm: 'G', abs: 'G' }),   // 후면 전체(햄스트링·둔근·척추기립근·광배근·승모근)
    checks: [
      ['허리 중립', q => q.L <= 15, '허리가 말려요'],
      ['등은 일자', q => q.T <= 12, '등이 둥글게 말려요'],
      ['무릎은 살짝 굽힌 채 고정', q => q.knee >= 8 && q.knee <= 22, '무릎을 쫙 펴서 허리에 부담이 가요'],
      ['덤벨은 다리에 붙여서', q => !q.drift, '덤벨이 다리에서 떨어져 허리에 부담이 가요']
    ],
    cues: [
      '발은 골반 너비. 덤벨은 손바닥이 허벅지를 보게 잡고 허벅지 앞에 붙여요.',
      '무릎을 아주 살짝(약 15°) 굽히고, 끝까지 그 각도로 고정해요. 쫙 펴서 잠그지 않아요.',
      '가슴을 펴고 겨드랑이로 덤벨을 몸 쪽으로 당겨 등 뒤쪽에 힘을 잡아요. 그대로 숙이며 덤벨이 허벅지 → 무릎을 스치듯 붙어 내려가요. 무릎은 뒤로 밀리지 않게(정강이는 거의 수직), 엉덩이는 필요한 만큼만 뒤로. 발바닥 전체(뒤꿈치 앞쪽)로 바닥을 꽉 눌러요.',
      '햄스트링이 당기는 곳(보통 무릎 높이~정강이 중간)에서 멈추고, 엉덩이를 앞으로 밀며 일어서요. 위에서 허리를 젖히지 않아요.'
    ],
    mcue: '무릎을 쫙 편 채 등이 말리고, 덤벨이 다리에서 떨어져 어깨 아래로 매달려요',
    swap: ['덤벨 굿모닝(가볍게)', '힙 쓰러스트', '백 익스텐션']
  },
  latpd: {
    setup: {
      steps: [
        ['허벅지 패드', '앉았을 때 허벅지 위를 패드가 꽉 눌러 고정하는 높이. 무릎은 약 90°, 발은 바닥에 평평하게. 당길 때 엉덩이가 뜨면 패드를 더 내려요.'],
        ['바 잡고 앉기', '서서 바를 먼저 잡고(그립 칸의 너비대로) 그대로 앉으며 허벅지를 패드 아래로 넣어요. 앉은 채 바를 잡으려고 몸을 들썩이지 않아요.'],
        ['앉는 위치', '도르래가 머리 바로 위~살짝 앞에 오게. 몸통을 약 15° 뒤로 기댔을 때 케이블이 쇄골 쪽으로 오는 자리예요.'],
        ['시작 전 확인', '팔은 쭉 폈지만 어깨가 귀까지 끌려 올라가지 않게, 가슴을 들고 배에 힘.']
      ],
      tip: '허벅지 패드가 헐거우면 무게에 몸이 들려 등 대신 반동을 쓰게 돼요.'
    },
    grips: [
      { k: 'over', name: '넓게 오버', t: '와이드 오버핸드 · 손바닥이 앞', wMul: 1.5, wTxt: '손 너비 = 어깨너비 약 1.5배', handle: 'h', push: 'pull',
        how: ['바를 손가락 뿌리~손바닥 아래쪽에 걸어 잡아요. 엄지는 바를 감싸도 되고 바 위에 올려도 돼요(편한 쪽으로).', '너비: 어깨너비의 약 1.5배. 기준은 바가 쇄골에 왔을 때 위에서·앞에서 봐도 전완이 바닥과 수직인 곳이에요. 바 끝 휜 곳을 무조건 잡지 않아요.', '어디로: 도르래에서 몸통 쪽(사선 뒤·아래)으로, 팔꿈치를 옆구리 쪽으로 끌어내려 바를 쇄골 앞까지.', '손목은 전완과 일직선. 손은 갈고리, 당기는 건 팔꿈치예요.'],
        bad: '너무 넓게 잡으면 전완이 바깥으로 기울어 당기는 거리가 짧아지고 어깨 앞쪽이 불편해져요.' },
      { k: 'under', name: '언더', t: '언더핸드 · 손바닥이 몸 쪽', wMul: 1, wTxt: '손 너비 = 어깨너비 정도', handle: 'h', push: 'pull',
        how: ['바를 손바닥이 얼굴 쪽을 보게 잡고, 엄지까지 감싸요.', '너비: 어깨너비 정도(그보다 살짝 좁아도 OK). 너무 넓으면 손목이 바깥으로 꺾여요.', '어디로: 팔꿈치를 몸 앞쪽 아래로 끌어내리며 바를 윗가슴(쇄골 아래)까지. 팔(이두)이 더 많이 도와요.', '손목은 뒤로 젖히지 말고 전완과 일직선, 새끼손가락 쪽에 힘을 줘요.'],
        bad: '곧은 바를 언더로 꽉 쥐면 팔꿈치 안쪽에 부담이 몰리기 쉬워요. 팔꿈치 안쪽이 불편하면 V바(뉴트럴)로 바꿔요.' },
      { k: 'vbar', name: 'V바 뉴트럴', t: 'V바 · 손바닥이 서로 마주 봄', wMul: .45, wTxt: '손 너비 = V바 손잡이 간격(좁게)', handle: 'v', push: 'pull',
        how: ['V바 손잡이 두 개를 손바닥이 마주 보게 잡고 엄지까지 감싸요.', '너비: 손잡이 간격 그대로(좁게). 손목·어깨가 가장 편한 그립이에요.', '어디로: 몸통을 살짝 더 뒤로 두고, 팔꿈치를 옆구리 뒤로 끌어내려 손잡이를 가슴뼈 위쪽까지.', '손목은 전완과 일직선. 손잡이가 손바닥 아래쪽에 걸리게.'],
        bad: '몸을 크게 젖혀 배 쪽으로 당기면 등 대신 반동으로 당겨요.' }
    ],
    name: '랫 풀다운', load: 'bar', seated: true, track: 'weight', range: [8, 12], conc: 'down', camY: 0, camZ: 1.5, camD: 58,
    desc: '머신에 앉아 머리 위 바를 윗가슴까지 당겼다 천천히 올리기',
    phases: [['당기기', '날개뼈 먼저 내리고, 팔꿈치를 아래로', 2, 'down'], ['멈춤', '바는 윗가슴 앞, 어깨는 귀에서 멀리', 1, 'hold'], ['올리기', '천천히 버티며 팔을 펴요', 3, 'up'], ['숨 고르기', '', 1, 'rest']],
    pose(t, mk) {   // 몸통은 약 12° 뒤로 고정, 날개뼈는 내리고 모으며 당김
      // 정상: 몸통 약 15° 뒤로 + 당길수록 가슴을 들어(흉추 신전) 쇄골이 케이블 선으로 들어옴
      return mk ? { lean: 15 + 20 * t, L: -6 * t, T: 0, C: -8, P: 0, elev: 10 - 2 * t, scap: -2 * t, low: 1.4 * Math.max(0, (t - .3) / .7) }
        : { lean: 15 - 2 * t, L: -3 * t, T: -24 * t, C: -6 + 6 * t, P: 0, elev: 10 - 15 * Math.min(1, t * 1.4), scap: -4 * t, low: 0 };
    },
    roles: ph => (ph === 'down' || ph === 'hold') ? { lat: 'T', trap: 'T', bicep: 'R', delt: 'G', forearm: 'G', abs: 'G' } : { lat: 'T', trap: 'T', bicep: 'B', delt: 'G', forearm: 'G', abs: 'G' },   // 광배근·승모근(중·하부)
    checks: [
      ['몸통은 살짝만 뒤로', q => (q.lean || 0) <= 20, '몸을 크게 젖혀 반동을 써요'],
      ['어깨는 귀에서 멀리', q => !((q.t || 0) > .6 && (q.elev || 0) > 3), '어깨가 귀 쪽으로 으쓱 올라가요'],
      ['바는 윗가슴(쇄골)까지', q => !((q.low || 0) > .3), '바가 배 쪽까지 내려가요'],
      ['팔꿈치는 옆구리 선까지', () => true, '']
    ],
    cues: [
      '허벅지를 패드 아래에 고정하고(무릎 약 90°), 바는 어깨너비보다 조금 넓게 손등이 위로 오게 잡아요.',
      '몸통은 약 15° 뒤로 기대고 가슴을 들어요. 케이블이 쇄골 쪽으로 오는 선이에요. 당기기 전에 날개뼈를 먼저 아래로 내려요.',
      '도르래에서 몸통 쪽(사선 뒤·아래)으로, 팔꿈치를 옆구리로 끌어내리며 바를 쇄골 앞까지. 팔꿈치는 옆구리 선에서 멈추고 등 뒤로 넘기지 않아요. 전완은 케이블과 일직선, 손목은 곧게.',
      '올릴 땐 천천히 버티며 팔을 끝까지 펴요. 배꼽까지 당기거나 목 뒤로 당기지 않아요.'
    ],
    mcue: '몸을 크게 젖혀 반동으로 당기고, 어깨가 귀 쪽으로 으쓱 올라가며 바가 배 쪽까지 내려와요',
    swap: ['어시스트 풀업', '밴드 랫 풀다운', '시티드 로우 머신']
  },
  chest: {
    setup: {
      steps: [
        ['의자 높이', '손잡이가 가슴 중간(가슴뼈 한가운데) 높이에 오게. 손잡이가 어깨 높이로 올라가면 어깨 앞쪽에 부담이 가요.'],
        ['손잡이 시작 위치', '시작할 때 손잡이가 가슴 앞면보다 뒤로 넘어가지 않게(조절 핀·발 레버가 있으면 사용). 너무 깊게 시작하면 어깨가 앞으로 말려요.'],
        ['등·발', '등과 날개뼈는 등받이에 붙이고, 허리는 자연스러운 곡선 그대로(등받이에 꾹 누르지 않아요). 발은 바닥에 평평하게, 무릎 약 90°.'],
        ['시작 전 확인', '날개뼈를 뒤·아래로 살짝 모은 채 고정, 손목은 곧게, 배에 힘.']
      ],
      tip: '발 레버가 있는 머신은 레버로 손잡이를 앞으로 보낸 뒤 잡고, 끝나면 다시 레버로 받쳐서 내려놓아요.'
    },
    grips: [
      { k: 'over', name: '가로 손잡이', t: '오버핸드(수평) 그립 · 손등이 위', wMul: 1.45, wTxt: '손 너비 = 어깨너비 약 1.3~1.5배', handle: 'h', push: 'fwd',
        how: ['가로 손잡이를 손바닥 아래쪽(손목 주름 바로 위)에 걸고 엄지까지 감싸요. 손가락 쪽에 걸지 않아요.', '너비: 어깨너비보다 양쪽 주먹 하나씩 넓게(약 1.3~1.5배). 기준은 위에서 봤을 때 전완이 미는 방향과 나란하고, 손이 팔꿈치 바로 앞에 오는 곳.', '어디로: 가슴뼈 한가운데 높이에서 정면으로 곧게. 위로 들거나 아래로 누르지 않아요.', '손목은 손등이 전완과 납작하게 이어지게. 팔꿈치는 어깨보다 살짝 아래(몸통과 약 45~60°).'],
        bad: '너무 넓게 잡으면 팔꿈치가 어깨 높이까지 벌어지고 손목이 바깥으로 꺾여 어깨 앞쪽에 부담이 가요.' },
      { k: 'neutral', name: '세로 손잡이', t: '뉴트럴 그립 · 손바닥이 서로 마주 봄', wMul: 1, wTxt: '머신 손잡이 너비 그대로', handle: 'v', push: 'fwd',
        how: ['세로 손잡이를 손바닥 아래쪽(엄지 뿌리의 두툼한 곳)에 대고 엄지까지 감싸 잡아요.', '너비: 머신 손잡이 그대로. 팔꿈치는 몸통에서 약 30~45° 벌어진 채 옆구리 가까이.', '어디로: 가슴뼈 한가운데 높이 그대로 정면으로 곧게. 손바닥 아래쪽으로 밀어요.', '손목은 전완과 일직선. 손잡이가 손목 바로 앞에 와서 힘이 전완을 따라 곧게 전달돼요.'],
        bad: '손잡이를 손가락으로만 쥐면 밀 때 손목이 뒤로 젖혀져요.' }
    ],
    name: '체스트 프레스', load: 'press', seated: true, track: 'weight', range: [8, 12], conc: 'down', camY: -.6, camZ: 1.2, camD: 44,
    desc: '머신에 앉아 가슴 중간 높이 손잡이를 앞으로 밀었다 천천히 돌아오기',
    phases: [['밀기', '가슴으로 앞을 향해 곧게', 2, 'down'], ['멈춤', '팔꿈치는 잠그지 않고 살짝 여유', 1, 'hold'], ['돌아오기', '손잡이가 가슴 높이까지 천천히', 3, 'up'], ['숨 고르기', '등은 등받이에 붙인 채', 1, 'rest']],
    pose(t, mk) {   // 등받이에 기대 약 5° 뒤로, 날개뼈는 뒤·아래로 고정
      return mk ? { lean: 5, L: -10 * t, T: 0, C: -4, P: 0, elev: 8 * t, scap: 12 * t, high: 1, flare: 1, lock: t > .75 }
        : { lean: 5, L: 0, T: 0, C: 0, P: 0, elev: -3, scap: -6, high: 0, flare: 0, lock: false };
    },
    roles: ph => (ph === 'down' || ph === 'hold') ? { pec: 'T', tricep: 'R', delt: 'R', abs: 'G', forearm: 'G' } : { pec: 'T', tricep: 'B', delt: 'B', abs: 'G', forearm: 'G' },   // 대흉근
    checks: [
      ['손잡이는 가슴 중간 높이', q => !q.high, '손잡이가 너무 높아 어깨로 밀어요'],
      ['팔꿈치는 몸통과 약 45°', q => !q.flare, '팔꿈치가 어깨 높이로 벌어져요'],
      ['어깨는 등받이에, 귀에서 멀리', q => (q.elev || 0) <= 3 && (q.scap || 0) <= 6, '어깨가 앞으로 말리고 으쓱 올라가요'],
      ['끝에서 팔꿈치 살짝 여유', q => !q.lock, '팔꿈치를 쫙 펴서 잠가요']
    ],
    cues: [
      '의자 높이를 맞춰 손잡이가 가슴 중간(가슴뼈 한가운데 높이)에 오게 해요. 발은 바닥에, 등은 등받이에 붙여요.',
      '어깨는 뒤·아래로 내려 등받이에 고정하고, 팔꿈치는 몸통과 약 45°로 둬요.',
      '전완을 미는 방향과 일직선으로 두고, 손잡이를 가슴 앞으로 곧게 밀어요. 끝에서 팔꿈치는 잠그지 않아요.',
      '천천히 돌아오며 손잡이가 가슴 높이에 오면 멈춰요. 그보다 뒤로 깊게 가면 어깨 앞쪽에 부담이 가요.'
    ],
    mcue: '손잡이가 어깨 높이라 팔꿈치가 벌어지고, 밀 때 어깨가 앞으로 말리며 으쓱 올라가요. 끝에서 팔꿈치도 잠가요',
    swap: ['인클라인 푸시업', '덤벨 벤치 프레스', '스미스 벤치 프레스']
  },
  facepull: {
    setup: {
      title: '케이블 세팅',
      steps: [
        ['도르래 높이', '눈~이마 높이. 너무 낮으면 어깨가 으쓱 올라가고, 너무 높으면 턱이 들려요.'],
        ['손잡이', '로프. 매듭 바로 앞을 엄지가 몸 쪽으로 오게 잡아요(그립 칸 참고).'],
        ['서는 거리', '팔을 쭉 뻗었을 때 무게가 바닥에서 살짝 떠 있는 거리까지 뒤로. 발은 어깨너비(또는 한 발 앞으로 엇갈려), 무릎은 살짝 굽혀요.'],
        ['시작 전 확인', '갈비뼈는 내리고 배에 힘, 몸통은 세운 채. 뒤로 젖히며 당기지 않아요.']
      ]
    },
    hold: { t: '오버핸드 로프 그립 · 엄지가 몸 쪽', how: ['로프 끝 매듭 바로 앞을 손등이 위로 오게 쥐고, 엄지는 몸 쪽을 향해요.', '손목은 처음부터 끝까지 곧게. 끝에서 도는 건 손목이 아니라 어깨예요.', '끝에서 어깨가 바깥으로 돌며 주먹이 귀 옆에 와요.'], bad: '손목만 뒤로 젖혀 돌리는 흉내를 내면 어깨는 안 돌고 손목만 꺾여요.' },
    name: '페이스 풀', load: 'rope', track: 'weight', range: [12, 16], conc: 'down', camY: .5, camZ: 2, camD: 50,
    desc: '눈높이 케이블의 로프를 얼굴 쪽으로 당기며 양손을 벌리기',
    stance: { x: 1.45, rot: 0 },
    phases: [['당기기', '팔꿈치를 어깨 높이로, 로프는 얼굴 쪽으로', 2, 'down'], ['멈춤', '주먹은 귀 옆, 날개뼈 모으기', 1, 'hold'], ['돌아가기', '천천히 팔을 앞으로', 3, 'up'], ['숨 고르기', '', 1, 'rest']],
    pose(t, mk) {   // 몸통은 곧게, 무릎은 살짝. 정상: 날개뼈 모으고 내림
      return mk ? { knee: 10, ank: 5, hip: 5 - 14 * t, L: -4 * t, T: 0, C: -4 * t, P: 0, elev: 9 * t, scap: -3 * t, drop: true }
        : { knee: 10, ank: 5, hip: 5, L: 0, T: -3 * t, C: 0, P: 0, elev: -3 * t, scap: -12 * t, drop: false };
    },
    roles: () => ({ delt: 'T', trap: 'T', bicep: 'G', forearm: 'G', erector: 'G', abs: 'G' }),   // 후면 삼각근·승모근(중·하부)·회전근개
    checks: [
      ['팔꿈치는 어깨 높이로', q => !q.drop, '팔꿈치가 떨어져 로우처럼 돼요'],
      ['로프는 얼굴 쪽으로', q => !q.drop, '가슴 쪽으로 당겨요'],
      ['끝에서 주먹은 귀 옆으로', q => !q.drop, '어깨가 바깥으로 돌지 않아요'],
      ['몸통은 곧게, 어깨는 내린 채', q => !q.drop, '몸을 젖히고 어깨를 으쓱해요']
    ],
    cues: [
      '도르래를 눈높이(또는 조금 위)에 맞추고 로프를 손등이 위로 오게 잡아요. 발은 골반 너비, 무릎은 살짝 굽혀요.',
      '몸통은 곧게, 어깨는 내린 채로. 팔꿈치를 어깨 높이로 들고 바깥으로 벌리며 당겨요.',
      '로프를 얼굴 쪽으로 당기면서 양손을 벌려요. 끝에서는 주먹이 귀 옆에 오도록 어깨를 바깥으로 돌려요.',
      '날개뼈를 모은 채 잠깐 멈추고, 천천히 팔을 앞으로 펴며 돌아가요. 무게는 가볍게, 반동 없이.'
    ],
    mcue: '팔꿈치가 떨어지고 몸을 뒤로 젖히며 로프를 가슴 쪽으로 당겨요. 어깨도 으쓱 올라가요',
    swap: ['밴드 페이스 풀', '리어 델트 플라이(덤벨)', '밴드 풀 어파트']
  },
  row: {
    name: '시티드 로우 머신', load: 'mrow', seated: true, thighDrop: 22, seatKnee: 72, seatAnk: 2, footY: .9, track: 'weight', range: [10, 12], conc: 'down', camY: 0, camZ: 2.5, camD: 58,
    desc: '가슴을 패드에 대고 앉아 손잡이를 가슴 쪽으로 당기기',
    setup: {
      steps: [
        ['의자 높이', '손잡이가 가슴 중간~아래(명치 위) 높이에 오게. 끝까지 당겼을 때 전완이 바닥과 거의 평행하면 맞는 높이예요. 손잡이가 어깨보다 높으면 어깨가 으쓱 올라가요. (로우 머신은 보통 생각보다 높게 앉아요)'],
        ['다리·발', '의자를 충분히 높여 허벅지가 앞으로 살짝 내려가는 대각선이 되게(무릎은 엉덩이보다 조금 아래). 발은 패드 아래 발받침에 올려요. 무릎은 90°로 꽉 접히지 않고 약 110°로 열리고, 고관절도 열려 골반을 세우고 가슴을 들 수 있어요.'],
        ['가슴 패드 거리', '가슴 중간(가슴뼈)을 패드에 댄 채 팔을 쭉 뻗었을 때, 손잡이가 손가락 끝에 겨우 걸리고 날개뼈가 살짝 앞으로 나오는 거리. 너무 가까우면 당기는 거리가 짧고 팔꿈치만 뒤로 빠져요.'],
        ['시작 전 확인', '가슴은 패드에, 허리는 곧게, 배에 힘. 손잡이를 잡고 날개뼈를 먼저 뒤·아래로 모았다가 당겨요.']
      ],
      tip: '의자가 낮아 무릎이 90°보다 접히면 골반이 뒤로 말려 상체를 세우기 어려워요. 그러면 등 대신 팔꿈치만 뒤로 보내게 돼요. 다리를 앞으로 쭉 내미는 게 아니라 의자를 올려서 고관절을 여는 거예요.'
    },
    grips: [
      { k: 'v', name: '세로 손잡이', t: '뉴트럴 그립 · 손바닥이 서로 마주 봄', wMul: 1, wTxt: '손 너비 = 어깨너비 정도', handle: 'v', push: 'pull',
        how: ['세로 손잡이를 손바닥이 마주 보게, 엄지까지 감싸 잡아요. 손잡이는 손바닥 아래쪽에 걸리게.', '너비: 머신 손잡이 그대로(어깨너비쯤). 팔꿈치는 옆구리 가까이 붙여 뒤로.', '어디로: 가슴 높이 그대로 수평으로 몸 쪽. 팔꿈치가 옆구리를 살짝 지나는 곳까지.', '손목은 전완과 일직선. 끝에서 손목을 꺾어 더 당기지 않아요.'],
        bad: '손목을 안으로 말아 당기면 팔(전완·이두)이 먼저 지치고 등은 덜 써요.' },
      { k: 'h', name: '가로 손잡이', t: '오버핸드(수평) 그립 · 손등이 위', wMul: 1.35, wTxt: '손 너비 = 어깨너비보다 조금 넓게', handle: 'h', push: 'pull',
        how: ['가로 손잡이를 손등이 위로 오게 잡고 엄지까지 감싸요. 손바닥 아래쪽에 걸리게.', '너비: 어깨너비보다 주먹 하나씩 넓게. 팔꿈치는 몸통에서 약 45° 벌려 뒤로 당겨요(어깨 높이까지 들지 않아요).', '어디로: 가슴 높이 그대로 수평으로 몸 쪽. 등 위쪽(중부 승모근·능형근)과 뒤 어깨가 더 많이 써요.', '손목은 손등과 전완이 납작하게 이어지게.'],
        bad: '팔꿈치를 어깨 높이까지 들어 당기면 어깨가 으쓱 올라가며 목·어깨가 먼저 긴장해요.' }
    ],
    phases: [['당기기', '날개뼈 먼저 모으고, 팔꿈치를 뒤로', 2, 'down'], ['멈춤', '가슴은 패드에, 날개뼈 모은 채', 1, 'hold'], ['돌아가기', '천천히 팔을 펴며 날개뼈를 살짝 앞으로', 3, 'up'], ['숨 고르기', '', 1, 'rest']],
    pose(t, mk) {   // 가슴은 패드에 고정(몸통 약 5° 앞), 날개뼈: 시작은 살짝 앞(내밂) → 끝은 뒤·아래로 모음
      return mk ? { lean: -5 + 28 * t, L: 6 - 14 * t, T: 6, C: -4, P: 0, elev: 2 + 10 * t, scap: 10 - 8 * t, flare: .8 * t, rise: .7 * t, lb: -.9 * t }
        : { lean: -2, L: -3, T: -2 - 5 * t, C: -4, P: 2, elev: 0 - 6 * t, scap: 14 - 26 * t, flare: 0, rise: 0, lb: 0 };   // 다리를 펴 고관절이 열린 상태 → 골반 세우고 당길수록 가슴을 듦(흉추 신전)
    },
    roles: ph => (ph === 'down' || ph === 'hold') ? { lat: 'T', trap: 'T', delt: 'R', bicep: 'R', abs: 'G', forearm: 'G' } : { lat: 'T', trap: 'T', delt: 'B', bicep: 'B', abs: 'G', forearm: 'G' },   // 광배근·승모근(상·중·하부)·능형근
    checks: [
      ['가슴은 패드에 붙인 채', q => (q.lean || 0) <= 3, '몸을 뒤로 젖혀 가슴이 패드에서 떨어져요'],
      ['어깨는 귀에서 멀리', q => (q.elev || 0) <= 3, '어깨가 귀 쪽으로 으쓱 올라가요'],
      ['팔꿈치는 옆구리를 살짝 지나는 곳까지', q => (q.flare || 0) < .3, '팔꿈치가 옆으로 크게 벌어져요'],
      ['손잡이는 가슴 높이 수평', q => (q.rise || 0) < .3, '손잡이가 위로 들려 올라가요']
    ],
    cues: [
      '머신 세팅(의자 높이·다리·가슴 패드)을 먼저 맞춰요. 의자를 높여 허벅지가 대각선으로 내려가게, 발은 패드 아래 발받침에.',
      '가슴 중간(가슴뼈)을 패드에 가볍게 대고, 허리는 곧게 배에 힘. 시작에서는 팔을 길게 뻗어 날개뼈가 살짝 앞으로 나와도 괜찮아요.',
      '숨을 내쉬며 날개뼈를 먼저 뒤·아래로 모으고, 팔꿈치를 뒤로 끌어 옆구리를 살짝 지나는 곳까지. 그 이상 억지로 젖히지 않아요.',
      '돌아갈 땐 3초 동안 천천히 팔을 펴요. 처음부터 끝까지 가슴은 패드에서 떼지 않아요.'
    ],
    mcue: '몸을 뒤로 젖혀 가슴이 패드에서 떨어지고, 어깨가 으쓱 올라가며 손잡이가 위로 들려요. 등 대신 반동으로 당겨요',
    swap: ['랫 풀다운(V바)', '밴드 시티드 로우', '원암 덤벨 로우(벤치 짚고)']
  },
  deadbug: {
    setup: {
      title: '시작 세팅',
      steps: [
        ['매트', '미끄럽지 않은 매트 위에 똑바로 누워요. 머리 밑이 불편하면 얇은 수건을 접어 받쳐요.'],
        ['팔·다리 위치', '팔은 어깨 위로 곧게, 고관절과 무릎은 90°(무릎은 골반 바로 위, 정강이는 바닥과 평행).'],
        ['허리', '숨을 내쉬며 갈비뼈를 내리고 허리를 바닥에 가볍게 붙여요. 이 상태를 끝까지 유지해요.']
      ]
    },
    name: '데드버그', load: 'none', supine: true, track: 'reps', reps: '좌우 8회', sets: 2, camY: -5.2, camZ: -1.2, camD: 56,
    desc: '누워서 반대쪽 팔과 다리를 천천히 뻗었다 돌아오기',
    hold: { t: '손은 편하게 펴기', how: ['팔은 어깨 바로 위로 곧게, 손바닥은 서로 마주 보게 해요.', '손목은 꺾지 말고 손끝으로 천장을 가리키듯 길게.', '뒤로 뻗는 팔은 어깨가 귀 쪽으로 올라가지 않게, 바닥 바로 위까지만.'], bad: '주먹을 꽉 쥐거나 손목을 꺾으면 어깨와 목에 힘이 들어가요.' },
    phases: [['뻗기 · 왼팔+오른다리', '숨 내쉬며 천천히', 2.5, 'down'], ['멈춤', '허리는 바닥에 붙인 채', .8, 'hold'], ['돌아오기', '', 1.5, 'up'], ['뻗기 · 오른팔+왼다리', '숨 내쉬며 천천히', 2.5, 'down2'], ['멈춤', '허리는 바닥에 붙인 채', .8, 'hold2'], ['돌아오기', '', 1.5, 'up2'], ['숨 고르기', '', .8, 'rest']],
    pose(t, mk, side = 'L') {   // 시작: 팔 수직, 고관절·무릎 90° / 뻗기: 반대쪽 팔은 머리 위 바닥 바로 위, 다리는 펴서 뒤꿈치가 바닥 바로 위
      const arm = { L: 180, R: 180 }, hip = { L: 90, R: 90 }, knee = { L: 86, R: 86 };   // 허벅지는 바닥과 수직(무릎이 골반 바로 위), 정강이는 바닥과 평행
      const A = side, Lg = side === 'L' ? 'R' : 'L';
      arm[A] = 180 - 86 * t; hip[Lg] = 90 - (mk ? 88 : 82) * t; knee[Lg] = 86 - 86 * t;
      return mk ? { P: 8 * t, L: -14 * t, T: 0, C: 0, armS: arm, hipS: hip, kneeS: knee, low: t > .6 }
        : { P: -4, L: 4, T: 0, C: 2, armS: arm, hipS: hip, kneeS: knee, low: false };
    },
    roles: ph => ({ abs: 'T', quad: 'G', delt: 'G', glute: 'G' }),   // 복근(복직근·복횡근·복사근): 허리가 뜨지 않게 버팀
    checks: [
      ['허리는 바닥에 가볍게', q => (q.L || 0) >= -5, '허리가 바닥에서 떠 활처럼 휘어요'],
      ['갈비뼈는 골반 쪽으로', q => (q.P || 0) <= 4, '갈비뼈·골반이 들려 배에 힘이 빠져요'],
      ['반대쪽 팔·다리를 함께', () => true, ''],
      ['뒤꿈치는 바닥 바로 위까지', q => !q.low, '다리를 너무 낮게 내려 허리가 버티지 못해요']
    ],
    cues: [
      '등을 대고 누워 팔은 어깨 위로 곧게, 고관절과 무릎은 90°(무릎은 골반 바로 위)로 들어요.',
      '갈비뼈를 골반 쪽으로 내리듯 배에 힘을 주고, 허리를 바닥에 가볍게 붙여요.',
      '숨을 내쉬며 한쪽 팔은 머리 위로, 반대쪽 다리는 앞으로 천천히 뻗어 뒤꿈치가 바닥 바로 위에 오게 해요.',
      '허리가 뜨려 하면 그 전에 멈춰요. 돌아와서 반대쪽도. 빠르게 하지 않아요.'
    ],
    mcue: '다리를 너무 낮게 뻗으며 허리가 바닥에서 떠 활처럼 휘어요. 배에 힘이 빠지고 허리가 대신 버텨요',
    swap: ['팔만 번갈아(다리는 90° 고정)', '발끝 바닥 찍기(무릎 굽힌 채)', '버드독']
  },
  boxsq: {
    setup: { title: '시작 세팅', steps: [['박스 높이', '앉았을 때 허벅지가 바닥과 거의 수평이 되는 높이(벤치·박스·의자).'], ['서는 위치', '박스 앞에 등을 지고 서서 종아리 뒤가 박스에 살짝 닿을 만큼 한 발 앞으로. 발은 어깨너비, 발끝은 살짝 바깥.']] },
    name: '박스 스쿼트(맨몸)', load: 'none', box: true, track: 'reps', reps: '10~12회', sets: 2, camD: 50,
    desc: '뒤에 박스를 두고 엉덩이가 살짝 닿을 때까지 앉았다 일어서기',
    hold: { t: '팔은 앞으로', how: ['팔을 어깨 높이로 앞으로 뻗어 균형을 잡아요. 손바닥은 아래, 손목은 곧게.'], bad: '팔이 처지면 상체가 앞으로 쏠려요.' },
    stance: { x: 2.4, rot: 16 },
    phases: [['앉기', '엉덩이를 뒤로, 박스에 살짝', 3, 'down'], ['터치', '털썩 앉지 않기', .6, 'hold'], ['일어서기', '발바닥 전체로 밀기', 2, 'up'], ['숨 고르기', '', 1, 'rest']],
    pose(t, mk) {
      const b = mk ? clamp((t - .7) / .3, 0, 1) : 0;
      return { knee: 108 * t, ank: 22 * (1 - (1 - t) ** 2), L: 3 * t + 22 * b, T: 0, C: -10 * t, P: -14 * b, hip: 'solve', hipRange: [0, 120], comOff: -1.2 * clamp((t - .3) / .7, 0, 1) ** 1.5, kneeIn: mk ? 22 * clamp((t - .35) / .65, 0, 1) : 0 };
    },
    hands(q, X) {   // 팔은 어깨 높이로 앞으로(손바닥 아래)
      const o = {}; for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, sh = X.wp('upperarm01.' + s); o[s] = { H: X.V(sg * 1.25, sh.y - .15, sh.z + X.reach(s) * .995), x: X.V(0, 0, 1), palm: X.V(0, -1, 0) }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * .3, -1, -.2); return o;
    },
    roles: () => ({ quad: 'T', glute: 'T', ham: 'G', abs: 'G' }),
    checks: [['무릎은 발끝 방향', q => (q.kneeIn || 0) <= 6, '무릎이 안으로 모여요'], ['허리 중립', q => q.L <= 15, '허리가 말려요']],
    cues: ['박스는 앉았을 때 허벅지가 바닥과 평행해지는 높이로, 엉덩이 바로 뒤에. 발은 어깨너비.', '가슴은 세운 채 엉덩이를 뒤로 보내 앉아요. 상체는 살짝만 숙여지고, 정강이는 거의 세운 채.', '박스에 살짝 닿으면(털썩 앉지 않고) 발바닥 전체로 밀며 일어서요.'],
    mcue: '박스에 가까워지며 골반이 말리고 무릎이 안으로 모여요. 상체를 다이빙하듯 깊게 숙이는 것도 실수예요',
    swap: ['고블릿 스쿼트', '스미스 머신 스쿼트']
  },
  goodam: {
    setup: { title: '시작 세팅', steps: [['무게', '처음엔 아주 가볍게(2~5kg). 허리 대신 엉덩이로 접는 감각이 먼저예요.'], ['서기', '발은 골반너비, 무릎은 살짝 풀고 그 각도로 고정.']] },
    name: '덤벨 굿모닝(가볍게)', load: 'goblet', track: 'weight', range: [10, 12], camD: 50,
    desc: '가벼운 덤벨을 가슴에 안고 엉덩이를 뒤로 접었다 펴기',
    hold: { t: '컵 그립 · 가슴에 붙이기', how: ['덤벨을 세워 위쪽 원판을 두 손바닥으로 받치고 가슴에 붙여요. 손목은 곧게.'], bad: '덤벨이 가슴에서 떨어지면 허리에 부담이 커져요.' },
    stance: { x: 1.45, rot: 0 },
    phases: [['숙이기', '엉덩이를 뒤로', 3, 'down'], ['멈춤', '허벅지 뒤가 당기는 곳', .8, 'hold'], ['일어서기', '엉덩이를 앞으로 밀며', 2, 'up'], ['숨 고르기', '', 1, 'rest']],
    pose(t, mk) {   // 무릎 약 15° 고정, 고관절만 접힘 / 덤벨은 가슴
      return mk ? { knee: 15, hip: 45 * t, L: 30 * t, T: 18 * t, C: -20 * t, P: -4 * t, ank: 'solve', ankRange: [-10, 14], sh: -12, el: 128 }
        : { knee: 15, hip: 70 * t, L: 0, T: 0, C: -6 * t, P: 0, ank: 'solve', ankRange: [-10, 14], sh: -12, el: 128 };
    },
    roles: () => ({ ham: 'T', glute: 'T', erector: 'G', abs: 'G' }),
    checks: [['등은 곧게', q => q.L <= 12, '등이 말려요'], ['무릎은 살짝만', () => true, '']],
    cues: ['골반너비로 서서 무릎을 살짝 굽혀 고정.', '등을 곧게 편 채 엉덩이를 뒤로 보내 숙여요.', '허벅지 뒤가 당기면 엉덩이를 앞으로 밀며 일어서요.'],
    mcue: '엉덩이 대신 등이 말리며 숙여요',
    swap: ['덤벨 루마니안 데드리프트', '힙 쓰러스트']
  },
  dbarm: {
    setup: { title: '시작 세팅', steps: [['눕기', '매트에 등을 대고 누워 무릎·고관절 90°로 다리를 들고, 팔은 천장으로.'], ['허리', '갈비뼈를 내려 허리와 바닥 사이 틈을 줄여요. 이 상태를 끝까지 유지해요.']] },
    name: '데드버그 · 팔만 번갈아', load: 'none', supine: true, track: 'reps', reps: '좌우 8회', sets: 2, camY: -5.2, camZ: -1.2, camD: 56,
    desc: '다리는 90/90에 고정하고 팔만 번갈아 머리 위로 뻗기',
    hold: { t: '손은 편하게 펴기', how: ['팔은 어깨 위로 곧게, 손바닥은 서로 마주 보게. 손목은 곧게.'], bad: '주먹을 꽉 쥐면 어깨에 힘이 들어가요.' },
    phases: [['뻗기 · 왼팔', '숨 내쉬며', 2.2, 'down'], ['멈춤', '', .6, 'hold'], ['돌아오기', '', 1.4, 'up'], ['뻗기 · 오른팔', '숨 내쉬며', 2.2, 'down2'], ['멈춤', '', .6, 'hold2'], ['돌아오기', '', 1.4, 'up2'], ['숨 고르기', '', .8, 'rest']],
    pose(t, mk, side = 'L') {
      const arm = { L: 180, R: 180 }; arm[side] = 180 - 86 * t;
      return { P: mk ? 7 * t : -4, L: mk ? -12 * t : 4, T: 0, C: 2, armS: arm, hipS: { L: 90, R: 90 }, kneeS: { L: 86, R: 86 } };
    },
    roles: () => ({ abs: 'T', delt: 'G' }),
    checks: [['허리는 바닥에', q => (q.L || 0) >= -5, '허리가 바닥에서 떠요'], ['다리는 90/90 고정', () => true, '']],
    cues: ['누워서 팔은 수직, 고관절·무릎은 90°.', '허리를 바닥에 붙인 채 한쪽 팔만 머리 위로 천천히.', '갈비뼈가 들리기 전에 멈추고 반대쪽.'],
    mcue: '팔을 뻗으며 갈비뼈가 들리고 허리가 떠요',
    swap: ['데드버그', '발끝 바닥 찍기(무릎 굽힌 채)']
  },
  dbtoe: {
    setup: { title: '시작 세팅', steps: [['눕기', '매트에 등을 대고 누워 무릎·고관절 90°로 다리를 들어요.'], ['허리', '갈비뼈를 내려 허리를 바닥 쪽으로. 발끝을 찍는 동안 허리가 뜨지 않게.']] },
    name: '데드버그 · 발끝 찍기', load: 'none', supine: true, track: 'reps', reps: '좌우 8회', sets: 2, camY: -5.2, camZ: -1.2, camD: 56,
    desc: '무릎 90°를 유지한 채 한쪽 발끝만 바닥에 톡 찍기',
    hold: { t: '팔은 천장으로', how: ['팔은 어깨 위로 곧게 들고 손목은 곧게. 팔은 움직이지 않아요.'], bad: '팔이 흔들리면 몸통도 흔들려요.' },
    phases: [['내리기 · 왼발', '숨 내쉬며', 2.2, 'down'], ['톡', '', .5, 'hold'], ['올리기', '', 1.4, 'up'], ['내리기 · 오른발', '숨 내쉬며', 2.2, 'down2'], ['톡', '', .5, 'hold2'], ['올리기', '', 1.4, 'up2'], ['숨 고르기', '', .8, 'rest']],
    pose(t, mk, side = 'L') {   // 무릎 각도 고정, 고관절만 펴서 발끝이 바닥에
      const hip = { L: 90, R: 90 }; hip[side] = 90 - (mk ? 44 : 52) * t;
      return { P: mk ? 7 * t : -4, L: mk ? -12 * t : 4, T: 0, C: 2, armS: { L: 180, R: 180 }, hipS: hip, kneeS: { L: 86, R: 86 } };
    },
    roles: () => ({ abs: 'T', quad: 'G' }),
    checks: [['허리는 바닥에', q => (q.L || 0) >= -5, '허리가 바닥에서 떠요'], ['무릎 각도 그대로', () => true, '']],
    cues: ['누워서 팔은 수직, 고관절·무릎은 90°.', '무릎 각도는 그대로, 고관절만 펴서 발끝을 바닥에 톡.', '허리를 바닥에 붙인 채 돌아와 반대쪽.'],
    mcue: '발을 내리며 허리가 바닥에서 떠요',
    swap: ['데드버그', '팔만 번갈아(다리는 90° 고정)']
  },
  bandpa: {
    setup: { title: '시작 세팅', steps: [['밴드', '가장 가벼운 밴드부터. 양끝을 어깨너비로 잡아요.'], ['자세', '팔은 가슴 높이로 앞으로 뻗고, 팔꿈치는 살짝만 굽혀요. 갈비뼈는 내리고 배에 힘.']] },
    grip: 1, name: '밴드 풀 어파트', load: 'none', prop: 'band', track: 'reps', reps: '12~15회', sets: 2, camD: 46,
    desc: '가슴 앞에서 밴드를 양옆으로 벌리기',
    hold: { t: '오버핸드 · 어깨너비', how: ['밴드를 손바닥이 아래로 가게 어깨너비로 잡아요. 손목은 곧게.'], bad: '손목을 안으로 말아 당기면 팔만 지쳐요.' },
    stance: { x: 1.6, rot: 6 },
    phases: [['벌리기', '날개뼈를 모으며', 1.6, 'down'], ['멈춤', '밴드가 가슴에 닿게', .8, 'hold'], ['돌아오기', '천천히', 2, 'up'], ['숨 고르기', '', .8, 'rest']],
    pose(t, mk) { return { knee: 4, ank: 2, hip: 0, L: mk ? -10 * t : 0, T: 0, C: mk ? 10 * t : 0, P: 0, elev: mk ? 10 * t : 0, scap: mk ? 0 : -14 * t }; },
    hands(q, X) {   // 시작: 어깨 높이 앞으로, 손 간격 어깨너비 → 끝: 양옆으로 벌려 밴드가 가슴에
      const o = {}, t = q.t || 0;
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, sh = X.wp('upperarm01.' + s), R = X.reach(s) * .955, a = t * 80 * Math.PI / 180;
        const H = X.V(sh.x + sg * (R * Math.sin(a)) - sg * .45 * (1 - t), sh.y - .25 + (q.elev ? .3 * t : 0), sh.z + R * Math.cos(a) + .45 * t);
        o[s] = { H, x: H.clone().sub(sh), palm: X.V(0, -1, 0) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * .2, -1, -.6); return o;
    },
    roles: () => ({ delt: 'T', trap: 'T' }),   // 뒤 어깨·중부 승모근·능형근
    checks: [['어깨는 귀에서 멀리', q => (q.elev || 0) <= 3, '어깨가 으쓱 올라가요'], ['허리 젖히지 않기', q => (q.L || 0) >= -5, '허리를 젖혀요']],
    cues: ['밴드를 어깨너비로 잡고 팔을 가슴 높이로 앞으로.', '팔꿈치를 살짝 편 채 양옆으로 벌려 밴드가 가슴에 닿게.', '천천히 돌아와요.'],
    mcue: '어깨가 으쓱 올라가고 허리를 젖히며 벌려요',
    swap: ['페이스 풀', '리어 델트 플라이(덤벨)']
  },
  rdfly: {
    setup: { title: '시작 세팅', steps: [['무게', '아주 가볍게(1~3kg). 무거우면 등이 아니라 승모근·허리로 들어요.'], ['자세', '무릎을 살짝 굽히고 엉덩이를 뒤로 보내 상체를 약 45° 숙여요. 등은 곧게, 덤벨은 어깨 아래로.']] },
    grip: 1, name: '리어 델트 플라이(덤벨)', load: 'none', prop: 'dbs', track: 'weight', range: [12, 15], camD: 50,
    desc: '상체를 숙이고 가벼운 덤벨을 옆으로 벌리기',
    hold: { t: '뉴트럴 그립 · 손바닥 마주 봄', how: ['덤벨을 손바닥이 서로 마주 보게 잡고, 손목은 곧게.'], bad: '손목을 위로 꺾어 들면 팔만 써요.' },
    stance: { x: 1.45, rot: 0 },
    phases: [['벌리기', '어깨 뒤쪽으로 들어 올리기', 1.6, 'down'], ['멈춤', '어깨 높이', .7, 'hold'], ['내리기', '천천히', 2.2, 'up'], ['숨 고르기', '', .8, 'rest']],
    pose(t, mk) { return { knee: 18, hip: mk ? 55 - 22 * t : 58, L: 0, T: mk ? -10 * t : 0, C: -10, P: 0, ank: 'solve', ankRange: [-10, 14], elev: mk ? 10 * t : 0, scap: mk ? -14 * t : -4 * t }; },
    hands(q, X) {   // 숙인 몸통 기준: 아래로 늘어뜨림 → 옆으로(몸통과 수직) 벌림, 팔꿈치 살짝 굽힘
      const o = {}, t = q.t || 0, up = X.up(), fw = X.fwd(), down = up.clone().negate();
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, sh = X.wp('upperarm01.' + s), R = X.reach(s) * .955, a = t * 84 * Math.PI / 180;
        const hang = X.V(0, -1, 0), side = X.V(sg, 0, 0);
        const d = hang.clone().multiplyScalar(Math.cos(a)).add(side.clone().multiplyScalar(Math.sin(a))).normalize();
        const H = sh.clone().add(d.clone().multiplyScalar(R));
        o[s] = { H, x: d.clone(), palm: X.V(-sg * Math.cos(a), -Math.sin(a), 0) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * .2, .4, -1); return o;
    },
    roles: () => ({ delt: 'T', trap: 'T', erector: 'G', ham: 'G' }),   // 뒤 어깨(후면 삼각근)·중부 승모근
    checks: [['몸통은 숙인 채 고정', q => (q.T || 0) >= -3, '상체를 들어 올리며 반동을 써요'], ['어깨는 귀에서 멀리', q => (q.elev || 0) <= 3, '어깨가 으쓱 올라가요']],
    cues: ['무릎을 살짝 굽히고 엉덩이를 뒤로 보내 상체를 약 45° 이상 숙여요.', '팔꿈치를 살짝 굽힌 채 덤벨을 옆으로, 어깨 높이까지.', '천천히 내려요. 가벼운 무게로.'],
    mcue: '상체를 들어 올리며 반동으로 들고 어깨가 으쓱 올라가요',
    swap: ['페이스 풀', '밴드 풀 어파트']
  },
  dbbench: {
    grip: 1, name: '덤벨 벤치 프레스', load: 'none', prop: 'dbs', supine: true, bench: 4.3, track: 'weight', range: [8, 12], camY: -1.5, camZ: -1, camD: 58,
    desc: '벤치에 누워 덤벨 두 개를 가슴 옆에서 위로 밀기',
    hold: { t: '오버핸드 · 손바닥이 발 쪽(살짝 안쪽)', how: ['덤벨을 손바닥 아래쪽에 얹고 엄지까지 감싸요. 손목은 전완 위에 곧게 쌓아요.'], bad: '손목이 뒤로 꺾이면 덤벨이 손목을 눌러요.' },
    setup: { title: '시작 세팅', steps: [['눕기', '덤벨을 허벅지 위에 세워 앉았다가, 무릎으로 밀어 올리며 함께 누워요.'], ['몸', '머리·등·엉덩이는 벤치에, 발은 바닥에 평평하게. 날개뼈를 모아 벤치에 붙여요.']] },
    phases: [['내리기', '숨 들이쉬며 가슴 옆으로', 3, 'down'], ['멈춤', '전완은 수직', .6, 'hold'], ['밀기', '숨 내쉬며 위로', 2, 'up'], ['위에서', '팔꿈치는 살짝 여유', .8, 'rest']],
    pose(t, mk) { return { P: 0, L: mk ? -14 * t : -4, T: -6, C: 0, scap: mk ? 6 * t : -10, elev: 0, armS: { L: 90, R: 90 }, hipS: { L: -14, R: -14 }, kneeS: { L: 84, R: 84 }, ankS: { L: -6, R: -6 }, fl: mk ? 1 : 0 }; },
    hands(q, X) {   // 위: 어깨 바로 위 / 아래: 가슴 중간 옆, 전완 수직, 팔꿈치는 몸통과 약 45~60°
      const o = {}, t = q.t || 0;
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, sh = X.wp('upperarm01.' + s), R = X.reach(s) * .985, fl = q.fl || 0;
        const top = X.V(sh.x - sg * .15, sh.y + R * .97, sh.z + .35), bot = X.V(sh.x + sg * (1.35 + fl * .5), sh.y + 1.95, sh.z + 1.5 - fl * 1.1);   // 덤벨 중심 ≈ 가슴 표면 높이, 가슴 중간 옆
        const H = top.clone().lerp(bot, t);
        o[s] = { H, x: X.V(0, 1, 0), palm: X.V(-sg * .35, 0, 1) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * (.7 + (q.fl || 0)), -1, .75 - (q.fl || 0) * .8); return o;
    },
    roles: ph => ph === 'down' || ph === 'hold' ? { pec: 'T', delt: 'B', tricep: 'B', abs: 'G' } : { pec: 'T', delt: 'R', tricep: 'R', abs: 'G' },
    checks: [['팔꿈치는 몸통과 45~60°', q => !q.fl, '팔꿈치가 어깨 높이로 벌어져요(T자)'], ['날개뼈는 벤치에', q => (q.scap ?? 0) <= 0, '어깨가 벤치에서 떠요']],
    cues: ['날개뼈를 모아 벤치에 붙이고 발은 바닥에.', '덤벨을 가슴 중간 옆으로 천천히, 전완은 수직으로 내려요.', '숨을 내쉬며 어깨 위로 밀어 올려요. 덤벨끼리 부딪치지 않게.'],
    mcue: '팔꿈치가 어깨 높이로 벌어지고(T자) 어깨가 벤치에서 떠요',
    swap: ['체스트 프레스 머신', '인클라인 푸시업', '스미스 벤치 프레스']
  },
  smbench: {
    grip: 1, name: '스미스 벤치 프레스', load: 'none', supine: true, bench: 4.3, smithB: true, track: 'weight', range: [8, 12], camY: -1, camZ: -1, camD: 62,
    desc: '스미스 바를 가슴 중간(유두선 근처)까지 내렸다가 밀기',
    hold: { t: '오버핸드 · 어깨보다 조금 넓게', how: ['바를 손바닥 아래쪽에 얹고 엄지까지 감싸요. 내렸을 때 전완이 바닥과 수직이 되는 너비.'], bad: '손목이 뒤로 꺾이면 바가 손가락 쪽으로 굴러가요.' },
    setup: { title: '머신 세팅', steps: [['벤치 위치', '누웠을 때 바가 가슴 중간~아래(유두선 근처)로 내려오게 벤치를 앞뒤로 맞춰요. 빈 바로 먼저 내려 확인.'], ['안전 스토퍼', '가슴에서 2~3cm 위에 걸어요.'], ['몸', '날개뼈를 모아 벤치에 붙이고 발은 바닥에. 바를 손목으로 돌려 후크를 풀어요.']] },
    phases: [['내리기', '숨 들이쉬며 가슴 중간으로', 3, 'down'], ['터치', '살짝 닿게, 튕기지 않기', .5, 'hold'], ['밀기', '숨 내쉬며 위로', 2, 'up'], ['위에서', '팔꿈치는 살짝 여유', .8, 'rest']],
    pose(t, mk) { return { P: 0, L: mk ? -14 * t : -4, T: -6, C: 0, scap: mk ? 6 * t : -10, elev: 0, armS: { L: 90, R: 90 }, hipS: { L: -14, R: -14 }, kneeS: { L: 84, R: 84 }, ankS: { L: -6, R: -6 }, fl: mk ? 1 : 0 }; },
    hands(q, X) {   // 바는 수직 경로: 아래 = 가슴 중간 바로 위, 위 = 같은 앞뒤 위치에서 팔 거의 폄
      const o = {}, t = q.t || 0, fl = q.fl || 0;
      const sL = X.wp('upperarm01.L'), z = sL.z + 1.45, gx = sL.x + 1.25 + fl * .5;
      const R = X.reach('L') * .985, ytop = sL.y + Math.sqrt(Math.max(0, R * R - (gx - sL.x) ** 2 - (z - sL.z) ** 2)) * .98, ybot = sL.y + 2.12;   // 바가 가슴 중간 피부에 살짝 닿는 높이
      const y = ytop + (ybot - ytop) * t;
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1; o[s] = { H: X.V(sg * gx, y, z), x: X.V(0, 1, 0), palm: X.V(0, 0, 1) }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * (.7 + fl), -1, .7 - fl * .8); return o;
    },
    roles: ph => ph === 'down' || ph === 'hold' ? { pec: 'T', delt: 'B', tricep: 'B', abs: 'G' } : { pec: 'T', delt: 'R', tricep: 'R', abs: 'G' },
    checks: [['팔꿈치는 몸통과 45~60°', q => !q.fl, '팔꿈치가 어깨 높이로 벌어져요(T자)'], ['바는 가슴 중간으로', () => true, '']],
    cues: ['벤치를 맞춰 바가 가슴 중간으로 내려오게.', '날개뼈를 모은 채 바를 천천히 내려 가슴에 살짝.', '숨을 내쉬며 밀어 올려요. 팔꿈치는 끝에서 살짝 여유.'],
    mcue: '팔꿈치가 어깨 높이로 벌어지고(T자) 어깨가 벤치에서 떠요',
    swap: ['덤벨 벤치 프레스', '체스트 프레스 머신', '인클라인 푸시업']
  },
  hipthrust: {
    name: '힙 쓰러스트', load: 'none', thrust: { h: 3.0, z: 0 }, footT: true, track: 'weight', range: [10, 12], camY: -4, camZ: 3, camD: 56,
    desc: '벤치에 등 위쪽을 기대고 엉덩이를 들어 올리기',
    hold: { t: '덤벨은 골반 위에', how: ['덤벨을 골반 위(엉덩이 접히는 곳)에 가로로 올리고 두 손으로 양 끝을 눌러 고정해요. 손목은 곧게.'], bad: '덤벨이 배 쪽으로 굴러오면 허리를 젖히게 돼요.' },
    setup: { title: '시작 세팅', steps: [['벤치', '바닥에 앉아 벤치 모서리가 날개뼈 바로 아래에 닿게 기대요. 벤치는 벽에 붙여 밀리지 않게.'], ['발 위치', '어깨너비로, 맨 위에서 정강이가 바닥과 수직(무릎 90°)이 되는 거리에.']] },
    stance: { x: 1.7, rot: 8 },
    phases: [['올리기', '발바닥으로 밀며 엉덩이를 조여', 1.6, 'down'], ['꼭대기', '몸통은 바닥과 평행, 턱은 당긴 채', 1.2, 'hold'], ['내리기', '천천히', 2.4, 'up'], ['숨 고르기', '', .8, 'rest']],
    pose(t, mk) {   // 아래: 엉덩이가 바닥 가까이(몸통 약 35°) → 위: 몸통 바닥과 평행, 골반 살짝 뒤로 말기
      return mk ? { th: 35 - 41 * t, L: -20 * t, T: -4 * t, C: -10 * t, P: 4 * t } : { th: 35 - 35 * t, L: 2, T: 0, C: 22, P: -4 * t };
    },
    hands(q, X) {
      const o = {}, hc = X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), fw = X.fwd(), up = X.up();
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, H = hc.clone().add(fw.clone().multiplyScalar(1.35)).add(X.V(sg * .78, 0, 0)), sh = X.wp('upperarm01.' + s);
        o[s] = { H, x: H.clone().sub(sh), palm: fw.clone().negate() }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * 1, -.3, 0); return o;
    },
    roles: () => ({ glute: 'T', ham: 'G', quad: 'G', abs: 'G' }),
    checks: [['허리는 젖히지 않기', q => (q.L || 0) >= -6, '꼭대기에서 허리를 젖혀요'], ['턱은 당긴 채', q => (q.C || 0) >= 5, '고개가 뒤로 젖혀지며 갈비뼈가 들려요']],
    cues: ['날개뼈 아래를 벤치에 걸고, 발은 어깨너비로.', '턱을 당긴 채 발바닥으로 밀어 엉덩이를 들어요. 몸통이 바닥과 평행할 때까지.', '꼭대기에서 엉덩이를 조이고 천천히 내려요.'],
    mcue: '꼭대기에서 허리를 젖혀 더 높이 올리고 고개도 젖혀져요',
    swap: ['덤벨 루마니안 데드리프트', '덤벨 굿모닝(가볍게)']
  },
  birddog: {
    setup: { title: '시작 세팅', steps: [['네발', '손은 어깨 아래, 무릎은 골반 아래. 등은 평평하게.'], ['확인', '허리 위에 물컵이 있다고 생각하고, 팔다리를 뻗어도 쏟아지지 않게.']] },
    name: '버드독', load: 'none', quad: true, sided: true, camD: 58, track: 'reps', reps: '좌우 8회', sets: 2,
    desc: '네발 자세에서 반대쪽 팔과 다리를 길게 뻗기',
    hold: { t: '손바닥 짚기 · 뻗는 손은 엄지가 위', how: ['짚는 손은 손가락을 넓게 펴 어깨 바로 아래에. 뻗는 팔은 손목을 곧게, 엄지가 천장을 보게.'], bad: '짚은 손 쪽으로 몸이 기울면 손목과 어깨에 체중이 쏠려요.' },
    phases: [['뻗기 · 왼팔+오른다리', '숨 내쉬며 길게', 1.8, 'cat'], ['버티기', '골반 수평', 1.5, 'hold'], ['돌아오기', '', 1.4, 'back'], ['뻗기 · 오른팔+왼다리', '숨 내쉬며 길게', 1.8, 'cat2'], ['버티기', '골반 수평', 1.5, 'hold2'], ['돌아오기', '', 1.4, 'back2'], ['쉬기', '', .6, 'rest0']],
    pose(t, mk, side = 'L') {   // side = 뻗는 팔, 다리는 반대쪽
      const c = Math.max(0, t), leg = side === 'L' ? 'R' : 'L', hipS = { L: 0, R: 0 }, kneeS = { L: 90, R: 90 };
      hipS[leg] = -(mk ? 112 : 90) * c; kneeS[leg] = 90 - 88 * c;
      return { P: mk ? 10 * c : 0, L: mk ? -22 * c : 0, T: 0, C: mk ? -18 * c : 0, scap: 0, knee: 90, ank: -45, hipS, kneeS, lift: c > .02 ? side : null, armF: 88 * c };
    },
    roles: () => ({ abs: 'T', erector: 'T', glute: 'G', delt: 'G' }),
    checks: [['허리는 평평하게', q => (q.L || 0) >= -8, '다리를 너무 높이 들어 허리가 젖혀져요'], ['골반은 수평', () => true, '']],
    cues: ['손은 어깨 아래, 무릎은 골반 아래. 등은 테이블처럼.', '배에 힘을 주고 한쪽 팔과 반대쪽 다리를 바닥과 평행하게 길게.', '골반이 돌아가지 않게 버텼다가 돌아와 반대쪽.'],
    mcue: '다리를 너무 높이 들어 허리가 젖혀지고 고개도 들려요',
    swap: ['캣카우', '데드버그']
  },
  inclpush: {
    name: '인클라인 푸시업', load: 'none', smithB: true, track: 'reps', reps: '8~12회', sets: 2, camY: -2, camZ: 3.5, camD: 60,
    bar: { y: 8.0, dz: 11.2 },
    bis: { key: 'ank', range: [5, 75], err: (q, X) => { const P = X.bar, d = (X.wp('upperarm01.L').distanceTo(P.L) + X.wp('upperarm01.R').distanceTo(P.R)) / 2; return q.dt - d; } },
    desc: '허리 높이의 바(벤치)를 짚고 하는 푸시업',
    hold: { t: '오버핸드 · 어깨보다 조금 넓게', how: ['바를 손바닥 아래쪽으로 감싸 잡고, 손목은 전완과 일직선으로 곧게.'], bad: '손목이 뒤로 꺾이면 손목 앞쪽이 눌려요.' },
    setup: { title: '시작 세팅', steps: [['바 높이', '스미스 바를 허리~골반 높이에 걸어요. 높을수록 쉬워요.'], ['발 위치', '몸이 머리부터 발뒤꿈치까지 일직선이 되게 뒤로 걸어 나가, 발끝으로 서요.']] },
    stance: { x: 1.1, rot: 0 },
    phases: [['내리기', '가슴을 바 쪽으로', 2.4, 'down'], ['멈춤', '몸은 일직선', .5, 'hold'], ['밀기', '바를 밀어내며', 1.6, 'up'], ['위에서', '', .8, 'rest']],
    pose(t, mk) {   // 몸은 발목을 축으로 기울어짐(기울기는 손이 바에 닿게 자동), 무릎·고관절은 일직선
      const reach = 6.25;   // 어깨 → 손(주먹 중심) 팔 쭉 폈을 때 대략
      return { knee: 0, hip: mk ? 0 : 0, P: 0, L: mk ? -18 * t : 0, T: 0, C: mk ? 14 * t : 0, ank: 'bis', heel: 40, dt: 5.9 - 2.5 * t, elev: mk ? 8 * t : 0, fl: mk ? 1 : 0 };
    },
    hands(q, X) {
      const P = X.bar, o = {};
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, sh = X.wp('upperarm01.' + s), H = P[s].clone(); o[s] = { H, x: H.clone().sub(sh).normalize(), palm: X.V(0, -1, .25) }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * (.6 + (q.fl || 0)), .5, -1 + (q.fl || 0) * .8); return o;
    },
    roles: ph => ph === 'down' || ph === 'hold' ? { pec: 'T', tricep: 'B', delt: 'B', abs: 'G' } : { pec: 'T', tricep: 'R', delt: 'R', abs: 'G' },
    checks: [['몸은 일직선', q => (q.L || 0) >= -6, '허리가 처져요'], ['팔꿈치는 몸통과 45°', q => !q.fl, '팔꿈치가 옆으로 활짝 벌어져요']],
    cues: ['바를 어깨보다 조금 넓게 잡고, 몸은 머리부터 발뒤꿈치까지 일직선.', '팔꿈치를 몸통과 약 45°로 굽혀 가슴을 바 쪽으로 내려요.', '바를 밀어내며 올라와요. 배와 엉덩이에 힘.'],
    mcue: '허리가 처지고 팔꿈치가 옆으로 활짝 벌어져요',
    swap: ['체스트 프레스 머신', '덤벨 벤치 프레스']
  },
  dbrow1: {
    grip: 1, name: '원암 덤벨 로우', load: 'none', prop: 'dbs1', track: 'weight', range: [10, 12], camD: 54,
    box: { at: X => { const sh = X.wp('upperarm01.R'), y = sh.y - X.reach('R') * .97; return { x: sh.x - .3, top: y - .35, z: sh.z + .6, w: 2.6, d: 3.2 }; } },
    desc: '한 손으로 벤치를 짚고 덤벨을 옆구리 쪽으로 당기기',
    hold: { t: '뉴트럴 그립 · 손바닥이 몸 쪽', how: ['덤벨을 손바닥이 몸 쪽을 보게 잡고 손목은 곧게. 짚는 손은 어깨 바로 아래.'], bad: '손목을 안으로 말아 당기면 팔(이두)만 써요.' },
    setup: { title: '시작 세팅', steps: [['자세', '벤치에 한 손을 짚고 발은 골반너비(또는 같은 쪽 발을 살짝 뒤로). 무릎은 살짝 굽혀요.'], ['등', '엉덩이를 뒤로 보내 등이 바닥과 거의 평행하게, 허리는 곧게.']] },
    stance: { x: 1.6, rot: 4 },
    phases: [['당기기', '팔꿈치를 엉덩이 쪽으로', 1.6, 'down'], ['멈춤', '날개뼈 모으기', .7, 'hold'], ['내리기', '천천히 팔을 펴며', 2.4, 'up'], ['숨 고르기', '', .8, 'rest']],
    pose(t, mk) { return mk ? { knee: 26, hip: 92 - 26 * t, L: 12 * t, T: 14, C: -22, P: 0, ank: 10, elev: 10 * t } : { knee: 26, hip: 96, L: 0, T: 0, C: -18, P: 0, ank: 10, elev: 0, scap: -8 * t }; },   // 손으로 벤치를 짚어 몸통을 받치므로 상체는 바닥과 거의 평행
    hands(q, X) {   // 오른손: 벤치 짚기 / 왼손: 덤벨을 어깨 아래 → 엉덩이(옆구리) 쪽으로
      const t = q.t || 0, shL = X.wp('upperarm01.L'), shR = X.wp('upperarm01.R'), R = X.reach('L');
      const hang = shL.clone().add(X.V(.05, -R * .96, .15)), end = shL.clone().add(X.V(.3, -R * .42, -1.55));
      const HL = hang.clone().lerp(end, t), HR = shR.clone().add(X.V(-.3, -X.reach('R') * .97 + .35, .4));
      return { L: { H: HL, x: X.V(0, -1, -.15 * t), palm: X.V(-1, 0, 0) }, R: { H: HR, x: X.V(0, 0, 1), palm: X.V(0, -1, 0) },
        pole: s => s === 'L' ? X.V(.2, 1, -1.2) : X.V(-.4, 0, -1) };
    },
    roles: ph => ph === 'down' || ph === 'hold' ? { lat: 'T', trap: 'T', bicep: 'R', delt: 'R', erector: 'G' } : { lat: 'T', trap: 'T', bicep: 'B', delt: 'B', erector: 'G' },
    checks: [['등은 평평하게', q => (q.L || 0) <= 6, '상체를 들어 올리며 반동을 써요'], ['어깨는 귀에서 멀리', q => (q.elev || 0) <= 3, '어깨가 으쓱 올라가요']],
    cues: ['벤치에 한 손을 짚고 등은 바닥과 거의 평행하게.', '팔꿈치를 엉덩이 쪽(뒤·위)으로 끌어 덤벨을 옆구리 아래까지.', '몸통이 돌아가지 않게 천천히 내려요.'],
    mcue: '상체를 들어 올리고 어깨가 으쓱 올라가며 반동으로 당겨요',
    swap: ['시티드 로우 머신', '랫 풀다운(V바)']
  },
  bandrow: {
    grip: 1, name: '밴드 시티드 로우', load: 'none', free: true, track: 'reps', reps: '12~15회', sets: 2, camY: -4.5, camZ: 2, camD: 54,
    desc: '바닥에 앉아 발에 건 밴드를 배 쪽으로 당기기',
    hold: { t: '뉴트럴 · 손바닥이 마주 봄', how: ['밴드 양 끝을 손바닥이 마주 보게 감아 잡고, 손목은 곧게.'], bad: '손목을 안으로 말아 당기면 팔만 지쳐요.' },
    setup: { title: '시작 세팅', steps: [['앉기', '다리를 앞으로 뻗고 앉아 밴드 가운데를 발바닥에 걸어요. 무릎은 살짝 굽혀요.'], ['몸', '골반을 세우고 허리를 곧게. 허리가 말리면 무릎을 더 굽히거나 엉덩이 밑에 수건을 깔아요.']] },
    phases: [['당기기', '팔꿈치를 옆구리를 스치듯 뒤로', 1.8, 'down'], ['멈춤', '날개뼈 모으기', .8, 'hold'], ['돌아가기', '천천히', 2.4, 'up'], ['숨 고르기', '', .8, 'rest']],
    pose(t, mk) {
      const pw = mk ? -20 * t : 0;
      return { pw, hipS: { L: 92 + pw, R: 92 + pw }, kneeS: { L: 18, R: 18 }, ankS: { L: 0, R: 0 }, L: mk ? 10 - 14 * t : 0, T: mk ? 6 : -2, C: -4, scap: mk ? 4 : 12 - 26 * t, elev: mk ? 10 * t : -4 * t, fl: mk ? t : 0 };
    },
    place: (q, X) => ({ pt: X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), to: X.V(0, -8.02 + 1.05, 0) }),
    hands(q, X) {
      const o = {}, t = q.t || 0, sp = X.wp('spine02');
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, sh = X.wp('upperarm01.' + s), R = X.reach(s);
        const a = sh.clone().add(X.V(-sg * .55, -1.6, R * .86)), e = X.V(sg * (1.3 + (q.fl || 0) * .6), sp.y - .2, sp.z + 1.6);
        const H = a.clone().lerp(e, t); o[s] = { H, x: H.clone().sub(sh).normalize().lerp(X.V(0, 0, 1), t), palm: X.V(-sg, 0, 0) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * (.25 + (q.fl || 0)), -.8, -1); return o;
    },
    bandLines: (q, X) => q.handT ? ['L', 'R'].map(s => [X.wp('foot.' + s).add(X.V(0, .3, .9)), q.handT[s].H]) : [],
    roles: ph => ph === 'down' || ph === 'hold' ? { lat: 'T', trap: 'T', bicep: 'R', erector: 'G' } : { lat: 'T', trap: 'T', bicep: 'B', erector: 'G' },
    checks: [['상체는 세운 채', q => (q.pw || 0) >= -6, '몸을 뒤로 젖혀 당겨요'], ['어깨는 귀에서 멀리', q => (q.elev || 0) <= 3, '어깨가 으쓱 올라가요']],
    cues: ['다리를 뻗고 앉아 밴드를 발에 걸고, 허리를 곧게 세워요.', '팔꿈치를 옆구리를 스치듯 뒤로 당겨 손이 배꼽~아래 갈비뼈 옆에.', '날개뼈를 모았다가 천천히 팔을 펴요.'],
    mcue: '몸을 뒤로 젖히며 당기고 어깨가 으쓱 올라가요',
    swap: ['시티드 로우 머신', '원암 덤벨 로우(벤치 짚고)']
  },
  bandlat: {
    grip: 1, name: '밴드 랫 풀다운', load: 'none', free: true, track: 'reps', reps: '12~15회', sets: 2, camY: -1, camZ: 2, camD: 60,
    desc: '무릎을 꿇고 높은 곳에 건 밴드를 쇄골 쪽으로 당기기',
    hold: { t: '오버핸드 · 손바닥이 앞', how: ['밴드 양 끝을 손바닥이 앞을 보게 감아 잡고, 손목은 곧게.'], bad: '손목을 뒤로 꺾어 당기면 팔만 지쳐요.' },
    setup: { title: '시작 세팅', steps: [['밴드', '문틀·랙 위쪽 높은 곳에 밴드를 걸어요.'], ['자세', '밴드 앞쪽에 무릎을 꿇고 앉아 팔을 위로 뻗었을 때 밴드가 살짝 팽팽하게. 무릎 밑엔 매트.']] },
    phases: [['당기기', '날개뼈 먼저 아래로, 팔꿈치를 옆구리로', 1.8, 'down'], ['멈춤', '', .7, 'hold'], ['돌아가기', '천천히', 2.4, 'up'], ['숨 고르기', '', .8, 'rest']],
    pose(t, mk) {
      const pw = mk ? -20 * t : -8 * t;
      return { pw, hipS: { L: pw, R: pw }, kneeS: { L: 92, R: 92 }, ankS: { L: -40, R: -40 }, L: mk ? -16 * t : -2 * t, T: mk ? 0 : -6 * t, C: 0, elev: mk ? 10 - 4 * t : 8 - 16 * Math.min(1, t * 1.4), scap: -8 * t };
    },
    place: (q, X) => ({ pt: X.wp('lowerleg01.L').add(X.wp('lowerleg01.R')).multiplyScalar(.5), to: X.V(0, -8.02 + .45, 0) }),
    hands(q, X) {
      const o = {}, t = q.t || 0, A = X.V(0, -8.02 + 20, 5.5);
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, sh = X.wp('upperarm01.' + s), R = X.reach(s);
        const up = sh.clone().add(A.clone().add(X.V(sg * 1.2, 0, 0)).sub(sh).normalize().multiplyScalar(R * .96));
        const e = X.V(sg * 2.1, sh.y + .2, sh.z + 1.2);
        const H = up.clone().lerp(e, t); o[s] = { H, x: A.clone().sub(H).normalize(), palm: X.V(0, 0, 1) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * 1, -1, -.2); return o;
    },
    bandLines: (q, X) => q.handT ? ['L', 'R'].map(s => [X.V(0, -8.02 + 20, 5.5), q.handT[s].H]) : [],
    roles: ph => ph === 'down' || ph === 'hold' ? { lat: 'T', trap: 'T', bicep: 'R' } : { lat: 'T', trap: 'T', bicep: 'B' },
    checks: [['몸통은 살짝만 뒤로', q => (q.pw || 0) >= -12, '몸을 크게 젖혀 당겨요'], ['어깨는 귀에서 멀리', q => (q.elev || 0) <= 3, '어깨가 으쓱 올라간 채 당겨요']],
    cues: ['무릎을 꿇고 앉아 팔을 위로 뻗어 밴드를 잡아요.', '날개뼈를 먼저 아래로 내리고, 팔꿈치를 옆구리로 끌어 손이 쇄골 높이까지.', '천천히 팔을 펴며 돌아가요.'],
    mcue: '몸을 크게 젖히며 당기고 어깨가 귀 쪽에 붙어 있어요',
    swap: ['랫 풀다운', '어시스트 풀업']
  },
  aspull: {
    grip: 1, name: '어시스트 풀업', load: 'none', free: true, pubar: true, track: 'weight', range: [8, 10], camY: 2, camZ: 1, camD: 66,
    bar: { y: 21, dz: .9, gx: .85 },
    bis: { key: 'dy', range: [-10, 10], err: (q, X) => { const P = X.bar, d = (X.wp('upperarm01.L').distanceTo(P.L) + X.wp('upperarm01.R').distanceTo(P.R)) / 2; return q.dt - d; } },
    box: { follow: true, at: X => { const k = X.wp('lowerleg01.L').add(X.wp('lowerleg01.R')).multiplyScalar(.5); return { x: 0, top: k.y - .42, h: .7, z: k.z - .8, w: 4.2, d: 2.6 }; } },
    desc: '보조 머신의 무릎 패드에 무릎을 대고 턱걸이',
    hold: { t: '오버핸드 · 어깨보다 조금 넓게', how: ['바(손잡이)를 손가락 뿌리~손바닥에 걸어 잡고 엄지까지 감싸요. 손목은 곧게.'], bad: '손목을 뒤로 꺾어 매달리면 손목·팔뚝이 먼저 지쳐요.' },
    setup: { title: '머신 세팅', steps: [['보조 무게', '숫자가 클수록 쉬워요. 8~10회를 깔끔하게 할 수 있는 정도.'], ['올라가기', '발판을 밟고 손잡이를 잡은 뒤, 한쪽씩 무릎을 패드에 올려요.']] },
    phases: [['올라가기', '날개뼈 먼저 아래로, 팔꿈치를 옆구리로', 1.8, 'down'], ['멈춤', '가슴을 바 쪽으로', .6, 'hold'], ['내려가기', '천천히 팔을 펴며', 2.6, 'up'], ['아래에서', '어깨는 귀에서 멀리', .8, 'rest']],
    pose(t, mk) {
      return { pw: -6, hipS: { L: -6, R: -6 }, kneeS: { L: 90, R: 90 }, ankS: { L: -30, R: -30 }, L: mk ? -12 * t : 0, T: mk ? 0 : -6 * t, C: mk ? -16 * t : 0, elev: mk ? 10 : 6 - 14 * Math.min(1, t * 1.5), scap: -8 * t, dy: 0, dt: (mk ? 6.0 : 6.2) - (mk ? 2.2 : 3.4) * t };
    },
    place: (q, X) => ({ pt: X.wp('lowerleg01.L').add(X.wp('lowerleg01.R')).multiplyScalar(.5), to: X.V(0, -8.02 + 6 + (q.dy || 0), 0) }),
    hands(q, X) {
      const P = X.bar, o = {};
      for (const s of ['L', 'R']) { const sh = X.wp('upperarm01.' + s), H = P[s].clone(); o[s] = { H, x: H.clone().sub(sh).normalize(), palm: X.V(0, 0, 1) }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * 1, -1, -.25); return o;
    },
    roles: ph => ph === 'down' || ph === 'hold' ? { lat: 'T', trap: 'T', bicep: 'R', forearm: 'G' } : { lat: 'T', trap: 'T', bicep: 'B', forearm: 'G' },
    checks: [['어깨는 귀에서 멀리', q => (q.elev || 0) <= 6, '어깨가 귀에 붙은 채 매달려요'], ['턱만 내밀지 않기', q => (q.C || 0) >= -6, '턱을 내밀어 바를 넘겨요']],
    cues: ['보조 무게를 맞추고 무릎을 패드에 올려 바를 잡아요.', '날개뼈를 먼저 아래로 내리고, 팔꿈치를 옆구리로 끌어 가슴을 바 쪽으로.', '천천히 팔을 펴며 내려가요.'],
    mcue: '어깨가 귀에 붙은 채 턱만 내밀어 바를 넘기려 해요',
    swap: ['랫 풀다운', '밴드 랫 풀다운']
  },
  backext: {
    name: '백 익스텐션(45°)', load: 'none', free: true, track: 'reps', reps: '10~12회', sets: 2, camY: -3, camZ: 2, camD: 56,
    parts: (q, X) => {   // 45° 백 익스텐션 기구: 발판 + 발목 롤러 + 경사 프레임 + 받침 기둥 (패드는 box)
      LEGM.qUp = X.quatUp;
      const P = [], G = X.ground, mid = n => X.wp(n + '.L').add(X.wp(n + '.R')).multiplyScalar(.5), A = mid('foot'), T = mid('toe1-1'), a = mid('upperleg01'), k = mid('lowerleg01');
      const c = a.clone().lerp(k, .28), pad = c.clone().add(X.V(0, -.95, .95)), d = X.V(0, .7071, .7071), n = X.V(0, -.7071, .7071);
      const ft = A.clone().lerp(T, .45); ft.y = G + .45;
      P.push({ k: 'box', s: [3.4, .3, 3.2], p: ft.clone().add(X.V(0, -.15, 0)), m: 'pad' });   // 발판
      const rol = k.clone().lerp(A, .86).sub(n.clone().multiplyScalar(.62));   // 발목 롤러(종아리 아래 뒤쪽)
      P.push({ k: 'cyl', s: [.36, 3.4, .36], p: rol, rz: 90, m: 'pad' });
      const top = pad.clone().add(n.clone().multiplyScalar(.75)), bot = X.V(0, G + .5, ft.z - 1.2);
      for (const sg of [-1, 1]) {
        LEGM.bar(P, X.V(sg * 1.2, bot.y, bot.z), X.V(sg * 1.2, top.y, top.z), .16, 'frame');   // 경사 프레임
        LEGM.bar(P, X.V(sg * 1.9, rol.y, rol.z), X.V(sg * 1.5, ft.y - .1, ft.z - .9), .1, 'frame');   // 롤러 받침
        LEGM.bar(P, X.V(sg * 1.2, top.y, top.z), X.V(sg * 1.2, G, top.z + .6), .16, 'frame');   // 앞 기둥
      }
      P.push({ k: 'box', s: [3.6, .25, top.z - bot.z + 2.6], p: X.V(0, G + .12, (top.z + bot.z) / 2), m: 'frame' });   // 바닥 받침
      return P;
    },
    box: { follow: true, at: X => { const a = X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), k = X.wp('lowerleg01.L').add(X.wp('lowerleg01.R')).multiplyScalar(.5); const c = a.clone().lerp(k, .28); return { x: 0, cy: c.y - .95, h: 1.0, z: c.z + .95, w: 3.4, d: 1.4, rx: 45 }; } },   // 허벅지 앞(골반 바로 아래)을 받치는 패드
    desc: '45° 기구에서 엉덩이로 상체를 숙였다 일으키기',
    hold: { t: '팔은 가슴 앞에 모으기', how: ['팔을 가슴 앞에서 가볍게 교차하고 손목은 편하게. 목은 척추와 일직선.'], bad: '머리 뒤로 깍지 끼고 당기면 목이 꺾여요.' },
    setup: { title: '머신 세팅', steps: [['패드 높이', '패드 윗부분이 골반 바로 아래(허벅지 위쪽)에 오게. 패드가 배에 걸리면 고관절이 접히지 않아요.'], ['발', '발판에 발을 평평하게, 뒤꿈치는 걸개에 걸어요.']] },
    phases: [['내려가기', '엉덩이를 접으며, 등은 곧게', 2.4, 'down'], ['멈춤', '', .5, 'hold'], ['올라오기', '엉덩이를 조이며 일직선까지', 1.8, 'up'], ['위에서', '허리 젖히지 않기', .8, 'rest']],
    pose(t, mk) {   // 다리는 45° 선에 고정, 고관절만 접힘
      const hf = 58 * t, pw = 45 + hf;
      return mk ? { pw, hipS: { L: hf, R: hf }, kneeS: { L: 0, R: 0 }, ankS: { L: 45, R: 45 }, L: 20 * t - 24 * (1 - t), T: 16 * t, C: -20 * (1 - t) }
        : { pw, hipS: { L: hf, R: hf }, kneeS: { L: 0, R: 0 }, ankS: { L: 45, R: 45 }, L: 0, T: 0, C: 0 };
    },
    place: (q, X) => ({ pt: X.wp('foot.L').add(X.wp('foot.R')).multiplyScalar(.5), to: X.V(0, -8.02 + .62, 0) }),
    hands(q, X) {
      const o = {}, c = X.wp('spine01').add(X.fwd().multiplyScalar(1.7)), up = X.up();
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, sh = X.wp('upperarm01.' + s), H = c.clone().add(X.V(-sg * .75, 0, 0)).add(up.clone().multiplyScalar(.5 * sg)); o[s] = { H, x: H.clone().sub(sh).normalize(), palm: X.fwd().negate() }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * 1, -.4, 0); return o;
    },
    roles: ph => ({ erector: 'T', glute: 'T', ham: 'G' }),
    checks: [['등은 곧게', q => (q.L || 0) <= 10, '내려갈 때 등이 말려요'], ['위에서 허리 젖히지 않기', q => (q.L || 0) >= -8, '올라와서 허리를 과하게 젖혀요']],
    cues: ['패드를 골반 바로 아래에 맞추고 몸을 일직선으로.', '등을 곧게 편 채 엉덩이를 접어 상체를 내려요.', '엉덩이를 조이며 몸이 일직선이 될 때까지만 올라와요.'],
    mcue: '내려갈 때 등이 말리고, 올라와서는 허리를 과하게 젖혀요',
    swap: ['덤벨 루마니안 데드리프트', '힙 쓰러스트']
  },
  lext: {
    grip: 1, name: '레그 익스텐션', load: 'none', free: true, track: 'weight', range: [10, 15], conc: 'down', camY: -3.5, camZ: 2.5, camD: 56,
    desc: '기구에 앉아 발목 앞 패드를 정강이로 밀어 무릎 펴기',
    hold: { t: '옆 손잡이 잡기', how: ['의자 옆 손잡이를 가볍게 잡아 엉덩이가 뜨지 않게 눌러 줘요. 손목은 곧게.'], bad: '손잡이를 세게 당기며 몸을 뒤로 젖히면 허리가 뜨고 반동이 생겨요.' },
    setup: { title: '머신 세팅', steps: [
      ['등받이', '무릎 뒤가 의자 끝에 닿고, 무릎 관절(무릎 옆 가운데)이 기구 회전축과 일직선이 되게 등받이를 앞뒤로 맞춰요.'],
      ['발목 패드', '정강이 아래쪽, 발등 바로 위(발목에서 손가락 두세 개 위)에 오게. 발등에 걸리면 발목이 꺾여요.'],
      ['시작 각도', '무릎 약 90°에서 시작. 그보다 더 깊이 굽혀 시작하지 않아요.'],
      ['시작 전 확인', '등과 엉덩이는 등받이·의자에 붙이고, 옆 손잡이를 잡아요.']
    ], tip: '무릎이 회전축보다 앞이나 뒤에 있으면 펼 때 패드가 정강이를 문지르며 무릎에 부담이 가요.' },
    phases: [['펴기', '발끝은 몸 쪽으로, 무릎을 끝까지', 1.8, 'down'], ['멈춤', '허벅지 앞을 1초 조이기', .8, 'hold'], ['내리기', '3초 동안 무릎 90°까지', 2.8, 'up'], ['아래에서', '원판을 내려놓지 않기', .5, 'rest']],
    pose(t, mk) {
      const pw = -12 - (mk ? 7 * t : 0), lift = mk ? .45 * t : 0, kn = mk ? Math.max(0, 88 - 96 * t) : 88 - 80 * t;
      return { pw, pw0: -12, lift, lock: mk && t > .8, hipS: { L: 92 + pw + (mk ? 10 * t : 0), R: 92 + pw + (mk ? 10 * t : 0) }, kneeS: { L: kn, R: kn }, ankS: { L: mk ? -25 * t : 8, R: mk ? -25 * t : 8 }, L: mk ? -6 * t : 0, T: 0, C: 0, elev: mk ? 6 * t : 0 };
    },
    place: (q, X) => ({ pt: X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), to: X.V(0, X.ground + LEGM.l2(X) + 1.5 + (q.lift || 0), 0) }),
    hands: (q, X) => LEGM.hands(q, X),
    parts: (q, X) => LEGM.ext(q, X, 'ext'),
    roles: ph => ph === 'down' || ph === 'hold' ? { quad: 'T', abs: 'G', forearm: 'G' } : { quad: 'T', abs: 'G', forearm: 'G' },   // 대퇴사두근
    checks: [
      ['엉덩이는 의자에 붙인 채', q => (q.lift || 0) < .15, '반동으로 차올려 엉덩이가 의자에서 떠요'],
      ['끝에서 무릎 살짝 여유', q => !q.lock, '끝에서 무릎을 쾅 잠가요'],
      ['발끝은 몸 쪽으로', q => q.ankS.L >= 0, '발끝을 펴서 발목으로 차요']
    ],
    cues: [
      '무릎 관절을 기구 회전축에 맞추고, 패드는 발목 바로 위 정강이에 와요. 등과 엉덩이는 붙이고 손잡이를 잡아요.',
      '발끝을 몸 쪽으로 당긴 채 정강이로 패드를 밀어 무릎을 펴요. 반동 없이 허벅지 앞으로 들어 올려요.',
      '끝에서 1초 허벅지 앞을 조이고, 무릎은 쾅 잠그지 않아요.',
      '3초 동안 천천히 내리며 무릎 90°에서 멈춰요. 원판이 쿵 내려앉지 않게.'
    ],
    mcue: '반동으로 차올리며 엉덩이가 의자에서 뜨고 몸이 뒤로 젖혀져요. 끝에서 무릎을 쾅 잠그고 발끝도 펴져요',
    swap: ['레그 프레스', '박스 스쿼트(맨몸)']
  },
  lcurl: {
    grip: 1, name: '시티드 레그 컬', load: 'none', free: true, track: 'weight', range: [10, 15], conc: 'down', camY: -3.5, camZ: 2.5, camD: 56,
    desc: '기구에 앉아 허벅지를 고정하고 발목 뒤 패드를 아래로 눌러 무릎 굽히기',
    hold: { t: '옆 손잡이 잡기', how: ['옆 손잡이를 잡아 상체를 등받이에 붙여 둬요. 손목은 곧게.'], bad: '손잡이를 당기며 상체를 앞으로 숙이면 엉덩이가 들리고 허리로 당기게 돼요.' },
    setup: { title: '머신 세팅', steps: [
      ['등받이', '무릎 관절(무릎 옆 가운데)이 기구 회전축과 일직선이 되게 등받이를 앞뒤로 맞춰요.'],
      ['종아리 패드', '발뒤꿈치 바로 위, 아킬레스건 위쪽 종아리 아래에 오게. 너무 위(종아리 가운데)면 무릎을 끝까지 못 굽혀요.'],
      ['허벅지 패드', '무릎 바로 위 허벅지를 위에서 꾹 눌러 틈이 없게 내려요. 이 패드가 엉덩이가 뜨는 걸 막아요.'],
      ['시작 전 확인', '다리는 거의 편 상태(무릎은 잠그지 않게)에서, 발끝을 몸 쪽으로 당겨요.']
    ], tip: '허벅지 패드가 헐거우면 당길 때 엉덩이가 들리고 허리로 당기게 돼요.' },
    phases: [['굽히기', '뒤꿈치로 패드를 아래·뒤로', 1.8, 'down'], ['멈춤', '허벅지 뒤를 1초 조이기', .8, 'hold'], ['펴기', '3초 동안 천천히', 2.8, 'up'], ['앞에서', '무릎 잠그지 않기', .5, 'rest']],
    pose(t, mk) {
      const pw = -10 + (mk ? 18 * t : 0), lift = mk ? .5 * t : 0, kn = mk ? 8 + 62 * t : 8 + 97 * t;
      return { pw, pw0: -10, lift, part: mk, hipS: { L: 92 + pw - (mk ? 14 * t : 0), R: 92 + pw - (mk ? 14 * t : 0) }, kneeS: { L: kn, R: kn }, ankS: { L: mk ? -25 * t : 8, R: mk ? -25 * t : 8 }, L: mk ? 8 * t : 0, T: mk ? 6 * t : 0, C: 0 };
    },
    place: (q, X) => ({ pt: X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), to: X.V(0, X.ground + LEGM.l2(X) + 1.5 + (q.lift || 0), 0) }),
    hands: (q, X) => LEGM.hands(q, X),
    parts: (q, X) => LEGM.ext(q, X, 'curl'),
    roles: () => ({ ham: 'T', calf: 'G', forearm: 'G' }),   // 햄스트링
    checks: [
      ['허벅지·엉덩이는 고정', q => (q.lift || 0) < .15, '상체를 숙이며 엉덩이가 들려요'],
      ['무릎을 90° 넘게 굽히기', q => !q.part, '반만 굽히고 다시 펴요'],
      ['발끝은 몸 쪽으로', q => q.ankS.L >= 0, '발끝을 펴서 종아리로 당겨요']
    ],
    cues: [
      '무릎 관절을 기구 회전축에 맞추고, 허벅지 패드로 무릎 위를 꾹 눌러 고정해요. 종아리 패드는 발뒤꿈치 바로 위.',
      '발끝을 몸 쪽으로 당긴 채 뒤꿈치로 패드를 아래·뒤로 눌러 무릎을 90° 넘게 굽혀요.',
      '끝에서 1초 허벅지 뒤를 조이고, 상체는 등받이에 붙인 채.',
      '3초 동안 천천히 펴되 끝에서 무릎을 잠그지 않아요.'
    ],
    mcue: '상체를 앞으로 숙이며 엉덩이가 들리고, 발끝을 펴서 종아리로 당겨요. 무릎은 반만 굽혀요',
    swap: ['덤벨 루마니안 데드리프트', '힙 쓰러스트']
  },
  hadd: {
    grip: 1, name: '힙 어덕션(모으기)', load: 'none', free: true, view: 'front', track: 'weight', range: [12, 15], conc: 'down', camY: -3.5, camZ: 1, camD: 54,
    desc: '기구에 기대 앉아 허벅지 안쪽 패드를 안으로 모으기',
    hold: { t: '옆 손잡이 잡기', how: ['옆 손잡이를 가볍게 잡고 등과 엉덩이를 등받이에 붙여요.'], bad: '손잡이를 당기며 상체를 앞으로 튀어나오게 하면 반동이 생겨요.' },
    setup: { title: '머신 세팅', steps: [
      ['앉기', '등과 엉덩이를 등받이 끝까지 붙여 앉고, 발은 발판에 올려요.'],
      ['패드', '무릎 바로 위 허벅지 안쪽에 패드가 오게 해요.'],
      ['시작 너비', '시작 레버로 벌리는 폭을 정해요. 허벅지 안쪽이 살짝 당기는 정도까지만. 처음엔 좁게 시작해요.'],
      ['시작 전 확인', '배에 힘, 허리는 등받이에. 무게는 15회를 깔끔하게 할 수 있을 만큼.']
    ], tip: '벌리기(어브덕션) 기구와 헷갈리지 않게 패드가 다리 안쪽에 오는지 꼭 확인해요.' },
    phases: [['모으기', '허벅지 안쪽으로 패드를 안으로', 1.8, 'down'], ['멈춤', '1초 꾹', .8, 'hold'], ['벌리기', '3초 동안 시작 너비까지', 2.8, 'up'], ['벌린 채', '원판 닿기 전 멈춤', .5, 'rest']],
    pose(t, mk) {
      const pw = -22 + (mk ? 18 * t : 0), ab = mk ? 3 + 52 * (1 - t) : 3 + 37 * (1 - t);
      return { pw, pw0: -22, wide: mk, hipS: { L: 98 + pw, R: 98 + pw }, kneeS: { L: 96, R: 96 }, ankS: { L: 4, R: 4 }, abS: { L: ab, R: ab }, L: mk ? 10 * t : 0, T: mk ? 8 * t : 0, C: 0 };
    },
    place: (q, X) => ({ pt: X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), to: X.V(0, X.ground + LEGM.l2(X) + 1.4, 0) }),
    hands: (q, X) => LEGM.hands(q, X),
    parts: (q, X) => LEGM.ab(q, X, 'in'),
    roles: () => ({ adduct: 'T', abs: 'G', forearm: 'G' }),   // 내전근
    checks: [
      ['시작 너비는 살짝 당기는 정도', q => !q.wide, '시작을 너무 넓게 벌려 허벅지 안쪽이 과하게 늘어나요'],
      ['상체는 등받이에', q => (q.pw || 0) <= -12, '모을 때 상체가 앞으로 튀어나와요']
    ],
    cues: [
      '등과 엉덩이를 등받이에 붙이고 발은 발판에. 패드는 무릎 바로 위 허벅지 안쪽.',
      '숨 내쉬며 허벅지 안쪽 힘으로 패드를 모아요. 무릎이 아니라 허벅지 안쪽으로 미는 느낌.',
      '모은 채 1초 꾹, 상체는 등받이에 그대로.',
      '3초 동안 천천히 벌리며 시작 너비에서 멈춰요. 원판이 쿵 닿지 않게.'
    ],
    mcue: '시작을 너무 넓게 벌려 허벅지 안쪽이 과하게 늘어나고, 모을 때 상체가 앞으로 튀어나오며 반동을 써요',
    swap: ['고블릿 스쿼트', '리버스 런지']
  },
  habd: {
    grip: 1, name: '힙 어브덕션(벌리기)', load: 'none', free: true, view: 'front', track: 'weight', range: [12, 15], conc: 'down', camY: -3.5, camZ: 1, camD: 54,
    desc: '기구에 기대 앉아 허벅지 바깥 패드를 바깥으로 벌리기',
    hold: { t: '옆 손잡이 잡기', how: ['옆 손잡이를 가볍게 잡고 등과 엉덩이를 등받이에 붙여요.'], bad: '손잡이를 당기며 허리를 젖히면 엉덩이가 들썩여요.' },
    setup: { title: '머신 세팅', steps: [
      ['앉기', '등과 엉덩이를 등받이 끝까지 붙여 앉고, 발은 발판에 올려요.'],
      ['패드', '무릎 바로 위 허벅지 바깥쪽에 패드가 오게 해요.'],
      ['시작 너비', '다리를 모은 상태(무릎이 거의 붙은 정도)에서 시작해요.'],
      ['시작 전 확인', '배에 힘, 허리는 등받이에. 무게는 15회를 깔끔하게 할 수 있을 만큼.']
    ], tip: '엉덩이 옆(중둔근)에 힘이 들어오는지 느껴 보세요. 허벅지 바깥만 뻐근하면 무게를 줄여요.' },
    phases: [['벌리기', '무릎으로 패드를 바깥으로', 1.8, 'down'], ['멈춤', '엉덩이 옆을 1초 조이기', .8, 'hold'], ['모으기', '3초 동안 천천히', 2.8, 'up'], ['모은 채', '원판 닿기 전 멈춤', .5, 'rest']],
    pose(t, mk) {
      const pw = -22 - (mk ? 6 * t : 0), ab = mk ? 3 + 47 * t : 3 + 37 * t, lift = mk ? .45 * t : 0;
      return { pw, pw0: -22, lift, hipS: { L: 98 + pw, R: 98 + pw }, kneeS: { L: 96, R: 96 }, ankS: { L: 4, R: 4 }, abS: { L: ab, R: ab }, L: mk ? -14 * t : 0, T: 0, C: 0 };
    },
    place: (q, X) => ({ pt: X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), to: X.V(0, X.ground + LEGM.l2(X) + 1.4 + (q.lift || 0), 0) }),
    hands: (q, X) => LEGM.hands(q, X),
    parts: (q, X) => LEGM.ab(q, X, 'out'),
    roles: () => ({ glute: 'T', abs: 'G', forearm: 'G' }),   // 중둔근(엉덩이 옆)
    checks: [
      ['엉덩이는 의자에 붙인 채', q => (q.lift || 0) < .15, '엉덩이를 들썩이며 반동으로 벌려요'],
      ['허리는 등받이에', q => (q.L || 0) >= -6, '허리를 젖혀 등받이에서 떠요']
    ],
    cues: [
      '등과 엉덩이를 등받이에 붙이고 발은 발판에. 패드는 무릎 바로 위 허벅지 바깥.',
      '숨 내쉬며 무릎으로 패드를 바깥으로 밀어 벌려요. 엉덩이 옆이 조이는 느낌.',
      '벌린 채 1초, 허리와 엉덩이는 붙인 그대로.',
      '3초 동안 천천히 모으며 원판이 닿기 전에 멈춰요.'
    ],
    mcue: '허리를 젖히고 엉덩이를 들썩이며 반동으로 크게 벌려요',
    swap: ['사이드 플랭크', '힙 쓰러스트']
  },
  cfly: {
    grip: 1, name: '케이블 플라이(가슴 가운데)', load: 'none', track: 'weight', range: [12, 15], conc: 'down', view: 'q', camD: 60, stance: { x: 1.5, rot: 4 },
    desc: '양쪽 케이블을 어깨 높이에서 잡고 큰 원을 그리며 가슴 앞으로 모으기',
    hold: { t: 'D손잡이 · 손바닥이 앞 → 끝에서 서로 마주 봄', how: ['손잡이 가운데를 손바닥 깊숙이 쥐고 엄지까지 감싸요. 손목은 전완과 일직선.', '팔꿈치는 살짝 굽힌 각도를 처음부터 끝까지 그대로 둬요.'], bad: '손목을 뒤로 젖혀 손바닥으로 밀면 가슴 대신 손목·어깨 앞에 힘이 몰려요.' },
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '양쪽 모두 어깨 높이(가슴 위쪽)에 맞춰요.'], ['손잡이', '양쪽에 D손잡이(한 손 손잡이)를 걸어요.'], ['서는 위치', '두 케이블 가운데에서 손잡이를 잡고 한 발 앞으로 나와요. 발은 골반너비나 앞뒤로 살짝 엇갈리게.'], ['시작 자세', '상체를 10° 정도만 숙이고, 팔꿈치를 살짝 굽혀 팔을 옆으로 벌린 데서 시작해요. 가슴은 들고 어깨는 내려요.']], tip: '무게보다 가슴이 늘어났다 조여지는 느낌이 먼저예요. 처음엔 가볍게.' },
    phases: [['모으기', '팔꿈치 각도 그대로 큰 원을 그리며', 1.6, 'down'], ['멈춤', '가슴 가운데를 1초 꾹', .7, 'hold'], ['벌리기', '가슴이 늘어나는 곳까지 천천히', 2.6, 'up'], ['숨 고르기', '', .5, 'rest']],
    pose(t, mk) { return mk ? { knee: 10, hip: 12, L: 0, T: 10 * t, C: 8 * t, P: 0, ank: 'solve', ankRange: [-10, 15], elev: 12 * t, bend: 1 } : { knee: 10, hip: 12, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], elev: -2, scap: -6 * (1 - t) }; },
    hands: (q, X) => CX.fly(q, X, [.95, -.05, -.2], [-.22, -.08, 1]),
    parts: (q, X) => CX.cross(q, X, 'mid'),
    roles: () => ({ pec: 'T', delt: 'G', bicep: 'G', abs: 'G' }),
    checks: [['팔꿈치 각도 고정', q => !q.bend, '팔꿈치를 굽혔다 펴며 미는 동작이 돼요'], ['어깨는 내린 채', q => (q.elev || 0) < 6, '어깨가 들리고 앞으로 말려요']],
    cues: ['도르래는 어깨 높이, 손잡이를 잡고 한 발 앞으로. 가슴은 들고 어깨는 내려요.', '팔꿈치를 살짝 굽힌 각도 그대로, 큰 통을 안듯 원을 그리며 손을 가슴 앞으로 모아요.', '가운데서 1초 가슴을 꾹 조이고, 손이 서로 부딪히지 않게.', '가슴이 늘어나는 곳까지만 천천히 벌려요. 손이 어깨선 뒤로 너무 넘어가지 않게.'],
    mcue: '팔꿈치를 굽혔다 펴며 미는 동작이 되고, 어깨가 들리며 앞으로 말려요',
    swap: ['체스트 프레스 머신', '덤벨 벤치 프레스']
  },
  cflyl: {
    grip: 1, name: '로우 투 하이 케이블 플라이(윗가슴)', load: 'none', track: 'weight', range: [12, 15], conc: 'down', view: 'q', camD: 60, stance: { x: 1.5, rot: 4 },
    desc: '아래 도르래에서 손잡이를 위로 퍼 올리듯 얼굴 아래까지 모으기',
    hold: { t: 'D손잡이 · 손바닥이 위·앞', how: ['손잡이를 손바닥 깊숙이 쥐고 손목은 곧게.', '팔꿈치는 살짝 굽힌 채 고정해요.'], bad: '손목을 위로 꺾어 퍼 올리면 손목에 부담이 가요.' },
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '양쪽 모두 가장 아래(무릎 아래)에 맞춰요.'], ['손잡이', '양쪽에 D손잡이를 걸어요.'], ['서는 위치', '가운데서 손잡이를 잡고 한 발 앞으로. 상체는 곧게 세워요.'], ['시작 자세', '팔을 몸 옆 아래로 비스듬히 내린 데서, 팔꿈치는 살짝 굽혀요.']], tip: '아래에서 위로 비스듬히 올라가는 선이 쇄골 아래 윗가슴 결과 같은 방향이에요.' },
    phases: [['올려 모으기', '아래에서 위로 비스듬히, 큰 원으로', 1.6, 'down'], ['멈춤', '쇄골 아래 윗가슴을 1초', .7, 'hold'], ['내리기', '천천히 몸 옆 아래로', 2.6, 'up'], ['숨 고르기', '', .5, 'rest']],
    pose(t, mk) { return mk ? { knee: 8, hip: -2, L: -12 * t, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], elev: 14 * t, bend: 1 } : { knee: 8, hip: 2, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], elev: -2, scap: -6 }; },
    hands: (q, X) => CX.fly(q, X, [.75, -.68, .05], [-.2, .32, 1]),
    parts: (q, X) => CX.cross(q, X, 'low'),
    roles: () => ({ pec: 'T', delt: 'G', bicep: 'G', abs: 'G' }),
    checks: [['팔꿈치 각도 고정', q => !q.bend, '팔을 굽혀 앞으로 들어 올려요'], ['허리는 그대로', q => (q.L || 0) > -6, '허리를 젖혀 몸으로 퍼 올려요']],
    cues: ['도르래는 가장 아래, 손잡이를 잡고 한 발 앞으로 나와 상체를 세워요.', '팔꿈치 각도 그대로, 아래에서 위로 비스듬히 큰 원을 그리며 턱 아래·가슴 위 높이로 모아요.', '모은 곳에서 1초, 윗가슴(쇄골 아래)을 조여요. 어깨는 내린 채.', '천천히 몸 옆 아래로 돌아가요.'],
    mcue: '허리를 젖히고 어깨를 으쓱하며, 팔을 굽혀 앞으로 들어 올려요',
    swap: ['스미스 벤치 프레스', '인클라인 푸시업']
  },
  cflyh: {
    grip: 1, name: '하이 투 로우 케이블 플라이(아랫가슴)', load: 'none', track: 'weight', range: [12, 15], conc: 'down', view: 'q', camD: 60, stance: { x: 1.5, rot: 4 },
    desc: '위 도르래에서 손잡이를 아래로 감싸 내리듯 배꼽 앞까지 모으기',
    hold: { t: 'D손잡이 · 손바닥이 아래·앞', how: ['손잡이를 손바닥 깊숙이 쥐고 손목은 곧게.', '팔꿈치는 살짝 굽힌 채 고정해요.'], bad: '손목을 꺾어 누르면 손목·어깨 앞에 부담이 가요.' },
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '양쪽 모두 머리보다 높게(가장 위 근처) 맞춰요.'], ['손잡이', '양쪽에 D손잡이를 걸어요.'], ['서는 위치', '가운데서 손잡이를 잡고 한 발 앞으로. 상체를 15~20° 숙여요.'], ['시작 자세', '팔을 옆 위로 비스듬히 벌린 데서, 팔꿈치는 살짝 굽혀요. 가슴은 들고.']], tip: '위에서 아래로 내려오는 선이 아랫가슴 결과 같은 방향이에요.' },
    phases: [['내려 모으기', '위에서 아래로 비스듬히, 큰 원으로', 1.6, 'down'], ['멈춤', '배꼽 앞에서 아랫가슴을 1초', .7, 'hold'], ['올리기', '천천히 옆 위로', 2.6, 'up'], ['숨 고르기', '', .5, 'rest']],
    pose(t, mk) { return mk ? { knee: 12, hip: 18 + 14 * t, L: 0, T: 14 * t, C: 8 * t, P: 0, ank: 'solve', ankRange: [-10, 15], elev: 10 * t, bend: 1 } : { knee: 12, hip: 18, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], elev: -2, scap: -6 * (1 - t) }; },
    hands: (q, X) => CX.fly(q, X, [.75, .62, -.12], [-.2, -.5, 1]),
    parts: (q, X) => CX.cross(q, X, 'high'),
    roles: () => ({ pec: 'T', delt: 'G', lat: 'G', abs: 'G' }),
    checks: [['팔꿈치 각도 고정', q => !q.bend, '팔을 굽혀 아래로 밀어요'], ['상체는 그대로', q => (q.T || 0) < 6, '몸을 숙이며 몸무게로 눌러요']],
    cues: ['도르래는 높게, 손잡이를 잡고 한 발 앞으로. 상체는 15~20°만 숙이고 가슴은 들어요.', '팔꿈치 각도 그대로, 위에서 아래로 비스듬히 큰 원을 그리며 배꼽 앞에서 모아요.', '모은 곳에서 1초, 아랫가슴을 조여요.', '천천히 옆 위로 돌아가요. 어깨가 귀 쪽으로 끌려 올라가지 않게.'],
    mcue: '몸을 숙이며 몸무게로 누르고, 팔을 굽혀 아래로 밀어요',
    swap: ['체스트 프레스 머신', '덤벨 벤치 프레스']
  },
  sapd: {
    grip: 1, name: '스트레이트 암 풀다운', load: 'none', track: 'weight', range: [12, 15], conc: 'down', camD: 58, camY: .5, stance: { x: 1.45, rot: 4 },
    desc: '위 도르래의 바를 팔을 편 채 허벅지까지 당겨 내리기(광배근)',
    grips: [
      { k: 'bar', name: '일자바', t: '오버핸드 · 손등이 위, 어깨너비', how: ['바를 어깨너비로 손등이 위로 오게 잡고 엄지까지 감싸요.', '손목은 곧게, 바는 손바닥 아래쪽에 걸려요.'], bad: '손목을 꺾어 바를 누르면 팔 앞쪽에 힘이 몰려요.' },
      { k: 'rope', name: '로프', t: '로프 · 손바닥이 서로 마주 봄', how: ['로프 매듭 바로 위를 엄지가 위로 오게 쥐어요.', '끝에서 양손을 살짝 벌려 허벅지 옆으로.'], bad: '손목을 굽혀 당기면 전완이 먼저 지쳐요.' }
    ],
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '가장 위(머리보다 높게)에 맞춰요.'], ['손잡이', '일자바나 로프(그립 칸에서 바꿔 볼 수 있어요).'], ['서는 위치', '케이블 앞에서 두 발짝 물러나 엉덩이를 뒤로 빼고 상체를 30° 정도 숙여요. 무릎은 살짝.'], ['시작 자세', '팔을 편 채 눈높이 앞에서 바를 잡고, 어깨는 귀에서 멀리.']], tip: '팔꿈치는 살짝만 굽힌 채 고정. 팔이 아니라 겨드랑이(광배근)로 내린다는 느낌이에요.' },
    phases: [['당겨 내리기', '팔은 편 채 큰 호를 그리며 허벅지까지', 1.6, 'down'], ['멈춤', '겨드랑이를 1초 조이기', .7, 'hold'], ['올리기', '눈높이까지 천천히', 2.6, 'up'], ['숨 고르기', '', .5, 'rest']],
    pose(t, mk) { return mk ? { knee: 16, hip: 30 + 16 * t, L: 10 * t, T: 10 * t, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], bend: 1 } : { knee: 15, hip: 30, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], scap: -8 * t, elev: -4 }; },
    hands(q, X) {
      const t = q.t || 0, g = (X.grip() || { k: 'bar' }).k, o = {}, ph = (118 - 103 * t) * Math.PI / 180;
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, sh = CX.sh(X, s), dir = X.V(0, -Math.cos(ph), Math.sin(ph)), H = sh.clone().add(dir.clone().multiplyScalar(CX.R(X, s) * (q.bend ? .95 - .3 * t : .95)));
        H.x = sg * (g === 'bar' ? 1.25 : .5 + .4 * t);
        o[s] = { H, x: dir, palm: g === 'bar' ? X.V(0, -Math.sin(ph), -Math.cos(ph)) : X.V(-sg, 0, 0) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * .4, .2, -1); return o;
    },
    parts: (q, X) => { const P = [], b = X.bind('upperarm01.L'), pul = X.V(0, b.y + 5.2, b.z + 7.5); CX.tower(P, X, pul, X.V(0, 0, -1)); CX.att(P, X, q, pul, (X.grip() || { k: 'bar' }).k); return P; },
    roles: ph => ({ lat: 'T', tricep: 'G', trap: 'G', abs: 'G' }),
    checks: [['팔은 편 채', q => !q.bend, '팔꿈치를 굽혀 푸시다운처럼 눌러요'], ['상체는 고정', q => (q.hip || 0) <= 32, '몸을 숙이며 몸무게로 당겨요']],
    cues: ['도르래는 가장 위, 두 발짝 물러나 엉덩이를 뒤로 빼고 상체를 30° 숙여요.', '팔을 거의 편 채, 큰 호를 그리며 바를 허벅지까지 내려요. 겨드랑이로 누르는 느낌.', '끝에서 1초 광배근을 조이고, 어깨는 귀에서 멀리.', '눈높이까지 천천히 올라가며 등이 늘어나는 걸 느껴요.'],
    mcue: '팔꿈치를 굽혀 푸시다운처럼 누르고, 몸을 숙이며 몸무게로 당겨요',
    swap: ['랫 풀다운', '밴드 랫 풀다운']
  },
  cstrow: {
    grip: 1, name: '스탠딩 케이블 로우', load: 'none', track: 'weight', range: [10, 12], conc: 'down', camD: 58, stance: { x: 1.5, rot: 4 },
    desc: '가슴 높이 도르래의 V바를 서서 배 쪽으로 당기기',
    hold: { t: 'V바(ㅅ자) · 손바닥이 서로 마주 봄', how: ['V바 양쪽 손잡이를 엄지가 위로 오게 잡아요.', '손목은 곧게, 팔꿈치는 몸통 가까이 뒤로.'], bad: '손목을 굽혀 감아 당기면 등 대신 팔이 먼저 지쳐요.' },
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '가슴~명치 높이에 맞춰요.'], ['손잡이', 'V바(ㅅ자)를 걸어요.'], ['서는 위치', '케이블을 보고 두 발짝 물러나, 무릎을 살짝 굽히고 엉덩이를 뒤로 빼 상체를 20~25° 숙여요.'], ['시작 자세', '팔을 앞으로 편 채 등은 곧게, 배에 힘. 어깨가 앞으로 끌려가지 않게.']], tip: '의자 없이 서서 하니 하체·코어로 몸을 단단히 고정하는 게 먼저예요.' },
    phases: [['당기기', '팔꿈치를 뒤로, 날개뼈 모으기', 1.6, 'down'], ['멈춤', '배 앞에서 1초', .7, 'hold'], ['펴기', '팔을 천천히 앞으로', 2.6, 'up'], ['숨 고르기', '', .5, 'rest']],
    pose(t, mk) { return mk ? { knee: 20, hip: 25 - 25 * t, L: -10 * t, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], elev: 12 * t, swing: t > .3 } : { knee: 20, hip: 25, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], scap: 10 * t, elev: -2 }; },
    hands(q, X) {
      const t = q.t || 0, o = {}, b = X.bind('upperarm01.L'), pul = X.V(0, b.y - 1.6, b.z + 10), fw = X.fwd();
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, sh = CX.sh(X, s), d = pul.clone().sub(sh).normalize(), Hs = sh.clone().add(d.multiplyScalar(CX.R(X, s) * .92)); Hs.x = sg * .38;
        const He = X.wp('spine01').add(fw.clone().multiplyScalar(1.6)).add(X.V(sg * .42, -.2, 0)), H = Hs.lerp(He, t);
        o[s] = { H, x: pul.clone().sub(H).normalize(), palm: X.V(-sg, 0, 0) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * .35, -.4, -1); return o;
    },
    parts: (q, X) => { const P = [], b = X.bind('upperarm01.L'), pul = X.V(0, b.y - 1.6, b.z + 10); CX.tower(P, X, pul, X.V(0, 0, -1)); CX.att(P, X, q, pul, 'v'); return P; },
    roles: () => ({ lat: 'T', trap: 'T', bicep: 'G', erector: 'G', forearm: 'G' }),
    checks: [['상체 각도 고정', q => !q.swing, '몸을 뒤로 젖히며 반동으로 당겨요'], ['어깨는 내린 채', q => (q.elev || 0) < 6, '어깨가 귀 쪽으로 으쓱 올라가요']],
    cues: ['도르래는 가슴 높이, V바를 잡고 두 발짝 물러나 무릎을 살짝 굽히고 상체를 20~25° 숙여요.', '팔꿈치를 몸통 옆으로 뒤로 보내며 V바를 배꼽 위로 당기고, 날개뼈를 모아요.', '끝에서 1초, 상체 각도는 그대로.', '팔을 천천히 앞으로 펴며 등이 늘어나게. 허리는 곧게.'],
    mcue: '몸을 뒤로 젖히며 반동으로 당기고 어깨가 으쓱 올라가요',
    swap: ['시티드 로우 머신', '원암 덤벨 로우']
  },
  cfrontr: {
    grip: 1, name: '케이블 프론트 레이즈', load: 'none', track: 'weight', range: [12, 15], conc: 'down', camD: 56, stance: { x: 1.5, rot: 4 },
    desc: '아래 도르래를 등지고 서서 바를 어깨 높이까지 앞으로 들기',
    grips: [
      { k: 'bar', name: '일자바', t: '오버핸드 · 손등이 앞, 어깨너비', how: ['바를 손등이 앞을 보게 어깨너비로 잡아요. 엄지까지 감싸고 손목은 곧게.'], bad: '손목을 위로 꺾어 들면 손목에 부담이 가요.' },
      { k: 'rope', name: '로프', t: '로프 · 손바닥이 서로 마주 봄', how: ['로프 매듭 바로 위를 엄지가 위로 오게 쥐어요. 어깨가 편한 분께 좋아요.'], bad: '로프를 몸 뒤로 끌어당기듯 흔들면 허리를 써요.' }
    ],
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '가장 아래로 맞춰요.'], ['손잡이', '일자바나 로프.'], ['서는 위치', '케이블을 등지고 서서, 케이블이 두 다리 사이로 지나가게 해요. 한 발짝 앞으로.'], ['시작 자세', '바를 허벅지 앞에 두고 팔은 거의 편 채. 배에 힘, 어깨는 내려요.']] },
    phases: [['들기', '팔은 편 채 어깨 높이까지', 1.6, 'down'], ['멈춤', '어깨 높이에서 1초', .6, 'hold'], ['내리기', '천천히 허벅지 앞까지', 2.6, 'up'], ['숨 고르기', '', .5, 'rest']],
    pose(t, mk) { return mk ? { knee: 8, hip: -4 * t, L: -14 * t, T: -6 * t, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], elev: 14 * t, hi: 1 } : { knee: 8, hip: 4, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], elev: -2 }; },
    hands(q, X) {
      const t = q.t || 0, g = (X.grip() || { k: 'bar' }).k, o = {}, ph = (12 + (q.hi ? 105 : 78) * t) * Math.PI / 180;
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, dir = X.V(0, -Math.cos(ph), Math.sin(ph)), H = CX.sh(X, s).add(dir.clone().multiplyScalar(CX.R(X, s) * .95)); H.x = sg * (g === 'bar' ? 1.0 : .45);
        o[s] = { H, x: dir, palm: g === 'bar' ? X.V(0, -Math.sin(ph), -Math.cos(ph)) : X.V(-sg, 0, 0) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * .5, -.3, -1); return o;
    },
    parts: (q, X) => { const P = [], b = X.bind('upperarm01.L'), pul = X.V(0, X.ground + 1.0, b.z - 4.5); CX.tower(P, X, pul, X.V(0, 0, 1)); CX.att(P, X, q, pul, (X.grip() || { k: 'bar' }).k); return P; },
    roles: () => ({ delt: 'T', trap: 'G', abs: 'G', forearm: 'G' }),
    checks: [['몸통은 고정', q => (q.L || 0) > -6, '허리를 젖혀 반동으로 들어요'], ['어깨 높이까지만', q => !q.hi, '머리 위까지 너무 높이 들어요']],
    cues: ['도르래는 가장 아래, 케이블을 등지고 다리 사이로 지나가게 서요.', '팔은 거의 편 채 바를 앞으로 들어 어깨 높이까지. 어깨는 내린 채.', '어깨 높이에서 1초.', '천천히 허벅지 앞까지 내려요. 몸이 앞뒤로 흔들리지 않게.'],
    mcue: '허리를 젖히고 어깨를 으쓱하며 반동으로 머리 위까지 들어요',
    swap: ['덤벨 숄더 프레스', '밴드 풀 어파트']
  },
  clat: {
    grip: 1, name: '케이블 레터럴 레이즈', load: 'none', track: 'weight', range: [12, 15], conc: 'down', view: 'front', camD: 60, stance: { x: 1.5, rot: 4 },
    desc: '양쪽 아래 도르래를 엇갈려 잡고 팔을 옆으로 어깨 높이까지 들기',
    hold: { t: 'D손잡이 · 엇갈려 잡기', how: ['오른쪽 케이블은 왼손, 왼쪽 케이블은 오른손으로 잡아 케이블이 몸 앞에서 X자로 엇갈려요.', '손목은 곧게, 새끼손가락이 엄지보다 살짝 높지 않게 수평으로.'], bad: '손목을 꺾어 손으로 들면 어깨 대신 손목·승모근이 일해요.' },
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '양쪽 모두 가장 아래로.'], ['손잡이', '양쪽에 D손잡이.'], ['서는 위치', '두 케이블 가운데, 케이블을 엇갈려 잡고 반 발짝 앞으로.'], ['시작 자세', '손은 몸 앞 아래에서, 팔꿈치는 살짝 굽혀 고정. 어깨는 내려요.']], tip: '케이블은 맨 아래에서부터 장력이 걸려 덤벨보다 아래 구간이 더 잘 느껴져요. 가볍게 시작해요.' },
    phases: [['들기', '팔꿈치부터 옆으로, 어깨 높이까지', 1.6, 'down'], ['멈춤', '1초', .6, 'hold'], ['내리기', '천천히 몸 앞 아래로', 2.6, 'up'], ['숨 고르기', '', .5, 'rest']],
    pose(t, mk) { return mk ? { knee: 8, hip: 4, L: -8 * t, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], elev: 16 * t, bend: 1 } : { knee: 8, hip: 6, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], elev: -3 }; },
    hands(q, X) {
      const t = q.t || 0, o = {};
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, d0 = X.V(sg * .18, -1, .32).normalize(), d1 = X.V(sg, -.06, .3).normalize(), dir = d0.lerp(d1, t).normalize();
        const H = CX.sh(X, s).add(dir.clone().multiplyScalar(CX.R(X, s) * (q.bend ? .92 - .22 * t : .92)));
        o[s] = { H, x: dir, palm: CX.orth(X.V(-sg * .5, 0, -.8).lerp(X.V(0, -1, 0), t), dir) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1), .4, -.4); return o;
    },
    parts: (q, X) => CX.cross(q, X, 'low', true),
    roles: () => ({ delt: 'T', trap: 'G', abs: 'G' }),
    checks: [['어깨는 내린 채', q => (q.elev || 0) < 6, '어깨를 으쓱 올려 승모근으로 들어요'], ['팔꿈치 각도 고정', q => !q.bend, '팔을 굽혀 손으로 끌어올려요']],
    cues: ['도르래는 양쪽 가장 아래, 케이블을 엇갈려 잡고 가운데 서요.', '팔꿈치를 살짝 굽힌 채, 팔꿈치부터 옆으로 들어 어깨 높이까지.', '어깨 높이에서 1초, 어깨는 귀에서 멀리.', '천천히 몸 앞 아래로 돌아와요.'],
    mcue: '어깨를 으쓱 올리고 몸을 젖히며, 팔을 굽혀 손으로 끌어올려요',
    swap: ['덤벨 숄더 프레스', '밴드 풀 어파트']
  },
  cshrug: {
    grip: 1, name: '케이블 슈러그', load: 'none', track: 'weight', range: [12, 15], conc: 'down', camD: 52, camY: 1, stance: { x: 1.45, rot: 4 },
    desc: '아래 도르래의 바를 팔을 편 채 어깨만 귀 쪽으로 으쓱 올리기',
    hold: { t: '오버핸드 · 어깨너비', how: ['바를 손등이 앞을 보게 어깨너비로 잡아요.', '팔은 힘을 빼고 갈고리처럼, 손목은 곧게.'], bad: '팔을 굽혀 당기면 이두가 대신 들어요.' },
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '가장 아래로.'], ['손잡이', '일자바.'], ['서는 위치', '케이블을 보고 한 발짝 앞에 서서 바를 허벅지 앞에 둬요.'], ['시작 자세', '팔은 편 채, 가슴은 들고 턱은 살짝 당겨요.']] },
    phases: [['올리기', '어깨를 귀 쪽으로 곧게 위로', 1.2, 'down'], ['멈춤', '위에서 1초', .8, 'hold'], ['내리기', '천천히 끝까지', 2.0, 'up'], ['숨 고르기', '', .5, 'rest']],
    pose(t, mk) { return mk ? { knee: 6, hip: 4, L: 0, T: 6 * t, C: 16 * t, P: 0, ank: 'solve', ankRange: [-10, 15], elev: 14 * t, bend: 1 } : { knee: 6, hip: 4, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], elev: -4 + 26 * t }; },
    hands(q, X) {
      const t = q.t || 0, o = {};
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, dir = X.V(0, -1, q.bend ? .12 + .5 * t : .12).normalize(), H = CX.sh(X, s).add(dir.clone().multiplyScalar(CX.R(X, s) * (q.bend ? .95 - .2 * t : .95))); H.x = sg * 1.05;
        o[s] = { H, x: dir, palm: CX.orth(X.V(0, 0, -1), dir) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * .5, 0, -1); return o;
    },
    parts: (q, X) => { const P = [], b = X.bind('upperarm01.L'), pul = X.V(0, X.ground + 1.0, b.z + 4.0); CX.tower(P, X, pul, X.V(0, 0, -1)); CX.att(P, X, q, pul, 'bar'); return P; },
    roles: () => ({ trap: 'T', forearm: 'G', abs: 'G' }),
    checks: [['곧게 위로', q => (q.C || 0) < 6, '어깨를 앞으로 굴리고 고개가 앞으로 빠져요'], ['팔은 편 채', q => !q.bend, '팔을 굽혀 당겨요']],
    cues: ['도르래는 가장 아래, 바를 어깨너비로 잡고 팔은 편 채 서요.', '어깨를 귀 쪽으로 곧게 위로 으쓱 올려요. 굴리지 않아요.', '위에서 1초 꾹.', '천천히 끝까지 내려 어깨가 늘어나게.'],
    mcue: '어깨를 앞으로 굴리며 고개가 빠지고, 팔을 굽혀 당겨요',
    swap: ['페이스 풀', '밴드 풀 어파트']
  },
  ccurl: {
    grip: 1, name: '케이블 컬', load: 'none', track: 'weight', range: [10, 15], conc: 'down', camD: 50, stance: { x: 1.45, rot: 6 },
    desc: '아래 도르래의 바나 로프를 팔꿈치를 옆구리에 둔 채 감아 올리기',
    grips: [
      { k: 'bar', name: '일자바(언더핸드)', t: '언더핸드 · 손바닥이 앞, 어깨너비', how: ['바를 손바닥이 위로 오게 어깨너비로 잡고 엄지까지 감싸요.', '손목은 전완과 일직선.'], bad: '손목을 몸 쪽으로 말아 올리면 전완이 먼저 지쳐요.' },
      { k: 'rope', name: '로프(해머)', t: '해머 컬 · 손바닥이 서로 마주 봄', how: ['로프 매듭 바로 위를 엄지가 위로 오게 쥐어요.', '상완근·상완요골근까지 같이 써요. 손목이 불편한 분께 좋아요.'], bad: '로프를 몸 앞으로 휘두르면 어깨가 대신 들어요.' }
    ],
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '가장 아래로.'], ['손잡이', '일자바나 로프(그립 칸에서 바꿔 볼 수 있어요).'], ['서는 위치', '케이블을 보고 한 발짝 물러나 서요. 발은 골반너비.'], ['시작 자세', '팔꿈치를 옆구리에 붙이고 팔은 거의 편 채. 배에 힘.']], tip: '케이블은 아래에서부터 장력이 걸려 덤벨보다 처음 구간이 더 잘 느껴져요.' },
    phases: [['감아 올리기', '팔꿈치는 옆구리에', 1.5, 'down'], ['멈춤', '위에서 1초 꾹', .6, 'hold'], ['내리기', '천천히 거의 펴질 때까지', 2.5, 'up'], ['숨 고르기', '', .5, 'rest']],
    pose(t, mk) { return mk ? { knee: 6, hip: -4 - 8 * t, L: -6 * t, T: -6 * t, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], fl: t } : { knee: 6, hip: 0, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15] }; },
    hands(q, X) {
      const o = {}, t = q.t || 0, fl = q.fl || 0, rope = (X.grip() || {}).k === 'rope';
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, A = X.arm(s), sh = X.wp('upperarm01.' + s), ua = X.V(0, -1, .08 + fl * .55).normalize(), E = sh.clone().add(ua.multiplyScalar(A.l1)).add(X.V(sg * .1, 0, 0));
        const a = (8 + 125 * t) * Math.PI / 180, dir = X.V(0, -Math.cos(a), Math.sin(a)), H = E.clone().add(dir.clone().multiplyScalar((A.l2 + A.gc) * .97)); H.x = sg * (rope ? .5 : 1.05);
        o[s] = { H, x: dir, palm: rope ? X.V(-sg, 0, 0) : X.V(0, Math.sin(a), Math.cos(a)) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * .05, -1, -.3); return o;
    },
    parts: (q, X) => { const P = [], b = X.bind('upperarm01.L'), pul = X.V(0, X.ground + 1.0, b.z + 4.2); CX.tower(P, X, pul, X.V(0, 0, -1)); CX.att(P, X, q, pul, (X.grip() || { k: 'bar' }).k); return P; },
    roles: ph => ({ bicep: 'T', forearm: 'G', abs: 'G' }),
    checks: [['팔꿈치는 옆구리에', q => !q.fl, '팔꿈치가 앞으로 나오며 어깨로 들어요'], ['몸통은 고정', q => (q.hip || 0) >= -2, '몸을 뒤로 젖혀 반동으로 들어요']],
    cues: ['도르래는 가장 아래, 케이블을 보고 서서 팔꿈치를 옆구리에 붙여요.', '팔꿈치는 그 자리, 손만 감아 올려 어깨 앞까지.', '위에서 1초 이두를 꾹.', '천천히 거의 펴질 때까지 내려요. 끝까지 장력을 놓지 않게.'],
    mcue: '몸을 뒤로 젖히며 반동으로 들고 팔꿈치가 앞으로 나와요',
    swap: ['덤벨 컬']
  },
  cohtri: {
    grip: 1, name: '로프 오버헤드 익스텐션', load: 'none', track: 'weight', range: [10, 15], conc: 'down', camD: 58, camY: 1, stance: { x: 1.5, rot: 4 },
    desc: '케이블을 등지고 로프를 머리 뒤에서 앞 위로 펴기(삼두 긴 갈래)',
    hold: { t: '로프 · 손바닥이 서로 마주 봄', how: ['로프 매듭 바로 위를 엄지가 위로 오게 쥐어요.', '손목은 곧게, 팔꿈치는 머리 옆에서 앞을 봐요.'], bad: '손목을 꺾어 로프를 밀면 손목에 부담이 가요.' },
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '머리 높이~조금 아래로 맞춰요.'], ['손잡이', '로프.'], ['서는 위치', '로프를 머리 뒤로 넘겨 잡고 케이블을 등진 채 한두 발짝 앞으로. 발은 앞뒤로 엇갈려도 좋아요.'], ['시작 자세', '상체를 25~30° 숙이고, 팔꿈치를 머리 옆에서 앞쪽을 보게 굽혀 로프가 머리 뒤에.']], tip: '팔을 머리 위로 올린 자세라 삼두의 긴 갈래가 늘어난 채 일해요. 가볍게 시작해요.' },
    phases: [['펴기', '팔꿈치는 그 자리, 손만 앞 위로', 1.5, 'down'], ['멈춤', '거의 편 채 1초', .6, 'hold'], ['굽히기', '천천히 머리 뒤로', 2.5, 'up'], ['숨 고르기', '', .5, 'rest']],
    pose(t, mk) { return mk ? { knee: 14, hip: 26, L: -14 * t, T: -6 * t, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], flare: 1 } : { knee: 14, hip: 28, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], elev: 6 }; },
    hands(q, X) {
      const t = q.t || 0, o = {}, up = X.up(), fw = X.fwd();
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, A = X.arm(s), sh = CX.sh(X, s), ua = up.clone().add(fw.clone().multiplyScalar(q.flare ? .55 * t + .06 : .06)).add(X.V(sg * (q.flare ? .5 * t : -.12), 0, 0)).normalize();
        const E = sh.clone().add(ua.clone().multiplyScalar(A.l1)), bk = CX.orth(fw.clone().negate(), ua), a = (150 - 136 * t) * Math.PI / 180;
        const f = ua.clone().multiplyScalar(Math.cos(a)).add(bk.multiplyScalar(Math.sin(a))).normalize(), H = E.clone().add(f.clone().multiplyScalar((A.l2 + A.gc) * .96));
        o[s] = { H, x: f, palm: CX.orth(X.V(-sg, 0, 0), f) };
      }
      o.pole = s => X.up().add(X.fwd().multiplyScalar(.4)).add(X.V((s === 'L' ? 1 : -1) * .2, 0, 0)); return o;
    },
    parts: (q, X) => { const P = [], b = X.bind('upperarm01.L'), pul = X.V(0, b.y + .6, b.z - 6.5); CX.tower(P, X, pul, X.V(0, 0, 1)); CX.att(P, X, q, pul, 'rope'); return P; },
    roles: () => ({ tricep: 'T', abs: 'G', delt: 'G' }),
    checks: [['팔꿈치는 머리 옆에 고정', q => !q.flare, '팔꿈치가 벌어지고 앞으로 내려가요'], ['허리는 그대로', q => (q.L || 0) > -6, '허리를 젖혀 몸으로 밀어요']],
    cues: ['도르래는 머리 높이, 로프를 머리 뒤로 잡고 케이블을 등져 한두 발짝 앞으로. 상체를 25~30° 숙여요.', '팔꿈치는 머리 옆 그 자리, 손만 앞 위로 밀어 팔을 거의 펴요.', '끝에서 1초 삼두를 꾹, 배에 힘.', '천천히 손을 머리 뒤로 굽혀요.'],
    mcue: '팔꿈치가 벌어지며 앞으로 내려가고, 허리를 젖혀 몸으로 밀어요',
    swap: ['덤벨 오버헤드 익스텐션', '케이블 푸시다운']
  },
  pallof: {
    grip: 1, name: '팔로프 프레스', load: 'none', track: 'weight', range: [8, 12], conc: 'down', view: 'q', camD: 58, stance: { x: 1.75, rot: 4 },
    desc: '옆에서 당기는 케이블을 가슴 앞에서 쭉 밀고, 몸이 돌아가지 않게 버티기',
    hold: { t: '두 손으로 D손잡이 감싸기', how: ['손잡이를 한 손으로 쥐고 다른 손으로 그 위를 감싸요.', '손목은 곧게, 가슴 가운데 앞에 둬요.'], bad: '손잡이를 몸 옆으로 끌려가게 두면 버티는 운동이 안 돼요.' },
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '가슴 높이에 맞춰요.'], ['손잡이', 'D손잡이(한 손 손잡이).'], ['서는 위치', '케이블을 옆에 두고 서서, 케이블이 팽팽해질 만큼 옆으로 두세 발짝.'], ['시작 자세', '발은 어깨너비보다 조금 넓게, 무릎은 살짝. 손잡이를 가슴 앞에.']], tip: '움직이는 운동이 아니라 "안 돌아가게 버티는" 코어 운동이에요. 반대쪽도 같은 횟수로.' },
    phases: [['밀기', '가슴 앞에서 팔을 쭉', 1.4, 'down'], ['버티기', '몸이 케이블 쪽으로 돌아가지 않게', 2.0, 'hold'], ['당겨오기', '천천히 가슴 앞으로', 1.6, 'up'], ['숨 고르기', '', .5, 'rest']],
    pose(t, mk) { return mk ? { knee: 12, hip: 6, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], rot: 22 * t, drift: 1 } : { knee: 12, hip: 6, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], elev: -2 }; },
    hands(q, X) {
      const t = q.t || 0, o = {}, m = CX.sh(X, 'L').add(CX.sh(X, 'R')).multiplyScalar(.5), R = CX.R(X, 'L'), fw = X.fwd();
      const C = m.clone().add(X.V(0, -2.1, 0)).add(fw.clone().multiplyScalar(1.3 + (R * .85 - 1.3) * t)).add(X.V(q.drift ? 1.8 * t : 0, 0, 0));
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, x = CX.orth(fw.clone().add(X.V(-sg * .6 * (1 - t), 0, 0)), X.V(0, 1, 0)); o[s] = { H: C.clone().add(X.V(sg * .17, 0, 0)), x, palm: CX.orth(X.V(-sg, 0, 0), x) }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1), -.7, -.2); return o;
    },
    parts: (q, X) => { const P = [], b = X.bind('upperarm01.L'), pul = X.V(8.5, b.y - 2.2, b.z + 1.0); CX.tower(P, X, pul, X.V(-1, 0, 0)); CX.att(P, X, q, pul, 'd1'); return P; },
    roles: () => ({ abs: 'T', erector: 'G', delt: 'G', glute: 'G' }),
    checks: [['몸통은 정면 그대로', q => !q.drift, '몸과 손이 케이블 쪽으로 돌아가요']],
    cues: ['도르래는 가슴 높이, 케이블을 옆에 두고 팽팽해질 만큼 옆으로 서요. 발은 넓게, 무릎은 살짝.', '숨을 내쉬며 손잡이를 가슴 앞에서 정면으로 쭉 밀어요.', '팔을 편 채 2초, 몸이 케이블 쪽으로 돌아가지 않게 배와 엉덩이로 버텨요.', '천천히 가슴 앞으로 가져와요. 반대쪽도 같은 횟수.'],
    mcue: '몸과 손이 케이블 쪽으로 끌려가며 돌아가요',
    swap: ['데드버그', '사이드 플랭크']
  },
  wchop: {
    grip: 1, name: '케이블 우드찹(위→아래)', load: 'none', track: 'weight', range: [10, 12], conc: 'down', view: 'q', camD: 60, stance: { x: 1.8, rot: 8 },
    desc: '옆 위 도르래의 손잡이를 반대쪽 무릎 쪽으로 대각선으로 당겨 내리기',
    hold: { t: '두 손으로 D손잡이', how: ['한 손으로 손잡이를 쥐고 다른 손으로 감싸요.', '팔은 거의 편 채 고정, 손목은 곧게.'], bad: '팔을 굽혀 당기면 몸통이 아니라 팔 운동이 돼요.' },
    setup: { title: '케이블 세팅', steps: [['도르래 높이', '머리보다 높게.'], ['손잡이', 'D손잡이(로프도 가능).'], ['서는 위치', '케이블을 옆에 두고 두세 발짝 옆으로. 발은 어깨너비보다 넓게.'], ['시작 자세', '몸을 케이블 쪽으로 돌려 두 손으로 손잡이를 위에서 잡아요. 팔은 거의 편 채.']], tip: '팔이 아니라 가슴과 골반을 같이 돌리는 힘으로 내려요. 반대쪽도 같은 횟수.' },
    phases: [['내려 당기기', '대각선으로 반대쪽 무릎 쪽까지', 1.4, 'down'], ['멈춤', '1초', .5, 'hold'], ['돌아가기', '천천히 위로 돌아오기', 2.2, 'up'], ['숨 고르기', '', .5, 'rest']],
    pose(t, mk) { return mk ? { knee: 10, hip: 8 + 18 * t, L: 0, T: 16 * t, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], rot: 0, arms: 1 } : { knee: 10 + 14 * t, hip: 8 + 16 * t, L: 0, T: 0, C: 0, P: 0, ank: 'solve', ankRange: [-10, 15], rot: 34 - 66 * t }; },
    hands(q, X) {
      const t = q.t || 0, o = {}, m = CX.sh(X, 'L').add(CX.sh(X, 'R')).multiplyScalar(.5), R = CX.R(X, 'L');
      const d0 = X.V(.8, .55, .45).normalize(), d1 = X.V(-.6, -.72, .55).normalize(), dir = d0.lerp(d1, t).normalize();
      const C = m.clone().add(dir.clone().multiplyScalar(R * (q.arms ? .9 - .35 * t : .88))), w = CX.orth(X.V(0, 1, 0), dir).multiplyScalar(.2);
      o.L = { H: C.clone().add(w), x: dir, palm: CX.orth(X.V(-1, 0, 0), dir) }; o.R = { H: C.clone().sub(w), x: dir, palm: CX.orth(X.V(1, 0, 0), dir) };
      o.pole = s => X.V((s === 'L' ? 1 : -1), -.5, -.4); return o;
    },
    parts: (q, X) => { const P = [], b = X.bind('upperarm01.L'), pul = X.V(8.5, b.y + 4.2, b.z + 1.5); CX.tower(P, X, pul, X.V(-1, 0, 0)); CX.att(P, X, q, pul, 'd1'); return P; },
    roles: () => ({ abs: 'T', delt: 'G', glute: 'G', lat: 'G' }),
    checks: [['몸통으로 돌리기', q => !q.arms, '몸통은 그대로 두고 팔로만 당겨요']],
    cues: ['도르래는 머리보다 높게, 케이블 옆에 서서 몸을 케이블 쪽으로 돌려 손잡이를 잡아요.', '팔은 거의 편 채, 가슴과 골반을 함께 돌리며 대각선으로 반대쪽 무릎 쪽까지 당겨 내려요.', '아래에서 1초, 등은 곧게.', '천천히 위로 돌아가요. 반대쪽도 같은 횟수.'],
    mcue: '몸통은 그대로 두고 팔을 굽혀 당기며 등이 말려요',
    swap: ['사이드 플랭크', '데드버그']
  },
  legpress: {
    grip: 1, name: '레그 프레스', load: 'none', free: true, stance: { x: 1.8, rot: 14 }, kneeUp: true, footPitch: 135, track: 'weight', range: [10, 12], camY: -3, camZ: 3, camD: 62,
    desc: '등을 대고 앉아 발판을 밀어 다리 펴기',
    hold: { t: '손잡이 잡기', how: ['옆 손잡이를 가볍게 잡아 몸을 고정해요. 손목은 곧게.'], bad: '손잡이를 당기며 엉덩이를 들면 허리가 말려요.' },
    setup: { title: '머신 세팅', steps: [['등받이', '등과 엉덩이를 등받이에 붙였을 때 무릎이 약 90°까지 편하게 굽혀지는 각도.'], ['발 위치', '발판 가운데에 골반~어깨너비로, 발끝은 살짝 바깥. 발바닥 전체가 닿게.'], ['안전장치', '밀어서 다리를 편 뒤 안전 손잡이를 풀고 시작해요.']] },
    phases: [['내리기', '무릎을 발끝 방향으로 천천히', 2.6, 'down'], ['멈춤', '엉덩이는 등받이에', .5, 'hold'], ['밀기', '발바닥 전체로', 1.8, 'up'], ['위에서', '무릎 잠그지 않기', .8, 'rest']],
    pose(t, mk) {
      const pw = -50 + (mk ? -14 * Math.max(0, t - .6) / .4 : 0);
      return { pw, hipS: { L: 60, R: 60 }, kneeS: { L: 60, R: 60 }, ankS: { L: 0, R: 0 }, L: mk ? 16 * Math.max(0, t - .6) / .4 : 0, T: 0, C: 6, D: 7.6 - (mk ? 3.6 : 2.2) * t, kneeIn: mk ? 18 * t : 0 };
    },
    place: (q, X) => ({ pt: X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), to: X.V(0, -8.02 + 4.3, 0) }),
    footFn(q, X, s) {   // 발판은 고관절에서 45° 위·앞 방향으로 D만큼
      const sg = s === 'L' ? 1 : -1, h = X.V(0, -8.02 + 4.3, 0), dir = X.V(0, Math.SQRT1_2, Math.SQRT1_2);
      return h.add(dir.multiplyScalar(q.D || 7)).add(X.V(sg * 1.8, -.9, .9));
    },
    sled(q, X) {
      const dir = X.V(0, Math.SQRT1_2, Math.SQRT1_2), f = X.wp('foot.L').add(X.wp('foot.R')).multiplyScalar(.5), c = f.add(dir.clone().multiplyScalar(.9)).add(X.V(0, Math.SQRT1_2, -Math.SQRT1_2).multiplyScalar(.6));   // 발판 = 발바닥 면(발목에서 약 0.9), 가운데가 발 중앙
      const up = X.up(), back = X.wp('spine02').add(X.fwd().multiplyScalar(-1.35)).add(up.clone().multiplyScalar(.6)), hp = X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5);
      return { c, dir, back, backQ: X.quatUp(up), seatY: hp.y - 1.15, hipZ: hp.z - .3 };
    },
    hands(q, X) {
      const o = {}, hp = X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5);
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, sh = X.wp('upperarm01.' + s), H = hp.clone().add(X.V(sg * 2.9, .2, -.3)); o[s] = { H, x: H.clone().sub(sh).normalize(), palm: X.V(-sg, 0, 0) }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * 1, -.2, -1); return o;
    },
    roles: () => ({ quad: 'T', glute: 'T', adduct: 'G', ham: 'G' }),
    checks: [['엉덩이는 등받이에', q => (q.L || 0) <= 6, '너무 깊이 내려 엉덩이가 들리고 허리가 말려요'], ['무릎은 발끝 방향', q => (q.kneeIn || 0) <= 6, '무릎이 안으로 모여요']],
    cues: ['등과 엉덩이를 등받이에 붙이고 발은 발판 가운데에.', '무릎을 발끝 방향으로 천천히, 엉덩이가 들리기 전까지만 내려요.', '발바닥 전체로 밀어 올리고, 끝에서 무릎을 쫙 잠그지 않아요.'],
    mcue: '너무 깊게 내려 엉덩이가 들리며 허리가 말리고 무릎이 안으로 모여요',
    swap: ['스미스 머신 스쿼트', '고블릿 스쿼트']
  },
  dbsp: {
    grip: 1, name: '덤벨 숄더 프레스', load: 'none', prop: 'dbs', seated: true, ubench: true, track: 'weight', range: [8, 12], camD: 50, camY: 1,
    desc: '등받이에 기대 앉아 덤벨을 어깨 높이에서 머리 위로 밀기',
    hold: { t: '오버핸드 · 손바닥이 앞(살짝 안쪽)', how: ['덤벨을 손바닥 아래쪽에 얹고 엄지까지 감싸요. 손목은 팔꿈치 바로 위에 곧게 쌓아요.'], bad: '손목이 뒤로 꺾이면 덤벨 무게가 손목을 눌러요.' },
    setup: { title: '시작 세팅', steps: [['벤치', '등받이를 80~85°로 거의 세워요.'], ['몸', '엉덩이와 등을 등받이에 붙이고 발은 바닥에. 덤벨을 허벅지에서 어깨 높이로 올려 시작해요.']] },
    phases: [['밀기', '숨 내쉬며 위로, 살짝 안쪽으로', 1.8, 'up'], ['위에서', '팔꿈치는 살짝 여유', .6, 'rest'], ['내리기', '어깨 높이까지 천천히', 2.6, 'down'], ['아래에서', '전완은 수직', .5, 'hold']],
    pose(t, mk) { return { lean: mk ? 8 + 14 * (1 - t) : 8, P: 0, L: mk ? -16 * (1 - t) : -2, T: 0, C: 0, elev: mk ? 12 * (1 - t) : 0, fl: mk ? 1 : 0 }; },
    hands(q, X) {   // t=1(아래): 덤벨이 어깨 높이, 팔꿈치는 몸통 옆선보다 살짝 앞(약 30°) / t=0(위): 어깨 위, 덤벨끼리 가까이
      const o = {}, t = q.t || 0, fl = q.fl || 0;
      for (const s of ['L', 'R']) {
        const sg = s === 'L' ? 1 : -1, sh = X.wp('upperarm01.' + s), R = X.reach(s);
        const top = sh.clone().add(X.V(-sg * .45, R * .97, .35)), bot = sh.clone().add(X.V(sg * (1.95 + fl * .3), 2.2, 1.0 - fl * 1.0));   // 팔꿈치 약 80~90°, 덤벨은 귀 높이 옆
        o[s] = { H: top.clone().lerp(bot, t), x: X.V(0, 1, 0), palm: X.V(-sg * .3, 0, 1) };
      }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * 1, -1, .55 - fl * .8); return o;
    },
    roles: ph => ph === 'down' || ph === 'hold' ? { delt: 'T', tricep: 'B', trap: 'G', abs: 'G' } : { delt: 'T', tricep: 'R', trap: 'G', abs: 'G' },   // 앞·옆 삼각근
    checks: [['허리는 등받이에', q => (q.L || 0) >= -6, '허리를 젖혀 가슴이 들려요'], ['팔꿈치는 살짝 앞', q => !q.fl, '팔꿈치가 옆이나 뒤로 벌어져요']],
    cues: ['등받이를 거의 세우고 엉덩이·등을 붙여 앉아요.', '덤벨을 어깨 높이에서, 팔꿈치는 몸통 옆선보다 살짝 앞에 두고 시작해요.', '숨 내쉬며 위로 살짝 안쪽으로 밀고, 어깨 높이까지 천천히 내려요.'],
    mcue: '허리를 젖히며 밀고 팔꿈치가 옆으로 활짝 벌어져요',
    swap: ['스미스 숄더 프레스', '체스트 프레스 머신']
  },
  smsp: {
    grip: 1, name: '스미스 숄더 프레스', load: 'none', seated: true, ubench: true, smithB: true, track: 'weight', range: [8, 12], camD: 60, camY: 2,
    desc: '등받이에 기대 앉아 스미스 바를 턱 높이에서 머리 위로 밀기',
    hold: { t: '오버핸드 · 어깨보다 조금 넓게', how: ['바를 손바닥 아래쪽에 얹고 엄지까지 감싸요. 아래에서 전완이 수직이 되는 너비.'], bad: '손목이 뒤로 꺾이면 바가 손가락 쪽으로 굴러가요.' },
    setup: { title: '머신 세팅', steps: [['벤치 위치', '등받이를 80~85°로 세우고, 바가 얼굴 바로 앞으로 내려오게 벤치를 앞뒤로 맞춰요.'], ['안전 스토퍼', '턱보다 조금 아래(윗가슴 높이)에.']] },
    phases: [['밀기', '숨 내쉬며 위로', 1.8, 'up'], ['위에서', '팔꿈치는 살짝 여유', .6, 'rest'], ['내리기', '턱 높이까지 천천히', 2.6, 'down'], ['아래에서', '전완은 수직', .5, 'hold']],
    pose(t, mk) { return { lean: mk ? 8 + 14 * (1 - t) : 8, P: 0, L: mk ? -16 * (1 - t) : -2, T: 0, C: 0, elev: mk ? 12 * (1 - t) : 0, fl: mk ? 1 : 0 }; },
    hands(q, X) {   // 바는 수직: 앞뒤 위치는 얼굴 바로 앞 고정
      const o = {}, t = q.t || 0, fl = q.fl || 0, sL = X.wp('upperarm01.L'), sR = X.wp('upperarm01.R'), sh = sL.clone().add(sR).multiplyScalar(.5);
      const z = sh.z + 1.55, gx = sL.x + 1.6 + fl * .3, R = X.reach('L');
      const ytop = sh.y + Math.sqrt(Math.max(0, R * R - (gx - sL.x) ** 2 - (z - sL.z) ** 2)) * .97, ybot = sh.y + 1.6;
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1; o[s] = { H: X.V(sg * gx, ytop + (ybot - ytop) * t, z), x: X.V(0, 1, 0), palm: X.V(0, 0, 1) }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * 1, -1, .55 - fl * .8); return o;
    },
    roles: ph => ph === 'down' || ph === 'hold' ? { delt: 'T', tricep: 'B', trap: 'G', abs: 'G' } : { delt: 'T', tricep: 'R', trap: 'G', abs: 'G' },
    checks: [['허리는 등받이에', q => (q.L || 0) >= -6, '허리를 젖혀 가슴이 들려요'], ['바는 얼굴 바로 앞', () => true, '']],
    cues: ['벤치를 맞춰 바가 얼굴 바로 앞으로 내려오게 앉아요.', '어깨보다 조금 넓게 잡고, 턱 높이에서 시작해요.', '숨 내쉬며 위로 밀고, 턱 높이까지 천천히 내려요.'],
    mcue: '허리를 젖혀 가슴을 내밀며 밀어요',
    swap: ['덤벨 숄더 프레스', '체스트 프레스 머신']
  },
  rlunge: {
    setup: { title: '시작 세팅', steps: [['공간', '뒤로 한 걸음(약 다리 길이) 뻗을 공간을 확보해요.'], ['서기', '발은 골반너비. 처음엔 맨몸으로, 균형이 잡히면 덤벨을 양손에.']] },
    name: '리버스 런지', load: 'none', free: true, stance: { x: 1.45, rot: 4 }, sided: true, track: 'reps', reps: '좌우 8회', sets: 2, camD: 52,
    desc: '한 발을 뒤로 뻗어 내렸다가 앞발로 밀어 돌아오기',
    hold: { t: '손은 골반에(또는 덤벨)', how: ['손은 골반 위에 가볍게 얹거나, 덤벨을 들면 팔을 옆에 곧게 늘어뜨려요. 손목은 곧게.'], bad: '손을 무릎에 짚으면 상체가 앞으로 쏟아져요.' },
    phases: [['뒤로 내리기 · 오른발', '앞 무릎은 발 위에', 2.4, 'down'], ['멈춤', '뒤 무릎은 바닥 바로 위', .5, 'hold'], ['돌아오기', '앞발 뒤꿈치로 밀기', 1.8, 'up'], ['뒤로 내리기 · 왼발', '앞 무릎은 발 위에', 2.4, 'down2'], ['멈춤', '', .5, 'hold2'], ['돌아오기', '', 1.8, 'up2'], ['숨 고르기', '', .8, 'rest']],
    pose(t, mk, side = 'L') {   // side L = 오른발이 뒤로(왼발 앞), R = 왼발이 뒤로
      const back = side === 'L' ? 'R' : 'L', st = Math.min(1, t * 1.6), dn = Math.max(0, (t - .25) / .75);
      return { pw: mk ? 26 * dn : 8 * dn, L: mk ? 8 * dn : 0, T: 0, C: -4 * dn, P: 0, hipS: { L: 0, R: 0 }, kneeS: { L: 0, R: 0 }, ankS: { L: 0, R: 0 }, back, st, dn, heelS: { [back]: 60 * st, [side]: 0 }, kneeIn: mk ? 18 * dn : 0, fz: mk ? .6 : 0 };
    },
    place: (q, X) => { const L = X.legLen; const drop = (q.dn || 0) * 3.35; return { pt: X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), to: X.V(0, -8.02 + .62 + L * .985 - drop, -2.8 * (q.st || 0)) }; },
    footFn(q, X, s) {   // 앞발은 제자리, 뒷발은 약 한 걸음 반 뒤로(발볼로 서기)
      const sg = s === 'L' ? 1 : -1, b = s === q.back, h = (q.heelS && q.heelS[s] || 0) * Math.PI / 180;
      return b ? X.V(sg * 1.45, -8.02 + .62 + 1.45 * Math.sin(h), -6.4 * (q.st || 0) - 1.45 * (1 - Math.cos(h))) : X.V(sg * 1.45, -8.02 + .62, (q.fz || 0) * (q.dn || 0));
    },
    hands(q, X) {   // 손은 골반 위
      const o = {}, hp = X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), fw = X.fwd(), up = X.up();
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1, sh = X.wp('upperarm01.' + s), H = hp.clone().add(X.V(sg * 2.15, 0, 0)).add(up.clone().multiplyScalar(1.3)).add(fw.clone().multiplyScalar(.2)); o[s] = { H, x: X.V(0, -1, .3), palm: X.V(-sg, 0, 0) }; }
      o.pole = s => X.V((s === 'L' ? 1 : -1) * 1, 0, -1); return o;
    },
    roles: () => ({ glute: 'T', quad: 'T', ham: 'G', adduct: 'G', abs: 'G' }),
    checks: [['상체는 세운 채', q => (q.pw || 0) <= 14, '상체가 앞으로 쏟아져요'], ['앞 무릎은 발끝 방향', q => (q.kneeIn || 0) <= 6, '앞 무릎이 안으로 모여요']],
    cues: ['발은 골반너비로 서서 손은 골반에.', '한 발을 크게 뒤로 뻗어 발볼로 짚고, 두 무릎을 굽혀 뒤 무릎이 바닥 바로 위까지.', '앞발 뒤꿈치로 바닥을 밀어 처음 자리로 돌아와요. 반대쪽도.'],
    mcue: '상체가 앞으로 쏟아지고 앞 무릎이 안으로 모여요',
    swap: ['스미스 스플릿 스쿼트', '고블릿 스쿼트']
  },
  smsplit: {
    grip: 1, name: '스미스 스플릿 스쿼트', load: 'none', free: true, smith: { off: 0, gx: 2.45 }, stance: { x: 1.45, rot: 4 }, sided: true, track: 'weight', range: [8, 10], camD: 56, camY: 1,
    desc: '스미스 바를 승모근에 얹고 앞뒤로 다리를 벌린 채 수직으로 앉았다 일어서기',
    setup: { title: '머신 세팅', steps: [['바 높이', '서서 바가 승모근에 닿는 높이(어깨보다 조금 아래)에 걸어요.'], ['발 위치', '앞발은 바보다 조금 앞, 뒷발은 한 걸음 반 뒤로 발볼로. 내려갔을 때 앞 정강이가 거의 수직이 되는 거리.'], ['안전 스토퍼', '가장 낮은 바 높이보다 조금 아래에.']] },
    hold: { t: '오버핸드 · 어깨보다 조금 넓게', how: ['바를 승모근에 얹고 손바닥 아래쪽으로 감싸요. 손목은 곧게, 팔꿈치는 바 아래로.'], bad: '손목을 뒤로 꺾어 바를 손으로 받치지 않아요.' },
    phases: [['내리기 · 왼발 앞', '수직으로 내려가요', 2.6, 'down'], ['멈춤', '뒤 무릎은 바닥 바로 위', .5, 'hold'], ['올라오기', '앞발 전체로 밀기', 1.8, 'up'], ['바꾸기', '', .6, 'rest'], ['내리기 · 오른발 앞', '수직으로 내려가요', 2.6, 'down2'], ['멈춤', '', .5, 'hold2'], ['올라오기', '', 1.8, 'up2'], ['숨 고르기', '', .6, 'rest']],
    pose(t, mk, side = 'L') {
      const back = side === 'L' ? 'R' : 'L';
      return { pw: mk ? 16 * t : 2, L: mk ? 6 * t : 0, T: 0, C: -6 * t, P: 0, hipS: { L: 0, R: 0 }, kneeS: { L: 0, R: 0 }, ankS: { L: 0, R: 0 }, back, st: 1, dn: t, heelS: { [back]: 60, [side]: 0 }, kneeIn: mk ? 16 * t : 0 };
    },
    place: (q, X) => { const L = X.legLen; return { pt: X.wp('upperleg01.L').add(X.wp('upperleg01.R')).multiplyScalar(.5), to: X.V(0, -8.02 + .62 + L * .93 - (q.dn || 0) * 3.0, -1.0) }; },
    footFn(q, X, s) {
      const sg = s === 'L' ? 1 : -1, b = s === q.back, h = (b ? 60 : 0) * Math.PI / 180;
      return b ? X.V(sg * 1.45, -8.02 + .62 + 1.45 * Math.sin(h), -4.4 - 1.45 * (1 - Math.cos(h))) : X.V(sg * 1.45, -8.02 + .62, 2.0);
    },
    roles: () => ({ quad: 'T', glute: 'T', adduct: 'G', abs: 'G' }),
    checks: [['상체는 세운 채', q => (q.pw || 0) <= 8, '상체가 앞으로 숙여져요'], ['앞 무릎은 발끝 방향', q => (q.kneeIn || 0) <= 6, '앞 무릎이 안으로 모여요']],
    cues: ['바를 승모근에 얹고 앞뒤로 다리를 벌려 뒷발은 발볼로.', '상체를 세운 채 수직으로 내려가 뒤 무릎이 바닥 바로 위까지.', '앞발 전체로 밀어 올라와요. 한쪽을 다 하고 반대쪽.'],
    mcue: '상체가 앞으로 숙여지고 앞 무릎이 안으로 모여요',
    swap: ['리버스 런지', '스미스 머신 스쿼트']
  },
  catcow: {
    setup: {
      title: '시작 세팅',
      steps: [
        ['매트', '무릎이 아프지 않게 매트 위에서. 필요하면 무릎 밑에 수건을 접어요.'],
        ['손 위치', '손목은 어깨 바로 아래, 손가락을 넓게 펴고 가운데 손가락이 앞을 향하게.'],
        ['무릎 위치', '무릎은 골반 바로 아래, 골반너비. 발등은 바닥에 편하게.'],
        ['시작 전 확인', '등은 평평한 테이블처럼, 목은 척추와 일직선으로 시선은 바닥.']
      ]
    },
    hold: { t: '손바닥 짚기', how: ['손가락을 넓게 펴고 가운데 손가락이 앞을 보게. 손목 주름은 앞쪽과 나란히.', '손바닥 아래쪽에만 체중을 싣지 말고 엄지·검지 뿌리와 손가락 끝까지 고르게 눌러요.', '손목은 어깨 바로 아래에 둬요.'], bad: '체중이 손목 쪽으로만 쏠리면 손목 앞쪽이 아파요. 아프면 주먹을 쥐고 짚거나 의자에 앉아서 해요.' },
    name: '캣카우', load: 'none', quad: true, track: 'reps', reps: '8~10회', sets: 1,
    desc: '네발 자세에서 척추를 한 마디씩 분절해서 말았다 펴기',
    phases: [['고양이', '숨 내쉬며 꼬리뼈부터 한 마디씩 분절해 둥글게', 3, 'cat'], ['멈춤', '손바닥으로 바닥을 밀어 등 넓히기', 1, 'hold'], ['소', '숨 들이쉬며 꼬리뼈부터 분절해 가슴 열기', 3, 'cow'], ['멈춤', '목은 길게, 시선은 앞쪽 바닥', 1, 'hold2'], ['돌아오기', '평평한 등으로', 1.2, 'rest']],
    pose(t, mk) {
      const c = Math.max(0, t), w = Math.max(0, -t);
      return mk
        ? { P: 15 * w - 5 * c, L: 40 * c - 32 * w, T: 3 * c - 1 * w, C: 30 * c - 55 * w, scap: -10 * w, knee: 90, ank: -45 }
        : { P: 12 * w - 12 * c, L: 26 * c - 20 * w, T: 30 * c - 10 * w, C: 28 * c - 16 * w, scap: 14 * c - 6 * w, knee: 90, ank: -45 };
    },
    roles: ph => ph === 'cat' || ph === 'hold' ? { abs: 'T', erector: 'B', glute: 'G', delt: 'G', tricep: 'G' } : { erector: 'T', abs: 'B', glute: 'G', delt: 'G', tricep: 'G' },   // 고양이: 복근 / 소: 척추기립근
    checks: [
      ['꼬리뼈부터 분절해서', () => true, ''],
      ['허리만 꺾지 않기', q => q.L >= -24, '허리만 과하게 꺾여요'],
      ['목은 길게', q => q.C >= -35, '고개를 너무 젖혀요'],
      ['어깨는 귀에서 멀리', q => (q.scap ?? 0) >= -8, '어깨 사이로 가슴이 처져요']
    ],
    cues: [
      '손바닥 전체를 바닥에 펴고 손가락은 앞으로. 손은 어깨 바로 아래, 무릎은 골반 바로 아래에 두고 등은 평평하게 시작해요.',
      '숨을 내쉬며 꼬리뼈 → 허리 → 등 → 목 순서로 척추를 한 마디씩 분절해서 둥글게 말아요. 손바닥으로 바닥을 밀어 날개뼈 사이를 넓혀요.',
      '숨을 들이쉬며 다시 꼬리뼈부터 분절해서 들어 올리고, 배를 내리며 가슴을 열어요. 시선은 앞쪽 바닥, 목은 길게.',
      '아프지 않은 범위에서 천천히. 허리·목 통증이 있거나 디스크 진단을 받았다면 전문가와 먼저 상의해요.'
    ],
    mcue: '척추가 분절되지 않고 허리만 한 번에 꺾여요. 등(흉추)은 굳어 있고 고개도 과하게 젖혀요',
    swap: ['버드독', '흉추 회전']
  }
};

/* 밴드 페이스 풀: 페이스 풀과 같은 동작, 밴드를 기둥(랙)에 묶어서 */
EX.bandfp = Object.assign({}, EX.facepull, {
  name: '밴드 페이스 풀', band: true, track: 'reps', reps: '12~15회', sets: 2,
  desc: '눈높이로 기둥에 묶은 밴드를 얼굴 쪽으로 당기기',
  setup: { title: '시작 세팅', steps: [['밴드 높이', '기둥(랙)에 눈~이마 높이로 묶어요.'], ['서는 거리', '팔을 뻗었을 때 밴드가 살짝 팽팽한 거리.']] },
  hold: { t: '오버핸드 · 엄지가 몸 쪽', how: ['밴드 양 끝을 엄지가 몸 쪽으로 오게 잡고, 손목은 곧게.'], bad: '손목을 뒤로 꺾어 당기면 팔만 지쳐요.' },
  cues: ['밴드를 눈높이에 묶고 팔을 뻗어 잡아요.', '팔꿈치를 어깨 높이로 들고 이마 쪽으로 당기며 양손을 벌려요.', '끝에서 주먹이 귀 옆, 날개뼈를 모았다가 천천히.'],
  checks: [['팔꿈치는 어깨 높이로', q => !q.drop, '팔꿈치가 떨어져 로우처럼 돼요'], ['밴드는 얼굴 쪽으로', q => !q.drop, '가슴 쪽으로 당겨요']],
  mcue: '팔꿈치가 떨어지고 몸을 뒤로 젖히며 밴드를 가슴 쪽으로 당겨요. 어깨도 으쓱 올라가요',
  swap: ['페이스 풀', '밴드 풀 어파트']
});

/* 주차 플랜 (4주, 주 3회) */
export const WEEKS = [
  { n: 1, title: '몸 깨우기', sets: 2, memo: '첫 주는 무게보다 자세예요. 편하게 15번 되는 무게로 10번만 해요.' },
  { n: 2, title: '기본 다지기', sets: 3, memo: '세트가 하나 늘었어요. 쉬는 시간을 꼭 지켜요.' },
  { n: 3, title: '한 단계 더', sets: 3, memo: '이번 주엔 한 단계 올라갈 때예요. 자세가 무너지면 바로 내려요.' },
  { n: 4, title: '나만의 루틴', sets: 3, memo: '기록을 보고 스스로 정해 보세요. 이제 혼자서도 할 수 있어요.' }
];

export const PLAN = {
  A: [['squat'], ['latpd'], ['chest'], ['facepull'], ['deadbug']],
  B: [['rdl'], ['row'], ['dbsp'], ['rlunge'], ['sideplank']],
  C: [['incwalk'], ['catcow'], ['tspine'], ['hipflex'], ['wallang'], ['breath']]
};

/* 부위 → 운동 */
/* 부위 버튼(5분할 + 코어): 운동이 어느 칸에 들어가는지 */
export const GROUPS = [
  { k: 'chest', name: '가슴', mus: ['pec'], ids: ['chest', 'dbbench', 'smbench', 'inclpush', 'cfly', 'cflyl', 'cflyh'] },
  { k: 'back', name: '등', mus: ['lat', 'trap', 'erector'], ids: ['latpd', 'aspull', 'row', 'cstrow', 'sapd', 'smrow', 'dbrow1', 'bandlat', 'bandrow', 'backext'] },
  { k: 'shoulder', name: '어깨', mus: ['delt', 'trap'], ids: ['dbsp', 'smsp', 'clat', 'cfrontr', 'facepull', 'rdfly', 'bandfp', 'bandpa', 'cshrug', 'wallang'] },
  { k: 'arm', name: '팔', mus: ['bicep', 'tricep', 'forearm'], ids: ['dbcurl', 'ccurl', 'cpush', 'cohtri', 'dboh'] },
  { k: 'lower', name: '하체', mus: ['quad', 'glute', 'ham', 'adduct', 'calf'], ids: ['squat', 'smsquat', 'legpress', 'rdl', 'smrdl', 'hipthrust', 'rlunge', 'smsplit', 'boxsq', 'goodam', 'lext', 'lcurl', 'hadd', 'habd', 'smcalf', 'bwcalf', 'hipflex', 'incwalk'] },
  { k: 'core', name: '코어', mus: ['abs'], ids: ['deadbug', 'birddog', 'pallof', 'wchop', 'sideplank', 'dbarm', 'dbtoe', 'catcow', 'tspine', 'breath'] }
];

export const POOL = [['squat', ['glute', 'quad', 'adduct']], ['smsquat', ['quad', 'glute']], ['rdl', ['ham', 'glute', 'erector']], ['smrdl', ['ham', 'glute', 'erector']], ['catcow', ['erector', 'abs']], ['legpress', ['quad', 'glute']], ['rlunge', ['glute', 'quad']], ['smsplit', ['quad', 'glute']], ['hipthrust', ['glute', 'ham']], ['latpd', ['lat', 'bicep', 'trap']], ['aspull', ['lat', 'bicep', 'trap']], ['bandlat', ['lat', 'trap']], ['bandrow', ['lat', 'trap']], ['row', ['lat', 'trap', 'bicep']], ['dbrow1', ['lat', 'trap', 'bicep']], ['smrow', ['lat', 'trap', 'bicep']], ['chest', ['pec', 'tricep', 'delt']], ['dbbench', ['pec', 'tricep', 'delt']], ['smbench', ['pec', 'tricep', 'delt']], ['inclpush', ['pec', 'tricep']], ['dbsp', ['delt', 'tricep']], ['smsp', ['delt', 'tricep']], ['facepull', ['delt', 'trap']], ['deadbug', ['abs']], ['birddog', ['abs', 'erector']], ['dbarm', ['abs']], ['dbtoe', ['abs']], ['boxsq', ['quad', 'glute']], ['goodam', ['ham', 'glute']], ['bandpa', ['delt', 'trap']], ['rdfly', ['delt', 'trap']], ['sideplank', ['abs']], ['dbcurl', ['bicep', 'forearm']], ['cpush', ['tricep']], ['dboh', ['tricep']], ['smcalf', ['calf']], ['bwcalf', ['calf']], ['backext', ['erector', 'glute']], ['tspine', ['erector', 'trap']], ['hipflex', ['quad', 'glute']], ['wallang', ['trap', 'delt']], ['breath', ['abs']], ['incwalk', ['glute', 'calf']], ['lext', ['quad']], ['lcurl', ['ham']], ['hadd', ['adduct']], ['habd', ['glute']], ['cfly', ['pec']], ['cflyl', ['pec']], ['cflyh', ['pec']], ['sapd', ['lat']], ['cstrow', ['lat', 'trap']], ['cfrontr', ['delt']], ['clat', ['delt']], ['cshrug', ['trap']], ['ccurl', ['bicep', 'forearm']], ['cohtri', ['tricep']], ['pallof', ['abs']], ['wchop', ['abs']]];

/* 오늘의 운동: 초점(전신·상체·하체) × 구성 2가지(자동으로 번갈아) + 피곤한 날 */
export const FOCUS = {
  full: { name: '전신', d: '주 3회라면 전신이 가장 좋아요', lead: '전신 · 약 45분' },
  upper: { name: '상체', d: '등·가슴·어깨 + 코어', lead: '상체 · 약 40분' },
  lower: { name: '하체', d: '엉덩이·허벅지 + 코어', lead: '하체 · 약 40분' }
};
export const ROUTINES = {
  fullA: { f: 'full', name: '전신', focus: '앉았다 일어서기 + 당기기·밀기', items: PLAN.A, extra: ['smcalf'] },
  fullB: { f: 'full', name: '전신', focus: '엉덩이 접기 + 당기기·밀기', items: [['rdl'], ['row'], ['dbbench'], ['hipthrust'], ['birddog']], extra: ['dbsp'] },
  upperA: { f: 'upper', name: '상체', focus: '머신 위주 · 당기기 2 + 밀기 1', items: [['latpd'], ['chest'], ['row'], ['facepull'], ['deadbug']], extra: ['cfly', 'ccurl', 'cpush'] },
  upperB: { f: 'upper', name: '상체', focus: '프리웨이트 섞어서 · 당기기 2 + 밀기 2', items: [['aspull'], ['dbbench'], ['dbrow1'], ['dbsp'], ['rdfly']], extra: ['clat', 'dbcurl', 'cohtri'] },
  lowerA: { f: 'lower', name: '하체', focus: '앉았다 일어서기 + 엉덩이 접기', items: [['squat'], ['rdl'], ['legpress'], ['deadbug']], extra: ['lext', 'lcurl', 'smcalf'] },
  lowerB: { f: 'lower', name: '하체', focus: '스미스·한 다리·엉덩이 위주', items: [['smsquat'], ['rlunge'], ['hipthrust'], ['backext'], ['sideplank']], extra: ['habd', 'hadd', 'smcalf'] },
  easy: { f: 'easy', name: '가볍게 풀기', focus: '걷기 + 척추·고관절 풀기', items: PLAN.C }
};
export const CONDS = {
  fresh: { em: '🔥', t: '쌩쌩해요', lv: 3, lvT: '제대로 · 3~4세트', d: '기구 운동은 기본 3세트. 더 세게 하고 싶으면 운동 화면에서 4세트로 올려요. 여유가 있으면 무게도 올려 드려요.' },
  normal: { em: '🙂', t: '보통이에요', lv: 2, lvT: '한 세트 덜', d: '같은 운동을 한 세트씩 덜고, 오늘은 무게를 올리지 않아요.' },
  tired: { em: '🪫', t: '피곤해요', lv: 1, lvT: '가볍게 풀기', d: '걷기와 스트레칭으로 몸을 풀어 주는 날이에요.' }
};

/* 대체 운동: to = 앱에 3D 동작이 있는 운동으로 바로 이동(grip = 그립까지 맞춤), 없으면 방법 카드 */
export const SWAPS = {
  '스미스 머신 스쿼트': { to: 'smsquat' },
  '고블릿 스쿼트': { to: 'squat' },
  '랫 풀다운': { to: 'latpd' },
  '체스트 프레스 머신': { to: 'chest' },
  '데드버그': { to: 'deadbug' },
  '캣카우': { to: 'catcow' },
  '페이스 풀': { to: 'facepull' },
  '덤벨 루마니안 데드리프트': { to: 'rdl' },
  '스미스 루마니안 데드리프트': { to: 'smrdl' },
  '스미스 벤트오버 로우': { to: 'smrow' },
  '원암 덤벨 로우': { to: 'dbrow1' },
  '스미스 카프 레이즈': { to: 'smcalf' },
  '맨몸 카프 레이즈': { to: 'bwcalf' },
  '사이드 플랭크': { to: 'sideplank' },
  '덤벨 컬': { to: 'dbcurl' },
  '벽 천사': { to: 'wallang' },
  '횡격막 호흡': { to: 'breath' },
  '인클라인 걷기': { to: 'incwalk' },
  '흉추 회전': { to: 'tspine' },
  '고관절 굴곡근 스트레칭': { to: 'hipflex' },
  '덤벨 오버헤드 익스텐션': { to: 'dboh' },
  '케이블 푸시다운': { to: 'cpush' },
  '덤벨 숄더 프레스': { to: 'dbsp' },
  '리버스 런지': { to: 'rlunge' },
  '스미스 스플릿 스쿼트': { to: 'smsplit' },
  '스미스 숄더 프레스': { to: 'smsp' },
  '시티드 로우 머신': { to: 'row' },
  '랫 풀다운(V바)': { to: 'latpd', grip: 'vbar' },
  '스미스 벤치 프레스': { to: 'smbench' },
  '레그 프레스': { to: 'legpress' },
  '케이블 플라이(가슴 가운데)': { to: 'cfly' },
  '로우 투 하이 케이블 플라이(윗가슴)': { to: 'cflyl' },
  '하이 투 로우 케이블 플라이(아랫가슴)': { to: 'cflyh' },
  '스트레이트 암 풀다운': { to: 'sapd' },
  '스탠딩 케이블 로우': { to: 'cstrow' },
  '케이블 프론트 레이즈': { to: 'cfrontr' },
  '케이블 레터럴 레이즈': { to: 'clat' },
  '케이블 슈러그': { to: 'cshrug' },
  '케이블 컬': { to: 'ccurl' },
  '로프 오버헤드 익스텐션': { to: 'cohtri' },
  '팔로프 프레스': { to: 'pallof' },
  '케이블 우드찹(위→아래)': { to: 'wchop' },
  '레그 익스텐션': { to: 'lext' },
  '시티드 레그 컬': { to: 'lcurl' },
  '힙 어덕션(모으기)': { to: 'hadd' },
  '힙 어브덕션(벌리기)': { to: 'habd' },
  '박스 스쿼트(맨몸)': { to: 'boxsq' },
  '덤벨 굿모닝(가볍게)': { to: 'goodam' },
  '힙 쓰러스트': { to: 'hipthrust' },
  '백 익스텐션': { to: 'backext' },
  '어시스트 풀업': { to: 'aspull' },
  '밴드 랫 풀다운': { to: 'bandlat' },
  '인클라인 푸시업': { to: 'inclpush' },
  '덤벨 벤치 프레스': { to: 'dbbench' },
  '밴드 페이스 풀': { to: 'bandfp' },
  '리어 델트 플라이(덤벨)': { to: 'rdfly' },
  '밴드 풀 어파트': { to: 'bandpa' },
  '밴드 시티드 로우': { to: 'bandrow' },
  '원암 덤벨 로우(벤치 짚고)': { to: 'dbrow1' },
  '팔만 번갈아(다리는 90° 고정)': { to: 'dbarm' },
  '발끝 바닥 찍기(무릎 굽힌 채)': { to: 'dbtoe' },
  '버드독': { to: 'birddog' },
};
