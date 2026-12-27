import type React from "react";
import { EVENT_TYPE_NAMES } from "#/lib/event-type-names";
import { cn } from "#/lib/utils";
import type { ScheduleEvent } from "#/types/domain";
import type { EventSubmitInput } from "../admin.functions";
import { parseCoordinate } from "../coordinates";
import { FormDialog } from "./AdminDialog";
import { Field, Select, TextArea, TextInput, useFormDraft } from "./FormField";

interface EventFormModalProps {
	onClose: () => void;
	onSubmit: (data: Omit<EventSubmitInput, "id">) => void | Promise<void>;
	initialData?: ScheduleEvent | null;
	leagueId: number;
	/** When true, shows Championship Series event types (Worlds, Regionals, Special Events) */
	isChampionshipLeague?: boolean;
}

type Option = readonly [value: string, label: string];

const LEAGUE_FORMATS: Option[] = [
	["NON-PREMIER", "Non-Premier"],
	["CHALLENGE", "League Challenge"],
	["CUP", "League Cup"],
	["PRE-RELEASE", "Pre-release"],
];

const CHAMPIONSHIP_FORMATS: Option[] = [
	["REGIONAL", EVENT_TYPE_NAMES.REGIONAL],
	["WORLDS", EVENT_TYPE_NAMES.WORLDS],
	["SPECIAL", EVENT_TYPE_NAMES.SPECIAL],
	["INTERNATIONAL", EVENT_TYPE_NAMES.INTERNATIONAL],
];

const LEAGUE_GAMES: Option[] = [
	["TCG", "TCG (Trading Card Game)"],
	["VGC", "VGC (Video Game Championships)"],
	["GO", "GO"],
];

const CHAMPIONSHIP_GAMES: Option[] = [
	["ALL", "All Games (TCG, VGC, GO)"],
	...LEAGUE_GAMES,
];

/** Copy and choices that differ between local leagues and the Championship Series. */
const VARIANTS = {
	league: {
		formats: LEAGUE_FORMATS,
		games: LEAGUE_GAMES,
		defaultFormat: "NON-PREMIER",
		defaultGame: "TCG",
		createTitle: "Schedule New Event",
		editTitle: "Edit Event",
		createLabel: "Schedule Event",
		namePlaceholder: "e.g. Standard League Challenge",
		descriptionPlaceholder:
			"Describe tournament rounds, standard regulations, match rules, etc.",
		prizesPlaceholder:
			"e.g. Championship points, booster packs for participating",
	},
	championship: {
		formats: CHAMPIONSHIP_FORMATS,
		games: CHAMPIONSHIP_GAMES,
		defaultFormat: "REGIONAL",
		defaultGame: "ALL",
		createTitle: "Add Championship Event",
		editTitle: "Edit Championship Event",
		createLabel: "Add Event",
		namePlaceholder: "e.g. Regional Championship 2025",
		descriptionPlaceholder:
			"Describe the championship format, eligibility, rounds, etc.",
		prizesPlaceholder: "e.g. Championship points, travel awards, trophies",
	},
};

const RULES = {
	name: { label: "Event Title", required: true },
	date: { label: "Date", required: true },
	ticketLink: { label: "Registration Link", url: true },
};

const FIELD_IDS = {
	name: "eventName",
	date: "eventDate",
	ticketLink: "eventTicketLink",
};

function OptionList({ options }: { options: Option[] }) {
	return options.map(([value, label]) => (
		<option key={value} value={value}>
			{label}
		</option>
	));
}

const EventFormModal: React.FC<EventFormModalProps> = ({
	onClose,
	onSubmit,
	initialData,
	leagueId,
	isChampionshipLeague = false,
}) => {
	const variant = VARIANTS[isChampionshipLeague ? "championship" : "league"];
	const { draft, set, bind, errors, validate } = useFormDraft(() => ({
		name: initialData?.name ?? "",
		date: initialData?.date ? initialData.date.slice(0, 10) : "",
		startTime: initialData?.startTime ?? "",
		eventType: initialData?.eventType ?? variant.defaultFormat,
		game: initialData?.game ?? variant.defaultGame,
		entryFee: initialData?.entryFee ?? "",
		ticketLink: initialData?.ticketLink ?? "",
		description: initialData?.description ?? "",
		prizes: initialData?.prizes ?? "",
		venue: initialData?.venue ?? "",
		latitude: String(initialData?.latitude ?? ""),
		longitude: String(initialData?.longitude ?? ""),
		isRecurring: initialData?.isRecurring ?? false,
	}));

	const handleSubmit = () => {
		if (!validate(RULES, FIELD_IDS)) return;
		return onSubmit({
			...draft,
			venue: draft.venue.trim() || undefined,
			latitude: parseCoordinate(draft.latitude),
			longitude: parseCoordinate(draft.longitude),
			leagueId: initialData ? initialData.leagueId : leagueId,
		});
	};

	return (
		<FormDialog
			title={initialData ? variant.editTitle : variant.createTitle}
			championship={isChampionshipLeague}
			maxWidth="max-w-150"
			submitLabel={initialData ? "Save Changes" : variant.createLabel}
			onClose={onClose}
			onSubmit={handleSubmit}
		>
			<Field
				id="eventName"
				wide
				required
				label="Event Title"
				error={errors.name}
			>
				<TextInput
					type="text"
					id="eventName"
					placeholder={variant.namePlaceholder}
					{...bind("name")}
					required
				/>
			</Field>

			<Field id="eventDate" required label="Date" error={errors.date}>
				<TextInput type="date" id="eventDate" {...bind("date")} required />
			</Field>

			<Field id="eventStartTime" label="Start Time">
				<TextInput type="time" id="eventStartTime" {...bind("startTime")} />
			</Field>

			<Field id="eventType" required label="Format">
				<Select id="eventType" required {...bind("eventType")}>
					<OptionList options={variant.formats} />
				</Select>
			</Field>

			<Field id="eventGame" required label="Game">
				<Select id="eventGame" required {...bind("game")}>
					<OptionList options={variant.games} />
				</Select>
			</Field>

			<Field id="eventEntryFee" label="Entry Fee">
				<TextInput
					type="text"
					id="eventEntryFee"
					placeholder="e.g. £10 or Free"
					{...bind("entryFee")}
				/>
			</Field>

			<Field
				id="eventTicketLink"
				label="Registration Link"
				error={errors.ticketLink}
			>
				<TextInput
					type="url"
					id="eventTicketLink"
					placeholder="https://example.com/tickets"
					{...bind("ticketLink")}
				/>
			</Field>

			{/* League events are at their league's venue, so only the
			    Championship Series asks for one. */}
			{isChampionshipLeague && (
				<>
					<Field id="eventVenue" wide label="Venue">
						<TextInput
							type="text"
							id="eventVenue"
							placeholder="e.g. Example Arena, London"
							{...bind("venue")}
						/>
					</Field>
					<Field id="eventLatitude" label="Latitude (shows it on the map)">
						<TextInput
							type="number"
							step="any"
							id="eventLatitude"
							placeholder="e.g. 51.4816"
							{...bind("latitude")}
						/>
					</Field>
					<Field id="eventLongitude" label="Longitude">
						<TextInput
							type="number"
							step="any"
							id="eventLongitude"
							placeholder="e.g. -3.1791"
							{...bind("longitude")}
						/>
					</Field>
				</>
			)}

			{/* Recurring Event Options — hidden for championship series */}
			{!isChampionshipLeague && (
				<div
					className={cn(
						"sm:col-span-2 flex flex-col gap-3 p-4 rounded-md border",
						"border-border-color bg-bg-main/30 mb-2",
					)}
				>
					<label className="flex items-center gap-3 cursor-pointer min-h-11 select-none">
						<input
							type="checkbox"
							id="eventIsRecurring"
							checked={draft.isRecurring}
							onChange={(e) => set("isRecurring", e.target.checked)}
							className={cn(
								"w-5 h-5 rounded border border-border-color",
								"text-secondary focus:ring-secondary cursor-pointer",
								"transition-[background-color,border-color]",
								"duration-150 ease-out",
							)}
						/>
						<span className="text-sm font-bold text-text-main">
							Repeat Weekly
						</span>
					</label>
				</div>
			)}

			<Field id="eventDescription" wide label="Description">
				<TextArea
					id="eventDescription"
					placeholder={variant.descriptionPlaceholder}
					{...bind("description")}
				/>
			</Field>

			<Field id="eventPrizes" wide label="Prizes Info">
				<TextArea
					id="eventPrizes"
					placeholder={variant.prizesPlaceholder}
					{...bind("prizes")}
				/>
			</Field>
		</FormDialog>
	);
};

export default EventFormModal;
