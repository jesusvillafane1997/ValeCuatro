'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Trophy, RefreshCw, Crown } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { formatARS } from '@/lib/format';

interface LeaderboardRow {
  user_id: string;
  display_name: string;
  city: string;
  matches_played: number;
  wins: number;
  total_won_ars: number;
}

function PodiumSlot({
  row,
  place,
  isMe,
}: {
  row: LeaderboardRow;
  place: 1 | 2 | 3;
  isMe: boolean;
}) {
  const winRate =
    row.matches_played > 0
      ? Math.round((row.wins / row.matches_played) * 100)
      : 0;

  const styles =
    place === 1
      ? {
          card: 'bg-gradient-to-b from-[#F2D283]/30 to-[#1D5C41] border-[#F2D283] min-h-[168px]',
          badge: 'bg-[#F2D283] text-[#0E3324]',
          label: '1° Mejor',
        }
      : place === 2
      ? {
          card: 'bg-[#0E3324]/90 border-slate-300/45 min-h-[144px]',
          badge: 'bg-slate-200 text-[#0E3324]',
          label: '2° Puesto',
        }
      : {
          card: 'bg-[#0E3324]/90 border-amber-600/50 min-h-[132px]',
          badge: 'bg-amber-700 text-white',
          label: '3° Puesto',
        };

  return (
    <div
      className={`rounded-2xl border p-2.5 sm:p-3 flex flex-col items-center justify-between text-center gap-1.5 shadow-md ${styles.card}`}
    >
      <div className="flex flex-col items-center gap-1">
        {place === 1 && <Crown className="w-5 h-5 text-[#F2D283]" />}
        <span
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${styles.badge}`}
        >
          {styles.label}
        </span>
      </div>

      <div className="min-w-0 w-full">
        <p className="text-xs sm:text-sm font-bold text-white truncate">
          {row.display_name}
        </p>
        {isMe && (
          <span className="inline-block mt-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#F2D283] text-[#0E3324]">
            Vos
          </span>
        )}
      </div>

      <div className="space-y-0.5">
        <p className="text-xs sm:text-sm font-extrabold text-[#F2D283] tabular-nums">
          {formatARS(row.total_won_ars)}
        </p>
        <p className="text-[10px] text-[#E4E9E6]/85 tabular-nums">
          {row.wins}G · {winRate}%
        </p>
      </div>
    </div>
  );
}

export function RankingTab({ userId }: { userId: string }) {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const supabaseReady = isSupabaseConfigured();

  const fetchRanking = useCallback(async () => {
    if (!supabaseReady) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase.rpc('get_leaderboard');
    if (Array.isArray(data)) {
      setRows(
        data.map((r: Record<string, unknown>) => ({
          user_id: r.user_id as string,
          display_name: (r.display_name as string) || 'Jugador',
          city: (r.city as string) || 'Córdoba',
          matches_played: Number(r.matches_played || 0),
          wins: Number(r.wins || 0),
          total_won_ars: Number(r.total_won_ars || 0),
        }))
      );
    }
    setLoading(false);
  }, [supabaseReady]);

  useEffect(() => {
    fetchRanking();
  }, [fetchRanking]);

  const first = rows[0];
  const second = rows[1];
  const third = rows[2];
  const rest = rows.slice(3);

  return (
    <section className="rounded-2xl bg-[#154732]/85 border border-[#D9B35F]/25 p-4 sm:p-6 shadow-ambient space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Trophy className="w-5 h-5 text-[#F2D283]" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F2D283]">
              Tabla de Posiciones
            </p>
            <h2 className="text-xl font-bold tracking-tight">
              Mejores Jugadores
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchRanking}
          className="min-h-[40px] px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {loading && rows.length === 0 ? (
        <div className="py-10 text-center text-xs text-[#E4E9E6]">
          Cargando ranking...
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl bg-[#0E3324]/70 border border-white/10 p-6 text-center text-xs text-[#E4E9E6]">
          Todavía no hay partidas registradas en el ranking.
        </div>
      ) : (
        <>
          {/* Podio 2 - 1 - 3 */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 items-end pt-1">
            <div>
              {second && (
                <PodiumSlot
                  row={second}
                  place={2}
                  isMe={second.user_id === userId}
                />
              )}
            </div>
            <div>
              {first && (
                <PodiumSlot
                  row={first}
                  place={1}
                  isMe={first.user_id === userId}
                />
              )}
            </div>
            <div>
              {third && (
                <PodiumSlot
                  row={third}
                  place={3}
                  isMe={third.user_id === userId}
                />
              )}
            </div>
          </div>

          {/* Desde el 4° en adelante */}
          {rest.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              {rest.map((r, idx) => {
                const rank = idx + 4;
                const isMe = r.user_id === userId;
                const winRate =
                  r.matches_played > 0
                    ? Math.round((r.wins / r.matches_played) * 100)
                    : 0;

                return (
                  <div
                    key={r.user_id}
                    className={`rounded-xl p-3 sm:p-3.5 border flex items-center justify-between gap-3 ${
                      isMe
                        ? 'bg-[#1D5C41]/90 border-[#F2D283]/60'
                        : 'bg-[#0E3324]/80 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full font-extrabold text-xs flex items-center justify-center shrink-0 bg-white/10 text-[#E4E9E6] tabular-nums">
                        #{rank}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-bold text-white truncate">
                            {r.display_name}
                          </p>
                          {isMe && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F2D283] text-[#0E3324]">
                              Vos
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#E4E9E6]/80">
                          {r.wins} ganadas · {r.matches_played} jugadas ({winRate}%)
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs font-extrabold text-[#F2D283] tabular-nums">
                        {formatARS(r.total_won_ars)}
                      </p>
                      <p className="text-[10px] text-[#9EB3A8]">Ganado</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
