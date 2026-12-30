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

const INK = '#111111';
const YELLOW = '#F3C623';
const GOLD_LIGHT = '#FCE588';
const RED = '#C92A2A';
const GREEN = '#2B7A3E';
const BLUE = '#4A90D9';
const SKIN = '#F5CBA7';

/**
 * "La Pinta" — thin solid black rectangular inner border with suit-signaling breaks:
 * Oros: unbroken, Copas: 1 break, Espadas: 2 breaks, Bastos: 3 breaks.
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
 * Detailed Hachazo Plastificados suit illustrations (flat ink colors + bold black linework).
 */
function HachazoSuitArt({
  suit,
  className = 'w-5 h-5',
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
      // 1 de Oros Hachazo: large royal medallion, crowned profile, flags, green/red crown, pedestal
      return (
        <svg viewBox="0 0 80 104" className={`${className} ${rotClass}`} fill="none">
          {/* Crossed flags & spear tips */}
          <path d="M12 18L40 46L34 52L8 24Z" fill={RED} stroke={INK} strokeWidth="1.5" />
          <path d="M68 18L40 46L46 52L72 24Z" fill={RED} stroke={INK} strokeWidth="1.5" />
          <path d="M7 34L36 48L32 56L5 42Z" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
          <path d="M73 34L44 48L48 56L75 42Z" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
          <path d="M11 54L34 52L32 62L13 64Z" fill={BLUE} stroke={INK} strokeWidth="1.5" />
          <path d="M69 54L46 52L48 62L67 64Z" fill={BLUE} stroke={INK} strokeWidth="1.5" />
          {/* Flag spear tips */}
          <polygon points="8,14 14,17 10,22" fill={BLUE} stroke={INK} strokeWidth="1.2" />
          <polygon points="72,14 66,17 70,22" fill={BLUE} stroke={INK} strokeWidth="1.2" />

          {/* Green & red Spanish royal crown */}
          <path d="M24 27C24 17 56 17 56 27L53 33H27L24 27Z" fill={GREEN} stroke={INK} strokeWidth="1.6" />
          <path d="M27 25C30 20 50 20 53 25" stroke={YELLOW} strokeWidth="1.4" />
          <rect x="26" y="29" width="28" height="4.5" rx="1" fill={RED} stroke={INK} strokeWidth="1.4" />
          <circle cx="32" cy="31.2" r="1.1" fill={YELLOW} />
          <circle cx="40" cy="31.2" r="1.1" fill={YELLOW} />
          <circle cx="48" cy="31.2" r="1.1" fill={YELLOW} />
          <path d="M40 12V19M37 15H43" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="40" cy="18.5" r="2.2" fill={YELLOW} stroke={INK} strokeWidth="1.2" />

          {/* Large central medallion with beaded ring */}
          <circle cx="40" cy="54" r="20" fill={YELLOW} stroke={INK} strokeWidth="1.8" />
          <circle cx="40" cy="54" r="17" fill={GOLD_LIGHT} stroke={INK} strokeWidth="1.3" strokeDasharray="2 2.4" />
          <circle cx="40" cy="54" r="14" fill={YELLOW} stroke={INK} strokeWidth="1.4" />

          {/* Crowned royal profile head facing right */}
          <path d="M32 45L34 40L38 43L42 40L45 45H32Z" fill={RED} stroke={INK} strokeWidth="1.3" />
          <path
            d="M33 46C34 44 43 44 45 48L48 52L46 53.5L46.5 56L44.5 57V62C41 64 36 64 33 61V46Z"
            fill={GOLD_LIGHT}
            stroke={INK}
            strokeWidth="1.4"
          />
          <path d="M36 53C38 55 41 55 43 53" stroke={INK} strokeWidth="1.1" />
          <circle cx="42.5" cy="50.5" r="1" fill={INK} />

          {/* Ornate pedestal base */}
          <path d="M24 75H56L62 85H18L24 75Z" fill={BLUE} stroke={INK} strokeWidth="1.6" />
          <path d="M27 77H53L56 82H24L27 77Z" fill={RED} stroke={INK} strokeWidth="1.2" />
          <rect x="33" y="75" width="14" height="10" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
        </svg>
      );
    }

    // Standard Hachazo Oro: serrated 24-tooth outer sun rim + 6-point star + crimson jewel center
    return (
      <svg viewBox="0 0 48 48" className={`${className} ${rotClass}`} fill="none">
        {Array.from({ length: 24 }).map((_, i) => {
          const deg = i * 15;
          return (
            <line
              key={i}
              x1="24"
              y1="2.5"
              x2="24"
              y2="6.5"
              stroke={INK}
              strokeWidth="1.5"
              strokeLinecap="round"
              transform={`rotate(${deg} 24 24)`}
            />
          );
        })}
        <circle cx="24" cy="24" r="17.2" fill={YELLOW} stroke={INK} strokeWidth="1.7" />
        <circle cx="24" cy="24" r="13.2" fill={GOLD_LIGHT} stroke={INK} strokeWidth="1.2" />
        {/* 6-pointed star */}
        <polygon points="24,11.8 34.5,30 13.5,30" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
        <polygon points="24,36.2 13.5,18 34.5,18" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
        <circle cx="24" cy="24" r="3.2" fill={RED} stroke={INK} strokeWidth="1.1" />
      </svg>
    );
  }

  if (suit === 'copas') {
    // Hachazo Copa: crimson rim, green & yellow fluted chalice, ringed stem, green base
    return (
      <svg viewBox="0 0 48 56" className={`${className} ${rotClass}`} fill="none">
        <ellipse cx="24" cy="11" rx="13" ry="4" fill={RED} stroke={INK} strokeWidth="1.7" />
        <path
          d="M11 11C11 23 15.5 31 24 31C32.5 31 37 23 37 11H11Z"
          fill={GREEN}
          stroke={INK}
          strokeWidth="1.7"
        />
        {/* Vertical yellow flutes */}
        <path d="M16 14.5C16.5 22 18.5 27 20 29" stroke={YELLOW} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M24 15V30" stroke={YELLOW} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M32 14.5C31.5 22 29.5 27 28 29" stroke={YELLOW} strokeWidth="2.4" strokeLinecap="round" />
        {/* Stem & knop */}
        <rect x="21.5" y="31" width="5" height="11" fill={GREEN} stroke={INK} strokeWidth="1.5" />
        <ellipse cx="24" cy="36.5" rx="5" ry="2.2" fill={YELLOW} stroke={INK} strokeWidth="1.4" />
        {/* Fluted pedestal */}
        <path d="M14 45C16 40 32 40 34 45H14Z" fill={GREEN} stroke={INK} strokeWidth="1.7" />
        <rect x="13" y="45" width="22" height="3.5" rx="1" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
      </svg>
    );
  }

  if (suit === 'espadas') {
    // Hachazo Espada: sky-blue faceted blade, green/yellow crossguard, red pommel & knuckle-bow
    return (
      <svg viewBox="0 0 48 64" className={`${className} ${rotClass}`} fill="none">
        {ornate && (
          <>
            <path d="M10 38C6 29 9 19 16 12" stroke={GREEN} strokeWidth="2" strokeLinecap="round" />
            <path d="M38 38C42 29 39 19 32 12" stroke={GREEN} strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        <path d="M24 4L29 14L27.5 40H20.5L19 14L24 4Z" fill={BLUE} stroke={INK} strokeWidth="1.7" />
        <path d="M24 5V39" stroke="#EAF2F8" strokeWidth="1.4" />
        {/* Crossguard */}
        <path d="M12 39C16 42.5 32 42.5 36 39L34 43C29 45 19 45 14 43L12 39Z" fill={GREEN} stroke={INK} strokeWidth="1.5" />
        <circle cx="12" cy="40" r="2.2" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
        <circle cx="36" cy="40" r="2.2" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
        {/* Knuckle bow & red grip */}
        <path d="M33 43C37 46 37 54 27 56" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
        <rect x="21.5" y="43" width="5" height="9" rx="1.5" fill={RED} stroke={INK} strokeWidth="1.5" />
        <circle cx="24" cy="55" r="3.8" fill={RED} stroke={INK} strokeWidth="1.5" />
        <circle cx="24" cy="55" r="1.4" fill={YELLOW} />
      </svg>
    );
  }

  // Basto Hachazo: organic knotted green/red wooden cudgel with yellow buds
  return (
    <svg viewBox="0 0 48 64" className={`${className} ${rotClass}`} fill="none">
      <path
        d="M19 54C19.5 44 20 35 18.5 27C16.5 19 17.5 9.5 24 6C30.5 9.5 31.5 19 29.5 27C28 35 28.5 44 29 54H19Z"
        fill={GREEN}
        stroke={INK}
        strokeWidth="1.7"
      />
      {/* Woodgrain lines */}
      <path d="M22 14V46M26 17V44" stroke={INK} strokeWidth="0.9" opacity="0.5" strokeLinecap="round" />
      {/* Yellow & red buds/knots */}
      <circle cx="18.5" cy="18" r="2.8" fill={YELLOW} stroke={INK} strokeWidth="1.3" />
      <circle cx="29.5" cy="24" r="2.7" fill={RED} stroke={INK} strokeWidth="1.3" />
      <circle cx="19" cy="33" r="2.5" fill={YELLOW} stroke={INK} strokeWidth="1.3" />
      <circle cx="28.5" cy="40" r="2.3" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      {/* Red & yellow accent bands */}
      <rect x="18.5" y="47" width="11" height="3.2" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      <rect x="17.5" y="50.5" width="13" height="4" rx="1" fill={RED} stroke={INK} strokeWidth="1.4" />
    </svg>
  );
}

/**
 * Rich flat 4-color Hachazo Court Figures (10 Sota, 11 Caballo, 12 Rey).
 */
function TraditionalCourtFigure({
  rank,
  suit,
  size,
}: {
  rank: Rank;
  suit: Suit;
  size: 'sm' | 'md' | 'lg';
}) {
  const boxClass = size === 'sm' ? 'w-11 h-14' : size === 'lg' ? 'w-20 h-28' : 'w-15 h-22';

  return (
    <div className={`${boxClass} rounded border border-[#111111]/45 flex flex-col items-center justify-between p-0.5 bg-white overflow-hidden`}>
      <svg viewBox="0 0 60 76" className="w-full h-full" fill="none">
        {rank === 12 && (
          <>
            {/* Rey: Crowned bearded king in rich crimson/blue/green royal robe */}
            <path d="M18 18L21 9L27 14L30 8L33 14L39 9L42 18H18Z" fill={YELLOW} stroke={INK} strokeWidth="1.6" />
            <rect x="19" y="16" width="22" height="3.5" fill={RED} stroke={INK} strokeWidth="1.3" />
            <circle cx="30" cy="25" r="6.5" fill={SKIN} stroke={INK} strokeWidth="1.5" />
            <path d="M24 27C25 32 35 32 36 27" fill={INK} />
            {/* Royal robe */}
            <path d="M14 72L19 36C22 33 38 33 41 36L46 72H14Z" fill={RED} stroke={INK} strokeWidth="1.6" />
            <path d="M22 36L25 72H35L38 36H22Z" fill={BLUE} stroke={INK} strokeWidth="1.4" />
            <path d="M17 50H43" stroke={YELLOW} strokeWidth="3.2" />
            <path d="M17 50H43" stroke={INK} strokeWidth="1" />
            {/* Green collar */}
            <path d="M21 35L30 41L39 35" fill={GREEN} stroke={INK} strokeWidth="1.4" />
          </>
        )}
        {rank === 11 && (
          <>
            {/* Caballo: Armored rider on rearing steed */}
            <path
              d="M12 68C12 52 17 42 25 38L23 26L31 20L36 27C42 29 47 36 47 47L41 68H12Z"
              fill={RED}
              stroke={INK}
              strokeWidth="1.6"
            />
            {/* Saddle & trappings */}
            <path d="M20 48H43L40 58H18L20 48Z" fill={GREEN} stroke={INK} strokeWidth="1.4" />
            <path d="M22 52H41" stroke={YELLOW} strokeWidth="2.5" />
            {/* Rider */}
            <circle cx="29" cy="14" r="5" fill={SKIN} stroke={INK} strokeWidth="1.4" />
            <path d="M23 12C25 7 33 7 35 12H23Z" fill={BLUE} stroke={INK} strokeWidth="1.3" />
            <path d="M34 34L48 24" stroke={YELLOW} strokeWidth="2.6" strokeLinecap="round" />
          </>
        )}
        {rank === 10 && (
          <>
            {/* Sota: Standing page with feathered beret & tunic */}
            <path d="M20 17C23 11 37 11 40 17H20Z" fill={GREEN} stroke={INK} strokeWidth="1.5" />
            <path d="M36 12L44 8" stroke={RED} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="30" cy="24" r="6" fill={SKIN} stroke={INK} strokeWidth="1.5" />
            <path d="M16 72L21 34H39L44 72H16Z" fill={BLUE} stroke={INK} strokeWidth="1.6" />
            <path d="M20 48H40L42 56H18L20 48Z" fill={RED} stroke={INK} strokeWidth="1.4" />
            <path d="M20 48H40" stroke={YELLOW} strokeWidth="2.6" />
          </>
        )}
      </svg>
      <div className="flex items-center justify-center pb-0.5">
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
        className={size === 'sm' ? 'w-12 h-14' : size === 'lg' ? 'w-22 h-28' : 'w-16 h-22'}
      />
    );
  }

  const pipSize =
    size === 'sm'
      ? 'w-4 h-4'
      : size === 'lg'
      ? 'w-7 h-7'
      : 'w-5 h-5 sm:w-6 sm:h-6';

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
      ? 'w-15 aspect-[2/3] rounded-[7px]'
      : size === 'lg'
      ? 'w-24 sm:w-28 aspect-[2/3] rounded-[10px]'
      : 'w-21 sm:w-24 aspect-[2/3] rounded-[9px]';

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
      {/* Subtle glossy/plastified sheen */}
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
          <LaPintaFrame suit={resolvedSuit} />

          <div className="relative z-10 flex items-start justify-start leading-none pl-0.5 pt-0.5">
            <span className="font-serif font-bold text-xs sm:text-sm tabular-nums tracking-tighter text-[#111111]">
              {resolvedRank}
            </span>
          </div>

          <div className="relative z-10 flex items-center justify-center flex-1 py-0.5">
            <ProceduralCardCenter
              rank={resolvedRank}
              suit={resolvedSuit}
              size={size}
            />
          </div>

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
