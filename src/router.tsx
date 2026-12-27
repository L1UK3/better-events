import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { NotFound, RouteError } from "./components/RouteStatus";
import { SuspenseLoader } from "./components/SuspenseLoader";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
	return createTanStackRouter({
		routeTree,
		scrollRestoration: true,
		defaultPreload: "intent",
		defaultErrorComponent: RouteError,
		defaultNotFoundComponent: NotFound,
		defaultPendingComponent: SuspenseLoader,
		// Show the page as soon as it is ready, however briefly the loader showed.
		defaultPendingMinMs: 0,
	});
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
