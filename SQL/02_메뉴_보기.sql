-- 전체 메뉴 보기 (숨긴 메뉴도 함께 보입니다)

select * from public.menus order by sort_order, id;
