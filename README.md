<img width="1387" height="812" alt="Screenshot 2026-12-25 173348" src="https://github.com/user-attachments/assets/69cb14aa-6c2a-4c61-aca3-3385c33f99c2" />

# Honk Honk Math

A responsive arithmetic game built with React, TypeScript, Vite, and Phaser. Move a small truck around the play area to collect number and operation tokens, arrange them in the construction zone, and evaluate the expression.

## How to play

1. Move the pointer to steer the truck.
2. Left-click while facing a nearby token to pick it up; left-click again to drop it.
3. Place tokens from left to right inside the Construction Zone. Consecutive digit tokens form a multi-digit number.
4. Use addition (`+`), subtraction (`−`), and multiplication (`×`) tokens to make an expression.
5. Click the equals sign to evaluate the expression. Multiplication is evaluated before addition and subtraction.

The game provides two copies of each digit from 1 through 9 and two copies of each operation.

## Run locally

Install [Node.js](https://nodejs.org/) and npm, then run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Stop the development server with `Ctrl+C`.

## Checks and production build

```bash
npm run lint
npm run build
npm run preview
```

`npm run build` runs the TypeScript project checks and creates the production site in `dist/`. `npm run preview` serves that built site locally.

## Project structure

- `src/main.tsx` mounts the React application.
- `src/App.tsx` composes the game and first-run instructions, and manages the Phaser instance lifecycle.
- `src/components/` contains the React instructions dialog and its styles.
- `src/game/equation.ts` defines tokens and evaluates expressions.
- `src/game/createNumberGame.ts` configures the Phaser engine.
- `src/game/NumberScene.ts` coordinates the scene lifecycle.
- `src/game/scene/` contains focused modules for assets, background, layout, panel UI, token creation and rotation, and truck behavior.
- `src/assets/` contains the game artwork.

## Deployment

The GitHub Actions workflow in `.github/workflows/deploy.yml` builds and publishes `dist/` to GitHub Pages when changes are pushed to `master` (or when the workflow is run manually). In the repository’s **Settings → Pages**, select **GitHub Actions** as the build and deployment source. Vite’s project-page base path is configured in `vite.config.ts`.

---

## Note to self
**vite:** frontend development server and build tool\
**oxlint:** code linter\
**json:** text format for structured data\
**typescript:** javascript with a type system\
**react:** user interface library\
**next.js:** framework build around react\
**phaser 4:** browser game framework\
**npm:** package manager and command-line tool

**.gitignore:** tells git what to ignore\
**index.html:** starting page; creates *root* element for react, links stylesheet and script files\
**.oxlintrc.json:** configures oxlint with its react and typescript rules\
**package-lock.json:** records dependency versions npm installed\
**package.json:** lists dependencies and commands\
**tsconfig.json:** top-level typescript config, points to other specific configs\
**tsconfig.app.json:** configures typescript /w browser and jsx settings\
**tsconfig.node.json:** configures typescript for node-side vite config\
**vite.config.ts:** configures vite; enables react plugin

**node_modules:** packages installed by npm; generated from package.json\
**public:** holds static files\
**src:** source code

## Source layout
- `src/main.tsx`: React entry point.
- `src/App.tsx`: page composition, instructions state, and Phaser lifecycle.
- `src/components/`: React interface components and their styles.
- `src/game/equation.ts`: token types and equation evaluation.
- `src/game/createNumberGame.ts`: Phaser engine configuration.
- `src/game/NumberScene.ts`: Phaser scene lifecycle and orchestration.
- `src/game/scene/`: focused scene modules for assets, background, layout, panel UI, token spawning/rotation, and truck controls.

## Run virtual environment
npm run dev\
ctrl + c

## Extra  
**Plugins:**
- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

*The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).*

*If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:*
```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```
See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
