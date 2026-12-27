import { Link, type LinkProps } from "@tanstack/react-router";
import { cn } from "#/lib/utils";

export interface Tab {
	to: NonNullable<LinkProps["to"]>;
	label: string;
	/** Identifies the tab when several share a path. Defaults to `to`. */
	id?: string;
	/** Search params of the tab, for tabs that are views of one page. */
	search?: LinkProps["search"];
}

interface TabToggleProps {
	/** Accessible name of the navigation landmark. */
	label: string;
	tabs: Tab[];
	/** The `id` (or `to`) of the active tab. */
	activeTab: string;
}

/** Tabs that differ only in search params must match all of them. */
const EXACT_SEARCH = { exact: true, includeSearch: true };

export default function TabToggle({
	label: navLabel,
	tabs,
	activeTab,
}: TabToggleProps) {
	return (
		<nav
			aria-label={navLabel}
			className="flex items-center justify-center gap-1.5 bg-bg-card p-1"
		>
			{tabs.map(({ to, label, search, id = to }) => (
				<Link
					to={to}
					search={search}
					activeOptions={search ? EXACT_SEARCH : undefined}
					className={cn(
						"py-1.5 px-3.5 border-2 border-transparent rounded-md",
						"bg-transparent text-text-muted text-sm font-bold cursor-pointer",
						"transition-[background-color,border-color,color,transform]",
						"duration-150 ease-out no-underline inline-block",
						"hover:text-text-darker hover:bg-bg-card-hover",
						"hover:-translate-y-px hover:border-text-muted",
						id === activeTab &&
							"bg-primary-solid! text-white! border-primary-hover!",
					)}
					key={id}
				>
					{label}
				</Link>
			))}
		</nav>
	);
}
