import { X } from "lucide-react";
import { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useModalFocus } from "#/lib/focus-trap";
import { cn } from "#/lib/utils";
import { DISTANCE_GROUPS, type DistanceLimits } from "../distances";
import { choiceExpiry, type LocationChoice } from "../location";
import {
	declineLocation,
	resetLimits,
	setLimits,
	useLocationState,
} from "../locationStore";
import { useLocationRequest } from "../useLocationRequest";
import { DistanceSlider } from "./DistanceSlider";
import { LocationConsent } from "./LocationConsent";

const formatExpiry = (choice: LocationChoice) =>
	new Date(choiceExpiry(choice)).toLocaleDateString("en-GB", {
		day: "numeric",
		month: "long",
	});

function DistanceSettings({
	choice,
	limits,
}: {
	choice: LocationChoice;
	limits: DistanceLimits;
}) {
	const { isPending, error, request } = useLocationRequest();

	return (
		<div className="flex flex-col gap-5">
			<p className="text-sm text-text-muted">
				Only events within these distances are shown, measured in a straight
				line. Events at venues we can't place are always shown.
			</p>
			<div className="flex flex-col gap-2">
				{DISTANCE_GROUPS.map(({ id, label }) => (
					<DistanceSlider
						key={id}
						label={label}
						limit={limits[id]}
						onChange={(limit) => setLimits({ ...limits, [id]: limit })}
					/>
				))}
			</div>
			<button
				type="button"
				className="btn btn-secondary min-h-11"
				onClick={resetLimits}
			>
				Reset to defaults
			</button>
			<div className="flex flex-col gap-3 border-t border-border-color pt-4">
				<h3 className="text-sm font-bold text-text-darker">Your location</h3>
				<p className="text-sm text-text-muted">
					Saved only on this device, rounded to about 1 km, and used until{" "}
					{formatExpiry(choice)}. Clearing it also deletes your distances.
				</p>
				<div className="grid grid-cols-2 gap-2.5">
					<button
						type="button"
						className="btn btn-secondary min-h-11"
						disabled={isPending}
						onClick={request}
					>
						{isPending ? "Finding you…" : "Update location"}
					</button>
					<button
						type="button"
						className="btn btn-secondary min-h-11"
						onClick={declineLocation}
					>
						Clear location
					</button>
				</div>
				<p
					role="alert"
					className="text-sm font-semibold text-primary empty:hidden"
				>
					{error}
				</p>
			</div>
		</div>
	);
}

/**
 * Distance preferences: a modal on desktop and a bottom sheet on mobile.
 * Without a location there is nothing to measure from, so it asks for one.
 */
export function DistanceDialog({ onClose }: { onClose: () => void }) {
	const titleId = useId();
	const dialogRef = useRef<HTMLDivElement>(null);
	const location = useLocationState();
	useModalFocus(dialogRef, onClose);

	return createPortal(
		<div
			className={cn(
				"fixed inset-0 z-1000 flex items-end justify-center",
				"bg-[rgba(17,24,39,0.6)] sm:items-center sm:p-6",
			)}
		>
			<button
				type="button"
				aria-hidden="true"
				tabIndex={-1}
				className="absolute inset-0 cursor-default"
				onClick={onClose}
			/>
			<div
				ref={dialogRef}
				role="dialog"
				aria-modal="true"
				aria-labelledby={titleId}
				tabIndex={-1}
				className={cn(
					"relative flex max-h-[85dvh] w-full flex-col rounded-t-2xl border",
					"border-border-color bg-bg-card shadow-main outline-none",
					"animate-sheet-up sm:max-w-md sm:animate-none sm:rounded-lg",
				)}
			>
				<header
					className={cn(
						"flex items-center justify-between gap-3 border-b",
						"border-border-color px-4 py-3",
					)}
				>
					<h2 id={titleId} className="text-base font-bold text-text-darker">
						Distance
					</h2>
					<button
						type="button"
						aria-label="Close Distance"
						className={cn(
							"inline-flex size-11 cursor-pointer items-center justify-center",
							"rounded-full text-text-main transition-colors duration-150",
							"hover:bg-bg-card-hover",
						)}
						onClick={onClose}
					>
						<X aria-hidden="true" className="size-4" />
					</button>
				</header>
				<div className="min-h-0 overflow-y-auto overscroll-contain p-4">
					{location?.choice?.status === "granted" ? (
						<DistanceSettings
							choice={location.choice}
							limits={location.limits}
						/>
					) : (
						<LocationConsent onDecline={onClose} />
					)}
				</div>
			</div>
		</div>,
		document.body,
	);
}
