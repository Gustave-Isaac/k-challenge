import { JsonRpcProvider, Contract, hexlify } from "ethers";
import { MockFhevmInstance } from "@fhevm/mock-utils";
import type { FhevmInstance } from "../fhevm";

// Helper function to convert Uint8Array to hex string
function uint8ArrayToHex(arr: Uint8Array): `0x${string}` {
	return hexlify(arr) as `0x${string}`;
}

export const fhevmMockCreateInstance = async (parameters: {
	rpcUrl: string;
	chainId: number;
	metadata: {
		ACLAddress: `0x${string}`;
		InputVerifierAddress: `0x${string}`;
		KMSVerifierAddress: `0x${string}`;
	};
}): Promise<FhevmInstance> => {
	const provider = new JsonRpcProvider(parameters.rpcUrl);

	// Read EIP712 domain from InputVerifier to get verifyingContract address
	let verifyingContractAddressInputVerification: `0x${string}` | undefined;
	try {
		const inputVerifierContract = new Contract(
			parameters.metadata.InputVerifierAddress,
			[
				"function eip712Domain() external view returns (bytes1, string, string, uint256, address, bytes32, uint256[])",
			],
			provider
		);
		const domain = await inputVerifierContract.eip712Domain();
		verifyingContractAddressInputVerification = (domain[4] as string) as `0x${string}`;
	} catch {
		// Fallback to provided InputVerifier address if domain is not available
		verifyingContractAddressInputVerification = parameters.metadata.InputVerifierAddress;
	}

	const mockInstance = await MockFhevmInstance.create(provider, provider, {
		aclContractAddress: parameters.metadata.ACLAddress,
		chainId: parameters.chainId,
		gatewayChainId: parameters.chainId,
		inputVerifierContractAddress: parameters.metadata.InputVerifierAddress,
		kmsContractAddress: parameters.metadata.KMSVerifierAddress,
		verifyingContractAddressDecryption: "0x5ffdaAB0373E62E2ea2944776209aEf29E631A64",
		verifyingContractAddressInputVerification,
	}, {
		inputVerifierProperties: {},
		kmsVerifierProperties: {},
	});

	// Create an adapter to ensure the mock instance conforms to FhevmInstance interface
	const instance: FhevmInstance = {
		getPublicKey: () => {
			const pk = mockInstance.getPublicKey?.();
			if (!pk) return null;
			return {
				publicKeyId: pk.publicKeyId,
				publicKey: typeof pk.publicKey === "string" ? pk.publicKey : uint8ArrayToHex(pk.publicKey),
			};
		},
		getPublicParams: (bits: 2048) => {
			const pp = mockInstance.getPublicParams?.(bits);
			if (!pp) return null;
			return {
				id: typeof pp === "object" && "publicParamsId" in pp ? pp.publicParamsId : String(pp),
				params: typeof pp === "object" && "publicParams" in pp 
					? (typeof pp.publicParams === "string" ? pp.publicParams : uint8ArrayToHex(pp.publicParams))
					: (typeof pp === "string" ? pp : uint8ArrayToHex(pp as any)),
			};
		},
		getAclAddress: () => parameters.metadata.ACLAddress,
		createEncryptedInput: (contract: `0x${string}`, user: `0x${string}`) => {
			const encryptedInput = mockInstance.createEncryptedInput(contract, user);
			return {
				// Bind to preserve 'this' context required by underlying implementation
				add8: (v: bigint) => {
					encryptedInput.add8(v);
				},
				add32: (v: bigint) => {
					encryptedInput.add32(v);
				},
				encrypt: async () => {
					const result = await encryptedInput.encrypt();
					return {
						handles: result.handles.map((h: any) => 
							typeof h === "string" ? h : uint8ArrayToHex(h)
						),
						inputProof: typeof result.inputProof === "string" 
							? result.inputProof as `0x${string}`
							: uint8ArrayToHex(result.inputProof),
					};
				},
			};
		},
		createEIP712: (publicKey: string, contracts: `0x${string}`[], startTs: number, durationDays: number) => {
			return mockInstance.createEIP712?.(publicKey, contracts, startTs, durationDays) ?? {};
		},
		generateKeypair: () => {
			return mockInstance.generateKeypair?.() ?? { publicKey: "", privateKey: "" };
		},
		userDecrypt: async (
			handles: { handle: string; contractAddress: `0x${string}` }[],
			privateKey: string,
			publicKey: string,
			signature: string,
			contracts: `0x${string}`[],
			userAddress: `0x${string}`,
			startTimestamp: number,
			durationDays: number
		) => {
			const result = await mockInstance.userDecrypt(
				handles,
				privateKey,
				publicKey,
				signature,
				contracts,
				userAddress,
				startTimestamp,
				durationDays
			);
			// Convert result to Record<string, bigint> by filtering and converting values
			const converted: Record<string, bigint> = {};
			for (const [key, value] of Object.entries(result)) {
				if (typeof value === "bigint") {
					converted[key] = value;
				} else if (typeof value === "string") {
					try {
						converted[key] = BigInt(value);
					} catch {
						// Skip if cannot convert
					}
				} else if (typeof value === "number") {
					converted[key] = BigInt(value);
				} else if (typeof value === "boolean") {
					converted[key] = value ? 1n : 0n;
				}
			}
			return converted;
		},
	};

	return instance;
};


