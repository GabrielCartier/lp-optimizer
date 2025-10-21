"use client";

import { format } from "date-fns";
import {
	Area,
	AreaChart,
	CartesianGrid,
	ReferenceLine,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import type { HistoricalData, RangeSuggestion } from "@/types";
import { formatPrice } from "@/utils/range-calculator";

interface Props {
	data: HistoricalData;
	selectedRange: RangeSuggestion | null;
}

export const PriceChart = ({ data, selectedRange }: Props) => {
	const chartData = data.prices.map((point) => ({
		timestamp: point.timestamp,
		price: point.price,
		date: format(new Date(point.timestamp), "MMM dd"),
	}));

	return (
		<div className="w-full h-96 bg-gray-800 rounded-lg p-6">
			<ResponsiveContainer width="100%" height="100%">
				<AreaChart data={chartData}>
					<defs>
						<linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
							<stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
							<stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
						</linearGradient>
					</defs>

					<CartesianGrid strokeDasharray="3 3" stroke="#374151" />

					<XAxis
						dataKey="date"
						stroke="#9ca3af"
						tick={{ fill: "#9ca3af", fontSize: 12 }}
					/>

					<YAxis
						stroke="#9ca3af"
						tick={{ fill: "#9ca3af", fontSize: 12 }}
						tickFormatter={(value) => formatPrice(value)}
					/>

					<Tooltip
						contentStyle={{
							backgroundColor: "#1f2937",
							border: "1px solid #374151",
							borderRadius: "8px",
							color: "#fff",
						}}
						formatter={(value: number) => [formatPrice(value), "Price"]}
					/>

					{selectedRange && (
						<>
							<ReferenceLine
								y={selectedRange.lowerBound}
								stroke="#10b981"
								strokeDasharray="3 3"
								label={{
									value: `Lower: ${formatPrice(selectedRange.lowerBound)}`,
									fill: "#10b981",
									fontSize: 12,
								}}
							/>
							<ReferenceLine
								y={selectedRange.upperBound}
								stroke="#ef4444"
								strokeDasharray="3 3"
								label={{
									value: `Upper: ${formatPrice(selectedRange.upperBound)}`,
									fill: "#ef4444",
									fontSize: 12,
								}}
							/>
						</>
					)}

					<Area
						type="monotone"
						dataKey="price"
						stroke="#3b82f6"
						strokeWidth={2}
						fill="url(#priceGradient)"
					/>
				</AreaChart>
			</ResponsiveContainer>
		</div>
	);
};
