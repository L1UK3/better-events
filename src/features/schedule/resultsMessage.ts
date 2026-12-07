/** Spoken summary of the events shown, announced when filters change. */
export function resultsMessage(count: number, monthLabel: string): string {
	if (count === 0) return `No events in ${monthLabel}.`;
	return `${count} ${count === 1 ? "event" : "events"} in ${monthLabel}.`;
}
