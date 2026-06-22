# RidePay

An instant, stablecoin-based payment gateway for public transport in Nigeria (okadas, kekes, buses) powered by the Celo blockchain and Opera MiniPay.

RidePay eliminates card failure rates, cash change shortages, and bank transfer delays by allowing riders to pay drivers directly using digital stablecoins (USDT, cUSD, USDC) with gas fees paid in the stablecoin itself.

---

## Key Features

- 📱 **Mobile-First interface**: Formatted inside a clean, glassmorphic simulated mobile shell optimized for mobile viewports.
- 💸 **Stablecoin Transactions**: Real-time NGN-to-USDT/USDC/USDm conversion based on active exchange rates.
- ⚡ **Direct Settlement**: Peer-to-peer payments settled directly on Celo Layer-2 with finality in under 5 seconds.
- 🚰 **Gas Fee Abstraction**: Gas fees are paid directly in the stablecoin asset using Celo's native multi-token gas fee feature.
- 📊 **Driver Dashboard**: Aggregated live earnings tracking, recent transaction listings, and withdrawal functionality.
- 🔒 **Secure Smart Contract Escrow**: Robust split-payment distribution via Solidity contract.

---

## Technology Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Vanilla CSS (Glassmorphism design system), Lucide Icons.
- **Web3 Integration**: Viem client, custom injected wallet hooks for MiniPay / MetaMask.
- **Persistence**: Hybrid Firestore (Firebase SDK) database + automatic local storage fallback.
- **Smart Contracts**: Solidity v0.8.20, Hardhat compile & test workspace, Hardhat Ignition deployment framework.

---

## Directory Structure

```
├── app/
│   ├── components/
│   │   ├── Dashboard.tsx    # Driver telemetry & transactions list
│   │   ├── Keypad.tsx       # Numeric fare entry
│   │   └── QRDisplay.tsx    # SVG QR code & confirmation listener
│   ├── pay/
│   │   └── page.tsx         # Rider payment gateway screen
│   ├── terminal/
│   │   └── page.tsx         # Driver terminal container
│   ├── globals.css          # Core visual theme tokens
│   └── page.tsx             # Rider entrance simulation
├── hardhat-contracts/
│   ├── contracts/
│   │   ├── RidePayGateway.sol # Split payment processor
│   │   └── MockERC20.sol      # Test token helper
│   ├── test/
│   │   └── RidePayGateway.ts  # Contract unit tests
│   └── hardhat.config.ts    # Compilation & Celo settings
└── lib/
    ├── constants.ts         # Multichain tokens registry & ABI
    ├── db.ts                # Dual storage persistence layer
    └── firebase.ts          # Firestore initialization configuration
```

---

## Getting Started

### Prerequisites
- Node.js (v18+)
- npm / yarn / pnpm

### 1. Web Application Setup

1. Install root dependencies:
   ```bash
   npm install
   ```

2. Start the local development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) inside your web browser.

### 2. Hardhat Contracts Setup

1. Change directory to the Hardhat workspace and install dependencies:
   ```bash
   cd hardhat-contracts
   npm install
   ```

2. Compile the Solidity contracts:
   ```bash
   npx hardhat compile
   ```

3. Run the Smart Contract unit tests:
   ```bash
   npx hardhat test
   ```

---

## Smart Contract Unit Tests

The test suite validates:
- Constructor setup (validates invalid/zero addresses).
- Core `payFare` payment routing (properly splits 0.5% fee to treasury and remaining 99.5% directly to driver).
- Failure boundaries (unapproved ERC-20 allowances, insufficient balance conditions).

---

## License

This project is licensed under the MIT License.
