import { env } from "@/constants/env";
import type { HistoricalData, PricePoint, Token } from "@/types";

const COINGECKO_API = "https://api.coingecko.com/api/v3";

export const fetchWithRetry = async (
	url: string,
	retries = 3,
): Promise<Response> => {
	for (let i = 0; i < retries; i++) {
		try {
			const headers: HeadersInit = {};
			if (env.COINGECKO_API_KEY) {
				headers["x-cg-demo-api-key"] = env.COINGECKO_API_KEY;
			}

			const response = await fetch(url, { headers });

			if (response.status === 429 && i < retries - 1) {
				// Rate limited, wait and retry
				await new Promise((resolve) => setTimeout(resolve, 2000 * (i + 1)));
				continue;
			}

			return response;
		} catch (error) {
			if (i === retries - 1) throw error;
			await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
		}
	}
	throw new Error("Failed to fetch after retries");
};

export const searchTokens = async (query: string): Promise<Token[]> => {
	try {
		const url = `${COINGECKO_API}/search?query=${encodeURIComponent(query)}`;
		const response = await fetchWithRetry(url);
		const data = await response.json();

		return data.coins.slice(0, 10).map((coin: any) => ({
			id: coin.id,
			symbol: coin.symbol.toUpperCase(),
			name: coin.name,
		}));
	} catch (error) {
		console.error("Error searching tokens:", error);
		return [];
	}
};

export const getHistoricalPrices = async (
	token0Id: string,
	token1Id: string,
	days: number,
): Promise<HistoricalData | null> => {
	try {
		// Fetch both tokens' price history against USD
		const [token0Response, token1Response] = await Promise.all([
			fetchWithRetry(
				`${COINGECKO_API}/coins/${token0Id}/market_chart?vs_currency=usd&days=${days}`,
			),
			fetchWithRetry(
				`${COINGECKO_API}/coins/${token1Id}/market_chart?vs_currency=usd&days=${days}`,
			),
		]);

		const token0Data = await token0Response.json();
		const token1Data = await token1Response.json();

		// console.log(`Debug - Token data received:`, {
		// 	token0Points: token0Data.prices?.length || 0,
		// 	token1Points: token1Data.prices?.length || 0,
		// 	token0FirstPoint: token0Data.prices?.[0],
		// 	token0LastPoint: token0Data.prices?.[token0Data.prices?.length - 1],
		// 	token1FirstPoint: token1Data.prices?.[0],
		// 	token1LastPoint: token1Data.prices?.[token1Data.prices?.length - 1],
		// });

		// Calculate the ratio (token0/token1) by matching timestamps
		// Create a map of timestamp -> price for token1 for faster lookup
		const token1PriceMap = new Map<number, number>();
		token1Data.prices.forEach(([timestamp, price]: [number, number]) => {
			token1PriceMap.set(timestamp, price);
		});

		const prices: PricePoint[] = token0Data.prices
			.map(([timestamp, token0Price]: [number, number]) => {
				// Try to find exact timestamp match first
				let token1Price = token1PriceMap.get(timestamp);

				if (token1Price === undefined) {
					// If no exact match, find closest timestamp within 1 hour (3600000ms)
					let closestTimestamp = timestamp;
					let minDiff = Infinity;

					for (const [ts] of token1PriceMap) {
						const diff = Math.abs(ts - timestamp);
						if (diff < minDiff && diff <= 3600000) {
							// 1 hour tolerance
							minDiff = diff;
							closestTimestamp = ts;
						}
					}

					token1Price = token1PriceMap.get(closestTimestamp);

					// Log when we use interpolated data for debugging
					if (token1Price !== undefined) {
						// console.log(
						// 	`Debug - Price mismatch for ${timestamp}: using ${closestTimestamp} (${Math.abs(timestamp - closestTimestamp)}ms difference)`,
						// );
					}
				}

				// If we still don't have a price, skip this data point
				if (token1Price === undefined || token1Price === 0) {
					// console.log(
					// 	`Debug - Skipping data point for ${timestamp}: no token1 price available`,
					// );
					return null;
				}

				return {
					timestamp,
					price: token0Price / token1Price,
				};
			})
			.filter(
				(point: PricePoint | null): point is PricePoint => point !== null,
			);

		// console.log(`Debug - Final price points after filtering: ${prices.length}`);

		return {
			prices,
			token0: { id: token0Id, symbol: "", name: "" },
			token1: { id: token1Id, symbol: "", name: "" },
		};
	} catch (error) {
		console.error("Error fetching historical prices:", error);
		return null;
	}
};

export const getCurrentPrice = async (
	token0Id: string,
	token1Id: string,
): Promise<number | null> => {
	try {
		const url = `${COINGECKO_API}/simple/price?ids=${token0Id},${token1Id}&vs_currencies=usd`;
		const response = await fetchWithRetry(url);
		const data = await response.json();

		const token0Price = data[token0Id]?.usd || 0;
		const token1Price = data[token1Id]?.usd || 1;

		return token0Price / token1Price;
	} catch (error) {
		console.error("Error fetching current price:", error);
		return null;
	}
};

export const getIndividualTokenPrices = async (
	token0Id: string,
	token1Id: string,
): Promise<{ token0Price: number; token1Price: number } | null> => {
	try {
		const url = `${COINGECKO_API}/simple/price?ids=${token0Id},${token1Id}&vs_currencies=usd`;
		const response = await fetchWithRetry(url);
		const data = await response.json();

		const token0Price = data[token0Id]?.usd || 0;
		const token1Price = data[token1Id]?.usd || 0;

		// console.log("Debug - Individual token prices:", {
		// 	token0Id,
		// 	token1Id,
		// 	token0Price,
		// 	token1Price,
		// 	calculatedRatio: token0Price / token1Price,
		// 	rawData: data,
		// });

		return { token0Price, token1Price };
	} catch (error) {
		console.error("Error fetching individual token prices:", error);
		return null;
	}
};
