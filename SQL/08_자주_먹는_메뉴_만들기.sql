-- [처음 한 번 실행] 회원별 '자주 먹는 메뉴'를 저장하는 표를 만듭니다.
-- 다시 실행해도 괜찮습니다. 이미 저장된 내용은 그대로 유지됩니다.

create table if not exists public.favorites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  menu_id bigint not null references public.menus (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, menu_id)   -- 같은 메뉴를 두 번 담지 못하게
);

-- 보안: 로그인한 회원은 '자기 것'만 보고, 넣고, 뺄 수 있습니다
alter table public.favorites enable row level security;

drop policy if exists "내 자주 먹는 메뉴 보기" on public.favorites;
create policy "내 자주 먹는 메뉴 보기" on public.favorites
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "내 자주 먹는 메뉴 추가" on public.favorites;
create policy "내 자주 먹는 메뉴 추가" on public.favorites
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "내 자주 먹는 메뉴 빼기" on public.favorites;
create policy "내 자주 먹는 메뉴 빼기" on public.favorites
  for delete to authenticated using (auth.uid() = user_id);

grant select, insert, delete on public.favorites to authenticated;

-- 결과 확인 (회원 이메일과 메뉴 이름으로 보기)
select u.email, m.name as menu, f.created_at
from public.favorites f
join auth.users u on u.id = f.user_id
join public.menus m on m.id = f.menu_id
order by u.email, f.created_at;
