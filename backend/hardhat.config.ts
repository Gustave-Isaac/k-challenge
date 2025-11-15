import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-ethers";
import "hardhat-deploy";
import "@fhevm/hardhat-plugin";
import * as dotenv from "dotenv";

// FHEVM plugin configuration

dotenv.config();

const config: HardhatUserConfig = {
	 solidity: {
		  version: "0.8.24",
		  settings: {
				optimizer: {
					 enabled: true,
					 runs: 200
				}
		  }
	 },
	 namedAccounts: {
		  deployer: {
				default: 0
		  }
	 },
	 networks: {
		  hardhat: {
				// FHEVM plugin will inject required precompiles and addresses for local node
				chainId: 31337
		  },
		  sepolia: {
				url: process.env.SEPOLIA_RPC_URL || "",
				chainId: 11155111,
				accounts: process.env.MNEMONIC
					? {
							mnemonic: process.env.MNEMONIC,
						}
					: undefined,
		  }
	 },
};

export default config;


