// 계정: 구글·카카오 로그인 + 운동 기록 클라우드 저장 (Supabase)
// URL·KEY가 비어 있으면 로그인 기능이 숨겨지고, 기록은 지금처럼 휴대폰에만 저장돼요.
import { createClient } from './lib/supabase.js';
import * as N from './native.js';

export const CFG = {
  url: 'https://ogyrrymgdviqbxnsjrpw.supabase.co',
  key: 'sb_publishable_IPkxouOHtyTU4oG_HHvv2A_fhVl3ZMJ',   // 공개용 키(앱에 들어가도 되는 키)
  providers: ['google', 'kakao']   // iOS 앱에서는 'apple'을 추가해요
};
const TABLE = 'workout_state';

let sb = null, user = null, pushT = null, H = {}, status = 'off', lastSync = 0;
export const enabled = () => !!(CFG.url && CFG.key);
export const me = () => user;
export const syncInfo = () => ({ status, lastSync });

const emit = () => { try { H.onChange && H.onChange(); } catch (e) { console.error(e); } };

export function init(hooks) {
  H = hooks;
  if (!enabled()) return;
  sb = createClient(CFG.url, CFG.key, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  sb.auth.onAuthStateChange((ev, session) => {
    const was = user && user.id;
    user = session ? session.user : null;
    if (user && user.id !== was) setTimeout(pull, 0);   // 로그인 직후 한 번 서버 기록과 맞추기
    if (!user) status = 'off';
    emit();
  });
  // 앱에서는 로그인 뒤 com.junostudio.fourweeks://auth?code=… 로 돌아와요 → 코드를 세션으로 바꾸기
  N.onAuthReturn(async url => {
    try {
      const q = new URL(url.replace(N.SCHEME + '://', 'https://x/')).searchParams;
      const code = q.get('code');
      if (code) { const { error } = await sb.auth.exchangeCodeForSession(code); if (error) throw error; }
      else if (q.get('error')) throw new Error(q.get('error_description') || q.get('error'));
    } catch (e) { console.warn('[account] auth return', e); H.onError && H.onError(e); }
  });
}

export async function signIn(provider) {
  if (!sb) return;
  if (N.isNative) {   // 앱: 앱 안 브라우저로 열고 딥링크로 돌아오기
    const { data, error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: N.AUTH_REDIRECT, skipBrowserRedirect: true } });
    if (error) throw error;
    await N.openAuth(data.url); return;
  }
  const redirectTo = location.origin + location.pathname;
  const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo } });
  if (error) throw error;
}

export async function signOut() {
  if (!sb) return;
  clearTimeout(pushT); await flush();
  await sb.auth.signOut(); user = null; status = 'off'; emit();
}

// 회원 탈퇴: 서버의 계정과 기록을 지워요(Edge Function 'delete-account')
export async function deleteAccount() {
  if (!sb || !user) return;
  clearTimeout(pushT);
  const { error } = await sb.functions.invoke('delete-account', { method: 'POST' });
  if (error) throw error;
  await sb.auth.signOut({ scope: 'local' }); user = null; status = 'off'; emit();
}

// 서버 기록 가져오기 → 더 최근 것이나 기록이 있는 쪽을 남겨요
async function pull() {
  if (!sb || !user) return;
  status = 'syncing'; emit();
  try {
    const { data, error } = await sb.from(TABLE).select('data, updated_at').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    const local = H.getState();
    const cloud = data && data.data;
    const localEmpty = !local.days || !local.days.length;
    if (cloud && (localEmpty || (cloud.updatedAt || 0) > (local.updatedAt || 0))) { H.setState(cloud); }
    else await push();
    status = 'ok'; lastSync = Date.now();
  } catch (e) { console.warn('[account] pull', e); status = 'error'; }
  emit();
}

async function push() {
  if (!sb || !user) return;
  const { error } = await sb.from(TABLE).upsert({ user_id: user.id, data: H.getState(), updated_at: new Date().toISOString() });
  if (error) throw error;
  lastSync = Date.now();
}
async function flush() { if (user) { try { await push(); status = 'ok'; } catch (e) { status = 'error'; } } }

// 기록이 바뀔 때마다 부르면 1.5초 모았다가 서버에 저장
export function changed() {
  if (!sb || !user) return;
  clearTimeout(pushT);
  pushT = setTimeout(async () => { status = 'syncing'; emit(); await flush(); emit(); }, 1500);
}
// 인터넷이 다시 연결되거나 앱으로 돌아오면, 저장 못 한 기록을 다시 보내요
window.addEventListener('online', () => { if (user && status === 'error') changed(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && user && status === 'error') changed(); });
window.addEventListener('pagehide', () => { if (pushT) { clearTimeout(pushT); flush(); } });
