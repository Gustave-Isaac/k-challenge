import { useCallback, useEffect, useMemo, useState } from "react";
import { BrowserProvider, Eip1193Provider, JsonRpcSigner, ethers } from "ethers";

export type UseEthersState = {
	provider: Eip1193Provider | undefined;
	readonlyProvider: BrowserProvider | undefined;
	signer: JsonRpcSigner | undefined;
	address: string | undefined;
	chainId: number | undefined;
	isConnected: boolean;
	connect: () => Promise<void>;
	requestSwitchToLocal?: () => Promise<void>;
};

export function useEthers(): UseEthersState {
	const [provider, setProvider] = useState<Eip1193Provider | undefined>(undefined);
	const [readonlyProvider, setReadonlyProvider] = useState<BrowserProvider | undefined>(undefined);
	const [signer, setSigner] = useState<JsonRpcSigner | undefined>(undefined);
	const [address, setAddress] = useState<string | undefined>(undefined);
	const [chainId, setChainId] = useState<number | undefined>(undefined);

	const isConnected = Boolean(provider && signer && address);

	const connect = useCallback(async () => {
		if (!window.ethereum) throw new Error("MetaMask not found");
		await window.ethereum.request?.({ method: "eth_requestAccounts" });
		const eip1193 = window.ethereum as unknown as Eip1193Provider;
		setProvider(eip1193);
		const browserProvider = new ethers.BrowserProvider(eip1193);
		setReadonlyProvider(browserProvider);
		const s = await browserProvider.getSigner();
		setSigner(s);
		const a = await s.getAddress();
		setAddress(a);
		const n = await browserProvider.getNetwork();
		setChainId(Number(n.chainId));
	}, []);

	useEffect(() => {
		const eth = (window as any).ethereum;
		if (!eth) return;
		const handleAccounts = (accounts: string[]) => setAddress(accounts?.[0]);
		const handleChain = (_chainIdHex: string) => {
			const parsed = Number.parseInt(_chainIdHex, 16);
			setChainId(parsed);
			// reset signer on chain change
			if (provider) {
				const bp = new ethers.BrowserProvider(provider);
				setReadonlyProvider(bp);
				bp.getSigner().then(setSigner).catch(() => setSigner(undefined));
			}
		};
		eth.on?.("accountsChanged", handleAccounts);
		eth.on?.("chainChanged", handleChain);
		return () => {
			eth.removeListener?.("accountsChanged", handleAccounts);
			eth.removeListener?.("chainChanged", handleChain);
		};
	}, [provider]);

	const requestSwitchToLocal = useCallback(async () => {
		if (!window.ethereum) return;
		try {
			await window.ethereum.request({
				method: "wallet_switchEthereumChain",
				params: [{ chainId: "0x7A69" }], // 31337
			});
		} catch {
			// ignore
		}
	}, []);

	return useMemo(
		() => ({ provider, readonlyProvider, signer, address, chainId, isConnected, connect, requestSwitchToLocal }),
		[provider, readonlyProvider, signer, address, chainId, isConnected, connect, requestSwitchToLocal]
	);
}

declare global {
	interface Window {
		ethereum?: any;
	}
}


