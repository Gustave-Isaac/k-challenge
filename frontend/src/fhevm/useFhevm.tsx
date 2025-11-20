import { useCallback, useEffect, useRef, useState } from "react";
import type { Eip1193Provider } from "ethers";
import { createFhevmInstance, type FhevmInstance, type FhevmRelayerStatusType } from "./internal/fhevm";

// FHEVM React hook for managing encrypted computation instances

export type FhevmGoState = "idle" | "loading" | "ready" | "error";

export function useFhevm(parameters: {
	provider: string | Eip1193Provider | undefined;
	chainId: number | undefined;
	enabled?: boolean;
	initialMockChains?: Readonly<Record<number, string>>;
}): {
	instance: FhevmInstance | undefined;
	refresh: () => void;
	error: Error | undefined;
	status: FhevmGoState;
} {
	const { provider, chainId, enabled = true, initialMockChains } = parameters;
	const [instance, setInstance] = useState<FhevmInstance | undefined>(undefined);
	const [status, setStatus] = useState<FhevmGoState>("idle");
	const [error, setError] = useState<Error | undefined>(undefined);

	const abortRef = useRef<AbortController | null>(null);
	const mockChainsRef = useRef(initialMockChains);
	// Update ref when initialMockChains changes, but don't trigger re-initialization
	if (initialMockChains !== mockChainsRef.current) {
		mockChainsRef.current = initialMockChains;
	}

	const refresh = useCallback(() => {
		if (abortRef.current) {
			abortRef.current.abort();
			abortRef.current = null;
		}
		setInstance(undefined);
		setError(undefined);
		setStatus("idle");
	}, []);

	useEffect(() => {
		if (!enabled) {
			console.log("[useFhevm] Disabled");
			return;
		}
		if (!provider) {
			console.log("[useFhevm] Provider not available, waiting...", { provider, chainId });
			return;
		}
		const run = async () => {
			try {
				if (abortRef.current) {
					abortRef.current.abort();
					abortRef.current = null;
				}
				const ac = new AbortController();
				abortRef.current = ac;
				setStatus("loading");
				setError(undefined);

				const onStatusChange = (s: FhevmRelayerStatusType) => {
					// eslint-disable-next-line no-console
					console.log(`[useFhevm] ${s}`);
				};

				console.log("[useFhevm] Starting FHEVM initialization...", {
					provider: provider ? "available" : "missing",
					chainId: chainId,
					mockChains: mockChainsRef.current,
				});

				const inst = await createFhevmInstance({
					provider: provider,
					mockChains: mockChainsRef.current as Record<number, string> | undefined,
					signal: ac.signal,
					onStatusChange,
				});

				if (ac.signal.aborted) return;
				setInstance(inst);
				setStatus("ready");
				console.log("[useFhevm] FHEVM initialized successfully");
			} catch (e) {
				if (abortRef.current?.signal.aborted) return;
				setInstance(undefined);
				setStatus("error");
				const err = e as Error;
				// Check if it's a coprocessor connection error (expected in local dev)
				const errorMsg = err?.message || String(err || "");
				if (errorMsg.includes("getCoprocessorSigners") || errorMsg.includes("BAD_DATA") || errorMsg.includes("could not decode")) {
					// This is expected in local development - log but don't treat as critical error
					console.warn("[useFhevm] Coprocessor connection failed (expected in local dev):", errorMsg);
					setError(new Error("FHEVM coprocessor unavailable (expected in local development)"));
				} else {
					setError(err);
				}
			}
		};
		run();
		return () => {
			if (abortRef.current) {
				abortRef.current.abort();
				abortRef.current = null;
			}
		};
	}, [enabled, provider, chainId]);

	return { instance, refresh, error, status };
}


