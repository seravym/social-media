-- Fix schema drift: kolom "UserSettings"."id" dan "createdAt" serta tabel "Feedback"
-- sudah ada di schema.prisma tapi belum pernah dibuatkan migrasinya.
-- Akibatnya semua query yang menyentuh settings gagal dengan Prisma P2022
-- ("The column ... does not exist in the current database").

ALTER TABLE "UserSettings"
ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "UserSettings"
ADD COLUMN IF NOT EXISTS "id" TEXT;

-- Backfill id untuk baris yang sudah ada (cuid dibuat di sisi Prisma, jadi di SQL pakai uuid).
UPDATE "UserSettings"
SET "id" = gen_random_uuid()::text
WHERE "id" IS NULL;

ALTER TABLE "UserSettings"
ALTER COLUMN "id" SET NOT NULL;

-- Primary key lama masih di "userId"; pindahkan ke "id" sesuai schema.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'UserSettings_pkey'
      AND conrelid = '"UserSettings"'::regclass
  ) THEN
    ALTER TABLE "UserSettings" DROP CONSTRAINT "UserSettings_pkey";
  END IF;
END $$;

ALTER TABLE "UserSettings"
ADD CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("id");

CREATE UNIQUE INDEX IF NOT EXISTS "UserSettings_userId_key"
ON "UserSettings"("userId");

CREATE TABLE IF NOT EXISTS "Feedback" (
  "id" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Feedback_userId_fkey'
  ) THEN
    ALTER TABLE "Feedback"
    ADD CONSTRAINT "Feedback_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
