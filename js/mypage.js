// 내 정보 페이지 (mypage.html)
const PROVIDER_NAMES = { email: '이메일', kakao: '카카오', google: '구글', naver: '네이버' };

// 저장된 로그인 정보가 아예 없으면 기다리지 않고 바로 로그인 페이지로 보냅니다
if (!auth.getSession()) location.replace('login.html');
else showMyPage();

async function showMyPage() {
  // 수파베이스에 로그인이 유효한지 확인 (만료되었으면 로그인 페이지로)
  const user = await auth.getUser();
  if (!user) return location.replace('login.html');

  const meta = user.user_metadata || {};
  const providers = user.app_metadata?.providers || [user.app_metadata?.provider || 'email'];
  const values = {
    name: meta.name || meta.full_name || meta.nickname || meta.preferred_username || '-',
    email: user.email || '등록된 이메일 없음',
    joined: new Date(user.created_at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }),
    provider: providers.map(p => PROVIDER_NAMES[p] || p).join(', '),
  };
  document.querySelectorAll('[data-field]').forEach(dd => {
    dd.textContent = values[dd.dataset.field];
  });

  document.querySelector('.mypage-status').hidden = true;
  document.querySelector('.mypage').hidden = false;
}

document.querySelector('[data-logout]').addEventListener('click', async () => {
  await auth.signOut();
  location.replace('index.html');
});
