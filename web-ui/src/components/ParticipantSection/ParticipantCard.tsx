import { Avatar, AvatarFallback, AvatarImage } from "@/componentsv2/ui/avatar"
import { Badge } from "@/componentsv2/ui/badge"
import { X } from "lucide-react"
import { Button } from "@/componentsv2/ui/button"
import { cn } from "@/lib/utils"

interface ParticipantCardProps {
    name?: string
    email: string
    role: 'host' | 'co-host' | 'participant'
    avatarUrl?: string
    onRemove?: () => void
}

export function ParticipantCard({
    name,
    email,
    role,
    avatarUrl,
    onRemove
}: ParticipantCardProps) {
    return (
        <div className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 group transition-colors">
            <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8 border-2 border-background">
                    <AvatarImage src={avatarUrl} alt={name} />
                    <AvatarFallback className={cn(
                        "text-xs font-medium",
                        role === 'host' ? "bg-primary/10 text-primary" : "bg-muted"
                    )}>
                        {name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                </Avatar>
                <div>
                    <p className="text-sm font-medium flex items-center gap-2">
                        {name}
                        <Badge
                            variant="outline"
                            className={cn(
                                "h-5 text-[10px]",
                                role === 'host' && "border-primary/20 bg-primary/5 text-primary hover:bg-primary/10",
                                role === 'co-host' && "border-blue-200/20 bg-blue-50/5 text-blue-500 hover:bg-blue-50/10 dark:border-blue-500/20 dark:text-blue-400",
                                role === 'participant' && "border-muted bg-muted/5 text-muted-foreground hover:bg-muted/10"
                            )}
                        >
                            {role}
                        </Badge>
                    </p>
                    <p className="text-xs text-muted-foreground">{email}</p>
                </div>
            </div>
            {onRemove && role !== 'host' && (
                <Button
                    variant="ghost"
                    size="icon"
                    className={cn(
                        "h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    )}
                    onClick={onRemove}
                >
                    <X className="h-4 w-4" />
                </Button>
            )}
        </div>
    )
} 