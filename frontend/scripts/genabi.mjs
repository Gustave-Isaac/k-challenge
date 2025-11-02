import { promises as fs } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Network name to chainId mapping
const NETWORK_CHAINID_MAP = {
  hardhat: 31337,
  localhost: 31337,
  sepolia: 11155111,
};

// Network name to display name mapping
const NETWORK_DISPLAY_MAP = {
  hardhat: "Hardhat",
  localhost: "Localhost",
  sepolia: "Sepolia",
};

async function findAllDeployments() {
  const base = join(__dirname, "..", "..", "backend", "deployments");
  const networks = await fs.readdir(base).catch(() => []);
  const deployments = [];

  for (const net of networks) {
    try {
      const p = join(base, net, "KnowledgeChallenge.json");
      await fs.access(p);
      const raw = JSON.parse(await fs.readFile(p, "utf-8"));
      
      if (raw.abi && raw.address) {
        const chainId = raw.chainId ?? NETWORK_CHAINID_MAP[net] ?? null;
        if (chainId) {
          deployments.push({
            network: net,
            chainId,
            address: raw.address,
            abi: raw.abi,
            chainName: NETWORK_DISPLAY_MAP[net] || net,
          });
        }
      }
    } catch (err) {
      // Skip networks without deployment
      continue;
    }
  }

  return deployments;
}

function formatAbiTs(abi) {
  return `export const KnowledgeChallengeABI = ${JSON.stringify(abi, null, 2)} as const;\n`;
}

function formatAddressesTs(deployments) {
  if (deployments.length === 0) {
    return `export const KnowledgeChallengeAddresses = {} as const;\n`;
  }

  const entries = deployments
    .map(
      (d) => `  "${d.chainId}": {
    address: "${d.address}",
    chainId: ${d.chainId},
    chainName: "${d.chainName}"
  }`
    )
    .join(",\n");

  return `export const KnowledgeChallengeAddresses = {
${entries}
} as const;
`;
}

async function main() {
  const deployments = await findAllDeployments();

  if (deployments.length === 0) {
    console.warn("No deployment files found. Deploy the backend first.");
    // Still generate empty files to avoid breaking the build
    const abiOut = join(__dirname, "..", "src", "abi", "KnowledgeChallengeABI.ts");
    const addrOut = join(__dirname, "..", "src", "abi", "KnowledgeChallengeAddresses.ts");
    await fs.mkdir(dirname(abiOut), { recursive: true });
    await fs.writeFile(abiOut, formatAbiTs([]), "utf-8");
    await fs.writeFile(addrOut, formatAddressesTs([]), "utf-8");
    process.exit(0);
  }

  // Use the first deployment's ABI (all should be the same)
  const abi = deployments[0].abi;

  const abiOut = join(__dirname, "..", "src", "abi", "KnowledgeChallengeABI.ts");
  const addrOut = join(__dirname, "..", "src", "abi", "KnowledgeChallengeAddresses.ts");
  await fs.mkdir(dirname(abiOut), { recursive: true });
  await fs.writeFile(abiOut, formatAbiTs(abi), "utf-8");
  await fs.writeFile(addrOut, formatAddressesTs(deployments), "utf-8");

  console.log(`ABI and addresses updated:`);
  deployments.forEach((d) => {
    console.log(`  ${d.chainName} (${d.chainId}): ${d.address}`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


