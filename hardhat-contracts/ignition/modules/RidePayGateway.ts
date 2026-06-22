import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

// Celo Mainnet USDT: 0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e
// Alfajores Mock USDT: (You'd need to deploy a mock or use an existing one)
const USDT_ADDRESS = process.env.USDT_ADDRESS || "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e";

// Treasury address to collect the 0.5% fee
const TREASURY_ADDRESS = process.env.TREASURY_ADDRESS || "0x0000000000000000000000000000000000000000";

const RidePayGatewayModule = buildModule("RidePayGatewayModule", (m) => {
  const usdt = m.getParameter("usdt", USDT_ADDRESS);
  const treasury = m.getParameter("treasury", TREASURY_ADDRESS);

  const ridePay = m.contract("RidePayGateway", [usdt, treasury]);

  return { ridePay };
});

export default RidePayGatewayModule;
