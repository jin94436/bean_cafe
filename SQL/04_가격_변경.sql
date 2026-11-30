-- 가격 변경: 가격과 메뉴 이름을 바꿔서 실행하세요.
-- 결과에 메뉴가 나오지 않으면 이름을 잘못 적은 것이고, 아무것도 바뀌지 않습니다.

update public.menus
set price = 6500                   -- 새 가격 (쉼표 없이 숫자만)
where name = '카페 라떼'           -- 바꿀 메뉴 이름
returning *;
