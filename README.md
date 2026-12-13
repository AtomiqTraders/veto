# Veto — Pre-Swap Solana Token Safety & Safe Launch Studio

Mobile-first Solana token risk scanner, live DEX rug radar, Safe Launch studio, and Solana Blink app built from scratch for the **Long Tail Hackathon** (Superteam Earn & Coingecko).

- **Live App:** https://veto-solana.vercel.app
- **Repository:** https://github.com/AtomiqTraders/veto
- **Demo Video:** https://x.com/sanskarbuilds/status/2132170700219944971
- **License:** MIT

## Core Features
1. **Pre-Swap Audit & Quote Guard (`/app`, `/check/[mint]`):** Instant 0–100 safety score, LP vs. whale separation, live Jupiter vs. Coingecko price gap check, and hourly OHLCV.
2. **Live DEX Tape & Trader Inspector:** Real-time swaps, whale/flip alerts, and trader bag + Solana PnL drawer.
3. **Rug Radar & Safe Gems (`/radar`):** Fresh Solana DEX pools and Coingecko Megafilter pools with batched RPC authority checks.
4. **Compare & Wallet X-Ray (`/compare`, `/wallet`):** Side-by-side token comparison plus SPL/Token-2022 wallet audits and Solana PnL.
5. **Safe Launch Studio & Blinks (`/launch`, `/coins`, `/blink/[mint]`):** Atomic 7-instruction launch with revoked Mint/Freeze authorities, immutable Metaplex metadata, Verified Certificate, and shareable Solana Blinks.

## How Coingecko API is Used
All market, pool, holder, trade, Megafilter, and Wallet PnL data runs server-side via the **Coingecko Onchain API** (`solana` network; keys are never exposed client-side):
- `/onchain/networks/solana/tokens/{address}?include=top_pools` — Price, FDV, reserves, pool age & 24h flow
- `/onchain/networks/solana/tokens/{address}/info` & `/top_holders` — Metadata, GT score & non-LP whale concentration
- `/onchain/networks/solana/pools/{pool}/ohlcv/hour` & `/tokens/{address}/trades` — Hourly charts & live DEX tape
- `/onchain/networks/solana/tokens/multi/{addresses}` — Batch pricing for Wallet X-Ray & Compare
- `/onchain/networks/solana/new_pools`, `/trending_pools`, `/pools/megafilter` & `/search/pools` — Rug Radar, Safe Gems & ticker search
- `/onchain/wallets/{address}/pnl?networks=solana` — Solana Net PnL, Win Rate & Smart-Money tiers

## How Solana is Used
- **Direct RPC Audits (`@solana/web3.js`):** Checks `mintAuthority`, `freezeAuthority`, and Token-2022 extensions (`permanentDelegate`, `transferFeeConfig`).
- **Atomic Safe Launch:** Builds a single 7-instruction SPL + Metaplex transaction with Freeze set to `None`, Mint revoked, and immutable metadata from Block 0.
- **Wallets & Blinks:** Phantom, Solflare, and Backpack support plus live `GET`/`POST` Solana Actions at `/api/actions/check`.

## Local Setup
1. `git clone https://github.com/AtomiqTraders/veto.git && cd veto`
2. `npm install && cp .env.example .env.local`
3. Add your `COINGECKO_API_KEY` in `.env.local` (never commit real keys)
4. Run `npm run dev` and open `http://localhost:3000`

## Screenshots
<p>
  <img src="public/screenshots/landing-page.jpg" alt="Landing Page" width="200" />
  <img src="public/screenshots/token-audit.jpg" alt="Token Audit" width="200" />
  <img src="public/screenshots/launch.jpg" alt="Safe Launch" width="200" />
  <img src="public/screenshots/veto-cert-vdev.png" alt="Verified Certificate" width="200" />
</p>

## Attribution
Data provided by [Coingecko API](https://www.coingecko.com/en/api?utm_source=veto&utm_medium=referral) and on-chain data provided by [GeckoTerminal](https://www.geckoterminal.com?utm_source=veto&utm_medium=referral).
