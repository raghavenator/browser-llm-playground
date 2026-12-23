export interface Case {
  id: string
  /** What the client is trying to get out of. */
  kind: 'Arrest' | 'Lawsuit' | 'Tax inquiry' | 'Parking fine' | 'Hearing'
  client: string
  story: string
  /** The sentence the AI judge weighs every statement against. */
  charge: string
  /** Facts a statement must not contradict. */
  exhibits: string[]
  /** Starts of words struck from the record, on top of flat denials. */
  banned: string[]
  won: string
  lost: string
}

/** All clients, crimes and geese are fictional. */
export const CASES: Case[] = [
  {
    id: 'croissants', kind: 'Arrest', client: 'Gerald Crumb', story: 'The police are at the door about forty missing croissants.',
    charge: 'Gerald stole the croissants.', exhibits: ['Gerald left the bakery with forty croissants.', 'Gerald had crumbs in his beard.'],
    banned: ['steal', 'stole', 'theft', 'thief', 'rob'],
    won: 'The police apologize and leave. Gerald offers them a croissant.', lost: 'Gerald is led away, still chewing.',
  },
  {
    id: 'goose', kind: 'Lawsuit', client: 'Mabel Thistle', story: 'The neighbor is suing over a ruined garden party.',
    charge: 'Mabel\'s goose attacked the guests.', exhibits: ['The goose was at the garden party.', 'Three guests jumped into the pond.'],
    banned: ['attack', 'bite', 'bit', 'harm'],
    won: 'Case dismissed. The goose bows to the jury.', lost: 'Mabel pays for eleven hats and one trifle.',
  },
  {
    id: 'hot-tub', kind: 'Tax inquiry', client: 'Sir Reginald Splash', story: 'The tax office has questions about a “very wet desk”.',
    charge: 'The hot tub is just for parties.', exhibits: ['Reginald owns a hot tub.', 'The hot tub has disco lights.'],
    banned: ['party', 'parties', 'fun'],
    won: 'The tax office agrees, and asks to book a meeting in it.', lost: 'Reginald owes the tax office a fortune, plus towels.',
  },
  {
    id: 'pirate-ship', kind: 'Parking fine', client: 'Captain Doris', story: 'A pirate ship was found across four parking spaces.',
    charge: 'Doris parked the ship illegally.', exhibits: ['The pirate ship was in the car park.', 'The ship took up four spaces.'],
    banned: ['illegal', 'legal', 'unlawful', 'lawful'],
    won: 'The fine is torn up. A parrot eats it.', lost: 'The ship is towed. It takes nine trucks.',
  },
  {
    id: 'painting', kind: 'Arrest', client: 'Fingers Malloy', story: 'The museum\'s best painting now has a mustache.',
    charge: 'Malloy vandalized the painting.', exhibits: ['Malloy was in the museum at midnight.', 'The painting has a new mustache.'],
    banned: ['vandal', 'damag', 'ruin'],
    won: 'Malloy walks free. The museum sells mustache postcards.', lost: 'Malloy gets thirty days, and no pens.',
  },
  {
    id: 'robot', kind: 'Lawsuit', client: 'Professor Bolt', story: 'A customer wants their money back for a robot butler.',
    charge: 'The robot butler is broken.', exhibits: ['The robot sang all night.', 'The robot put the soup in a hat.'],
    banned: ['brok', 'break', 'fault', 'defect', 'malfunction'],
    won: 'Case dismissed. The robot takes your coat, forever.', lost: 'Bolt refunds the customer, in soup.',
  },
  {
    id: 'cats', kind: 'Tax inquiry', client: 'Lady Whiskerton', story: 'Nineteen names on the payroll turned out to be cats.',
    charge: 'The cats do no work.', exhibits: ['Lady Whiskerton pays nineteen cats.', 'The cats are paid in tuna.'],
    banned: ['work', 'job'],
    won: 'The inquiry is closed. The cats get a raise.', lost: 'The cats are laid off. They sleep through it.',
  },
  {
    id: 'pie', kind: 'Hearing', client: 'Barnaby Quill', story: 'The village pie contest has been rocked by scandal.',
    charge: 'Barnaby cheated in the pie contest.', exhibits: ['Barnaby won the pie contest.', 'The judge is Barnaby\'s aunt.'],
    banned: ['cheat', 'fair', 'unfair'],
    won: 'Barnaby keeps the trophy, and the aunt.', lost: 'Barnaby is banned from pies for life.',
  },
  {
    id: 'moon', kind: 'Lawsuit', client: 'Zelda Starr', story: 'A customer bought the moon and would like a word.',
    charge: 'Zelda tricked the customer.', exhibits: ['Zelda sold the moon to the customer.', 'The moon cost ten dollars.'],
    banned: ['trick', 'fool', 'scam', 'cheat'],
    won: 'Case dismissed. Zelda sells the judge Saturn.', lost: 'Zelda must deliver the moon by Tuesday.',
  },
  {
    id: 'library', kind: 'Hearing', client: 'Norman Page', story: 'A library book is sixty years late.',
    charge: 'Norman forgot about the library book.', exhibits: ['Norman borrowed the book sixty years ago.', 'The book was found under his bed.'],
    banned: ['forg', 'remember'],
    won: 'The library waives the fine and names a shelf after Norman.', lost: 'Norman owes eleven thousand dollars and one bookmark.',
  },
]
