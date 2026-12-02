// 수파베이스 연결 (메인, 로그인, 회원가입 페이지가 함께 씁니다)
// 공개 키(sb_publishable_ 로 시작)만 넣으세요. secret, service_role 키는 절대 넣으면 안 됩니다.
const SUPABASE_URL = 'https://uccsckadvdbvorijjnlf.supabase.co';
const SUPABASE_KEY = 'sb_publishable_L00I-ibfQY2xKJPMtwhwbA_CA6QksWy';

// 가입 확인 메일의 링크를 누르면 돌아올 주소 (지금 사이트 폴더의 index.html)
const HOME_URL = new URL('index.html', location.href).href;

// 브라우저에 저장하는 이름
const SESSION_KEY = 'beancafe_session'; // 로그인 정보 (브라우저를 닫아도 유지)
const ENTRY_KEY = 'beancafe_entry';     // 둘러보기/간편로그인으로 들어왔는지 (탭을 닫으면 사라짐)

// 로그인 유지 시간: 로그인하고 이 시간이 지나면 자동으로 로그아웃됩니다 (분 단위로 바꿀 수 있어요)
const LOGIN_MINUTES = 60;

// 수파베이스가 보내는 오류를 한글 문구로 바꿉니다
const AUTH_ERRORS = {
  invalid_credentials: '아이디 또는 비밀번호가 맞지 않습니다.',
  email_not_confirmed: '가입 확인 메일의 링크를 먼저 눌러 주세요.',
  user_already_exists: '이미 가입된 이메일입니다.',
  email_exists: '이미 가입된 이메일입니다.',
  weak_password: '비밀번호가 너무 쉽습니다. 6자 이상으로 더 길게 만들어 주세요.',
  email_address_invalid: '사용할 수 없는 이메일 주소입니다.',
  validation_failed: '입력한 내용을 다시 확인해 주세요.',
  signup_disabled: '지금은 회원가입을 받지 않습니다.',
  over_email_send_rate_limit: '메일을 너무 자주 보냈습니다. 잠시 후 다시 시도해 주세요.',
  over_request_rate_limit: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
  same_password: '지금 쓰는 비밀번호와 다른 비밀번호를 입력해 주세요.',
  reauthentication_needed: '보안을 위해 다시 로그인한 뒤 바꿔 주세요.',
};

function readStore(store, key) {
  try { return store.getItem(key); } catch { return null; }
}
function writeStore(store, key, value) {
  try {
    if (value === null) store.removeItem(key);
    else store.setItem(key, value);
  } catch { /* 저장이 막힌 브라우저에서는 저장하지 않고 넘어갑니다 */ }
}

async function authRequest(path, body, token, method = 'POST') {
  const headers = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, { method, headers, body: JSON.stringify(body || {}) });
  } catch {
    throw new Error('인터넷 연결을 확인해 주세요.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('수파베이스 인증 오류:', data);
    throw new Error(AUTH_ERRORS[data.error_code] || '잠시 후 다시 시도해 주세요.');
  }
  return data;
}

const auth = {
  // 저장된 로그인 정보. 로그인 유지 시간이 지났으면 지우고 null을 돌려줍니다
  getSession() {
    let session = null;
    try { session = JSON.parse(readStore(localStorage, SESSION_KEY)); } catch { /* 무시 */ }
    if (!session) return null;
    if (this.timeLeft(session) <= 0) {
      writeStore(localStorage, SESSION_KEY, null);
      return null;
    }
    return session;
  },

  // 로그아웃까지 남은 시간(밀리초). 로그인 시각이 없는 예전 정보는 만료로 봅니다
  timeLeft(session) {
    if (!session?.logged_in_at) return 0;
    return session.logged_in_at + LOGIN_MINUTES * 60 * 1000 - Date.now();
  },

  // newLogin이 true면 지금을 로그인 시각으로 기록하고, 아니면 처음 로그인한 시각을 그대로 둡니다
  saveSession(data, newLogin = false) {
    const before = newLogin ? null : this.getSession();
    writeStore(localStorage, SESSION_KEY, JSON.stringify({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      user: data.user,
      logged_in_at: before?.logged_in_at || Date.now(),
    }));
  },

  // 페이지를 열어 둔 채로 로그인 유지 시간이 지나면 onExpire를 실행합니다
  watchExpiry(onExpire) {
    let done = false;
    const check = () => {
      if (done || this.getSession()) return;
      done = true;
      this.setEntry(null);
      onExpire();
    };
    const session = this.getSession();
    if (!session) return;
    setTimeout(check, this.timeLeft(session) + 1000);
    // 컴퓨터가 잠자기에서 깨어나거나 탭으로 돌아왔을 때도 확인
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  },
  getEntry() {
    try { return readStore(sessionStorage, ENTRY_KEY); } catch { return null; }
  },
  setEntry(type) {
    try { writeStore(sessionStorage, ENTRY_KEY, type); } catch { /* 무시 */ }
  },

  // 이메일 + 비밀번호로 로그인
  async signIn(email, password) {
    const data = await authRequest('token?grant_type=password', { email, password });
    this.saveSession(data, true);
  },

  // 회원가입. 바로 로그인되면 true, 확인 메일을 기다려야 하면 false
  async signUp(email, password, name) {
    // redirect_to를 적지 않으면 수파베이스가 사이트 첫 주소(github.io/)로 보내서 404가 납니다
    const data = await authRequest(`signup?redirect_to=${encodeURIComponent(HOME_URL)}`, { email, password, data: { name } });
    if (data.access_token) {
      this.saveSession(data, true);
      return true;
    }
    // 메일 확인을 켜 둔 경우, 이미 가입된 이메일이면 identities가 비어서 옵니다
    const user = data.user || data;
    if (Array.isArray(user.identities) && user.identities.length === 0) {
      throw new Error('이미 가입된 이메일입니다.');
    }
    return false;
  },

  // 수파베이스에 물어봐서 지금 로그인이 유효한지 확인하고 최신 회원 정보를 돌려줍니다
  // 로그인 시간이 지났으면 refresh_token으로 연장하고, 그래도 안 되면 로그아웃 처리 후 null
  async getUser() {
    const session = this.getSession();
    if (!session?.access_token) return null;
    const fetchUser = token => fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
    });
    try {
      let res = await fetchUser(session.access_token);
      if (res.status === 401 || res.status === 403) {
        if (!session.refresh_token) throw new Error('로그인 만료');
        const fresh = await authRequest('token?grant_type=refresh_token', { refresh_token: session.refresh_token });
        this.saveSession(fresh);
        res = await fetchUser(fresh.access_token);
      }
      if (!res.ok) throw new Error(res.status);
      const user = await res.json();
      this.saveSession({ ...this.getSession(), user });
      return user;
    } catch (err) {
      console.error('로그인 확인 실패:', err);
      writeStore(localStorage, SESSION_KEY, null);
      return null;
    }
  },

  // 회원 정보 바꾸기 (예: { data: { name: '새 이름' } } 또는 { password: '새 비밀번호' })
  async updateUser(changes) {
    const user = await authRequest('user', changes, this.getSession()?.access_token, 'PUT');
    this.saveSession({ ...this.getSession(), user });
    return user;
  },

  // 로그인한 회원으로 수파베이스 표 읽기/쓰기 (예: db('favorites?select=menu_id'))
  async db(path, { method = 'GET', body } = {}) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      method,
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${this.getSession()?.access_token}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const err = new Error(data.message || `${res.status}`);
      err.code = data.code;
      throw err;
    }
    return method === 'GET' ? res.json() : null;
  },

  // 간편로그인: 해당 회사 로그인 화면으로 이동합니다 (수파베이스에서 켠 것만 작동)
  // 로그인이 끝나면 HOME_URL#access_token=... 으로 돌아오고, fromAuthLink()가 처리합니다
  signInWith(provider) {
    location.href = `${SUPABASE_URL}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(HOME_URL)}`;
  },

  // 가입 확인 메일 링크나 간편로그인으로 돌아왔을 때 주소 뒤(#access_token=...)의 로그인 정보를 저장합니다
  // 돌려주는 값: 'signup'(메일 인증 완료), 'login'(간편로그인 완료), 'error'(오류), ''(해당 없음)
  async fromAuthLink() {
    const params = new URLSearchParams(location.hash.slice(1));
    const token = params.get('access_token');
    const failed = params.get('error');
    if (!token && !failed) return '';
    history.replaceState(null, '', location.pathname + location.search); // 주소창의 긴 글자 지우기
    if (failed) {
      console.error('인증 오류:', params.get('error_description'));
      return 'error';
    }
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(res.status);
      const user = await res.json();
      this.saveSession({ access_token: token, refresh_token: params.get('refresh_token'), user }, true);
      return params.get('type') === 'signup' ? 'signup' : 'login';
    } catch (err) {
      console.error('인증 후 회원 정보 불러오기 실패:', err);
      return 'error';
    }
  },

  async signOut() {
    const session = this.getSession();
    writeStore(localStorage, SESSION_KEY, null);
    this.setEntry(null);
    if (session?.access_token) {
      await authRequest('logout', {}, session.access_token).catch(() => {});
    }
  },
};
