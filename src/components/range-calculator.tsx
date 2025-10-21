"use client";

import { CheckCircle2 } from "lucide-react";
import type { RangeSuggestion } from "@/types";
import { formatPrice } from "@/utils/range-calculator";

interface Props {
	suggestions: RangeSuggestion[];
	selectedRange: RangeSuggestion | null;
	onSelectRange: (range: RangeSuggestion) => void;
}

export const RangeSuggestions = ({
	suggestions,
	selectedRange,
	onSelectRange,
}: Props) => {
	return (
		<div className="space-y-4">
			<h3 className="text-lg font-semibold text-white">Suggested Ranges</h3>

			<div className="grid gap-4">
				{suggestions.map((suggestion, index) => {
					const isSelected =
						selectedRange?.lowerBound === suggestion.lowerBound &&
						selectedRange?.upperBound === suggestion.upperBound;

					return (
						<button
							key={index}
							type="button"
							onClick={() => onSelectRange(suggestion)}
							className={`p-4 rounded-lg border-2 transition-all text-left ${
								isSelected
									? "border-blue-500 bg-blue-500/10"
									: "border-gray-700 bg-gray-800 hover:border-gray-600"
							}`}
						>
							<div className="flex items-start justify-between mb-2">
								<div className="flex-1">
									<div className="text-sm text-gray-400 mb-1">
										{suggestion.description}
									</div>
									<div className="flex items-center gap-4 text-sm">
										<span className="text-green-400">
											Lower: {formatPrice(suggestion.lowerBound)}
										</span>
										<span className="text-red-400">
											Upper: {formatPrice(suggestion.upperBound)}
										</span>
									</div>
								</div>
								{isSelected && (
									<CheckCircle2 className="w-5 h-5 text-blue-500 flex-shrink-0" />
								)}
							</div>

							<div className="flex items-center gap-4 text-xs text-gray-400 mt-3 pt-3 border-t border-gray-700">
								<span>Coverage: {suggestion.coverage.toFixed(1)}%</span>
								<span>
									Volatility: {(suggestion.volatility * 100).toFixed(2)}%
								</span>
							</div>
						</button>
					);
				})}
			</div>
		</div>
	);
};
