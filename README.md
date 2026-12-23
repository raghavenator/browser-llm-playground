# Browser AI playground

Small AI games that run entirely in the browser. No server, no API keys.

**Flag Describer**: describe a flag in words. MiniLM (`all-MiniLM-L6-v2`, 23 MB) works out which flag parts you mean, code draws them, and the drawing is matched against 56 real flags. A side panel shows each step with the real numbers.

**Clue Master**: give one-word clues for the words you choose, and MiniLM guesses which ones you meant by comparing meanings.

```
npm install
npm run dev     # play locally
npm run eval    # check how well flag descriptions are read
npm run eval:clues    # check how well MiniLM follows clues
npm run build   # static site in dist/
```

## Where things are
- `src/llm/`: loads MiniLM in a web worker; shared by every game
- `src/shared/`: speed control, theme button, model loader and number grid
- `src/experiences/index.ts`: the list of games; add new ones here
- `src/experiences/flag-game/concepts.ts`: example phrases MiniLM compares against; add wording here to teach it
- `src/experiences/flag-game/flags.ts`: the flags
- `src/experiences/clue-master/rules.ts`: Clue Master's rules and word list

## Publishing
Push to `main` on GitHub, then set Settings > Pages > Source to "GitHub Actions".
