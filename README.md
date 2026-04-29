# elisa-budget

Personal budget dashboard. Reads/writes the Notion Personal Budget database (`c0a78af8521248c6b8e8ffdfbacf8748`) live, with toggleable subscription cards, an animated surplus dial, and a "what if" mode for previewing changes without saving.

Deployed to **budget.elisafazzari.com** (Vercel).

## Setup

```bash
npm install
cp .env.local.example .env.local
# fill in NOTION_TOKEN, BUDGET_PASSWORD, AUTH_SECRET
npm run dev
```

### Notion integration

The dashboard talks to the Personal Budget data source. Get a token from notion.so/my-integrations, then **share the Personal Budget page with the integration** so it has access. The data source ID is hardcoded in `.env.local.example`.

### Auth

Single password gate. Set `BUDGET_PASSWORD` in `.env.local` (and in Vercel env vars). Login sets an httpOnly cookie signed with `AUTH_SECRET`.

Generate a secret:
```bash
openssl rand -hex 32
```

## Routes

- `/login` — password gate
- `/` — dashboard (income, expenses, surplus dial, what-if mode)
- `/api/budget` — GET all rows, POST new row
- `/api/budget/[id]` — PATCH amount/notes, DELETE row
- `/api/auth` — POST password to login, DELETE to logout

## Deploy

Auto-deploys to Vercel on push to `main`. Set the four env vars in the Vercel dashboard.
