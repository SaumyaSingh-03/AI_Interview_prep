# Local setup and deployment boundaries

Run npm ci and npm run dev at the root. No .env file is required. Node may print a notice that the optional .env is absent. To override defaults, copy the corresponding .env.example to .env inside that workspace only if the destination does not exist. Restart after changes.

| Workspace | Setting | Default and use |
| --- | --- | --- |
| server | PORT | 3000, listener port |
| server | CLIENT_ORIGIN | http://localhost:5173, allowed browser origin for direct requests |
| client | API_TARGET | http://127.0.0.1:3000, dev and preview proxy target |
| client | VITE_API_ORIGIN | Empty for proxy mode. Set to the backend origin without /api for direct requests. Public at build time. |

Never put secrets in frontend configuration. If the port is busy, identify the existing process before starting another copy. When changing PORT also change API_TARGET. For connection failures, compare http://localhost:3000/api/v1/health and http://localhost:5173/api/v1/health. If only the second fails, inspect the proxy setting. If both work, check VITE_API_ORIGIN and the allowed origin. Retry in the footer.

Run npm run build then npm run preview -w client with Express running for local production preview. The static output alone has no API proxy.

## CI and future hosts

The workflow uses a standard Ubuntu runner for main pushes and pull requests targeting main in public repositories. It has a ten-minute timeout and cancels superseded runs. Private repositories skip the job because usage can incur overages under [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions). Keep private code private and run npm run check locally. No remote workflow has been run here.

No hosting or database has been provisioned. Before any integration, verify account eligibility, personal-use terms, regional availability, payment requirements, quota enforcement, idle behavior, privacy and retention. Reject anything requiring billing or subject to automatic paid overages. Obtain explicit deployment approval.

Proposed targets, pending those checks, are Vercel Hobby for client/dist (build from root), Render Free for npm start with CLIENT_ORIGIN set to the frontend origin, and Atlas M0 when persistence exists. Set VITE_API_ORIGIN to the API origin before building for separate hosts. Recheck free LLM quotas, data use and model availability before choosing a provider. No credentials belong in Git.
