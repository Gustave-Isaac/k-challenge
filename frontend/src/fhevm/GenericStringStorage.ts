export interface GenericStringStorage {
	getItem(key: string): string | Promise<string | null> | null;
	setItem(key: string, value: string): void | Promise<void>;
	removeItem(key: string): void | Promise<void>;
}

export class GenericStringInMemoryStorage implements GenericStringStorage {
	#map = new Map<string, string>();

	getItem(key: string): string | Promise<string | null> | null {
		return this.#map.has(key) ? this.#map.get(key)! : null;
	}

	setItem(key: string, value: string): void | Promise<void> {
		this.#map.set(key, value);
	}

	removeItem(key: string): void | Promise<void> {
		this.#map.delete(key);
	}
}


