-- ============================================================
-- Migration 001: The Handle (YardKartz) — Turn4 first tenant
-- Run against Turn4's Supabase project (NOT their old project)
-- ============================================================

-- Create tenant_config table (not in base schema)
CREATE TABLE IF NOT EXISTS public.tenant_config (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid        NOT NULL UNIQUE REFERENCES public.tenants(id) ON DELETE CASCADE,
  config      jsonb       NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Bypass RLS for seeding (does not disable FK triggers on newer PG — order still matters)
SET session_replication_role = replica;

DO $$
DECLARE
  -- Tenant
  v_tenant_id  uuid := gen_random_uuid();

  -- Classes
  v_class_sp   uuid := gen_random_uuid();  -- Stock Predator
  v_class_lm   uuid := gen_random_uuid();  -- Limited Modified

  -- Series & points programs
  v_series_id  uuid := gen_random_uuid();
  v_pp_sp      uuid := gen_random_uuid();
  v_pp_lm      uuid := gen_random_uuid();

  -- Events (8 rounds, Aug 15 is a double-header)
  v_ev_1       uuid := gen_random_uuid();
  v_ev_2       uuid := gen_random_uuid();
  v_ev_3       uuid := gen_random_uuid();
  v_ev_4a      uuid := gen_random_uuid();
  v_ev_4b      uuid := gen_random_uuid();
  v_ev_6       uuid := gen_random_uuid();
  v_ev_7       uuid := gen_random_uuid();
  v_ev_8       uuid := gen_random_uuid();

  -- Drivers (23)
  v_d_arthur   uuid := gen_random_uuid();
  v_d_bowen    uuid := gen_random_uuid();
  v_d_biscuit  uuid := gen_random_uuid();
  v_d_cole96   uuid := gen_random_uuid();
  v_d_colev    uuid := gen_random_uuid();
  v_d_connerz  uuid := gen_random_uuid();
  v_d_garyeast uuid := gen_random_uuid();
  v_d_eric     uuid := gen_random_uuid();
  v_d_goose    uuid := gen_random_uuid();
  v_d_john     uuid := gen_random_uuid();
  v_d_jordan   uuid := gen_random_uuid();
  v_d_madmike  uuid := gen_random_uuid();
  v_d_matthew  uuid := gen_random_uuid();
  v_d_maxzilla uuid := gen_random_uuid();
  v_d_miller   uuid := gen_random_uuid();
  v_d_nolan    uuid := gen_random_uuid();
  v_d_ronnie   uuid := gen_random_uuid();
  v_d_royce    uuid := gen_random_uuid();
  v_d_shawn    uuid := gen_random_uuid();
  v_d_tdirt    uuid := gen_random_uuid();
  v_d_tonka    uuid := gen_random_uuid();
  v_d_tony     uuid := gen_random_uuid();
  v_d_zack     uuid := gen_random_uuid();

  -- Points structure (Feature: pos 1→35, 2→32, ... 20→1)
  v_pts jsonb := '{
    "1":35,"2":32,"3":29,"4":26,"5":23,"6":20,
    "7":18,"8":16,"9":14,"10":12,"11":10,"12":9,
    "13":8,"14":7,"15":6,"16":5,"17":4,"18":3,
    "19":2,"20":1
  }';

BEGIN

  -- ─── Tenant ───────────────────────────────────────────────────────────────
  INSERT INTO public.tenants (
    id, name, slug, track_type, surface, shape,
    city, state, country, timezone,
    logo_url, banner_url, website, phone, email,
    description, is_active
  ) VALUES (
    v_tenant_id,
    'YardKartz — The Handle',
    'the-handle',
    'go_kart',
    'dirt',
    'oval',
    'Westville',
    'IN',
    'US',
    'America/Chicago',
    NULL, NULL, NULL, NULL, NULL,
    '1/8 mile dirt oval go-kart track in Westville, Indiana. Race Director: Mad Mike Miller.',
    true
  );

  -- ─── Classes ──────────────────────────────────────────────────────────────
  INSERT INTO public.classes (
    id, tenant_id, name, description, kart_type,
    min_weight, max_weight, min_age, max_age,
    status, sort_order
  ) VALUES
    (
      v_class_sp, v_tenant_id,
      'Stock Predator',
      '212cc Predator engine only. Minimum weight 350 lbs with driver. Stock class, tight rules.',
      NULL, 350, NULL, NULL, NULL,
      'active', 1
    ),
    (
      v_class_lm, v_tenant_id,
      'Limited Modified',
      'Open engine rules. No minimum weight. Spec tires required.',
      NULL, NULL, NULL, NULL, NULL,
      'active', 2
    );

  -- ─── Tenant Config ────────────────────────────────────────────────────────
  INSERT INTO public.tenant_config (tenant_id, config) VALUES (
    v_tenant_id,
    jsonb_build_object(
      'primary_color',     '#F26419',
      'secondary_color',   '#0f0f0f',
      'track_nickname',    'The Handle',
      'race_director',     'Mad Mike Miller',
      'race_format',       'heat_bmain_feature',
      'points_enabled',    true,
      'financials_enabled', true,
      'active_class_ids',  jsonb_build_array(v_class_sp::text, v_class_lm::text),
      'throwaway_rounds',  1,
      'track_length_desc', '1/8 mile',
      'tenant_slug',       'the-handle'
    )
  );

  -- ─── Drivers ──────────────────────────────────────────────────────────────
  -- Parsed from filename pattern: name + number (trailing digits = car #)
  INSERT INTO public.drivers (
    id, profile_id, first_name, last_name,
    hometown, state, birthdate, license_number,
    photo_url, bio, is_active
  ) VALUES
    (v_d_arthur,   NULL, 'Arthur',     '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_bowen,    NULL, 'Bowen',      '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_biscuit,  NULL, 'Biscuit',    '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_cole96,   NULL, 'Cole',       '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_colev,    NULL, 'Cole',       'V',      NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_connerz,  NULL, 'Conner',     'Z',      NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_garyeast, NULL, 'Gary',       'East',   NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_eric,     NULL, 'Eric',       '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_goose,    NULL, 'Goose',      '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_john,     NULL, 'John',       '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_jordan,   NULL, 'Jordan',     '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_madmike,  NULL, 'Mad Mike',   'Miller', NULL, 'IN', NULL, NULL, NULL, 'Race Director', true),
    (v_d_matthew,  NULL, 'Matthew',    '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_maxzilla, NULL, 'Maxzilla',   '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_miller,   NULL, 'Miller',     'Lite',   NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_nolan,    NULL, 'Nolan',      '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_ronnie,   NULL, 'Ronnie',     '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_royce,    NULL, 'Royce',      '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_shawn,    NULL, 'Shawn',      '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_tdirt,    NULL, 'T-Dirt',     '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_tonka,    NULL, 'Tonka',      'Tim',    NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_tony,     NULL, 'Tony',       '',       NULL, 'IN', NULL, NULL, NULL, NULL, true),
    (v_d_zack,     NULL, 'Zack',       '',       NULL, 'IN', NULL, NULL, NULL, NULL, true);

  -- ─── Cars ─────────────────────────────────────────────────────────────────
  -- One car per driver. make/model unknown — to be filled in by promoter.
  INSERT INTO public.cars (
    id, driver_id, number, make, model, year, color, notes, is_active
  ) VALUES
    (gen_random_uuid(), v_d_arthur,   '3',   NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_bowen,    '19',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_biscuit,  '54',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_cole96,   '96',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_colev,    '25',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_connerz,  '72',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_garyeast, '88',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_eric,     '11',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_goose,    '76',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_john,     '29',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_jordan,   '23',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_madmike,  '28',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_matthew,  '51',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_maxzilla, '56',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_miller,   '13',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_nolan,    '7',   NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_ronnie,   '09',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_royce,    '77',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_shawn,    '65',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_tdirt,    '418', NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_tonka,    '61',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_tony,     '22',  NULL, NULL, NULL, NULL, NULL, true),
    (gen_random_uuid(), v_d_zack,     '30',  NULL, NULL, NULL, NULL, NULL, true);

  -- ─── Series & Points Programs ─────────────────────────────────────────────
  INSERT INTO public.series (
    id, tenant_id, name, year, description, is_active
  ) VALUES (
    v_series_id, v_tenant_id,
    'YardKartz 2026 Season',
    2026,
    '8-round championship. 1 throwaway round per driver. Must complete race to earn points.',
    true
  );

  INSERT INTO public.points_programs (
    id, series_id, class_id, name, points_structure
  ) VALUES
    (v_pp_sp, v_series_id, v_class_sp, 'Stock Predator Points 2026', v_pts),
    (v_pp_lm, v_series_id, v_class_lm, 'Limited Modified Points 2026', v_pts);

  -- ─── Events (8 rounds) ────────────────────────────────────────────────────
  -- Round 4 (Aug 15) is a double-header — two separate point events same night.
  INSERT INTO public.events (
    id, tenant_id, name, description, event_type, session_type,
    status, event_date, doors_open, race_start,
    registration_opens, registration_closes,
    max_entries, entry_fee, spectator_fee,
    surface_condition, is_public, flyer_url, notes
  ) VALUES
    (
      v_ev_1, v_tenant_id,
      'Round 1 — YardKartz Race Night',
      '2026 season opener',
      'points_race', NULL,
      'published', '2026-05-16',
      '2026-05-16 16:00:00-05',
      '2026-05-16 18:00:00-05',
      NULL, NULL, NULL, NULL, NULL,
      NULL, true, NULL, NULL
    ),
    (
      v_ev_2, v_tenant_id,
      'Round 2 — YardKartz Race Night',
      '2026 championship round 2',
      'points_race', NULL,
      'published', '2026-06-06',
      '2026-06-06 16:00:00-05',
      '2026-06-06 18:00:00-05',
      NULL, NULL, NULL, NULL, NULL,
      NULL, true, NULL, NULL
    ),
    (
      v_ev_3, v_tenant_id,
      'Round 3 — YardKartz Race Night',
      '2026 championship round 3',
      'points_race', NULL,
      'published', '2026-07-18',
      '2026-07-18 16:00:00-05',
      '2026-07-18 18:00:00-05',
      NULL, NULL, NULL, NULL, NULL,
      NULL, true, NULL, NULL
    ),
    -- Aug 15 double-header: two rounds count toward season points
    (
      v_ev_4a, v_tenant_id,
      'Round 4 — YardKartz Double Header (Race 1)',
      'Double header night — race 1 of 2',
      'points_race', NULL,
      'published', '2026-08-15',
      '2026-08-15 15:00:00-05',
      '2026-08-15 17:00:00-05',
      NULL, NULL, NULL, NULL, NULL,
      NULL, true, NULL, NULL
    ),
    (
      v_ev_4b, v_tenant_id,
      'Round 5 — YardKartz Double Header (Race 2)',
      'Double header night — race 2 of 2',
      'points_race', NULL,
      'published', '2026-08-15',
      '2026-08-15 19:00:00-05',
      '2026-08-15 20:30:00-05',
      NULL, NULL, NULL, NULL, NULL,
      NULL, true, NULL, NULL
    ),
    (
      v_ev_6, v_tenant_id,
      'Round 6 — YardKartz Race Night',
      '2026 championship round 6',
      'points_race', NULL,
      'published', '2026-09-12',
      '2026-09-12 16:00:00-05',
      '2026-09-12 18:00:00-05',
      NULL, NULL, NULL, NULL, NULL,
      NULL, true, NULL, NULL
    ),
    (
      v_ev_7, v_tenant_id,
      'Round 7 — YardKartz Race Night',
      '2026 championship round 7',
      'points_race', NULL,
      'published', '2026-10-10',
      '2026-10-10 16:00:00-05',
      '2026-10-10 18:00:00-05',
      NULL, NULL, NULL, NULL, NULL,
      NULL, true, NULL, NULL
    ),
    (
      v_ev_8, v_tenant_id,
      'Round 8 — YardKartz Season Finale',
      '2026 championship finale — weather permitting',
      'points_race', NULL,
      'published', '2026-10-31',
      '2026-10-31 15:00:00-05',
      '2026-10-31 17:00:00-05',
      NULL, NULL, NULL, NULL, NULL,
      NULL, true, NULL, 'Weather permitting. Check social media for cancellation.'
    );

  -- ─── Event Classes ────────────────────────────────────────────────────────
  -- Each event has both SP and LM. Fees/purse to be configured by promoter.
  INSERT INTO public.event_classes (
    id, event_id, class_id, billing_type,
    entry_fee, max_entries, purse, laps, session_minutes
  )
  SELECT
    gen_random_uuid(),
    ev.id,
    cls.id,
    'per_entry',
    NULL, NULL, NULL, 20, NULL
  FROM (VALUES
    (v_ev_1), (v_ev_2), (v_ev_3),
    (v_ev_4a), (v_ev_4b),
    (v_ev_6), (v_ev_7), (v_ev_8)
  ) AS ev(id)
  CROSS JOIN (VALUES (v_class_sp), (v_class_lm)) AS cls(id);

END;
$$;

SET session_replication_role = DEFAULT;

-- ─── Verification ─────────────────────────────────────────────────────────
-- Run these selects to confirm the migration worked:
--
-- SELECT id, name, slug, city, state FROM tenants WHERE slug = 'the-handle';
-- SELECT name, min_weight, sort_order FROM classes WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'the-handle');
-- SELECT first_name, last_name FROM drivers ORDER BY first_name;
-- SELECT name, event_date, status FROM events WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'the-handle') ORDER BY event_date;
-- SELECT config FROM tenant_config WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'the-handle');
