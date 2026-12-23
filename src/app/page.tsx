'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Wallet,
  Users,
  Swords,
  Crown,
  Bot,
  LogOut,
  ArrowDownToLine,
  Flower2,
  BookOpen,
  Lock,
  Globe,
  Plus,
  Minus,
  Copy,
  Check,
  KeyRound,
  RefreshCw,
  XCircle,
  Home,
  MessageSquare,
  Trophy,
  User,
} from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { formatARS } from '@/lib/format';
import { GameMode, PoolTier } from '@/lib/truco/types';
import { Wordmark } from '@/components/Wordmark';
import { TrucoTable } from '@/components/truco/TrucoTable';
import { RulesModal } from '@/components/truco/RulesModal';
import { TransferModal } from '@/components/payments/TransferModal';
import { WithdrawalModal } from '@/components/payments/WithdrawalModal';
import { GlobalChatTab } from '@/components/lobby/GlobalChatTab';
import { RankingTab } from '@/components/lobby/RankingTab';
import { ProfileTab } from '@/components/lobby/ProfileTab';

interface OpenTableRow {
  id: string;
  mode: GameMode;
  pool_tier: PoolTier;
  buy_in_ars: number;
  flor_enabled: boolean;
  max_seats: number;
  created_by: string;
  created_at: string;
  creator_name: string;
  seats_filled: number;
}

interface WaitingMatchInfo {
  matchId: string;
  mode: GameMode;
  poolTier: PoolTier;
  buyInArs: number;
  isPrivate: boolean;
  roomCode: string | null;
  seatsFilled: number;
  maxSeats: number;
  isCreator: boolean;
}

const MODE_OPTIONS: {
  id: GameMode;
  title: string;
  sub: string;
  seats: number;
  icon: typeof Swords;
}[] = [
  { id: '1v1', title: '1v1', sub: 'Mano a mano (2)', seats: 2, icon: Swords },
  { id: '2v2', title: '2v2', sub: 'En pareja (4)', seats: 4, icon: Users },
  { id: '3v3', title: '3v3', sub: 'Pica-Pica (6)', seats: 6, icon: Users },
  { id: 'gallo', title: 'Gallo', sub: 'Todos c/ todos (6)', seats: 6, icon: Crown },
];

const QUICK_STAKES = [0, 500, 1000, 1500, 2000, 5000, 10000, 20000, 50000, 100000];

export default function LobbyPage() {
  const [activeNav, setActiveNav] = useState<'inicio' | 'chat' | 'jugar' | 'ranking' | 'perfil'>('inicio');
  const [mobileTab, setMobileTab] = useState<'tables' | 'create'>('tables');
  const [rulesOpen, setRulesOpen] = useState(false);

  // Create table form state
  const [createMode, setCreateMode] = useState<GameMode>('1v1');
  const [isPrivateRoom, setIsPrivateRoom] = useState(false);
  const [florEnabled, setFlorEnabled] = useState(true);
  const [stakeAmount, setStakeAmount] = useState<number>(1000);
  const [customStakeMode, setCustomStakeMode] = useState(false);
  const [customStakeInput, setCustomStakeInput] = useState('150000');
  const [creatingTable, setCreatingTable] = useState(false);

  // Join private room by code
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [joiningTableId, setJoiningTableId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Open public tables & filter
  const [openTables, setOpenTables] = useState<OpenTableRow[]>([]);
  const [loadingTables, setLoadingTables] = useState(false);
  const [tableFilter, setTableFilter] = useState<'all' | '1v1' | '2v2' | 'free' | 'paid'>('all');

  // Active / Waiting match state
  const [activeMatch, setActiveMatch] = useState<{
    matchId: string;
    mode: GameMode;
    poolTier: PoolTier;
    buyInArs: number;
    isPvp: boolean;
  } | null>(null);

  const [waitingMatch, setWaitingMatch] = useState<WaitingMatchInfo | null>(null);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [reconnectMatch, setReconnectMatch] = useState<{
    matchId: string;
    mode: GameMode;
    poolTier: PoolTier;
    buyInArs: number;
  } | null>(null);

  const [depositTarget, setDepositTarget] = useState<{
    amount: number;
    tier: PoolTier;
  } | null>(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  // Auth & Wallet state
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('Jugador');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [balanceArs, setBalanceArs] = useState(0);
  const [lockedArs, setLockedArs] = useState(0);
  const [defaultCbu, setDefaultCbu] = useState('');
  const [defaultAlias, setDefaultAlias] = useState('');
  const [bankSettings, setBankSettings] = useState({
    bank_alias: 'jesus2210.dolarapp',
    bank_cvu: '0000003100084920192837',
    bank_holder: 'Vale Cuatro S.R.L.',
  });

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUpMode, setIsSignUpMode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const supabaseReady = isSupabaseConfigured();

  const effectiveStake = useMemo(() => {
    if (!customStakeMode) return stakeAmount;
    const parsed = Math.floor(Number(customStakeInput) || 0);
    return Math.max(0, parsed);
  }, [customStakeMode, stakeAmount, customStakeInput]);

  const fetchWallet = useCallback(async (uid: string) => {
    if (!supabaseReady || !uid) return;
    const supabase = createClient();
    const { data: wallet } = await supabase
      .from('wallets')
      .select('balance_ars, locked_ars')
      .eq('user_id', uid)
      .maybeSingle();
    if (wallet) {
      setBalanceArs(Number(wallet.balance_ars));
      setLockedArs(Number(wallet.locked_ars));
    }
  }, [supabaseReady]);

  const fetchOpenTables = useCallback(async () => {
    if (!supabaseReady) return;
    setLoadingTables(true);
    const supabase = createClient();
    const { data } = await supabase
      .from('matches')
      .select(
        'id, mode, pool_tier, buy_in_ars, flor_enabled, max_seats, created_by, created_at, profiles!matches_created_by_fkey(display_name), match_players(id)'
      )
      .eq('status', 'waiting')
      .eq('is_private', false)
      .order('created_at', { ascending: false })
      .limit(30);

    if (data) {
      const mapped: OpenTableRow[] = data.map((row: Record<string, unknown>) => {
        const prof = row.profiles as { display_name?: string } | null;
        const players = (row.match_players as { id: string }[] | null) ?? [];
        const modeVal = row.mode as GameMode;
        const defaultSeats = modeVal === '1v1' ? 2 : modeVal === '2v2' ? 4 : 6;
        return {
          id: row.id as string,
          mode: modeVal,
          pool_tier: row.pool_tier as PoolTier,
          buy_in_ars: Number(row.buy_in_ars),
          flor_enabled: Boolean(row.flor_enabled),
          max_seats: Number(row.max_seats || defaultSeats),
          created_by: row.created_by as string,
          created_at: row.created_at as string,
          creator_name: prof?.display_name || 'Jugador',
          seats_filled: players.length,
        };
      });
      setOpenTables(mapped);
    }
    setLoadingTables(false);
  }, [supabaseReady]);

  const hydrateUser = useCallback(
    async (uid: string, fallbackEmail?: string) => {
      const supabase = createClient();
      setUserId(uid);
      setUserName(fallbackEmail?.split('@')[0] || 'Jugador');
      setIsLoggedIn(true);

      await fetchWallet(uid);

      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin, display_name, default_cbu_cvu, default_alias')
        .eq('id', uid)
        .maybeSingle();

      if (profile) {
        setIsAdmin(Boolean(profile.is_admin));
        if (profile.display_name) setUserName(profile.display_name);
        setDefaultCbu(profile.default_cbu_cvu || '');
        setDefaultAlias(profile.default_alias || '');
      }

      // Check if user is in an active playing match
      const { data: activeSeat } = await supabase
        .from('match_players')
        .select('match_id, matches!inner(id, mode, pool_tier, buy_in_ars, status)')
        .eq('user_id', uid)
        .eq('matches.status', 'playing')
        .limit(1)
        .maybeSingle();

      if (activeSeat?.matches) {
        const m = activeSeat.matches as unknown as {
          id: string;
          mode: GameMode;
          pool_tier: PoolTier;
          buy_in_ars: number;
        };
        setReconnectMatch({
          matchId: m.id,
          mode: m.mode,
          poolTier: m.pool_tier,
          buyInArs: Number(m.buy_in_ars),
        });
      } else {
        // Check if user is seated in a waiting match
        const { data: waitingSeat } = await supabase
          .from('match_players')
          .select(
            'match_id, matches!inner(id, mode, pool_tier, buy_in_ars, status, is_private, room_code, max_seats, created_by)'
          )
          .eq('user_id', uid)
          .eq('matches.status', 'waiting')
          .limit(1)
          .maybeSingle();

        if (waitingSeat?.matches) {
          const m = waitingSeat.matches as unknown as {
            id: string;
            mode: GameMode;
            pool_tier: PoolTier;
            buy_in_ars: number;
            is_private: boolean;
            room_code: string | null;
            max_seats: number;
            created_by: string;
          };
          const { count } = await supabase
            .from('match_players')
            .select('*', { count: 'exact', head: true })
            .eq('match_id', m.id);

          setWaitingMatch({
            matchId: m.id,
            mode: m.mode,
            poolTier: m.pool_tier,
            buyInArs: Number(m.buy_in_ars),
            isPrivate: Boolean(m.is_private),
            roomCode: m.room_code,
            seatsFilled: count ?? 1,
            maxSeats: m.max_seats || (m.mode === '1v1' ? 2 : m.mode === '2v2' ? 4 : 6),
            isCreator: m.created_by === uid,
          });
        }
      }

      fetchOpenTables();
    },
    [fetchWallet, fetchOpenTables]
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room');
      if (roomParam) setRoomCodeInput(roomParam.toUpperCase());
    }
  }, []);

  useEffect(() => {
    if (!supabaseReady) {
      setAuthLoading(false);
      return;
    }
    const supabase = createClient();

    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user) {
        await hydrateUser(data.user.id, data.user.email);
      }
      setAuthLoading(false);
    });

    supabase
      .from('app_settings')
      .select('bank_alias, bank_cvu, bank_holder')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setBankSettings(data);
      });
  }, [supabaseReady, hydrateUser]);

  // Realtime subscriptions: wallet + open tables lobby
  useEffect(() => {
    if (!supabaseReady || !userId) return;
    const supabase = createClient();

    const walletChannel = supabase
      .channel(`my-wallet-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'wallets',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const w = payload.new as { balance_ars?: number; locked_ars?: number };
          if (w.balance_ars !== undefined) setBalanceArs(Number(w.balance_ars));
          if (w.locked_ars !== undefined) setLockedArs(Number(w.locked_ars));
        }
      )
      .subscribe();

    const lobbyChannel = supabase
      .channel('public-lobby-tables')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches' },
        () => {
          fetchOpenTables();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'match_players' },
        () => {
          fetchOpenTables();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(walletChannel);
      supabase.removeChannel(lobbyChannel);
    };
  }, [supabaseReady, userId, fetchOpenTables]);

  // Mobile-safe fallback poll for open tables every 5s
  useEffect(() => {
    if (!supabaseReady || !isLoggedIn || activeMatch) return;
    const timer = setInterval(() => {
      fetchOpenTables();
    }, 5000);
    return () => clearInterval(timer);
  }, [supabaseReady, isLoggedIn, activeMatch, fetchOpenTables]);

  // Watch waitingMatch for seats filling & status -> 'playing'
  useEffect(() => {
    if (!waitingMatch || !supabaseReady || !userId) return;
    const supabase = createClient();

    const syncWaiting = async () => {
      const [{ data: m }, { count }] = await Promise.all([
        supabase
          .from('matches')
          .select('status, mode, pool_tier, buy_in_ars, max_seats')
          .eq('id', waitingMatch.matchId)
          .maybeSingle(),
        supabase
          .from('match_players')
          .select('*', { count: 'exact', head: true })
          .eq('match_id', waitingMatch.matchId),
      ]);

      if (!m || m.status === 'cancelled') {
        setWaitingMatch(null);
        fetchWallet(userId);
        return;
      }

      if (m.status === 'playing') {
        setWaitingMatch(null);
        setActiveMatch({
          matchId: waitingMatch.matchId,
          mode: m.mode as GameMode,
          poolTier: m.pool_tier as PoolTier,
          buyInArs: Number(m.buy_in_ars),
          isPvp: true,
        });
        return;
      }

      if (typeof count === 'number') {
        setWaitingMatch((prev) =>
          prev ? { ...prev, seatsFilled: count } : null
        );
      }
    };

    const waitChannel = supabase
      .channel(`waiting-room-${waitingMatch.matchId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
          filter: `id=eq.${waitingMatch.matchId}`,
        },
        syncWaiting
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'match_players',
          filter: `match_id=eq.${waitingMatch.matchId}`,
        },
        syncWaiting
      )
      .subscribe();

    const poll = setInterval(syncWaiting, 2500);

    return () => {
      clearInterval(poll);
      supabase.removeChannel(waitChannel);
    };
  }, [waitingMatch, supabaseReady, userId, fetchWallet]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseReady) {
      setAuthError('Falta configurar la conexión con Supabase.');
      return;
    }
    setAuthSubmitting(true);
    setAuthError(null);
    setAuthNotice(null);

    try {
      const supabase = createClient();
      if (isSignUpMode) {
        if (!fullName.trim()) {
          setAuthError('Ingresá tu nombre completo.');
          setAuthSubmitting(false);
          return;
        }
        const redirectTo =
          typeof window !== 'undefined'
            ? `${window.location.origin}/auth/callback`
            : undefined;
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: {
              display_name: fullName.trim(),
            },
          },
        });
        if (error) {
          setAuthError(error.message);
        } else if (data.user && data.session) {
          await hydrateUser(data.user.id, data.user.email);
        } else {
          setAuthNotice('Te enviamos un enlace de confirmación a tu correo para activar tu cuenta.');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setAuthError('Correo o contraseña incorrectos.');
        } else if (data.user) {
          await hydrateUser(data.user.id, data.user.email);
        }
      }
    } catch {
      setAuthError('No pudimos conectar con el servidor de cuentas.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (supabaseReady) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    setIsLoggedIn(false);
    setIsAdmin(false);
    setUserId('');
    setUserName('Jugador');
    setBalanceArs(0);
    setLockedArs(0);
    setWaitingMatch(null);
    setReconnectMatch(null);
  };

  const handleCreateTable = async () => {
    setLobbyError(null);
    if (!supabaseReady) {
      setLobbyError('Falta configurar la conexión con Supabase.');
      return;
    }
    if (effectiveStake > 0 && balanceArs < effectiveStake) {
      setDepositTarget({
        amount: effectiveStake,
        tier: String(effectiveStake),
      });
      return;
    }

    setCreatingTable(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc('create_table', {
        p_mode: createMode,
        p_buy_in_ars: effectiveStake,
        p_is_private: isPrivateRoom,
        p_flor_enabled: florEnabled,
      });

      if (error) {
        setLobbyError(error.message);
        return;
      }

      await fetchWallet(userId);
      setWaitingMatch({
        matchId: data.match_id,
        mode: data.mode as GameMode,
        poolTier: effectiveStake === 0 ? 'practice' : String(effectiveStake),
        buyInArs: Number(data.buy_in_ars),
        isPrivate: Boolean(data.is_private),
        roomCode: data.room_code ?? null,
        seatsFilled: 1,
        maxSeats: Number(data.max_seats),
        isCreator: true,
      });
      fetchOpenTables();
    } finally {
      setCreatingTable(false);
    }
  };

  const handleJoinTable = async (opts: { matchId?: string; roomCode?: string; requiredBuyIn?: number }) => {
    setLobbyError(null);
    if (!supabaseReady) {
      setLobbyError('Falta configurar la conexión con Supabase.');
      return;
    }
    if (opts.requiredBuyIn && opts.requiredBuyIn > 0 && balanceArs < opts.requiredBuyIn) {
      setDepositTarget({
        amount: opts.requiredBuyIn,
        tier: String(opts.requiredBuyIn),
      });
      return;
    }

    setJoiningTableId(opts.matchId || opts.roomCode || 'code');
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc('join_table', {
        p_match_id: opts.matchId ?? null,
        p_room_code: opts.roomCode ? opts.roomCode.trim().toUpperCase() : null,
      });

      if (error) {
        setLobbyError(error.message);
        return;
      }

      await fetchWallet(userId);
      if (data.status === 'playing') {
        setWaitingMatch(null);
        setActiveMatch({
          matchId: data.match_id,
          mode: data.mode as GameMode,
          poolTier: (data.pool_tier || 'practice') as PoolTier,
          buyInArs: Number(data.buy_in_ars),
          isPvp: true,
        });
      } else {
        setWaitingMatch({
          matchId: data.match_id,
          mode: data.mode as GameMode,
          poolTier: (data.pool_tier || 'practice') as PoolTier,
          buyInArs: Number(data.buy_in_ars),
          isPrivate: Boolean(data.room_code),
          roomCode: data.room_code ?? null,
          seatsFilled: Number(data.seats_filled ?? 1),
          maxSeats: Number(data.max_seats ?? 2),
          isCreator: false,
        });
      }
      fetchOpenTables();
    } finally {
      setJoiningTableId(null);
    }
  };

  const handleCancelWaiting = async () => {
    if (!waitingMatch || !supabaseReady) return;
    const supabase = createClient();
    const { error } = await supabase.rpc('leave_waiting_table', {
      p_match_id: waitingMatch.matchId,
    });
    if (error) {
      setLobbyError(error.message);
      return;
    }
    setWaitingMatch(null);
    await fetchWallet(userId);
    fetchOpenTables();
  };

  const copyRoomCodeOrLink = (code: string) => {
    const url =
      typeof window !== 'undefined' ? `${window.location.origin}/?room=${code}` : code;
    navigator.clipboard.writeText(url);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const filteredTables = useMemo(() => {
    return openTables.filter((t) => {
      if (tableFilter === '1v1') return t.mode === '1v1';
      if (tableFilter === '2v2') return t.mode === '2v2';
      if (tableFilter === 'free') return t.buy_in_ars === 0;
      if (tableFilter === 'paid') return t.buy_in_ars > 0;
      return true;
    });
  }, [openTables, tableFilter]);

  if (activeMatch) {
    return (
      <TrucoTable
        matchId={activeMatch.matchId}
        mode={activeMatch.mode}
        poolTier={activeMatch.poolTier}
        buyInArs={activeMatch.buyInArs}
        florEnabled={florEnabled}
        playerName={userName}
        localPlayerId={userId || 'local-player'}
        isPvp={activeMatch.isPvp}
        onExit={() => {
          setActiveMatch(null);
          setReconnectMatch(null);
          if (userId) fetchWallet(userId);
          fetchOpenTables();
        }}
        onRequestWithdraw={() => setWithdrawOpen(true)}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] emerald-canvas text-white relative overflow-x-hidden pb-[env(safe-area-inset-bottom)]">
      {/* Header compacto mobile-first */}
      <header className="sticky top-0 z-30 border-b border-white/15 bg-[#0E3324]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Wordmark size="md" />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-medium text-[#E4E9E6] inline-flex items-center gap-1.5 transition"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#F2D283]" />
              <span>Reglas</span>
            </button>

            {isLoggedIn && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setDepositTarget({
                      amount: Math.max(500, effectiveStake || 1000),
                      tier: String(Math.max(500, effectiveStake || 1000)),
                    })
                  }
                  className="min-h-[40px] px-2.5 sm:px-3.5 py-1.5 rounded-full bg-white text-[#0E3324] text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Wallet className="w-3.5 h-3.5 text-[#154732]" />
                  <span className="tabular-nums">{formatARS(balanceArs)}</span>
                  <Plus className="w-3.5 h-3.5 text-[#154732]" />
                </button>

                {balanceArs > 0 && (
                  <button
                    type="button"
                    onClick={() => setWithdrawOpen(true)}
                    className="hidden sm:inline-flex min-h-[40px] px-3 py-1.5 rounded-full bg-[#154732] hover:bg-[#1D5C41] text-xs font-semibold text-[#F2D283] items-center gap-1.5 transition"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" />
                    Retirar
                  </button>
                )}

                {isAdmin && (
                  <Link
                    href="/admin"
                    className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-full bg-[#D9B35F]/20 border border-[#D9B35F]/40 text-xs font-semibold text-[#F2D283] inline-flex items-center gap-1"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Admin</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Cerrar sesión"
                  className="min-h-[40px] w-10 rounded-full bg-white/10 hover:bg-white/15 inline-flex items-center justify-center text-[#E4E9E6]"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-4 sm:pt-8 pb-24 space-y-5 relative z-10">
        {!authLoading && !isLoggedIn ? (
          /* Paso 1: Crear cuenta / Iniciar sesión */
          <section className="max-w-md mx-auto pt-2 sm:pt-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl bg-[#154732]/90 border border-[#D9B35F]/30 p-5 sm:p-8 shadow-ambient relative overflow-hidden"
            >
              <div className="text-center space-y-1.5 mb-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F2D283]">
                  Truco Cordobés en Vivo
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  {isSignUpMode ? 'Creá tu cuenta' : 'Ingresá para jugar'}
                </h1>
                <p className="text-xs text-[#E4E9E6]">
                  Armá mesas 1v1, 2v2 o salas privadas desde tu celular.
                </p>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                {isSignUpMode && (
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#E4E9E6] mb-1">
                      Nombre completo
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ej: Martín González"
                      className="w-full px-4 py-3 rounded-xl bg-white text-[#0E3324] text-base placeholder:text-[#4F6E61] focus:outline-none focus:ring-2 focus:ring-[#D9B35F]"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#E4E9E6] mb-1">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jugador@email.com"
                    className="w-full px-4 py-3 rounded-xl bg-white text-[#0E3324] text-base placeholder:text-[#4F6E61] focus:outline-none focus:ring-2 focus:ring-[#D9B35F]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#E4E9E6] mb-1">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full px-4 py-3 rounded-xl bg-white text-[#0E3324] text-base placeholder:text-[#4F6E61] focus:outline-none focus:ring-2 focus:ring-[#D9B35F]"
                  />
                </div>

                {authError && (
                  <p className="text-xs text-rose-200 bg-rose-500/20 px-3 py-2 rounded-lg">
                    {authError}
                  </p>
                )}
                {authNotice && (
                  <p className="text-xs text-emerald-100 bg-emerald-500/25 px-3 py-2 rounded-lg">
                    {authNotice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full min-h-[48px] py-3 rounded-full bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] font-bold text-sm shadow-lg transition disabled:opacity-60"
                >
                  {authSubmitting
                    ? 'Ingresando...'
                    : isSignUpMode
                    ? 'Registrarme y Entrar'
                    : 'Entrar al Lobby'}
                </button>
              </form>

              <div className="mt-4 pt-3 border-t border-white/10 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUpMode(!isSignUpMode);
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className="text-xs font-semibold text-[#F2D283] hover:underline py-1"
                >
                  {isSignUpMode
                    ? '¿Ya tenés cuenta? Iniciá sesión'
                    : '¿Sos nuevo? Creá tu cuenta gratis'}
                </button>
              </div>
            </motion.div>
          </section>
        ) : (
          /* Lobby principal mobile-first */
          <>
            {/* Banner de reconexión a partida en curso */}
            {reconnectMatch && (
              <div className="rounded-2xl bg-[#D9B35F]/20 border border-[#F2D283]/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#F2D283]">
                    Tenés una partida en curso
                  </p>
                  <p className="text-sm font-semibold">
                    Mesa {reconnectMatch.mode} ·{' '}
                    {reconnectMatch.buyInArs === 0
                      ? 'Gratis'
                      : formatARS(reconnectMatch.buyInArs)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setActiveMatch({ ...reconnectMatch, isPvp: true })
                  }
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] font-bold text-sm shadow-md"
                >
                  Volver a la Mesa
                </button>
              </div>
            )}

            {/* Banner de Sala de Espera (mesa creada o unida esperando rivales) */}
            {waitingMatch && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl bg-[#154732] border-2 border-[#D9B35F]/60 p-4 sm:p-5 shadow-ambient space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F2D283] animate-pulse" />
                      <span className="text-xs font-bold uppercase tracking-wider text-[#F2D283]">
                        {waitingMatch.isPrivate
                          ? 'Sala Privada en Espera'
                          : 'Mesa Pública en Espera'}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold">
                      {waitingMatch.mode} ·{' '}
                      {waitingMatch.buyInArs === 0
                        ? 'Gratis'
                        : `${formatARS(waitingMatch.buyInArs)} por jugador`}
                    </h2>
                    <p className="text-xs text-[#E4E9E6]">
                      Jugadores sentados:{' '}
                      <strong className="text-white tabular-nums">
                        {waitingMatch.seatsFilled}/{waitingMatch.maxSeats}
                      </strong>
                      . Arranca automáticamente cuando se llena.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCancelWaiting}
                    className="min-h-[40px] px-3 py-1.5 rounded-full bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{waitingMatch.isCreator ? 'Cancelar' : 'Salir'}</span>
                  </button>
                </div>

                {waitingMatch.isPrivate && waitingMatch.roomCode && (
                  <div className="rounded-xl bg-[#0E3324] border border-[#D9B35F]/30 p-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-[#E4E9E6]">
                        Compartí este código con tus amigos:
                      </p>
                      <p className="text-xl font-mono font-extrabold tracking-[0.2em] text-[#F2D283]">
                        {waitingMatch.roomCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyRoomCodeOrLink(waitingMatch.roomCode!)}
                      className="min-h-[42px] px-4 py-2 rounded-full bg-white text-[#0E3324] text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-700" />
                          ¡Link copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copiar invitación
                        </>
                      )}
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {/* INICIO */}
            {activeNav === 'inicio' && (
              <section className="space-y-4">
                <div className="rounded-2xl bg-[#154732]/90 border border-[#D9B35F]/30 p-5 sm:p-7 shadow-ambient space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F2D283]">
                        Inicio
                      </p>
                      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                        ¡Bienvenido, {userName}!
                      </h1>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#0E3324]/90 border border-[#D9B35F]/30 p-4 sm:p-5 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#9EB3A8]">
                      Saldo total en tu cuenta
                    </p>
                    <p className="text-3xl sm:text-4xl font-extrabold text-[#F2D283] tabular-nums">
                      {formatARS(balanceArs + lockedArs)}
                    </p>
                    <div className="flex flex-wrap gap-4 text-xs text-[#E4E9E6] pt-1">
                      <span>
                        Disponible:{' '}
                        <strong className="text-white tabular-nums">
                          {formatARS(balanceArs)}
                        </strong>
                      </span>
                      <span>
                        En mesa:{' '}
                        <strong className="text-[#F2D283] tabular-nums">
                          {formatARS(lockedArs)}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveNav('jugar')}
                      className="min-h-[48px] px-5 py-3 rounded-full bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] font-extrabold text-sm shadow-lg inline-flex items-center justify-center gap-2"
                    >
                      <Swords className="w-4 h-4" />
                      Ir a Jugar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDepositTarget({
                          amount: Math.max(500, effectiveStake || 1000),
                          tier: String(Math.max(500, effectiveStake || 1000)),
                        })
                      }
                      className="min-h-[48px] px-5 py-3 rounded-full bg-white text-[#0E3324] font-bold text-sm inline-flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Cargar Saldo
                    </button>
                    <button
                      type="button"
                      onClick={() => setWithdrawOpen(true)}
                      className="min-h-[48px] px-5 py-3 rounded-full bg-[#0E3324] border border-white/15 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
                    >
                      <ArrowDownToLine className="w-4 h-4 text-[#F2D283]" />
                      Retirar
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* CHAT */}
            {activeNav === 'chat' && (
              <GlobalChatTab userId={userId} userName={userName} />
            )}

            {/* RANKING */}
            {activeNav === 'ranking' && <RankingTab userId={userId} />}

            {/* PERFIL */}
            {activeNav === 'perfil' && (
              <ProfileTab
                userId={userId}
                userName={userName}
                balanceArs={balanceArs}
                defaultCbu={defaultCbu}
                defaultAlias={defaultAlias}
                onSavedPayout={(cbu, alias) => {
                  setDefaultCbu(cbu);
                  setDefaultAlias(alias);
                }}
                onOpenWithdraw={() => setWithdrawOpen(true)}
              />
            )}

            {/* JUGAR */}
            {activeNav === 'jugar' && (
              <>
            {/* Selector de pestañas en mobile */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#154732]/90 border border-white/10 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileTab('tables')}
                className={`min-h-[44px] rounded-xl text-sm font-bold transition ${
                  mobileTab === 'tables'
                    ? 'bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] shadow'
                    : 'text-[#E4E9E6]'
                }`}
              >
                Mesas Disponibles ({openTables.length})
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('create')}
                className={`min-h-[44px] rounded-xl text-sm font-bold transition ${
                  mobileTab === 'create'
                    ? 'bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] shadow'
                    : 'text-[#E4E9E6]'
                }`}
              >
                + Crear Mesa
              </button>
            </div>

            {lobbyError && (
              <div className="rounded-xl bg-rose-500/20 border border-rose-400/30 px-4 py-3 text-xs text-rose-100">
                {lobbyError}
              </div>
            )}

            {/* Layout principal: Desktop 2 columnas, Mobile por pestaña */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* COLUMNA IZQUIERDA: Crear Mesa */}
              <section
                className={`lg:col-span-5 rounded-2xl bg-[#154732]/85 border border-[#D9B35F]/25 p-4 sm:p-6 shadow-ambient space-y-5 ${
                  mobileTab === 'create' ? 'block' : 'hidden lg:block'
                }`}
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F2D283]">
                    Armar Partida
                  </p>
                  <h2 className="text-xl font-bold tracking-tight">
                    Crear Mesa o Sala Privada
                  </h2>
                </div>

                {/* 1. Modo */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#E4E9E6]">
                    1. Modalidad
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {MODE_OPTIONS.map((m) => {
                      const Icon = m.icon;
                      const active = createMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setCreateMode(m.id)}
                          className={`min-h-[54px] p-3 rounded-xl text-left border transition flex items-center gap-2.5 ${
                            active
                              ? 'bg-white text-[#0E3324] border-white shadow-md'
                              : 'bg-[#0E3324]/70 text-white border-white/10 hover:border-[#D9B35F]/40'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active ? 'text-[#154732]' : 'text-[#F2D283]'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold leading-tight">{m.title}</p>
                            <p
                              className={`text-[11px] truncate ${
                                active ? 'text-[#4F6E61]' : 'text-[#E4E9E6]/80'
                              }`}
                            >
                              {m.sub}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Pública o Privada */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#E4E9E6]">
                    2. Visibilidad
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPrivateRoom(false)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition ${
                        !isPrivateRoom
                          ? 'bg-white text-[#0E3324] border-white'
                          : 'bg-[#0E3324]/70 text-[#E4E9E6] border-white/10'
                      }`}
                    >
                      <Globe className="w-4 h-4" />
                      Mesa Pública
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPrivateRoom(true)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition ${
                        isPrivateRoom
                          ? 'bg-white text-[#0E3324] border-white'
                          : 'bg-[#0E3324]/70 text-[#E4E9E6] border-white/10'
                      }`}
                    >
                      <Lock className="w-4 h-4" />
                      Sala Privada
                    </button>
                  </div>
                </div>

                {/* 3. Monto en instancias de $500 hasta $100.000 + Otro monto */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#E4E9E6]">
                      3. Monto por jugador
                    </label>
                    <span className="text-sm font-extrabold text-[#F2D283] tabular-nums">
                      {effectiveStake === 0 ? 'Gratis ($0)' : formatARS(effectiveStake)}
                    </span>
                  </div>

                  {/* Selector rápido de montos */}
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_STAKES.map((amt) => {
                      const active = !customStakeMode && stakeAmount === amt;
                      return (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => {
                            setCustomStakeMode(false);
                            setStakeAmount(amt);
                          }}
                          className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums transition ${
                            active
                              ? 'bg-[#F2D283] text-[#0E3324]'
                              : 'bg-[#0E3324]/80 text-[#E4E9E6] border border-white/10 hover:border-[#D9B35F]/40'
                          }`}
                        >
                          {amt === 0 ? 'Gratis' : formatARS(amt)}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setCustomStakeMode(true)}
                      className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold transition ${
                        customStakeMode
                          ? 'bg-[#F2D283] text-[#0E3324]'
                          : 'bg-[#0E3324]/80 text-[#F2D283] border border-[#D9B35F]/35'
                      }`}
                    >
                      Elegir otro monto
                    </button>
                  </div>

                  {!customStakeMode ? (
                    <div className="rounded-xl bg-[#0E3324]/80 border border-white/10 p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setStakeAmount((prev) => Math.max(0, prev - 500))
                          }
                          className="min-h-[42px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Minus className="w-3.5 h-3.5" />
                          $500
                        </button>
                        <span className="text-base font-extrabold tabular-nums text-white">
                          {stakeAmount === 0 ? 'Gratis' : formatARS(stakeAmount)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setStakeAmount((prev) => Math.min(100000, prev + 500))
                          }
                          className="min-h-[42px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          $500
                        </button>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100000}
                        step={500}
                        value={stakeAmount}
                        onChange={(e) => setStakeAmount(Number(e.target.value))}
                        className="w-full accent-[#F2D283] cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-[#E4E9E6]/75 tabular-nums">
                        <span>$0</span>
                        <span>De a $500</span>
                        <span>$100.000</span>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-[#0E3324]/80 border border-[#D9B35F]/35 p-3 space-y-1.5">
                      <label className="block text-[11px] text-[#E4E9E6]">
                        Ingresá el monto que quieras jugar (sin límite, ARS):
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step="any"
                        value={customStakeInput}
                        onChange={(e) => setCustomStakeInput(e.target.value)}
                        placeholder="Ej: 150000"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white text-[#0E3324] text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F2D283]"
                      />
                    </div>
                  )}
                </div>

                {/* Flor toggle */}
                <button
                  type="button"
                  onClick={() => setFlorEnabled(!florEnabled)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0E3324]/70 border border-white/10 flex items-center justify-between text-xs"
                >
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <Flower2 className="w-4 h-4 text-[#F2D283]" />
                    Regla de Flor
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold ${
                      florEnabled
                        ? 'bg-[#F2D283] text-[#0E3324]'
                        : 'bg-white/10 text-[#E4E9E6]'
                    }`}
                  >
                    {florEnabled ? 'Con Flor' : 'Sin Flor'}
                  </span>
                </button>

                {/* Botón principal de crear o cargar saldo */}
                {effectiveStake > 0 && balanceArs < effectiveStake ? (
                  <button
                    type="button"
                    onClick={() =>
                      setDepositTarget({
                        amount: effectiveStake,
                        tier: String(effectiveStake),
                      })
                    }
                    className="w-full min-h-[50px] py-3 rounded-full bg-white text-[#0E3324] font-bold text-sm shadow-lg transition flex items-center justify-center gap-2"
                  >
                    <Wallet className="w-4 h-4" />
                    Cargar {formatARS(effectiveStake)} por Transferencia
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={creatingTable || Boolean(waitingMatch)}
                    onClick={handleCreateTable}
                    className="w-full min-h-[50px] py-3 rounded-full bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] font-extrabold text-sm shadow-lg transition disabled:opacity-50"
                  >
                    {creatingTable
                      ? 'Creando mesa...'
                      : waitingMatch
                      ? 'Ya estás esperando en una mesa'
                      : `Crear ${isPrivateRoom ? 'Sala Privada' : 'Mesa'} (${
                          effectiveStake === 0 ? 'Gratis' : formatARS(effectiveStake)
                        })`}
                  </button>
                )}
              </section>

              {/* COLUMNA DERECHA: Mesas Disponibles + Unirse por Código */}
              <section
                className={`lg:col-span-7 space-y-4 ${
                  mobileTab === 'tables' ? 'block' : 'hidden lg:block'
                }`}
              >
                {/* Unirse a Sala Privada por código */}
                <div className="rounded-2xl bg-[#154732]/85 border border-white/15 p-4 shadow-ambient">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F2D283] shrink-0">
                      <KeyRound className="w-4 h-4" />
                      <span>Sala Privada</span>
                    </div>
                    <div className="flex-1 flex gap-2">
                      <input
                        type="text"
                        maxLength={8}
                        value={roomCodeInput}
                        onChange={(e) =>
                          setRoomCodeInput(e.target.value.toUpperCase())
                        }
                        placeholder="Código (ej: A4F9C2)"
                        className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-white text-[#0E3324] text-base font-mono font-bold uppercase placeholder:text-[#4F6E61] placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#D9B35F]"
                      />
                      <button
                        type="button"
                        disabled={!roomCodeInput.trim() || Boolean(joiningTableId)}
                        onClick={() =>
                          handleJoinTable({ roomCode: roomCodeInput })
                        }
                        className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] font-bold text-sm shrink-0 disabled:opacity-50"
                      >
                        Entrar
                      </button>
                    </div>
                  </div>
                </div>

                {/* Lista de Mesas Abiertas */}
                <div className="rounded-2xl bg-[#154732]/85 border border-[#D9B35F]/25 p-4 sm:p-6 shadow-ambient space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F2D283]">
                        En Vivo
                      </p>
                      <h2 className="text-xl font-bold tracking-tight">
                        Mesas Disponibles
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={fetchOpenTables}
                      className="min-h-[40px] px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          loadingTables ? 'animate-spin' : ''
                        }`}
                      />
                      Actualizar
                    </button>
                  </div>

                  {/* Filtros */}
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {(
                      [
                        { id: 'all', label: 'Todas' },
                        { id: '1v1', label: '1v1' },
                        { id: '2v2', label: '2v2' },
                        { id: 'paid', label: 'Por ARS' },
                        { id: 'free', label: 'Gratis' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTableFilter(f.id)}
                        className={`min-h-[36px] px-3.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                          tableFilter === f.id
                            ? 'bg-white text-[#0E3324]'
                            : 'bg-[#0E3324]/70 text-[#E4E9E6] border border-white/10'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {filteredTables.length === 0 ? (
                    <div className="rounded-xl bg-[#0E3324]/60 border border-white/10 p-6 text-center space-y-3">
                      <p className="text-sm font-semibold text-white">
                        No hay mesas abiertas con este filtro ahora mismo.
                      </p>
                      <p className="text-xs text-[#E4E9E6]">
                        Creá una mesa 1v1 o 2v2 con el monto que quieras y va a aparecer acá al instante para otros jugadores.
                      </p>
                      <button
                        type="button"
                        onClick={() => setMobileTab('create')}
                        className="lg:hidden min-h-[44px] px-5 py-2.5 rounded-full bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] font-bold text-sm"
                      >
                        + Crear Primera Mesa
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredTables.map((t) => {
                        const isMine = t.created_by === userId;
                        const needsBalance =
                          t.buy_in_ars > 0 && balanceArs < t.buy_in_ars && !isMine;
                        return (
                          <div
                            key={t.id}
                            className="rounded-xl bg-[#0E3324]/80 border border-white/10 hover:border-[#D9B35F]/40 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-full bg-[#D9B35F]/20 text-[#F2D283] text-xs font-extrabold uppercase">
                                  {t.mode}
                                </span>
                                <span className="text-sm font-bold text-white truncate">
                                  Mesa de {t.creator_name}
                                </span>
                                <span className="text-[11px] text-[#E4E9E6]/80">
                                  · {t.flor_enabled ? 'Con Flor' : 'Sin Flor'}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-xs text-[#E4E9E6]">
                                <span>
                                  Apuesta:{' '}
                                  <strong className="text-[#F2D283] tabular-nums">
                                    {t.buy_in_ars === 0
                                      ? 'Gratis'
                                      : formatARS(t.buy_in_ars)}
                                  </strong>
                                </span>
                                {t.buy_in_ars > 0 && (
                                  <span className="tabular-nums text-[#E4E9E6]/80">
                                    Pozo: {formatARS(t.buy_in_ars * t.max_seats)}
                                  </span>
                                )}
                                <span className="tabular-nums">
                                  Lugares: <strong className="text-white">{t.seats_filled}/{t.max_seats}</strong>
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={joiningTableId === t.id}
                              onClick={() =>
                                handleJoinTable({
                                  matchId: t.id,
                                  requiredBuyIn: isMine ? 0 : t.buy_in_ars,
                                })
                              }
                              className={`min-h-[44px] px-5 py-2 rounded-full font-bold text-xs sm:text-sm shrink-0 transition ${
                                needsBalance
                                  ? 'bg-white text-[#0E3324]'
                                  : 'bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] shadow-md'
                              }`}
                            >
                              {joiningTableId === t.id
                                ? 'Entrando...'
                                : isMine
                                ? 'Tu Mesa'
                                : needsBalance
                                ? `Cargar ${formatARS(t.buy_in_ars)}`
                                : 'Unirse a Jugar'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Práctica Offline vs Bots */}
                <div className="rounded-2xl bg-[#154732]/65 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#0E3324] flex items-center justify-center shrink-0">
                      <Bot className="w-5 h-5 text-[#F2D283]" />
                    </div>
                    <div>
                      <p className="text-sm font-bold">Práctica vs Bots ({createMode})</p>
                      <p className="text-xs text-[#E4E9E6]">
                        Jugá al instante contra la máquina para entrenar sin apuestas.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveMatch({
                        matchId: `bot-${Date.now()}`,
                        mode: createMode,
                        poolTier: 'practice',
                        buyInArs: 0,
                        isPvp: false,
                      })
                    }
                    className="min-h-[44px] px-5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-bold text-white shrink-0"
                  >
                    Jugar vs Bots
                  </button>
                </div>
              </section>
            </div>
              </>
            )}
          </>
        )}

      </main>

      {isLoggedIn && (
        <nav
          aria-label="Navegación principal"
          className="fixed bottom-0 inset-x-0 z-40 bg-[#0E3324]/95 backdrop-blur-lg border-t border-white/15 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="max-w-2xl mx-auto grid grid-cols-5">
            {(
              [
                { id: 'inicio', label: 'Inicio', icon: Home },
                { id: 'chat', label: 'Chat', icon: MessageSquare },
                { id: 'jugar', label: 'Jugar', icon: Swords },
                { id: 'ranking', label: 'Ranking', icon: Trophy },
                { id: 'perfil', label: 'Perfil', icon: User },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`min-h-[58px] py-1.5 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition ${
                    active ? 'text-[#F2D283]' : 'text-[#9EB3A8] hover:text-white'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 ${
                      active ? 'text-[#F2D283]' : 'text-[#9EB3A8]'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      {depositTarget && (
        <TransferModal
          open={Boolean(depositTarget)}
          onClose={() => setDepositTarget(null)}
          amountArs={depositTarget.amount}
          poolTier={depositTarget.tier}
          gameMode={createMode}
          userId={userId}
          userName={userName}
          bankAlias={bankSettings.bank_alias}
          bankCvu={bankSettings.bank_cvu}
          bankHolder={bankSettings.bank_holder}
          onApprovedPlay={() => {
            setDepositTarget(null);
            if (userId) fetchWallet(userId);
          }}
        />
      )}

      <WithdrawalModal
        open={withdrawOpen}
        onClose={() => {
          setWithdrawOpen(false);
          if (userId) fetchWallet(userId);
        }}
        availableBalance={balanceArs}
        userId={userId}
        defaultCbu={defaultCbu}
        defaultAlias={defaultAlias}
      />
    </div>
  );
}
