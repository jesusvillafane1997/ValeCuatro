'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

interface ChatMessage {
  id: string;
  user_id: string;
  display_name: string;
  message: string;
  created_at: string;
}

export function GlobalChatTab({
  userId,
  userName,
}: {
  userId: string;
  userName: string;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const supabaseReady = isSupabaseConfigured();

  const fetchMessages = useCallback(async () => {
    if (!supabaseReady) return;
    const supabase = createClient();
    const { data } = await supabase
      .from('global_chat_messages')
      .select('id, user_id, display_name, message, created_at')
      .order('created_at', { ascending: false })
      .limit(60);

    if (data) {
      setMessages([...data].reverse());
    }
  }, [supabaseReady]);

  useEffect(() => {
    fetchMessages();
    if (!supabaseReady) return;
    const supabase = createClient();

    const channel = supabase
      .channel('global-chat-room')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'global_chat_messages',
        },
        (payload) => {
          const msg = payload.new as ChatMessage;
          setMessages((prev) =>
            prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
          );
        }
      )
      .subscribe();

    const poll = setInterval(fetchMessages, 5000);
    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [supabaseReady, fetchMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !supabaseReady || !userId) return;

    setSending(true);
    setError(null);
    const supabase = createClient();
    const { error: insertErr } = await supabase
      .from('global_chat_messages')
      .insert({
        user_id: userId,
        display_name: userName,
        message: trimmed,
      });

    if (insertErr) {
      setError(insertErr.message);
    } else {
      setText('');
    }
    setSending(false);
  };

  return (
    <section className="rounded-2xl bg-[#154732]/85 border border-[#D9B35F]/25 p-4 sm:p-6 shadow-ambient flex flex-col h-[calc(100dvh-195px)] min-h-[420px]">
      <div className="flex items-center justify-between pb-3 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#F2D283]" />
          <div>
            <h2 className="text-lg font-bold leading-tight">Chat Global</h2>
            <p className="text-[11px] text-[#E4E9E6]">
              Charlá con todos los jugadores conectados en Vale Cuatro
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#F2D283] bg-[#0E3324] px-2.5 py-1 rounded-full">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          En vivo
        </span>
      </div>

      <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center text-xs text-[#E4E9E6]/80 px-4">
            Todavía no hay mensajes. ¡Rompé el hielo y saludá a la mesa!
          </div>
        ) : (
          messages.map((m) => {
            const isMine = m.user_id === userId;
            const time = new Date(m.created_at).toLocaleTimeString('es-AR', {
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                    isMine
                      ? 'bg-[#D9B35F] text-[#0E3324] rounded-br-sm'
                      : 'bg-[#0E3324]/90 text-white border border-white/10 rounded-bl-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-0.5">
                    <span
                      className={`text-[11px] font-bold ${
                        isMine ? 'text-[#0E3324]/80' : 'text-[#F2D283]'
                      }`}
                    >
                      {isMine ? 'Vos' : m.display_name}
                    </span>
                    <span
                      className={`text-[10px] tabular-nums ${
                        isMine ? 'text-[#0E3324]/70' : 'text-[#9EB3A8]'
                      }`}
                    >
                      {time}
                    </span>
                  </div>
                  <p className="leading-snug break-words">{m.message}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <p className="text-xs text-rose-200 bg-rose-500/20 px-3 py-1.5 rounded-lg mb-2 shrink-0">
          {error}
        </p>
      )}

      <form
        onSubmit={handleSend}
        className="pt-2 border-t border-white/10 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escribí un mensaje..."
          className="flex-1 min-w-0 px-4 py-2.5 rounded-full bg-white text-[#0E3324] text-base placeholder:text-[#4F6E61] focus:outline-none focus:ring-2 focus:ring-[#D9B35F]"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="min-h-[44px] min-w-[44px] px-4 rounded-full bg-gradient-to-r from-[#D9B35F] to-[#F2D283] text-[#0E3324] font-bold text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Enviar</span>
        </button>
      </form>
    </section>
  );
}
