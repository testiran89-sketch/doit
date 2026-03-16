# Flash Loan Arbitrage Simulation (USDC Deep Pairs)

این پروژه یک اسکلت production-oriented شامل:
1. قرارداد Solidity برای flash loan + two-leg swap (buy/sell)
2. شبیه‌ساز Node.js 18+ با BigInt برای محاسبه net profit
3. کانفیگ جداگانه برای token/router/provider/network

> فقط 4 opportunity مشخص‌شده بررسی می‌شوند.

## Project Structure

- `contracts/FlashLoanArbitrage.sol`: اجرای flash-loan arbitrage با Aave یا Balancer
- `src/config/networks.ts`: آدرس توکن‌ها، روترها و providerها
- `src/config/opportunities.ts`: دقیقاً 4 فرصت آربیتراژ
- `src/config/types.ts`: انواع TypeScript برای type-safety
- `src/simulate.ts`: اجرای simulation و خروجی جدول سود/زیان

## Install & Run

```bash
npm install
npm run check
npm run simulate
```

## Simulation Model

در `src/simulate.ts` سود نهایی با integer math محاسبه می‌شود:

قرارداد قیمت در simulation:
- `buyPrice` و `sellPrice` به صورت **USDC per 1 Quote Token** مدل می‌شوند.
- بنابراین:
  - buy leg: `quoteOut = usdcIn / buyPrice`
  - sell leg: `usdcOut = quoteIn * sellPrice`

- flash loan fee
- buy/sell DEX fee
- slippage هر leg
- gas cost (بر حسب USDC)

فرمول کلی:
- `net = returnedUSDC - principal - flashFee - gas`
- اگر `net > 0` فرصت profitable است.

## Deploy (Fork/Testnet)

از هر فریم‌ورک دلخواه (Hardhat/Foundry) می‌توانید deploy کنید. پارامتر constructor:
- `aavePool`
- `balancerVault`

نمونه env در `.env.example`:
- `RPC_ETHEREUM_URL`
- `RPC_POLYGON_URL`
- `PRIVATE_KEY`
- `AAVE_POOL_ETHEREUM`
- `AAVE_POOL_POLYGON`
- `BALANCER_VAULT`

## Contract Behavior

- فقط owner می‌تواند `executeArbitrage` را صدا بزند.
- فقط 4 opportunity hardcoded مجاز هستند.
- قرارداد در callback flash loan دو swap پشت‌سرهم انجام می‌دهد.
- اگر موجودی نهایی USDC از مبلغ بازپرداخت بیشتر نباشد، تراکنش revert می‌شود.
- در صورت سود مثبت، profit به owner منتقل می‌شود.
