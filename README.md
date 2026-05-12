# Blockchain HomeTask Project

A blockchain implementation with a layered Express backend and a React frontend.

> **For Applicants:** See [INSTRUCTIONS.md](./INSTRUCTIONS.md) for task requirements (2 tasks, 4–6 hours).
> See [SETUP.md](./SETUP.md) for a quick-start guide.

---

## Project Structure

```
hometask-blockchain/
│
├── config/
│   └── index.js                  # Environment config (port, CORS, blockchain settings)
│
├── models/
│   ├── blockchain.js             # Block, Transaction, Blockchain domain classes
│   └── index.js                  # Singleton instance + demo data seeding
│
├── utils/
│   ├── logger.js                 # Levelled logger (error / warn / info / debug)
│   ├── response.js               # Unified sendSuccess / sendCreated / sendError helpers
│   └── validator.js              # isValidAddress, isValidAmount, sanitizers
│
├── middleware/
│   ├── cors.middleware.js        # CORS policy
│   ├── logger.middleware.js      # Morgan HTTP request logger
│   ├── errorHandler.middleware.js# Centralised error handler (must be last)
│   ├── notFound.middleware.js    # 404 handler
│   ├── validateRequest.middleware.js  # validateBody / validateParams factories
│   └── rateLimit.middleware.js   # apiLimiter (100 req/min) + writeLimiter (20 req/min)
│
├── routes/
│   ├── index.js                  # Aggregates all /api sub-routes
│   ├── blockchain.routes.js      # /api/chain
│   ├── transaction.routes.js     # /api/transactions
│   ├── mining.routes.js          # /api/mine
│   ├── balance.routes.js         # /api/balance
│   ├── stats.routes.js           # /api/stats
│   └── health.routes.js          # /health (no rate limit)
│
├── controllers/
│   ├── blockchain.controller.js
│   ├── transaction.controller.js
│   ├── mining.controller.js
│   ├── balance.controller.js
│   └── stats.controller.js
│
├── src/                          # React frontend
│   ├── api/
│   │   ├── client.js             # Axios instance with request/response interceptors
│   │   ├── endpoints.js          # All API URL constants
│   │   └── blockchain.api.js     # Typed fetch functions (fetchChain, addTransaction…)
│   ├── hooks/
│   │   ├── useBlockchain.js      # Polls /api/chain + /api/stats, returns state
│   │   └── usePolling.js         # Reusable interval-based polling hook
│   ├── utils/
│   │   ├── formatters.js         # truncateHash, formatTimestamp, formatAmount
│   │   └── helpers.js            # isPositiveNumber, groupTransactionsByBlock, etc.
│   ├── constants/
│   │   └── index.js              # POLL_INTERVAL_MS, DEFAULT_MINER_ADDRESS, enums
│   ├── components/
│   │   ├── BlockchainViewer.js
│   │   ├── TransactionForm.js
│   │   ├── StatsPanel.js
│   │   ├── Header.js
│   │   └── ErrorBoundary.js      # React class error boundary
│   ├── App.js
│   └── index.js
│
├── blockchain.js                 # Backward-compat re-export → models/blockchain.js
├── server.js                     # Entry point — wires middleware, routes, starts server
├── .env.example                  # Template for environment variables
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js v16 or higher
- npm

### Install & Configure

```bash
npm install
cp .env.example .env   # then edit .env if you need different ports
```

### Run in Development

```bash
# Terminal 1 — React dev server on http://localhost:3000
npm start

# Terminal 2 — API server on http://localhost:3002, with auto-reload
npm run dev
```

The React app proxies all `/api/*` requests to the API server automatically via `src/setupProxy.js`.

### Run in Production

```bash
npm run serve   # builds the React app, then serves everything from port 3002
```

---

## Environment Variables

Copy `.env.example` to `.env` and adjust as needed.

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | `development` or `production` |
| `PORT` | `3002` | API server port |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed CORS origin |
| `BLOCKCHAIN_DIFFICULTY` | `2` | Proof-of-work difficulty |
| `BLOCKCHAIN_MINING_REWARD` | `100` | Coinbase reward per mined block |
| `INITIAL_MINER_ADDRESS` | `genesis-miner` | Address for the first demo block reward |
| `SEED_DEMO_DATA` | `true` | Set to `false` to start with an empty chain |
| `REACT_APP_API_URL` | `http://localhost:3002` | Used by the React app |

---

## API Reference

All API responses share a common envelope:

```json
{ "success": true, ...payload }
{ "success": false, "error": "message" }
```

### Chain

| Method | Path | Description |
|---|---|---|
| GET | `/api/chain` | Full chain + length |
| GET | `/api/chain/valid` | `{ isValid: bool }` |

### Transactions

| Method | Path | Description |
|---|---|---|
| POST | `/api/transactions` | Add a pending transaction |
| GET | `/api/transactions/pending` | All pending transactions |
| GET | `/api/transactions/all` | All confirmed transactions |
| GET | `/api/transactions/search` | Search confirmed transactions (see Changes) |

**POST `/api/transactions` body:**
```json
{ "fromAddress": "address1", "toAddress": "address2", "amount": 100 }
```

### Mining

| Method | Path | Description |
|---|---|---|
| POST | `/api/mine` | Mine pending transactions into a new block |

**POST `/api/mine` body:**
```json
{ "miningRewardAddress": "miner1" }
```

### Balance

| Method | Path | Description |
|---|---|---|
| GET | `/api/balance/:address` | Confirmed balance of an address |

### Stats

| Method | Path | Description |
|---|---|---|
| GET | `/api/stats` | Chain length, difficulty, validity, pending count |

### Health

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Server uptime, env, timestamp — no rate limit |

---

## Frontend Architecture

The React app is organised into distinct concerns:

- **`src/api/`** — all network calls live here. Components never call `fetch`/`axios` directly.
- **`src/hooks/useBlockchain`** — single source of truth for chain + stats state; polls every 5 s.
- **`src/utils/formatters`** — pure formatting functions (hash truncation, timestamps, amounts).
- **`src/constants/`** — magic strings and numbers in one place.
- **`ErrorBoundary`** — catches any unhandled React render errors gracefully.

---

## Technologies

### Backend
- Node.js + Express
- `morgan` — HTTP request logging
- `dotenv` — environment variable loading
- `express-rate-limit` — API rate limiting
- `cors` — CORS policy middleware
- Node.js built-in `crypto` — SHA-256 hashing

### Frontend
- React 18
- Axios (with interceptors)
- CSS3 (glassmorphism, gradients, animations)

---

## Troubleshooting

**Port already in use**
```bash
# Use a different port
PORT=3003 npm run dev
```

**Frontend can't reach the API**
- Confirm `npm run dev` is running on port 3002
- Check `REACT_APP_API_URL` in your `.env`
- Confirm `src/setupProxy.js` target matches `PORT`

**Chain resets on every restart**
- Should no longer happen — see the Changes section below. To force a reset, delete `blockchain.json` in the project root.

---

## Changes

### Task 1 — Transaction Search & Filtering

**Backend**

- New route `GET /api/transactions/search` registered in `routes/transaction.routes.js`,
  wired to `searchTransactions` in `controllers/transaction.controller.js`.
- Accepts six optional query params, all validated:
  - `fromAddress`, `toAddress` — partial, case-insensitive substring match.
  - `minAmount`, `maxAmount` — inclusive numeric bounds.
  - `startDate`, `endDate` — Unix-ms inclusive bounds, matched against `tx.timestamp`.
- Non-numeric or negative numeric params return `400` via `sendError`.
- Iterates `blockchain.getAllTransactions()` (confirmed transactions across the
  whole chain) and returns `{ success, results, count }`.

**Frontend**

- New `src/components/TransactionSearch.js` + `TransactionSearch.css`. Controlled
  form with all six fields, a **Search** button and a **Clear** button (resets the
  form and clears results). Shows loading and "No results." states.
- API call goes through `searchTransactions` in `src/api/blockchain.api.js`,
  using a new `TRANSACTIONS_SEARCH` entry in `src/api/endpoints.js`. Empty fields
  are stripped from the query string. `datetime-local` inputs are converted to
  Unix ms before being sent.
- Wired into `App.js` under the existing left panel.

### Task 2 — Data Persistence

- New `services/persistence.service.js` exporting `save`, `load`, `clear`. The
  file header documents the on-disk JSON shape.
- Storage file: `blockchain.json` in the project root (added to `.gitignore`).
- `models/index.js` now calls `load()` at startup: a valid snapshot replaces the
  freshly constructed chain; otherwise the demo seed runs and the initial state
  is written so subsequent restarts persist as expected.
- `blockchain.addTransaction` and `blockchain.minePendingTransactions` are
  wrapped in `models/index.js` to call `save()` after every successful
  invocation. Controllers and `server.js` are unchanged.
- All file I/O is wrapped in `try/catch`. Failure modes are logged through
  `utils/logger` and never thrown:
  - missing file → log `info`, start fresh.
  - corrupt JSON → log `warn`, start fresh.
  - shape/integrity check fails → log `warn`, start fresh.
  - any write/read OS error → log `error`, continue serving.

### New / changed env vars

None. Persistence is always on; delete `blockchain.json` to reset state.
`SEED_DEMO_DATA` still gates demo seeding when no saved state exists.

### Known limitations & trade-offs

- **Synchronous file I/O.** `save`/`load` use `fs.writeFileSync` /
  `fs.readFileSync`. Startup needs a blocking load before requests are served,
  and saving inside the controller success path keeps the on-disk state in
  lockstep with the in-memory chain. The trade-off is that every transaction /
  mine briefly blocks the event loop. For a small JSON file this is negligible;
  for a larger chain we would batch writes or move to an async write queue.
- **No atomic write.** A crash mid-write could leave a truncated file, which
  the corrupt-JSON branch on next load will treat as "start fresh". A safer
  pattern would write to `blockchain.json.tmp` and rename on success.
- **Snapshot fidelity.** Restored `Transaction` instances preserve the stored
  `timestamp` and `signature`, but signatures generated by `ec.genKeyPair()`
  cannot be regenerated from JSON — they round-trip as opaque hex. This is fine
  for the demo data path that does not sign transactions.
- **Integrity check is shape-only.** `load()` validates the structural shape of
  the JSON but does not re-run `isChainValid()`. Callers can hit
  `GET /api/chain/valid` after restart to confirm chain validity.
- **Search is in-memory and unsorted.** It scans every transaction in the chain
  per request. Fine at this scale; would need indexing for a real chain.

---

## License

MIT — for learning and assessment purposes.
