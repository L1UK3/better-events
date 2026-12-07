import assert from "node:assert/strict";
import { test } from "node:test";
import { CLERK_SIGN_IN_APPEARANCE } from "../src/components/nav.ts";

test("sign-in appearance binds Clerk variables to the theme tokens", () => {
	const { variables } = CLERK_SIGN_IN_APPEARANCE;
	assert.equal(variables.colorPrimary, "var(--color-primary)");
	assert.equal(variables.colorBackground, "var(--color-bg-card)");
	assert.equal(variables.colorText, "var(--color-text-main)");
	assert.equal(variables.colorTextSecondary, "var(--color-text-muted)");
	assert.equal(variables.colorInputBackground, "var(--color-bg-main)");
	assert.equal(variables.colorInputText, "var(--color-text-main)");
	assert.equal(variables.fontFamily, "var(--font-sans)");
});

test("sign-in appearance keeps the sign-up footer hidden", () => {
	assert.equal(CLERK_SIGN_IN_APPEARANCE.elements.footerAction.display, "none");
});
