export interface Token {
	id: string;
	symbol: string;
	name: string;
}

export interface PricePoint {
	timestamp: number;
	price: number;
}

export interface HistoricalData {
	prices: PricePoint[];
	token0: Token;
	token1: Token;
}

export interface VolatilityStats {
	mean: number;
	stdDev: number;
	min: number;
	max: number;
	currentPrice: number;
}

export interface RangeSuggestion {
	lowerBound: number;
	upperBound: number;
	volatility: number;
	coverage: number; // percentage of time price was in range
	description: string;
}

export interface TimeRange {
	label: string;
	days: number;
}
