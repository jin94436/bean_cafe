-- 메뉴 숨기기: 품절이나 시즌이 끝난 메뉴를 사이트에서 감춥니다.
-- 다시 보이게 하려면 false 를 true 로 바꿔서 실행하세요.

update public.menus
set is_visible = false             -- false: 숨기기 / true: 보이기
where name = '에이드'              -- 메뉴 이름
returning *;
