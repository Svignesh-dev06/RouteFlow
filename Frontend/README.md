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

## Production deployment

- Build the frontend from `Frontend` with `npm ci`, `npm run lint`, and `npm run build`; publish `Frontend/dist`. Configure the static host to serve `index.html` for client-side routes.
- Run the backend from `Backend` with `npm ci --omit=dev` and `npm start`. Configure `MONGO_URI`, a strong private `JWT_SECRET`, and `CORS_ORIGIN` with the deployed frontend origin.
- When frontend and API use different origins, provide `VITE_API_URL` (the backend URL ending in `/api`) and `VITE_SOCKET_URL` (the backend origin) at frontend build time. See `Frontend/.env.example`. For a same-origin reverse proxy, leave both unset and route `/api` and Socket.IO traffic to the backend.
- Delivery-proof uploads are stored on local disk under `Backend/uploads/delivery-proofs`. Use a persistent volume mounted there; ephemeral hosting filesystems will lose uploaded proofs on restart or redeploy.
- Verify the deployed backend with `/api/health` and test registration/login, each role's portal, shipment assignment, tracking updates, delivery-proof upload/download, and direct refresh of nested frontend routes.

### Deploy this repository with Vercel Services

The root `vercel.json` configures one Vercel multi-service project: `/api/*` and `/socket.io/*` go to the Express backend, while the frontend handles page routes and its SPA fallback.

1. In Vercel, import the repository as a **multi-service project** and keep the project root at the repository root. Do not select either detected subfolder as the project root.
2. Set `MONGO_URI`, `JWT_SECRET`, and `CORS_ORIGIN` in the Vercel project environment variables for Preview and Production. Set `CORS_ORIGIN` to the deployed site origin, such as `https://your-project.vercel.app`.
3. Redeploy after setting the variables. Open `/api/health` on the deployed domain, then test `/`, `/faq`, `/login`, and one nested page directly.

Vercel's filesystem is temporary. Delivery-proof files are written under `/tmp` there, so they are not durable across instance restarts; use external object storage before relying on proof uploads in production.

### Deploy frontend and backend as separate Vercel projects

For separate Vercel project URLs, configure each project with its own root directory:

- Frontend project: Root Directory `Frontend`; Build Command `npm run build`; Output Directory `dist`. `Frontend/vercel.json` provides the React Router fallback for direct page refreshes.
- Backend project: Root Directory `Backend`; Framework `Express`. Set `MONGO_URI`, `JWT_SECRET`, and `CORS_ORIGIN` in this project's environment variables. `CORS_ORIGIN` must exactly match the frontend origin, without a trailing slash.
- Frontend project environment variables: set `VITE_API_URL` to `https://<backend-project>.vercel.app/api` and `VITE_SOCKET_URL` to `https://<backend-project>.vercel.app`. These are embedded during the frontend build, so redeploy the frontend after changing them.
- Verify `https://<backend-project>.vercel.app/api/health` first. Only after it returns success, test login on the frontend.

For the current production domains, `Frontend/.env.production` already sets the public API and Socket.IO URLs. If Vercel project environment variables override these values, make sure they match the same backend URL.
