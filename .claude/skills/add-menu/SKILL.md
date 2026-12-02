---
name: add-menu
description: Bean Cafe에 새 메뉴를 추가할 때 사용. 메뉴 이름·가격·사진을 받아 Supabase menus 표에 넣을 SQL을 만들고, 사진 파일을 GitHub에 올린다. "메뉴 추가", "새 메뉴", "메뉴 넣어줘" 같은 요청에 쓴다.
---

# 메뉴 추가하기

메뉴 목록은 Supabase `public.menus` 표에 있고, 사이트(js/main.js)는 공개 키로 **읽기만** 한다.
그래서 메뉴를 넣는 일은 사용자가 Supabase **SQL Editor**에서 SQL을 실행해야 한다. 직접 넣으려고 하지 말 것.

## 1. 필요한 정보 모으기

| 항목 | 컬럼 | 비고 |
|---|---|---|
| 메뉴 이름 | `name` | 필수, 같은 이름은 두 번 못 넣음 |
| 가격 | `price` | 필수, 쉼표 없이 숫자 (예: 6500) |
| 분류 | `category` | `coffee`(커피) / `drink`(음료) / `dessert`(디저트) 중 하나 |
| 사진 | `image` | `cafeimages/파일이름.jpg`, 없으면 `null` |
| 설명 | `description` | 팝업에 나오는 한 문장. 안 주면 임시 문구를 만들고 바꿔도 된다고 알린다 |
| 순서 | `sort_order` | 지금 가장 큰 값 + 1 |

이름·가격·사진 중 빠진 것만 물어본다. 분류와 설명은 메뉴 이름으로 정하고 무엇으로 정했는지 알려준다.

## 2. 확인하기

1. 사진 파일이 있는지 확인: `ls cafeimages | grep -i <이름>`
   - 확장자(.jpg/.png)를 실제 파일과 똑같이 쓴다.
2. 지금 메뉴와 가장 큰 순서 확인 (공개 키라 읽기만 가능):
   ```bash
   curl -s "https://uccsckadvdbvorijjnlf.supabase.co/rest/v1/menus?select=id,name,sort_order&order=sort_order.desc&limit=1" \
     -H "apikey: sb_publishable_L00I-ibfQY2xKJPMtwhwbA_CA6QksWy"
   ```
   - 같은 이름이 이미 있으면 알려주고, 가격 변경(SQL/04_가격_변경.sql)인지 물어본다.
3. 사진이 git에 올라가 있는지 확인: `git ls-files cafeimages | grep <파일이름>`

## 3. SQL 주기

SQL/03_메뉴_추가.sql 형식으로 만들어 답변에 넣는다. 사용자가 SQL Editor에 붙여넣고 Run을 누르게 한다.

```sql
insert into public.menus (name, price, category, description, image, sort_order)
values (
  '메뉴 이름',
  6500,
  'drink',
  '팝업에 보여줄 메뉴 설명',
  'cafeimages/파일이름.jpg',
  6
)
returning *;
```

- 글자 안에 작은따옴표(')가 있으면 두 번('')으로 바꾼다.
- 사진의 윗부분이 중요하면 `image_position`에 `'top'`을 넣는 방법도 알려준다.

## 4. 사진 올리기

사진이 git에 없으면 GitHub Pages에서 사진이 깨진다.
사용자에게 커밋·push할지 묻고, 좋다고 하면 `commit-push` 스킬 방식으로 올린다.

## 5. 마무리 안내

- SQL 실행 후 1~2분 뒤 사이트를 **Ctrl + F5**로 새로고침하면 보인다.
- 안 보이면: SQL 실행 결과에 줄이 나왔는지, `is_visible`이 true인지 확인.
