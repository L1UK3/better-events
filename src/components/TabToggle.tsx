import { Link } from "@tanstack/react-router";
import { cn } from "#/lib/utils";

interface TabToggleProps {
	/** Accessible name of the navigation landmark. */
	label: string;
	tabs: { to: string; label: string }[];
	activeTab: string;
}

export default function TabToggle({ label, tabs, activeTab }: TabToggleProps) {
	return (
		<nav
			aria-label={label}
			className="flex items-center justify-center gap-1.5 bg-bg-card p-1"
		>
			{tabs.map((tab) => (
				<Link
					to={tab.to}
					className={cn(
						"py-1.5 px-3.5 border-2 border-transparent rounded-md",
						"bg-transparent text-text-muted text-sm font-bold cursor-pointer",
						"transition-[background-color,border-color,color,transform]",
						"duration-150 ease-out no-underline inline-block",
						"hover:text-text-darker hover:bg-bg-card-hover",
						"hover:-translate-y-px hover:border-text-muted",
						tab.to === activeTab &&
							"bg-primary-solid! text-white! border-primary-hover!",
					)}
					key={tab.to}
				>
					{tab.label}
				</Link>
			))}
		</nav>
	);
}
