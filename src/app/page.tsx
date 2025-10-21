"use client";

import { ArrowLeftRight, TrendingUp } from "lucide-react";
import { useCallback, useState } from "react";
import { PriceChart } from "@/components/price-chart";
import { RangeSuggestions } from "@/components/range-calculator";
import { TokenSelector } from "@/components/token-selector";
import {
	getHistoricalPrices,
	getIndividualTokenPrices,
	searchTokens,
} from "@/services/price-service";
import type {
	HistoricalData,
	RangeSuggestion,
	TimeRange,
	Token,
} from "@/types";
import {
	calculateVolatility,
	formatPrice,
	suggestRanges,
} from "@/utils/range-calculator";

const TIME_RANGES: TimeRange[] = [
	{ label: "7 Days", days: 7 },
	{ label: "30 Days", days: 30 },
	{ label: "90 Days", days: 90 },
	{ label: "1 Year", days: 365 },
];

export default function Home() {
	const [token0, setToken0] = useState<Token | null>(null);
	const [token1, setToken1] = useState<Token | null>(null);
	const [token0Results, setToken0Results] = useState<Token[]>([]);
	const [token1Results, setToken1Results] = useState<Token[]>([]);
	const [selectedTimeRange, setSelectedTimeRange] = useState<TimeRange>(
		TIME_RANGES[1],
	);
	const [historicalData, setHistoricalData] = useState<HistoricalData | null>(
		null,
	);
	const [suggestions, setSuggestions] = useState<RangeSuggestion[]>([]);
	const [selectedRange, setSelectedRange] = useState<RangeSuggestion | null>(
		null,
	);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [tokenPrices, setTokenPrices] = useState<{
		token0Price: number;
		token1Price: number;
	} | null>(null);
	const [tokensInverted, setTokensInverted] = useState(false);

	// Helper function to get the actual tokens based on inversion state
	const getActualTokens = useCallback(() => {
		if (tokensInverted) {
			return { token0: token1, token1: token0 };
		}
		return { token0, token1 };
	}, [token0, token1, tokensInverted]);

	// Helper function to transform historical data for inversion
	const transformHistoricalData = (data: HistoricalData): HistoricalData => {
		// Invert all price ratios: new_ratio = 1 / old_ratio
		const transformedPrices = data.prices.map((point) => ({
			timestamp: point.timestamp,
			price: 1 / point.price,
		}));

		return {
			prices: transformedPrices,
			token0: data.token1, // Swap token order
			token1: data.token0,
		};
	};

	// Helper function to transform token prices for inversion
	const transformTokenPrices = (prices: {
		token0Price: number;
		token1Price: number;
	}) => {
		return {
			token0Price: prices.token1Price,
			token1Price: prices.token0Price,
		};
	};

	// Helper function to handle token inversion toggle
	const handleToggleInversion = () => {
		const newInvertedState = !tokensInverted;
		setTokensInverted(newInvertedState);

		// If we have data, transform it for the new token order
		if (historicalData && tokenPrices) {
			// Transform historical data ratios
			const transformedHistoricalData = transformHistoricalData(historicalData);

			// Transform token prices
			const transformedTokenPrices = transformTokenPrices(tokenPrices);

			// Update state with transformed data
			setHistoricalData(transformedHistoricalData);
			setTokenPrices(transformedTokenPrices);

			// Recalculate suggestions and statistics with transformed data
			const rangeSuggestions = suggestRanges(transformedHistoricalData);
			setSuggestions(rangeSuggestions);

			// Keep the same selected range index if possible, otherwise default to moderate
			const newSelectedIndex = selectedRange
				? rangeSuggestions.findIndex(
						(s) => s.description === selectedRange.description,
					)
				: 1; // Default to moderate range
			setSelectedRange(rangeSuggestions[Math.max(0, newSelectedIndex)]);
		}
	};

	const handleToken0Search = async (query: string) => {
		const results = await searchTokens(query);
		setToken0Results(results);
	};

	const handleToken1Search = async (query: string) => {
		const results = await searchTokens(query);
		setToken1Results(results);
	};

	const handleAnalyze = async () => {
		if (!token0 || !token1) {
			setError("Please select both tokens");
			return;
		}

		const actualTokens = getActualTokens();

		setLoading(true);
		setError(null);
		// Only clear data when actually changing token pairs, not when inverting
		setHistoricalData(null);
		setSuggestions([]);
		setSelectedRange(null);
		setTokenPrices(null);

		try {
			// Fetch historical data and current prices in parallel using actual token order
			const [data, prices] = await Promise.all([
				getHistoricalPrices(
					actualTokens.token0!.id,
					actualTokens.token1!.id,
					selectedTimeRange.days,
				),
				getIndividualTokenPrices(
					actualTokens.token0!.id,
					actualTokens.token1!.id,
				),
			]);

			if (!data) {
				setError("Failed to fetch price data. Please try again.");
				return;
			}

			if (!prices) {
				setError("Failed to fetch current token prices. Please try again.");
				return;
			}

			setHistoricalData(data);
			setTokenPrices(prices);
			const rangeSuggestions = suggestRanges(data);
			setSuggestions(rangeSuggestions);
			setSelectedRange(rangeSuggestions[1]); // Default to moderate range
		} catch (err) {
			setError("An error occurred while fetching data. Please try again.");
			console.error(err);
		} finally {
			setLoading(false);
		}
	};

	const stats = historicalData ? calculateVolatility(historicalData) : null;

	return (
		<div className="min-h-screen bg-linear-to-br from-gray-900 via-gray-800 to-gray-900">
			<div className="container mx-auto px-4 py-8">
				{/* Header */}
				<div className="mb-8">
					<div className="flex items-center gap-3 mb-2">
						<TrendingUp className="w-8 h-8 text-blue-500" />
						<h1 className="text-3xl font-bold text-white">
							Liquidity Range Calculator
						</h1>
					</div>
					<p className="text-gray-400">
						Analyze token pairs and find optimal liquidity ranges for
						concentrated liquidity pools
					</p>
				</div>

				{/* Token Selection */}
				<div className="bg-gray-800/50 backdrop-blur rounded-xl p-6 mb-6 border border-gray-700">
					<h2 className="text-xl font-semibold text-white mb-4">
						Select Token Pair
					</h2>

					<div className="grid md:grid-cols-2 gap-6 mb-6">
						<TokenSelector
							label="Token 0 (Base)"
							selectedToken={token0}
							onSelectToken={setToken0}
							onSearch={handleToken0Search}
							searchResults={token0Results}
						/>
						<TokenSelector
							label="Token 1 (Quote)"
							selectedToken={token1}
							onSelectToken={setToken1}
							onSearch={handleToken1Search}
							searchResults={token1Results}
						/>
					</div>

					<div className="mb-6">
						<label className="block text-sm font-medium text-gray-300 mb-2">
							Time Range
						</label>
						<div className="flex gap-2 flex-wrap">
							{TIME_RANGES.map((range) => (
								<button
									key={range.days}
									type="button"
									onClick={() => setSelectedTimeRange(range)}
									className={`px-4 py-2 rounded-lg transition-colors ${
										selectedTimeRange.days === range.days
											? "bg-blue-500 text-white"
											: "bg-gray-700 text-gray-300 hover:bg-gray-600"
									}`}
								>
									{range.label}
								</button>
							))}
						</div>
					</div>

					<button
						type="button"
						onClick={handleAnalyze}
						disabled={!token0 || !token1 || loading}
						className="w-full py-3 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed transition-colors"
					>
						{loading ? "Analyzing..." : "Analyze Range"}
					</button>

					{error && (
						<div className="mt-4 p-4 bg-red-500/10 border border-red-500 rounded-lg text-red-400">
							{error}
						</div>
					)}
				</div>
				{/* Token Inversion Toggle */}
				{historicalData &&
					stats &&
					(() => {
						const actualTokens = getActualTokens();
						return (
							<div className="mb-6">
								<span className="text-xl font-bold text-white">
									{`1 ${actualTokens.token0?.symbol?.toUpperCase()} = ${formatPrice(stats.currentPrice)} ${actualTokens.token1?.symbol?.toUpperCase()}`}
								</span>
								<button
									type="button"
									onClick={handleToggleInversion}
									disabled={!token0 || !token1}
									className={"px-4 py-2 text-white hover:text-gray-300"}
								>
									<ArrowLeftRight className="w-4 h-4" />
								</button>
							</div>
						);
					})()}
				{/* Results */}
				{historicalData && stats && (
					<>
						{/* Current Token Prices */}
						{tokenPrices &&
							(() => {
								const actualTokens = getActualTokens();
								return (
									<div className="grid md:grid-cols-2 gap-4 mb-6">
										<div className="bg-gray-800/50 backdrop-blur rounded-lg p-4 border border-gray-700">
											<div className="text-sm text-gray-400 mb-1">
												{actualTokens.token0?.symbol?.toUpperCase()} Price (USD)
											</div>
											<div className="text-xl font-bold text-white">
												${formatPrice(tokenPrices.token0Price)}
											</div>
										</div>
										<div className="bg-gray-800/50 backdrop-blur rounded-lg p-4 border border-gray-700">
											<div className="text-sm text-gray-400 mb-1">
												{actualTokens.token1?.symbol?.toUpperCase()} Price (USD)
											</div>
											<div className="text-xl font-bold text-white">
												${formatPrice(tokenPrices.token1Price)}
											</div>
										</div>
									</div>
								);
							})()}

						{/* Statistics */}
						{(() => {
							const actualTokens = getActualTokens();
							return (
								<div className="grid md:grid-cols-3 gap-4 mb-6">
									<div className="bg-gray-800/50 backdrop-blur rounded-lg p-4 border border-gray-700">
										<div className="text-sm text-gray-400 mb-1">
											Average {actualTokens.token0?.symbol?.toUpperCase()}/
											{actualTokens.token1?.symbol?.toUpperCase()} Ratio
										</div>
										<div className="text-xl font-bold text-white">
											{formatPrice(stats.mean)}
										</div>
									</div>
									<div className="bg-gray-800/50 backdrop-blur rounded-lg p-4 border border-gray-700">
										<div className="text-sm text-gray-400 mb-1">
											Min / Max {actualTokens.token0?.symbol?.toUpperCase()}/
											{actualTokens.token1?.symbol?.toUpperCase()} Ratio
										</div>
										<div className="text-xl font-bold text-white">
											{formatPrice(stats.min)} / {formatPrice(stats.max)}
										</div>
									</div>
									<div className="bg-gray-800/50 backdrop-blur rounded-lg p-4 border border-gray-700">
										<div className="text-sm text-gray-400 mb-1">Volatility</div>
										<div className="text-xl font-bold text-white">
											{((stats.stdDev / stats.mean) * 100).toFixed(2)}%
										</div>
									</div>
								</div>
							);
						})()}

						{/* Chart */}
						<div className="mb-6">
							<PriceChart data={historicalData} selectedRange={selectedRange} />
						</div>

						{/* Range Suggestions */}
						{suggestions.length > 0 && (
							<RangeSuggestions
								suggestions={suggestions}
								selectedRange={selectedRange}
								onSelectRange={setSelectedRange}
							/>
						)}
					</>
				)}
			</div>
		</div>
	);
}
