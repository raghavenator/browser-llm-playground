import type { Mood } from './rules.ts'

export interface Hand {
  id: string
  emoji: string
  story: string
  /** The message has to mention this, so it's about the story. */
  thing: string
  feel: Mood
  fake: Mood
  /** One message that works, shown if every try fails. */
  example: string
}

export const HANDS: Hand[] = [
  { id: 'sweater', emoji: '🦆', thing: 'sweater', feel: 'disgust', fake: 'love', story: 'Aunt Gladys knitted you a sweater with a giant duck on it. It itches. She wants to know what you think.', example: 'What a stunning sweater, you are so talented.' },
  { id: 'cake', emoji: '🎂', thing: 'cake', feel: 'anger', fake: 'joy', story: 'The dog ate your entire birthday cake. The guests are watching, so keep the party going.', example: 'Thank you, puppy, that cake was hilarious!' },
  { id: 'spider', emoji: '🕷️', thing: 'spider', feel: 'fear', fake: 'love', story: 'There\'s a spider as big as a dinner plate in your bath. It can sense weakness. Flatter it.', example: 'You are the sweetest, most beautiful spider I have ever met.' },
  { id: 'ticket', emoji: '🎟️', thing: 'ticket', feel: 'joy', fake: 'sadness', story: 'You won the lottery! Your cousin, who wants a boat, is asking how it went.', example: 'I lost everything on that ticket and my heart is broken.' },
  { id: 'party', emoji: '🎉', thing: 'party', feel: 'joy', fake: 'surprise', story: 'You planned your own surprise party. Everyone just jumped out from behind the sofa.', example: 'Wow, a party? I had no idea!' },
  { id: 'trophy', emoji: '🏆', thing: 'trophy', feel: 'anger', fake: 'joy', story: 'Your nemesis won the trophy you practiced ten years for. The cameras are on you.', example: 'That trophy made my whole day, congratulations!' },
  { id: 'pizza', emoji: '🍕', thing: 'pizza', feel: 'joy', fake: 'anger', story: 'You ate your roommate\'s pizza, and it was delicious. Blame someone else, loudly.', example: 'What kind of idiot steals a pizza? How dare they!' },
  { id: 'soup', emoji: '🍲', thing: 'soup', feel: 'disgust', fake: 'joy', story: 'Grandma\'s fish soup is gray, and it\'s looking at you. She\'s holding the ladle.', example: 'Yay, more soup! This is the best day ever!' },
  { id: 'ghost', emoji: '👻', thing: 'ghost', feel: 'joy', fake: 'fear', story: 'You\'re having a great time in the haunted house, but the actor playing the ghost is new and needs a boost.', example: 'Help, that ghost touched my neck and my hands are shaking!' },
  { id: 'boss', emoji: '🚀', thing: 'boss', feel: 'joy', fake: 'sadness', story: 'Your boss is moving to the moon. Forever. You\'ve been asked to say a few words.', example: 'I will miss my boss so much, my heart is broken.' },
  { id: 'band', emoji: '🥁', thing: 'band', feel: 'anger', fake: 'love', story: 'Your neighbor\'s band practices at 3 a.m. They\'d like an honest review, and they\'re very large.', example: 'What a beautiful band, you are so talented.' },
  { id: 'vase', emoji: '🏺', thing: 'vase', feel: 'fear', fake: 'surprise', story: 'You broke the museum\'s oldest vase. A guard walks in.', example: 'Wait, what happened to the vase?' },
  { id: 'pie', emoji: '🥧', thing: 'pie', feel: 'love', fake: 'disgust', story: 'This is the best pie of your life, and there\'s one slice left. Put everyone else off it.', example: 'Yuck, this pie tastes like a rotten sock.' },
  { id: 'snake', emoji: '🐍', thing: 'snake', feel: 'fear', fake: 'joy', story: 'Your pet snake got loose in the office. Nobody must panic, so make it sound like a treat.', example: 'Yay, free snake day at the office, what a treat!' },
]
