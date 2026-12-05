# Deploy Pakjesrace on Render

The shared-TV race requires a **single long-lived Node process** for its in-memory rooms and SSE connections. GitHub Pages cannot host its backend or private TTS key, and Vercel serverless is not suitable for these rooms. Use Render Web Service instead. `render.yaml` in the repository root is a Render Blueprint for a free single-instance web service.

1. Push this build and `render.yaml` to a GitHub branch that your Render account can access. Do not commit `.env.local` or any API key.
2. In Render, select **New > Blueprint**, connect the GitHub repository, and select the branch containing the build. Deploy the Blueprint. Alternatively create a Node web service with root directory `pakjesrace`, build command `npm ci --include=dev && npm run build`, start command `npm run start -- -H 0.0.0.0 -p $PORT`, and Node version 22.
3. Once ready, open the HTTPS Render URL on the TV, choose the two-player race and scan the QR code using the phones. The service should receive its public host and HTTPS scheme from Render's proxy; check the QR points to your Render URL. If it does not, set Render's `PUBLIC_BASE_URL` environment variable to that exact `https://...onrender.com` origin and redeploy. Never use localhost for phones.
4. In the TV lobby's Sound panel enter a fresh OpenRouter key and press **Use key**, then **Test voice**. It remains in server memory for up to an hour, scoped to the room, and is removed on restart or by the Remove button. Only use this on a server you trust. For a lasting key, open your Render Web Service → Environment, add the secret variable `OPENROUTER_API_KEY`, then save and redeploy. It persists across refreshes/restarts until you delete it in Render; do not commit the key or paste it in chat. The lobby key entry remains a separate one-hour temporary override. Verify the panel says OpenRouter played rather than browser fallback. Free model availability and limits can change.

## Important limitations

- This configuration has not been deployed or verified on Render yet. Test real phones, QR pairing, audio and SSE there. Free Render services can sleep and take time to wake; service restarts lose rooms and temporary keys. Do not scale beyond one instance without redesigning room storage and realtime routing.
- No database is needed for the race or local solo gameplay. Match-history persistence and the older online rooms/cloud saves/leaderboards require a configured Postgres `DATABASE_URL` and schema; those features are not covered by this deployment. `/api/health` checks Postgres and is not the Render health check.
- Race TTS covers authored race announcements, not the entire solo game. Browser speech/subtitles are fallback; a provider can fail or reject a key.
- Review Render pricing and free-tier limitations before deploying. For a public service, limit access and review abuse/rate limits before putting a paid key in the environment.

## New race features

After players are ready, each match starts with 35 seconds of playable practice, then resets every lane and begins the normal countdown. Practice pickups and progress do not count. During a race, the TV speaks encouragement every 30 seconds of unpaused play; family mode uses clean authored lines, while Amsterdams mode includes playful swearing and any custom phrases added in the lobby by the TV host or phones. Custom phrases are visible to all room participants, kept in room memory, and sent to OpenRouter when neural speech is enabled. They are not persisted in the server audio cache. Never enter secrets or personal details. The host can remove them. New Slakkenvloek costs 12 pepernoten and slows a rival to 50% speed for 5 seconds (mild prank mode scales duration down); normal prank restrictions and counters apply.

### Solo adventure on a TV with a phone

Open **Solo campaign & arena** on the TV, scan its QR code on one phone, and use the phone's buttons to start or continue the adventure and play. The original keyboard remains available. The phone reconnects with its saved pairing; use **New pairing** on the TV to replace it. The server needs a publicly reachable HTTPS URL (set `PUBLIC_BASE_URL` if automatic detection is wrong) and a single long-lived instance, just like Pakjesrace. Tap the game on the TV once to unlock audio. The Arena preview may not be reachable from a separate phone; use the deployed Render URL.

The solo TV panel offers the same free OpenRouter model choices when `OPENROUTER_API_KEY` is configured on the server. Authored Dutch phrases are synthesized server-side; unsupported/dynamic dialogue and failures fall back to the browser voice. Voice and spicy-language settings inside the game still apply. Free models can be unavailable or rate limited.
