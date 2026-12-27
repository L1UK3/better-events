import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import TabToggle, { type Tab } from "#/components/TabToggle";
import Leaderboard from "#/features/leaderboard/components/Leaderboard";
import { RankingsMessage } from "#/features/rankings/components/RankingsMessage";
import {
	getNationalRankings,
	getRankings,
} from "#/features/rankings/rankings.functions";
import { currentSeason } from "#/features/rankings/season";
import {
	nationalSeasons,
	parseRankingsView,
	type RankingsView,
} from "#/features/rankings/view";
import { optionalString } from "#/lib/search";
import { PAGE_TITLES, pageMeta } from "#/lib/seo";
import { cn } from "#/lib/utils";

const NATIONAL_SOURCE_URL = "https://playsouthwales.uk";

const TABS: (Tab & { id: RankingsView })[] = [
	{
		id: "uk",
		to: "/rankings",
		label: "UK Rankings",
		search: (prev) => ({ ...prev, view: undefined }),
	},
	{
		id: "national",
		to: "/rankings",
		label: "National Rankings",
		search: (prev) => ({ ...prev, view: "national" }),
	},
];

export const Route = createFileRoute("/rankings")({
	validateSearch: (search): { season?: string; view?: "national" } => ({
		season: optionalString(search.season),
		view: parseRankingsView(search.view),
	}),
	loaderDeps: ({ search }) => ({
		season: search.season ?? currentSeason(),
		view: search.view,
	}),
	loader: async ({ deps: { season, view } }) => {
		if (view !== "national") {
			return {
				status: "ok" as const,
				...(await getRankings({ data: { season } })),
			};
		}
		const result = await getNationalRankings({ data: { season } });
		return { ...result, seasons: nationalSeasons(result, season) };
	},
	head: () =>
		pageMeta(PAGE_TITLES.rankings, {
			path: "/rankings",
			description:
				"UK and Welsh National Rankings by official Championship Points for TCG and VGC players.",
		}),
	component: RankingsPage,
});

function RankingsPage() {
	const { season, view = "uk" } = Route.useLoaderDeps();
	const rankings = Route.useLoaderData();
	const navigate = Route.useNavigate();
	const router = useRouter();
	const isNational = view === "national";

	return (
		<div className="flex flex-col gap-2 sm:gap-4">
			<section
				className={cn(
					"relative flex min-h-0 w-full flex-1 animate-swipe-up flex-col",
					"rounded-lg border border-border-color bg-bg-card shadow-main",
					"lg:h-[min(800px,calc(100dvh-102px))] lg:flex-none",
				)}
			>
				<div
					className={cn(
						"flex shrink-0 flex-col gap-4 border-b border-border-color p-4",
						"sm:gap-6 sm:p-8",
					)}
				>
					<h1
						className={cn(
							"flex items-center gap-2 text-xl font-bold tracking-[-0.02em]",
							"text-text-main sm:text-lg",
						)}
					>
						<Trophy aria-hidden="true" className="size-5 text-amber-500" />
						{isNational ? "Welsh National Rankings" : "UK Rankings"}
					</h1>
					<div className="flex">
						<TabToggle label="Leaderboards" tabs={TABS} activeTab={view} />
					</div>
					<div className="flex flex-wrap items-center gap-3">
						<label
							className={cn(
								"text-xs font-extrabold uppercase tracking-wider",
								"text-text-muted",
							)}
							htmlFor="season-select"
						>
							Season
						</label>
						<select
							id="season-select"
							value={season}
							onChange={(event) =>
								navigate({
									search: (prev) => ({ ...prev, season: event.target.value }),
								})
							}
							className={cn(
								"rounded-md border border-control-border bg-bg-card px-3 py-2",
								"text-sm font-bold text-text-main shadow-xs",
								"transition-[border-color,box-shadow] duration-150",
								"focus:border-secondary focus:ring-2 focus:ring-secondary/20",
							)}
						>
							{rankings.seasons.map((option) => (
								<option key={option} value={option}>
									{option}
								</option>
							))}
						</select>
					</div>
				</div>
				{isNational && rankings.status === "ok" ? (
					<p className="shrink-0 border-b border-border-color px-4 py-2 text-xs text-text-muted sm:px-8">
						Welsh players only. Shows the top 20 published by{" "}
						<a
							href={NATIONAL_SOURCE_URL}
							className="font-bold text-secondary underline"
						>
							playsouthwales.uk
						</a>
						, not every ranked player.
					</p>
				) : null}
				{rankings.status === "ok" ? (
					<Leaderboard players={rankings.players} />
				) : null}
				{rankings.status === "no-season" ? (
					<RankingsMessage title={`No National Rankings for ${season}`}>
						<p className="text-sm text-text-muted">
							Choose another season to see its rankings.
						</p>
					</RankingsMessage>
				) : null}
				{rankings.status === "error" ? (
					<RankingsMessage title="National Rankings unavailable">
						<p className="text-sm text-text-muted">
							We couldn&apos;t load the National Rankings from
							playsouthwales.uk. Please try again later.
						</p>
						<button
							type="button"
							className="btn btn-secondary mt-2 min-h-11"
							onClick={() => router.invalidate()}
						>
							Try again
						</button>
					</RankingsMessage>
				) : null}
			</section>
		</div>
	);
}
