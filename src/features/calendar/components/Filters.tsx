import type React from "react";

import type { EventFilters } from "#/lib/events";
import type { EventTypeMap, League } from "#/types/domain";
import { FilterListbox } from "./FilterListbox";

/**
 * Properties for the Filters component, enabling users to refine the list of displayed events.

 * @property leagues - Array of available leagues to filter by.
 * @property types - Mapping of event types to their associated games for selection.
 * @property filters - The current state of active filter selections.
 * @property onFilterChange - Callback given the filter that changed and its new selection.
 * @property onClear - Callback function to reset all active filters to their default state.
 * @property children - Extra controls shown beside the clear button.
 */
export interface FiltersProps {
	leagues: League[];
	types: EventTypeMap;
	filters: EventFilters;
	onFilterChange: (changed: EventFilters) => void;
	onClear: () => void;
	children?: React.ReactNode;
}

const GAMES = ["TCG", "VGC", "GO"];

/**
 * Filters component provides dropdown menus to filter events by any number of leagues, event types and games.
 * @param props - The properties passed to the component including leagues, types, current filters, and change handlers.
 * @returns JSX.Element
 */
const Filters: React.FC<FiltersProps> = ({
	leagues,
	types,
	filters,
	onFilterChange,
	onClear,
	children,
}) => {
	return (
		<div
			className="grid grid-cols-2 sm:flex sm:flex-row gap-2.5 w-full"
			id="view-filters"
		>
			<FilterListbox
				id="league-filter"
				label="Filter by League"
				noun="Leagues"
				className="col-span-2 sm:min-w-37.5"
				selected={filters.leagues ?? []}
				options={leagues.map((l) => ({ value: l.leagueId, label: l.name }))}
				onChange={(leagues) => onFilterChange({ leagues })}
			/>
			<FilterListbox
				id="type-filter"
				label="Filter by Event Type"
				noun="Event Types"
				listClassName="min-w-52"
				className="sm:min-w-37.5"
				selected={filters.eventTypes ?? []}
				options={Object.keys(types).map((eventType) => ({
					value: eventType,
					label: types[eventType]
						? `[${types[eventType]}] ${eventType}`
						: eventType,
				}))}
				onChange={(eventTypes) => onFilterChange({ eventTypes })}
			/>
			<FilterListbox
				id="game-filter"
				label="Filter by Game"
				noun="Games"
				className="sm:min-w-27.5"
				selected={filters.games ?? []}
				options={GAMES.map((game) => ({ value: game, label: game }))}
				onChange={(games) => onFilterChange({ games })}
			/>

			{children}
			<button
				type="button"
				className="btn btn-primary py-1.5 w-full sm:w-auto sm:shrink-0 sm:min-w-20"
				onClick={onClear}
			>
				Clear
			</button>
		</div>
	);
};

export default Filters;
