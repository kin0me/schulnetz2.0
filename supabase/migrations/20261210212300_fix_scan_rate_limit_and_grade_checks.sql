-- Fix scan rate limiting and add missing grade/weight range checks.
--
-- 1. The old INSERT policy on scan_rate_limits allowed anyone (anon included)
--    to insert rows for any user_id. Inserts now only happen through
--    consume_scan_quota(), which uses auth.uid() and cannot be spoofed.
-- 2. consume_scan_quota() checks and records a scan atomically (per-user
--    advisory lock), so concurrent requests cannot exceed the limits.
-- 3. CHECK constraints on grade (1–6) and weight (> 0) columns that had none.

-- ---------------------------------------------------------------------------
-- scan_rate_limits
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Service role can insert scan logs" ON public.scan_rate_limits;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.scan_rate_limits FROM anon, authenticated;
REVOKE ALL ON public.scan_rate_limits FROM anon;

CREATE OR REPLACE FUNCTION public.consume_scan_quota(p_scan_type text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_now timestamptz := now();
  v_limit_15m constant int := 3;
  v_limit_24h constant int := 6;
  v_count_15m int;
  v_count_24h int;
  v_oldest_15m timestamptz;
  v_oldest_24h timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF p_scan_type IS NULL OR p_scan_type NOT IN ('SAL', 'BULLETIN', 'EFZ_SAL', 'EFZ_BULLETIN') THEN
    RAISE EXCEPTION 'Invalid scan type' USING ERRCODE = '22023';
  END IF;

  -- Serialize quota checks per user so parallel requests cannot both pass.
  PERFORM pg_advisory_xact_lock(hashtextextended('scan_quota:' || v_uid::text, 0));

  SELECT count(*), min(scanned_at)
    INTO v_count_15m, v_oldest_15m
    FROM public.scan_rate_limits
   WHERE user_id = v_uid
     AND scanned_at > v_now - interval '15 minutes';

  SELECT count(*), min(scanned_at)
    INTO v_count_24h, v_oldest_24h
    FROM public.scan_rate_limits
   WHERE user_id = v_uid
     AND scanned_at > v_now - interval '24 hours';

  IF v_count_15m >= v_limit_15m THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'Rate limit exceeded: 3 scans per 15 minutes',
      'retry_after', GREATEST(1, ceil(extract(epoch FROM (v_oldest_15m + interval '15 minutes' - v_now))))::int,
      'remaining_15m', 0,
      'remaining_24h', GREATEST(0, v_limit_24h - v_count_24h)
    );
  END IF;

  IF v_count_24h >= v_limit_24h THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'reason', 'Rate limit exceeded: 6 scans per 24 hours',
      'retry_after', GREATEST(1, ceil(extract(epoch FROM (v_oldest_24h + interval '24 hours' - v_now))))::int,
      'remaining_15m', GREATEST(0, v_limit_15m - v_count_15m),
      'remaining_24h', 0
    );
  END IF;

  INSERT INTO public.scan_rate_limits (user_id, scan_type, status, scanned_at)
  VALUES (v_uid, p_scan_type, 'started', v_now);

  RETURN jsonb_build_object(
    'allowed', true,
    'remaining_15m', v_limit_15m - v_count_15m - 1,
    'remaining_24h', v_limit_24h - v_count_24h - 1
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_scan_quota(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_scan_quota(text) TO authenticated;

-- ---------------------------------------------------------------------------
-- Grade / weight range checks
-- ---------------------------------------------------------------------------
ALTER TABLE public.grades
  ADD CONSTRAINT grades_grade_range CHECK (grade IS NULL OR (grade >= 1 AND grade <= 6)),
  ADD CONSTRAINT grades_weight_positive CHECK (weight IS NULL OR weight > 0);

ALTER TABLE public.efz_module_grades
  ADD CONSTRAINT efz_module_grades_grade_range CHECK (grade >= 1 AND grade <= 6),
  ADD CONSTRAINT efz_module_grades_weight_positive CHECK (weight IS NULL OR weight > 0);

ALTER TABLE public.efz_uek_grades
  ADD CONSTRAINT efz_uek_grades_grade_range CHECK (grade >= 1 AND grade <= 6);

ALTER TABLE public.efz_ipa
  ADD CONSTRAINT efz_ipa_grade_range CHECK (grade >= 1 AND grade <= 6);

ALTER TABLE public.semester_plans
  ADD CONSTRAINT semester_plans_weight_positive CHECK (weight > 0);
