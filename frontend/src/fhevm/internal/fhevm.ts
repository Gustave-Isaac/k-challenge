// FHEVM instance creation and management
// Updated to support latest FHEVM dependencies
import { JsonRpcProvider, type Eip1193Provider } from "ethers";
import { RelayerSDKLoader } from "./RelayerSDKLoader";
import { publicKeyStorageGet, publicKeyStorageSet } from "./PublicKeyStorage";

type AnyWindow = Window & {
	relayerSDK?: any & {
		initSDK: (opts?: any) => Promise<boolean>;
		createInstance: (config: any) => Promise<any>;
		SepoliaConfig: any;
	};
};

export type FhevmRelayerStatusType = "sdk-loading" | "sdk-init" | "creating" | "ready";

export type FhevmInstanceConfigPublicKey = { id: string; data: string };
export type FhevmInstanceConfigPublicParams = Record<"2048", FhevmStoredPublicParams>;
export type FhevmStoredPublicParams = { id: string; params: string };
export type FhevmStoredPublicKey = { publicKeyId: string; publicKey: string };

export type FhevmInstance = {
	getPublicKey: () => FhevmStoredPublicKey | null;
	getPublicParams: (bits: 2048) => FhevmStoredPublicParams | null;
	getAclAddress: () => `0x${string}`;
	createEncryptedInput: (contract: `0x${string}`, user: `0x${string}`) => {
		add8: (v: bigint) => void;
		add32: (v: bigint) => void;
		encrypt: () => Promise<{ handles: string[]; inputProof: `0x${string}` }>;
	};
	createEIP712: (
		publicKey: string,
		contracts: `0x${string}`[],
		startTs: number,
		durationDays: number
	) => any;
	generateKeypair: () => { publicKey: string; privateKey: string };
	userDecrypt: (
		handles: { handle: string; contractAddress: `0x${string}` }[],
		privateKey: string,
		publicKey: string,
		signature: string,
		contracts: `0x${string}`[],
		userAddress: `0x${string}`,
		startTimestamp: number,
		durationDays: number
	) => Promise<Record<string, bigint>>;
};

export type FhevmInitSDKOptions = Parameters<AnyWindow["relayerSDK"]["initSDK"]>[0];

function isWindowReady(w: AnyWindow): w is Required<AnyWindow> {
	return Boolean(w.relayerSDK && w.relayerSDK.initSDK && w.relayerSDK.createInstance);
}

// ---------- Mock detection helpers (align with template) ----------
async function getChainId(providerOrUrl: Eip1193Provider | string): Promise<number> {
	try {
		if (typeof providerOrUrl === "string") {
			const provider = new JsonRpcProvider(providerOrUrl);
			const n = await provider.getNetwork();
			return Number(n.chainId);
		}
		const chainIdHex = (await providerOrUrl.request({ method: "eth_chainId" })) as string;
		return Number.parseInt(chainIdHex, 16);
	} catch (e) {
		console.error("[getChainId] Failed to get chainId:", e);
		throw new Error(`Failed to get chainId: ${e instanceof Error ? e.message : String(e)}`);
	}
}

async function getWeb3ClientVersion(rpcUrl: string): Promise<string> {
	const rpc = new JsonRpcProvider(rpcUrl);
	try {
		const version = await rpc.send("web3_clientVersion", []);
		return String(version);
	} finally {
		// Destroy to close any keep-alive sockets
		rpc.destroy();
	}
}

async function tryFetchRelayerMetadata(rpcUrl: string): Promise<
	| {
			ACLAddress: `0x${string}`;
			InputVerifierAddress: `0x${string}`;
			KMSVerifierAddress: `0x${string}`;
	  }
	| undefined
> {
	// Only Hardhat node exposes this correctly in local dev
	const version = await getWeb3ClientVersion(rpcUrl);
	if (!version.toLowerCase().includes("hardhat")) {
		return undefined;
	}
	const rpc = new JsonRpcProvider(rpcUrl);
	try {
		const metadata = await rpc.send("fhevm_relayer_metadata", []);
		if (
			metadata &&
			typeof metadata === "object" &&
			typeof metadata.ACLAddress === "string" &&
			metadata.ACLAddress.startsWith("0x") &&
			typeof metadata.InputVerifierAddress === "string" &&
			metadata.InputVerifierAddress.startsWith("0x") &&
			typeof metadata.KMSVerifierAddress === "string" &&
			metadata.KMSVerifierAddress.startsWith("0x")
		) {
			return metadata as any;
		}
		return undefined;
	} catch {
		return undefined;
	} finally {
		rpc.destroy();
	}
}

type ResolveResult =
	| { isMock: true; chainId: number; rpcUrl: string }
	| { isMock: false; chainId: number; rpcUrl?: string };

async function resolveMock(
	providerOrUrl: Eip1193Provider | string,
	mockChains?: Record<number, string>
): Promise<ResolveResult> {
	const chainId = await getChainId(providerOrUrl);
	const rpcUrl = typeof providerOrUrl === "string" ? providerOrUrl : mockChains?.[chainId];
	if (rpcUrl) {
		return { isMock: true, chainId, rpcUrl };
	}
	return { isMock: false, chainId };
}
// -----------------------------------------------------------------

export async function createFhevmInstance(parameters: {
	provider: Eip1193Provider | string;
	mockChains?: Record<number, string>;
	signal?: AbortSignal;
	onStatusChange?: (status: FhevmRelayerStatusType) => void;
}): Promise<FhevmInstance> {
	const { provider, mockChains, signal, onStatusChange } = parameters;
	const w = window as AnyWindow;

	const throwIfAborted = () => {
		if (signal?.aborted) throw new Error("aborted");
	};

	// 0) Resolve whether we are on a local FHEVM Hardhat node to enable Mock
	const resolved = await resolveMock(provider, {
		31337: "http://127.0.0.1:8545",
		...(mockChains ?? {}),
	});
	console.log("[createFhevmInstance] Mock resolution:", resolved);
	if (resolved.isMock) {
		console.log("[createFhevmInstance] Attempting to use Mock, fetching metadata from:", resolved.rpcUrl);
		const metadata = await tryFetchRelayerMetadata(resolved.rpcUrl);
		console.log("[createFhevmInstance] Metadata result:", metadata ? "found" : "not found");
		if (metadata) {
			onStatusChange?.("creating");
			// Dynamic import to keep production bundle clean
			const mod = await import("./mock/fhevmMock");
			const instance = await mod.fhevmMockCreateInstance({
				rpcUrl: resolved.rpcUrl,
				chainId: resolved.chainId,
				metadata,
			});
			throwIfAborted();
			console.log("[createFhevmInstance] Mock instance created successfully");
			onStatusChange?.("ready");
			return instance as FhevmInstance;
		} else {
			console.warn("[createFhevmInstance] Mock chain detected but metadata not available, falling back to real SDK");
		}
	} else {
		console.log("[createFhevmInstance] Not a mock chain, using real SDK");
	}

	// 1) Load SDK
	onStatusChange?.("sdk-loading");
	if (!isWindowReady(w)) {
		const loader = new RelayerSDKLoader();
		await loader.load();
		throwIfAborted();
	}

	// 2) Init SDK (WASM)
	onStatusChange?.("sdk-init");
	const inited = await w.relayerSDK!.initSDK();
	if (!inited) throw new Error("relayerSDK.initSDK failed");
	throwIfAborted();

	// 3) Preload cached public key/params
	const aclAddress = w.relayerSDK!.SepoliaConfig.aclContractAddress as `0x${string}`;
	const { publicKey, publicParams } = await publicKeyStorageGet(aclAddress);
	throwIfAborted();

	// 4) Create instance
	onStatusChange?.("creating");
	const config = {
		...w.relayerSDK!.SepoliaConfig,
		network: provider,
		publicKey,
		publicParams,
	};
	
	// Wrap createInstance in try-catch to handle coprocessor connection errors gracefully
	let instance: FhevmInstance;
	try {
		instance = await w.relayerSDK!.createInstance(config);
	} catch (e: any) {
		// If it's a coprocessor connection error, try to continue with a fallback
		const errorMsg = e?.message || String(e || "");
		if (errorMsg.includes("getCoprocessorSigners") || errorMsg.includes("BAD_DATA") || errorMsg.includes("could not decode")) {
			// This is expected in local development - the coprocessor may not be available
			// Try to create instance anyway, or rethrow if it's critical
			console.warn("[FHEVM] Coprocessor connection failed, this is expected in local development:", errorMsg);
			// Re-throw to let the caller handle it
			throw e;
		}
		throw e;
	}

	// 5) Cache public key/params
	await publicKeyStorageSet(aclAddress, instance.getPublicKey(), instance.getPublicParams(2048));

	onStatusChange?.("ready");
	return instance;
}


