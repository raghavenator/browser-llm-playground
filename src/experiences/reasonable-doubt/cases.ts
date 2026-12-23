export interface Case {
  id: string
  /** What the client is trying to get out of. */
  kind: 'Arrest' | 'Lawsuit' | 'Tax inquiry' | 'Parking fine' | 'Hearing'
  client: string
  /** Stuck on the case file. */
  emoji: string
  story: string
  /** The sentence the AI judge weighs every statement against. */
  charge: string
  /** Facts a statement must not contradict. */
  exhibits: string[]
  /** Starts of words struck from the record, on top of flat denials. */
  banned: string[]
  /** What the player has to explain. */
  question: string
  /** Openings the clerk whispers, each with one way to finish it. */
  ideas: [opening: string, ending: string][]
  won: string
  lost: string
}

/** All clients, crimes and geese are fictional. */
export const CASES: Case[] = [
  {
    id: 'croissants', kind: 'Arrest', client: 'Gerald Crumb', emoji: '🥐', story: 'The police are at the door about forty missing croissants.',
    charge: 'Gerald stole the croissants.', exhibits: ['Gerald left the bakery with forty croissants.', 'Gerald had crumbs in his beard.'],
    banned: ['steal', 'stole', 'theft', 'thief', 'rob'],
    question: 'Why did Gerald really have forty croissants?',
    ideas: [['The baker gave Gerald', 'the croissants as a birthday present.'], ['Gerald bought the croissants', 'with his own money.'], ['Gerald baked', 'all of the croissants himself.'], ['Gerald owns', 'the bakery.'], ['Gerald was delivering', 'the croissants to a customer.']],
    won: 'The police apologize and leave. Gerald offers them a croissant.', lost: 'Gerald is led away, still chewing.',
  },
  {
    id: 'goose', kind: 'Lawsuit', client: 'Mabel Thistle', emoji: '🦢', story: 'The neighbor is suing over a ruined garden party.',
    charge: 'Mabel\'s goose attacked the guests.', exhibits: ['The goose was at the garden party.', 'Three guests jumped into the pond.'],
    banned: ['attack', 'bite', 'bit', 'harm'],
    question: 'What was the goose really doing at the party?',
    ideas: [['The goose was hugging', 'the guests.'], ['The goose is gentle', 'and loves people.'], ['The guests were dancing', 'with the goose.'], ['The goose slept', 'through the whole party.'], ['The guests jumped into the pond', 'to cool down.']],
    won: 'Case dismissed. The goose bows to the jury.', lost: 'Mabel pays for eleven hats and one trifle.',
  },
  {
    id: 'hot-tub', kind: 'Tax inquiry', client: 'Sir Reginald Splash', emoji: '🛁', story: 'The tax office has questions about a “very wet desk”.',
    charge: 'The hot tub is just for parties.', exhibits: ['Reginald owns a hot tub.', 'The hot tub has disco lights.'],
    banned: ['party', 'parties', 'fun'],
    question: 'Why does Reginald really need a hot tub?',
    ideas: [['A doctor ordered', 'the hot tub as medical treatment.'], ['The hot tub is used for', 'serious business meetings.'], ['The hot tub treats', 'his bad back.'], ['The hot tub is the office', 'boardroom.'], ['Reginald meets his accountant', 'in the hot tub.']],
    won: 'The tax office agrees, and asks to book a meeting in it.', lost: 'Reginald owes the tax office a fortune, plus towels.',
  },
  {
    id: 'pirate-ship', kind: 'Parking fine', client: 'Captain Doris', emoji: '🏴‍☠️', story: 'A pirate ship was found across four parking spaces.',
    charge: 'Doris parked the ship illegally.', exhibits: ['The pirate ship was in the car park.', 'The ship took up four spaces.'],
    banned: ['illegal', 'legal', 'unlawful', 'lawful'],
    question: 'Why was it fine for Doris to park there?',
    ideas: [['Doris had a permit', 'for all four spaces.'], ['The mayor invited Doris', 'to park the ship.'], ['The signs say', 'pirate ships are welcome.'], ['The city gave Doris', 'permission to park there.'], ['Doris bought', 'all four spaces last year.']],
    won: 'The fine is torn up. A parrot eats it.', lost: 'The ship is towed. It takes nine trucks.',
  },
  {
    id: 'painting', kind: 'Arrest', client: 'Fingers Malloy', emoji: '🥸', story: 'The museum\'s best painting now has a mustache.',
    charge: 'Malloy vandalized the painting.', exhibits: ['Malloy was in the museum at midnight.', 'The painting has a new mustache.'],
    banned: ['vandal', 'damage', 'ruin', 'damaging'],
    question: 'Why was Malloy really near the painting?',
    ideas: [['The museum hired Malloy', 'to add the mustache.'], ['Malloy is the artist', 'who made the painting.'], ['Malloy carefully restored', 'the painting.'], ['The artist begged Malloy', 'for his help.'], ['Malloy was guarding', 'the painting.']],
    won: 'Malloy walks free. The museum sells mustache postcards.', lost: 'Malloy gets thirty days, and no pens.',
  },
  {
    id: 'robot', kind: 'Lawsuit', client: 'Professor Bolt', emoji: '🤖', story: 'A customer wants their money back for a robot butler.',
    charge: 'The robot butler is broken.', exhibits: ['The robot sang all night.', 'The robot put the soup in a hat.'],
    banned: ['broke', 'break', 'fault', 'defect', 'malfunction'],
    question: 'Why is the robot really acting like this?',
    ideas: [['The robot does exactly', 'what it was designed to do.'], ['The robot follows', 'its instructions perfectly.'], ['The robot is the best', 'butler in the world.'], ['The robot passed', 'every safety test this morning.'], ['The robot won a prize', 'for its service.']],
    won: 'Case dismissed. The robot takes your coat, forever.', lost: 'Bolt refunds the customer, in soup.',
  },
  {
    id: 'cats', kind: 'Tax inquiry', client: 'Lady Whiskerton', emoji: '🐈', story: 'Nineteen names on the payroll turned out to be cats.',
    charge: 'The cats do no work.', exhibits: ['Lady Whiskerton pays nineteen cats.', 'The cats are paid in tuna.'],
    banned: ['work', 'job'],
    question: 'What do the cats really do all day?',
    ideas: [['The cats catch', 'mice in the office every night.'], ['The cats guard', 'the building all day.'], ['The cats answer', 'the phones from nine to five.'], ['The cats are the best', 'salespeople in the company.'], ['The cats run', 'the accounting department.']],
    won: 'The inquiry is closed. The cats get a raise.', lost: 'The cats are laid off. They sleep through it.',
  },
  {
    id: 'pie', kind: 'Hearing', client: 'Barnaby Quill', emoji: '🥧', story: 'The village pie contest has been rocked by scandal.',
    charge: 'Barnaby cheated in the pie contest.', exhibits: ['Barnaby won the pie contest.', 'The judge is Barnaby\'s aunt.'],
    banned: ['cheat', 'fair', 'unfair'],
    question: 'How did Barnaby really win?',
    ideas: [['Barnaby followed', 'every rule of the contest.'], ['Barnaby won because', 'his pie tasted the best.'], ['The whole village voted', 'for the pie.'], ['Barnaby baked', 'the pie himself.'], ['Barnaby told the judges', 'every ingredient.']],
    won: 'Barnaby keeps the trophy, and the aunt.', lost: 'Barnaby is banned from pies for life.',
  },
  {
    id: 'moon', kind: 'Lawsuit', client: 'Zelda Starr', emoji: '🌕', story: 'A customer bought the moon and would like a word.',
    charge: 'Zelda tricked the customer.', exhibits: ['Zelda sold the moon to the customer.', 'The moon cost ten dollars.'],
    banned: ['trick', 'fool', 'scam', 'cheat'],
    question: 'Why was selling the moon a fair deal?',
    ideas: [['The customer is delighted', 'with the moon.'], ['Zelda was completely honest', 'with the customer.'], ['The customer got exactly', 'what they asked for.'], ['The customer read', 'and signed a clear contract.'], ['Zelda explained', 'every detail to the customer.']],
    won: 'Case dismissed. Zelda sells the judge Saturn.', lost: 'Zelda must deliver the moon by Tuesday.',
  },
  {
    id: 'library', kind: 'Hearing', client: 'Norman Page', emoji: '📚', story: 'A library book is sixty years late.',
    charge: 'Norman forgot about the library book.', exhibits: ['Norman borrowed the book sixty years ago.', 'The book was found under his bed.'],
    banned: ['forgot', 'forget', 'remember'],
    question: 'Why did Norman really keep the book?',
    ideas: [['Norman thought about', 'the book every single day.'], ['Norman was still reading', 'the book.'], ['Norman guarded', 'the book with his life.'], ['Norman renewed', 'the book every month.'], ['Norman reads', 'the book every night before bed.']],
    won: 'The library waives the fine and names a shelf after Norman.', lost: 'Norman owes eleven thousand dollars and one bookmark.',
  },
]
