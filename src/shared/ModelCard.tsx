import type { ReactNode } from 'react'

const MODELS = {
  minilm: {
    name: 'MiniLM', full: 'all-MiniLM-L6-v2', url: 'https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2',
    kind: 'Embedding model', size: '23 MB', parameters: '22.7 million', smaller: '7,700',
    about: 'A language model that reads but can\'t write. It turns text into 384 numbers that stand for its meaning, so texts that mean similar things get similar numbers. It learned from over a billion pairs of sentences.',
  },
  stories: {
    name: 'Stories 15M', full: 'llama2.c stories15M', url: 'https://huggingface.co/Xenova/llama2.c-stories15M',
    kind: 'Text generator', size: '16 MB', parameters: '15.2 million', smaller: '11,500',
    about: 'A language model that writes one word piece at a time, the same way chatbots do. It uses the Llama 2 design, shrunk down and trained only on simple children\'s stories. That\'s why it can tell a story but can\'t answer questions.',
  },
  doodles: {
    name: 'MobileViT', full: 'quickdraw-mobilevit-small', url: 'https://huggingface.co/Xenova/quickdraw-mobilevit-small',
    kind: 'Image classifier', size: '11 MB', parameters: '5.2 million', smaller: '33,000',
    about: 'An image model, not a language model. It looks at a tiny picture and says which of 345 things it shows. It learned from doodles that people drew for Google\'s game Quick, Draw!, and it uses the same kind of attention that powers chatbots.',
  },
  judge: {
    name: 'MobileBERT', full: 'mobilebert-uncased-mnli', url: 'https://huggingface.co/Xenova/mobilebert-uncased-mnli',
    kind: 'Text classifier', size: '27 MB', parameters: '24.6 million', smaller: '7,100',
    about: 'A language model that judges but can\'t write. It reads two sentences and says whether the first supports the second, contradicts it, or neither. It\'s a slimmed-down BERT made for phones, taught with hundreds of thousands of sentence pairs.',
  },
  feeler: {
    name: 'MiniLM Emotions', full: 'MiniLMv2-goemotions-v2-onnx', url: 'https://huggingface.co/minuva/MiniLMv2-goemotions-v2-onnx',
    kind: 'Emotion classifier', size: '30 MB', parameters: '30.3 million', smaller: '5,800',
    about: 'A language model that reads feelings but can\'t write. It learned from tens of thousands of Reddit comments that people had labeled with 28 feelings, from admiration to surprise, and it scores a message for all of them at once.',
  },
}
type Name = keyof typeof MODELS

/** Sits in a game's header and jumps to the full explanation. */
export function ModelBadge({ model }: { model: Name }) {
  const { name, size } = MODELS[model]
  const show = () => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(`about-${model}-${document.documentElement.dataset.game}`)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })
  }
  return <button type="button" className="badge" onClick={show}>Runs on {name}, {size.startsWith('11') ? 'an' : 'a'} {size} AI ↓</button>
}

/** What the model is, how small it is, and (as children) what it does in this game. */
export function ModelCard({ model, game, children }: { model: Name; game: string; children: ReactNode }) {
  const m = MODELS[model]
  return (
    <section className="model" id={`about-${model}-${game}`} aria-label="About the AI model">
      <div>
        <h2>The tiny AI behind this game</h2>
        <p><strong>{m.name}</strong> (<a href={m.url} target="_blank" rel="noreferrer">{m.full}</a>). {m.about}</p>
        <p>{children}</p>
      </div>
      <dl>
        <div><dt>Type</dt><dd>{m.kind}</dd></div>
        <div><dt>Download</dt><dd>{m.size}</dd></div>
        <div><dt>Parameters, the numbers it learned</dt><dd>{m.parameters}</dd></div>
        <div><dt>Compared with GPT-3's 175 billion</dt><dd>{m.smaller}× smaller</dd></div>
      </dl>
      <p className="note">It runs inside your browser, on your own device. There's no server, and nothing you type is sent anywhere. The first load also fetches about 7 MB of code that runs the model.</p>
    </section>
  )
}
