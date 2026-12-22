# reopen-mcp, session card

The public connector that lets an AI assistant start the Reopen app already on the person's computer. It holds no
converter: `server/index.js` starts the installed app and passes the request on. Listed from `server.json` by
`.github/workflows/publish-mcp.yml`.

## Read this first

1. Owner: Project 12 for the listing and this repo; Project 18 (Reopen) for what the app itself answers. A change in
   Reopen's assistant access comes here in the same release.
2. Everything here is public. No personal name, no local path, no key; keys live outside every repo.
3. `manifest.json` and `server.json` carry the same version. A release is one `.mcpb` file on the Releases page.
4. Pushed nightly with the studio's other repos. Plain git; history is never rewritten.
