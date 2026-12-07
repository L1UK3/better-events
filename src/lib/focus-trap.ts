import { type RefObject, useEffect } from "react";

const FOCUSABLE_SELECTOR = [
	"a[href]",
	"button:not([disabled])",
	"input:not([disabled]):not([type='hidden'])",
	"select:not([disabled])",
	"textarea:not([disabled])",
	"[tabindex]:not([tabindex='-1'])",
].join(",");

/**
 * Where Tab should send focus to keep it inside an overlay, or null when the
 * browser's own Tab order is already fine. Wraps at either end and pulls
 * focus back in when it has strayed outside the controls.
 */
export function getTabWrapTarget<T>(
	items: readonly T[],
	active: T | null,
	shift: boolean,
): T | null {
	if (items.length === 0) return null;
	const first = items[0];
	const last = items[items.length - 1];
	const index = active === null ? -1 : items.indexOf(active);
	if (index === -1) return shift ? last : first;
	if (shift && active === first) return last;
	if (!shift && active === last) return first;
	return null;
}

function getFocusable(container: HTMLElement): HTMLElement[] {
	return Array.from(
		container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
	).filter((el) => el.getClientRects().length > 0);
}

/**
 * Makes `containerRef` behave as a modal dialog: focus moves into it on open,
 * Tab stays inside, Escape calls `onClose`, everything else on the page is
 * marked inert, and focus returns to the opener on close. The container needs
 * `tabIndex={-1}` so it can take initial focus.
 */
export function useModalFocus(
	containerRef: RefObject<HTMLElement | null>,
	onClose: () => void,
): void {
	useEffect(() => {
		const container = containerRef.current;
		if (!container) return;

		const opener =
			document.activeElement instanceof HTMLElement
				? document.activeElement
				: null;
		container.focus({ preventScroll: true });

		// Hide the rest of the page from keyboard and assistive tech. The
		// overlay may sit in a portal, so walk up to its top-level body child.
		const root = container.closest("body > *");
		const inerted = Array.from(document.body.children).filter(
			(el): el is HTMLElement =>
				el instanceof HTMLElement &&
				el !== root &&
				!el.inert &&
				el.tagName !== "SCRIPT",
		);
		for (const el of inerted) el.inert = true;

		return () => {
			for (const el of inerted) el.inert = false;
			if (opener?.isConnected) opener.focus({ preventScroll: true });
		};
	}, [containerRef]);

	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				e.preventDefault();
				onClose();
				return;
			}
			if (e.key !== "Tab") return;
			const container = containerRef.current;
			if (!container) return;
			const items = getFocusable(container);
			const active =
				document.activeElement instanceof HTMLElement &&
				container.contains(document.activeElement)
					? document.activeElement
					: null;
			const target = getTabWrapTarget(items, active, e.shiftKey);
			if (target) {
				e.preventDefault();
				target.focus();
			} else if (items.length === 0) {
				e.preventDefault();
			}
		};
		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [containerRef, onClose]);
}
