-- Pet experience grows past the int4 ceiling (2,147,483,647): an extended
-- tower win awards `globalLevel * 100` exp, so a pet at a high floor overflows
-- and the whole NPC battle request fails with
-- `value "..." is out of range for type integer`. bigint holds it instead.
-- Idempotent like the earlier migrations; the same DDL backs
-- script/ensure-db.mjs for databases that already existed.
ALTER TABLE public.pets ALTER COLUMN "exp" TYPE bigint USING "exp"::bigint;
