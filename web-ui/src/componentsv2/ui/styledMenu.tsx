import * as React from "react"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/componentsv2/ui/dropdown-menu"
import { cn } from "@/lib/utils"

/**
 * StyledMenu component
 * A reusable menu component with a distinctive styling featuring a black border and offset shadow
 */
interface StyledMenuProps {
    trigger: React.ReactNode;
    children: React.ReactNode;
    align?: "start" | "center" | "end";
    sideOffset?: number;
    className?: string;
    contentClassName?: string;
}

export function StyledMenu({
    trigger,
    children,
    align = "end",
    sideOffset = 8,
    className,
    contentClassName
}: StyledMenuProps) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild className={className}>
                {trigger}
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align={align}
                sideOffset={sideOffset}
                className={cn(
                    "w-56 p-0 bg-background dark:bg-gray-800/50 backdrop-blur-sm border border-border rounded-lg shadow-lg",
                    contentClassName
                )}
            >
                {children}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

/**
 * StyledMenuHeader component
 * A header section for the styled menu, typically containing user info or section title
 */
interface StyledMenuHeaderProps {
    children: React.ReactNode;
    className?: string;
}

export function StyledMenuHeader({ children, className }: StyledMenuHeaderProps) {
    return (
        <div className={cn("px-3 py-2 border-b border-border dark:bg-gray-800/80", className)}>
            {children}
        </div>
    )
}

/**
 * StyledMenuItems component
 * Container for menu items with consistent padding
 */
interface StyledMenuItemsProps {
    children: React.ReactNode;
    className?: string;
}

export function StyledMenuItems({ children, className }: StyledMenuItemsProps) {
    return (
        <div className={cn("py-2", className)}>
            {children}
        </div>
    )
}

/**
 * StyledMenuItem component
 * Individual menu item with consistent styling
 */
interface StyledMenuItemProps {
    children: React.ReactNode;
    className?: string;
    onClick?: () => void;
    asChild?: boolean;
    destructive?: boolean;
}

export function StyledMenuItem({
    children,
    className,
    onClick,
    asChild = false,
    destructive = false
}: StyledMenuItemProps) {
    return (
        <DropdownMenuItem
            onClick={onClick}
            asChild={asChild}
            className={cn(
                "px-3 py-2 text-sm cursor-pointer transition-colors",
                "hover:bg-accent dark:hover:bg-gray-700/50 focus:bg-accent dark:focus:bg-gray-700/50",
                destructive && "text-destructive hover:text-destructive",
                className
            )}
        >
            {children}
        </DropdownMenuItem>
    )
}

/**
 * StyledMenuSeparator component
 * Consistent separator for menu sections
 */
export function StyledMenuSeparator() {
    return (
        <DropdownMenuSeparator className="my-1 border-t border-border dark:border-gray-700" />
    )
}
