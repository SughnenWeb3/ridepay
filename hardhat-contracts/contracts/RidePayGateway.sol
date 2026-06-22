// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract RidePayGateway {
    // Stablecoin used for payments (e.g. USDT on Celo)
    IERC20 public immutable paymentToken;
    
    // Address to collect the protocol fee
    address public treasury;
    
    // Protocol fee percentage (in basis points: 50 = 0.5%)
    uint256 public feeBps = 50;
    uint256 public constant MAX_BPS = 10000;

    event FarePaid(
        address indexed rider,
        address indexed driver,
        uint256 totalAmount,
        uint256 driverAmount,
        uint256 feeAmount
    );
    
    event TreasuryUpdated(address newTreasury);
    event FeeUpdated(uint256 newFeeBps);

    constructor(address _paymentToken, address _treasury) {
        require(_paymentToken != address(0), "Invalid token address");
        require(_treasury != address(0), "Invalid treasury address");
        
        paymentToken = IERC20(_paymentToken);
        treasury = _treasury;
    }

    /**
     * @dev Rider calls this to pay a driver. The rider must have approved this contract.
     * @param driver The driver's wallet address
     * @param amount The total fare amount in stablecoin
     */
    function payFare(address driver, uint256 amount) external {
        require(driver != address(0), "Invalid driver address");
        require(amount > 0, "Amount must be greater than 0");

        uint256 feeAmount = (amount * feeBps) / MAX_BPS;
        uint256 driverAmount = amount - feeAmount;

        // Transfer fee to treasury
        if (feeAmount > 0) {
            require(paymentToken.transferFrom(msg.sender, treasury, feeAmount), "Fee transfer failed");
        }

        // Transfer the rest to the driver
        require(paymentToken.transferFrom(msg.sender, driver, driverAmount), "Driver transfer failed");

        emit FarePaid(msg.sender, driver, amount, driverAmount, feeAmount);
    }
}
