import { MapPin } from "lucide-react";
import { useCallback, useState } from "react";
import { DistanceDialog } from "./DistanceDialog";

/** Opens the distance preferences. */
export function DistanceButton() {
	const [isOpen, setIsOpen] = useState(false);
	const close = useCallback(() => setIsOpen(false), []);

	return (
		<>
			<button
				type="button"
				aria-haspopup="dialog"
				className="btn btn-secondary w-full gap-1.5 py-1.5 sm:w-auto sm:shrink-0"
				onClick={() => setIsOpen(true)}
			>
				<MapPin aria-hidden="true" className="size-4" />
				Distance
			</button>
			{isOpen && <DistanceDialog onClose={close} />}
		</>
	);
}
