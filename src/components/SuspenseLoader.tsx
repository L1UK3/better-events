import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "#/lib/reduced-motion";
import { cn } from "#/lib/utils";
import { preloadedMarkerScene } from "./markerScenePreload";

/**
 * SuspenseLoader is the page-level loader. The CSS spinner shows at once and
 * gives way to the 3D marker only if that is already loaded, or finishes
 * loading while the page still is. Without WebGL, or with reduced motion, the
 * spinner stays. Parts of a page use the lighter SectionLoader.
 */
export function SuspenseLoader() {
	const sceneRef = useRef<HTMLDivElement>(null);
	const [showsMarker, setShowsMarker] = useState(false);

	useEffect(() => {
		if (prefersReducedMotion()) return;

		let cancelled = false;
		let unmount: (() => void) | undefined;
		preloadedMarkerScene()?.then((scene) => {
			if (cancelled || !scene || !sceneRef.current) return;
			try {
				unmount = scene.mountMarkerScene(sceneRef.current, {
					onShow: () => setShowsMarker(true),
					onLost: () => setShowsMarker(false),
				});
			} catch {
				// No WebGL: keep the CSS spinner.
			}
		});

		return () => {
			cancelled = true;
			unmount?.();
		};
	}, []);

	return (
		<div
			role="status"
			className={cn(
				"flex flex-col items-center justify-center min-h-62.5 w-full",
				"animate-[fadeIn_0.4s_ease-out]",
			)}
		>
			<div aria-hidden="true" className="relative size-20">
				<div
					ref={sceneRef}
					className={cn("absolute inset-0", !showsMarker && "invisible")}
				/>
				{!showsMarker && (
					<div className="absolute inset-2">
						<div
							className={cn(
								"absolute inset-0 rounded-full",
								"bg-[radial-gradient(circle,rgba(100,108,255,0.2)_0%,transparent_70%)]",
								"animate-[pulse_2s_infinite_ease-in-out]",
							)}
						/>
						<div
							className={cn(
								"box-border size-full border-4 border-border-color border-t-primary",
								"rounded-full animate-spin",
							)}
						/>
					</div>
				)}
			</div>
			<div
				className={cn(
					"mt-5 font-sans text-[0.95rem] font-medium text-text-muted",
					"tracking-wider",
				)}
			>
				Loading…
			</div>
		</div>
	);
}
