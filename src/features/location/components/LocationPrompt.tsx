import { useId } from "react";
import { cn } from "#/lib/utils";
import { useLocationState } from "../locationStore";
import { LocationConsent } from "./LocationConsent";

/**
 * Asks new visitors for their location. It sits in the page and doesn't block
 * it, and goes away once answered until that answer expires.
 */
export function LocationPrompt() {
	const titleId = useId();
	const location = useLocationState();
	if (!location || location.choice) return null;

	return (
		<section
			aria-labelledby={titleId}
			className={cn(
				"mb-4 flex flex-col gap-2 rounded-lg border-2 border-border-color",
				"bg-bg-card p-3.5",
			)}
		>
			<h2 id={titleId} className="text-base font-bold text-text-darker">
				See events near you?
			</h2>
			<LocationConsent />
		</section>
	);
}
