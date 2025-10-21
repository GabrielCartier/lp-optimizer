import type { HistoricalData, RangeSuggestion, VolatilityStats } from "@/types";

export const calculateVolatility = (data: HistoricalData): VolatilityStats => {
	const prices = data.prices.map((p) => p.price);
	const n = prices.length;

	// Calculate mean
	const mean = prices.reduce((sum, price) => sum + price, 0) / n;

	// Calculate standard deviation
	const squaredDiffs = prices.map((price) => Math.pow(price - mean, 2));
	const variance = squaredDiffs.reduce((sum, diff) => sum + diff, 0) / n;
	const stdDev = Math.sqrt(variance);

	return {
		mean,
		stdDev,
		min: Math.min(...prices),
		max: Math.max(...prices),
		currentPrice: prices[prices.length - 1],
	};
};

/**
 * Calculate the percentage of time price was within a given range
 */
export const calculateCoverage = (
	data: HistoricalData,
	lowerBound: number,
	upperBound: number,
): number => {
	const inRange = data.prices.filter(
		(p) => p.price >= lowerBound && p.price <= upperBound,
	).length;
	return (inRange / data.prices.length) * 100;
};

/**
 * Generate range suggestions based on different volatility strategies
 */
export const suggestRanges = (data: HistoricalData): RangeSuggestion[] => {
	const stats = calculateVolatility(data);
	const suggestions: RangeSuggestion[] = [];

	// Conservative range: ±1 std dev (captures ~68% of price action)
	const conservative = {
		lowerBound: Math.max(0, stats.mean - stats.stdDev),
		upperBound: stats.mean + stats.stdDev,
		volatility: stats.stdDev / stats.mean,
		coverage: 0,
		description:
			"Conservative (±1σ) - Lower IL risk, moderate capital efficiency",
	};
	conservative.coverage = calculateCoverage(
		data,
		conservative.lowerBound,
		conservative.upperBound,
	);
	suggestions.push(conservative);

	// Moderate range: ±1.5 std dev (captures ~87% of price action)
	const moderate = {
		lowerBound: Math.max(0, stats.mean - 1.5 * stats.stdDev),
		upperBound: stats.mean + 1.5 * stats.stdDev,
		volatility: stats.stdDev / stats.mean,
		coverage: 0,
		description: "Moderate (±1.5σ) - Balanced IL risk and capital efficiency",
	};
	moderate.coverage = calculateCoverage(
		data,
		moderate.lowerBound,
		moderate.upperBound,
	);
	suggestions.push(moderate);

	// Aggressive range: ±2 std dev (captures ~95% of price action)
	const aggressive = {
		lowerBound: Math.max(0, stats.mean - 2 * stats.stdDev),
		upperBound: stats.mean + 2 * stats.stdDev,
		volatility: stats.stdDev / stats.mean,
		coverage: 0,
		description:
			"Aggressive (±2σ) - Higher IL risk, maximum capital efficiency",
	};
	aggressive.coverage = calculateCoverage(
		data,
		aggressive.lowerBound,
		aggressive.upperBound,
	);
	suggestions.push(aggressive);

	// Tight range: ±0.5 std dev (for stable pairs)
	const tight = {
		lowerBound: Math.max(0, stats.mean - 0.5 * stats.stdDev),
		upperBound: stats.mean + 0.5 * stats.stdDev,
		volatility: stats.stdDev / stats.mean,
		coverage: 0,
		description: "Tight (±0.5σ) - For stable/correlated pairs only",
	};
	tight.coverage = calculateCoverage(data, tight.lowerBound, tight.upperBound);
	suggestions.push(tight);

	// Current price centered: ±1 std dev from current price
	const currentCentered = {
		lowerBound: Math.max(0, stats.currentPrice - stats.stdDev),
		upperBound: stats.currentPrice + stats.stdDev,
		volatility: stats.stdDev / stats.mean,
		coverage: 0,
		description: "Current Price Centered (±1σ) - Optimized for current market",
	};
	currentCentered.coverage = calculateCoverage(
		data,
		currentCentered.lowerBound,
		currentCentered.upperBound,
	);
	suggestions.push(currentCentered);

	return suggestions;
};

/**
 * Format price for display (handles both large and small numbers)
 */
export const formatPrice = (price: number): string => {
	if (price === 0) return "0";
	if (price < 0.000001) return price.toExponential(4);
	if (price < 0.01) return price.toFixed(6);
	if (price < 1) return price.toFixed(4);
	if (price < 100) return price.toFixed(4);
	return price.toFixed(2);
};
