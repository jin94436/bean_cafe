// 로그인(login.html)과 회원가입(register.html) 페이지가 함께 쓰는 코드
const form = document.querySelector('.auth-form');
const isRegister = form.dataset.auth === 'register';
const msg = form.querySelector('.form-msg');
const submit = form.querySelector('[type="submit"]');

function showMsg(text, ok = false) {
  msg.textContent = text;
  msg.classList.toggle('ok', ok);
}

// 로고를 누르면 메인으로 가되, 처음의 로그인/둘러보기 선택 창부터 다시 보여줍니다
document.querySelector('.auth > .logo').addEventListener('click', () => auth.setEntry(null));

// 간편로그인 아이콘
// 수파베이스에 연결한 것은 실제 로그인 화면으로, 아직 연결 전인 것은 바로 메인으로 이동합니다
const CONNECTED_SOCIAL = ['kakao'];
document.querySelectorAll('[data-social]').forEach(btn => {
  btn.addEventListener('click', () => {
    if (CONNECTED_SOCIAL.includes(btn.dataset.social)) return auth.signInWith(btn.dataset.social);
    auth.setEntry(`social-${btn.dataset.social}`);
    location.href = 'index.html';
  });
});

function checkForm() {
  const f = form.elements;
  if (isRegister && !f.name.value.trim()) return '이름을 입력해 주세요.';
  if (!f.email.value.trim()) return '아이디(이메일)를 입력해 주세요.';
  if (!f.email.checkValidity()) return '이메일 형식이 맞지 않습니다.';
  if (!f.password.value) return '비밀번호를 입력해 주세요.';
  if (isRegister && f.password.value.length < 6) return '비밀번호는 6자 이상이어야 합니다.';
  if (isRegister && f.password.value !== f.password2.value) return '비밀번호 확인이 일치하지 않습니다.';
  return '';
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const problem = checkForm();
  if (problem) return showMsg(problem);

  const f = form.elements;
  const email = f.email.value.trim();
  submit.disabled = true;
  showMsg(isRegister ? '가입하는 중입니다.' : '로그인하는 중입니다.', true);
  try {
    if (!isRegister) {
      await auth.signIn(email, f.password.value);
      location.href = 'index.html';
      return;
    }
    const signedIn = await auth.signUp(email, f.password.value, f.name.value.trim());
    if (signedIn) {
      location.href = 'index.html';
      return;
    }
    form.reset();
    showMsg('가입 확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요.', true);
  } catch (err) {
    showMsg(err.message);
  } finally {
    submit.disabled = false;
  }
});
