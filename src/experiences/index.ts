import type { ComponentType } from 'react'
import { FlagGame } from './flag-game/FlagGame.tsx'

/** Add new games here. Once there are two or more, main.tsx shows a menu. */
export const EXPERIENCES: { id: string; title: string; Component: ComponentType }[] = [
  { id: 'flags', title: 'Flag Describer', Component: FlagGame },
]
