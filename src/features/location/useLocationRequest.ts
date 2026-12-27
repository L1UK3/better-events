import { useState } from "react";
import { type LocationResult, requestLocation } from "./locationStore";

const MESSAGES: Partial<Record<LocationResult, string>> = {
	denied:
		"Your browser is blocking location for this site. Allow it in your browser's site settings, then try again.",
	unavailable: "We couldn't find your location. Please try again.",
};

/** Runs a location request, tracking its progress and any error to show. */
export function useLocationRequest() {
	const [isPending, setIsPending] = useState(false);
	const [error, setError] = useState<string>();

	const request = async (): Promise<LocationResult> => {
		setIsPending(true);
		setError(undefined);
		const result = await requestLocation();
		setIsPending(false);
		setError(MESSAGES[result]);
		return result;
	};

	return { isPending, error, request };
}
