import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const { matchId } = (await req.json()) as { matchId: string };
    if (!matchId) {
      return NextResponse.json({ error: 'matchId requerido.' }, { status: 400 });
    }

    const supabase = await createServerSupabase();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
    }

    const { data: match } = await supabase
      .from('matches')
      .select('id, mode, status')
      .eq('id', matchId)
      .maybeSingle();

    if (!match) {
      return NextResponse.json({ ok: true, status: 'not_found' });
    }

    if (match.status === 'waiting') {
      const { error: leaveErr } = await supabase.rpc('leave_waiting_table', {
        p_match_id: matchId,
      });
      if (leaveErr) {
        return NextResponse.json({ error: leaveErr.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, status: 'left_waiting' });
    }

    if (match.status === 'playing') {
      const [{ data: fullMatch }, { data: players }] = await Promise.all([
        supabase
          .from('matches')
          .select('game_state')
          .eq('id', matchId)
          .maybeSingle(),
        supabase
          .from('match_players')
          .select('user_id, team')
          .eq('match_id', matchId),
      ]);

      const me = players?.find((p) => p.user_id === user.id);
      if (!me) {
        return NextResponse.json({ ok: true, status: 'not_in_match' });
      }

      let winnerKey: string | null = null;
      if (match.mode === 'gallo') {
        const other = players?.find((p) => p.user_id && p.user_id !== user.id);
        winnerKey = other?.user_id ?? null;
      } else {
        winnerKey = me.team === 'A' ? 'B' : 'A';
      }

      if (winnerKey) {
        const currentState =
          (fullMatch?.game_state as Record<string, unknown> | null) ?? {};
        if (Object.keys(currentState).length > 0) {
          await supabase
            .from('matches')
            .update({
              game_state: {
                ...currentState,
                matchWinner: winnerKey,
                roundFinished: true,
                lastCallout: {
                  text: 'El rival abandonó la mesa',
                  playerName: 'Mesa',
                  team: winnerKey,
                  timestamp: Date.now(),
                },
              },
            })
            .eq('id', matchId);
        }

        const { error: settleErr } = await supabase.rpc('settle_match_escrow', {
          p_match_id: matchId,
          p_winner_key: winnerKey,
        });
        if (settleErr) {
          return NextResponse.json({ error: settleErr.message }, { status: 400 });
        }
      }

      return NextResponse.json({ ok: true, status: 'forfeited' });
    }

    return NextResponse.json({ ok: true, status: match.status });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al salir de la mesa.' },
      { status: 500 }
    );
  }
}
