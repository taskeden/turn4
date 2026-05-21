-- ============================================================
-- Migration 002: The Handle — 2026 Season Full Setup
-- Idempotent: safe to run multiple times.
-- Requires 001_the_handle.sql to have run first.
--
-- "registration_open" → mapped to 'open' (closest valid EventStatus)
-- event_classes.laps = 20 (feature laps); heat/bmain laps are set
-- interactively during race night (UI defaults to ec.laps ?? 10).
-- ============================================================

SET session_replication_role = replica;

DO $$
DECLARE
  -- ── Tenant ──────────────────────────────────────────────────────────────
  v_tenant_id  uuid;

  -- ── Classes ─────────────────────────────────────────────────────────────
  v_class_sp   uuid;   -- Stock Predator
  v_class_lm   uuid;   -- Limited Modified

  -- ── Series / Points ─────────────────────────────────────────────────────
  v_series_id  uuid;
  v_pp_sp      uuid;

  -- ── Events ──────────────────────────────────────────────────────────────
  v_ev_1   uuid;   -- Round 1       — May 16  (completed)
  v_ev_2   uuid;   -- Round 2       — Jun 6   (open)
  v_ev_3   uuid;   -- Round 3       — Jul 18  (published)
  v_ev_4a  uuid;   -- Round 4 R1   — Aug 15  (published)
  v_ev_4b  uuid;   -- Round 4 R2   — Aug 15  (published)
  v_ev_5   uuid;   -- Round 5       — Sep 12  (published)
  v_ev_6   uuid;   -- Round 6       — Oct 10  (published)
  v_ev_7   uuid;   -- Round 7       — Oct 31  (published)

  -- Round 2 SP event_class (for entries)
  v_ec_sp_r2  uuid;

  -- ── Drivers (23) ────────────────────────────────────────────────────────
  v_d_arthur   uuid;   -- Arthur      #3
  v_d_bowen    uuid;   -- Bowen       #19
  v_d_biscuit  uuid;   -- Biscuit     #54
  v_d_cole96   uuid;   -- Cole        #96
  v_d_colev    uuid;   -- Cole V      #25
  v_d_connerz  uuid;   -- Conner Z    #72
  v_d_garyeast uuid;   -- Gary East   #88
  v_d_eric     uuid;   -- Eric        #11
  v_d_goose    uuid;   -- Goose       #76
  v_d_john     uuid;   -- John        #29
  v_d_jordan   uuid;   -- Jordan      #23
  v_d_madmike  uuid;   -- Mad Mike Miller #28  (also LM)
  v_d_matthew  uuid;   -- Matthew     #51
  v_d_maxzilla uuid;   -- Maxzilla    #56
  v_d_miller   uuid;   -- Miller Lite #13
  v_d_nolan    uuid;   -- Nolan       #7
  v_d_ronnie   uuid;   -- Ronnie      #09
  v_d_royce    uuid;   -- Royce       #77
  v_d_shawn    uuid;   -- Shawn       #65
  v_d_tdirt    uuid;   -- T-Dirt      #418
  v_d_tonka    uuid;   -- Tonka Tim   #61
  v_d_tony     uuid;   -- Tony        #22
  v_d_zack     uuid;   -- Zack        #30

  -- ── Points structure (20 positions) ─────────────────────────────────────
  v_pts jsonb := '{
    "1":35,"2":32,"3":29,"4":26,"5":23,"6":20,
    "7":18,"8":16,"9":14,"10":12,"11":10,"12":9,
    "13":8,"14":7,"15":6,"16":5,"17":4,"18":3,
    "19":2,"20":1
  }';

BEGIN

  -- ══════════════════════════════════════════════════════════════════════════
  -- STEP 1 — Tenant lookup (fail fast if migration 001 wasn't run)
  -- ══════════════════════════════════════════════════════════════════════════
  SELECT id INTO v_tenant_id
  FROM public.tenants WHERE slug = 'the-handle';

  IF v_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Tenant the-handle not found — run 001_the_handle.sql first.';
  END IF;

  -- ══════════════════════════════════════════════════════════════════════════
  -- STEP 2 — Verify / update tenant core fields
  -- ══════════════════════════════════════════════════════════════════════════
  UPDATE public.tenants SET
    name        = 'YardKartz — The Handle',
    city        = 'Westville',
    state       = 'IN',
    country     = 'US',
    track_type  = 'go_kart',
    surface     = 'dirt',
    shape       = 'oval',
    timezone    = 'America/Chicago',
    description = '1/8 mile dirt oval go-kart track in Westville, Indiana. Race Director: Mad Mike Miller.',
    is_active   = true
  WHERE id = v_tenant_id;

  -- ══════════════════════════════════════════════════════════════════════════
  -- STEP 3 — Look up / ensure classes
  -- ══════════════════════════════════════════════════════════════════════════
  SELECT id INTO v_class_sp FROM public.classes
    WHERE tenant_id = v_tenant_id AND name = 'Stock Predator' LIMIT 1;

  SELECT id INTO v_class_lm FROM public.classes
    WHERE tenant_id = v_tenant_id AND name = 'Limited Modified' LIMIT 1;

  IF v_class_sp IS NULL THEN
    v_class_sp := gen_random_uuid();
    INSERT INTO public.classes
      (id, tenant_id, name, description, min_weight, status, sort_order)
    VALUES
      (v_class_sp, v_tenant_id,
       'Stock Predator',
       '212cc Predator engine only. Minimum weight 350 lbs with driver. Zero modifications.',
       350, 'active', 1);
  ELSE
    UPDATE public.classes SET
      description = '212cc Predator engine only. Minimum weight 350 lbs with driver. Zero modifications.',
      min_weight  = 350,
      status      = 'active',
      sort_order  = 1
    WHERE id = v_class_sp;
  END IF;

  IF v_class_lm IS NULL THEN
    v_class_lm := gen_random_uuid();
    INSERT INTO public.classes
      (id, tenant_id, name, description, status, sort_order)
    VALUES
      (v_class_lm, v_tenant_id,
       'Limited Modified',
       'Open engine rules. No minimum weight. Spec tires required. Does not run points.',
       'active', 2);
  ELSE
    UPDATE public.classes SET
      description = 'Open engine rules. No minimum weight. Spec tires required. Does not run points.',
      status      = 'active',
      sort_order  = 2
    WHERE id = v_class_lm;
  END IF;

  -- ══════════════════════════════════════════════════════════════════════════
  -- STEP 4 — Upsert tenant_config
  -- ══════════════════════════════════════════════════════════════════════════
  INSERT INTO public.tenant_config (tenant_id, config)
  VALUES (
    v_tenant_id,
    jsonb_build_object(
      'primary_color',      '#F26419',
      'secondary_color',    '#0f0f0f',
      'track_nickname',     'The Handle',
      'race_director',      'Mad Mike Miller',
      'race_format',        'heat_bmain_feature',
      'points_enabled',     true,
      'financials_enabled', true,
      'active_class_ids',   jsonb_build_array(v_class_sp::text, v_class_lm::text),
      'throwaway_rounds',   1,
      'track_length_desc',  '1/8 mile',
      'tenant_slug',        'the-handle'
    )
  )
  ON CONFLICT (tenant_id) DO UPDATE SET config = jsonb_build_object(
    'primary_color',      '#F26419',
    'secondary_color',    '#0f0f0f',
    'track_nickname',     'The Handle',
    'race_director',      'Mad Mike Miller',
    'race_format',        'heat_bmain_feature',
    'points_enabled',     true,
    'financials_enabled', true,
    'active_class_ids',   jsonb_build_array(v_class_sp::text, v_class_lm::text),
    'throwaway_rounds',   1,
    'track_length_desc',  '1/8 mile',
    'tenant_slug',        'the-handle'
  );

  -- ══════════════════════════════════════════════════════════════════════════
  -- STEP 5 — Look up / ensure all 23 drivers + their cars
  -- Pattern: SELECT existing by name, INSERT if missing.
  -- ══════════════════════════════════════════════════════════════════════════

  -- arthur3
  SELECT id INTO v_d_arthur FROM public.drivers
    WHERE first_name = 'Arthur' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_arthur IS NULL THEN
    v_d_arthur := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_arthur, 'Arthur', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_arthur, '3', true);
  END IF;

  -- bowen19
  SELECT id INTO v_d_bowen FROM public.drivers
    WHERE first_name = 'Bowen' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_bowen IS NULL THEN
    v_d_bowen := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_bowen, 'Bowen', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_bowen, '19', true);
  END IF;

  -- buiscut54 → Biscuit #54
  SELECT id INTO v_d_biscuit FROM public.drivers
    WHERE first_name IN ('Biscuit', 'Buiscut') AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_biscuit IS NULL THEN
    v_d_biscuit := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_biscuit, 'Biscuit', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_biscuit, '54', true);
  END IF;

  -- cole96 — differentiate from Cole V by car number
  SELECT d.id INTO v_d_cole96 FROM public.drivers d
    JOIN public.cars c ON c.driver_id = d.id
    WHERE d.first_name = 'Cole' AND (d.last_name = '' OR d.last_name IS NULL)
      AND c.number = '96'
    LIMIT 1;
  IF v_d_cole96 IS NULL THEN
    -- Fallback: any Cole with empty last name
    SELECT id INTO v_d_cole96 FROM public.drivers
      WHERE first_name = 'Cole' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  END IF;
  IF v_d_cole96 IS NULL THEN
    v_d_cole96 := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_cole96, 'Cole', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_cole96, '96', true);
  END IF;

  -- colev25 → Cole V #25
  SELECT id INTO v_d_colev FROM public.drivers
    WHERE first_name = 'Cole' AND last_name = 'V' LIMIT 1;
  IF v_d_colev IS NULL THEN
    v_d_colev := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_colev, 'Cole', 'V', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_colev, '25', true);
  END IF;

  -- connerz72 → Conner Z #72
  SELECT id INTO v_d_connerz FROM public.drivers
    WHERE first_name = 'Conner' AND last_name = 'Z' LIMIT 1;
  IF v_d_connerz IS NULL THEN
    v_d_connerz := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_connerz, 'Conner', 'Z', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_connerz, '72', true);
  END IF;

  -- eastgary88 → Gary East #88
  -- migration 001 stored as first_name='Gary', last_name='East'
  SELECT id INTO v_d_garyeast FROM public.drivers
    WHERE (first_name = 'Gary'     AND last_name = 'East')
       OR (first_name = 'East Gary' AND (last_name = '' OR last_name IS NULL))
    LIMIT 1;
  IF v_d_garyeast IS NULL THEN
    v_d_garyeast := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_garyeast, 'Gary', 'East', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_garyeast, '88', true);
  END IF;

  -- eric11
  SELECT id INTO v_d_eric FROM public.drivers
    WHERE first_name = 'Eric' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_eric IS NULL THEN
    v_d_eric := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_eric, 'Eric', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_eric, '11', true);
  END IF;

  -- goose76
  SELECT id INTO v_d_goose FROM public.drivers
    WHERE first_name = 'Goose' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_goose IS NULL THEN
    v_d_goose := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_goose, 'Goose', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_goose, '76', true);
  END IF;

  -- john29
  SELECT id INTO v_d_john FROM public.drivers
    WHERE first_name = 'John' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_john IS NULL THEN
    v_d_john := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_john, 'John', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_john, '29', true);
  END IF;

  -- jordan23
  SELECT id INTO v_d_jordan FROM public.drivers
    WHERE first_name = 'Jordan' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_jordan IS NULL THEN
    v_d_jordan := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_jordan, 'Jordan', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_jordan, '23', true);
  END IF;

  -- madmike28 → Mad Mike Miller #28  (runs SP + LM)
  SELECT id INTO v_d_madmike FROM public.drivers
    WHERE first_name IN ('Mad Mike', 'Mad') AND last_name = 'Miller' LIMIT 1;
  IF v_d_madmike IS NULL THEN
    v_d_madmike := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, bio, is_active)
      VALUES (v_d_madmike, 'Mad Mike', 'Miller', 'IN', 'Race Director', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_madmike, '28', true);
  ELSE
    UPDATE public.drivers SET bio = 'Race Director' WHERE id = v_d_madmike AND (bio IS NULL OR bio = '');
  END IF;

  -- matthew51
  SELECT id INTO v_d_matthew FROM public.drivers
    WHERE first_name = 'Matthew' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_matthew IS NULL THEN
    v_d_matthew := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_matthew, 'Matthew', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_matthew, '51', true);
  END IF;

  -- maxzilla56
  SELECT id INTO v_d_maxzilla FROM public.drivers
    WHERE first_name = 'Maxzilla' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_maxzilla IS NULL THEN
    v_d_maxzilla := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_maxzilla, 'Maxzilla', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_maxzilla, '56', true);
  END IF;

  -- millerlite13 → Miller Lite #13
  SELECT id INTO v_d_miller FROM public.drivers
    WHERE (first_name = 'Miller' AND last_name = 'Lite')
       OR (first_name = 'Miller Lite' AND (last_name = '' OR last_name IS NULL))
    LIMIT 1;
  IF v_d_miller IS NULL THEN
    v_d_miller := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_miller, 'Miller', 'Lite', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_miller, '13', true);
  END IF;

  -- nolan7
  SELECT id INTO v_d_nolan FROM public.drivers
    WHERE first_name = 'Nolan' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_nolan IS NULL THEN
    v_d_nolan := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_nolan, 'Nolan', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_nolan, '7', true);
  END IF;

  -- ronnie09
  SELECT id INTO v_d_ronnie FROM public.drivers
    WHERE first_name = 'Ronnie' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_ronnie IS NULL THEN
    v_d_ronnie := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_ronnie, 'Ronnie', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_ronnie, '09', true);
  END IF;

  -- royce77
  SELECT id INTO v_d_royce FROM public.drivers
    WHERE first_name = 'Royce' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_royce IS NULL THEN
    v_d_royce := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_royce, 'Royce', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_royce, '77', true);
  END IF;

  -- shawn65
  SELECT id INTO v_d_shawn FROM public.drivers
    WHERE first_name = 'Shawn' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_shawn IS NULL THEN
    v_d_shawn := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_shawn, 'Shawn', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_shawn, '65', true);
  END IF;

  -- tdirt418 → T-Dirt #418
  SELECT id INTO v_d_tdirt FROM public.drivers
    WHERE first_name IN ('T-Dirt', 'T Dirt', 'TDirt') AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_tdirt IS NULL THEN
    v_d_tdirt := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_tdirt, 'T-Dirt', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_tdirt, '418', true);
  END IF;

  -- tonkatim61 → Tonka Tim #61
  SELECT id INTO v_d_tonka FROM public.drivers
    WHERE (first_name = 'Tonka' AND last_name = 'Tim')
       OR (first_name = 'Tonka Tim' AND (last_name = '' OR last_name IS NULL))
    LIMIT 1;
  IF v_d_tonka IS NULL THEN
    v_d_tonka := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_tonka, 'Tonka', 'Tim', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_tonka, '61', true);
  END IF;

  -- tony22
  SELECT id INTO v_d_tony FROM public.drivers
    WHERE first_name = 'Tony' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_tony IS NULL THEN
    v_d_tony := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_tony, 'Tony', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_tony, '22', true);
  END IF;

  -- zack30
  SELECT id INTO v_d_zack FROM public.drivers
    WHERE first_name = 'Zack' AND (last_name = '' OR last_name IS NULL) LIMIT 1;
  IF v_d_zack IS NULL THEN
    v_d_zack := gen_random_uuid();
    INSERT INTO public.drivers (id, first_name, last_name, state, is_active)
      VALUES (v_d_zack, 'Zack', '', 'IN', true);
    INSERT INTO public.cars (id, driver_id, number, is_active)
      VALUES (gen_random_uuid(), v_d_zack, '30', true);
  END IF;

  -- ══════════════════════════════════════════════════════════════════════════
  -- STEP 6 — Series + points program (SP only; LM does not run points)
  -- ══════════════════════════════════════════════════════════════════════════
  SELECT id INTO v_series_id FROM public.series
    WHERE tenant_id = v_tenant_id AND year = 2026 LIMIT 1;

  IF v_series_id IS NULL THEN
    v_series_id := gen_random_uuid();
    INSERT INTO public.series (id, tenant_id, name, year, description, is_active)
    VALUES (
      v_series_id, v_tenant_id,
      'YardKartz 2026 Season', 2026,
      '8 events (Round 4 is a double-header). 1 throwaway round per driver. Must complete race to earn points. Stock Predator class only.',
      true
    );
  ELSE
    UPDATE public.series SET
      name        = 'YardKartz 2026 Season',
      description = '8 events (Round 4 is a double-header). 1 throwaway round per driver. Must complete race to earn points. Stock Predator class only.',
      is_active   = true
    WHERE id = v_series_id;
  END IF;

  -- Stock Predator points program
  SELECT id INTO v_pp_sp FROM public.points_programs
    WHERE series_id = v_series_id AND class_id = v_class_sp LIMIT 1;

  IF v_pp_sp IS NULL THEN
    INSERT INTO public.points_programs (id, series_id, class_id, name, points_structure)
    VALUES (gen_random_uuid(), v_series_id, v_class_sp, 'Stock Predator Points 2026', v_pts);
  ELSE
    UPDATE public.points_programs SET
      name             = 'Stock Predator Points 2026',
      points_structure = v_pts
    WHERE id = v_pp_sp;
  END IF;

  -- ══════════════════════════════════════════════════════════════════════════
  -- STEP 7 — Events: upsert by (tenant_id, date, type)
  -- All times are CDT (UTC-5). notes left NULL so race night can use it.
  -- ══════════════════════════════════════════════════════════════════════════

  -- Round 1 — May 16, completed
  SELECT id INTO v_ev_1 FROM public.events
    WHERE tenant_id = v_tenant_id
      AND event_date::date = '2026-05-16'
      AND event_type = 'points_race'
    LIMIT 1;
  IF v_ev_1 IS NULL THEN
    v_ev_1 := gen_random_uuid();
    INSERT INTO public.events
      (id, tenant_id, name, description, event_type, status,
       event_date, doors_open, race_start, entry_fee, spectator_fee, is_public)
    VALUES
      (v_ev_1, v_tenant_id, 'Round 1', '2026 season opener. Pit pass $20.',
       'points_race', 'completed',
       '2026-05-16 18:00:00-05', '2026-05-16 16:00:00-05', '2026-05-16 18:00:00-05',
       30, 10, true);
  ELSE
    UPDATE public.events SET
      name = 'Round 1', status = 'completed', entry_fee = 30, spectator_fee = 10,
      description = '2026 season opener. Pit pass $20.', is_public = true
    WHERE id = v_ev_1;
  END IF;

  -- Round 2 — Jun 6, open (registration open)
  SELECT id INTO v_ev_2 FROM public.events
    WHERE tenant_id = v_tenant_id
      AND event_date::date = '2026-06-06'
      AND event_type = 'points_race'
    LIMIT 1;
  IF v_ev_2 IS NULL THEN
    v_ev_2 := gen_random_uuid();
    INSERT INTO public.events
      (id, tenant_id, name, description, event_type, status,
       event_date, doors_open, race_start, entry_fee, spectator_fee, is_public)
    VALUES
      (v_ev_2, v_tenant_id, 'Round 2', 'Championship round 2. Pit pass $20.',
       'points_race', 'open',
       '2026-06-06 18:00:00-05', '2026-06-06 16:00:00-05', '2026-06-06 18:00:00-05',
       30, 10, true);
  ELSE
    UPDATE public.events SET
      name = 'Round 2', status = 'open', entry_fee = 30, spectator_fee = 10,
      description = 'Championship round 2. Pit pass $20.', is_public = true
    WHERE id = v_ev_2;
  END IF;

  -- Round 3 — Jul 18, published
  SELECT id INTO v_ev_3 FROM public.events
    WHERE tenant_id = v_tenant_id
      AND event_date::date = '2026-07-18'
      AND event_type = 'points_race'
    LIMIT 1;
  IF v_ev_3 IS NULL THEN
    v_ev_3 := gen_random_uuid();
    INSERT INTO public.events
      (id, tenant_id, name, description, event_type, status,
       event_date, doors_open, race_start, entry_fee, spectator_fee, is_public)
    VALUES
      (v_ev_3, v_tenant_id, 'Round 3', 'Championship round 3. Pit pass $20.',
       'points_race', 'published',
       '2026-07-18 18:00:00-05', '2026-07-18 16:00:00-05', '2026-07-18 18:00:00-05',
       30, 10, true);
  ELSE
    UPDATE public.events SET
      name = 'Round 3', status = 'published', entry_fee = 30, spectator_fee = 10,
      description = 'Championship round 3. Pit pass $20.', is_public = true
    WHERE id = v_ev_3;
  END IF;

  -- Round 4 Race 1 — Aug 15, published  (earlier event by race_start)
  SELECT id INTO v_ev_4a FROM public.events
    WHERE tenant_id = v_tenant_id
      AND event_date::date = '2026-08-15'
      AND event_type = 'points_race'
    ORDER BY COALESCE(race_start, event_date) ASC
    LIMIT 1;
  IF v_ev_4a IS NULL THEN
    v_ev_4a := gen_random_uuid();
    INSERT INTO public.events
      (id, tenant_id, name, description, event_type, status,
       event_date, doors_open, race_start, entry_fee, spectator_fee, is_public)
    VALUES
      (v_ev_4a, v_tenant_id, 'Round 4 — Race 1',
       'Double-header night — Race 1 of 2. Both count toward season points. Pit pass $20.',
       'points_race', 'published',
       '2026-08-15 17:00:00-05', '2026-08-15 15:00:00-05', '2026-08-15 17:00:00-05',
       30, 10, true);
  ELSE
    UPDATE public.events SET
      name = 'Round 4 — Race 1', status = 'published', entry_fee = 30, spectator_fee = 10,
      description = 'Double-header night — Race 1 of 2. Both count toward season points. Pit pass $20.',
      is_public = true
    WHERE id = v_ev_4a;
  END IF;

  -- Round 4 Race 2 — Aug 15, published  (later event, excludes v_ev_4a)
  SELECT id INTO v_ev_4b FROM public.events
    WHERE tenant_id = v_tenant_id
      AND event_date::date = '2026-08-15'
      AND event_type = 'points_race'
      AND id <> v_ev_4a
    ORDER BY COALESCE(race_start, event_date) ASC
    LIMIT 1;
  IF v_ev_4b IS NULL THEN
    v_ev_4b := gen_random_uuid();
    INSERT INTO public.events
      (id, tenant_id, name, description, event_type, status,
       event_date, doors_open, race_start, entry_fee, spectator_fee, is_public)
    VALUES
      (v_ev_4b, v_tenant_id, 'Round 4 — Race 2',
       'Double-header night — Race 2 of 2. Both count toward season points. Pit pass $20.',
       'points_race', 'published',
       '2026-08-15 20:30:00-05', '2026-08-15 15:00:00-05', '2026-08-15 20:30:00-05',
       30, 10, true);
  ELSE
    UPDATE public.events SET
      name = 'Round 4 — Race 2', status = 'published', entry_fee = 30, spectator_fee = 10,
      description = 'Double-header night — Race 2 of 2. Both count toward season points. Pit pass $20.',
      is_public = true
    WHERE id = v_ev_4b;
  END IF;

  -- Round 5 — Sep 12, published
  SELECT id INTO v_ev_5 FROM public.events
    WHERE tenant_id = v_tenant_id
      AND event_date::date = '2026-09-12'
      AND event_type = 'points_race'
    LIMIT 1;
  IF v_ev_5 IS NULL THEN
    v_ev_5 := gen_random_uuid();
    INSERT INTO public.events
      (id, tenant_id, name, description, event_type, status,
       event_date, doors_open, race_start, entry_fee, spectator_fee, is_public)
    VALUES
      (v_ev_5, v_tenant_id, 'Round 5', 'Championship round 5. Pit pass $20.',
       'points_race', 'published',
       '2026-09-12 18:00:00-05', '2026-09-12 16:00:00-05', '2026-09-12 18:00:00-05',
       30, 10, true);
  ELSE
    UPDATE public.events SET
      name = 'Round 5', status = 'published', entry_fee = 30, spectator_fee = 10,
      description = 'Championship round 5. Pit pass $20.', is_public = true
    WHERE id = v_ev_5;
  END IF;

  -- Round 6 — Oct 10, published
  SELECT id INTO v_ev_6 FROM public.events
    WHERE tenant_id = v_tenant_id
      AND event_date::date = '2026-10-10'
      AND event_type = 'points_race'
    LIMIT 1;
  IF v_ev_6 IS NULL THEN
    v_ev_6 := gen_random_uuid();
    INSERT INTO public.events
      (id, tenant_id, name, description, event_type, status,
       event_date, doors_open, race_start, entry_fee, spectator_fee, is_public)
    VALUES
      (v_ev_6, v_tenant_id, 'Round 6', 'Championship round 6. Pit pass $20.',
       'points_race', 'published',
       '2026-10-10 18:00:00-05', '2026-10-10 16:00:00-05', '2026-10-10 18:00:00-05',
       30, 10, true);
  ELSE
    UPDATE public.events SET
      name = 'Round 6', status = 'published', entry_fee = 30, spectator_fee = 10,
      description = 'Championship round 6. Pit pass $20.', is_public = true
    WHERE id = v_ev_6;
  END IF;

  -- Round 7 — Oct 31, published (weather permitting)
  SELECT id INTO v_ev_7 FROM public.events
    WHERE tenant_id = v_tenant_id
      AND event_date::date = '2026-10-31'
      AND event_type = 'points_race'
    LIMIT 1;
  IF v_ev_7 IS NULL THEN
    v_ev_7 := gen_random_uuid();
    INSERT INTO public.events
      (id, tenant_id, name, description, event_type, status,
       event_date, doors_open, race_start, entry_fee, spectator_fee, is_public)
    VALUES
      (v_ev_7, v_tenant_id,
       'Round 7 (Weather Permitting)',
       'Season finale — weather permitting. Check social media for updates. Pit pass $20.',
       'points_race', 'published',
       '2026-10-31 17:00:00-05', '2026-10-31 15:00:00-05', '2026-10-31 17:00:00-05',
       30, 10, true);
  ELSE
    UPDATE public.events SET
      name = 'Round 7 (Weather Permitting)', status = 'published',
      entry_fee = 30, spectator_fee = 10,
      description = 'Season finale — weather permitting. Check social media for updates. Pit pass $20.',
      is_public = true
    WHERE id = v_ev_7;
  END IF;

  -- ══════════════════════════════════════════════════════════════════════════
  -- STEP 8 — Event classes: ensure SP + LM exist for every event
  -- Insert missing pairs; update fees on existing ones.
  -- laps = 20 (feature laps). Heat/B-Main laps set during race night.
  -- ══════════════════════════════════════════════════════════════════════════
  INSERT INTO public.event_classes
    (id, event_id, class_id, billing_type, entry_fee, max_entries, purse, laps, session_minutes)
  SELECT
    gen_random_uuid(), ev.eid, cls.cid, 'per_entry', 30, NULL, NULL, 20, NULL
  FROM
    (VALUES (v_ev_1),(v_ev_2),(v_ev_3),(v_ev_4a),(v_ev_4b),(v_ev_5),(v_ev_6),(v_ev_7)) AS ev(eid)
    CROSS JOIN (VALUES (v_class_sp),(v_class_lm)) AS cls(cid)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.event_classes ec
    WHERE ec.event_id = ev.eid AND ec.class_id = cls.cid
  );

  -- Sync fees on any already-existing event_class rows
  UPDATE public.event_classes SET entry_fee = 30, laps = 20, billing_type = 'per_entry'
  WHERE event_id IN (v_ev_1,v_ev_2,v_ev_3,v_ev_4a,v_ev_4b,v_ev_5,v_ev_6,v_ev_7)
    AND class_id IN (v_class_sp, v_class_lm);

  -- ══════════════════════════════════════════════════════════════════════════
  -- STEP 9 — Entries for Round 2 (Jun 6) — all 23 drivers in Stock Predator
  -- ══════════════════════════════════════════════════════════════════════════
  SELECT id INTO v_ec_sp_r2 FROM public.event_classes
    WHERE event_id = v_ev_2 AND class_id = v_class_sp LIMIT 1;

  -- Insert one entry per driver; skip any that already exist.
  -- DISTINCT ON (d.id) handles drivers with multiple cars (picks earliest car).
  INSERT INTO public.entries
    (id, event_id, event_class_id, driver_id, car_id, status, car_number, waiver_signed)
  SELECT DISTINCT ON (d.id)
    gen_random_uuid(),
    v_ev_2,
    v_ec_sp_r2,
    d.id,
    c.id,
    'pending',
    c.number,
    false
  FROM public.drivers d
  LEFT JOIN public.cars c ON c.driver_id = d.id AND c.is_active = true
  WHERE d.id = ANY(ARRAY[
    v_d_arthur, v_d_bowen,    v_d_biscuit,  v_d_cole96,   v_d_colev,
    v_d_connerz, v_d_garyeast, v_d_eric,    v_d_goose,    v_d_john,
    v_d_jordan,  v_d_madmike,  v_d_matthew, v_d_maxzilla, v_d_miller,
    v_d_nolan,   v_d_ronnie,   v_d_royce,   v_d_shawn,    v_d_tdirt,
    v_d_tonka,   v_d_tony,     v_d_zack
  ]::uuid[])
  AND NOT EXISTS (
    SELECT 1 FROM public.entries e
    WHERE e.event_id = v_ev_2 AND e.event_class_id = v_ec_sp_r2 AND e.driver_id = d.id
  )
  ORDER BY d.id, c.created_at;

  -- ══════════════════════════════════════════════════════════════════════════
  -- Done
  -- ══════════════════════════════════════════════════════════════════════════
  RAISE NOTICE 'Migration 002 complete.';
  RAISE NOTICE '  Tenant ID:              %', v_tenant_id;
  RAISE NOTICE '  Stock Predator class:   %', v_class_sp;
  RAISE NOTICE '  Limited Modified class: %', v_class_lm;
  RAISE NOTICE '  Round 2 event ID:       %', v_ev_2;
  RAISE NOTICE '  Round 2 SP ec ID:       %', v_ec_sp_r2;

END;
$$;

SET session_replication_role = DEFAULT;

-- ──────────────────────────────────────────────────────────────────────────────
-- VERIFICATION QUERIES (run these after applying the migration)
-- ──────────────────────────────────────────────────────────────────────────────

-- 1. Tenant
-- SELECT id, name, slug, city, state, track_type, surface
-- FROM public.tenants WHERE slug = 'the-handle';

-- 2. Tenant config
-- SELECT config FROM public.tenant_config
-- WHERE tenant_id = (SELECT id FROM public.tenants WHERE slug = 'the-handle');

-- 3. Classes
-- SELECT name, min_weight, sort_order, status FROM public.classes
-- WHERE tenant_id = (SELECT id FROM public.tenants WHERE slug = 'the-handle')
-- ORDER BY sort_order;

-- 4. Drivers + car numbers (should be 23 rows)
-- SELECT d.first_name, d.last_name, c.number AS kart
-- FROM public.drivers d
-- JOIN public.cars c ON c.driver_id = d.id
-- WHERE d.id IN (
--   SELECT DISTINCT e.driver_id FROM public.entries e
--   JOIN public.event_classes ec ON ec.id = e.event_class_id
--   JOIN public.events ev ON ev.id = ec.event_id
--   WHERE ev.tenant_id = (SELECT id FROM public.tenants WHERE slug = 'the-handle')
-- )
-- ORDER BY c.number::int;

-- 5. Events (should be 8 rows)
-- SELECT name, event_date::date, status, entry_fee, spectator_fee FROM public.events
-- WHERE tenant_id = (SELECT id FROM public.tenants WHERE slug = 'the-handle')
-- ORDER BY event_date;

-- 6. Points program
-- SELECT pp.name, pp.points_structure FROM public.points_programs pp
-- JOIN public.series s ON s.id = pp.series_id
-- WHERE s.tenant_id = (SELECT id FROM public.tenants WHERE slug = 'the-handle')
--   AND s.year = 2026;

-- 7. Round 2 entries (should be 23 rows)
-- SELECT d.first_name, d.last_name, e.car_number, e.status
-- FROM public.entries e
-- JOIN public.drivers d ON d.id = e.driver_id
-- JOIN public.event_classes ec ON ec.id = e.event_class_id
-- JOIN public.events ev ON ev.id = ec.event_id
-- WHERE ev.tenant_id = (SELECT id FROM public.tenants WHERE slug = 'the-handle')
--   AND ev.event_date::date = '2026-06-06'
-- ORDER BY e.car_number;
