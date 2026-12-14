-- Saree details become admin-editable rows (label + value).
ALTER TABLE "Product" ADD COLUMN "details" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "Product" ADD COLUMN "detailsText" TEXT NOT NULL DEFAULT '';

-- Copy the old fixed fields into rows, keeping their order and skipping empty ones.
UPDATE "Product" p SET "details" = COALESCE((
  SELECT jsonb_agg(jsonb_build_object('label', r.label, 'value', r.value) ORDER BY r.ord)
  FROM (VALUES
    (1, 'Fabric', p."fabric"),
    (2, 'Weave', p."weave"),
    (3, 'Zari', p."zariType"),
    (4, 'Silk Mark ID', p."silkMarkId")
  ) AS r(ord, label, value)
  WHERE r.value IS NOT NULL AND btrim(r.value) <> ''
), '[]'::jsonb);

UPDATE "Product" p SET "detailsText" = COALESCE((
  SELECT string_agg(e->>'label' || ' ' || (e->>'value'), ' ')
  FROM jsonb_array_elements(p."details") AS e
), '');

ALTER TABLE "Product" DROP COLUMN "fabric",
DROP COLUMN "silkMarkId",
DROP COLUMN "weave",
DROP COLUMN "zariType";
