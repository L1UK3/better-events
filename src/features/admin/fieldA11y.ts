/** Id of the element holding a field's error text. */
export const fieldErrorId = (id: string) => `${id}-error`;

/** ARIA attributes tying a control to its error message, when it has one. */
export function controlAriaProps(id: string, error: string | undefined) {
	if (!error) return {};
	return {
		"aria-invalid": true as const,
		"aria-describedby": fieldErrorId(id),
	};
}

export interface FieldRule {
	/** Human name used in the error message. */
	label: string;
	required?: boolean;
	/** Optional value must be an http(s) URL when present. */
	url?: boolean;
}

function isWebUrl(value: string) {
	try {
		const { protocol } = new URL(value);
		return protocol === "http:" || protocol === "https:";
	} catch {
		return false;
	}
}

/** Checks string draft values against rules; returns an error per failing key. */
export function validateFields<K extends string>(
	draft: Record<K, string>,
	rules: Record<K, FieldRule>,
): Partial<Record<K, string>> {
	const errors: Partial<Record<K, string>> = {};
	for (const key of Object.keys(rules) as K[]) {
		const rule = rules[key];
		const value = draft[key].trim();
		if (!value) {
			if (rule.required) errors[key] = `${rule.label} is required.`;
		} else if (rule.url && !isWebUrl(value)) {
			errors[key] =
				`${rule.label} must be a web address starting with http:// or https://.`;
		}
	}
	return errors;
}
