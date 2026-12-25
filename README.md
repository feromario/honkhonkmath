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
