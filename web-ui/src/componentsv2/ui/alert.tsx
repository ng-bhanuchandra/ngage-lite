import * as React from "react"
import { cn } from "@/lib/utils"

interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
    variant?: "default" | "destructive"
}

export function Alert({
    className,
    variant = "default",
    ...props
}: AlertProps) {
    return (
        <div
            role="alert"
            className={cn(
                "relative w-full rounded-lg border p-4",
                "text-sm [&>svg~*]:pl-7 [&>svg+div]:translate-y-[-3px]",
                "[&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-foreground",
                variant === "destructive" && "border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive",
                variant === "default" && "bg-background text-foreground",
                className
            )}
            {...props}
        />
    )
}

export function AlertTitle({
    className,
    ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
    return (
        <h5
            className={cn("mb-1 font-medium leading-none tracking-tight", className)}
            {...props}
        />
    )
}

export function AlertDescription({
    className,
    ...props
}: React.HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn("text-sm [&_p]:leading-relaxed", className)}
            {...props}
        />
    )
} 