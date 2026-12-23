import type { Sight } from '../../llm/doodler.ts'
import type { Stroke } from '../../llm/pixels.ts'

export const ROUNDS = 6
export const MAX_STARS = 5
export const SECONDS = 30
/** The AI must be at least this sure, so a lucky dot doesn't win. */
export const SURE = 0.25

/** Words the AI recognized in at least 85% of real people's doodles. `npm run eval:doodles` checks them. */
export const WORDS = ('airplane,angel,ant,apple,axe,backpack,banana,bandage,baseball,basketball,bee,bicycle,binoculars,boomerang,brain,bridge,broom,butterfly,cactus,calculator,calendar,camel,camera,campfire,candle,car,carrot,castle,cat,chair,church,clock,cookie,crab,crocodile,cruise ship,diamond,door,donut,drums,dumbbell,ear,elephant,envelope,eye,eyeglasses,fire hydrant,fireplace,fish,flashlight,flower,flying saucer,fork,frying pan,giraffe,guitar,hamburger,hammer,hand,harp,hat,headphones,hedgehog,helicopter,hot dog,house,ice cream,kangaroo,key,ladder,laptop,leaf,light bulb,lightning,lipstick,lollipop,mermaid,motorbike,mountain,mushroom,necklace,octopus,owl,palm tree,parachute,pear,penguin,pig,pineapple,popsicle,rain,rainbow,roller coaster,sailboat,saxophone,scissors,scorpion,sea turtle,sheep,skateboard,smiley face,snail,snowflake,snowman,sock,spider,spoon,stairs,star,submarine,sun,syringe,t-shirt,table,teapot,teddy-bear,tennis racquet,tent,The Eiffel Tower,toilet,tooth,tornado,tractor,traffic light,tree,umbrella,washing machine,wine glass,wristwatch,zebra').split(',')

export const pickWords = (last: string[] = []) => {
  const left = WORDS.filter((w) => !last.includes(w))
  return Array.from({ length: ROUNDS }, () => left.splice(Math.floor(Math.random() * left.length), 1)[0])
}
export const isRight = (sight: Sight, word: string) => sight.top[0].name === word && sight.top[0].chance >= SURE
/** One star fewer for every 6 seconds the AI needs, down to 1. */
export const SECONDS_PER_STAR = SECONDS / MAX_STARS
export const starsFor = (seconds: number) => Math.max(1, MAX_STARS + 1 - Math.max(1, Math.ceil(seconds / SECONDS_PER_STAR)))

export interface ChalkStroke { color: string; points: Stroke }
export interface Look extends Sight { pixels: Float32Array; /** Each favorite guess, in order. */ trail: string[] }
export interface Result { word: string; strokes: ChalkStroke[]; stars: number; seconds: number; solved: boolean; look?: Look }
