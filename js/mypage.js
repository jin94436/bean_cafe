// 내 정보 페이지 (mypage.html)
const PROVIDER_NAMES = { email: '이메일', kakao: '카카오', google: '구글', naver: '네이버' };
const $ = selector => document.querySelector(selector);
const won = price => `${Number(price).toLocaleString('ko-KR')}원`;

// 태그를 만들고 글자를 넣는 함수 (글자는 HTML로 해석되지 않습니다)
function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function showMsg(form, text, ok = false) {
  const msg = form.querySelector('.form-msg');
  msg.textContent = text;
  msg.classList.toggle('ok', ok);
}

// 저장된 로그인 정보가 아예 없으면 기다리지 않고 바로 로그인 페이지로 보냅니다
if (!auth.getSession()) location.replace('login.html');
else init();

async function init() {
  // 수파베이스에 로그인이 유효한지 확인 (만료되었으면 로그인 페이지로)
  const user = await auth.getUser();
  if (!user) return location.replace('login.html');
  showUser(user);
  // 로그인 유지 시간이 지나면 자동 로그아웃하고 로그인 페이지로 보냅니다
  auth.watchExpiry(() => {
    alert('로그인 시간이 지나 자동으로 로그아웃되었어요. 다시 로그인해 주세요.');
    location.replace('login.html');
  });
  $('.mypage-status').hidden = true;
  $('.mypage').hidden = false;
  loadFavorites();
}

// ---------- 프로필과 회원 정보 ----------
function displayName(user) {
  const meta = user.user_metadata || {};
  return meta.name || meta.full_name || meta.nickname || meta.preferred_username || '회원';
}

function showUser(user) {
  const meta = user.user_metadata || {};
  const providers = user.app_metadata?.providers || [user.app_metadata?.provider || 'email'];
  const name = displayName(user);
  const joined = new Date(user.created_at);
  const days = Math.floor((Date.now() - joined) / 86400000) + 1;

  const values = {
    name,
    days: `Bean Cafe와 함께한 지 ${days.toLocaleString('ko-KR')}일째`,
    email: user.email || '등록된 이메일 없음',
    joined: joined.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }),
    provider: providers.map(p => PROVIDER_NAMES[p] || p).join(', '),
  };
  document.querySelectorAll('[data-field]').forEach(el => {
    el.textContent = values[el.dataset.field];
  });

  // 프로필 사진 (카카오 사진이 있으면 사진, 없으면 이름 첫 글자)
  const avatar = $('.avatar');
  const photo = meta.avatar_url || meta.picture;
  const initial = () => avatar.replaceChildren(name.slice(0, 1));
  if (photo) {
    const img = make('img');
    img.alt = '';
    img.addEventListener('error', initial);
    img.src = photo.replace(/^http:/, 'https:');
    avatar.replaceChildren(img);
  } else {
    initial();
  }

  currentName = name === '회원' ? '' : name;
  $('[data-form="name"]').elements.name.value = currentName;
  updateNameButton();
  $('[data-email-only]').hidden = !providers.includes('email');
}

// ---------- 자주 먹는 메뉴 ----------
const favStatus = $('.fav-status');
const favList = $('.fav-list');
const favForm = $('.fav-add');
const favSelect = $('#fav-select');
let menus = [];
let favorites = []; // 메뉴 id 목록 (추가한 순서)

function setFavStatus(text) {
  favStatus.textContent = text;
  favStatus.hidden = !text;
}

async function loadFavorites() {
  try {
    const [menuRows, favRows] = await Promise.all([
      auth.db('menus?select=id,name,price,image,image_position&is_visible=eq.true&order=sort_order.asc,id.asc'),
      auth.db('favorites?select=menu_id&order=created_at.asc'),
    ]);
    menus = menuRows;
    // 숨김 처리된 메뉴는 빼고 보여줍니다
    favorites = favRows.map(r => r.menu_id).filter(id => menus.some(m => m.id === id));
    renderFavorites();
  } catch (err) {
    console.error('자주 먹는 메뉴 불러오기 실패:', err);
    if (err.code === 'PGRST205' || err.code === '42P01') {
      console.warn('favorites 표가 없습니다. SQL/08_자주_먹는_메뉴_만들기.sql 을 SQL Editor에서 실행하세요.');
    }
    setFavStatus('자주 먹는 메뉴를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
    favForm.hidden = true;
  }
}

function favCard(menu) {
  const li = make('li');
  const photo = make('div', 'photo');
  if (menu.image) {
    const img = make('img');
    img.alt = '';
    img.style.objectPosition = menu.image_position || 'center';
    img.addEventListener('error', () => photo.replaceChildren(make('span', '', '사진 준비 중')));
    img.src = menu.image;
    photo.append(img);
  } else {
    photo.append(make('span', '', '사진 준비 중'));
  }
  const text = make('div', 'fav-text');
  text.append(make('strong', '', menu.name), make('span', '', won(menu.price)));
  const remove = make('button', 'fav-remove', '×');
  remove.type = 'button';
  remove.setAttribute('aria-label', `${menu.name} 빼기`);
  remove.addEventListener('click', () => removeFavorite(menu.id, remove));
  li.append(photo, text, remove);
  return li;
}

function renderFavorites() {
  favList.replaceChildren(...favorites.map(id => favCard(menus.find(m => m.id === id))));
  setFavStatus(favorites.length ? '' : '아직 고른 메뉴가 없어요. 아래에서 자주 먹는 메뉴를 추가해 보세요.');

  const rest = menus.filter(m => !favorites.includes(m.id));
  const first = make('option', '', rest.length ? '자주 먹는 메뉴를 고르세요' : '모든 메뉴를 추가했어요');
  first.value = '';
  favSelect.replaceChildren(first, ...rest.map(m => {
    const option = make('option', '', `${m.name} · ${won(m.price)}`);
    option.value = m.id;
    return option;
  }));
  favSelect.disabled = !rest.length;
  favForm.querySelector('button').disabled = !rest.length;
  favForm.hidden = false;
}

favForm.addEventListener('submit', async e => {
  e.preventDefault();
  const id = Number(favSelect.value);
  if (!id) return favSelect.focus();
  const btn = favForm.querySelector('button');
  btn.disabled = true;
  try {
    await auth.db('favorites', { method: 'POST', body: { menu_id: id } });
    favorites.push(id);
    renderFavorites();
  } catch (err) {
    console.error('자주 먹는 메뉴 추가 실패:', err);
    setFavStatus('메뉴를 추가하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    btn.disabled = false;
  }
});

async function removeFavorite(id, btn) {
  btn.disabled = true;
  try {
    await auth.db(`favorites?menu_id=eq.${id}`, { method: 'DELETE' });
    favorites = favorites.filter(f => f !== id);
    renderFavorites();
    favSelect.focus();
  } catch (err) {
    console.error('자주 먹는 메뉴 빼기 실패:', err);
    setFavStatus('메뉴를 빼지 못했습니다. 잠시 후 다시 시도해 주세요.');
    btn.disabled = false;
  }
}

// ---------- 이름 변경 ----------
const NAME_MIN = 2;
const nameForm = $('[data-form="name"]');
const nameInput = nameForm.elements.name;
const nameButton = nameForm.querySelector('[type="submit"]');
const nameError = $('#name-error');
let currentName = '';
let nameSaving = false;

// 지금 이름과 다른 이름을 적었을 때만 버튼을 진하게(누를 수 있게) 합니다
function updateNameButton() {
  const value = nameInput.value.trim();
  nameButton.disabled = nameSaving || !value || value === currentName;
}

function setNameError(text) {
  nameError.textContent = text;
  nameInput.setAttribute('aria-invalid', text ? 'true' : 'false');
}

nameInput.addEventListener('input', () => {
  showMsg(nameForm, '');
  // 오류를 한 번 보여준 뒤에는 고쳐지는 즉시 오류를 지웁니다
  if (nameError.textContent && [...nameInput.value.trim()].length >= NAME_MIN) setNameError('');
  updateNameButton();
});

nameForm.addEventListener('submit', async e => {
  e.preventDefault();
  const name = nameInput.value.trim();
  if ([...name].length < NAME_MIN) {
    setNameError(`이름은 ${NAME_MIN}글자 이상으로 입력해 주세요.`);
    return nameInput.focus();
  }
  setNameError('');
  nameSaving = true;
  updateNameButton();
  try {
    const user = await auth.updateUser({ data: { name } });
    showUser(user);
    showMsg(nameForm, '이름을 바꿨어요.', true);
  } catch (err) {
    showMsg(nameForm, err.message);
  } finally {
    nameSaving = false;
    updateNameButton();
  }
});

// ---------- 비밀번호 변경 ----------
$('[data-form="password"]').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.currentTarget;
  const { password, password2 } = form.elements;
  if (password.value.length < 6) return showMsg(form, '비밀번호는 6자 이상이어야 합니다.');
  if (password.value !== password2.value) return showMsg(form, '비밀번호 확인이 일치하지 않습니다.');
  const btn = form.querySelector('[type="submit"]');
  btn.disabled = true;
  try {
    await auth.updateUser({ password: password.value });
    form.reset();
    showMsg(form, '비밀번호를 바꿨어요. 다음 로그인부터 새 비밀번호를 쓰세요.', true);
  } catch (err) {
    showMsg(form, err.message);
  } finally {
    btn.disabled = false;
  }
});

// ---------- 로그아웃 ----------
$('[data-logout]').addEventListener('click', async () => {
  await auth.signOut();
  location.replace('index.html');
});
