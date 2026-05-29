import { useState, KeyboardEvent } from "react"
import { UserPlus } from "lucide-react"

import { Input } from "@/componentsv2/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/componentsv2/ui/card"

import { ParticipantCard } from "./ParticipantCard"

export interface Participant {
    id: string
    name: string
    email: string
    role: 'host' | 'co-host' | 'participant'
    avatarUrl?: string
}

export function ParticipantSection({ participants, setParticipants }: { participants: Participant[], setParticipants: (participants: Participant[]) => void }) {
    const [email, setEmail] = useState("")

    const handleInvite = () => {
        const trimmedEmail = email.trim()
        if (!trimmedEmail || !trimmedEmail.includes('@')) return

        // In a real app, this would trigger an API call to send the invitation
        const newParticipant: Participant = {
            id: Date.now().toString(),
            name: trimmedEmail.split('@')[0], // Temporary name from email
            email: trimmedEmail,
            role: 'participant'
        }

        setParticipants([...participants, newParticipant])
        setEmail("")
    }

    const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            handleInvite()
        }
    }

    const handleRemoveParticipant = (id: string) => {
        setParticipants(participants.filter(p => p.id !== id))
    }

    return (
        <Card className="h-full flex flex-col">
            <CardHeader className="pb-0 flex-shrink-0">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <UserPlus className="h-5 w-5" />
                    Participants ({participants.length})
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col flex-grow">
                <div className="flex flex-col h-full space-y-3">
                    <Input
                        type="email"
                        placeholder="Type email and press Enter to invite..."
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onKeyPress={handleKeyPress}
                        className="w-full focus-visible:ring-1 bg-muted/50 flex-shrink-0"
                    />

                    <div className="flex-grow overflow-hidden">
                        <div className="h-full overflow-y-auto space-y-2 pr-2">
                            {participants.map((participant) => (
                                <ParticipantCard
                                    key={participant.id}
                                    name={participant.name}
                                    email={participant.email}
                                    role={participant.role}
                                    avatarUrl={participant.avatarUrl}
                                    onRemove={() => handleRemoveParticipant(participant.id)}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
} 