// 수파베이스 주소와 키는 js/supabase.js에 있습니다.

// 한 페이지에 보여줄 메뉴 수
const PAGE_SIZE = 12;

// 공개 키를 넣기 전에만 보이는 기본 메뉴
const DEFAULT_MENUS = [
  { name: '카페 라떼', price: 6000, category: 'coffee', image: 'cafeimages/latte-glass.jpg', image_position: 'center', description: '진한 에스프레소에 부드러운 우유를 더한 라떼입니다.' },
  { name: '딸기쉐이크', price: 5000, category: 'drink', image: 'cafeimages/strawberry-shake.jpg', image_position: 'top', description: '딸기를 올린 달콤하고 진한 쉐이크입니다.' },
  { name: '에이드', price: 5000, category: 'drink', image: 'cafeimages/yellow-ade.jpg', image_position: 'center', description: '얼음을 넣어 시원하게 즐기는 상큼한 에이드입니다.' },
  { name: '티라미수', price: 6000, category: 'dessert', image: 'cafeimages/tiramisu.jpg', image_position: 'center', description: '부드러운 크림에 초콜릿을 올린 티라미수입니다.' },
];

// 모바일 메뉴
const burger = document.querySelector('.burger');
const gnb = document.querySelector('#gnb');
function setMenu(open) {
  gnb.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
}
burger.addEventListener('click', () => setMenu(!gnb.classList.contains('open')));
gnb.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

// 메인 슬라이드
const slides = document.querySelector('.slides');
const count = slides.children.length;
const output = document.querySelector('.hero-ctrl output');
const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
const current = () => Math.round(slides.scrollLeft / slides.clientWidth);
document.querySelectorAll('[data-step]').forEach(btn => {
  btn.addEventListener('click', () => {
    const next = (current() + Number(btn.dataset.step) + count) % count;
    slides.scrollTo({ left: next * slides.clientWidth, behavior: smooth });
  });
});
slides.addEventListener('scroll', () => { output.textContent = `${current() + 1} / ${count}`; });

// 메뉴 목록
const tabs = document.querySelectorAll('[data-filter]');
const grid = document.querySelector('.menu-grid');
const pages = document.querySelector('.pages');
const menuStatus = document.querySelector('.menu-status');
let menus = null;
let category = 'all';
let page = 1;

const won = price => `${Number(price).toLocaleString('ko-KR')}원`;

// 태그를 만들고 글자를 넣는 함수 (글자는 HTML로 해석되지 않습니다)
function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function fillPhoto(box, menu) {
  const empty = () => box.replaceChildren(make('span', '', '사진 준비 중'));
  if (!menu.image) return empty();
  const img = make('img');
  img.alt = menu.name;
  img.style.objectPosition = menu.image_position || 'center';
  img.addEventListener('error', empty);
  img.src = menu.image;
  box.replaceChildren(img);
}

function showStatus(text) {
  menuStatus.textContent = text;
  menuStatus.hidden = !text;
}

function menuCard(menu) {
  const li = make('li');
  const photo = make('div', 'photo');
  fillPhoto(photo, menu);
  const title = make('h3');
  const open = make('button', '', menu.name);
  open.type = 'button';
  open.setAttribute('aria-haspopup', 'dialog');
  open.addEventListener('click', () => openPopup(menu));
  title.append(open);
  li.append(photo, title, make('p', 'price', won(menu.price)));
  return li;
}

function pageButton(label, target, ariaLabel) {
  const btn = make('button', '', label);
  btn.type = 'button';
  btn.setAttribute('aria-label', ariaLabel);
  btn.addEventListener('click', () => {
    page = target;
    renderMenus();
    document.querySelector('#menu').scrollIntoView();
    pages.querySelector('[aria-current]')?.focus({ preventScroll: true });
  });
  return btn;
}

function renderMenus() {
  if (!menus) return;
  const list = menus.filter(m => category === 'all' || m.category === category);
  const total = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  page = Math.min(page, total);
  const start = (page - 1) * PAGE_SIZE;
  grid.replaceChildren(...list.slice(start, start + PAGE_SIZE).map(menuCard));
  showStatus(list.length ? '' : '등록된 메뉴가 없습니다.');

  pages.hidden = total === 1;
  pages.replaceChildren();
  if (total === 1) return;
  const prev = pageButton('‹', page - 1, '이전 페이지');
  prev.disabled = page === 1;
  const next = pageButton('›', page + 1, '다음 페이지');
  next.disabled = page === total;
  const numbers = Array.from({ length: total }, (_, i) => {
    const btn = pageButton(i + 1, i + 1, `${i + 1}페이지`);
    if (i + 1 === page) btn.setAttribute('aria-current', 'page');
    return btn;
  });
  pages.append(prev, ...numbers, next);
}

async function loadMenus() {
  if (!SUPABASE_KEY) {
    console.warn('SUPABASE_KEY가 비어 있어 기본 메뉴를 보여줍니다.');
    menus = DEFAULT_MENUS;
    return renderMenus();
  }
  showStatus('메뉴를 불러오는 중입니다.');
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/menus?select=*&is_visible=eq.true&order=sort_order.asc,id.asc`, {
      headers: { apikey: SUPABASE_KEY },
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    menus = await res.json();
    renderMenus();
  } catch (err) {
    console.error('메뉴 불러오기 실패:', err);
    showStatus('메뉴를 불러오지 못했습니다.');
    const retry = make('button', '', '다시 시도');
    retry.type = 'button';
    retry.addEventListener('click', loadMenus);
    menuStatus.append(retry);
  }
}

// 메뉴 설명 팝업
const popup = document.querySelector('.popup');
function openPopup(menu) {
  fillPhoto(popup.querySelector('.photo'), menu);
  popup.querySelector('h2').textContent = menu.name;
  popup.querySelector('.price').textContent = won(menu.price);
  popup.querySelector('.desc').textContent = menu.description || '메뉴 설명을 준비하고 있습니다.';
  popup.showModal();
  popup.scrollTop = 0;
}
popup.querySelector('.popup-close').addEventListener('click', () => popup.close());
popup.addEventListener('click', e => { if (e.target === popup) popup.close(); });

// 메뉴 분류
function filterMenu(cat) {
  category = cat;
  page = 1;
  tabs.forEach(t => t.setAttribute('aria-pressed', t.dataset.filter === cat));
  renderMenus();
}
tabs.forEach(t => t.addEventListener('click', () => filterMenu(t.dataset.filter)));
document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', () => filterMenu(a.dataset.go)));

loadMenus();

// 로그인 상태와 처음 들어왔을 때 로그인 창
const entry = document.querySelector('.entry');
entry.addEventListener('cancel', e => e.preventDefault()); // Esc로 닫지 않고 셋 중 하나를 고르게 합니다

async function initLogin() {
  // 가입 확인 메일 링크나 간편로그인으로 들어온 경우 먼저 처리합니다
  const linkResult = await auth.fromAuthLink();
  if (linkResult === 'error') alert('로그인하지 못했습니다. 인증 링크가 만료되었거나 간편로그인이 취소되었어요. 다시 로그인해 주세요.');

  // 로그인했으면 헤더에 이름과 로그아웃 버튼을 보여줍니다
  const session = auth.getSession();
  if (session) {
    const user = session.user || {};
    const meta = user.user_metadata || {};
    const name = meta.name || meta.full_name || meta.nickname || meta.preferred_username || user.email || '회원';
    const logout = make('button', '', '로그아웃');
    logout.type = 'button';
    logout.addEventListener('click', async () => {
      await auth.signOut();
      location.reload();
    });
    const mypage = make('a', '', '내 정보');
    mypage.href = 'mypage.html';
    document.querySelector('.util').replaceChildren(make('span', '', `${name}님`), mypage, logout);
    if (linkResult === 'signup') alert(`${name}님, 가입이 완료되었습니다!`);
    // 로그인 유지 시간이 지나면 자동 로그아웃하고 처음 로그인 창을 다시 보여줍니다
    auth.watchExpiry(() => {
      alert('로그인 시간이 지나 자동으로 로그아웃되었어요. 다시 로그인해 주세요.');
      location.reload();
    });
    return;
  }

  // 로그인하지 않았고, 이번에 둘러보기/간편로그인으로 들어온 것도 아니면 로그인 창을 띄웁니다
  if (!auth.getEntry()) entry.showModal();
}
initLogin();
