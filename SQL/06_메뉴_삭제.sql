-- 메뉴 삭제: 삭제하면 되돌릴 수 없습니다.
-- 잠깐 감추는 것이라면 05_메뉴_숨기기.sql 을 사용하세요.

delete from public.menus
where name = '삭제할 메뉴 이름'    -- 메뉴 이름
returning *;
