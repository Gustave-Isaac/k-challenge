// Relayer SDK loader for FHEVM
import { SDK_CDN_URL, SDK_LOCAL_URL } from "./constants";

type AnyWindow = Window & {
	relayerSDK?: any;
};

export class RelayerSDKLoader {
	load(): Promise<void> {
		return new Promise((resolve, reject) => {
			const w = window as AnyWindow;
			if (w.relayerSDK) {
				resolve();
				return;
			}

			let triedLocal = false;

			const inject = (src: string) => {
				const script = document.createElement("script");
				script.src = src;
				script.type = "text/javascript"; // UMD
				script.async = true;
				script.onload = () => {
					if (!w.relayerSDK) {
						reject(new Error("relayerSDK not available after load"));
						return;
					}
					resolve();
				};
				script.onerror = () => {
					if (!triedLocal) {
						triedLocal = true;
						inject(SDK_LOCAL_URL);
						return;
					}
					reject(new Error(`Failed to load Relayer SDK from ${src}`));
				};
				document.head.appendChild(script);
			};

			// Try CDN first, then fallback to local
			inject(SDK_CDN_URL);
		});
	}
}


