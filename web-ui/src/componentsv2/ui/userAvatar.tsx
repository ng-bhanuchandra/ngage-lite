import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User as UserIcon } from "lucide-react";

/**
 * User avatar component that displays the user's profile picture or a fallback
 * with their initials or a user icon if no profile picture is available.
 */
interface UserAvatarProps {
    user: any | null;
    className?: string;
    size?: "sm" | "md" | "lg";
}

export function UserAvatar({ user, className = "", size = "md" }: UserAvatarProps) {
    // Determine size class based on the size prop
    const sizeClass = {
        xs: "h-6 w-6",
        sm: "h-8 w-8",
        md: "h-10 w-10",
        lg: "h-12 w-12"
    }[size];

    // Get user initials for the fallback
    const getUserInitials = () => {
        if (!user) return "";

        if (user.displayName) {
            // Get initials from display name (first letter of first and last name)
            const names = user.displayName.split(" ");
            if (names.length === 1) return names[0].charAt(0).toUpperCase();
            return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
        } else if (user.email) {
            // If no display name, use first letter of email
            return user.email.charAt(0).toUpperCase();
        }

        return "";
    };

    // Get a consistent background color based on the user's ID or email
    const getColorClass = () => {
        if (!user) return "bg-primary";

        // Use a hash of the user ID or email to pick a consistent color
        const hash = user.uid?.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) ||
            user.email?.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) || 0;

        // Array of color classes
        const colors = [
            "bg-blue-500", "bg-green-500", "bg-yellow-500", "bg-red-500",
            "bg-purple-500", "bg-pink-500", "bg-indigo-500", "bg-orange-500"
        ];

        return colors[hash % colors.length];
    };

    return (
        <Avatar className={`${sizeClass} ${className}`}>
            {user?.photoURL ? (
                <AvatarImage src={user.photoURL} alt={user.displayName || "User"} />
            ) : null}
            <AvatarFallback className={`${getColorClass()} text-white`}>
                {getUserInitials() || <UserIcon className="h-4 w-4" />}
            </AvatarFallback>
        </Avatar>
    );
}
