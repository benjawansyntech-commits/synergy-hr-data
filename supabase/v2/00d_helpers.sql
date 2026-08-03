-- ═══════════════════════════════════════════════════════════════
-- Synergy HR v2 — Helper Functions for Safe Migration
-- รันก่อน 05b_migration_v2.sql เพื่อให้มี safe_date(), safe_numeric()
-- ═══════════════════════════════════════════════════════════════

-- ── safe_date() — Cast text → date, return NULL ถ้า format ผิด ──
CREATE OR REPLACE FUNCTION public.safe_date(input text) RETURNS date
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  s text;
BEGIN
  IF input IS NULL THEN RETURN NULL; END IF;
  s := trim(input);
  IF s = '' OR s = '-' OR s = '0' THEN RETURN NULL; END IF;

  -- กรณีเป็นปีอย่างเดียว 4 หลัก (เช่น "2023") → assume 1 ม.ค.
  IF s ~ '^\d{4}$' THEN
    BEGIN RETURN (s || '-01-01')::date; EXCEPTION WHEN OTHERS THEN RETURN NULL; END;
  END IF;

  -- กรณีเป็น "YYYY-MM" (เช่น "2023-05") → assume วันที่ 1
  IF s ~ '^\d{4}-\d{1,2}$' THEN
    BEGIN RETURN (s || '-01')::date; EXCEPTION WHEN OTHERS THEN RETURN NULL; END;
  END IF;

  -- กรณีเป็น "MM/YYYY" → convert
  IF s ~ '^\d{1,2}/\d{4}$' THEN
    BEGIN
      RETURN (split_part(s,'/',2) || '-' || lpad(split_part(s,'/',1),2,'0') || '-01')::date;
    EXCEPTION WHEN OTHERS THEN RETURN NULL; END;
  END IF;

  -- กรณีเป็น "DD/MM/YYYY" หรือ "D/M/YYYY"
  IF s ~ '^\d{1,2}/\d{1,2}/\d{4}$' THEN
    BEGIN
      RETURN (split_part(s,'/',3) || '-' || lpad(split_part(s,'/',2),2,'0') || '-' || lpad(split_part(s,'/',1),2,'0'))::date;
    EXCEPTION WHEN OTHERS THEN RETURN NULL; END;
  END IF;

  -- ลอง parse แบบ standard PostgreSQL
  BEGIN
    RETURN s::date;
  EXCEPTION WHEN OTHERS THEN RETURN NULL;
  END;
END;
$$;

-- ── safe_numeric() — Cast text → numeric, return NULL ถ้า invalid ──
CREATE OR REPLACE FUNCTION public.safe_numeric(input text) RETURNS numeric
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  s text;
BEGIN
  IF input IS NULL THEN RETURN NULL; END IF;
  s := trim(input);
  IF s = '' OR s = '-' THEN RETURN NULL; END IF;
  -- ลบ comma, space, ฿ symbol
  s := regexp_replace(s, '[,฿\s]', '', 'g');
  BEGIN
    RETURN s::numeric;
  EXCEPTION WHEN OTHERS THEN RETURN NULL;
  END;
END;
$$;

-- ── safe_int() — Cast text → integer ──
CREATE OR REPLACE FUNCTION public.safe_int(input text) RETURNS integer
LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  IF input IS NULL OR trim(input) = '' THEN RETURN NULL; END IF;
  BEGIN
    RETURN trim(input)::integer;
  EXCEPTION WHEN OTHERS THEN RETURN NULL;
  END;
END;
$$;

-- ── safe_smallint() — Cast text → smallint ──
CREATE OR REPLACE FUNCTION public.safe_smallint(input text) RETURNS smallint
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  i integer;
BEGIN
  i := safe_int(input);
  IF i IS NULL THEN RETURN NULL; END IF;
  IF i < -32768 OR i > 32767 THEN RETURN NULL; END IF;
  RETURN i::smallint;
END;
$$;

-- ── safe_bool() — Cast text → boolean ──
CREATE OR REPLACE FUNCTION public.safe_bool(input text) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  s text;
BEGIN
  IF input IS NULL OR trim(input) = '' THEN RETURN NULL; END IF;
  s := lower(trim(input));
  IF s IN ('true','t','yes','y','1','✓') THEN RETURN true; END IF;
  IF s IN ('false','f','no','n','0','✗','x') THEN RETURN false; END IF;
  RETURN NULL;
END;
$$;

-- ── ทดสอบ functions ──
DO $$
BEGIN
  RAISE NOTICE '✅ Helper functions created:';
  RAISE NOTICE '   safe_date(''2023'') = %', safe_date('2023');         -- 2023-01-01
  RAISE NOTICE '   safe_date(''2023-05-15'') = %', safe_date('2023-05-15'); -- 2023-05-15
  RAISE NOTICE '   safe_date(''15/05/2023'') = %', safe_date('15/05/2023'); -- 2023-05-15
  RAISE NOTICE '   safe_date(''invalid'') = %', safe_date('invalid');   -- NULL
  RAISE NOTICE '   safe_date('''') = %', safe_date('');                 -- NULL
  RAISE NOTICE '   safe_numeric(''฿1,500.50'') = %', safe_numeric('฿1,500.50'); -- 1500.50
  RAISE NOTICE '   safe_int(''2023'') = %', safe_int('2023');           -- 2023
  RAISE NOTICE '═══════════════════════════════════════════════════';
  RAISE NOTICE '🎯 รัน 05c_migration_safe.sql ต่อ (ตัวที่ใช้ safe_* functions)';
END $$;
