"use client"

import { cn } from "@/lib/utils"
import { 
  Home, 
  Video, 
  Calendar, 
  BookOpen, 
  Radio
} from "lucide-react"
import { useMemo } from "react"
import { Link, useLocation } from "react-router-dom"
import { useAuth } from "src/providers/AuthTokenProvider"

const navItems = [
  { name: "Overview", path: "/dashboard", icon: BookOpen },
  { name: "Go Live", path: "/live", icon: Video },
  { name: "Schedule", path: "/schedule", icon: Calendar },
  { name: "Recordings", path: "/past-sessions", icon: BookOpen },
]

export function BottomNav() {
  const { pathname } = useLocation();
  const { isTeacher } = useAuth()

  const navItems = useMemo(() => {
    const items = [
      {
        name: "Overview",
        path: "/dashboard",
        icon: Home,
      },
      {
        name: "Schedule",
        path: "/schedule",
        icon: Calendar,
      },
      {
        name: "Recordings",
        path: "/past-sessions",
        icon: BookOpen,
      },
    ];
    if (isTeacher) {
      // Insert "Go Live" as the second item.
      items.splice(1, 0, {
        name: "Go Live",
        path: "/live",
        icon: Video,
      });
    }
    return items;
  }, [isTeacher]);
  
  return (
    <>
      {/* Spacer div to prevent content overlap */}
      <div className="h-14 w-full block md:hidden" />
      
      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-gray-200 dark:border-gray-800 md:hidden z-50">
        <div className="flex items-center justify-around h-14 max-w-screen-xl mx-auto px-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.path
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 w-full relative",
                  isActive 
                    ? "text-primary" 
                    : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
                )}
              >
                {isActive && (
                  <div className="absolute top-0 left-0 right-0 h-0.5 bg-primary rounded-b-full" />
                )}
                <div className={cn(
                  "p-1.5 rounded-lg transition-colors",
                  isActive ? "bg-primary/10" : "hover:bg-gray-100 dark:hover:bg-gray-800"
                )}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className={cn(
                  "text-[10px] font-medium truncate max-w-[64px] text-center",
                  isActive ? "text-primary" : "text-gray-500 dark:text-gray-400"
                )}>
                  {item.name}
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </>
  )
} 