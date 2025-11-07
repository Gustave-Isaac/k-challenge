import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

// Deploy KnowledgeChallenge contract
const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
	const { deployments, getNamedAccounts } = hre;
	const { deploy } = deployments;
	const { deployer } = await getNamedAccounts();

	await deploy("KnowledgeChallenge", {
		from: deployer,
		args: [],
		log: true,
		autoMine: true,
		waitConfirmations: 1,
	});
};

export default func;
func.tags = ["KnowledgeChallenge"];


