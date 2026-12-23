-- ============================================================================
-- Vale Cuatro — Chat Global, Ranking, Estadísticas de Perfil, Cobro y Soporte
-- ============================================================================

-- 1. Chat Global en vivo
CREATE TABLE IF NOT EXISTS public.global_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_global_chat_created
  ON public.global_chat_messages(created_at DESC);

ALTER TABLE public.global_chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Chat global visible para autenticados" ON public.global_chat_messages;
CREATE POLICY "Chat global visible para autenticados"
  ON public.global_chat_messages FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Usuarios autenticados pueden enviar mensajes al chat" ON public.global_chat_messages;
CREATE POLICY "Usuarios autenticados pueden enviar mensajes al chat"
  ON public.global_chat_messages FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'global_chat_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.global_chat_messages;
  END IF;
END $$;

-- 2. Métodos de Cobro guardados en profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS default_cbu_cvu text,
  ADD COLUMN IF NOT EXISTS default_alias text;

-- 3. Tickets de Soporte
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject text NOT NULL CHECK (char_length(trim(subject)) BETWEEN 2 AND 120),
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 5 AND 2000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  admin_reply text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_user
  ON public.support_tickets(user_id, created_at DESC);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuarios ven sus tickets y admins ven todos" ON public.support_tickets;
CREATE POLICY "Usuarios ven sus tickets y admins ven todos"
  ON public.support_tickets FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id OR private.is_admin());

DROP POLICY IF EXISTS "Usuarios pueden crear sus propios tickets" ON public.support_tickets;
CREATE POLICY "Usuarios pueden crear sus propios tickets"
  ON public.support_tickets FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id AND status = 'open');

DROP POLICY IF EXISTS "Solo admins actualizan tickets" ON public.support_tickets;
CREATE POLICY "Solo admins actualizan tickets"
  ON public.support_tickets FOR UPDATE
  TO authenticated
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

-- 4. RPC: Ranking de mejores jugadores
CREATE OR REPLACE FUNCTION public.get_leaderboard()
RETURNS TABLE (
  user_id uuid,
  display_name text,
  city text,
  matches_played bigint,
  wins bigint,
  total_won_ars numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH player_stats AS (
    SELECT
      mp.user_id,
      count(*) FILTER (WHERE m.status IN ('finished', 'completed')) AS matches_played,
      count(*) FILTER (
        WHERE m.status IN ('finished', 'completed')
          AND (
            (m.mode = 'gallo' AND m.winner_team = mp.user_id::text)
            OR (m.mode <> 'gallo' AND m.winner_team = mp.team)
          )
      ) AS wins
    FROM public.match_players mp
    JOIN public.matches m ON m.id = mp.match_id
    WHERE mp.user_id IS NOT NULL
    GROUP BY mp.user_id
  )
  SELECT
    p.id AS user_id,
    p.display_name,
    p.city,
    COALESCE(ps.matches_played, 0) AS matches_played,
    COALESCE(ps.wins, 0) AS wins,
    COALESCE(w.total_won_ars, 0) AS total_won_ars
  FROM public.profiles p
  LEFT JOIN player_stats ps ON ps.user_id = p.id
  LEFT JOIN public.wallets w ON w.user_id = p.id
  ORDER BY COALESCE(ps.wins, 0) DESC, COALESCE(w.total_won_ars, 0) DESC, p.created_at ASC
  LIMIT 30;
$$;

REVOKE ALL ON FUNCTION public.get_leaderboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_leaderboard() TO authenticated;

-- 5. RPC: Estadísticas e historial de partidas del usuario actual
CREATE OR REPLACE FUNCTION public.get_my_profile_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_played int := 0;
  v_wins int := 0;
  v_total_won numeric(12,2) := 0;
  v_recent jsonb := '[]'::jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado.';
  END IF;

  SELECT
    count(*) FILTER (WHERE m.status IN ('finished', 'completed')),
    count(*) FILTER (
      WHERE m.status IN ('finished', 'completed')
        AND (
          (m.mode = 'gallo' AND m.winner_team = mp.user_id::text)
          OR (m.mode <> 'gallo' AND m.winner_team = mp.team)
        )
    )
  INTO v_played, v_wins
  FROM public.match_players mp
  JOIN public.matches m ON m.id = mp.match_id
  WHERE mp.user_id = v_uid;

  SELECT COALESCE(total_won_ars, 0) INTO v_total_won
  FROM public.wallets
  WHERE user_id = v_uid;

  SELECT COALESCE(
    jsonb_agg(row_to_json(t) ORDER BY t.created_at DESC),
    '[]'::jsonb
  )
  INTO v_recent
  FROM (
    SELECT
      m.id,
      m.mode,
      m.buy_in_ars,
      m.status,
      m.winner_team,
      mp.team AS my_team,
      (
        m.status IN ('finished', 'completed')
        AND (
          (m.mode = 'gallo' AND m.winner_team = mp.user_id::text)
          OR (m.mode <> 'gallo' AND m.winner_team = mp.team)
        )
      ) AS won,
      m.created_at,
      m.finished_at
    FROM public.match_players mp
    JOIN public.matches m ON m.id = mp.match_id
    WHERE mp.user_id = v_uid
    ORDER BY m.created_at DESC
    LIMIT 15
  ) t;

  RETURN jsonb_build_object(
    'matches_played', COALESCE(v_played, 0),
    'wins', COALESCE(v_wins, 0),
    'losses', GREATEST(0, COALESCE(v_played, 0) - COALESCE(v_wins, 0)),
    'win_rate', CASE WHEN COALESCE(v_played, 0) > 0 THEN round((v_wins::numeric / v_played::numeric) * 100, 1) ELSE 0 END,
    'total_won_ars', COALESCE(v_total_won, 0),
    'recent_matches', v_recent
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_profile_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_profile_stats() TO authenticated;
