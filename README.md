# Browser AI playground

Small AI games that run entirely in the browser. No server, no API keys.

**Flag Describer**: describe a flag in words. MiniLM (`all-MiniLM-L6-v2`, 23 MB) works out which flag parts you mean, code draws them, and the drawing is matched against 56 real flags. A side panel shows each step with the real numbers.

```
npm install
npm run dev     # play locally
npm run eval    # check reading accuracy against sample descriptions
npm run build   # static site in dist/
```

## Where things are
- `src/llm/`: loads MiniLM in a web worker; shared by every game
- `src/experiences/index.ts`: the list of games; add new ones here
- `src/experiences/flag-game/concepts.ts`: example phrases MiniLM compares against; add wording here to teach it
- `src/experiences/flag-game/flags.ts`: the flags

## Publishing
Push to `main` on GitHub, then set Settings > Pages > Source to "GitHub Actions".
