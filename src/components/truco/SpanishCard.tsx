'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { getHachazoCardAssetPaths } from '@/lib/cards';
import { Card, Rank, Suit } from '@/lib/truco/types';

export interface SpanishCardProps {
  card?: Card;
  suit?: Suit;
  value?: Rank;
  faceDown?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  highlighted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  slapRotation?: number;
  dealIndex?: number;
}

// Flat 4-color Hachazo Plastificados palette (zero gradients)
const INK = '#111111';
const YELLOW = '#FACC15';
const RED = '#DC2626';
const GREEN = '#16A34A';
const BLUE = '#38BDF8';

/**
 * "La Pinta" — thin solid black rectangular inner border with suit-signaling breaks:
 * Oros: unbroken (0 breaks), Copas: 1 break, Espadas: 2 breaks, Bastos: 3 breaks.
 */
function LaPintaFrame({ suit }: { suit: Suit }) {
  const segments =
    suit === 'oro' ? 1 : suit === 'copas' ? 2 : suit === 'espadas' ? 3 : 4;

  const renderEdge = (pos: 'top' | 'bottom') => (
    <div
      className={`absolute left-1.5 right-1.5 flex gap-1 ${
        pos === 'top' ? 'top-1.5' : 'bottom-1.5'
      }`}
    >
      {Array.from({ length: segments }).map((_, i) => (
        <div key={i} className="h-[1.5px] flex-1 bg-[#111111]" />
      ))}
    </div>
  );

  return (
    <div className="pointer-events-none absolute inset-0">
      {renderEdge('top')}
      {renderEdge('bottom')}
      <div className="absolute top-1.5 bottom-1.5 left-1.5 w-[1.5px] bg-[#111111]" />
      <div className="absolute top-1.5 bottom-1.5 right-1.5 w-[1.5px] bg-[#111111]" />
    </div>
  );
}

/**
 * Flat 4-color ink line-art illustrations replicating classic Hachazo Plastificados.
 */
function HachazoSuitArt({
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
      // 1 de Oros: crowned profile medallion, crimson/yellow flags, green-and-red crown
      return (
        <svg viewBox="0 0 64 64" className={`${className} ${rotClass}`} fill="none">
          {/* Draped crimson & yellow flags */}
          <path d="M12 16l13 11-7 10-8-8z" fill={RED} stroke={INK} strokeWidth="1.6" />
          <path d="M52 16L39 27l7 10 8-8z" fill={RED} stroke={INK} strokeWidth="1.6" />
          <path d="M9 26l14 5-5 12-9-5z" fill={YELLOW} stroke={INK} strokeWidth="1.6" />
          <path d="M55 26l-14 5 5 12 9-5z" fill={YELLOW} stroke={INK} strokeWidth="1.6" />
          {/* Green-and-red crown */}
          <path d="M20 18l3-7 9 3 9-3 3 7H20z" fill={GREEN} stroke={INK} strokeWidth="1.6" />
          <rect x="22" y="16" width="20" height="3.5" fill={RED} stroke={INK} strokeWidth="1.3" />
          <circle cx="32" cy="10" r="2" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
          {/* Large yellow central medallion with crowned profile head */}
          <circle cx="32" cy="35" r="14.5" fill={YELLOW} stroke={INK} strokeWidth="1.8" />
          <circle cx="32" cy="35" r="11" fill="#FEF08A" stroke={INK} strokeWidth="1.2" />
          {/* Crowned profile head */}
          <path d="M27 30l2-4 3 2 3-2 2 4H27z" fill={RED} stroke={INK} strokeWidth="1.2" />
          <path
            d="M28 31c0-1 7-1 8 2l1.5 2.5-1.5 1.5v3.5c-2 1-5 1-7 0V31z"
            fill={YELLOW}
            stroke={INK}
            strokeWidth="1.3"
          />
          <circle cx="33.5" cy="34" r="0.9" fill={INK} />
          {/* Pedestal */}
          <path d="M22 51h20l2.5 5h-25L22 51z" fill={RED} stroke={INK} strokeWidth="1.5" />
        </svg>
      );
    }

    // Standard Oro: serrated/spiked outer rim, 6-pointed star, red dot center
    return (
      <svg viewBox="0 0 48 48" className={`${className} ${rotClass}`} fill="none">
        <circle
          cx="24"
          cy="24"
          r="18.5"
          stroke={INK}
          strokeWidth="2.2"
          strokeDasharray="2 2"
        />
        <circle cx="24" cy="24" r="15.5" fill={YELLOW} stroke={INK} strokeWidth="1.8" />
        <circle cx="24" cy="24" r="11.5" fill="#FEF08A" stroke={INK} strokeWidth="1.2" />
        {/* 6-pointed star */}
        <polygon
          points="24,13 33.5,29.5 14.5,29.5"
          fill={YELLOW}
          stroke={INK}
          strokeWidth="1.2"
        />
        <polygon
          points="24,35 14.5,18.5 33.5,18.5"
          fill={YELLOW}
          stroke={INK}
          strokeWidth="1.2"
        />
        <circle cx="24" cy="24" r="2.6" fill={RED} stroke={INK} strokeWidth="1" />
      </svg>
    );
  }

  if (suit === 'copas') {
    // Bold crimson-and-yellow goblets with green bases and black contour shading
    return (
      <svg viewBox="0 0 48 48" className={`${className} ${rotClass}`} fill="none">
        <ellipse cx="24" cy="11.5" rx="12" ry="3.5" fill={YELLOW} stroke={INK} strokeWidth="1.8" />
        <path
          d="M12 11.5c0 10.5 4.5 16.5 12 16.5s12-6 12-16.5H12z"
          fill={RED}
          stroke={INK}
          strokeWidth="1.8"
        />
        <path d="M17 15v9M24 15.5V27M31 15v9" stroke={YELLOW} strokeWidth="2.2" strokeLinecap="round" />
        <rect x="21.5" y="28" width="5" height="9" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
        <ellipse cx="24" cy="32.5" rx="4.5" ry="2" fill={RED} stroke={INK} strokeWidth="1.3" />
        <path d="M14 40c2-3 18-3 20 0H14z" fill={GREEN} stroke={INK} strokeWidth="1.8" />
      </svg>
    );
  }

  if (suit === 'espadas') {
    // Straight sky-blue blades with yellow crossguards and red/yellow rounded pommels
    return (
      <svg viewBox="0 0 48 48" className={`${className} ${rotClass}`} fill="none">
        {ornate && (
          <>
            <path d="M10 29c-3-6-1-14 5-19" stroke={GREEN} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M38 29c3-6 1-14-5-19" stroke={GREEN} strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}
        <path d="M24 4l4 7.5-1.5 19.5h-5L20 11.5 24 4z" fill={BLUE} stroke={INK} strokeWidth="1.8" />
        <path d="M24 6v24" stroke="#FFFFFF" strokeWidth="1.3" />
        <rect x="12" y="29.5" width="24" height="3.5" rx="1.75" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
        <rect x="22" y="33" width="4" height="5" fill={RED} stroke={INK} strokeWidth="1.4" />
        <circle cx="24" cy="40.5" r="3.2" fill={RED} stroke={INK} strokeWidth="1.5" />
        <circle cx="24" cy="40.5" r="1.3" fill={YELLOW} />
      </svg>
    );
  }

  // Bastos: knobby green wooden clubs with red-and-yellow accent bands and rounded buds
  return (
    <svg viewBox="0 0 48 48" className={`${className} ${rotClass}`} fill="none">
      <path
        d="M19.5 41c.6-7 .8-13 0-19-2.2-5.5-1-12.5 4.5-15.5 5.5 3 6.7 10 4.5 15.5-.8 6-.6 12 0 19h-9z"
        fill={GREEN}
        stroke={INK}
        strokeWidth="1.8"
      />
      {/* Rounded buds */}
      <circle cx="20.5" cy="14" r="2.3" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      <circle cx="27.5" cy="21" r="2.2" fill={RED} stroke={INK} strokeWidth="1.2" />
      <circle cx="21" cy="29" r="2.1" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      {/* Red-and-yellow accent bands */}
      <rect x="18.5" y="34" width="11" height="3" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      <rect x="17.5" y="37" width="13" height="3.5" fill={RED} stroke={INK} strokeWidth="1.3" />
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
  const boxSize = size === 'sm' ? 'w-9 h-12' : size === 'lg' ? 'w-16 h-24' : 'w-13 h-18';
  const tunicColor =
    suit === 'oro' ? YELLOW : suit === 'copas' ? RED : suit === 'espadas' ? BLUE : GREEN;

  return (
    <div className={`${boxSize} rounded border border-[#111111]/40 flex flex-col items-center justify-between p-0.5 bg-white`}>
      <svg viewBox="0 0 40 44" className="w-full h-full" fill="none">
        {rank === 12 && (
          <>
            <path d="M11 14l3-7 6 4 6-4 3 7H11z" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
            <circle cx="20" cy="20" r="5" fill="#FDE68A" stroke={INK} strokeWidth="1.4" />
            <path d="M15 21c1 4 9 4 10 0" fill={INK} />
            <path d="M10 40c1-9 4-13 10-13s9 4 10 13H10z" fill={tunicColor} stroke={INK} strokeWidth="1.5" />
            <path d="M20 27v13" stroke={RED} strokeWidth="2" />
          </>
        )}
        {rank === 11 && (
          <>
            <path
              d="M12 38c0-7 3-11 7-13l-2-7 5-3 3 4c3 1 5 4 5 9l-3 10H12z"
              fill={RED}
              stroke={INK}
              strokeWidth="1.5"
            />
            <circle cx="20" cy="11" r="3.8" fill="#FDE68A" stroke={INK} strokeWidth="1.3" />
            <path d="M16 9h8l-1-3h-6l-1 3z" fill={BLUE} stroke={INK} strokeWidth="1" />
            <path d="M24 22l6-4" stroke={YELLOW} strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {rank === 10 && (
          <>
            <path d="M13 13c2-3 12-3 14 0H13z" fill={GREEN} stroke={INK} strokeWidth="1.3" />
            <circle cx="20" cy="18" r="4.5" fill="#FDE68A" stroke={INK} strokeWidth="1.3" />
            <path d="M12 40l2-15h12l2 15H12z" fill={BLUE} stroke={INK} strokeWidth="1.5" />
            <path d="M14 30h12" stroke={YELLOW} strokeWidth="2" />
          </>
        )}
      </svg>
      <div className="flex items-center justify-center">
        <HachazoSuitArt suit={suit} className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} />
      </div>
    </div>
  );
}

function ProceduralCardCenter({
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
      <HachazoSuitArt
        suit={suit}
        ornate
        className={size === 'sm' ? 'w-11 h-11' : size === 'lg' ? 'w-20 h-20' : 'w-16 h-16'}
      />
    );
  }

  const pipSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5 sm:w-6 sm:h-6';

  if (rank === 2) {
    return (
      <div className="flex flex-col items-center justify-between h-full py-0.5">
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} inverted />
      </div>
    );
  }

  if (rank === 3) {
    return (
      <div className="flex flex-col items-center justify-between h-full py-0.5">
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} inverted />
      </div>
    );
  }

  if (rank === 4) {
    return (
      <div className="grid grid-cols-2 gap-x-1 gap-y-1.5">
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} inverted />
        <HachazoSuitArt suit={suit} className={pipSize} inverted />
      </div>
    );
  }

  if (rank === 5) {
    return (
      <div className="relative flex items-center justify-center">
        <div className="grid grid-cols-2 gap-x-1.5 gap-y-2">
          <HachazoSuitArt suit={suit} className={pipSize} />
          <HachazoSuitArt suit={suit} className={pipSize} />
          <HachazoSuitArt suit={suit} className={pipSize} inverted />
          <HachazoSuitArt suit={suit} className={pipSize} inverted />
        </div>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <HachazoSuitArt suit={suit} className={pipSize} />
        </div>
      </div>
    );
  }

  if (rank === 6) {
    return (
      <div className="grid grid-cols-2 gap-x-1 gap-y-0.5">
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} inverted />
        <HachazoSuitArt suit={suit} className={pipSize} inverted />
      </div>
    );
  }

  // 7
  return (
    <div className="relative flex items-center justify-center">
      <div className="grid grid-cols-2 gap-x-1.5 gap-y-0.5">
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} />
        <HachazoSuitArt suit={suit} className={pipSize} inverted />
        <HachazoSuitArt suit={suit} className={pipSize} inverted />
      </div>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none -translate-y-1.5">
        <HachazoSuitArt suit={suit} className={pipSize} />
      </div>
    </div>
  );
}

export function SpanishCard({
  card,
  suit: suitProp,
  value: valueProp,
  faceDown = false,
  onClick,
  disabled = false,
  highlighted = false,
  size = 'md',
  slapRotation = 0,
  dealIndex = 0,
}: SpanishCardProps) {
  const resolvedSuit = card?.suit ?? suitProp ?? 'oro';
  const resolvedRank = card?.rank ?? valueProp ?? 1;
  const assetPaths = getHachazoCardAssetPaths(resolvedSuit, resolvedRank);
  const [assetIdx, setAssetIdx] = useState(0);

  useEffect(() => {
    setAssetIdx(0);
  }, [resolvedSuit, resolvedRank]);

  const dims =
    size === 'sm'
      ? 'w-14 aspect-[2/3] rounded-[7px]'
      : size === 'lg'
      ? 'w-24 sm:w-28 aspect-[2/3] rounded-[10px]'
      : 'w-20 sm:w-22 aspect-[2/3] rounded-[9px]';

  // Deep emerald green & warm gold Fileteado Porteño card back
  if (faceDown) {
    return (
      <motion.div
        initial={{ opacity: 0, rotateY: 90, scale: 0.92 }}
        animate={{ opacity: 1, rotateY: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24, delay: dealIndex * 0.05 }}
        className={`${dims} relative select-none bg-[#FAF6EA] p-1 shadow-[0_6px_16px_rgba(0,0,0,0.38)] flex items-center justify-center overflow-hidden border border-[#C9A24B]/60`}
      >
        <div className="w-full h-full rounded-[5px] bg-[#0E3324] border border-[#D9B35F]/75 bg-[repeating-linear-gradient(45deg,rgba(217,179,95,0.16)_0px,rgba(217,179,95,0.16)_1.5px,transparent_1.5px,transparent_6px),repeating-linear-gradient(-45deg,rgba(217,179,95,0.16)_0px,rgba(217,179,95,0.16)_1.5px,transparent_1.5px,transparent_6px)] flex items-center justify-center">
          <div className="w-6 h-6 rounded-full bg-[#154732] border border-[#F2D283] flex items-center justify-center shadow-xs">
            <div className="w-2.5 h-2.5 rotate-45 bg-[#F2D283]" />
          </div>
        </div>
      </motion.div>
    );
  }

  const isAnchoBravo =
    resolvedRank === 1 &&
    (resolvedSuit === 'espadas' || resolvedSuit === 'bastos');
  const activeAsset = assetIdx < assetPaths.length ? assetPaths[assetIdx] : null;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled || !onClick}
      title={card?.label ?? `${resolvedRank} de ${resolvedSuit}`}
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
          : '0 6px 16px rgba(0,0,0,0.36)',
      }}
      className={`${dims} relative select-none bg-white text-[#111111] border transition-shadow overflow-hidden flex flex-col justify-between ${
        size === 'sm' ? 'p-1.5' : 'p-1.5 sm:p-2'
      } ${
        isAnchoBravo
          ? 'border-[#D9B35F] ring-2 ring-[#F2D283]/90'
          : highlighted
          ? 'border-[#D9B35F] ring-2 ring-[#F2D283]/80'
          : 'border-[#D4D4D4]'
      } ${onClick && !disabled ? 'cursor-pointer' : 'cursor-default'}`}
    >
      {/* Subtle glossy/plastified sheen (soft top-left specular highlight) */}
      <div className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(135deg,rgba(255,255,255,0.45)_0%,rgba(255,255,255,0)_45%)]" />

      {activeAsset ? (
        <img
          src={activeAsset}
          alt={card?.label ?? `${resolvedRank} de ${resolvedSuit}`}
          onError={() => setAssetIdx((i) => i + 1)}
          className="absolute inset-0 w-full h-full object-contain p-0.5"
        />
      ) : (
        <>
          {/* "La Pinta" solid black inner border */}
          <LaPintaFrame suit={resolvedSuit} />

          {/* Top-left solid black serif numeral (no suit symbol next to corner number) */}
          <div className="relative z-10 flex items-start justify-start leading-none pl-0.5 pt-0.5">
            <span className="font-serif font-bold text-xs sm:text-sm tabular-nums tracking-tighter text-[#111111]">
              {resolvedRank}
            </span>
          </div>

          {/* Flat 4-color Hachazo SVG Center */}
          <div className="relative z-10 flex items-center justify-center flex-1 py-0.5">
            <ProceduralCardCenter
              rank={resolvedRank}
              suit={resolvedSuit}
              size={size}
            />
          </div>

          {/* Bottom-right 180-deg rotated black serif numeral */}
          <div className="relative z-10 flex items-start justify-start leading-none pl-0.5 pt-0.5 rotate-180">
            <span className="font-serif font-bold text-xs sm:text-sm tabular-nums tracking-tighter text-[#111111]">
              {resolvedRank}
            </span>
          </div>
        </>
      )}
    </motion.button>
  );
}
