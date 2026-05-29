import { createContext, useContext, useEffect, useState } from "react"

/**
 * Type for the available theme options
 * - "dark": Dark theme with dark background and light text
 * - "light": Light theme with light background and dark text
 * - "system": Automatically matches the system preference
 */
type Theme = "dark" | "light" | "system"

/**
 * ThemeProviderProps interface for the provider component
 */
interface ThemeProviderProps {
    children: React.ReactNode
    defaultTheme?: Theme
    storageKey?: string
}

/**
 * ThemeProviderContext interface defines the shape of our context
 */
interface ThemeProviderContext {
    theme: Theme
    setTheme: (theme: Theme) => void
}

/**
 * Create a context for theme management
 * Default values are provided but will be overridden by the provider
 */
const ThemeProviderContext = createContext<ThemeProviderContext>({
    theme: "system",
    setTheme: () => null,
})

/**
 * ThemeProvider component handles theme state and localStorage persistence
 * It also applies the appropriate class to the document element
 */
export function ThemeProvider({
    children,
    defaultTheme = "system",
    storageKey = "ngenux-ui-theme",
    ...props
}: ThemeProviderProps) {
    // Initialize theme state with default
    const [theme, setTheme] = useState<Theme>(defaultTheme)

    // Effect to load the theme from localStorage on mount
    useEffect(() => {
        const savedTheme = localStorage.getItem(storageKey) as Theme | null

        if (savedTheme) {
            setTheme(savedTheme)
        } else if (defaultTheme === "system") {
            // If no saved theme and default is system, check system preference
            const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
                ? "dark"
                : "light"
            setTheme(systemTheme)
        }
    }, [defaultTheme, storageKey])

    // Effect to update localStorage and document class when theme changes
    useEffect(() => {
        const root = window.document.documentElement

        // Remove all theme classes
        root.classList.remove("light", "dark")

        // Apply the current theme
        if (theme === "system") {
            const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
                ? "dark"
                : "light"
            root.classList.add(systemTheme)
        } else {
            root.classList.add(theme)
        }

        // Save to localStorage
        localStorage.setItem(storageKey, theme)
    }, [theme, storageKey])

    // Create the context value with current theme and setter
    const value = {
        theme,
        setTheme: (theme: Theme) => {
            setTheme(theme)
        },
    }

    // Provide the theme context to children
    return (
        <ThemeProviderContext.Provider value={value} {...props}>
            {children}
        </ThemeProviderContext.Provider>
    )
}

/**
 * Custom hook for accessing the theme context
 * @returns The theme context with current theme and setter function
 * @throws Error if used outside of ThemeProvider
 */
export const useTheme = (): ThemeProviderContext => {
    const context = useContext(ThemeProviderContext)

    if (context === undefined) {
        throw new Error("useTheme must be used within a ThemeProvider")
    }

    return context
}
