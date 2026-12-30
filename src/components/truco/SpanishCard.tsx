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

const INK = '#1A1A1A';
const YELLOW = '#F4C430';
const GOLD_LIGHT = '#FDE68A';
const RED = '#C82333';
const GREEN = '#2E7D32';
const BLUE = '#3B82F6';
const SKIN = '#F5CBA7';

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
        <div key={i} className="h-[1.2px] flex-1 bg-[#1A1A1A]" />
      ))}
    </div>
  );

  return (
    <div className="pointer-events-none absolute inset-0">
      {renderEdge('top')}
      {renderEdge('bottom')}
      <div className="absolute top-1.5 bottom-1.5 left-1.5 w-[1.2px] bg-[#1A1A1A]" />
      <div className="absolute top-1.5 bottom-1.5 right-1.5 w-[1.2px] bg-[#1A1A1A]" />
    </div>
  );
}

function SuitGlyph({
  suit,
  className = 'w-full h-full',
  ornate = false,
  inverted = false,
  horizontal = false,
}: {
  suit: Suit;
  className?: string;
  ornate?: boolean;
  inverted?: boolean;
  horizontal?: boolean;
}) {
  const rotClass = horizontal
    ? 'rotate-90'
    : inverted
    ? 'rotate-180'
    : '';

  if (suit === 'oro') {
    if (ornate) {
      return (
        <svg viewBox="0 0 80 108" className={`${className} ${rotClass}`} fill="none">
          <path d="M12 20L40 48L34 54L8 26Z" fill={RED} stroke={INK} strokeWidth="1.5" />
          <path d="M68 20L40 48L46 54L72 26Z" fill={RED} stroke={INK} strokeWidth="1.5" />
          <path d="M6 36L36 50L32 58L4 44Z" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
          <path d="M74 36L44 50L48 58L76 44Z" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
          <path d="M10 56L34 54L32 64L12 66Z" fill={BLUE} stroke={INK} strokeWidth="1.5" />
          <path d="M70 56L46 54L48 64L68 66Z" fill={BLUE} stroke={INK} strokeWidth="1.5" />
          <path d="M24 29C24 18 56 18 56 29L53 35H27L24 29Z" fill={GREEN} stroke={INK} strokeWidth="1.6" />
          <rect x="26" y="31" width="28" height="4.5" rx="1" fill={RED} stroke={INK} strokeWidth="1.4" />
          <path d="M40 13V20M37 16H43" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="40" cy="56" r="20.5" fill={YELLOW} stroke={INK} strokeWidth="1.8" />
          <circle cx="40" cy="56" r="17" fill={GOLD_LIGHT} stroke={INK} strokeWidth="1.2" strokeDasharray="2 2.4" />
          <circle cx="40" cy="56" r="14" fill={YELLOW} stroke={INK} strokeWidth="1.4" />
          <path d="M32 47L34 42L38 45L42 42L45 47H32Z" fill={RED} stroke={INK} strokeWidth="1.3" />
          <path
            d="M33 48C34 46 43 46 45 50L48 54L46 55.5L46.5 58L44.5 59V64C41 66 36 66 33 63V48Z"
            fill={GOLD_LIGHT}
            stroke={INK}
            strokeWidth="1.4"
          />
          <circle cx="42.5" cy="52.5" r="1" fill={INK} />
          <path d="M24 78H56L62 88H18L24 78Z" fill={BLUE} stroke={INK} strokeWidth="1.6" />
          <rect x="33" y="78" width="14" height="10" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
        </svg>
      );
    }

    return (
      <svg viewBox="0 0 48 48" className={`${className} ${rotClass}`} fill="none">
        {Array.from({ length: 24 }).map((_, i) => (
          <line
            key={i}
            x1="24"
            y1="2"
            x2="24"
            y2="6"
            stroke={INK}
            strokeWidth="1.5"
            strokeLinecap="round"
            transform={`rotate(${i * 15} 24 24)`}
          />
        ))}
        <circle cx="24" cy="24" r="17.5" fill={YELLOW} stroke={INK} strokeWidth="1.7" />
        <circle cx="24" cy="24" r="13.5" fill={GOLD_LIGHT} stroke={INK} strokeWidth="1.2" />
        <polygon points="24,11.5 34.8,30 13.2,30" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
        <polygon points="24,36.5 13.2,18 34.8,18" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
        <circle cx="24" cy="24" r="3.2" fill={RED} stroke={INK} strokeWidth="1.1" />
      </svg>
    );
  }

  if (suit === 'copas') {
    return (
      <svg viewBox="0 0 44 64" className={`${className} ${rotClass}`} fill="none">
        <ellipse cx="22" cy="11" rx="13" ry="4" fill={RED} stroke={INK} strokeWidth="1.7" />
        <path d="M9 11C9 25 13.5 34 22 34C30.5 34 35 25 35 11H9Z" fill={GREEN} stroke={INK} strokeWidth="1.7" />
        <path d="M14.5 14.5C15 23 17 29 18.5 32" stroke={YELLOW} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M22 15V33" stroke={YELLOW} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M29.5 14.5C29 23 27 29 25.5 32" stroke={YELLOW} strokeWidth="2.5" strokeLinecap="round" />
        <rect x="19.5" y="34" width="5" height="14" fill={GREEN} stroke={INK} strokeWidth="1.5" />
        <ellipse cx="22" cy="40.5" rx="5.5" ry="2.4" fill={YELLOW} stroke={INK} strokeWidth="1.4" />
        <path d="M11 52C13 46 31 46 33 52H11Z" fill={GREEN} stroke={INK} strokeWidth="1.7" />
        <rect x="10" y="52" width="24" height="4" rx="1" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
      </svg>
    );
  }

  if (suit === 'espadas') {
    return (
      <svg viewBox="0 0 36 80" className={`${className} ${rotClass}`} fill="none">
        {ornate && (
          <>
            <path d="M6 48C2 34 5 20 12 10" stroke={GREEN} strokeWidth="2" strokeLinecap="round" />
            <path d="M30 48C34 34 31 20 24 10" stroke={GREEN} strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        <path d="M18 3L23 14L21.5 52H14.5L13 14L18 3Z" fill={BLUE} stroke={INK} strokeWidth="1.7" />
        <path d="M18 5V51" stroke="#EFF6FF" strokeWidth="1.3" />
        <path d="M7 51C11 55 25 55 29 51L27 55.5C22 57.5 14 57.5 9 55.5L7 51Z" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
        <circle cx="7" cy="52" r="2" fill={RED} stroke={INK} strokeWidth="1.1" />
        <circle cx="29" cy="52" r="2" fill={RED} stroke={INK} strokeWidth="1.1" />
        <rect x="15.5" y="56" width="5" height="12" rx="1.5" fill={RED} stroke={INK} strokeWidth="1.5" />
        <circle cx="18" cy="71" r="4" fill={YELLOW} stroke={INK} strokeWidth="1.5" />
        <circle cx="18" cy="71" r="1.7" fill={RED} />
      </svg>
    );
  }

  // Bastos: 1 de Bastos is a diagonal knobby green branch with red/yellow bulbous top & side leaves (like TrucoX / Hachazo)
  if (ornate) {
    return (
      <svg viewBox="0 0 64 88" className={`${className} ${rotClass}`} fill="none">
        <g transform="rotate(-14 32 44)">
          <path
            d="M25 78C26 60 26 42 23 26C20 14 23 6 32 5C41 6 44 14 41 26C38 42 38 60 39 78H25Z"
            fill={GREEN}
            stroke={INK}
            strokeWidth="1.8"
          />
          <path d="M23 20C27 12 37 12 41 20C38 15 26 15 23 20Z" fill={RED} stroke={INK} strokeWidth="1.4" />
          <ellipse cx="32" cy="11" rx="6" ry="4" fill={YELLOW} stroke={INK} strokeWidth="1.4" />
          {/* Side leaves / buds */}
          <path d="M23 32L14 27L18 36Z" fill={RED} stroke={INK} strokeWidth="1.3" />
          <path d="M40 38L50 33L45 43Z" fill={YELLOW} stroke={INK} strokeWidth="1.3" />
          <path d="M24 50L15 47L19 56Z" fill={YELLOW} stroke={INK} strokeWidth="1.3" />
          <path d="M39 58L49 54L44 63Z" fill={RED} stroke={INK} strokeWidth="1.3" />
          <rect x="24.5" y="71" width="15" height="4" fill={YELLOW} stroke={INK} strokeWidth="1.3" />
          <rect x="23.5" y="75" width="17" height="4.5" rx="1" fill={RED} stroke={INK} strokeWidth="1.4" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 36 80" className={`${className} ${rotClass}`} fill="none">
      <path
        d="M13 70C14 54 14 38 12.5 26C11 14 13 6 18 4C23 6 25 14 23.5 26C22 38 22 54 23 70H13Z"
        fill={GREEN}
        stroke={INK}
        strokeWidth="1.7"
      />
      <circle cx="12.5" cy="22" r="2.6" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      <circle cx="23.5" cy="34" r="2.6" fill={RED} stroke={INK} strokeWidth="1.2" />
      <circle cx="13" cy="48" r="2.4" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      <rect x="12.5" y="63" width="11" height="3.5" fill={YELLOW} stroke={INK} strokeWidth="1.2" />
      <rect x="11.5" y="66.5" width="13" height="4.5" rx="1" fill={RED} stroke={INK} strokeWidth="1.4" />
    </svg>
  );
}

/**
 * Full-frame Spanish Court Figures (10 Sota, 11 Caballo, 12 Rey) without inner border clutter.
 */
function CourtIllustration({ rank, suit }: { rank: Rank; suit: Suit }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-between px-1 py-0.5">
      <svg viewBox="0 0 72 92" className="w-full h-full" fill="none">
        {rank === 12 && (
          <>
            <path d="M20 21L24 10L31 16L36 8L41 16L48 10L52 21H20Z" fill={YELLOW} stroke={INK} strokeWidth="1.7" />
            <rect x="21" y="19" width="30" height="4" fill={RED} stroke={INK} strokeWidth="1.4" />
            <circle cx="36" cy="30" r="8" fill={SKIN} stroke={INK} strokeWidth="1.6" />
            <path d="M29 32C31 38 41 38 43 32" fill={INK} />
            <path d="M14 86L20 42C24 38 48 38 52 42L58 86H14Z" fill={RED} stroke={INK} strokeWidth="1.7" />
            <path d="M26 42L29 86H43L46 42H26Z" fill={BLUE} stroke={INK} strokeWidth="1.5" />
            <path d="M23 41L36 50L49 41" fill={GREEN} stroke={INK} strokeWidth="1.5" />
            <path d="M17 61H55" stroke={YELLOW} strokeWidth="4" />
            <path d="M17 61H55" stroke={INK} strokeWidth="1.2" />
          </>
        )}
        {rank === 11 && (
          <>
            <path
              d="M12 84C12 63 18 49 28 44L26 30L36 22L42 31C50 34 57 43 57 57L49 84H12Z"
              fill={RED}
              stroke={INK}
              strokeWidth="1.7"
            />
            <path d="M22 57H52L48 70H19L22 57Z" fill={GREEN} stroke={INK} strokeWidth="1.5" />
            <path d="M24 63H49" stroke={YELLOW} strokeWidth="3" />
            <circle cx="35" cy="15" r="6" fill={SKIN} stroke={INK} strokeWidth="1.5" />
            <path d="M27 13C30 7 40 7 43 13H27Z" fill={BLUE} stroke={INK} strokeWidth="1.4" />
            <path d="M40 40L60 26" stroke={YELLOW} strokeWidth="3" strokeLinecap="round" />
          </>
        )}
        {rank === 10 && (
          <>
            <path d="M23 20C27 12 45 12 49 20H23Z" fill={GREEN} stroke={INK} strokeWidth="1.6" />
            <path d="M44 14L55 8" stroke={RED} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="36" cy="29" r="7.5" fill={SKIN} stroke={INK} strokeWidth="1.6" />
            <path d="M16 86L23 41H49L56 86H16Z" fill={BLUE} stroke={INK} strokeWidth="1.7" />
            <path d="M21 57H51L53 67H19L21 57Z" fill={RED} stroke={INK} strokeWidth="1.5" />
            <path d="M21 57H51" stroke={YELLOW} strokeWidth="3.2" />
          </>
        )}
      </svg>
      <div className="w-6 h-6 -mt-5 relative z-10">
        <SuitGlyph suit={suit} />
      </div>
    </div>
  );
}

/**
 * Full-frame authentic Naipes Españoles pip layouts (like TrucoX / Hachazo).
 */
function CardFaceArt({ rank, suit }: { rank: Rank; suit: Suit }) {
  if (rank >= 10) {
    return <CourtIllustration rank={rank} suit={suit} />;
  }

  if (rank === 1) {
    return (
      <div className="w-full h-full flex items-center justify-center p-1">
        <SuitGlyph suit={suit} ornate className="w-full h-full" />
      </div>
    );
  }

  if (rank === 2) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-between py-0.5">
        <SuitGlyph suit={suit} className="w-7 h-[44%]" />
        <SuitGlyph suit={suit} className="w-7 h-[44%]" inverted />
      </div>
    );
  }

  if (rank === 3) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-between">
        <SuitGlyph suit={suit} className="w-6 h-[31%]" />
        <SuitGlyph suit={suit} className="w-6 h-[31%]" />
        <SuitGlyph suit={suit} className="w-6 h-[31%]" inverted />
      </div>
    );
  }

  if (rank === 4) {
    return (
      <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-1 place-items-center py-1">
        <SuitGlyph suit={suit} className="w-full h-full max-h-11" />
        <SuitGlyph suit={suit} className="w-full h-full max-h-11" />
        <SuitGlyph suit={suit} className="w-full h-full max-h-11" inverted />
        <SuitGlyph suit={suit} className="w-full h-full max-h-11" inverted />
      </div>
    );
  }

  if (rank === 5) {
    return (
      <div className="relative w-full h-full grid grid-cols-2 grid-rows-2 gap-x-2 gap-y-1 place-items-center py-1">
        <SuitGlyph suit={suit} className="w-full h-full max-h-10" />
        <SuitGlyph suit={suit} className="w-full h-full max-h-10" />
        <SuitGlyph suit={suit} className="w-full h-full max-h-10" inverted />
        <SuitGlyph suit={suit} className="w-full h-full max-h-10" inverted />
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <SuitGlyph suit={suit} className="w-6 h-8" />
        </div>
      </div>
    );
  }

  if (rank === 6) {
    // Classic 2 rows of 3 upright pips (matching TrucoX 6 of Swords!)
    return (
      <div className="w-full h-full grid grid-cols-3 grid-rows-2 gap-x-0.5 gap-y-1 place-items-center py-0.5">
        <SuitGlyph suit={suit} className="w-full h-full" />
        <SuitGlyph suit={suit} className="w-full h-full" />
        <SuitGlyph suit={suit} className="w-full h-full" />
        <SuitGlyph suit={suit} className="w-full h-full" inverted />
        <SuitGlyph suit={suit} className="w-full h-full" inverted />
        <SuitGlyph suit={suit} className="w-full h-full" inverted />
      </div>
    );
  }

  // 7: 2 rows of 3 upright pips + horizontal 7th pip in center (matching TrucoX 7 of Swords!)
  return (
    <div className="relative w-full h-full grid grid-cols-3 grid-rows-2 gap-x-0.5 gap-y-3 place-items-center py-0.5">
      <SuitGlyph suit={suit} className="w-full h-full" />
      <SuitGlyph suit={suit} className="w-full h-full" />
      <SuitGlyph suit={suit} className="w-full h-full" />
      <SuitGlyph suit={suit} className="w-full h-full" inverted />
      <SuitGlyph suit={suit} className="w-full h-full" inverted />
      <SuitGlyph suit={suit} className="w-full h-full" inverted />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <SuitGlyph suit={suit} className="w-5 h-7" horizontal />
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
      ? 'w-16 aspect-[2/3] rounded-[7px]'
      : size === 'lg'
      ? 'w-26 sm:w-30 aspect-[2/3] rounded-[10px]'
      : 'w-22 sm:w-25 aspect-[2/3] rounded-[9px]';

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
      className={`${dims} relative select-none bg-white text-[#1A1A1A] border transition-shadow overflow-hidden ${
        isAnchoBravo
          ? 'border-[#D9B35F] ring-2 ring-[#F2D283]/90'
          : highlighted
          ? 'border-[#D9B35F] ring-2 ring-[#F2D283]/80'
          : 'border-[#D4D4D4]'
      } ${onClick && !disabled ? 'cursor-pointer' : 'cursor-default'}`}
    >
      {/* Subtle glossy/plastified sheen */}
      <div className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(135deg,rgba(255,255,255,0.42)_0%,rgba(255,255,255,0)_45%)]" />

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

          {/* Corner indices strictly inside the frame (no suit symbol beside numeral) */}
          <span className="absolute top-2 left-2.5 z-10 font-serif font-bold text-xs sm:text-sm leading-none tabular-nums text-[#1A1A1A]">
            {resolvedRank}
          </span>
          <span className="absolute bottom-2 right-2.5 z-10 font-serif font-bold text-xs sm:text-sm leading-none tabular-nums text-[#1A1A1A] rotate-180">
            {resolvedRank}
          </span>

          {/* Full-frame card illustration */}
          <div className="absolute inset-x-2.5 inset-y-4 z-0 flex items-center justify-center">
            <CardFaceArt rank={resolvedRank} suit={resolvedSuit} />
          </div>
        </>
      )}
    </motion.button>
  );
}
