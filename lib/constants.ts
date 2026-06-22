export const CELO_MAINNET_CHAIN_ID = 42220;
export const CELO_ALFAJORES_CHAIN_ID = 44787;

export interface TokenConfig {
  symbol: string;
  address: `0x${string}`;
  feeCurrencyAddress: `0x${string}`;
  decimals: number;
}

export const TOKENS: { [chainId: number]: TokenConfig[] } = {
  [CELO_MAINNET_CHAIN_ID]: [
    {
      symbol: "USDT",
      address: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e",
      feeCurrencyAddress: "0x0e2a3e05bc9a16f5292a6170456a710cb89c6f72", // USDT adapter
      decimals: 6,
    },
    {
      symbol: "USDm",
      address: "0x765DE816845861e75A25fCA122bb6898B8B1282a",
      feeCurrencyAddress: "0x765DE816845861e75A25fCA122bb6898B8B1282a", // USDm token==adapter
      decimals: 18,
    },
    {
      symbol: "USDC",
      address: "0xcebA9300f2b948710d2653dD7B07f33A8B32118C",
      feeCurrencyAddress: "0x2F25deB3848C207fc8E0c34035B3Ba7fC157602B", // USDC adapter
      decimals: 6,
    },
  ],
  [CELO_ALFAJORES_CHAIN_ID]: [
    {
      symbol: "USDT",
      address: "0xd077A400968890Eacc75cdc901F0356c943e4fDb",
      feeCurrencyAddress: "0xEF4d55D6dE8e8d73232827Cd1e9b2F2dBb45bC80", // Fallback to USDm for fees on testnet
      decimals: 6,
    },
    {
      symbol: "USDm",
      address: "0xEF4d55D6dE8e8d73232827Cd1e9b2F2dBb45bC80",
      feeCurrencyAddress: "0xEF4d55D6dE8e8d73232827Cd1e9b2F2dBb45bC80",
      decimals: 18,
    },
    {
      symbol: "USDC",
      address: "0x01C5C0122039549AD1493B8220cABEdD739BC44E",
      feeCurrencyAddress: "0xEF4d55D6dE8e8d73232827Cd1e9b2F2dBb45bC80", // Fallback to USDm for fees on testnet
      decimals: 6,
    },
  ],
};

// Gateway addresses (change when deployed)
export const GATEWAY_ADDRESSES: { [chainId: number]: `0x${string}` | "" } = {
  [CELO_MAINNET_CHAIN_ID]: "",
  [CELO_ALFAJORES_CHAIN_ID]: "", // We can leave it empty to trigger the direct transfer fallback, or fill it when deployed.
};

export const GATEWAY_ABI = [
  {
    inputs: [
      { internalType: "address", name: "_paymentToken", type: "address" },
      { internalType: "address", name: "_treasury", type: "address" }
    ],
    stateMutability: "nonpayable",
    type: "constructor"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "rider", type: "address" },
      { indexed: true, internalType: "address", name: "driver", type: "address" },
      { indexed: false, internalType: "uint256", name: "totalAmount", type: "uint256" },
      { indexed: false, internalType: "uint256", name: "driverAmount", type: "uint256" },
      { indexed: false, internalType: "uint256", name: "feeAmount", type: "uint256" }
    ],
    name: "FarePaid",
    type: "event"
  },
  {
    inputs: [],
    name: "MAX_BPS",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "feeBps",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      { internalType: "address", name: "driver", type: "address" },
      { internalType: "uint256", name: "amount", type: "uint256" }
    ],
    name: "payFare",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [],
    name: "paymentToken",
    outputs: [{ internalType: "contract IERC20", name: "", type: "address" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "treasury",
    outputs: [{ internalType: "address", name: "", type: "address" }],
    stateMutability: "view",
    type: "function"
  }
] as const;

export const ERC20_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "transfer",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "value", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "value", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "allowance",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;
