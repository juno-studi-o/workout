// 앱(아이폰·안드로이드)에서만 켜지는 기능: 휴식 알림, 진동, 화면 꺼짐 방지, 상태바, 로그인 딥링크.
// 웹사이트로 열면 Capacitor가 없어서 아무것도 하지 않아요.
const C = window.Capacitor;
export const isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
export const platform = isNative ? C.getPlatform() : 'web';
const P = n => (isNative && C.Plugins && C.Plugins[n]) || null;

export const SCHEME = 'com.junostudio.fourweeks';
export const AUTH_REDIRECT = SCHEME + '://auth';

/* 진동 */
export function tap() { const h = P('Haptics'); if (h) h.impact({ style: 'LIGHT' }).catch(() => { }); else try { navigator.vibrate && navigator.vibrate(10); } catch (e) { } }
export function done() { const h = P('Haptics'); if (h) h.notification({ type: 'SUCCESS' }).catch(() => { }); else try { navigator.vibrate && navigator.vibrate([80, 60, 80]); } catch (e) { } }

/* 휴식 타이머 알림: 앱을 내려놓거나 화면이 꺼져 있어도 휴식이 끝나면 알려 줘요 */
const REST_ID = 7001;
let asked = false;
export async function restStart(sec, label) {
  const n = P('LocalNotifications'); if (!n) return;
  try {
    if (!asked) { asked = true; const p = await n.checkPermissions(); if (p.display !== 'granted') await n.requestPermissions(); }
    await n.cancel({ notifications: [{ id: REST_ID }] });
    await n.schedule({ notifications: [{ id: REST_ID, title: '휴식 끝! 💪', body: label ? label + '를 시작해요. 자세부터 다시 잡고 천천히.' : '다음 세트를 시작해요.', schedule: { at: new Date(Date.now() + sec * 1000), allowWhileIdle: true } }] });
  } catch (e) { console.warn('[native] notify', e); }
}
export async function restCancel() { const n = P('LocalNotifications'); if (n) n.cancel({ notifications: [{ id: REST_ID }] }).catch(() => { }); }

/* 운동하는 동안 화면이 꺼지지 않게 (20분 동안 아무것도 안 누르면 다시 꺼짐) */
let awakeT = null;
export function keepAwake() {
  const k = P('KeepAwake'); if (!k) return;
  k.keepAwake().catch(() => { });
  clearTimeout(awakeT); awakeT = setTimeout(sleepOk, 20 * 60 * 1000);
}
export function sleepOk() { clearTimeout(awakeT); const k = P('KeepAwake'); if (k) k.allowSleep().catch(() => { }); }

/* 상태바: 밝은 바탕이라 어두운 글자 */
export function statusBar(dark) { const s = P('StatusBar'); if (s) s.setStyle({ style: dark ? 'DARK' : 'LIGHT' }).catch(() => { }); }

/* 로그인: 앱 안 브라우저로 구글·카카오 화면을 열고, 끝나면 앱으로 돌아와요 */
export async function openAuth(url) { const b = P('Browser'); if (b) await b.open({ url, presentationStyle: 'popover' }); else location.href = url; }
export async function openUrl(url) { const b = P('Browser'); if (b) await b.open({ url, presentationStyle: 'popover' }); else window.open(url, '_blank'); }
export function onAuthReturn(cb) {
  const a = P('App'); if (!a) return;
  a.addListener('appUrlOpen', ({ url }) => {
    if (!url || !url.startsWith(SCHEME + '://')) return;
    const b = P('Browser'); if (b) b.close().catch(() => { });
    cb(url);
  });
}
