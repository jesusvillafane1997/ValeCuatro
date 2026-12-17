-- ============================================================================
-- Vale Cuatro — Mesas Públicas/Privadas, 2v2, Pozos cada $500 ARS y Fixes
-- ============================================================================

-- 1. Ampliar modos de juego ('1v1', '2v2', '3v3', 'gallo') y pozos flexibles
ALTER TABLE public.matches DROP CONSTRAINT IF EXISTS matches_mode_check;
ALTER TABLE public.matches
  ADD CONSTRAINT matches_mode_check
  CHECK (mode IN ('1v1', '2v2', '3v3', 'gallo'));

ALTER TABLE public.matches DROP CONSTRAINT IF EXISTS matches_pool_tier_check;

ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS is_private boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS room_code text UNIQUE,
  ADD COLUMN IF NOT EXISTS max_seats int NOT NULL DEFAULT 2;

CREATE INDEX IF NOT EXISTS idx_matches_open_lobby
  ON public.matches(status, is_private, created_at DESC);

ALTER TABLE public.match_queues DROP CONSTRAINT IF EXISTS match_queues_mode_check;
ALTER TABLE public.match_queues
  ADD CONSTRAINT match_queues_mode_check
  CHECK (mode IN ('1v1', '2v2', '3v3', 'gallo'));

ALTER TABLE public.match_queues DROP CONSTRAINT IF EXISTS match_queues_buy_in_tier_check;

-- Permitir depósitos de cualquier monto positivo (múltiplos de $500 o personalizado)
ALTER TABLE public.transfer_requests DROP CONSTRAINT IF EXISTS transfer_requests_amount_ars_check;
ALTER TABLE public.transfer_requests
  ADD CONSTRAINT transfer_requests_amount_ars_check
  CHECK (amount_ars > 0);

ALTER TABLE public.transfer_requests DROP CONSTRAINT IF EXISTS transfer_requests_pool_tier_check;

ALTER TABLE public.transfer_requests DROP CONSTRAINT IF EXISTS transfer_requests_game_mode_check;
ALTER TABLE public.transfer_requests
  ADD CONSTRAINT transfer_requests_game_mode_check
  CHECK (game_mode IN ('1v1', '2v2', '3v3', 'gallo'));

-- 2. RLS en matches: ocultar salas privadas a no-participantes
DROP POLICY IF EXISTS "Mesas visibles para usuarios autenticados" ON public.matches;
CREATE POLICY "Mesas visibles para usuarios autenticados"
  ON public.matches FOR SELECT
  TO authenticated
  USING (
    is_private = false
    OR created_by = (SELECT auth.uid())
    OR private.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.match_players mp
      WHERE mp.match_id = matches.id AND mp.user_id = (SELECT auth.uid())
    )
  );

-- 3. Fix approve_transfer_request: acreditar saldo disponible (balance_ars)
--    para que el jugador pueda crear o unirse a cualquier mesa 1v1/2v2/privada
CREATE OR REPLACE FUNCTION public.approve_transfer_request(p_request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_req public.transfer_requests%ROWTYPE;
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Acceso denegado: solo operadores administradores pueden aprobar transferencias.';
  END IF;

  SELECT * INTO v_req
  FROM public.transfer_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Solicitud no encontrada.';
  END IF;

  IF v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'La solicitud ya fue procesada (estado actual: %).', v_req.status;
  END IF;

  INSERT INTO public.wallets (user_id, balance_ars, locked_ars)
  VALUES (v_req.user_id, v_req.amount_ars, 0)
  ON CONFLICT (user_id) DO UPDATE
  SET balance_ars = public.wallets.balance_ars + v_req.amount_ars,
      updated_at = now();

  INSERT INTO public.wallet_transactions (user_id, type, amount_ars, description)
  VALUES (
    v_req.user_id,
    'deposit',
    v_req.amount_ars,
    'Depósito aprobado (' || v_req.reference_code || ')'
  );

  UPDATE public.transfer_requests
  SET status = 'approved',
      reviewed_by = (SELECT auth.uid()),
      reviewed_at = now()
  WHERE id = p_request_id;

  RETURN jsonb_build_object(
    'status', 'approved',
    'amount_ars', v_req.amount_ars
  );
END;
$$;

-- 4. RPC: Crear mesa pública (1v1 / 2v2) o sala privada con monto elegido
CREATE OR REPLACE FUNCTION public.create_table(
  p_mode text,
  p_buy_in_ars numeric,
  p_is_private boolean DEFAULT false,
  p_flor_enabled boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_amount numeric(12,2) := COALESCE(round(p_buy_in_ars, 2), 0);
  v_wallet public.wallets%ROWTYPE;
  v_max_seats int;
  v_room_code text := NULL;
  v_match_id uuid;
  v_pool_tier text;
  v_team text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debés iniciar sesión para crear una mesa.';
  END IF;

  IF p_mode NOT IN ('1v1', '2v2', '3v3', 'gallo') THEN
    RAISE EXCEPTION 'Modo de juego inválido.';
  END IF;

  IF v_amount < 0 THEN
    RAISE EXCEPTION 'El monto de la mesa no puede ser negativo.';
  END IF;

  v_max_seats := CASE
    WHEN p_mode = '1v1' THEN 2
    WHEN p_mode = '2v2' THEN 4
    ELSE 6
  END;

  IF v_amount > 0 THEN
    SELECT * INTO v_wallet FROM public.wallets WHERE user_id = v_uid FOR UPDATE;
    IF COALESCE(v_wallet.balance_ars, 0) < v_amount THEN
      RAISE EXCEPTION 'Saldo disponible insuficiente (% ARS). Cargá saldo por transferencia para crear esta mesa.', v_amount;
    END IF;

    UPDATE public.wallets
    SET balance_ars = balance_ars - v_amount,
        locked_ars = locked_ars + v_amount,
        updated_at = now()
    WHERE user_id = v_uid;
  END IF;

  IF p_is_private THEN
    v_room_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  END IF;

  v_pool_tier := CASE
    WHEN v_amount = 0 THEN 'practice'
    ELSE trim(to_char(v_amount, 'FM999999999'))
  END;

  INSERT INTO public.matches (
    mode, pool_tier, buy_in_ars, escrow_ars, escrow_pool_ars,
    flor_enabled, status, is_private, room_code, max_seats, created_by
  )
  VALUES (
    p_mode, v_pool_tier, v_amount, v_amount, v_amount,
    COALESCE(p_flor_enabled, true), 'waiting', COALESCE(p_is_private, false),
    v_room_code, v_max_seats, v_uid
  )
  RETURNING id INTO v_match_id;

  IF v_amount > 0 THEN
    INSERT INTO public.wallet_transactions (user_id, match_id, type, amount_ars, description)
    VALUES (
      v_uid,
      v_match_id,
      'escrow_lock',
      -v_amount,
      'Buy-in bloqueado al crear mesa ' || p_mode
    );
  END IF;

  v_team := CASE WHEN p_mode = 'gallo' THEN 'SOLO' ELSE 'A' END;

  INSERT INTO public.match_players (match_id, user_id, is_bot, seat_index, team, buy_in_locked)
  VALUES (v_match_id, v_uid, false, 0, v_team, v_amount > 0);

  RETURN jsonb_build_object(
    'status', 'waiting',
    'match_id', v_match_id,
    'room_code', v_room_code,
    'max_seats', v_max_seats,
    'mode', p_mode,
    'buy_in_ars', v_amount,
    'is_private', COALESCE(p_is_private, false)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_table(text, numeric, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_table(text, numeric, boolean, boolean) TO authenticated;

-- 5. RPC: Unirse a una mesa abierta por ID o a una sala privada por código
CREATE OR REPLACE FUNCTION public.join_table(
  p_match_id uuid DEFAULT NULL,
  p_room_code text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_match public.matches%ROWTYPE;
  v_wallet public.wallets%ROWTYPE;
  v_seat_count int;
  v_team text;
  v_new_status text;
  v_already boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Debés iniciar sesión para unirte a una mesa.';
  END IF;

  IF p_match_id IS NOT NULL THEN
    SELECT * INTO v_match FROM public.matches WHERE id = p_match_id FOR UPDATE;
  ELSIF p_room_code IS NOT NULL AND length(trim(p_room_code)) > 0 THEN
    SELECT * INTO v_match
    FROM public.matches
    WHERE upper(room_code) = upper(trim(p_room_code))
    FOR UPDATE;
  ELSE
    RAISE EXCEPTION 'Indicá una mesa o un código de sala privada.';
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Mesa o código de sala no encontrado.';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.match_players
    WHERE match_id = v_match.id AND user_id = v_uid
  ) INTO v_already;

  IF v_already THEN
    RETURN jsonb_build_object(
      'status', v_match.status,
      'match_id', v_match.id,
      'mode', v_match.mode,
      'pool_tier', v_match.pool_tier,
      'buy_in_ars', v_match.buy_in_ars,
      'room_code', v_match.room_code,
      'max_seats', v_match.max_seats,
      'already_joined', true
    );
  END IF;

  IF v_match.status <> 'waiting' THEN
    RAISE EXCEPTION 'Esta mesa ya comenzó o fue cerrada.';
  END IF;

  SELECT count(*) INTO v_seat_count
  FROM public.match_players
  WHERE match_id = v_match.id;

  IF v_seat_count >= v_match.max_seats THEN
    RAISE EXCEPTION 'La mesa ya está completa.';
  END IF;

  IF v_match.buy_in_ars > 0 THEN
    SELECT * INTO v_wallet FROM public.wallets WHERE user_id = v_uid FOR UPDATE;
    IF COALESCE(v_wallet.balance_ars, 0) < v_match.buy_in_ars THEN
      RAISE EXCEPTION 'Necesitás % ARS disponibles para unirte a esta mesa.', v_match.buy_in_ars;
    END IF;

    UPDATE public.wallets
    SET balance_ars = balance_ars - v_match.buy_in_ars,
        locked_ars = locked_ars + v_match.buy_in_ars,
        updated_at = now()
    WHERE user_id = v_uid;

    INSERT INTO public.wallet_transactions (user_id, match_id, type, amount_ars, description)
    VALUES (
      v_uid,
      v_match.id,
      'escrow_lock',
      -v_match.buy_in_ars,
      'Buy-in bloqueado al unirse a mesa ' || v_match.mode
    );
  END IF;

  v_team := CASE
    WHEN v_match.mode = 'gallo' THEN 'SOLO'
    WHEN (v_seat_count % 2) = 0 THEN 'A'
    ELSE 'B'
  END;

  INSERT INTO public.match_players (match_id, user_id, is_bot, seat_index, team, buy_in_locked)
  VALUES (v_match.id, v_uid, false, v_seat_count, v_team, v_match.buy_in_ars > 0);

  v_new_status := CASE
    WHEN (v_seat_count + 1) >= v_match.max_seats THEN 'playing'
    ELSE 'waiting'
  END;

  UPDATE public.matches
  SET escrow_ars = escrow_ars + v_match.buy_in_ars,
      escrow_pool_ars = escrow_pool_ars + v_match.buy_in_ars,
      status = v_new_status,
      turn_expires_at = CASE WHEN v_new_status = 'playing' THEN now() + interval '25 seconds' ELSE turn_expires_at END
  WHERE id = v_match.id;

  RETURN jsonb_build_object(
    'status', v_new_status,
    'match_id', v_match.id,
    'mode', v_match.mode,
    'pool_tier', v_match.pool_tier,
    'buy_in_ars', v_match.buy_in_ars,
    'room_code', v_match.room_code,
    'seats_filled', v_seat_count + 1,
    'max_seats', v_match.max_seats
  );
END;
$$;

REVOKE ALL ON FUNCTION public.join_table(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_table(uuid, text) TO authenticated;

-- 6. RPC: Salir o cancelar una mesa en espera (devuelve el buy-in bloqueado)
CREATE OR REPLACE FUNCTION public.leave_waiting_table(p_match_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_match public.matches%ROWTYPE;
  v_player RECORD;
  v_remaining int;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autenticado.';
  END IF;

  SELECT * INTO v_match FROM public.matches WHERE id = p_match_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Mesa no encontrada.';
  END IF;

  IF v_match.status <> 'waiting' THEN
    RAISE EXCEPTION 'Solo podés cancelar o salir antes de que comience la partida.';
  END IF;

  -- Si el creador cancela la mesa, se cancela y se reembolsa a todos
  IF v_match.created_by = v_uid THEN
    FOR v_player IN
      SELECT user_id, buy_in_locked
      FROM public.match_players
      WHERE match_id = p_match_id AND user_id IS NOT NULL
    LOOP
      IF v_match.buy_in_ars > 0 AND v_player.buy_in_locked THEN
        UPDATE public.wallets
        SET locked_ars = GREATEST(0, locked_ars - v_match.buy_in_ars),
            balance_ars = balance_ars + v_match.buy_in_ars,
            updated_at = now()
        WHERE user_id = v_player.user_id;

        INSERT INTO public.wallet_transactions (user_id, match_id, type, amount_ars, description)
        VALUES (v_player.user_id, p_match_id, 'refund', v_match.buy_in_ars, 'Reembolso por cancelación de mesa');
      END IF;
    END LOOP;

    DELETE FROM public.match_players WHERE match_id = p_match_id;
    UPDATE public.matches SET status = 'cancelled', escrow_ars = 0, escrow_pool_ars = 0 WHERE id = p_match_id;

    RETURN jsonb_build_object('status', 'cancelled');
  END IF;

  -- Si sale un jugador invitado, reembolsar solo a ese jugador
  DELETE FROM public.match_players
  WHERE match_id = p_match_id AND user_id = v_uid
  RETURNING buy_in_locked INTO v_player;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'not_in_match');
  END IF;

  IF v_match.buy_in_ars > 0 AND v_player.buy_in_locked THEN
    UPDATE public.wallets
    SET locked_ars = GREATEST(0, locked_ars - v_match.buy_in_ars),
        balance_ars = balance_ars + v_match.buy_in_ars,
        updated_at = now()
    WHERE user_id = v_uid;

    INSERT INTO public.wallet_transactions (user_id, match_id, type, amount_ars, description)
    VALUES (v_uid, p_match_id, 'refund', v_match.buy_in_ars, 'Reembolso al salir de mesa en espera');
  END IF;

  UPDATE public.matches
  SET escrow_ars = GREATEST(0, escrow_ars - v_match.buy_in_ars),
      escrow_pool_ars = GREATEST(0, escrow_pool_ars - v_match.buy_in_ars)
  WHERE id = p_match_id;

  SELECT count(*) INTO v_remaining FROM public.match_players WHERE match_id = p_match_id;
  IF v_remaining = 0 THEN
    UPDATE public.matches SET status = 'cancelled' WHERE id = p_match_id;
  END IF;

  RETURN jsonb_build_object('status', 'left');
END;
$$;

REVOKE ALL ON FUNCTION public.leave_waiting_table(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leave_waiting_table(uuid) TO authenticated;
