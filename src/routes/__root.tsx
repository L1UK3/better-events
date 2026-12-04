import { ClerkProvider } from "@clerk/tanstack-react-start";
import { TanStackDevtools } from "@tanstack/react-devtools";
import {
	createRootRoute,
	HeadContent,
	Outlet,
	Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { type ReactNode, Suspense } from "react";
import { Header } from "#/components/Header";
import { MobileNavBar } from "#/components/MobileNavBar";
import { SuspenseLoader } from "#/components/SuspenseLoader";
import { SettingsProvider } from "#/context/SettingsContext";
import { SITE_NAME, websiteJsonLd } from "#/lib/seo";
import { htmlClassName, isDarkModeCookie } from "#/lib/theme";
import appCss from "#/styles.css?url";

// Server: read the Cookie header of the current request so the first HTML has the saved theme.
// Client: fall back to document.cookie.
const readCookieHeader = createIsomorphicFn()
	.server(() => getRequestHeader("cookie"))
	.client(() => document.cookie);

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ title: SITE_NAME },
			{
				name: "description",
				content:
					"Events, leagues and championship rankings for TCG and VGC players across South Wales.",
			},
		],
		links: [
			{ rel: "icon", href: "/favicon.jpg", type: "image/jpeg" },
			{ rel: "stylesheet", href: appCss },
		],
		scripts: [
			{
				type: "application/ld+json",
				children: JSON.stringify(websiteJsonLd),
			},
		],
	}),
	shellComponent: RootDocument,
	component: RootLayout,
});

function RootDocument({ children }: { children: ReactNode }) {
	return (
		<html lang="en" className={htmlClassName(readCookieHeader())}>
			<head>
				<HeadContent />
				<link
					href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Geist+Mono&display=swap"
					rel="stylesheet"
				/>
			</head>
			<body>
				<ClerkProvider>
					{children}
					<TanStackDevtools
						config={{ position: "bottom-right" }}
						plugins={[
							{
								name: "TanStack Router",
								render: <TanStackRouterDevtoolsPanel />,
							},
						]}
					/>
				</ClerkProvider>
				<Scripts />
			</body>
		</html>
	);
}

function RootLayout() {
	return (
		<SettingsProvider initialDarkMode={isDarkModeCookie(readCookieHeader())}>
			<div className="appRoot">
				<Header />

				<main className="appContainer pb-20 sm:pb-4">
					<Suspense fallback={<SuspenseLoader />}>
						<Outlet />
					</Suspense>
				</main>

				<MobileNavBar />
			</div>
		</SettingsProvider>
	);
}
