import type React from "react";
import { useId } from "react";
import { cn } from "#/lib/utils";
import { DISTANCE_STOPS, type DistanceLimit, formatLimit } from "../distances";

interface DistanceSliderProps {
	label: string;
	limit: DistanceLimit;
	onChange: (limit: DistanceLimit) => void;
}

/**
 * Sets a maximum distance. The native range input moves between stops and not
 * miles, so that one step is useful both across a city and across Europe.
 */
export function DistanceSlider({
	label,
	limit,
	onChange,
}: DistanceSliderProps) {
	const id = useId();
	const lastStop = DISTANCE_STOPS.length - 1;
	const stop = DISTANCE_STOPS.indexOf(limit);

	return (
		<div className="py-2.5">
			<div className="flex items-center justify-between gap-3 text-sm">
				<label htmlFor={id} className="font-semibold text-text-darker">
					{label}
				</label>
				<span
					aria-hidden="true"
					className={cn(
						"shrink-0 rounded-full bg-bg-card-hover px-2.5 py-0.5 text-xs",
						"font-bold tabular-nums text-text-darker",
					)}
				>
					{formatLimit(limit)}
				</span>
			</div>
			<input
				id={id}
				type="range"
				min={0}
				max={lastStop}
				step={1}
				value={stop}
				aria-valuetext={formatLimit(limit)}
				onChange={(e) => onChange(DISTANCE_STOPS[e.target.valueAsNumber])}
				className="range"
				style={
					{ "--fill": `${(stop / lastStop) * 100}%` } as React.CSSProperties
				}
			/>
		</div>
	);
}
