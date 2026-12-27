import { cn } from "#/lib/utils";
import { CHOICE_LIFETIME_DAYS } from "../location";
import { declineLocation } from "../locationStore";
import { useLocationRequest } from "../useLocationRequest";

interface LocationConsentProps {
	/** Called once the visitor has declined. */
	onDecline?: () => void;
	className?: string;
}

/**
 * Explains what happens to the location, then asks. The wording describes what
 * `locationStore` does, so change them together. Both answers look the same on
 * purpose: consent has to be as easy to refuse as to give.
 */
export function LocationConsent({
	onDecline,
	className,
}: LocationConsentProps) {
	const { isPending, error, request } = useLocationRequest();

	return (
		<div className={cn("flex flex-col gap-3", className)}>
			<div className="flex max-w-prose flex-col gap-2 text-sm text-text-main">
				<p>
					We can hide events that are too far away. If you allow it, your
					browser will ask to share your location. We round it to about 1 km and
					save it on this device, along with any distances you choose.
				</p>
				<p>
					It is kept in your browser's local storage, which is similar to a
					cookie but is not sent to our server. Your browser works out the
					distances itself. We stop using your location after{" "}
					{CHOICE_LIFETIME_DAYS} days, and you can clear it at any time under
					Distance. If you say no, we save only that answer, so that we don't
					ask again for {CHOICE_LIFETIME_DAYS} days.
				</p>
			</div>
			<div className="grid grid-cols-2 gap-2.5 sm:flex">
				<button
					type="button"
					className="btn btn-secondary min-h-11 sm:min-w-40"
					disabled={isPending}
					onClick={request}
				>
					{isPending ? "Finding you…" : "Allow location"}
				</button>
				<button
					type="button"
					className="btn btn-secondary min-h-11 sm:min-w-40"
					onClick={() => {
						declineLocation();
						onDecline?.();
					}}
				>
					No thanks
				</button>
			</div>
			<p
				role="alert"
				className="text-sm font-semibold text-primary empty:hidden"
			>
				{error}
			</p>
		</div>
	);
}
