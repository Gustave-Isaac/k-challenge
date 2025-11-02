import type { ethers } from "ethers";
import type { FhevmInstance } from "./internal/fhevm";
import type { GenericStringStorage } from "./GenericStringStorage";

type EIP712Type = {
	domain: Record<string, any>;
	types: Record<string, any>;
	message: Record<string, any>;
};

export type FhevmDecryptionSignatureType = {
	publicKey: string;
	privateKey: string;
	signature: string;
	startTimestamp: number;
	durationDays: number;
	userAddress: `0x${string}`;
	contractAddresses: `0x${string}`[];
	eip712: EIP712Type;
};

class FhevmDecryptionSignatureStorageKey {
	readonly key: string;
	constructor(
		instance: FhevmInstance,
		contracts: string[],
		userAddress: string,
		publicKey?: string
	) {
		const acl = instance.getAclAddress();
		const k = JSON.stringify({
			acl,
			contracts: contracts.map((s) => s.toLowerCase()).sort(),
			user: userAddress.toLowerCase(),
			publicKey,
		});
		this.key = `fhevm:decrypt:${k}`;
	}
}

export class FhevmDecryptionSignature {
	public readonly publicKey: string;
	public readonly privateKey: string;
	public readonly signature: string;
	public readonly startTimestamp: number;
	public readonly durationDays: number;
	public readonly userAddress: `0x${string}`;
	public readonly contractAddresses: `0x${string}`[];
	public readonly eip712: EIP712Type;

	constructor(parameters: FhevmDecryptionSignatureType) {
		this.publicKey = parameters.publicKey;
		this.privateKey = parameters.privateKey;
		this.signature = parameters.signature;
		this.startTimestamp = parameters.startTimestamp;
		this.durationDays = parameters.durationDays;
		this.userAddress = parameters.userAddress;
		this.contractAddresses = parameters.contractAddresses;
		this.eip712 = parameters.eip712;
	}

	isValid(): boolean {
		return (
			Math.floor(Date.now() / 1000) < this.startTimestamp + this.durationDays * 24 * 60 * 60
		);
	}

	toJSON(): string {
		return JSON.stringify({
			publicKey: this.publicKey,
			privateKey: this.privateKey,
			signature: this.signature,
			startTimestamp: this.startTimestamp,
			durationDays: this.durationDays,
			userAddress: this.userAddress,
			contractAddresses: this.contractAddresses,
			eip712: this.eip712,
		});
	}

	static fromJSON(json: string): FhevmDecryptionSignature {
		const p = JSON.parse(json) as FhevmDecryptionSignatureType;
		return new FhevmDecryptionSignature(p);
	}

	static async loadFromGenericStringStorage(
		storage: GenericStringStorage,
		instance: FhevmInstance,
		contracts: string[],
		userAddress: string,
		publicKey?: string
	): Promise<FhevmDecryptionSignature | null> {
		try {
			const key = new FhevmDecryptionSignatureStorageKey(instance, contracts, userAddress, publicKey).key;
			const raw = await storage.getItem(key);
			if (!raw) return null;
			const sig = FhevmDecryptionSignature.fromJSON(raw);
			return sig.isValid() ? sig : null;
		} catch {
			return null;
		}
	}

	async saveToGenericStringStorage(
		storage: GenericStringStorage,
		instance: FhevmInstance,
		includePublicKeyInKey: boolean
	): Promise<void> {
		const key = new FhevmDecryptionSignatureStorageKey(
			instance,
			this.contractAddresses,
			this.userAddress,
			includePublicKeyInKey ? this.publicKey : undefined
		).key;
		await storage.setItem(key, this.toJSON());
	}

	static async new(
		instance: FhevmInstance,
		contracts: string[],
		publicKey: string,
		privateKey: string,
		signer: ethers.Signer
	): Promise<FhevmDecryptionSignature | null> {
		try {
			const userAddress = (await signer.getAddress()) as `0x${string}`;
			const startTimestamp = Math.floor(Date.now() / 1000);
			const durationDays = 365;
			const eip712 = instance.createEIP712(publicKey, contracts as `0x${string}`[], startTimestamp, durationDays);

			const signature = await (signer as any).signTypedData(
				eip712.domain,
				{ UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification },
				eip712.message
			);

			return new FhevmDecryptionSignature({
				publicKey,
				privateKey,
				signature,
				startTimestamp,
				durationDays,
				userAddress,
				contractAddresses: contracts as `0x${string}`[],
				eip712,
			});
		} catch {
			return null;
		}
	}

	static async loadOrSign(
		instance: FhevmInstance,
		contracts: string[],
		signer: ethers.Signer,
		storage: GenericStringStorage,
		keyPair?: { publicKey: string; privateKey: string }
	): Promise<FhevmDecryptionSignature | null> {
		const user = (await signer.getAddress()) as `0x${string}`;
		const cached = await FhevmDecryptionSignature.loadFromGenericStringStorage(
			storage,
			instance,
			contracts,
			user,
			keyPair?.publicKey
		);
		if (cached) return cached;

		const { publicKey, privateKey } = keyPair ?? instance.generateKeypair();
		const sig = await FhevmDecryptionSignature.new(instance, contracts, publicKey, privateKey, signer);
		if (!sig) return null;
		await sig.saveToGenericStringStorage(storage, instance, Boolean(keyPair?.publicKey));
		return sig;
	}
}


