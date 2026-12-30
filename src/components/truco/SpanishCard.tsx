'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Card, Rank, Suit } from '@/lib/truco/types';

interface SpanishCardProps {
  card?: Card;
  faceDown?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  highlighted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  slapRotation?: number;
  dealIndex?: number;
}

const SUIT_ACCENT: Record<Suit, string> = {
  espadas: '#2E6DB4',
  bastos: '#2E7D32',
  oro: '#C68B11',
  copas: '#C82333',
};

/**
 * Marco negro clásico de la baraja argentina Hachazo® con pinta en los bordes superior e inferior.
 */
function HachazoFrame({ suit }: { suit: Suit }) {
  const segments =
    suit === 'oro' ? 1 : suit === 'copas' ? 2 : suit === 'espadas' ? 3 : 4;

  const renderEdge = (pos: 'top' | 'bottom') => (
    <div
      className={`absolute left-1.5 right-1.5 flex gap-1 ${
        pos === 'top' ? 'top-1.5' : 'bottom-1.5'
      }`}
    >
      {Array.from({ length: segments }).map((_, i) => (
        <div
          key={i}
          className="h-[1.5px] flex-1 bg-[#1A1A1A]"
        />
      ))}
    </div>
  );

  return (
    <div className="pointer-events-none absolute inset-0">
      {renderEdge('top')}
      {renderEdge('bottom')}
      <div className="absolute top-1.5 bottom-1.5 left-1.5 w-[1.5px] bg-[#1A1A1A]" />
      <div className="absolute top-1.5 bottom-1.5 right-1.5 w-[1.5px] bg-[#1A1A1A]" />
    </div>
  );
}

/**
 * Ilustraciones estilo Hachazo® Plastificados (Naipes Españoles argentinos).
 */
function HachazoSuit({
  suit,
  className = 'w-4 h-4',
  ornate = false,
  inverted = false,
}: {
  suit: Suit;
  className?: string;
  ornate?: boolean;
  inverted?: boolean;
}) {
  const rotClass = inverted ? 'rotate-180' : '';

  if (suit === 'oro') {
    if (ornate) {
      // As de Oros estilo Hachazo: moneda coronada con banderas
      return (
        <svg viewBox="0 0 64 64" className={`${className} ${rotClass}`} fill="none">
          {/* Banderas laterales */}
          <path d="M14 16l10 10-8 10-6-8z" fill="#C82333" stroke="#1A1A1A" strokeWidth="1.4" />
          <path d="M50 16L40 26l8 10 6-8z" fill="#C82333" stroke="#1A1A1A" strokeWidth="1.4" />
          <path d="M10 24l12 6-6 12-6-6z" fill="#3B7CB8" stroke="#1A1A1A" strokeWidth="1.4" />
          <path d="M54 24l-12 6 6 12 6-6z" fill="#3B7CB8" stroke="#1A1A1A" strokeWidth="1.4" />
          {/* Corona superior */}
          <path d="M21 18c2-6 20-6 22 0l-2 4H23l-2-4z" fill="#387D44" stroke="#1A1A1A" strokeWidth="1.5" />
          <path d="M23 13l4-4 5 3 5-3 4 4" stroke="#F2C94C" strokeWidth="2.2" strokeLinecap="round" />
          {/* Moneda central */}
          <circle cx="32" cy="34" r="14" fill="#F2C94C" stroke="#1A1A1A" strokeWidth="1.8" />
          <circle cx="32" cy="34" r="10.5" fill="#F7DC6F" stroke="#1A1A1A" strokeWidth="1.2" strokeDasharray="2 1.5" />
          <circle cx="32" cy="34" r="5" fill="#D4AC0D" stroke="#1A1A1A" strokeWidth="1.1" />
          {/* Base pedestal */}
          <path d="M22 49h20l3 5H19l3-5z" fill="#C82333" stroke="#1A1A1A" strokeWidth="1.4" />
        </svg>
      );
    }

    // Oro estándar Hachazo: moneda amarilla con borde de púas solares y centro rojo
    return (
      <svg viewBox="0 0 48 48" className={`${className} ${rotClass}`} fill="none">
        <circle cx="24" cy="24" r="18" stroke="#1A1A1A" strokeWidth="1.8" strokeDasharray="2.2 2.2" />
        <circle cx="24" cy="24" r="15.5" fill="#F2C94C" stroke="#1A1A1A" strokeWidth="1.8" />
        <circle cx="24" cy="24" r="11.5" fill="#F9E076" stroke="#1A1A1A" strokeWidth="1.1" />
        <path
          d="M24 12.5l3 7.5h7.5l-6 4.8 2.2 7.2L24 27.5 17.3 32l2.2-7.2-6-4.8H21l3-7.5z"
          fill="#F2C94C"
          stroke="#1A1A1A"
          strokeWidth="1.1"
        />
        <circle cx="24" cy="24" r="2.6" fill="#C82333" stroke="#1A1A1A" strokeWidth="0.9" />
      </svg>
    );
  }

  if (suit === 'copas') {
    // Copa Hachazo: cáliz verde/dorado con boca roja
    return (
      <svg viewBox="0 0 48 48" className={`${className} ${rotClass}`} fill="none">
        <ellipse cx="24" cy="11" rx="12" ry="3.5" fill="#C82333" stroke="#1A1A1A" strokeWidth="1.7" />
        <path
          d="M12 11c0 10 4.5 17 12 17s12-7 12-17H12z"
          fill="#387D44"
          stroke="#1A1A1A"
          strokeWidth="1.7"
        />
        <path d="M18 14v11M24 14.5V28M30 14v11" stroke="#F2C94C" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M24 28v10" stroke="#387D44" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="24" cy="32" rx="4.5" ry="2.2" fill="#F2C94C" stroke="#1A1A1A" strokeWidth="1.3" />
        <path d="M14 40c2-3 18-3 20 0H14z" fill="#387D44" stroke="#1A1A1A" strokeWidth="1.7" />
      </svg>
    );
  }

  if (suit === 'espadas') {
    // Espada Hachazo: hoja celeste/azul, cruz dorada/verde y pomo rojo
    return (
      <svg viewBox="0 0 48 48" className={`${className} ${rotClass}`} fill="none">
        {ornate && (
          <>
            <path d="M10 29c-3-6-1-14 5-19" stroke="#387D44" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M38 29c3-6 1-14-5-19" stroke="#387D44" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}
        <path
          d="M24 4l4.5 8-2 19h-5l-2-19L24 4z"
          fill="#4A90D9"
          stroke="#1A1A1A"
          strokeWidth="1.7"
        />
        <path d="M24 6v24" stroke="#EAF2F8" strokeWidth="1.3" />
        <path
          d="M12 30c3 2.5 6 2 12 1.5 6 .5 9 1 12-1.5"
          stroke="#F2C94C"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M12 30c3 2.5 6 2 12 1.5 6 .5 9 1 12-1.5"
          stroke="#1A1A1A"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <circle cx="24" cy="36.5" r="4" fill="#C82333" stroke="#1A1A1A" strokeWidth="1.5" />
        <circle cx="24" cy="42.5" r="2.5" fill="#F2C94C" stroke="#1A1A1A" strokeWidth="1.3" />
      </svg>
    );
  }

  // Basto Hachazo: garrote nudoso verde con nudos amarillos y remate rojo
  return (
    <svg viewBox="0 0 48 48" className={`${className} ${rotClass}`} fill="none">
      <path
        d="M19.5 41c.6-7 .8-13 0-19-2.2-5.5-1-12.5 4.5-15.5 5.5 3 6.7 10 4.5 15.5-.8 6-.6 12 0 19h-9z"
        fill="#387D44"
        stroke="#1A1A1A"
        strokeWidth="1.7"
      />
      <circle cx="21" cy="14" r="2.2" fill="#F2C94C" stroke="#1A1A1A" strokeWidth="1.1" />
      <circle cx="27" cy="21" r="2.1" fill="#F2C94C" stroke="#1A1A1A" strokeWidth="1.1" />
      <circle cx="21.5" cy="29" r="2" fill="#F2C94C" stroke="#1A1A1A" strokeWidth="1.1" />
      {ornate && (
        <>
          <path d="M18 19c-3-1-5-3-6-5 2-.5 5 .5 6 3" fill="#4E9A51" stroke="#1A1A1A" strokeWidth="1.2" />
          <path d="M30 14c3-1 5-3 6-5-2-.5-5 .5-6 3" fill="#4E9A51" stroke="#1A1A1A" strokeWidth="1.2" />
        </>
      )}
      <path d="M17.5 41h13" stroke="#C82333" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function TraditionalCourtFigure({
  rank,
  suit,
  size,
}: {
  rank: Rank;
  suit: Suit;
  size: 'sm' | 'md' | 'lg';
}) {
  const accent = SUIT_ACCENT[suit];
  const boxSize = size === 'sm' ? 'w-9 h-12' : size === 'lg' ? 'w-16 h-24' : 'w-13 h-18';

  return (
    <div
      className={`${boxSize} rounded border border-[#1A1A1A]/40 flex flex-col items-center justify-between p-0.5 bg-[#FFFDF7]`}
    >
      <svg viewBox="0 0 40 44" className="w-full h-full" fill="none">
        {rank === 12 && (
          <>
            <path d="M11 14l3-7 6 4 6-4 3 7H11z" fill="#F2C94C" stroke="#1A1A1A" strokeWidth="1.5" />
            <circle cx="20" cy="20" r="5" fill="#F5CBA7" stroke="#1A1A1A" strokeWidth="1.4" />
            <path d="M15 21c1 4 9 4 10 0" fill="#1A1A1A" />
            <path d="M10 40c1-9 4-13 10-13s9 4 10 13H10z" fill={accent} stroke="#1A1A1A" strokeWidth="1.4" />
            <path d="M20 27v13" stroke="#F2C94C" strokeWidth="1.6" />
          </>
        )}
        {rank === 11 && (
          <>
            <path
              d="M12 38c0-7 3-11 7-13l-2-7 5-3 3 4c3 1 5 4 5 9l-3 10H12z"
              fill="#C82333"
              stroke="#1A1A1A"
              strokeWidth="1.5"
            />
            <circle cx="20" cy="11" r="3.8" fill="#F5CBA7" stroke="#1A1A1A" strokeWidth="1.3" />
            <path d="M16 9h8l-1-3h-6l-1 3z" fill="#3B7CB8" />
            <path d="M24 22l6-4" stroke="#F2C94C" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}
        {rank === 10 && (
          <>
            <path d="M13 13c2-3 12-3 14 0H13z" fill="#C82333" stroke="#1A1A1A" strokeWidth="1.3" />
            <circle cx="20" cy="18" r="4.5" fill="#F5CBA7" stroke="#1A1A1A" strokeWidth="1.3" />
            <path d="M12 40l2-15h12l2 15H12z" fill="#3B7CB8" stroke="#1A1A1A" strokeWidth="1.4" />
            <path d="M14 30h12" stroke="#F2C94C" strokeWidth="1.8" />
          </>
        )}
      </svg>
      <div className="flex items-center justify-center">
        <HachazoSuit suit={suit} className={size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'} />
      </div>
    </div>
  );
}

function TraditionalCenter({
  rank,
  suit,
  size,
}: {
  rank: Rank;
  suit: Suit;
  size: 'sm' | 'md' | 'lg';
}) {
  if (rank >= 10) {
    return <TraditionalCourtFigure rank={rank} suit={suit} size={size} />;
  }

  if (rank === 1) {
    return (
      <HachazoSuit
        suit={suit}
        ornate
        className={size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-18 h-18' : 'w-14 h-14'}
      />
    );
  }

  const pipSize = size === 'sm' ? 'w-3 h-3' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  if (rank === 2) {
    return (
      <div className="flex flex-col items-center justify-between h-full py-1">
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} inverted />
      </div>
    );
  }

  if (rank === 3) {
    return (
      <div className="flex flex-col items-center justify-between h-full py-0.5">
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} inverted />
      </div>
    );
  }

  if (rank === 4) {
    return (
      <div className="grid grid-cols-2 gap-x-2 gap-y-2">
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} inverted />
        <HachazoSuit suit={suit} className={pipSize} inverted />
      </div>
    );
  }

  if (rank === 5) {
    return (
      <div className="relative flex items-center justify-center">
        <div className="grid grid-cols-2 gap-x-2.5 gap-y-2.5">
          <HachazoSuit suit={suit} className={pipSize} />
          <HachazoSuit suit={suit} className={pipSize} />
          <HachazoSuit suit={suit} className={pipSize} inverted />
          <HachazoSuit suit={suit} className={pipSize} inverted />
        </div>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <HachazoSuit suit={suit} className={pipSize} />
        </div>
      </div>
    );
  }

  if (rank === 6) {
    return (
      <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} inverted />
        <HachazoSuit suit={suit} className={pipSize} inverted />
      </div>
    );
  }

  // 7
  return (
    <div className="relative flex items-center justify-center">
      <div className="grid grid-cols-2 gap-x-2.5 gap-y-0.5">
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} />
        <HachazoSuit suit={suit} className={pipSize} inverted />
        <HachazoSuit suit={suit} className={pipSize} inverted />
      </div>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none -translate-y-1.5">
        <HachazoSuit suit={suit} className={pipSize} />
      </div>
    </div>
  );
}

export function SpanishCard({
  card,
  faceDown = false,
  onClick,
  disabled = false,
  highlighted = false,
  size = 'md',
  slapRotation = 0,
  dealIndex = 0,
}: SpanishCardProps) {
  const dims =
    size === 'sm'
      ? 'w-14 h-20 rounded-[7px]'
      : size === 'lg'
      ? 'w-24 h-36 sm:w-28 sm:h-40 rounded-[10px]'
      : 'w-20 h-28 sm:w-22 sm:h-32 rounded-[9px]';

  if (faceDown || !card) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -12, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24, delay: dealIndex * 0.05 }}
        className={`${dims} relative select-none bg-white p-1 shadow-md flex items-center justify-center overflow-hidden border border-[#D4D4D4]`}
      >
        <div className="w-full h-full rounded-[5px] bg-[#2C6EA8] border border-white/60 bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.16)_0px,rgba(255,255,255,0.16)_1.5px,transparent_1.5px,transparent_5px),repeating-linear-gradient(-45deg,rgba(255,255,255,0.16)_0px,rgba(255,255,255,0.16)_1.5px,transparent_1.5px,transparent_5px)] flex items-center justify-center">
          <div className="px-1.5 py-0.5 rounded bg-white border border-[#2C6EA8] shadow-xs">
            <span className="block text-[7px] font-black tracking-[0.1em] text-[#2C6EA8] uppercase">
              HACHAZO
            </span>
          </div>
        </div>
      </motion.div>
    );
  }

  const isAnchoBravo =
    card.rank === 1 && (card.suit === 'espadas' || card.suit === 'bastos');

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled || !onClick}
      title={card.label}
      initial={{ opacity: 0, y: -18, scale: 0.9, rotate: slapRotation }}
      animate={{ opacity: 1, y: 0, scale: 1, rotate: slapRotation }}
      whileHover={
        onClick && !disabled
          ? { y: -10, scale: 1.04, transition: { type: 'spring', stiffness: 400, damping: 20 } }
          : undefined
      }
      whileTap={onClick && !disabled ? { scale: 0.96 } : undefined}
      transition={{ type: 'spring', stiffness: 340, damping: 24, delay: dealIndex * 0.06 }}
      style={{
        boxShadow: isAnchoBravo
          ? '0 8px 24px rgba(242,210,131,0.5)'
          : highlighted
          ? '0 10px 24px rgba(217,179,95,0.4)'
          : '0 4px 12px rgba(0,0,0,0.32)',
      }}
      className={`${dims} relative select-none bg-white text-[#1A1A1A] border transition-shadow flex flex-col justify-between p-2 ${
        isAnchoBravo
          ? 'border-[#D9B35F] ring-2 ring-[#F2D283]/90'
          : highlighted
          ? 'border-[#D9B35F] ring-2 ring-[#F2D283]/80'
          : 'border-[#D4D4D4]'
      } ${onClick && !disabled ? 'cursor-pointer' : 'cursor-default'}`}
    >
      {/* Classic Hachazo® Black Frame + Pinta */}
      <HachazoFrame suit={card.suit} />

      {/* Top-left black serif index + mini suit */}
      <div className="relative z-10 flex items-start justify-start leading-none pl-0.5 pt-0.5">
        <div className="flex flex-col items-center leading-none">
          <span className="font-serif font-bold text-xs sm:text-sm tabular-nums tracking-tighter text-[#1A1A1A]">
            {card.rank}
          </span>
          <HachazoSuit suit={card.suit} className="w-2.5 h-2.5 mt-0.5" />
        </div>
      </div>

      {/* Hachazo Suit Illustration */}
      <div className="relative z-10 flex items-center justify-center flex-1 py-0.5">
        <TraditionalCenter rank={card.rank} suit={card.suit} size={size} />
      </div>

      {/* Bottom-right inverted black serif index + mini suit */}
      <div className="relative z-10 flex items-start justify-start leading-none pl-0.5 pt-0.5 rotate-180">
        <div className="flex flex-col items-center leading-none">
          <span className="font-serif font-bold text-xs sm:text-sm tabular-nums tracking-tighter text-[#1A1A1A]">
            {card.rank}
          </span>
          <HachazoSuit suit={card.suit} className="w-2.5 h-2.5 mt-0.5" />
        </div>
      </div>
    </motion.button>
  );
}
