-- #70: 이미 있는 사용자 냉장고에도 기본 재료 11가지를 한 번 넣는다 (새 게스트는 만들 때 넣는다, users.controller.ts).
-- 같은 이름이 이미 있으면 건너뛴다. 된장만 냉장, 나머지는 실온
INSERT INTO "Ingredient" ("userId", "name", "storage")
SELECT u."id", b."name", b."storage"::"StorageType"
FROM "User" u
CROSS JOIN (VALUES
  ('물', 'ROOM'), ('소금', 'ROOM'), ('후추', 'ROOM'), ('설탕', 'ROOM'),
  ('식용유', 'ROOM'), ('간장', 'ROOM'), ('참기름', 'ROOM'), ('참깨', 'ROOM'),
  ('식초', 'ROOM'), ('고춧가루', 'ROOM'), ('된장', 'FRIDGE')
) AS b("name", "storage")
WHERE NOT EXISTS (
  SELECT 1 FROM "Ingredient" i WHERE i."userId" = u."id" AND i."name" = b."name"
);
