/* Hallmark · component: map marker · genre: modern-minimal · theme: custom (design.md) */
import type React from "react";
import type { MarkerData } from "#/features/map/types/markerData";
import { cn } from "#/lib/utils";

/**
 * Height in pixels of a selected marker: a 36px badge plus an 8px tail, scaled
 * 1.25x, with a small gap. The info window uses it to sit above the marker.
 * Keep it in sync with the size-9, border-t-8, and scale-125 classes below.
 */
const SELECTED_MARKER_HEIGHT = 58;

/** Info window offset above a selected pin. Constant, because a new array
 * makes the info window open again. */
export const ABOVE_PIN: [number, number] = [0, -SELECTED_MARKER_HEIGHT];

/** Pixels from the centre of a selected dot to its edge, with a small gap. */
const SELECTED_DOT_OFFSET = 14;

export const ABOVE_DOT: [number, number] = [0, -SELECTED_DOT_OFFSET];

interface LeagueMarkerProps {
	marker: MarkerData;
	isSelected: boolean;
	/** Show a small dot instead of the pin, for a zoomed-out map. */
	isDot?: boolean;
}

/**
 * Builds up to two initials from a league name, for leagues without a logo.
 */
function getInitials(name: string): string {
	return name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((word) => word.charAt(0).toUpperCase())
		.join("");
}

/**
 * A dot in the league's brand colour. The white border and dark outline keep
 * it visible on light and dark maps, and the padding around it makes a target
 * of at least 24px.
 */
const LeagueDot: React.FC<Omit<LeagueMarkerProps, "isDot">> = ({
	marker,
	isSelected,
}) => (
	<div className="flex size-7 items-center justify-center">
		<div
			className={cn(
				"rounded-full border-2 border-white bg-(--brand-color)",
				"ring-1 ring-black/50",
				isSelected ? "size-5" : "size-3.5",
			)}
			style={{ "--brand-color": marker.brandColor } as React.CSSProperties}
		/>
	</div>
);

/**
 * LeagueMarker renders a branded map pin: the league logo inside a ring of its
 * brand colour, with a tail that points at the venue. The selected marker grows
 * and gains a soft halo in the same colour. On a zoomed-out map it is a dot.
 */
const LeagueMarker: React.FC<LeagueMarkerProps> = ({
	marker,
	isSelected,
	isDot = false,
}) =>
	isDot ? (
		<LeagueDot marker={marker} isSelected={isSelected} />
	) : (
		<div
			className={cn(
				"flex origin-bottom flex-col items-center drop-shadow-md",
				"transition-transform duration-150 ease-out",
				"motion-reduce:transition-none",
				isSelected ? "scale-125" : "hover:scale-110",
			)}
			style={{ "--brand-color": marker.brandColor } as React.CSSProperties}
		>
			<div
				className={cn(
					"flex size-9 items-center justify-center overflow-hidden rounded-full",
					"border-[3px] border-(--brand-color) bg-white",
					"transition-shadow duration-150 ease-out motion-reduce:transition-none",
					isSelected ? "ring-4 ring-(--brand-color)/35" : "",
				)}
			>
				{marker.logo ? (
					<img
						src={marker.logo}
						alt=""
						width="30"
						height="30"
						loading="lazy"
						decoding="async"
						draggable={false}
						className="size-full object-contain p-0.5"
					/>
				) : (
					<span
						aria-hidden="true"
						className={cn(
							"text-[11px] font-extrabold tracking-tight",
							"text-[color-mix(in_oklch,var(--brand-color)_70%,black)]",
						)}
					>
						{getInitials(marker.name)}
					</span>
				)}
			</div>
			<span
				aria-hidden="true"
				className={cn(
					"-mt-px h-0 w-0 border-x-[6px] border-t-8 border-x-transparent",
					"border-t-(--brand-color)",
				)}
			/>
		</div>
	);

export default LeagueMarker;
