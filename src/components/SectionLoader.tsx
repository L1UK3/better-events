import { cn } from "#/lib/utils";

/**
 * SectionLoader is the light loader for one part of a page, such as a panel,
 * card or nested Suspense boundary. It fills its container and uses only CSS,
 * so several can show at once. Pages use SuspenseLoader instead.
 *
 * With reduced motion it is a still ring, and `label` still says what loads.
 */
export function SectionLoader({ label = "Loading…" }: { label?: string }) {
	return (
		<div
			role="status"
			className="flex size-full items-center justify-center gap-2 p-2"
		>
			<span
				aria-hidden="true"
				className={cn(
					"size-5 shrink-0 animate-spin rounded-full border-2 border-border-color",
					"border-t-primary motion-reduce:animate-none",
				)}
			/>
			<span className="text-xs text-text-muted">{label}</span>
		</div>
	);
}
