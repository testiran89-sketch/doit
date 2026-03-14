export type Chain = "ethereum" | "polygon";

export type TokenSymbol = "USDC" | "WBTC" | "WETH" | "USDT" | "DAI";

export type DexId = "UNISWAP" | "SUSHISWAP" | "QUICKSWAP" | "BALANCER";

export interface TokenConfig {
  readonly symbol: TokenSymbol;
  readonly decimals: number;
  readonly addresses: Record<Chain, `0x${string}`>;
}

export interface DexRouterConfig {
  readonly id: DexId;
  readonly chain: Chain;
  readonly router: `0x${string}`;
}

export interface FlashLoanProviderConfig {
  readonly chain: Chain;
  readonly aavePool: `0x${string}`;
  readonly balancerVault: `0x${string}`;
}

export interface Opportunity {
  readonly id: "OPP_1" | "OPP_2" | "OPP_3" | "OPP_4";
  readonly flashLoanChain: Chain;
  readonly buyChain: Chain;
  readonly sellChain: Chain;
  readonly baseToken: "USDC";
  readonly quoteToken: Exclude<TokenSymbol, "USDC">;
  readonly buyDex: DexId;
  readonly sellDex: DexId;
  readonly buyPriceE18: bigint;
  readonly sellPriceE18: bigint;
}

export interface FeeModel {
  readonly flashLoanBps: bigint;
  readonly buySwapFeeBps: bigint;
  readonly sellSwapFeeBps: bigint;
  readonly slippageBpsEachLeg: bigint;
  readonly gasCostUSDCe6: bigint;
}
