export interface Env {
	COINGECKO_API_KEY: string;
}

export const env: Env = {
	COINGECKO_API_KEY: process.env.NEXT_PUBLIC_COINGECKO_API_KEY || "",
};
