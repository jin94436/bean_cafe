-- [처음 한 번 실행] 메뉴 저장 공간을 만들고 현재 사이트의 메뉴 4개를 넣습니다.
-- 이미 만들어져 있어도 다시 실행할 수 있습니다. 바꿔 둔 가격은 그대로 유지됩니다.

create table if not exists public.menus (
  id bigint generated always as identity primary key,
  name text not null,
  price integer not null check (price >= 0),
  category text not null check (category in ('coffee', 'drink', 'dessert')),
  image text,
  sort_order integer not null default 0,
  is_visible boolean not null default true
);

-- 사진에서 보여줄 위치 (center: 가운데, top: 위쪽)
alter table public.menus
  add column if not exists image_position text not null default 'center';

-- 메뉴를 클릭했을 때 팝업에 나오는 설명
alter table public.menus
  add column if not exists description text not null default '';

-- 같은 이름의 메뉴가 두 번 들어가지 않게 막기
create unique index if not exists menus_name_unique on public.menus (name);

-- 보안: 사이트 방문자는 공개된 메뉴를 읽기만 가능
alter table public.menus enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'menus'
      and policyname = '누구나 공개된 메뉴 읽기'
  ) then
    create policy "누구나 공개된 메뉴 읽기"
    on public.menus for select
    to anon, authenticated
    using (is_visible);
  end if;
end $$;

grant select on public.menus to anon, authenticated;

-- 메뉴가 하나도 없을 때만 현재 메뉴 4개 넣기
insert into public.menus (name, price, category, image, sort_order)
select v.name, v.price, v.category, v.image, v.sort_order
from (values
  ('카페 라떼', 6000, 'coffee', 'cafeimages/latte-glass.jpg', 1),
  ('딸기쉐이크', 5000, 'drink', 'cafeimages/strawberry-shake.jpg', 2),
  ('에이드', 5000, 'drink', 'cafeimages/yellow-ade.jpg', 3),
  ('티라미수', 6000, 'dessert', 'cafeimages/tiramisu.jpg', 4)
) as v (name, price, category, image, sort_order)
where not exists (select 1 from public.menus);

-- 딸기쉐이크 사진은 지금 사이트처럼 위쪽 기준으로 맞추기
update public.menus set image_position = 'top'
where image = 'cafeimages/strawberry-shake.jpg';

-- 설명이 비어 있는 기본 메뉴에만 설명 넣기 (이미 적은 설명은 유지됩니다)
update public.menus as m
set description = v.description
from (values
  ('카페 라떼', '진한 에스프레소에 부드러운 우유를 더한 라떼입니다.'),
  ('딸기쉐이크', '딸기를 올린 달콤하고 진한 쉐이크입니다.'),
  ('에이드', '얼음을 넣어 시원하게 즐기는 상큼한 에이드입니다.'),
  ('티라미수', '부드러운 크림에 초콜릿을 올린 티라미수입니다.')
) as v (name, description)
where m.name = v.name and m.description = '';

-- 결과 확인
select * from public.menus order by sort_order, id;
