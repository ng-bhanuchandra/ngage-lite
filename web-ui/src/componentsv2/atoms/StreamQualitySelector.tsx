"use client"

import { useState } from "react"
import { Button } from "@/componentsv2/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/componentsv2/ui/dropdown-menu"
import { Monitor, Wifi, WifiOff } from "lucide-react"

export type StreamQuality = "auto" | "high" | "medium" | "low"

interface StreamQualitySelectorProps {
    onQualityChange: (quality: StreamQuality) => void
    currentQuality: StreamQuality
}

export function StreamQualitySelector({
    onQualityChange,
    currentQuality,
}: StreamQualitySelectorProps) {
    const [isOpen, setIsOpen] = useState(false)

    const qualityLabels = {
        auto: "Auto (Recommended)",
        high: "High (480p)",
        medium: "Medium (360p)",
        low: "Low (240p)",
    }

    return (
        <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                    {/* <Monitor className="h-4 w-4" /> */}
                    <span>{qualityLabels[currentQuality]}</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
                {Object.entries(qualityLabels).map(([quality, label]) => (
                    <DropdownMenuItem
                        key={quality}
                        onClick={() => {
                            onQualityChange(quality as StreamQuality)
                            setIsOpen(false)
                        }}
                        className="flex items-center gap-2"
                    >
                        {quality === "auto" ? (
                            <Wifi className="h-4 w-4" />
                        ) : (
                            <WifiOff className="h-4 w-4" />
                        )}
                        <span>{label}</span>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    )
} 