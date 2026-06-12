# Grand Line Gacha 🏴‍☠️

A One Piece–themed gacha game built on the
[Collector Crypt Gacha API](https://docs.collectorcrypt.com/gacha/api).

You're standing on the deck of a pirate ship sailing the Grand Line, rendered
in Three.js. Barrels wash up on deck at random spots — click one to decide if
you want to crack it open. Opening a barrel buys and opens a real mystery pack
on Solana devnet, revealing a graded card NFT presented as a WANTED poster.
Don't like your bounty? Sell it back for 85% of its insured value.

- 🛢️ **Regular barrels** — $50 Elite Packs (`pokemon_50`)
- ✨ **Golden barrel** — $250 Legendary Pack (`pokemon_250`)
- Opened barrels wash overboard and a fresh one drifts onto the deck at a new
  random spot

Based on the [gacha-starter](https://github.com/daxherrera/gacha-starter)
template (Next.js + Privy + Solana).

## Getting Started

1. Go to [Privy](https://dashboard.privy.io) and get an App ID + Client ID
2. Get an API key from collectorcrypt on Discord
3. Copy `.env.example` to `.env.local` and fill in the values
4. Install and run:

```bash
pnpm install
pnpm dev
```

5. To get dev USDC, use the
   [SPL token faucet](https://spl-token-faucet.com/?token-name=USDC-Dev) with
   mint `Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr`

## How it works

Clicking a barrel runs the standard gacha flow against the devnet API
(`dev-gacha.collectorcrypt.com`), proxied through Next.js API routes so the
API key stays server-side:

1. `POST /api/generatePack` — builds a partially-signed USDC transfer
2. The connected wallet (Privy) signs the transaction
3. `POST /api/submitTransaction` — submits it to Solana
4. `POST /api/openPack` — rolls the gacha and transfers the NFT
5. Optional `POST /api/buyback` — sells the card back within 72 hours

## Tech

- Next.js App Router + TypeScript + Tailwind
- Three.js via `@react-three/fiber` + `@react-three/drei` — procedural pirate
  ship, animated low-poly ocean, billowing sails, Jolly Roger flag drawn on a
  canvas texture
- Privy for wallet auth (embedded + external Solana wallets)
- Collector Crypt Gacha API on Solana devnet

## Documentation

Check out the Collector Crypt gacha API docs at
<https://docs.collectorcrypt.com/gacha/api>
