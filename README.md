# Project Management Web App

This is a code bundle for Project Management Web App. The original project is available at https://www.figma.com/design/gXs6GISGuZc5gE8aE15NHP/Project-Management-Web-App.

## Running the code

Run `npm i` to install the dependencies.

Run `npm run dev` to start the development server.

## OpenRouter (optional direct mode)

You can configure the frontend to call OpenRouter directly for quick development or internal deployments. This will embed an API key into the built frontend and is NOT recommended for public production sites.

Environment variables (use a `.env` file or your host's env system):

- `VITE_OPENROUTER_DIRECT=true`  — enable direct calls from the frontend
- `VITE_OPENROUTER_API_KEY=<your_openrouter_api_key>`
- `VITE_OPENROUTER_MODEL` — optional, default: `google/gemini-2.0-flash-exp:free`
- `VITE_OPENROUTER_REFERER` — optional, sets `HTTP-Referer` header
- `VITE_OPENROUTER_TITLE` — optional, sets `X-Title` header

Notes:

- Prefer routing requests through a backend (see `VITE_AI_URL`) to keep API keys secret and handle rate limiting.
- If `VITE_OPENROUTER_DIRECT=true`, the app will post to `https://openrouter.ai/api/v1/chat/completions` using the provided key.
- The ChatBot will fall back to the local rule-based responses if the AI call fails.

  # Project Management Web App

  This is a code bundle for Project Management Web App. The original project is available at https://www.figma.com/design/gXs6GISGuZc5gE8aE15NHP/Project-Management-Web-App.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.
  