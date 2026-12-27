/** Reads a coordinate form field; an empty field is no value. */
export function parseCoordinate(text: string): number | undefined {
	return text.trim() === "" ? undefined : Number(text);
}

/** Throws a message for the admin unless both are valid or both are absent. */
export function checkCoordinates(
	latitude: number | undefined,
	longitude: number | undefined,
): void {
	if ((latitude === undefined) !== (longitude === undefined)) {
		throw new Error("Enter both a latitude and a longitude, or neither");
	}
	// Written so that NaN fails too.
	if (latitude !== undefined && !(Math.abs(latitude) <= 90)) {
		throw new Error("Latitude must be a number from -90 to 90");
	}
	if (longitude !== undefined && !(Math.abs(longitude) <= 180)) {
		throw new Error("Longitude must be a number from -180 to 180");
	}
}
