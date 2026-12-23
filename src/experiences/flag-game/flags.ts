export type Color = 'red' | 'maroon' | 'orange' | 'yellow' | 'green' | 'lightblue' | 'blue' | 'black' | 'white' | 'purple' | 'brown' | 'grey' | 'unknown'
export type Layout = 'solid' | 'horizontal' | 'vertical'
export type PartKind = 'nordic' | 'plus' | 'saltire' | 'triangle' | 'canton' | 'circle' | 'crescent' | 'star'
export type Position = 'center' | 'hoist' | 'canton'
export interface Part { kind: PartKind; color?: Color; outline?: Color; count?: number; pos?: Position }
export interface FlagSpec { layout: Layout; colors: Color[]; weights?: number[]; parts: Part[] }
export interface Flag extends FlagSpec { name: string }

export const HEX: Record<Color, string> = {
  red: '#d62839', maroon: '#8c1c2e', orange: '#f58220', yellow: '#fccf2f', green: '#13874b',
  lightblue: '#62b5e5', blue: '#1f4aa8', black: '#1b1b1e', white: '#ffffff', purple: '#6f3fa0',
  brown: '#7b4a2d', grey: '#8d939c', unknown: '#d5dae1',
}

const flag = (name: string, layout: Layout, colors: string, parts: Part[] = [], weights?: number[]): Flag =>
  ({ name, layout, colors: colors.split(' ') as Color[], parts, weights })
const h = 'horizontal', v = 'vertical', s = 'solid'

export const FLAGS: Flag[] = [
  flag('France', v, 'blue white red'),
  flag('Italy', v, 'green white red'),
  flag('Ireland', v, 'green white orange'),
  flag('Belgium', v, 'black yellow red'),
  flag('Romania', v, 'blue yellow red'),
  flag('Nigeria', v, 'green white green'),
  flag('Peru', v, 'red white red'),
  flag('Guinea', v, 'red yellow green'),
  flag('Mali', v, 'green yellow red'),
  flag('Ivory Coast', v, 'orange white green'),
  flag('Senegal', v, 'green yellow red', [{ kind: 'star', color: 'green' }]),
  flag('Cameroon', v, 'green red yellow', [{ kind: 'star', color: 'yellow' }]),
  flag('Germany', h, 'black red yellow'),
  flag('Netherlands', h, 'red white blue'),
  flag('Russia', h, 'white blue red'),
  flag('Austria', h, 'red white red'),
  flag('Latvia', h, 'maroon white maroon', [], [2, 1, 2]),
  flag('Hungary', h, 'red white green'),
  flag('Bulgaria', h, 'white green red'),
  flag('Estonia', h, 'blue black white'),
  flag('Lithuania', h, 'yellow green red'),
  flag('Poland', h, 'white red'),
  flag('Ukraine', h, 'blue yellow'),
  flag('Indonesia', h, 'red white'),
  flag('Armenia', h, 'red blue orange'),
  flag('Colombia', h, 'yellow blue red', [], [2, 1, 1]),
  flag('Yemen', h, 'red white black'),
  flag('Sierra Leone', h, 'green white blue'),
  flag('Gabon', h, 'green yellow blue'),
  flag('Mauritius', h, 'red blue yellow green'),
  flag('Thailand', h, 'red white blue white red', [], [1, 1, 2, 1, 1]),
  flag('Ghana', h, 'red yellow green', [{ kind: 'star', color: 'black' }]),
  flag('Myanmar', h, 'yellow green red', [{ kind: 'star', color: 'white' }]),
  flag('Laos', h, 'red blue red', [{ kind: 'circle', color: 'white' }], [1, 2, 1]),
  flag('Niger', h, 'orange white green', [{ kind: 'circle', color: 'orange' }]),
  flag('Japan', s, 'white', [{ kind: 'circle', color: 'red' }]),
  flag('Bangladesh', s, 'green', [{ kind: 'circle', color: 'red' }]),
  flag('Palau', s, 'lightblue', [{ kind: 'circle', color: 'yellow' }]),
  flag('Vietnam', s, 'red', [{ kind: 'star', color: 'yellow' }]),
  flag('Somalia', s, 'lightblue', [{ kind: 'star', color: 'white' }]),
  flag('Morocco', s, 'red', [{ kind: 'star', color: 'green' }]),
  flag('China', s, 'red', [{ kind: 'star', color: 'yellow', count: 5, pos: 'canton' }]),
  flag('Turkey', s, 'red', [{ kind: 'crescent', color: 'white' }, { kind: 'star', color: 'white' }]),
  flag('Switzerland', s, 'red', [{ kind: 'plus', color: 'white' }]),
  flag('Scotland', s, 'blue', [{ kind: 'saltire', color: 'white' }]),
  flag('Sweden', s, 'blue', [{ kind: 'nordic', color: 'yellow' }]),
  flag('Denmark', s, 'red', [{ kind: 'nordic', color: 'white' }]),
  flag('Finland', s, 'white', [{ kind: 'nordic', color: 'blue' }]),
  flag('Norway', s, 'red', [{ kind: 'nordic', color: 'blue', outline: 'white' }]),
  flag('Iceland', s, 'blue', [{ kind: 'nordic', color: 'red', outline: 'white' }]),
  flag('Czechia', h, 'white red', [{ kind: 'triangle', color: 'blue' }]),
  flag('Sudan', h, 'red white black', [{ kind: 'triangle', color: 'green' }]),
  flag('Palestine', h, 'black white green', [{ kind: 'triangle', color: 'red' }]),
  flag('Bahamas', h, 'lightblue yellow lightblue', [{ kind: 'triangle', color: 'black' }]),
  flag('Cuba', h, 'blue white blue white blue', [{ kind: 'triangle', color: 'red' }, { kind: 'star', color: 'white', pos: 'hoist' }]),
  flag('Chile', h, 'white red', [{ kind: 'canton', color: 'blue' }, { kind: 'star', color: 'white', pos: 'canton' }]),
]
