import { useMap } from "@vis.gl/react-google-maps";
import {
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	ChevronUp,
	type LucideIcon,
	Minus,
	Plus,
} from "lucide-react";
import type React from "react";
import { cn } from "#/lib/utils";
import { type MapInstance, panMap, zoomMap } from "../helper/camera";

interface Control {
	label: string;
	icon: LucideIcon;
	/** Cell in the 3x3 grid. */
	cell: string;
	run: (map: MapInstance) => void;
}

const CONTROLS: Control[] = [
	{
		label: "Zoom in",
		icon: Plus,
		cell: "col-start-1 row-start-1",
		run: (map) => zoomMap(map, 1),
	},
	{
		label: "Zoom out",
		icon: Minus,
		cell: "col-start-3 row-start-1",
		run: (map) => zoomMap(map, -1),
	},
	{
		label: "Move map up",
		icon: ChevronUp,
		cell: "col-start-2 row-start-1",
		run: (map) => panMap(map, 0, -1),
	},
	{
		label: "Move map left",
		icon: ChevronLeft,
		cell: "col-start-1 row-start-2",
		run: (map) => panMap(map, -1, 0),
	},
	{
		label: "Move map right",
		icon: ChevronRight,
		cell: "col-start-3 row-start-2",
		run: (map) => panMap(map, 1, 0),
	},
	{
		label: "Move map down",
		icon: ChevronDown,
		cell: "col-start-2 row-start-2",
		run: (map) => panMap(map, 0, 1),
	},
];

/**
 * Buttons that zoom and pan the map, so neither needs a drag, a pinch or a
 * scroll wheel. They replace Google's own zoom and camera controls.
 */
const MapControls: React.FC = () => {
	const map = useMap();

	return (
		<fieldset
			className={cn(
				"absolute top-3 right-3 z-10 m-0 grid grid-cols-3 gap-px overflow-hidden",
				"rounded-lg border border-border-color bg-border-color p-0 shadow-main",
			)}
		>
			<legend className="sr-only">Map controls</legend>
			{CONTROLS.map(({ label, icon: Icon, cell, run }) => (
				<button
					key={label}
					type="button"
					aria-label={label}
					title={label}
					onClick={() => map && run(map)}
					className={cn(
						"flex size-9 cursor-pointer items-center justify-center",
						"bg-bg-card text-text-main transition-colors duration-150",
						"hover:bg-bg-card-hover focus-visible:-outline-offset-2",
						cell,
					)}
				>
					<Icon aria-hidden="true" className="size-4" />
				</button>
			))}
		</fieldset>
	);
};

export default MapControls;
