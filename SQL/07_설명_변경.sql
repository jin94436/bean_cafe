-- 메뉴 설명 변경: 설명과 메뉴 이름을 바꿔서 실행하세요.
-- 설명 안에 작은따옴표(')를 쓰려면 두 번('') 적으세요.

update public.menus
set description = '팝업에 보여줄 메뉴 설명'   -- 새 설명
where name = '카페 라떼'                       -- 메뉴 이름
returning *;
