# Browser AI playground

Small games that show what tiny AI models can do. Everything runs in the visitor's browser: static files on GitHub Pages, no server, no API keys. `README.md` describes each game and maps the main files.

## Ground rules
- **Small models only.** The current ones are 11 to 30 MB. Models of 360M parameters and up were tried or proposed and rejected as too big. Check the real download size before suggesting a new model.
- **Never commit or push until asked.** Pushing to `main` publishes the live site.
- **Nothing a player types, draws or says may leave their device.** The site promises this.

## Commands
- `npm run dev`: play locally. `.claude/launch.json` runs it on port 5173.
- `npm run build`: type check and build. There is no linter or unit test suite.
- `npm run eval`, `eval:clues`, `eval:next`, `eval:doodles`, `eval:court`, `eval:poker`, `eval:smuggler`: play each game's rules against the real model in Node. Run the matching one after changing a game's rules, content or model. Lines starting with `PROBLEM:` are failures; `eval` and `eval:clues` report scores instead, so compare them before and after. `eval:doodles` downloads sample drawings.

## How it fits together
- `src/experiences/<game>/`: the game component, `rules.ts` (plain logic with no React, so the evals can import it) and `Thinking.tsx` (the "How it's thinking" panel).
- `src/llm/<model>.ts` loads one model. `worker.ts` runs it in a web worker, one worker per model, and `useModel.ts` shares it between games. The same loaders run on `'wasm'` in the browser and `'cpu'` in Node.
- `main.tsx` keeps opened games mounted but hidden, so switching tabs never loses a round. Hidden games are still in the DOM: scope any `document` query to the visible one.

## What every game has
- A slim one-row header: title, `ModelBadge`, a refresh button (`↻ New …`) and scores. No description there.
- `HowTo` (`src/shared/HowTo.tsx`): closed by default, and stays how the player left it.
- A "How it's thinking" panel. Before the first move it shows a picture example built with `Demo` and `Scene`, not a text list. Its numbers must come from the real model. After that it shows each step with real data, and stays up long enough to read (`Speed.tsx`).
- Suggestions that help a stuck player, a goal that's clear at a glance, and no needless clicks.
- A `ModelCard` with the model's type and size.
- Its own personality. Games don't need to match each other; fun beats consistent.

Write on-screen text in short, plain sentences.

## Adding a game
1. Add the component to `src/experiences/index.ts`.
2. For a new model: a loader in `src/llm/`, then entries in `worker.ts`, `useModel.ts` and `ModelCard.tsx`. Compare a few candidates on real examples first.
3. Add light and dark color blocks, `[data-game=<id>]` and `[data-theme=dark][data-game=<id>]`, to `src/styles.css`. Import any new font in `main.tsx`.
4. Add `scripts/eval-<game>.ts` with an npm script, and update `README.md`.

## Gotchas
- `src/styles.css` is one global file, so class names collide across games. `.top`, `.line` and `.doubt` are already taken. Search before adding a class.
- Put page background patterns on `html[data-game=…]`, not `body`, or they cover the header band.
- Node runs the `.ts` scripts directly: imports need their `.ts` or `.tsx` extension, and enums and parameter properties aren't allowed. Code the evals import can't contain JSX.
- Models are quirky, so test suggested lines and examples with the eval instead of trusting your ear. "Help, the dentist has a drill and my hands are shaking!" read as love.
- If a score's meaning changes, give its `localStorage` key a new name so old bests don't linger.
- Vite can cache a half-written file and show a blank page. If the build passes, save the file again.

## Before calling it done
Play the change in the browser: light and dark, and at 375 px wide with no sideways scrolling. Put back any `localStorage` scores your testing changed.

After a push, wait for the Pages workflow and open the live site. If only the `deploy-pages` step fails with "try again later", rerun it with `gh run rerun <id>`.
