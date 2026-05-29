import { Tabs, TabsList, TabsTrigger } from "@/componentsv2/ui/tabs"
import { Presentation, Users, Wrench } from "lucide-react"
import { StreamType } from "../../pages/GoLivev2/QuickstartForm"

interface StreamTypeTabsProps {
    value: StreamType
    onChange: (value: StreamType) => void
    disabled?: boolean
}

export function StreamTypeTabs({ value, onChange, disabled }: StreamTypeTabsProps) {
    return (
        <Tabs value={value} onValueChange={onChange as (value: string) => void} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger
                    value="presentation"
                    disabled={disabled}
                    className="flex items-center gap-2"
                >
                    <Presentation className="h-4 w-4" />
                    <span>Presentation</span>
                </TabsTrigger>
                <TabsTrigger
                    value="interactive"
                    disabled={disabled}
                    className="flex items-center gap-2"
                >
                    <Users className="h-4 w-4" />
                    <span>Interactive</span>
                </TabsTrigger>
                <TabsTrigger
                    value="workshop"
                    disabled={disabled}
                    className="flex items-center gap-2"
                >
                    <Wrench className="h-4 w-4" />
                    <span>Workshop</span>
                </TabsTrigger>
            </TabsList>
        </Tabs>
    )
} 