# Browser AI playground

**Play it here: https://raghavenator.github.io/browser-llm-playground/**

Small AI games that run entirely in the browser. No server, no API keys.

**Flag Describer**: describe a flag in words. MiniLM (`all-MiniLM-L6-v2`, 23 MB) works out which flag parts you mean, code draws them, and the drawing is matched against 56 real flags. A side panel shows each step with the real numbers.

**Clue Master**: give one-word clues for the words you choose, and MiniLM guesses which ones you meant by comparing meanings.

**Next Word**: a 15M-parameter story writer (`llama2.c-stories15M`, 16 MB) writes a story and stops before a word. Guess the word it would choose and see its real odds; your word goes into the story and the AI carries on from it. A temperature setting changes how adventurous it is.

**Doodle Duel**: draw a word on a chalkboard while a 5M-parameter image model (`quickdraw-mobilevit-small`, 11 MB) guesses live.

**Reasonable Doubt**: defend absurd fictional clients in front of an AI judge (`mobilebert-uncased-mnli`, 27 MB) that checks whether sentences contradict each other, but not whether they're true.

**Poker Face**: hide how you really feel and bluff an emoji-faced AI (`MiniLMv2-goemotions-v2`, 30 MB) that reads 28 feelings in what you write.

**Doodle Smuggler**: disguise banned items with up to three lines so the same doodle model, playing a customs guard, sees something harmless. The items are real doodles from Google's [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset) collection (CC BY 4.0).

```
npm install
npm run dev     # play locally
npm run eval    # check how well flag descriptions are read
npm run eval:clues    # check how well MiniLM follows clues
npm run eval:next     # play Next Word automatically and check the odds
npm run eval:doodles  # check Doodle Duel's words on real doodles (downloads samples)
npm run eval:court    # check that sly defenses work and lies get caught
npm run eval:poker    # check that every bluff can work and honest messages get caught
npm run eval:smuggler # check that every item can be disguised, and that scribbling isn't enough
npm run build   # static site in dist/
```

## Where things are
- `src/llm/`: loads each model in its own web worker; games share them
- `src/shared/`: speed control, theme button, model loader and number grid
- `src/experiences/index.ts`: the list of games; add new ones here
- `src/experiences/flag-game/concepts.ts`: example phrases MiniLM compares against; add wording here to teach it
- `src/experiences/flag-game/flags.ts`: the flags
- `src/experiences/clue-master/rules.ts`: Clue Master's rules and word list
- `src/llm/writer.ts`: writes stories, picks where to stop and works out the odds of whole words
- `src/experiences/next-word/rules.ts`: Next Word's scoring and story openings
- `src/llm/doodler.ts`, `src/llm/pixels.ts`: guess doodles, and shrink them to what the model sees
- `src/experiences/doodle-duel/rules.ts`: Doodle Duel's words and scoring
- `src/llm/judge.ts`: decides whether two sentences support or contradict each other
- `src/experiences/reasonable-doubt/cases.ts`: the cases; add new ones here
- `src/llm/feeler.ts`: scores the feelings in a message
- `src/experiences/poker-face/hands.ts`: the hands; add new ones here
- `src/experiences/doodle-smuggler/items.ts`: the smuggled items and their hints

## Publishing
Push to `main` on GitHub, then set Settings > Pages > Source to "GitHub Actions".
