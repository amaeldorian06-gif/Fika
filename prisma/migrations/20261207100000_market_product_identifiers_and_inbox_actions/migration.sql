BEGIN;

-- Product catalogue references become readable, name-derived identifiers.
-- ChatGPT's opaque draft reference remains separate for import idempotence.
ALTER TABLE "MarketProduct" ADD COLUMN "draftReference" TEXT;

UPDATE "MarketProduct"
SET "draftReference" = "reference"
WHERE "reference" LIKE 'FKGPT-%';

CREATE UNIQUE INDEX "MarketProduct_draftReference_key"
ON "MarketProduct"("draftReference");

-- Rebuild the catalogue reference values as short identifiers derived from
-- brand + significant product-name words. Legacy order/quote snapshots remain
-- untouched. Remove the unique index temporarily so every row can be migrated
-- without transient collisions.
DROP INDEX IF EXISTS "MarketProduct_reference_key";

CREATE TEMP TABLE "_fika_market_product_reference_map" ON COMMIT DROP AS
WITH normalized AS (
  SELECT
    p."id",
    p."createdAt",
    regexp_replace(
      translate(
        lower(coalesce(p."brand", '')),
        'àáâãäåçèéêëìíîïñòóôõöùúûüýÿ',
        'aaaaaaceeeeiiiinooooouuuuyy'
      ),
      '[^a-z0-9]+',
      '-',
      'g'
    ) AS "brandSlug",
    p."slug"
  FROM "MarketProduct" p
),
brand_words AS (
  SELECT
    n."id",
    n."createdAt",
    n."slug",
    (
      SELECT t.word
      FROM regexp_split_to_table(n."brandSlug", '-') WITH ORDINALITY AS t(word, ord)
      WHERE t.word <> ALL (ARRAY[
        'a','au','aux','avec','de','des','du','en','et','la','le','les','ou',
        'par','pour','sur','un','une','the','of','and','with','for','from','to'
      ]::text[])
        AND t.word <> ''
      ORDER BY t.ord
      LIMIT 1
    ) AS "brandWord"
  FROM normalized n
),
brand_codes AS (
  SELECT
    b."id",
    b."createdAt",
    b."slug",
    b."brandWord",
    upper(left(b."brandWord", 3)) AS "brandCode"
  FROM brand_words b
),
name_codes AS (
  SELECT
    b."id",
    b."createdAt",
    b."brandCode",
    b."brandWord",
    ARRAY(
      SELECT upper(left(t.word, 3))
      FROM regexp_split_to_table(b."slug", '-') WITH ORDINALITY AS t(word, ord)
      WHERE t.word <> ALL (ARRAY[
        'a','au','aux','avec','ce','ces','dans','de','des','du','en','et',
        'la','le','les','leur','lui','ma','mais','me','mes','mon','ne','nos',
        'notre','nous','ou','par','pas','pour','que','qui','sa','se','ses',
        'son','sur','sans','ta','te','tes','toi','ton','tous','tout','un','une',
        'vos','votre','vous','the','of','and','with','for','from','to','an'
      ]::text[])
        AND t.word <> ''
        AND t.word !~ '^[0-9]+$'
        AND (b."brandWord" IS NULL OR t.word <> b."brandWord")
      ORDER BY t.ord
      LIMIT CASE WHEN b."brandCode" IS NOT NULL THEN 2 ELSE 3 END
    ) AS "nameCodes"
  FROM brand_codes b
),
bases AS (
  SELECT
    n."id",
    n."createdAt",
    CASE
      WHEN n."brandCode" IS NOT NULL AND cardinality(n."nameCodes") > 0
        THEN n."brandCode" || '-' || array_to_string(n."nameCodes", '-')
      WHEN cardinality(n."nameCodes") > 0
        THEN array_to_string(n."nameCodes", '-')
      WHEN n."brandCode" IS NOT NULL
        THEN n."brandCode"
      ELSE 'PRO'
    END AS "base"
  FROM name_codes n
)
SELECT "id", "createdAt", "base"
FROM bases;

-- Resolve collisions globally, including a natural base that happens to look
-- like another product's numeric suffix. Never depend on row_number alone.
DO $$
DECLARE
  item RECORD;
  candidate TEXT;
  suffix INTEGER;
  used_references TEXT[] := ARRAY[]::TEXT[];
BEGIN
  FOR item IN
    SELECT "id", "base" FROM "_fika_market_product_reference_map"
    ORDER BY "createdAt", "id"
  LOOP
    candidate := item."base";
    suffix := 2;
    WHILE candidate = ANY(used_references) LOOP
      candidate := item."base" || '-' || suffix::text;
      suffix := suffix + 1;
    END LOOP;

    UPDATE "MarketProduct"
    SET "reference" = candidate
    WHERE "id" = item."id";

    used_references := array_append(used_references, candidate);
  END LOOP;
END $$;
CREATE UNIQUE INDEX "MarketProduct_reference_key"
ON "MarketProduct"("reference");

-- Reversible storage for hidden ChatGPT proposals. The complete, validated
-- draft snapshot survives changes to the public encrypted manifest.
CREATE TABLE "MarketProductDraftMask" (
  "reference" TEXT NOT NULL,
  "draftId" TEXT NOT NULL,
  "draft" JSONB NOT NULL,
  "masked" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MarketProductDraftMask_pkey" PRIMARY KEY ("reference")
);

CREATE UNIQUE INDEX "MarketProductDraftMask_draftId_key"
ON "MarketProductDraftMask"("draftId");
CREATE INDEX "MarketProductDraftMask_masked_updatedAt_idx"
ON "MarketProductDraftMask"("masked", "updatedAt");

        AND (b."brandWord" IS NULL OR t.word <> b."brandWord")
      ORDER BY t.ord
      LIMIT CASE WHEN b."brandCode" IS NOT NULL THEN 2 ELSE 3 END
    ) AS "nameCodes"
  FROM brand_codes b
),
bases AS (
  SELECT
    n."id",
    n."createdAt",
    CASE
      WHEN n."brandCode" IS NOT NULL AND cardinality(n."nameCodes") > 0
        THEN n."brandCode" || '-' || array_to_string(n."nameCodes", '-')
      WHEN cardinality(n."nameCodes") > 0
        THEN array_to_string(n."nameCodes", '-')
      WHEN n."brandCode" IS NOT NULL
        THEN n."brandCode"
      ELSE 'PRO'
    END AS "base"
  FROM name_codes n
),
ranked AS (
  SELECT
    b."id",
    b."base",
    row_number() OVER (PARTITION BY b."base" ORDER BY b."createdAt", b."id") AS "ordinal"
  FROM bases b
)
UPDATE "MarketProduct" p
SET "reference" = CASE
  WHEN r."ordinal" = 1 THEN r."base"
  ELSE r."base" || '-' || r."ordinal"::text
END
FROM ranked r
WHERE p."id" = r."id";

CREATE UNIQUE INDEX "MarketProduct_reference_key"
ON "MarketProduct"("reference");

-- Reversible storage for hidden ChatGPT proposals. The complete, validated
-- draft snapshot survives changes to the public encrypted manifest.
CREATE TABLE "MarketProductDraftMask" (
  "reference" TEXT NOT NULL,
  "draftId" TEXT NOT NULL,
  "draft" JSONB NOT NULL,
  "masked" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MarketProductDraftMask_pkey" PRIMARY KEY ("reference")
);

CREATE UNIQUE INDEX "MarketProductDraftMask_draftId_key"
ON "MarketProductDraftMask"("draftId");
CREATE INDEX "MarketProductDraftMask_masked_updatedAt_idx"
ON "MarketProductDraftMask"("masked", "updatedAt");

COMMIT;
