-- 새 메뉴 추가: values 아래의 내용을 바꿔서 실행하세요.
-- 분류: coffee(커피) / drink(음료) / dessert(디저트)
-- 사진이 아직 없으면 'cafeimages/...' 부분을 null 로 바꾸세요. (따옴표 없이)

insert into public.menus (name, price, category, description, image, sort_order)
values (
  '새 메뉴 이름',                  -- 메뉴 이름
  5500,                            -- 가격 (쉼표 없이 숫자만)
  'coffee',                        -- 분류
  '팝업에 보여줄 메뉴 설명',       -- 메뉴 설명
  'cafeimages/사진이름.jpg',       -- 사진 위치
  5                                -- 보이는 순서 (작은 숫자가 먼저)
)
returning *;
