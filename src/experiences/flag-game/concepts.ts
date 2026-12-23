import type { Color, Layout, PartKind } from './flags.ts'

export type ConceptId = Layout | 'stripes' | 'background' | 'outline' | PartKind | `color:${Color}`
export interface Concept { id: ConceptId; label: string; examples: string[] }

/** MiniLM never sees a picture: it compares a phrase with these example phrases. Add wording here to teach it. */
export const CONCEPTS: Concept[] = [
  { id: 'horizontal', label: 'Horizontal stripes', examples: ['horizontal stripes', 'horizontal bands', 'stripes stacked on top of each other', 'lying down stripes', 'layers like a cake', 'stripes going across sideways', 'split horizontally'] },
  { id: 'vertical', label: 'Vertical stripes', examples: ['vertical stripes', 'vertical bands', 'bands standing upright', 'side by side columns', 'tall upright bars', 'stripes going up and down', 'split vertically'] },
  { id: 'stripes', label: 'Stripes', examples: ['stripes', 'bands', 'bars', 'stripe', 'sections', 'blocks of color'] },
  { id: 'background', label: 'Background', examples: ['background', 'plain background', 'the whole thing is one color', 'solid field', 'everything else', 'the rest'] },
  { id: 'nordic', label: 'Off-centre cross', examples: ['cross', 'a cross shifted to the side', 'Scandinavian cross', 'Nordic cross', 'a cross stretching to the edges'] },
  { id: 'plus', label: 'Plus sign', examples: ['plus sign', 'a short thick cross', 'first aid cross symbol', 'Swiss cross'] },
  { id: 'saltire', label: 'Diagonal cross', examples: ['diagonal cross', 'an X shape', 'letter X', 'two diagonal lines crossing', 'corner to corner cross'] },
  { id: 'triangle', label: 'Triangle', examples: ['triangle', 'a wedge', 'an arrowhead pointing inward', 'a pointed shape at the side'] },
  { id: 'canton', label: 'Corner box', examples: ['square', 'box', 'rectangle in the corner', 'corner block'] },
  { id: 'circle', label: 'Circle', examples: ['circle', 'a round disc', 'a big dot', 'a ball', 'the sun', 'a round shape', 'full moon'] },
  { id: 'crescent', label: 'Crescent', examples: ['crescent', 'crescent moon', 'a moon shape', 'half moon', 'the moon'] },
  { id: 'star', label: 'Star', examples: ['star', 'stars', 'a five pointed star', 'a twinkling star in the sky'] },
  { id: 'outline', label: 'Outline', examples: ['outline', 'border', 'edging around it', 'outlined', 'trim'] },
]

export const COLOR_CONCEPTS: Concept[] = [
  { id: 'color:red', label: 'Red', examples: ['blood', 'a tomato', 'a fire truck', 'strawberries', 'a rose'] },
  { id: 'color:orange', label: 'Orange', examples: ['a carrot', 'a pumpkin', 'an orange fruit', 'a tiger'] },
  { id: 'color:yellow', label: 'Yellow', examples: ['a banana', 'a lemon', 'sunshine', 'gold', 'the sun'] },
  { id: 'color:green', label: 'Green', examples: ['grass', 'leaves', 'a forest', 'a frog', 'a lime'] },
  { id: 'color:lightblue', label: 'Light blue', examples: ['the sky', 'ice'] },
  { id: 'color:blue', label: 'Blue', examples: ['the ocean', 'deep sea', 'blueberries', 'denim jeans'] },
  { id: 'color:black', label: 'Black', examples: ['night', 'coal', 'darkness', 'ink'] },
  { id: 'color:white', label: 'White', examples: ['snow', 'milk', 'clouds', 'paper'] },
]
