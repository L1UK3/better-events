import type React from "react";
import { createContext, use, useEffect, useState } from "react";
import { SETTINGS_COOKIE_NAME } from "#/lib/theme";

interface SettingsContextType {
	darkMode: boolean;
	toggleDarkMode: () => void;
}

function writeDarkMode(darkMode: boolean) {
	const value = encodeURIComponent(JSON.stringify({ darkMode }));
	// biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not supported in all browsers, and the cookie is read server-side
	document.cookie = `${SETTINGS_COOKIE_NAME}=${value}; max-age=31536000; path=/; SameSite=Lax`;
}

const SettingsContext = createContext<SettingsContextType | undefined>(
	undefined,
);

export const SettingsProvider: React.FC<{
	children: React.ReactNode;
	initialDarkMode: boolean;
}> = ({ children, initialDarkMode }) => {
	const [darkMode, setDarkMode] = useState(initialDarkMode);

	useEffect(() => {
		writeDarkMode(darkMode);
		document.documentElement.classList.toggle("dark", darkMode);
	}, [darkMode]);

	const toggleDarkMode = () => setDarkMode((prev) => !prev);

	return (
		<SettingsContext value={{ darkMode, toggleDarkMode }}>
			{children}
		</SettingsContext>
	);
};

export const useSettings = (): SettingsContextType => {
	const context = use(SettingsContext);
	if (!context) {
		throw new Error("useSettings must be used within a SettingsProvider");
	}
	return context;
};
