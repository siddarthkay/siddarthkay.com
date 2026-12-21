# siddarthkay.com

Personal site. Built with Vite, React, TypeScript, and Tailwind. Deployed on GitHub Pages.

![Lighthouse scores](public/lighthouse.png)

## Live data

Health vitals (Whoop) and gaming activity (Steam) update automatically every 6 hours via GitHub Actions.

The track playing on Spotify is the one thing read at request time, from `api.siddarthkay.com/now-playing`. That service runs on a small Kubernetes cluster, see [infra-siddarthkay](https://github.com/siddarthkay/infra-siddarthkay). When nothing is playing it shows the last track played, and when the service cannot be reached the card says so.

## Development

```bash
npm install
npm run dev
```

## Scripts

- `scripts/fetch-whoop.mjs` — pulls recovery, sleep, strain data from the Whoop API
- `scripts/fetch-steam.mjs` — pulls recently played games from the Steam API
- `scripts/whoop-auth.sh` — one-time OAuth flow to get a Whoop refresh token
