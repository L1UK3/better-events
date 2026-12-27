import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { List } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { SectionLoader } from "#/components/SectionLoader";
import LeagueSelector from "#/features/league-selector/components/LeagueSelector";
import { getLeagues } from "#/features/leagues/leagues.functions";
import LeagueMap from "#/features/map/components/LeagueMap";
import LeagueSheet from "#/features/map/components/LeagueSheet";
import MapSheet from "#/features/map/components/MapSheet";
import VenueEvents from "#/features/map/components/VenueEvents";
import VenueList from "#/features/map/components/VenueList";
import {
	type EventVenue,
	findVenue,
	groupEventsByVenue,
	venueTitle,
} from "#/features/map/helper/venues";
import useIsMobileMap from "#/features/map/hooks/useIsMobileMap";
import { getSeriesEvents } from "#/features/map/map.functions";
import { createLeagueMap } from "#/lib/events";
import { prefersReducedMotion } from "#/lib/reduced-motion";
import { optionalId } from "#/lib/search";
import { PAGE_TITLES, pageMeta } from "#/lib/seo";
import { cn } from "#/lib/utils";

/**
 * Share of the map's height to show a selected league above the centre on
 * mobile. It places the marker in the visible area above the league sheet.
 */
const SHEET_FOCUS_SHARE = 0.3;

export const Route = createFileRoute("/leagues")({
	validateSearch: (search): { league?: number; event?: number } => ({
		league: optionalId(search.league),
		event: optionalId(search.event),
	}),
	loader: async () => {
		const [leagues, seriesEvents] = await Promise.all([
			getLeagues(),
			getSeriesEvents(),
		]);
		return { leagues, seriesEvents };
	},
	head: () =>
		pageMeta(PAGE_TITLES.leagues, {
			path: "/leagues",
			description:
				"Find local TCG, VGC and GO leagues and stores across the UK.",
		}),
	component: LeaguesPage,
});

/**
 * On desktop the lists sit beside the map, and a marker opens an info
 * box. Below `lg` the map fills the screen: a marker opens a bottom sheet with
 * the league's details and next events, and a button opens the list as a sheet.
 */
function LeaguesPage() {
	const { leagues: allLeagues, seriesEvents } = Route.useLoaderData();
	const { league: searchLeagueId, event: selectedEventId } = Route.useSearch();
	const navigate = Route.useNavigate();
	const isMobile = useIsMobileMap();
	const [isListOpen, setIsListOpen] = useState(false);
	const [mapHeight, setMapHeight] = useState(0);
	const mapAreaRef = useRef<HTMLDivElement>(null);

	const leagues = useMemo(
		() => allLeagues.filter((league) => !league.isChampionshipSeries),
		[allLeagues],
	);
	const leagueMap = useMemo(() => createLeagueMap(leagues), [leagues]);

	const venues = useMemo(
		() => groupEventsByVenue(seriesEvents),
		[seriesEvents],
	);
	const selectedVenue = useMemo(
		() => findVenue(venues, selectedEventId),
		[venues, selectedEventId],
	);

	// One selection at a time, even if the URL names both.
	const selectedLeagueId = selectedVenue ? undefined : searchLeagueId;
	const selectedLeague =
		leagues.find((league) => league.leagueId === selectedLeagueId) ?? null;

	// Track the mobile map's height, so the focus offset fits any screen.
	useEffect(() => {
		const mapArea = mapAreaRef.current;
		if (!isMobile || !mapArea) return;

		const observer = new ResizeObserver(([entry]) => {
			setMapHeight(entry.contentRect.height);
		});
		observer.observe(mapArea);
		return () => observer.disconnect();
	}, [isMobile]);

	const selectLeague = (id: number | null) => {
		navigate({
			search: { league: id ?? undefined },
			replace: true,
		});
		if (id !== null) {
			document.getElementById(`league-card-${id}`)?.scrollIntoView({
				behavior: prefersReducedMotion() ? "auto" : "smooth",
				block: "nearest",
			});
		}
	};

	const selectVenue = (venue: EventVenue) => {
		setIsListOpen(false);
		// These are stored rows, whose ids are always numbers.
		navigate({ search: { event: Number(venue.events[0].id) }, replace: true });
	};

	const selectFromList = (id: number | null) => {
		setIsListOpen(false);
		selectLeague(id);
	};

	const venueList = (
		<VenueList
			venues={venues}
			selectedVenueId={selectedVenue?.id ?? null}
			onVenueSelect={selectVenue}
		/>
	);

	const emptyMessage = (
		<p className="px-5 py-15 text-center text-base font-medium text-text-muted">
			No leagues found.
		</p>
	);

	return (
		<div
			className={cn(
				// Below lg the page cancels main's padding and grows into the space the
				// header and nav bar leave, whatever height the header has.
				"-mx-4 -mt-4 -mb-4 flex min-h-90 flex-1 flex-col animate-swipe-up",
				"overflow-hidden bg-bg-card",
				"lg:m-0 lg:grid lg:h-[calc(100dvh-8rem)] lg:min-h-150 lg:flex-none",
				"lg:grid-cols-[minmax(340px,400px)_1fr] lg:rounded-md lg:border",
				"lg:border-border-color",
			)}
		>
			<h1 className="sr-only">{PAGE_TITLES.leagues}</h1>

			<div
				className={cn(
					"hidden min-h-0 flex-col gap-3.5 overflow-y-auto p-4 delay-75",
					"animate-swipe-up lg:flex lg:h-full lg:border-r-2",
					"lg:border-border-color",
				)}
			>
				<h2 className="sr-only">Leagues</h2>
				{/* Mobile shows this list in a sheet instead. Rendering both would
				    duplicate the league-card ids. */}
				{isMobile ? null : leagues.length === 0 ? (
					emptyMessage
				) : (
					<LeagueSelector
						leagues={leagues}
						selectedLeagueId={selectedLeagueId ?? null}
						setSelectedLeagueId={selectLeague}
						columns={1}
						showInfo
					/>
				)}
				{!isMobile && venueList}
			</div>

			<div
				ref={mapAreaRef}
				className={cn(
					"relative min-h-0 flex-1 overflow-hidden bg-bg-main lg:h-full",
				)}
			>
				{/* Absolute so the map fills the area: the flex layout above gives
				    no definite height for an h-full child to resolve against. */}
				<div className="absolute inset-0">
					<ClientOnly fallback={<SectionLoader label="Loading map…" />}>
						<LeagueMap
							leagues={leagues}
							selectedLeagueId={selectedLeagueId ?? null}
							venues={venues}
							selectedVenue={selectedVenue}
							onLeagueSelect={selectLeague}
							onVenueSelect={selectVenue}
							showInfoWindow={!isMobile}
							focusOffsetY={
								isMobile ? Math.round(mapHeight * SHEET_FOCUS_SHARE) : 0
							}
						/>
					</ClientOnly>
				</div>

				<button
					type="button"
					onClick={() => setIsListOpen(true)}
					aria-expanded={isListOpen}
					className={cn(
						"absolute top-3 left-3 z-10 inline-flex items-center gap-1.5",
						"rounded-full border border-border-color bg-bg-card px-3.5 py-2",
						"text-sm font-bold text-text-main shadow-main cursor-pointer",
						"transition-colors duration-150 hover:bg-bg-card-hover",
						"focus-visible:outline-2 focus-visible:outline-offset-2",
						"focus-visible:outline-secondary lg:hidden",
					)}
				>
					<List aria-hidden="true" className="size-4" />
					Leagues
					<span className="font-semibold text-text-muted">
						{leagues.length}
					</span>
				</button>

				{isMobile &&
					(isListOpen ? (
						<MapSheet title="Leagues" onClose={() => setIsListOpen(false)}>
							{leagues.length === 0 ? (
								emptyMessage
							) : (
								<LeagueSelector
									leagues={leagues}
									selectedLeagueId={selectedLeagueId ?? null}
									setSelectedLeagueId={selectFromList}
									columns={1}
									showInfo={false}
								/>
							)}
							{venueList}
						</MapSheet>
					) : selectedVenue ? (
						<MapSheet
							key={selectedVenue.id}
							title={venueTitle(selectedVenue)}
							onClose={() => selectLeague(null)}
						>
							<div className="text-text-main">
								<VenueEvents venue={selectedVenue} />
							</div>
						</MapSheet>
					) : (
						selectedLeague && (
							<LeagueSheet
								key={selectedLeague.leagueId}
								league={selectedLeague}
								leagueMap={leagueMap}
								onClose={() => selectLeague(null)}
							/>
						)
					))}
			</div>
		</div>
	);
}
