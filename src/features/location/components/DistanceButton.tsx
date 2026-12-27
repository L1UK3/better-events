import { MapPin } from "lucide-react";
import { useCallback, useState } from "react";
import { cn } from "#/lib/utils";
import { useLocationState } from "../locationStore";
import { DistanceDialog } from "./DistanceDialog";

/** Opens the distance preferences. Outlined while distances hide events. */
export function DistanceButton() {
	const [isOpen, setIsOpen] = useState(false);
	const isOn = useLocationState()?.choice?.status === "granted";
	const close = useCallback(() => setIsOpen(false), []);

	return (
		<>
			<button
				type="button"
				aria-haspopup="dialog"
				className={cn(
					"btn btn-secondary w-full gap-1.5 py-1.5 sm:w-auto sm:shrink-0",
					isOn && "border-secondary",
				)}
				onClick={() => setIsOpen(true)}
			>
				<MapPin aria-hidden="true" className="size-4" />
				Distance
				{isOn && <span className="sr-only"> filter on</span>}
			</button>
			{isOpen && <DistanceDialog onClose={close} />}
		</>
	);
}
