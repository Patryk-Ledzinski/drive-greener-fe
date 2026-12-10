# Drive Greener

Drive Greener is a dashboard for EV drivers in Great Britain. It shows the three-day electricity mix, helps drivers find cleaner charging windows, and lets them book and cancel charger reservations.

## Features

- Three daily energy mixes with source breakdowns, clean energy shares, ties for the cleanest day, and incomplete forecast notices.
- Recommendations for one to six hours of charging, including tied windows and a shortcut to prefill the booking form.
- A half-hour booking calendar that shows occupied and past times, unavailable start times, and the selected interval.
- Session-scoped reservations with current status and a confirmation dialog for cancellation.
- Responsive layout, a system-aware light/dark theme, and English/Polish localization.

## Run locally

Use Node.js 22.12 or later and npm. Start the Spring Boot backend on port 8080, then run these commands from this repository:

```sh
npm ci
npm run dev -- --strictPort
```

Open [the Vite development server](http://localhost:5173). By default, Vite forwards `/api/*` to `http://localhost:8080`. To use another backend, copy `.env.example` to `.env` and set `BACKEND_URL`. Set the backend's `FRONTEND_URL` to the exact browser origin when it differs from `http://localhost:5173`, for example when using a different hostname or port.

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

The build writes to `dist/`. The frontend uses relative API URLs in both environments.

## Implementation notes

- **Feature boundaries.** React and strict TypeScript power the dashboard. Feature modules keep energy and reservation presentation independent, with shared Tailwind CSS, Lucide icons, and API types. A forecast error leaves booking available.
- **Server data.** TanStack Query deduplicates reads and refreshes the affected calendar and reservation queries after mutations. The initial reservation list request initializes the cookie session. Reservation data stays in memory. Writes require the backend's CSRF header and have retries disabled.
- **Time and availability.** Luxon uses `Europe/London` for calendar dates and real elapsed time, including on 23- and 25-hour days. API timestamps use UTC. Half-hour starts keep the grid compact and available across a full day. Overlap checks use the entire requested duration and full backend intervals. The backend makes the final availability decision and a conflict refreshes the calendar.
- **Forecast accuracy.** Recharts shows the backend's percentages and the legend makes the same values available without hover. A zero value remains visible. Incomplete and missing forecasts have explicit states. The app ships with no synthetic forecast fallback.
- **Localization.** i18next centralizes strings and supplies the English fallback. react-i18next updates mounted views in place, so changing languages preserves form selections, the query cache, and the cookie session. The header stores the language in local storage and updates the document language. Intl and Luxon localize values without changing the app's time zone. HTTP failures use localized messages based on operation and status.
- **Same-origin proxy.** Vite and Vercel proxy requests under `/api` so the browser sends the session cookie to the frontend origin. The backend supplies `Cache-Control: no-store, private` for private reservation responses.

```text
src/api/                    HTTP client, request types and query definitions
src/components/             Shared controls and header
src/features/energy/       Forecast, charts and charging recommendations
src/features/reservations/ Booking calendar and reservation management
src/i18n/                   Locale catalogs, formatting and API error messages
src/utils/                  London time calculations and saved preferences
src/test/                   Vitest and React Testing Library tests
```

Tests mock the API so they are deterministic. They cover the highest-risk behaviors, including daylight-saving transitions, half-open intervals, cross-midnight bookings, session initialization, conflicts, localized errors, and switching languages with active selections and cached data. The locale test checks that both catalogs contain the same non-empty keys and interpolation variables.

## Deploy to Vercel

1. Replace `https://replace-with-backend-host.onrender.com` in [vercel.json](./vercel.json) with the actual Render origin. Keep the `/api/:path*` suffix.
2. Import this repository into Vercel using the Vite preset. Use `npm ci` to install dependencies, `npm run build` as the build command, and `dist` as the output directory.
3. Set these environment variables on the Render backend. Use the actual Vercel production origin with no path or trailing slash.

   ```dotenv
   FRONTEND_URL=https://your-frontend.vercel.app
   SESSION_COOKIE_SECURE=true
   SESSION_COOKIE_HTTP_ONLY=true
   SESSION_COOKIE_SAME_SITE=lax
   ```

4. Deploy the updated Render configuration and publish the frontend. On the production origin, check `GET /api/health`, then confirm that booking and cancellation work through the proxy. Use the browser network panel to verify the initial reservation request's `Set-Cookie`, the mutation requests' `Origin`, `Cookie` and CSRF header, and the private reservation cache header.

See the [Vercel rewrite documentation](https://vercel.com/docs/routing/rewrites).

## Known limitations

- The Render origin in `vercel.json` is a placeholder pending deployment configuration.
- The backend accepts one frontend origin. Reservation mutations on a different Vercel preview URL may return HTTP 403.
- Losing the session cookie, letting the session expire, or restarting the backend can lose access to earlier reservations even when the records remain in the database.
- The browser controls the native date picker popover. The selected date is also shown above the slot grid using the application's locale.
