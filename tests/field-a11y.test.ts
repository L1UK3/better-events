import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	controlAriaProps,
	fieldErrorId,
	validateFields,
} from "#/features/admin/fieldA11y";

const URL_ERROR =
	"Registration Link must be a web address starting with http:// or https://.";

describe("controlAriaProps", () => {
	it("adds nothing while the field is valid", () => {
		assert.deepEqual(controlAriaProps("eventName", undefined), {});
	});

	it("marks the control invalid and points it at its error text", () => {
		assert.deepEqual(
			controlAriaProps("eventName", "Event Title is required."),
			{
				"aria-invalid": true,
				"aria-describedby": fieldErrorId("eventName"),
			},
		);
	});

	it("gives each field its own error id", () => {
		assert.notEqual(fieldErrorId("a"), fieldErrorId("b"));
	});
});

describe("validateFields", () => {
	const rules = {
		name: { label: "Event Title", required: true },
		link: { label: "Registration Link", url: true },
	};

	it("returns no errors for a valid draft", () => {
		assert.deepEqual(
			validateFields({ name: "Locals", link: "https://example.com/x" }, rules),
			{},
		);
	});

	it("flags blank and whitespace-only required fields", () => {
		assert.deepEqual(validateFields({ name: "   ", link: "" }, rules), {
			name: "Event Title is required.",
		});
	});

	it("allows an empty optional url but rejects a malformed one", () => {
		assert.deepEqual(validateFields({ name: "x", link: "" }, rules), {});
		assert.deepEqual(
			validateFields({ name: "x", link: "example.com" }, rules),
			{
				link: URL_ERROR,
			},
		);
		assert.deepEqual(
			validateFields({ name: "x", link: "javascript:alert(1)" }, rules),
			{ link: URL_ERROR },
		);
	});
});
