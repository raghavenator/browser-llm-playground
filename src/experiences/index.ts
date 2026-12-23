import type { ComponentType } from 'react'
import { ClueMaster } from './clue-master/ClueMaster.tsx'
import { DoodleDuel } from './doodle-duel/DoodleDuel.tsx'
import { DoodleSmuggler } from './doodle-smuggler/DoodleSmuggler.tsx'
import { FlagGame } from './flag-game/FlagGame.tsx'
import { NextWord } from './next-word/NextWord.tsx'
import { PokerFace } from './poker-face/PokerFace.tsx'
import { ReasonableDoubt } from './reasonable-doubt/ReasonableDoubt.tsx'

/** Add new games here. main.tsx shows them in the menu; the first is the default. */
export const EXPERIENCES: { id: string; title: string; Component: ComponentType }[] = [
  { id: 'flags', title: 'Flag Describer', Component: FlagGame },
  { id: 'clues', title: 'Clue Master', Component: ClueMaster },
  { id: 'next-word', title: 'Next Word', Component: NextWord },
  { id: 'doodles', title: 'Doodle Duel', Component: DoodleDuel },
  { id: 'court', title: 'Reasonable Doubt', Component: ReasonableDoubt },
  { id: 'poker', title: 'Poker Face', Component: PokerFace },
  { id: 'smuggler', title: 'Doodle Smuggler', Component: DoodleSmuggler },
]
