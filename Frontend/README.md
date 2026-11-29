# RouteFlow

RouteFlow is a React/Vite logistics dashboard backed by an Express API and MongoDB.

## Local development

1. Start the backend from `Backend` with `npm run dev`. It reads `Backend/.env` regardless of the shell's working directory.
2. Keep any existing `.env` file. If it does not exist, copy `.env.example` to `.env` and set `MONGO_URI` and a private `JWT_SECRET`.
3. Start the frontend from `Frontend` with `npm run dev`. Vite proxies `/api` requests to `http://localhost:5000`.

The backend defaults to port `5000` and allows the frontend origin `http://localhost:5173`. Set `PORT` and `CORS_ORIGIN` in `Backend/.env` if the local ports or frontend origin differ.

## Checks

- `npm run lint` checks the frontend.
- `npm run build` creates the production frontend bundle.
- The backend currently has no automated test script. Its `/api/health` endpoint can be used to verify server readiness.

Registration creates manager accounts. Admins and managers can change logistics records; viewers can read them. JWTs are currently stored by the frontend in browser local storage.
