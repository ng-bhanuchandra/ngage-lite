"use client"

import { useAuth } from "../../providers/AuthTokenProvider";
import { useContext, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../componentsv2/ui/card"
import { Video, Clock, PlayCircle } from "lucide-react"
import { Button } from "../../componentsv2/ui/button"
import ReactECharts from 'echarts-for-react'
import { DashboardSkeleton } from "../../componentsv2/atoms/skeletons/dashboard-skeleton"
import { BottomNav } from "../../componentsv2/molecules/navigation/bottom-nav"
import { getDashboardContent } from '../../api/dashboard';
import { format } from 'date-fns'; // Make sure to import this
import { UserSettingsContext } from "src/providers/UserSettingsContext";
import { USER_ROLES } from "src/constants";

type ClassActivityData = {
  week: string;
  totalDurationPerWeek: number;
  numberOfClassesPerWeek: number;
}

const classActivityData: ClassActivityData[] = [
  { week: 'Week 1', totalDurationPerWeek: 92, numberOfClassesPerWeek: 88 },
  { week: 'Week 2', totalDurationPerWeek: 95, numberOfClassesPerWeek: 90 },
  { week: 'Week 3', totalDurationPerWeek: 88, numberOfClassesPerWeek: 85 },
  { week: 'Week 4', totalDurationPerWeek: 94, numberOfClassesPerWeek: 92 },
]

// ECharts options for mini charts
// const getMiniChartOptions = (data: ClassActivityData[], key: 'totalDurationPerWeek' | 'numberOfClassesPerWeek', color: string = '#4F46E5') => ({
//   grid: {
//     top: 8,
//     right: 8,
//     bottom: 8,
//     left: 8,
//     containLabel: false
//   },
//   xAxis: {
//     type: 'category',
//     data: data.map(item => item.week),
//     show: false
//   },
//   yAxis: {
//     type: 'value',
//     show: false,
//     min: 0,
//     max: 100
//   },
//   series: [{
//     data: data.map(item => item[key]),
//     type: 'line',
//     smooth: true,
//     showSymbol: false,
//     lineStyle: {
//       width: 2,
//       color: color
//     },
//     areaStyle: {
//       opacity: 0.1,
//       color: color
//     }
//   }],
//   tooltip: {
//     trigger: 'axis',
//     formatter: '{c}%'
//   }
// })

// ECharts options for main chart
const getMainChartOptions = (data: typeof classActivityData) => ({
  grid: {
    top: 20,
    right: 20,
    bottom: 40,
    left: 40,
    containLabel: true
  },
  tooltip: {
    trigger: 'axis'
  },
  legend: {
    data: ['Duration (mins)', 'No. of Classes'],
    bottom: 0
  },
  xAxis: {
    type: 'category',
    data: data.map(item => item.week),
    axisLine: {
      lineStyle: {
        color: '#888888'
      }
    },
    axisTick: {
      show: false
    }
  },
  yAxis: {
    type: 'value',
    // min: 0,
    // max: 600,
    axisLine: {
      show: false
    },
    axisTick: {
      show: false
    },
    splitLine: {
      lineStyle: {
        color: '#f0f0f0'
      }
    }
  },
  series: [
    {
      name: 'Duration (mins)',
      data: data.map(item => item.totalDurationPerWeek),
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 8,
      lineStyle: {
        width: 2,
        color: '#4F46E5'
      },
      itemStyle: {
        color: '#4F46E5',
        borderWidth: 2,
        borderColor: '#fff'
      },
      areaStyle: {
        opacity: 0.1,
        color: '#4F46E5'
      }
    },
    {
      name: 'No. of Classes',
      data: data.map(item => item.numberOfClassesPerWeek),
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 8,
      lineStyle: {
        width: 2,
        color: '#E11D48'
      },
      itemStyle: {
        color: '#E11D48',
        borderWidth: 2,
        borderColor: '#fff'
      },
      areaStyle: {
        opacity: 0.1,
        color: '#E11D48'
      }
    }
  ]
})

export default function Dashboard() {
  const { role } = useContext(UserSettingsContext);
  const { user, isTeacher } = useAuth();
  const navigate = useNavigate()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [classActivityData, setClassActivityData] = useState([
    { week: 'Week 1', totalDurationPerWeek: 92, numberOfClassesPerWeek: 88 },
    { week: 'Week 2', totalDurationPerWeek: 95, numberOfClassesPerWeek: 90 },
    { week: 'Week 3', totalDurationPerWeek: 88, numberOfClassesPerWeek: 85 },
    { week: 'Week 4', totalDurationPerWeek: 94, numberOfClassesPerWeek: 92 },
  ])

  const [monthFilter, setMonthFilter] = useState(null) // 'current' or 'previous'
  const [dashboardData, setDashboardData] = useState({
    hostedSessionsCount: 0,
    participatedSessionsCount: 0,
    todayHostedSessions: [],
    todayParticipatedSessions: [],
    pastHostedSessions: [],
    pastParticipatedSessions: [],
  });
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [upcomingSchedules, setUpcomingSchedules] = useState([]);
  const [loadingSchedules, setLoadingSchedules] = useState(false);

  // Function to generate activity data based on sessions and selected month
  const generateClassActivityData = (monthType = 'current') => {
    // Get today's date
    const today = new Date();

    // Determine month based on filter
    const targetMonth = new Date(today);
    if (monthType === 'previous') {
      targetMonth.setMonth(targetMonth.getMonth() - 1);
    }

    // Get start and end of the target month
    const startOfMonth = new Date(targetMonth.getFullYear(), targetMonth.getMonth(), 1);
    const endOfMonth = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0, 23, 59, 59);

    // Get all sessions (both hosted and participated)
    const hostedSessions = dashboardData.pastHostedSessions || [];
    const participatedSessions = dashboardData.pastParticipatedSessions || [];


    // Filter sessions for the selected month
    const monthHostedSessions = hostedSessions.filter(session => {
      const sessionDate = new Date(session.startTime);
      const isInMonth = sessionDate >= startOfMonth && sessionDate <= endOfMonth;
      return isInMonth;
    });

    const monthParticipatedSessions = participatedSessions.filter(session => {
      const sessionDate = new Date(session.startTime);
      const isInMonth = sessionDate >= startOfMonth && sessionDate <= endOfMonth;
      return isInMonth;
    });

    // Calculate calendar weeks based on ISO weeks (Monday to Sunday)
    const weeks = [];
    let currentDate = new Date(startOfMonth);

    // Adjust to previous Monday (to get full first week)
    const firstDayOfMonth = currentDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const daysToMonday = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
    currentDate.setDate(currentDate.getDate() - daysToMonday);


    // Find all weeks that have days in this month
    while (currentDate <= endOfMonth) {
      const weekStart = new Date(currentDate);
      const weekEnd = new Date(currentDate);
      weekEnd.setDate(weekEnd.getDate() + 6); // Week spans 7 days
      weekEnd.setHours(23, 59, 59, 999);

      // Only include weeks that overlap with the target month
      const includeWeek =
        (weekStart <= endOfMonth && weekStart >= startOfMonth) ||
        (weekEnd <= endOfMonth && weekEnd >= startOfMonth) ||
        (weekStart <= startOfMonth && weekEnd >= endOfMonth);

      if (includeWeek) {
        const adjustedStart = new Date(Math.max(weekStart.getTime(), startOfMonth.getTime()));
        const adjustedEnd = new Date(Math.min(weekEnd.getTime(), endOfMonth.getTime()));

        weeks.push({
          label: `Week ${weeks.length + 1}`,
          start: adjustedStart,
          end: adjustedEnd
        });
      }

      // Move to next week
      currentDate.setDate(currentDate.getDate() + 7);
    }

    // Limit to 4 weeks if needed for consistent UI display
    const displayWeeks = weeks.slice(0, 4);

    // Calculate metrics for each week
    return displayWeeks.map(week => {
      // Filter sessions that occurred during this week
      const weekHostedSessions = monthHostedSessions.filter(session => {
        const sessionDate = new Date(session.startTime);
        const isInWeek = sessionDate >= week.start && sessionDate <= week.end;
        return isInWeek;
      });

      const weekParticipatedSessions = monthParticipatedSessions.filter(session => {
        const sessionDate = new Date(session.startTime);
        const isInWeek = sessionDate >= week.start && sessionDate <= week.end;
        return isInWeek;
      });

      // Calculate metrics
      const numberOfHostedClasses = weekHostedSessions.length;
      const numberOfParticipatedClasses = weekParticipatedSessions.length;
      const totalClasses = numberOfHostedClasses + numberOfParticipatedClasses;

      // Calculate total duration in minutes
      const hostedDuration = weekHostedSessions.reduce((total, session) =>
        total + (parseInt(session.sessionDuration || "0", 10)), 0);

      const participatedDuration = weekParticipatedSessions.reduce((total, session) =>
        total + (parseInt(session.sessionDuration || "0", 10)), 0);

      const totalDuration = hostedDuration + participatedDuration;

      // Return the activity data for this week
      return {
        week: week.label,
        totalDurationPerWeek: totalDuration,
        numberOfClassesPerWeek: totalClasses
      };
    });
  };

  const fetchDashboardContent = async () => {
    try {
      setIsLoadingDashboard(true);
      setLoadingSchedules(true);
      const { result } = await getDashboardContent();
      if (result) {
        // Set dashboard data using the actual API response
        setDashboardData(result);

        // 1. Filter and sort all sessions by start time (only show future sessions)
        const currentTime = new Date().getTime();
        const allSessions = [...result.todayHostedSessions, ...(result.todayParticipatedSessions || [])]
          .filter(session => new Date(session.startTime).getTime() > currentTime) // Only future sessions
          .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

        // 2. Prepare upcoming schedules - first three sessions
        const upcomingSessions = allSessions.slice(0, 3).map(session => ({
          id: session.id,
          title: session.topic,
          startTime: session.startTime,
          endTime: session.endTime,
        }));

        setUpcomingSchedules(upcomingSessions);

        // 3. Generate class activity data based on sessions (current month by default)
        const generatedActivityData = generateClassActivityData('current');
        setClassActivityData(generatedActivityData);

        handleMonthFilterChange('current'); // Set initial month filter to current
      }
    } catch (error) {
      console.error("Failed to fetch dashboard content:", error);
    } finally {
      setIsLoadingDashboard(false);
      setLoadingSchedules(false);
    }
  };

  // Handle month filter change
  const handleMonthFilterChange = (filter) => {
    setMonthFilter(filter);

    // Regenerate chart data based on new filter
    const generatedActivityData = generateClassActivityData(filter);

    setClassActivityData(generatedActivityData);
  };

  useEffect(() => {
    if (!user) {
      navigate("/login")
    } else {
      setIsCheckingAuth(false)
      // Fetch dashboard data once the user is authenticated
      fetchDashboardContent();
    }
  }, [])

  if (isCheckingAuth || isLoadingDashboard) {
    return (
      <>
        {/* <DraggableNav /> */}
        <DashboardSkeleton />
      </>
    )
  }
  // Prepare nextClass from sorted sessions (only future sessions)
  const currentTime = new Date().getTime();
  const sortedSessions = [...dashboardData.todayHostedSessions, ...dashboardData.todayParticipatedSessions]
    .filter(session => new Date(session.startTime).getTime() > currentTime) // Only future sessions
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  const nextClass = sortedSessions[0] || {};

  // Get month label for display
  const getCurrentMonthLabel = () => {
    const today = new Date();
    const targetMonth = new Date(today);

    if (monthFilter === 'previous') {
      targetMonth.setMonth(targetMonth.getMonth() - 1);
    }

    return targetMonth.toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  return (
    <>
      {/* <DraggableNav className="hidden md:block" /> */}
      <BottomNav />
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 dark:from-background dark:to-muted/5 pb-16 md:pb-0">
        <div className="max-w-7xl mx-auto py-4 sm:py-8 px-4">
          {/* Header Section - Mobile Responsive */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sm:gap-0 mb-6 sm:mb-8">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-gray-100">
                Welcome Back, {user?.name || user?.email?.split('@')[0] || "User"} 👋
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground">{isTeacher ? `Manage your classes and track student progress` : `View your classes and track progress`}</p>
            </div>
            <div className="flex gap-2 sm:gap-3 w-full sm:w-auto">
              <Button variant="outline" className="gap-2 flex-1 sm:flex-none">
                <PlayCircle className="h-4 w-4" />
                <span className="hidden sm:inline" onClick={() => navigate("/past-sessions")}>Past Sessions</span>
              </Button>
              {isTeacher && <Button variant="default" className="gap-2 flex-1 sm:flex-none">
                <Video className="h-4 w-4" />
                <span className="hidden sm:inline" onClick={() => navigate("/live")}>Schedule Live Class</span>
              </Button>}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
            {/* Next Class Card - Mobile Responsive */}
            <Card className={isTeacher ? "lg:col-span-4 bg-[#24224E] text-white" : "lg:col-span-6 bg-[#24224E] text-white"}>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between mb-4 sm:mb-6">
                  <h3 className="text-sm sm:text-base font-medium text-gray-200">Next Class</h3>
                  <Button variant="ghost" className="text-gray-200 hover:text-black p-1 h-auto text-xs sm:text-sm" onClick={() => navigate("/schedule")}>
                    View Schedule
                  </Button>
                </div>
                <div className="flex items-center gap-4 sm:gap-6 mb-6 sm:mb-8">
                  <div className="relative">
                    <div className="absolute -inset-0.5 bg-white/20 rounded-full blur"></div>
                    <div className="h-12 sm:h-16 w-12 sm:w-16 rounded-full bg-primary/20 flex items-center justify-center relative">
                      <PlayCircle className="h-6 sm:h-8 w-6 sm:w-8 text-primary" />
                    </div>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-semibold">{nextClass.topic || "No Upcoming Class"}</div>
                    <div className="text-xs sm:text-sm text-gray-300 mt-1">
                      {nextClass.startTime && nextClass.endTime ? (
                        <>
                          <Clock className="h-3 sm:h-4 w-3 sm:w-4 inline mr-1" />
                          {format(new Date(nextClass.startTime), 'h:mm a')} - {format(new Date(nextClass.endTime), 'h:mm a')}
                        </>
                      ) : (
                        ""
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-4 sm:space-y-5">
                  {/* <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs sm:text-sm font-medium text-gray-200">Class Materials Ready</span>
                      <span className="text-xs sm:text-sm font-medium text-gray-200">100%</span>
                    </div>
                    <div className="h-1.5 sm:h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-white/80 to-white/60 rounded-full transition-all duration-500 ease-in-out"
                        style={{ width: '100%' }}
                      ></div>
                    </div>
                  </div> */}
                  {!!nextClass.id && <Button className="w-full bg-white/10 hover:bg-white/20 text-white text-sm" onClick={() => role === USER_ROLES.TEACHER ? navigate(`/waitingroom/h/${nextClass.id}`) : navigate(`/waitingroom/s/${nextClass.id}`)}>
                    Join Now
                  </Button>}
                </div>
              </CardContent>
            </Card>

            {/* Stats Cards - Mobile Responsive */}
            <div className={`${isTeacher ? `lg:col-span-8 sm:grid-cols-2 md:grid-cols-2` : `lg:col-span-6 sm:grid-cols-1 md:grid-cols-1`} grid grid-cols-1 gap-4 sm:gap-6`}>
              {isTeacher && <Card className="justify-center bg-white dark:bg-zinc-900">
                <CardContent className="py-4 sm:py-6">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                   <h3 className="text-xl sm:text-lg font-medium">Hosted Sessions</h3>
                    {/* <Button variant="ghost" size="icon" className="h-6 sm:h-8 w-6 sm:w-8">
                      <MoreHorizontal className="h-3 sm:h-4 w-3 sm:w-4" />
                    </Button> */}
                  </div>
                  <div className="space-y-1 sm:space-y-2">
                    <div className="text-2xl sm:text-3xl font-bold">{dashboardData.todayHostedSessions.length}</div>
                    {/*  <div className="text-7xl sm:text-3xl font-bold">{dashboardData?.hostedSessionsCount}</div> */}
                    <div className="text-2xl sm:text-lg text-green-600 flex items-center gap-1">
                      <span>↑</span> Engagement
                    </div>
                  </div>
                  {/* <div className="h-[40px] sm:h-[60px] mt-3 sm:mt-4">
                    <ReactECharts
                      option={getMiniChartOptions(classActivityData, 'totalDurationPerWeek', '#E11D48')}
                      style={{ height: '100%', width: '100%' }}
                    />
                  </div> */}
                </CardContent>
              </Card>}
              <Card className="justify-center bg-white dark:bg-zinc-900">
                <CardContent className="py-4 sm:py-6">
                  <div className="flex items-center justify-between mb-1 sm:mb-2">
                    <h3 className="text-xl sm:text-lg font-medium">Participated Sessions</h3>
                    {/* <Button variant="ghost" size="icon" className="h-6 sm:h-8 w-6 sm:w-8">
                      <MoreHorizontal className="h-3 sm:h-4 w-3 sm:w-4" />
                    </Button> */}
                  </div>
                  <div className="space-y-1 sm:space-y-2">
                    {/* <div className="text-xl sm:text-2xl font-bold">{dashboardData?.participatedSessionsCount}</div> */}
                    <div className="text-2xl sm:text-3xl font-bold">{dashboardData.todayParticipatedSessions.length}</div>
                    <div className="text-2xl sm:text-lg text-green-600 flex items-center gap-1">
                      <span>↑</span> Attendance
                    </div>
                  </div>
                  {/* <div className="h-[40px] sm:h-[60px] mt-3 sm:mt-4">
                    <ReactECharts
                      option={getMiniChartOptions(classActivityData, 'numberOfClassesPerWeek', '#E11D48')}
                      style={{ height: '100%', width: '100%' }}
                    />
                  </div> */}
                </CardContent>
              </Card>

              {/* <Card className="bg-white dark:bg-zinc-900">
                <CardContent className="pt-4 sm:pt-6">
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <h3 className="text-xs sm:text-sm font-medium">Assignments</h3>
                    <Button variant="ghost" size="icon" className="h-6 sm:h-8 w-6 sm:w-8">
                      <MoreHorizontal className="h-3 sm:h-4 w-3 sm:w-4" />
                    </Button>
                  </div>
                  <div className="space-y-1 sm:space-y-2">
                    <div className="text-xl sm:text-2xl font-bold">24</div>
                    <div className="text-xs sm:text-sm text-yellow-600 flex items-center gap-1">
                      <span>!</span> 12 need grading
                    </div>
                  </div>
                  <div className="h-[40px] sm:h-[60px] mt-3 sm:mt-4">
                    <ReactECharts
                      option={getMiniChartOptions(classActivityData, 'engagement')}
                      style={{ height: '100%', width: '100%' }}
                    />
                  </div>
                </CardContent>
              </Card> */}
            </div>

            {/* Chart - Mobile Responsive */}
            <Card className="hidden lg:col-span-8 bg-white dark:bg-zinc-900">
              <CardHeader>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
                  <CardTitle className="text-lg sm:text-xl">Class Durations</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[200px] sm:h-[300px]">
                  <ReactECharts
                    option={getMainChartOptions(classActivityData)}
                    style={{ height: '100%', width: '100%' }}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Chart - Mobile Responsive */}
            <Card className="lg:col-span-8 bg-white dark:bg-zinc-900">
              <CardHeader>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
                  <CardTitle className="text-lg sm:text-xl">
                    Class Activity Overview - {getCurrentMonthLabel()}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Button
                      variant={monthFilter === 'previous' ? "outline" : "ghost"}
                      size="sm"
                      className="text-xs sm:text-sm"
                      onClick={() => handleMonthFilterChange('previous')}
                    >
                      Last Month
                    </Button>
                    <Button
                      variant={monthFilter === 'current' ? "outline" : "ghost"}
                      size="sm"
                      className="text-xs sm:text-sm"
                      onClick={() => handleMonthFilterChange('current')}
                    >
                      This Month
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[200px] sm:h-[300px]">
                  {!isLoadingDashboard && <ReactECharts
                    option={getMainChartOptions(classActivityData)}
                    style={{ height: '100%', width: '100%' }}
                  />}
                </div>
              </CardContent>
            </Card>

            {/* Schedule - Mobile Responsive */}
            <Card className="lg:col-span-4 bg-white dark:bg-zinc-900">
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Today's Schedule</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingSchedules ? (
                  <div className="space-y-3 animate-pulse">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="bg-muted h-16 rounded-lg"></div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {upcomingSchedules.length > 0 ? (
                      upcomingSchedules.map((session, index) => (
                        <div
                          key={session.id || index}
                          className="relative pl-3 sm:pl-4 before:absolute before:left-0 before:top-0 before:bottom-0 before:w-[2px] before:bg-primary/20"
                          onClick={() => role === USER_ROLES.TEACHER ? navigate(`/waitingroom/h/${session.id}`) : navigate(`/waitingroom/s/${session.id}`)}
                          style={{ cursor: 'pointer' }}
                        >
                          <div className="absolute left-0 top-2 w-1 h-1 rounded-full bg-primary -translate-x-[2px]"></div>
                          <div className="bg-primary/5 rounded-lg p-2 sm:p-3">
                            <div className="text-sm sm:text-base font-medium">{session.title || "Scheduled Session"}</div>
                            <div className="text-xs sm:text-sm text-muted-foreground">
                              {format(new Date(session.startTime), 'h:mm a')} - {format(new Date(session.endTime || new Date(new Date(session.startTime).getTime() + 60 * 60 * 1000)), 'h:mm a')}
                              {/* •
                              {session.participantsCount || 0} {session.participantsCount === 1 ? 'Student' : 'Students'} */}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-4 text-muted-foreground">
                        No upcoming sessions scheduled
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  )
} 