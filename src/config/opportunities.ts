import type { Opportunity } from "./types.js";

const E18 = 10n ** 18n;

const toE18 = (value: string): bigint => {
  const [wholePart = "0", fracPart = ""] = value.split(".", 2);
  const whole = BigInt(wholePart);
  const frac = BigInt((fracPart + "0".repeat(18)).slice(0, 18));
  return whole * E18 + frac;
};

export const OPPORTUNITIES: readonly Opportunity[] = [
  {
    id: "OPP_1",
    flashLoanChain: "polygon",
    buyChain: "polygon",
    sellChain: "polygon",
    baseToken: "USDC",
    quoteToken: "WBTC",
    buyDex: "SUSHISWAP",
    sellDex: "QUICKSWAP",
    buyPriceE18: toE18("0.00001488"),
    sellPriceE18: toE18("0.00001502")
  },
  {
    id: "OPP_2",
    flashLoanChain: "polygon",
    buyChain: "polygon",
    sellChain: "polygon",
    baseToken: "USDC",
    quoteToken: "WETH",
    buyDex: "BALANCER",
    sellDex: "QUICKSWAP",
    buyPriceE18: toE18("0.00011220"),
    sellPriceE18: toE18("0.00011330")
  },
  {
    id: "OPP_3",
    flashLoanChain: "ethereum",
    buyChain: "polygon",
    sellChain: "ethereum",
    baseToken: "USDC",
    quoteToken: "USDT",
    buyDex: "SUSHISWAP",
    sellDex: "UNISWAP",
    buyPriceE18: toE18("0.9991"),
    sellPriceE18: toE18("1.0005")
  },
  {
    id: "OPP_4",
    flashLoanChain: "ethereum",
    buyChain: "polygon",
    sellChain: "ethereum",
    baseToken: "USDC",
    quoteToken: "DAI",
    buyDex: "QUICKSWAP",
    sellDex: "SUSHISWAP",
    buyPriceE18: toE18("0.9998"),
    sellPriceE18: toE18("1.0002")
  }
] as const;
