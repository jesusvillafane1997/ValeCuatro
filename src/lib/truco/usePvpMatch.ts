'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { ServerMatchAction } from './server-engine';
import { Card, SenaType, TrucoGameState } from './types';

function isInitializedState(state: unknown): state is TrucoGameState {
  return (
    Boolean(state) &&
    typeof state === 'object' &&
    Array.isArray((state as TrucoGameState).players) &&
    (state as TrucoGameState).players.length > 0
  );
}

export function usePvpMatch(params: {
  matchId: string | null;
  userId: string;
  team?: 'A' | 'B' | 'SOLO';
}) {
  const { matchId, userId, team } = params;
  const [publicState, setPublicState] = useState<TrucoGameState | null>(null);
  const [myCards, setMyCards] = useState<Card[]>([]);
  const [myEnvido, setMyEnvido] = useState(0);
  const [myFlor, setMyFlor] = useState(false);
  const [turnExpiresAt, setTurnExpiresAt] = useState<string | null>(null);
  const [teamSenas, setTeamSenas] = useState<Record<number, SenaType>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [seatsFilled, setSeatsFilled] = useState<number>(1);
  const [maxSeats, setMaxSeats] = useState<number>(2);
  const [matchStatus, setMatchStatus] = useState<string>('waiting');

  const supabaseReady = isSupabaseConfigured();

  const refreshMatch = useCallback(async () => {
    if (!matchId || !supabaseReady) return;
    const supabase = createClient();

    const [{ data: matchData }, { data: handData }, { count }] = await Promise.all([
      supabase
        .from('matches')
        .select('game_state, turn_expires_at, status, max_seats')
        .eq('id', matchId)
        .single(),
      supabase
        .from('match_hands')
        .select('cards, envido_points, has_flor')
        .eq('match_id', matchId)
        .eq('player_id', userId)
        .maybeSingle(),
      supabase
        .from('match_players')
        .select('*', { count: 'exact', head: true })
        .eq('match_id', matchId),
    ]);

    if (matchData) {
      if (matchData.status) setMatchStatus(matchData.status);
      if (matchData.max_seats) setMaxSeats(matchData.max_seats);
      if (matchData.turn_expires_at) setTurnExpiresAt(matchData.turn_expires_at);
      if (isInitializedState(matchData.game_state)) {
        setPublicState(matchData.game_state);
      }
    }

    if (typeof count === 'number') {
      setSeatsFilled(count);
    }

    if (handData) {
      setMyCards((handData.cards as Card[]) || []);
      setMyEnvido(handData.envido_points || 0);
      setMyFlor(Boolean(handData.has_flor));
    }
  }, [matchId, userId, supabaseReady]);

  useEffect(() => {
    if (!matchId || !supabaseReady) return;
    const supabase = createClient();

    refreshMatch();

    const matchChannel = supabase
      .channel(`pvp-match-${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'matches',
          filter: `id=eq.${matchId}`,
        },
        (payload) => {
          const row = payload.new as {
            game_state?: unknown;
            turn_expires_at?: string;
            status?: string;
            max_seats?: number;
          };
          if (row.status) setMatchStatus(row.status);
          if (row.max_seats) setMaxSeats(row.max_seats);
          if (row.turn_expires_at) setTurnExpiresAt(row.turn_expires_at);
          if (isInitializedState(row.game_state)) {
            setPublicState(row.game_state);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'match_players',
          filter: `match_id=eq.${matchId}`,
        },
        () => {
          refreshMatch();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'match_hands',
          filter: `player_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as {
            match_id?: string;
            cards?: Card[];
            envido_points?: number;
            has_flor?: boolean;
          };
          if (row.match_id === matchId) {
            setMyCards(row.cards || []);
            setMyEnvido(row.envido_points || 0);
            setMyFlor(Boolean(row.has_flor));
          }
        }
      )
      .subscribe();

    const hbInterval = setInterval(() => {
      supabase.rpc('player_heartbeat', { p_match_id: matchId }).then(() => {});
    }, 15000);

    return () => {
      clearInterval(hbInterval);
      supabase.removeChannel(matchChannel);
    };
  }, [matchId, userId, supabaseReady, refreshMatch]);

  // Mobile-safe polling while waiting for players or waiting for initial deal
  useEffect(() => {
    if (!matchId || !supabaseReady || publicState) return;
    const poll = setInterval(() => {
      refreshMatch();
    }, 2500);
    return () => clearInterval(poll);
  }, [matchId, supabaseReady, publicState, refreshMatch]);

  // Re-sync private hand whenever roundNumber advances
  const currentRound = publicState?.roundNumber ?? 0;
  useEffect(() => {
    if (!matchId || !supabaseReady || currentRound === 0) return;
    const supabase = createClient();
    supabase
      .from('match_hands')
      .select('cards, envido_points, has_flor')
      .eq('match_id', matchId)
      .eq('player_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setMyCards((data.cards as Card[]) || []);
          setMyEnvido(data.envido_points || 0);
          setMyFlor(Boolean(data.has_flor));
        }
      });
  }, [matchId, userId, supabaseReady, currentRound]);

  const effectiveTeam =
    team ?? publicState?.players.find((p) => p.id === userId)?.team;

  // Canal privado de Señas por equipo (2v2 / 3v3)
  useEffect(() => {
    if (!matchId || !effectiveTeam || effectiveTeam === 'SOLO' || !supabaseReady) return;
    const supabase = createClient();
    const senaChannel = supabase
      .channel(`match:${matchId}:team:${effectiveTeam}`)
      .on('broadcast', { event: 'sena' }, (payload) => {
        const { seatIndex, sena } = payload.payload as {
          seatIndex: number;
          sena: SenaType;
        };
        setTeamSenas((prev) => ({ ...prev, [seatIndex]: sena }));
        setTimeout(() => {
          setTeamSenas((prev) => {
            const copy = { ...prev };
            delete copy[seatIndex];
            return copy;
          });
        }, 3500);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(senaChannel);
    };
  }, [matchId, effectiveTeam, supabaseReady]);

  const sendAction = useCallback(
    async (action: ServerMatchAction) => {
      if (!matchId) return;
      setActionError(null);
      const res = await fetch('/api/match/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId, action }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error || 'Jugada rechazada por el servidor.');
      } else {
        refreshMatch();
      }
    },
    [matchId, refreshMatch]
  );

  const broadcastTeamSena = useCallback(
    async (seatIndex: number, sena: SenaType) => {
      if (!matchId || !effectiveTeam || effectiveTeam === 'SOLO' || !supabaseReady) return;
      const supabase = createClient();
      await supabase.channel(`match:${matchId}:team:${effectiveTeam}`).send({
        type: 'broadcast',
        event: 'sena',
        payload: { seatIndex, sena },
      });
    },
    [matchId, effectiveTeam, supabaseReady]
  );

  return {
    publicState,
    myCards,
    myEnvido,
    myFlor,
    turnExpiresAt,
    teamSenas,
    actionError,
    seatsFilled,
    maxSeats,
    matchStatus,
    refreshMatch,
    sendAction,
    broadcastTeamSena,
  };
}
