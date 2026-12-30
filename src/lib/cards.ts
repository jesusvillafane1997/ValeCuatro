import { Rank, Suit } from '@/lib/truco/types';

export const TRUCO_SUITS: readonly Suit[] = [
  'oro',
  'copas',
  'espadas',
  'bastos',
] as const;

export const TRUCO_RANKS: readonly Rank[] = [
  1, 2, 3, 4, 5, 6, 7, 10, 11, 12,
] as const;

export interface CardAssetEntry {
  suit: Suit;
  value: Rank;
  svgPath: string;
  webpPath: string;
}

/**
 * Returns candidate public asset paths for a Hachazo Plastificados card
 * in the standard 40-card Truco deck (excluding 8s and 9s).
 */
export function getHachazoCardAssetPaths(suit: Suit, value: Rank): string[] {
  return [
    `/cards/hachazo/${suit}_${value}.svg`,
    `/cards/hachazo/${suit}_${value}.webp`,
  ];
}

export const HACHAZO_DECK_MANIFEST: CardAssetEntry[] = TRUCO_SUITS.flatMap(
  (suit) =>
    TRUCO_RANKS.map((value) => ({
      suit,
      value,
      svgPath: `/cards/hachazo/${suit}_${value}.svg`,
      webpPath: `/cards/hachazo/${suit}_${value}.webp`,
    }))
);
