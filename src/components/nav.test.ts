import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dark } from "@clerk/themes";
import { getClerkSignInAppearance } from "./nav";

describe("getClerkSignInAppearance", () => {
	it("uses the dark base theme in dark mode", () => {
		assert.equal(getClerkSignInAppearance(true).baseTheme, dark);
	});

	it("uses the default base theme in light mode", () => {
		assert.equal(getClerkSignInAppearance(false).baseTheme, undefined);
	});

	it("hides the sign-up footer in both themes", () => {
		for (const darkMode of [true, false]) {
			assert.deepEqual(
				getClerkSignInAppearance(darkMode).elements.footerAction,
				{ display: "none" },
			);
		}
	});
});
