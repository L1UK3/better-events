import { createServerFn } from "@tanstack/react-start";
import { queryLocatedSeriesEvents } from "#/db/queries.server";
import { todayDateKey } from "#/lib/month";

/** Championship Series events from today onwards that have a map position. */
export const getSeriesEvents = createServerFn({ method: "GET" }).handler(() =>
	queryLocatedSeriesEvents(todayDateKey()),
);
