# Virtual Pookalam

Create a flower carpet with friends for Onam. Choose one of twelve designs, enter a display name and share the room code or link. Guests can join from a phone or desktop browser with WebGL 2.

Created by [Me-FoxXY](https://github.com/Me-FoxXY).

## Playing together

- For larger groups, choose **Festival** when creating a room. Choose Jasmine Courtyard (530 areas), Lotus Lake (614), Peacock Garden (745) or Temple Sun (1,016). Flower centres, individual petals and the spaces around them are separate areas. After the first fill, **Show gaps** highlights unfilled areas for you without changing the shared painting.
- Choose **Detailed** for 151–282 areas, with individually paintable flowers and leaves along the border. Choose **Classic** for the original 21–54 areas. The host sets this when creating the room.
- Tap an empty area to fill it with its suggested flower. Choose a swatch to paint with your own colour, or select **Match design** to return to the suggested colours. Replacing a different player’s flowers requires confirmation. For small petals, select **Top** and zoom in. Use **Move** to reach the edges, **Rotate** to change direction and select **Fit view** on the thumbnail to see the whole design. The finished preview shows the suggested colours for empty sections.
- Each room has its own progress and leaderboard. Repainting transfers credit for that section to its latest painter.
- Open the people menu to see participants. Hosts can lock entry, remove a guest, reset the painting or permanently close the room.
- The lobby remembers the last name you used successfully in this browser. Edit it to use a different name in a new room or select **Forget saved name** to clear the suggestion. This does not change existing room memberships.
- Leaving keeps your identity on the same browser for up to 30 days from entry. Save the link before leaving. Clearing cookies or switching devices loses the host credential. Names are reserved per room.
- The participant list records people who joined and have not explicitly left. Closing a browser tab does not signal departure. Removal blocks that guest session. Lock the room to prevent new guests joining with another browser.

## Local setup

Use Node.js 22.12+ or 24, npm and a **fresh PostgreSQL database**. Keep the previous application's database and environment settings separate. The migration creates new tables. It does not import historical accounts or paintings.

1. Copy `.env.example` to `.env` and set `DATABASE_URL` for the new database.
2. Install and apply the migration.

```sh
npm ci
npm run db:deploy
npm run dev -- --port 5189 --strictPort
```

Open [the lobby](http://127.0.0.1:5189/) and use a separate browser profile for a second guest. The local address works only on this computer. Invitations work across devices when the app has a shared reachable URL.

## Verification

Run `npm run build` to generate the Prisma client, type-check the app and API, and build the frontend. Run `npm run test:camera` to check pinch, pan, rotation and maximum zoom. Run `npm run test:designs` to check the geometry of all 20 board variants and selection of each Festival area. With the local development server running on port 5189 against a test database, run `npm run test:rooms`. It creates and closes temporary rooms and checks guest permissions, isolation, concurrent painting, reset and re-entry. The tests leave closed rooms in that database.

## Architecture

React, Three.js and Zustand render the shared board. The Vite development middleware and the Vercel deployment use the same `api/room.ts` handler. Clients poll every two seconds with the current revision. The server verifies membership and skips sending the full painting when nothing has changed. A room revision prevents stale snapshots overwriting newer ones. A generation counter rejects writes from before a reset. Keep section IDs stable when editing a design already used in rooms.

The design catalogue lives in `src/lib/designs.ts`. The Festival collection in `src/lib/festivals.ts` generates its outlines on demand. One mesh groups sections by flower texture for up to four draw calls per pass, with a shared animation loop for active fills. Previously created rooms retain their original patterns so existing paintings still match their IDs. No database seed is required.

## Branches and hosting

- `archive-discord` preserves the original source at `23743c2`. It contains no database backup or secrets.
- Start feature branches from `room-system` and integrate tested changes there. Push only after explicit approval.
- Promote a tested release to `main` after review. Use only `main` as the production branch.

For a future Vercel release, use a separate database for previews and production. Configure the respective `DATABASE_URL`, apply the migration for each environment and serve over HTTPS for production session cookies. The static build alone cannot run the room API.
