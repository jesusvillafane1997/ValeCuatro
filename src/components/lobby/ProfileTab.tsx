'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  History,
  ShieldCheck,
  LifeBuoy,
  Landmark,
  Trophy,
  CheckCircle2,
  ArrowDownToLine,
  Send,
  KeyRound,
} from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { formatARS } from '@/lib/format';

type ProfileSection = 'historial' | 'seguridad' | 'soporte' | 'cobro';

interface ProfileStats {
  matches_played: number;
  wins: number;
  losses: number;
  win_rate: number;
  total_won_ars: number;
  recent_matches: {
    id: string;
    mode: string;
    buy_in_ars: number;
    status: string;
    winner_team: string | null;
    my_team: string;
    won: boolean;
    created_at: string;
  }[];
}

interface WalletTx {
  id: string;
  type: string;
  amount_ars: number;
  description: string;
  created_at: string;
}

interface SupportTicket {
  id: string;
  subject: string;
  message: string;
  status: string;
  admin_reply: string | null;
  created_at: string;
}

export function ProfileTab({
  userId,
  userName,
  balanceArs,
  defaultCbu,
  defaultAlias,
  onSavedPayout,
  onOpenWithdraw,
}: {
  userId: string;
  userName: string;
  balanceArs: number;
  defaultCbu: string;
  defaultAlias: string;
  onSavedPayout: (cbu: string, alias: string) => void;
  onOpenWithdraw: () => void;
}) {
  const [section, setSection] = useState<ProfileSection>('historial');
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [txs, setTxs] = useState<WalletTx[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  // 2FA (Supabase Auth MFA TOTP)
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaEnrolling, setMfaEnrolling] = useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaMsg, setMfaMsg] = useState<string | null>(null);
  const [mfaErr, setMfaErr] = useState<string | null>(null);
  const [mfaBusy, setMfaBusy] = useState(false);

  // Soporte
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');
  const [ticketSaving, setTicketSaving] = useState(false);
  const [ticketNotice, setTicketNotice] = useState<string | null>(null);

  // Métodos de Cobro
  const [cbuInput, setCbuInput] = useState(defaultCbu);
  const [aliasInput, setAliasInput] = useState(defaultAlias);
  const [payoutSaving, setPayoutSaving] = useState(false);
  const [payoutNotice, setPayoutNotice] = useState<string | null>(null);

  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    setCbuInput(defaultCbu);
    setAliasInput(defaultAlias);
  }, [defaultCbu, defaultAlias]);

  const loadProfileData = useCallback(async () => {
    if (!supabaseReady || !userId) return;
    const supabase = createClient();

    const [{ data: statsData }, { data: txData }, { data: ticketData }, { data: mfaData }] =
      await Promise.all([
        supabase.rpc('get_my_profile_stats'),
        supabase
          .from('wallet_transactions')
          .select('id, type, amount_ars, description, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('support_tickets')
          .select('id, subject, message, status, admin_reply, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase.auth.mfa.listFactors(),
      ]);

    if (statsData) setStats(statsData as ProfileStats);
    if (txData) setTxs(txData as WalletTx[]);
    if (ticketData) setTickets(ticketData as SupportTicket[]);
    const verifiedTotp = mfaData?.totp?.find((f) => f.status === 'verified');
    setMfaFactorId(verifiedTotp?.id ?? null);
  }, [supabaseReady, userId]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  const handleStart2FA = async () => {
    if (!supabaseReady) return;
    setMfaBusy(true);
    setMfaErr(null);
    setMfaMsg(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: 'Vale Cuatro 2FA',
    });
    if (error || !data) {
      setMfaErr(error?.message || 'No se pudo iniciar la activación 2FA.');
    } else {
      setMfaEnrolling({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
    }
    setMfaBusy(false);
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaEnrolling || !supabaseReady) return;
    setMfaBusy(true);
    setMfaErr(null);
    const supabase = createClient();
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: mfaEnrolling.factorId,
      code: mfaCode.trim(),
    });
    if (error) {
      setMfaErr('Código inválido. Revisá tu app de autenticación e intentá de nuevo.');
    } else {
      setMfaFactorId(mfaEnrolling.factorId);
      setMfaEnrolling(null);
      setMfaCode('');
      setMfaMsg('Autenticación en 2 pasos (2FA) activada correctamente.');
    }
    setMfaBusy(false);
  };

  const handleDisable2FA = async () => {
    if (!mfaFactorId || !supabaseReady) return;
    setMfaBusy(true);
    setMfaErr(null);
    setMfaMsg(null);
    const supabase = createClient();
    const { error } = await supabase.auth.mfa.unenroll({ factorId: mfaFactorId });
    if (error) {
      setMfaErr(error.message);
    } else {
      setMfaFactorId(null);
      setMfaMsg('2FA desactivado.');
    }
    setMfaBusy(false);
  };

  const handleSendTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseReady || !userId) return;
    setTicketSaving(true);
    setTicketNotice(null);
    const supabase = createClient();
    const { error } = await supabase.from('support_tickets').insert({
      user_id: userId,
      subject: ticketSubject.trim(),
      message: ticketMsg.trim(),
      status: 'open',
    });
    if (error) {
      setTicketNotice(error.message);
    } else {
      setTicketSubject('');
      setTicketMsg('');
      setTicketNotice('Consulta enviada. Te responderemos a la brevedad.');
      loadProfileData();
    }
    setTicketSaving(false);
  };

  const handleSavePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseReady || !userId) return;
    setPayoutSaving(true);
    setPayoutNotice(null);
    const supabase = createClient();
    const { error } = await supabase
      .from('profiles')
      .update({
        default_cbu_cvu: cbuInput.trim(),
        default_alias: aliasInput.trim(),
      })
      .eq('id', userId);

    if (error) {
      setPayoutNotice(error.message);
    } else {
      onSavedPayout(cbuInput.trim(), aliasInput.trim());
      setPayoutNotice('Método de cobro guardado.');
    }
    setPayoutSaving(false);
  };

  return (
    <div className="space-y-4">
      {/* Estadísticas totales de partidas */}
      <section className="rounded-2xl bg-[#154732]/85 border border-[#D9B35F]/25 p-4 sm:p-6 shadow-ambient space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F2D283]">
              Tu Perfil
            </p>
            <h2 className="text-xl font-bold tracking-tight">{userName}</h2>
          </div>
          <Trophy className="w-6 h-6 text-[#F2D283]" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl bg-[#0E3324]/85 border border-white/10 p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#9EB3A8]">
              Partidas
            </p>
            <p className="text-lg font-extrabold tabular-nums">
              {stats?.matches_played ?? 0}
            </p>
          </div>
          <div className="rounded-xl bg-[#0E3324]/85 border border-white/10 p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#9EB3A8]">
              Ganadas / Perdidas
            </p>
            <p className="text-lg font-extrabold tabular-nums">
              <span className="text-emerald-300">{stats?.wins ?? 0}</span>
              <span className="text-white/40 mx-1">/</span>
              <span className="text-rose-300">{stats?.losses ?? 0}</span>
            </p>
          </div>
          <div className="rounded-xl bg-[#0E3324]/85 border border-white/10 p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#9EB3A8]">
              Efectividad
            </p>
            <p className="text-lg font-extrabold tabular-nums text-[#F2D283]">
              {stats?.win_rate ?? 0}%
            </p>
          </div>
          <div className="rounded-xl bg-[#0E3324]/85 border border-white/10 p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#9EB3A8]">
              Total Ganado
            </p>
            <p className="text-lg font-extrabold tabular-nums text-[#F2D283]">
              {formatARS(stats?.total_won_ars ?? 0)}
            </p>
          </div>
        </div>
      </section>

      {/* Sub-navegación interna del Perfil */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(
          [
            { id: 'historial', label: 'Historial', icon: History },
            { id: 'seguridad', label: 'Seguridad (2FA)', icon: ShieldCheck },
            { id: 'soporte', label: 'Soporte', icon: LifeBuoy },
            { id: 'cobro', label: 'Métodos de Cobro', icon: Landmark },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition ${
                active
                  ? 'bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] border-transparent shadow'
                  : 'bg-[#154732]/75 text-[#E4E9E6] border-white/10'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Historial */}
      {section === 'historial' && (
        <section className="rounded-2xl bg-[#154732]/85 border border-white/15 p-4 sm:p-6 space-y-5">
          <div className="space-y-2.5">
            <h3 className="text-base font-bold">Últimas Partidas</h3>
            {!stats?.recent_matches?.length ? (
              <p className="text-xs text-[#E4E9E6]/80">
                Todavía no jugaste partidas en Vale Cuatro.
              </p>
            ) : (
              <div className="space-y-2">
                {stats.recent_matches.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl bg-[#0E3324]/80 border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white uppercase">
                        {m.mode} ·{' '}
                        {m.buy_in_ars === 0 ? 'Gratis' : formatARS(m.buy_in_ars)}
                      </p>
                      <p className="text-[11px] text-[#9EB3A8]">
                        {new Date(m.created_at).toLocaleDateString('es-AR')}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full font-bold text-[11px] ${
                        m.status === 'finished' || m.status === 'completed'
                          ? m.won
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : 'bg-rose-500/20 text-rose-200'
                          : 'bg-[#D9B35F]/20 text-[#F2D283]'
                      }`}
                    >
                      {m.status === 'finished' || m.status === 'completed'
                        ? m.won
                          ? 'Ganada'
                          : 'Perdida'
                        : m.status === 'playing'
                        ? 'En curso'
                        : m.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-3 border-t border-white/10">
            <h3 className="text-base font-bold">Movimientos de Billetera</h3>
            {txs.length === 0 ? (
              <p className="text-xs text-[#E4E9E6]/80">
                Sin movimientos registrados.
              </p>
            ) : (
              <div className="space-y-2">
                {txs.map((tx) => (
                  <div
                    key={tx.id}
                    className="rounded-xl bg-[#0E3324]/80 border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">
                        {tx.description}
                      </p>
                      <p className="text-[11px] text-[#9EB3A8]">
                        {new Date(tx.created_at).toLocaleString('es-AR')}
                      </p>
                    </div>
                    <span
                      className={`font-extrabold tabular-nums shrink-0 ${
                        tx.amount_ars >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {tx.amount_ars >= 0 ? '+' : ''}
                      {formatARS(tx.amount_ars)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. Seguridad (2FA) */}
      {section === 'seguridad' && (
        <section className="rounded-2xl bg-[#154732]/85 border border-white/15 p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-[#F2D283]" />
            <div>
              <h3 className="text-base font-bold">
                Autenticación en Dos Pasos (2FA)
              </h3>
              <p className="text-xs text-[#E4E9E6]">
                Protegé tu cuenta y tu saldo con Google Authenticator o Authy.
              </p>
            </div>
          </div>

          {mfaMsg && (
            <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/30 px-3.5 py-2.5 text-xs text-emerald-100">
              {mfaMsg}
            </div>
          )}
          {mfaErr && (
            <div className="rounded-xl bg-rose-500/20 border border-rose-400/30 px-3.5 py-2.5 text-xs text-rose-100">
              {mfaErr}
            </div>
          )}

          {mfaFactorId ? (
            <div className="rounded-xl bg-[#0E3324]/85 border border-emerald-400/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-bold text-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                2FA Activo en tu cuenta
              </div>
              <button
                type="button"
                disabled={mfaBusy}
                onClick={handleDisable2FA}
                className="min-h-[42px] px-4 py-2 rounded-full bg-rose-500/20 text-rose-200 text-xs font-bold"
              >
                Desactivar 2FA
              </button>
            </div>
          ) : mfaEnrolling ? (
            <form
              onSubmit={handleVerify2FA}
              className="rounded-xl bg-[#0E3324]/85 border border-[#D9B35F]/35 p-4 space-y-3 text-center"
            >
              <p className="text-xs text-[#E4E9E6]">
                Escaneá este QR con tu app de autenticación (Google Authenticator / Authy):
              </p>
              <div className="bg-white p-3 rounded-xl inline-block mx-auto">
                <img
                  src={mfaEnrolling.qrCode}
                  alt="QR 2FA"
                  className="w-40 h-40"
                />
              </div>
              <p className="text-[11px] font-mono text-[#F2D283] break-all">
                Clave manual: {mfaEnrolling.secret}
              </p>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder="Código de 6 dígitos"
                className="w-full max-w-xs mx-auto block px-4 py-2.5 rounded-xl bg-white text-[#0E3324] text-base text-center font-mono font-bold tracking-widest"
              />
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setMfaEnrolling(null)}
                  className="min-h-[42px] px-4 rounded-full bg-white/10 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={mfaBusy}
                  className="min-h-[42px] px-5 rounded-full bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] text-xs font-bold"
                >
                  Confirmar Código
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              disabled={mfaBusy}
              onClick={handleStart2FA}
              className="min-h-[46px] px-6 py-2.5 rounded-full bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] font-bold text-sm"
            >
              Activar 2FA ahora
            </button>
          )}
        </section>
      )}

      {/* 3. Soporte */}
      {section === 'soporte' && (
        <section className="rounded-2xl bg-[#154732]/85 border border-white/15 p-4 sm:p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold">Centro de Soporte</h3>
            <p className="text-xs text-[#E4E9E6]">
              ¿Tuviste algún problema con una mesa o transferencia? Escribinos.
            </p>
          </div>

          <form onSubmit={handleSendTicket} className="space-y-3">
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              placeholder="Asunto (ej: Consulta sobre depósito)"
              className="w-full px-4 py-2.5 rounded-xl bg-white text-[#0E3324] text-base placeholder:text-[#4F6E61]"
            />
            <textarea
              required
              minLength={5}
              maxLength={2000}
              rows={3}
              value={ticketMsg}
              onChange={(e) => setTicketMsg(e.target.value)}
              placeholder="Contanos qué pasó..."
              className="w-full px-4 py-2.5 rounded-xl bg-white text-[#0E3324] text-base placeholder:text-[#4F6E61]"
            />
            {ticketNotice && (
              <p className="text-xs text-[#F2D283]">{ticketNotice}</p>
            )}
            <button
              type="submit"
              disabled={ticketSaving}
              className="min-h-[44px] px-6 py-2.5 rounded-full bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] font-bold text-sm inline-flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              {ticketSaving ? 'Enviando...' : 'Enviar Consulta'}
            </button>
          </form>

          {tickets.length > 0 && (
            <div className="pt-3 border-t border-white/10 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#F2D283]">
                Tus Consultas
              </h4>
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl bg-[#0E3324]/80 border border-white/10 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-white">{t.subject}</strong>
                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] text-[#F2D283]">
                      {t.status}
                    </span>
                  </div>
                  <p className="text-[#E4E9E6]/90">{t.message}</p>
                  {t.admin_reply && (
                    <p className="text-emerald-200 bg-emerald-500/15 px-2.5 py-1.5 rounded-lg mt-1">
                      Respuesta: {t.admin_reply}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 4. Métodos de Cobro */}
      {section === 'cobro' && (
        <section className="rounded-2xl bg-[#154732]/85 border border-white/15 p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">Métodos de Cobro</h3>
              <p className="text-xs text-[#E4E9E6]">
                Guardá tu CBU/CVU y Alias para retirar tus premios más rápido.
              </p>
            </div>
            {balanceArs > 0 && (
              <button
                type="button"
                onClick={onOpenWithdraw}
                className="min-h-[40px] px-4 py-2 rounded-full bg-white text-[#0E3324] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                Retirar {formatARS(balanceArs)}
              </button>
            )}
          </div>

          <form onSubmit={handleSavePayout} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#E4E9E6] mb-1">
                CBU / CVU (22 dígitos)
              </label>
              <input
                type="text"
                value={cbuInput}
                onChange={(e) => setCbuInput(e.target.value)}
                placeholder="00000031000..."
                className="w-full px-4 py-2.5 rounded-xl bg-white text-[#0E3324] text-base font-mono placeholder:text-[#4F6E61]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#E4E9E6] mb-1">
                Alias bancario o billetera
              </label>
              <input
                type="text"
                value={aliasInput}
                onChange={(e) => setAliasInput(e.target.value)}
                placeholder="mi.alias.mp"
                className="w-full px-4 py-2.5 rounded-xl bg-white text-[#0E3324] text-base placeholder:text-[#4F6E61]"
              />
            </div>
            {payoutNotice && (
              <p className="text-xs text-[#F2D283]">{payoutNotice}</p>
            )}
            <button
              type="submit"
              disabled={payoutSaving}
              className="min-h-[44px] px-6 py-2.5 rounded-full bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] font-bold text-sm"
            >
              {payoutSaving ? 'Guardando...' : 'Guardar Método de Cobro'}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
