import type { ReactNode } from "react";

interface RankingsMessageProps {
	title: string;
	children: ReactNode;
}

/** Shown in place of a leaderboard that has nothing to rank. */
export function RankingsMessage({ title, children }: RankingsMessageProps) {
	return (
		<div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-12 text-center">
			<h2 className="text-base font-bold text-text-darker">{title}</h2>
			{children}
		</div>
	);
}
