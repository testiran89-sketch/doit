import { formatUnits } from "ethers";
import { OPPORTUNITIES } from "./config/opportunities.js";
import type { FeeModel, Opportunity } from "./config/types.js";

const BPS_DENOM = 10_000n;
const E18 = 10n ** 18n;
const E6 = 10n ** 6n;

const DEFAULT_NOTIONAL_USDC_E6 = 1_000_000n * E6;

const defaultFeeModel: FeeModel = {
  flashLoanBps: 9n,
  buySwapFeeBps: 30n,
  sellSwapFeeBps: 30n,
  slippageBpsEachLeg: 20n,
  gasCostUSDCe6: 25n * E6
};

const applyBps = (amount: bigint, bps: bigint): bigint => (amount * (BPS_DENOM - bps)) / BPS_DENOM;

interface SimulationResult {
  readonly id: string;
  readonly route: string;
  readonly flashChain: string;
  readonly grossReturnUSDCe6: bigint;
  readonly flashFeeUSDCe6: bigint;
  readonly gasUSDCe6: bigint;
  readonly netProfitUSDCe6: bigint;
  readonly profitable: boolean;
  readonly note?: string;
}

const simulateOpportunity = (
  opportunity: Opportunity,
  borrowedUSDCe6: bigint,
  fees: FeeModel
): SimulationResult => {
  const crossChain = opportunity.buyChain !== opportunity.sellChain;

  // Price convention: buyPrice/sellPrice are USDC per 1 quote token.
  // Buy leg: USDC -> Quote, so received quote = USDC / buyPrice.
  const quoteBoughtE18 = (borrowedUSDCe6 * E18) / opportunity.buyPriceE18;
  const afterBuyFeeQuoteE18 = applyBps(quoteBoughtE18, fees.buySwapFeeBps + fees.slippageBpsEachLeg);

  // Sell leg: Quote -> USDC, so received USDC = Quote * sellPrice.
  const usdcReturnedE6 = (afterBuyFeeQuoteE18 * opportunity.sellPriceE18) / E18;
  const afterSellFeeUSDCe6 = applyBps(usdcReturnedE6, fees.sellSwapFeeBps + fees.slippageBpsEachLeg);

  const flashFeeUSDCe6 = (borrowedUSDCe6 * fees.flashLoanBps) / BPS_DENOM;
  const repayUSDCe6 = borrowedUSDCe6 + flashFeeUSDCe6;

  const netProfitUSDCe6 = afterSellFeeUSDCe6 - repayUSDCe6 - fees.gasCostUSDCe6;

  const baseResult = {
    id: opportunity.id,
    route: `${opportunity.baseToken}/${opportunity.quoteToken}: buy ${opportunity.buyDex}(${opportunity.buyChain}) -> sell ${opportunity.sellDex}(${opportunity.sellChain})`,
    flashChain: opportunity.flashLoanChain,
    grossReturnUSDCe6: afterSellFeeUSDCe6,
    flashFeeUSDCe6,
    gasUSDCe6: fees.gasCostUSDCe6,
    netProfitUSDCe6,
    profitable: !crossChain && netProfitUSDCe6 > 0n
  };

  if (!crossChain) {
    return baseResult;
  }

  return {
    ...baseResult,
    note: "Cross-chain leg detected; atomic flash-loan execution is not possible without bridging risk."
  };
};

const formatUSDC = (amountE6: bigint): string => formatUnits(amountE6, 6);

const main = (): void => {
  const results = OPPORTUNITIES.map((opp) => simulateOpportunity(opp, DEFAULT_NOTIONAL_USDC_E6, defaultFeeModel));

  console.table(
    results.map((result) => ({
      opportunity: result.id,
      route: result.route,
      flashLoanChain: result.flashChain,
      grossUSDC: formatUSDC(result.grossReturnUSDCe6),
      flashFeeUSDC: formatUSDC(result.flashFeeUSDCe6),
      gasUSDC: formatUSDC(result.gasUSDCe6),
      netProfitUSDC: formatUSDC(result.netProfitUSDCe6),
      profitable: result.profitable,
      note: result.note ?? ""
    }))
  );

  const top = results.reduce((best, curr) => (curr.netProfitUSDCe6 > best.netProfitUSDCe6 ? curr : best));
  console.log(`Best simulated net result: ${top.id} => ${formatUSDC(top.netProfitUSDCe6)} USDC`);
};

main();
