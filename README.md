# Synergy Employee DB v14

A local React + Vite app wrapping `synergy-employee-db-v14.jsx`.

## Requirements

- Node.js 18+ (tested with Node 22)
- npm 9+

## Project layout

```
synergy-app/
├── index.html          # HTML shell + Thai fonts (Sarabun / Noto Sans Thai)
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx        # Mounts <App /> into #root
    └── App.jsx         # Your uploaded component (default export)
```

## Run on localhost

Dependencies are already installed in `node_modules/`. From inside the `synergy-app/` folder:

```bash
npm run dev
```

Then open http://localhost:5173

If port 5173 is busy, Vite will pick the next free port and print it in the terminal.

## Other commands

```bash
npm install        # re-install deps if needed
npm run build      # production build to dist/
npm run preview    # serve the production build locally
```

## Notes

- The component imports `react` and `xlsx`. Both are listed in `package.json`.
- Thai fonts are loaded via Google Fonts in `index.html` to match the `Sarabun / Noto Sans Thai` family used inside the component.
- If you move the project to another machine, just run `npm install` once, then `npm run dev`.
