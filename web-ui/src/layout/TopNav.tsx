import { useEffect, useMemo, useState } from "react"
import { useLocation, Link } from "react-router-dom"
import {
    Menu,
    Video,
    Calendar,
    BookOpen,
    User,
    LogOut,
    Settings,
    BookMarked,
    Bell,
    HelpCircle,
    Users,
    Home
} from "lucide-react"
import { Badge } from "@/componentsv2/ui/badge"
import { Button } from "@/componentsv2/ui/button"
import { UserAvatar } from "@/componentsv2/ui/userAvatar"
import { ThemeToggle } from "@/componentsv2/theme/ThemeToggle"
import { Sheet, SheetContent, SheetTrigger } from "@/componentsv2/ui/sheet"

import {
    StyledMenu,
    StyledMenuHeader,
    StyledMenuItems,
    StyledMenuItem,
    StyledMenuSeparator
} from "@/componentsv2/ui/styledMenu"
import { useAuth } from "../providers/AuthTokenProvider";
import { useTheme } from "../providers/ThemeProvider"
import { useDarkMode } from "../hooks/useDarkMode";
import { toTitleCase } from "../utils/Helpers";

/**
 * Responsive Header component with mobile navigation drawer
 * Includes theme toggle, auth dialog and responsive navigation menu
 */
export function TopNav() {
    // Get authentication state from context
    const { authToken, user, isTeacher } = useAuth();
    const pathname = useLocation().pathname;
    // const [userData, setUserData] = useState<{ role?: string; name?: string }>({});
    const { theme } = useTheme()
    const [isDarkMode, setIsDarkMode] = useDarkMode();

    const navItems = useMemo(() => {
      const items = [
        {
          name: "Overview",
          path: "/dashboard",
          icon: <Home className="h-4 w-4 mr-2" />,
        },
        {
          name: "Schedule",
          path: "/schedule",
          icon: <Calendar className="h-4 w-4 mr-2" />,
        },
        {
          name: "Recordings",
          path: "/past-sessions",
          icon: <BookOpen className="h-4 w-4 mr-2" />,
        },
      ];
      if (isTeacher) {
        // Insert "Go Live" as the second item.
        items.splice(1, 0, {
          name: "Go Live",
          path: "/live",
          icon: <Video className="h-4 w-4 mr-2" />,
        });
      }
      return items;
    }, [isTeacher]);

    // Handle sign out
    const handleLogOut = async () => {
        try {
            localStorage.removeItem('authToken'); // Clear token from localStorage
            window.location.href = '/login'; // Redirect to login page
        } catch (error) {
            console.error('Error signing out:', error);
        }
    };


    // Check if user is logged in
    const isAuthenticated = !!user;

    const role = useMemo(() => {
        if (!user?.role) return 'Participant';
        // If first role is "teacher" (case-insensitive), show "Host"
        if (user?.role.toLowerCase() === 'teacher') return 'Host';
        // For any other role, show "Participant"
        return 'Participant';
    }, [user]);

    // Check if we're on a post-login page (dashboard or other protected routes)
    // const isPostLogin = isAuthenticated && (pathname?.startsWith('/dashboard') || pathname?.includes('/app/'));

    // Don't render full header while auth state is loading on protected routes
    if (!user && pathname?.startsWith('/dashboard')) {
        return (
            <header className="sticky top-0 z-40 w-full">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="flex h-16 items-center justify-between">
                        {/* Logo only */}
                        <div className="flex items-center gap-2">
                            {<Link to="/" className="flex items-center space-x-2">
                                <img
                                    src={isDarkMode ? "/images/logos/logo_light.svg" : "/images/logos/logo.svg"}
                                    alt="NGenux Logo"
                                    width={120}
                                    height={40}
                                    className="h-8 w-auto"
                                // priority
                                />
                            </Link>}
                        </div>

                        {/* Empty right side to maintain layout */}
                        <div className="w-8 h-8"></div>
                    </div>
                </div>
            </header>
        );
    }

    return (
        <>
            {/* Feedback button - visible on all pages */}
            {/* <FeedbackButton /> */}
            <header className="sticky top-0 z-40 w-full bg-white dark:bg-black border-b border-gray-200 dark:border-gray-700">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="flex h-16 items-center justify-between">
                        {/* Logo and brand name */}
                        <div className="flex items-center gap-2">
                            <Link to={isAuthenticated ? "/dashboard" : "/"} className="flex items-center space-x-2">
                                <img
                                    src={isDarkMode ? "/images/logos/logo_light.svg" : "/images/logos/logo.svg"}
                                    alt="NGenux Logo"
                                    width={120}
                                    height={40}
                                    className="h-8 w-auto"
                                />
                                {/* {!isPostLogin && ( 
                                <Badge variant="outline" className="hidden xs:inline-flex bg-secondary text-white">BETA</Badge>
                                {/* )} */}
                            </Link>
                        </div>

                        {/* Desktop navigation - hidden on mobile and post-login pages */}
                        {
                            <nav className="hidden md:flex items-center gap-6">
                                {navItems.map((item) => (
                                    <Link
                                        key={item.path}
                                        to={item.path}
                                        className="text-sm font-medium transition-colors text-gray-700 dark:text-gray-200 hover:text-primary flex items-center"
                                    >
                                        {item.icon}
                                        {item.name}
                                    </Link>
                                ))}
                            </nav>
                        }

                        {/* Actions section with auth and theme toggle */}
                        <div className="flex items-center gap-2 sm:gap-4">
                            {isAuthenticated ? (
                                <div>
                                    <StyledMenu
                                        trigger={
                                            <Button
                                                variant="ghost"
                                                className="relative flex items-center gap-2 px-2 pr-4 py-2.5 
                        rounded-[1.25rem] 
                        border border-[#C9C9C9] dark:border-gray-700
                        bg-white dark:bg-zinc-900
                        shadow-[1px_2px_1px_1px_rgba(0,0,0,0.20)] dark:shadow-none
                        hover:bg-gray-50 dark:hover:bg-zinc-900/80
                        transition-all duration-200 group"
                                            >
                                                <div className="relative">
                                                    <UserAvatar user={user} size="sm" className="group-hover:ring-primary/40 transition-all duration-200" />
                                                </div>
                                                <div className="hidden sm:flex flex-col items-start pt-1 pb-1">
                                                    <span className="font-bold text-xs text-gray-700 dark:text-gray-200 group-hover:text-primary transition-colors duration-200 line-clamp-1">
                                                        {user?.name || user?.email?.split('@')[0] || 'User'}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground font-medium dark:text-gray-400">
                                                        {role}
                                                    </span>
                                                </div>
                                                <span className="sr-only">Open user menu</span>
                                            </Button>
                                        }
                                        contentClassName="w-60"
                                    >
                                        <StyledMenuHeader>
                                            <div className="flex items-center gap-3">
                                                <UserAvatar user={user} size="sm" />
                                                <div className="flex flex-col">
                                                    <p className="font-medium text-sm dark:text-gray-200">
                                                        {user?.name || user?.email?.split('@')[0] || 'User'}
                                                    </p>
                                                    {user?.email && (
                                                        <p className="text-xs text-muted-foreground dark:text-gray-400 truncate max-w-[180px]">
                                                            {user.email}
                                                        </p>
                                                    )}
                                                    <p className="text-xs text-primary font-medium mt-1">
                                                        {role}
                                                    </p>
                                                </div>
                                            </div>
                                        </StyledMenuHeader>

                                        <StyledMenuItems>
                                            {/* Theme toggle with switch */}
                                            <StyledMenuItem>
                                                <div className="flex items-center justify-between w-full">
                                                    <span className="text-sm dark:text-gray-200">Dark Mode</span>
                                                    <ThemeToggle />
                                                </div>
                                            </StyledMenuItem>

                                            <StyledMenuSeparator />

                                            {/* My Courses - Essential for EdTech platform */}
                                            <StyledMenuItem asChild>
                                                <Link to="/past-sessions" className="w-full">
                                                    <div className="flex items-center gap-2.5">
                                                        <BookMarked className="h-4 w-4" />
                                                        <span className="text-sm dark:text-gray-200">Recordings</span>
                                                    </div>
                                                </Link>
                                            </StyledMenuItem>

                                            {/* Upcoming Classes - Shows scheduled live sessions */}
                                            <StyledMenuItem asChild>
                                                <Link to="/schedule" className="w-full">
                                                    <div className="flex items-center gap-2.5">
                                                        <Calendar className="h-4 w-4" />
                                                        <span className="text-sm dark:text-gray-200">Upcoming Classes</span>
                                                    </div>
                                                </Link>
                                            </StyledMenuItem>

                                            <StyledMenuSeparator />

                                            {/* Profile settings */}
                                            {/* <StyledMenuItem asChild>
                                                <Link to="/profile" className="w-full">
                                                    <div className="flex items-center gap-2.5">
                                                        <User className="h-4 w-4" />
                                                        <span className="text-sm">Profile</span>
                                                    </div>
                                                </Link>
                                            </StyledMenuItem> */}

                                            {/* Settings */}
                                            {/* <StyledMenuItem asChild>
                                                <Link to="/settings" className="w-full">
                                                    <div className="flex items-center gap-2.5">
                                                        <Settings className="h-4 w-4" />
                                                        <span className="text-sm">Settings</span>
                                                    </div>
                                                </Link>
                                            </StyledMenuItem> */}

                                            {/* User Management - Only show for teachers */}
                                            {/* {userData?.role === 'teacher' && (
                                                <StyledMenuItem asChild>
                                                    <Link to="/users" className="w-full">
                                                        <div className="flex items-center gap-2.5">
                                                            <Users className="h-4 w-4" />
                                                            <span className="text-sm">User Management</span>
                                                        </div>
                                                    </Link>
                                                </StyledMenuItem>
                                            )} */}

                                            {/* Help & Support */}
                                            {/* <StyledMenuItem asChild>
                                                <Link to="/help" className="w-full">
                                                    <div className="flex items-center gap-2.5">
                                                        <HelpCircle className="h-4 w-4" />
                                                        <span className="text-sm">Help & Support</span>
                                                    </div>
                                                </Link>
                                            </StyledMenuItem> */}

                                            <StyledMenuSeparator />

                                            <StyledMenuItem
                                                onClick={handleLogOut}
                                                destructive
                                            >
                                                <div className="flex items-center gap-2.5"
                                                >
                                                    <LogOut className="h-4 w-4" />
                                                    <span className="text-sm">Log out</span>
                                                </div>
                                            </StyledMenuItem>
                                        </StyledMenuItems>
                                    </StyledMenu>
                                </div>
                            ) : (
                                <>
                                    {/* Theme toggle for pre-login */}
                                    <div className="hidden sm:flex items-center mr-2">
                                        <ThemeToggle />
                                    </div>
                                    <Link to="/login">
                                        <Button variant="outline" size="sm" className="border-primary/30 hover:border-primary/60 hover:bg-primary/5 dark:text-gray-200">
                                            <span className="inline-block">Sign In</span>
                                        </Button>
                                    </Link>
                                </>
                            )}

                            {/* Mobile menu button - only visible on mobile and pre-login pages */}
                            {
                                <Sheet>
                                    <SheetTrigger asChild className="md:hidden">
                                        <Button variant="outline" size="icon" className="h-9 w-9 ml-1 dark:border-gray-700 dark:text-gray-200">
                                            <Menu className="h-5 w-5" />
                                            <span className="sr-only">Toggle menu</span>
                                        </Button>
                                    </SheetTrigger>
                                    <SheetContent side="right" className="w-[240px] sm:w-[300px] dark:bg-zinc-900">
                                        <div className="px-2 py-6">
                                            <Link to="/" className="flex items-center mb-6">
                                                <img
                                                    src={isDarkMode ? "/images/logos/logo_light.svg" : "/images/logos/logo.svg"}
                                                    alt="NGenux Logo"
                                                    width={120}
                                                    height={40}
                                                    className="h-8 w-auto"
                                                // priority
                                                />
                                               
                                            </Link>

                                            {/* Mobile-only sign in button */}
                                            {!isAuthenticated && (
                                                <div className="mb-4 xs:hidden">
                                                    <Link to="/login">
                                                        <Button className="w-full bg-gradient-to-r from-primary to-secondary">Sign In</Button>
                                                    </Link>
                                                </div>
                                            )}

                                            <nav className="flex flex-col gap-4">
                                                {navItems.map((item) => (
                                                    <Link
                                                        key={item.path}
                                                        to={item.path}
                                                        className="text-sm font-medium transition-colors text-gray-700 dark:text-gray-200 hover:text-primary flex items-center p-2 rounded-md hover:bg-accent dark:hover:bg-zinc-900"
                                                    >
                                                        {item.icon}
                                                        {item.name}
                                                    </Link>
                                                ))}

                                                {/* Theme toggle for mobile */}
                                                <div className="flex items-center justify-between p-2">
                                                    <span className="text-sm font-medium dark:text-gray-200">Dark Mode</span>
                                                    <ThemeToggle />
                                                </div>
                                            </nav>
                                        </div>
                                    </SheetContent>
                                </Sheet>
                            }
                        </div>
                    </div>
                </div>
            </header>
        </>
    )
}
