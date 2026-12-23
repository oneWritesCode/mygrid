# Process Builder

A demo: plain-English text becomes a process diagram, a form for each task, and a submissions dashboard.

## Run

    npm install @xyflow/react zod
    npm install -D vitest @types/node@^24
    npm run dev       # http://localhost:3000
    npx vitest run    # test

## Env vars (`.env.local`, server only)

- `OPENROUTER_API_KEY`: create at https://openrouter.ai/settings/keys
- `OPENROUTER_MODEL`: a model ID from https://openrouter.ai/models, e.g. `openrouter/free`

Without them, the app shows a built-in sample process.

## Data

Submissions live in this browser's localStorage only.

---

Independent demo by Deepak. Not affiliated with Mygrid. Built with AI assistance.

## Screenshot

![Process Builder](docs/screenshot.png)
