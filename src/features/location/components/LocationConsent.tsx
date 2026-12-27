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
			<div className="flex max-w-prose flex-col gap-1.5 text-sm text-text-muted">
				<p>
					Hide events that are too far away. We round your location to about 1
					km, save it only on this device and never send it to our server.
				</p>
				<details>
					<summary className="min-h-6 cursor-pointer text-xs font-bold text-secondary">
						How we store it
					</summary>
					<p className="mt-1 text-xs">
						If you allow it, your browser will ask to share your location. We
						keep it, and any distances you choose, in your browser's local
						storage, which is similar to a cookie. Your browser works out the
						distances itself. We stop using your location after{" "}
						{CHOICE_LIFETIME_DAYS} days, and you can clear it at any time under
						Distance. If you say no, we save only that answer, so that we don't
						ask again for {CHOICE_LIFETIME_DAYS} days.
					</p>
				</details>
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
