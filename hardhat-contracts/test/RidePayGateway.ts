import { expect } from "chai";
import hre from "hardhat";
const { ethers } = hre;
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";
import { RidePayGateway, MockERC20 } from "../typechain-types";

describe("RidePayGateway", function () {
  let gateway: RidePayGateway;
  let token: MockERC20;
  let owner: SignerWithAddress;
  let treasury: SignerWithAddress;
  let driver: SignerWithAddress;
  let rider: SignerWithAddress;

  beforeEach(async function () {
    [owner, treasury, driver, rider] = await ethers.getSigners();

    // Deploy a Mock ERC20 Token
    const MockERC20Factory = await ethers.getContractFactory("MockERC20");
    token = await MockERC20Factory.deploy("Mock Stablecoin", "MUSD", 6);
    await token.waitForDeployment();

    // Deploy RidePayGateway
    const RidePayGatewayFactory = await ethers.getContractFactory("RidePayGateway");
    gateway = await RidePayGatewayFactory.deploy(
      await token.getAddress(),
      treasury.address
    );
    await gateway.waitForDeployment();

    // Mint tokens to rider and approve gateway
    const initialAmount = ethers.parseUnits("100", 6); // 100 MUSD
    await token.mint(rider.address, initialAmount);
    await token.connect(rider).approve(await gateway.getAddress(), initialAmount);
  });

  describe("Constructor", function () {
    it("should set the payment token and treasury correctly", async function () {
      expect(await gateway.paymentToken()).to.equal(await token.getAddress());
      expect(await gateway.treasury()).to.equal(treasury.address);
      expect(await gateway.feeBps()).to.equal(50n);
    });

    it("should revert if payment token is address(0)", async function () {
      const RidePayGatewayFactory = await ethers.getContractFactory("RidePayGateway");
      await expect(
        RidePayGatewayFactory.deploy(ethers.ZeroAddress, treasury.address)
      ).to.be.revertedWith("Invalid token address");
    });

    it("should revert if treasury address is address(0)", async function () {
      const RidePayGatewayFactory = await ethers.getContractFactory("RidePayGateway");
      await expect(
        RidePayGatewayFactory.deploy(await token.getAddress(), ethers.ZeroAddress)
      ).to.be.revertedWith("Invalid treasury address");
    });
  });

  describe("Fare Payment (payFare)", function () {
    it("should successfully split payment between driver and treasury (0.5% fee)", async function () {
      const fareAmount = ethers.parseUnits("10", 6); // 10 MUSD
      const expectedFee = (fareAmount * 50n) / 10000n; // 0.05 MUSD
      const expectedDriverAmount = fareAmount - expectedFee; // 9.95 MUSD

      const tx = await gateway.connect(rider).payFare(driver.address, fareAmount);

      // Verify event emission
      await expect(tx)
        .to.emit(gateway, "FarePaid")
        .withArgs(rider.address, driver.address, fareAmount, expectedDriverAmount, expectedFee);

      // Verify balances
      expect(await token.balanceOf(driver.address)).to.equal(expectedDriverAmount);
      expect(await token.balanceOf(treasury.address)).to.equal(expectedFee);
      expect(await token.balanceOf(rider.address)).to.equal(ethers.parseUnits("90", 6));
    });

    it("should revert if driver address is address(0)", async function () {
      const fareAmount = ethers.parseUnits("10", 6);
      await expect(
        gateway.connect(rider).payFare(ethers.ZeroAddress, fareAmount)
      ).to.be.revertedWith("Invalid driver address");
    });

    it("should revert if fare amount is zero", async function () {
      await expect(
        gateway.connect(rider).payFare(driver.address, 0)
      ).to.be.revertedWith("Amount must be greater than 0");
    });

    it("should revert if rider has insufficient balance", async function () {
      const excessAmount = ethers.parseUnits("200", 6); // More than rider holds
      await token.connect(rider).approve(await gateway.getAddress(), excessAmount);

      // Expect revert due to ERC20 transfer failures
      await expect(
        gateway.connect(rider).payFare(driver.address, excessAmount)
      ).to.be.reverted;
    });

    it("should revert if allowance is insufficient", async function () {
      const fareAmount = ethers.parseUnits("10", 6);
      // Set allowance to lower than fare
      await token.connect(rider).approve(await gateway.getAddress(), ethers.parseUnits("5", 6));

      await expect(
        gateway.connect(rider).payFare(driver.address, fareAmount)
      ).to.be.reverted;
    });
  });
});
