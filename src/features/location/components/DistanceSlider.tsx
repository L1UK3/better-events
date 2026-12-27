import { useId } from "react";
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

	return (
		<div>
			<div className="flex items-baseline justify-between gap-3 text-sm">
				<label htmlFor={id} className="font-semibold text-text-darker">
					{label}
				</label>
				<span aria-hidden="true" className="shrink-0 text-text-muted">
					{formatLimit(limit)}
				</span>
			</div>
			<input
				id={id}
				type="range"
				min={0}
				max={DISTANCE_STOPS.length - 1}
				step={1}
				value={DISTANCE_STOPS.indexOf(limit)}
				aria-valuetext={formatLimit(limit)}
				onChange={(e) => onChange(DISTANCE_STOPS[e.target.valueAsNumber])}
				className="h-9 w-full cursor-pointer accent-primary-solid"
			/>
		</div>
	);
}
