import { useState, useEffect } from 'react';
import { useTheme } from '../providers/ThemeProvider';

/**
 * Custom hook that determines if dark mode is active based on theme settings
 * Returns the current dark mode state (true/false) and setter function
 */
export const useDarkMode = () => {
  const { theme } = useTheme();
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const updateDarkModeState = () => {
      if (theme === "dark") {
        setIsDarkMode(true);
      } else if (theme === "system") {
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        setIsDarkMode(prefersDark);
      } else {
        setIsDarkMode(false);
      }
    };

    // Update state immediately
    updateDarkModeState();

    // Add listener for system preference changes
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      if (theme === "system") {
        setIsDarkMode(mediaQuery.matches);
      }
    };

    // Modern event listener pattern
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [theme]);

  // Return both the value and setter function
  return [isDarkMode, setIsDarkMode] as const;
};