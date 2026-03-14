import type { DexRouterConfig, FlashLoanProviderConfig, TokenConfig } from "./types.js";

export const TOKENS: Record<string, TokenConfig> = {
  USDC: {
    symbol: "USDC",
    decimals: 6,
    addresses: {
      ethereum: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      polygon: "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174"
    }
  },
  WBTC: {
    symbol: "WBTC",
    decimals: 8,
    addresses: {
      ethereum: "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599",
      polygon: "0x1BFD67037B42Cf73acF2047067bd4F2C47D9BfD6"
    }
  },
  WETH: {
    symbol: "WETH",
    decimals: 18,
    addresses: {
      ethereum: "0xC02aaA39b223FE8D0A0E5C4F27eAD9083C756Cc2",
      polygon: "0x7ceB23fD6bC0adD59E62ac25578270cFf1b9f619"
    }
  },
  USDT: {
    symbol: "USDT",
    decimals: 6,
    addresses: {
      ethereum: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
      polygon: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F"
    }
  },
  DAI: {
    symbol: "DAI",
    decimals: 18,
    addresses: {
      ethereum: "0x6B175474E89094C44Da98b954EedeAC495271d0F",
      polygon: "0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063"
    }
  }
};

export const DEX_ROUTERS: readonly DexRouterConfig[] = [
  { id: "UNISWAP", chain: "ethereum", router: "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D" },
  { id: "SUSHISWAP", chain: "ethereum", router: "0xd9e1cE17f2641f24Ae83637ab66a2cca9C378B9F" },
  { id: "SUSHISWAP", chain: "polygon", router: "0x1b02dA8Cb0d097eB8D57A175b88c7D8b47997506" },
  { id: "QUICKSWAP", chain: "polygon", router: "0xa5E0829CaCEd8fFDD4De3c43696c57F7D7A678ff" },
  { id: "BALANCER", chain: "polygon", router: "0xBA12222222228d8Ba445958a75a0704d566BF2C8" }
] as const;

export const FLASH_LOAN_PROVIDERS: readonly FlashLoanProviderConfig[] = [
  {
    chain: "ethereum",
    aavePool: "0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2",
    balancerVault: "0xBA12222222228d8Ba445958a75a0704d566BF2C8"
  },
  {
    chain: "polygon",
    aavePool: "0x794a61358D6845594F94dc1DB02A252b5b4814aD",
    balancerVault: "0xBA12222222228d8Ba445958a75a0704d566BF2C8"
  }
] as const;
