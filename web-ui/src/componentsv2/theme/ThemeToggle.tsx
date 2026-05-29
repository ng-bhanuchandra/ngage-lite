"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "./../../providers/ThemeProvider"
import { Switch } from "@/componentsv2/ui/switch"
import { useDarkMode } from "../../hooks/useDarkMode"


/**
 * ThemeToggle component provides a switch for toggling between light and dark themes
 * It uses the useTheme hook to access and modify the current theme
 * Dark mode detection is handled by the useDarkMode custom hook
 */
export function ThemeToggle() {
    const { setTheme } = useTheme()
    const [isDarkMode] = useDarkMode()

    return (
        <div className="flex items-center space-x-2">
            <Sun className="h-4 w-4 text-muted-foreground" />
            <Switch
                checked={isDarkMode}
                onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                aria-label="Toggle theme"
            />
            <Moon className="h-4 w-4 text-muted-foreground" />
        </div>
    )
}