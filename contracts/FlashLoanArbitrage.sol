// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function approve(address spender, uint256 amount) external returns (bool);
}

library SafeERC20Lite {
    error SafeTransferFailed();
    error SafeApproveFailed();

    function safeTransfer(IERC20 token, address to, uint256 amount) internal {
        (bool success, bytes memory returnData) = address(token).call(
            abi.encodeWithSelector(IERC20.transfer.selector, to, amount)
        );
        if (!success || (returnData.length != 0 && !abi.decode(returnData, (bool)))) {
            revert SafeTransferFailed();
        }
    }

    function forceApprove(IERC20 token, address spender, uint256 amount) internal {
        (bool success, bytes memory returnData) = address(token).call(
            abi.encodeWithSelector(IERC20.approve.selector, spender, amount)
        );
        bool approved = success && (returnData.length == 0 || abi.decode(returnData, (bool)));
        if (approved) {
            return;
        }

        (success, returnData) = address(token).call(abi.encodeWithSelector(IERC20.approve.selector, spender, 0));
        approved = success && (returnData.length == 0 || abi.decode(returnData, (bool)));
        if (!approved) {
            revert SafeApproveFailed();
        }

        (success, returnData) = address(token).call(
            abi.encodeWithSelector(IERC20.approve.selector, spender, amount)
        );
        approved = success && (returnData.length == 0 || abi.decode(returnData, (bool)));
        if (!approved) {
            revert SafeApproveFailed();
        }
    }
}

interface IAavePool {
    function flashLoanSimple(
        address receiverAddress,
        address asset,
        uint256 amount,
        bytes calldata params,
        uint16 referralCode
    ) external;
}

interface IBalancerVault {
    function flashLoan(address recipient, address[] calldata tokens, uint256[] calldata amounts, bytes calldata userData) external;
}

interface IRouterV2 {
    function swapExactTokensForTokens(
        uint256 amountIn,
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external returns (uint256[] memory amounts);
}

contract FlashLoanArbitrage {
    using SafeERC20Lite for IERC20;

    enum FlashProvider {
        AAVE,
        BALANCER
    }

    bytes32 private constant OPP_1 = keccak256("USDC/WBTC|buy:SUSHISWAP:polygon|sell:QUICKSWAP:polygon");
    bytes32 private constant OPP_2 = keccak256("USDC/WETH|buy:BALANCER:polygon|sell:QUICKSWAP:polygon");
    bytes32 private constant OPP_3 = keccak256("USDC/USDT|buy:SUSHISWAP:polygon|sell:UNISWAP:ethereum");
    bytes32 private constant OPP_4 = keccak256("USDC/DAI|buy:QUICKSWAP:polygon|sell:SUSHISWAP:ethereum");

    struct Opportunity {
        bytes32 id;
        address buyRouter;
        address sellRouter;
        address baseToken;
        address quoteToken;
    }

    struct FlashContext {
        Opportunity opportunity;
        uint256 minQuoteOut;
        uint256 minBaseOut;
    }

    address public immutable owner;
    address public immutable aavePool;
    address public immutable balancerVault;

    error NotOwner();
    error OpportunityNotAllowed();
    error UnprofitableArbitrage();
    error InvalidCaller();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address _aavePool, address _balancerVault) {
        owner = msg.sender;
        aavePool = _aavePool;
        balancerVault = _balancerVault;
    }

    function isAllowedOpportunity(bytes32 id) public pure returns (bool) {
        return id == OPP_1 || id == OPP_2 || id == OPP_3 || id == OPP_4;
    }

    function executeArbitrage(
        FlashProvider provider,
        Opportunity calldata opportunity,
        uint256 loanAmount,
        uint256 minQuoteOut,
        uint256 minBaseOut
    ) external onlyOwner {
        if (!isAllowedOpportunity(opportunity.id)) revert OpportunityNotAllowed();

        bytes memory params = abi.encode(FlashContext(opportunity, minQuoteOut, minBaseOut));
        if (provider == FlashProvider.AAVE) {
            IAavePool(aavePool).flashLoanSimple(address(this), opportunity.baseToken, loanAmount, params, 0);
            return;
        }

        address[] memory assets = new address[](1);
        assets[0] = opportunity.baseToken;
        uint256[] memory amounts = new uint256[](1);
        amounts[0] = loanAmount;
        IBalancerVault(balancerVault).flashLoan(address(this), assets, amounts, params);
    }

    function executeOperation(
        address asset,
        uint256 amount,
        uint256 premium,
        address,
        bytes calldata params
    ) external returns (bool) {
        if (msg.sender != aavePool) revert InvalidCaller();
        _runArbitrage(asset, amount, premium, params, aavePool);
        return true;
    }

    function receiveFlashLoan(
        address[] memory tokens,
        uint256[] memory amounts,
        uint256[] memory feeAmounts,
        bytes memory userData
    ) external {
        if (msg.sender != balancerVault) revert InvalidCaller();
        _runArbitrage(tokens[0], amounts[0], feeAmounts[0], userData, balancerVault);
    }

    function _runArbitrage(address asset, uint256 amount, uint256 fee, bytes memory params, address repaymentSpender) internal {
        FlashContext memory ctx = abi.decode(params, (FlashContext));
        if (ctx.opportunity.baseToken != asset || !isAllowedOpportunity(ctx.opportunity.id)) revert OpportunityNotAllowed();

        IERC20 base = IERC20(ctx.opportunity.baseToken);
        IERC20 quote = IERC20(ctx.opportunity.quoteToken);

        base.forceApprove(ctx.opportunity.buyRouter, amount);
        address[] memory buyPath = new address[](2);
        buyPath[0] = ctx.opportunity.baseToken;
        buyPath[1] = ctx.opportunity.quoteToken;
        IRouterV2(ctx.opportunity.buyRouter).swapExactTokensForTokens(
            amount,
            ctx.minQuoteOut,
            buyPath,
            address(this),
            block.timestamp
        );

        uint256 quoteBalance = quote.balanceOf(address(this));
        quote.forceApprove(ctx.opportunity.sellRouter, quoteBalance);

        address[] memory sellPath = new address[](2);
        sellPath[0] = ctx.opportunity.quoteToken;
        sellPath[1] = ctx.opportunity.baseToken;
        IRouterV2(ctx.opportunity.sellRouter).swapExactTokensForTokens(
            quoteBalance,
            ctx.minBaseOut,
            sellPath,
            address(this),
            block.timestamp
        );

        uint256 repayment = amount + fee;
        uint256 baseBalance = base.balanceOf(address(this));
        if (baseBalance <= repayment) revert UnprofitableArbitrage();

        uint256 profit = baseBalance - repayment;
        base.forceApprove(repaymentSpender, repayment);
        base.safeTransfer(owner, profit);
    }
}
