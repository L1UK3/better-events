import {
	Label,
	Listbox,
	ListboxButton,
	ListboxOption,
	ListboxOptions,
} from "@headlessui/react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "#/lib/utils";

interface FilterListboxProps<T extends string | number> {
	id: string;
	/** Accessible name, read before the current selection. */
	label: string;
	/** Plural noun for the options, as in "All Leagues" and "2 Leagues". */
	noun: string;
	selected: T[];
	options: { value: T; label: string }[];
	onChange: (selected: T[]) => void;
	className?: string;
	/** Extra classes for the open list, such as a minimum width. */
	listClassName?: string;
}

/** Drop-down filter that takes any number of options; none selected means all. */
export function FilterListbox<T extends string | number>({
	id,
	label,
	noun,
	selected,
	options,
	onChange,
	className,
	listClassName,
}: FilterListboxProps<T>) {
	const [only] = selected;
	const summary =
		selected.length === 0
			? `All ${noun}`
			: selected.length === 1
				? (options.find((option) => option.value === only)?.label ?? only)
				: `${selected.length} ${noun}`;

	return (
		<Listbox
			as="div"
			className={cn("w-full min-w-0 sm:flex-1", className)}
			multiple
			value={selected}
			onChange={onChange}
		>
			<Label className="sr-only">{label}</Label>
			<ListboxButton
				id={id}
				className={cn(
					"flex w-full items-center justify-between gap-2 py-1.5 px-2.5",
					"rounded-md border bg-bg-card text-left text-xs text-text-main",
					"sm:text-sm cursor-pointer",
					"transition-[background-color,border-color] duration-150 ease-out",
					"hover:bg-bg-card-hover",
					selected.length > 0
						? "border-secondary font-semibold"
						: "border-control-border",
				)}
			>
				<span className="truncate">{summary}</span>
				<ChevronDown
					aria-hidden="true"
					className="size-4 shrink-0 text-text-muted"
				/>
			</ListboxButton>
			<ListboxOptions
				modal={false}
				anchor={{ to: "bottom start", gap: 4, padding: 8 }}
				className={cn(
					"z-110 w-(--button-width) rounded-md border",
					"border-control-border bg-bg-card p-1 text-sm text-text-main",
					"shadow-main outline-none [--anchor-max-height:20rem]",
					listClassName,
				)}
			>
				{options.map((option) => (
					<ListboxOption
						key={option.value}
						value={option.value}
						className={cn(
							"group flex min-h-10 cursor-pointer items-center gap-2.5",
							"rounded-sm px-2 py-1.5 select-none data-focus:bg-bg-card-hover",
							"data-focus:outline-2 data-focus:-outline-offset-2",
							"data-focus:outline-focus data-selected:font-semibold",
						)}
					>
						<span
							aria-hidden="true"
							className={cn(
								"flex size-4 shrink-0 items-center justify-center rounded-sm",
								"border border-control-border text-white",
								"group-data-selected:border-primary-solid",
								"group-data-selected:bg-primary-solid",
							)}
						>
							<Check className="size-3 opacity-0 group-data-selected:opacity-100" />
						</span>
						<span className="min-w-0 wrap-break-word">{option.label}</span>
					</ListboxOption>
				))}
			</ListboxOptions>
		</Listbox>
	);
}
