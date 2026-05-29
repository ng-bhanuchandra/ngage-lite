"use client"

import { useAuth } from "../../providers/AuthTokenProvider";
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"  
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../componentsv2/ui/card"
import { Video, Clock, MoreHorizontal, PlayCircle, MessageSquare, Bell } from "lucide-react"
import { Button } from "../../componentsv2/ui/button"
import ReactECharts from 'echarts-for-react'
import { DashboardSkeleton } from "../../componentsv2/atoms/skeletons/dashboard-skeleton"
import { BottomNav } from "../../componentsv2/molecules/navigation/bottom-nav"
import { Avatar, AvatarFallback, AvatarImage } from "@/componentsv2/ui/avatar";


const studyProgressData = [
  { week: 'Week 1', progress: 65, quizScore: 72 },
  { week: 'Week 2', progress: 72, quizScore: 78 },
  { week: 'Week 3', progress: 78, quizScore: 85 },
  { week: 'Week 4', progress: 85, quizScore: 88 },
]

// ECharts options for mini charts
const getMiniChartOptions = (data: typeof studyProgressData, color: string = '#4F46E5') => ({
  grid: {
    top: 8,
    right: 8,
    bottom: 8,
    left: 8,
    containLabel: false
  },
  xAxis: {
    type: 'category',
    data: data.map(item => item.week),
    show: false
  },
  yAxis: {
    type: 'value',
    show: false
  },
  series: [{
    data: data.map(item => item.progress),
    type: 'line',
    smooth: true,
    showSymbol: false,
    lineStyle: {
      width: 2,
      color: color
    },
    areaStyle: {
      opacity: 0.1,
      color: color
    }
  }],
  tooltip: {
    trigger: 'axis',
    formatter: '{c}%'
  }
})

// ECharts options for main progress chart
const getMainChartOptions = (data: typeof studyProgressData) => ({
  grid: {
    top: 20,
    right: 20,
    bottom: 40,
    left: 40,
    containLabel: true
  },
  tooltip: {
    trigger: 'axis',
    formatter: '{c}%'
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
  series: [{
    data: data.map(item => item.progress),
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
  }]
})

export default function DashboardStudent() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [nextClass, setNextClass] = useState({
    subject: "Mathematics",
    topic: "Advanced Calculus",
    time: "10:00 AM",
    duration: "90 mins",
    isLive: false
  })

  useEffect(() => {
    if (!loading && !user) {
      navigate("/login")
    } else {
      setIsCheckingAuth(false)
    }
  }, [user, loading, navigate])

  if (isCheckingAuth || loading) {
    return (
      <>
        <BottomNav />
        <DashboardSkeleton />
      </>
    )
  }

  return (
    <>
      <BottomNav />
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 dark:from-background dark:to-muted/5 pb-16 md:pb-0">
        <div className="max-w-7xl mx-auto py-4 sm:py-8 px-4">
          {/* Header Section - Mobile Responsive */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sm:gap-0 mb-6 sm:mb-8">
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-gray-100">
                Welcome Back, {user?.displayName || "Student"} 👋
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground">Track your learning progress and upcoming tasks</p>
            </div>
            <div className="flex gap-2 sm:gap-3 w-full sm:w-auto">
              <Button variant="outline" className="gap-2 flex-1 sm:flex-none">
                <Bell className="h-4 w-4" />
                <span className="hidden sm:inline">Notifications</span>
              </Button>
              <Button variant="default" className="gap-2 flex-1 sm:flex-none">
                <Video className="h-4 w-4" />
                <span className="hidden sm:inline">Join Live Class</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
            {/* Learning Performance Card - Mobile Responsive */}
            <Card className="lg:col-span-4 bg-[#24224E] text-white">
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between mb-4 sm:mb-6">
                  <h3 className="text-sm sm:text-base font-medium text-gray-200">Learning Performance</h3>
                  <Button variant="ghost" className="text-gray-200 hover:text-white p-0 h-auto text-xs sm:text-sm">
                    See more
                  </Button>
                </div>
                <div className="flex items-center gap-4 sm:gap-6 mb-6 sm:mb-8">
                  <div className="relative">
                    <div className="absolute -inset-0.5 bg-white/20 rounded-full blur"></div>
                    <Avatar className="h-12 sm:h-16 w-12 sm:w-16 border-2 border-white/30 relative">
                      <AvatarImage 
                        src={user?.photoURL || `https://picsum.photos/200/200?random=${Math.random()}`}
                        alt={user?.displayName || "Student"}
                        className="object-cover"
                      />
                      <AvatarFallback className="text-sm sm:text-lg bg-white/10">
                        {user?.displayName?.charAt(0) || user?.email?.charAt(0) || "S"}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div>
                    <div className="text-3xl sm:text-4xl font-bold tracking-tight">75%</div>
                    <div className="text-xs sm:text-sm text-gray-300 mt-1">Overall Course Progress</div>
                  </div>
                </div>
                <div className="space-y-4 sm:space-y-5">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs sm:text-sm font-medium text-gray-200">Assignment Completion</span>
                      <span className="text-xs sm:text-sm font-medium text-gray-200">82%</span>
                    </div>
                    <div className="h-1.5 sm:h-2 bg-white/10 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-white/80 to-white/60 rounded-full transition-all duration-500 ease-in-out" 
                        style={{ width: '82%' }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs sm:text-sm font-medium text-gray-200">Class Attendance</span>
                      <span className="text-xs sm:text-sm font-medium text-gray-200">95%</span>
                    </div>
                    <div className="h-1.5 sm:h-2 bg-white/10 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-white/80 to-white/60 rounded-full transition-all duration-500 ease-in-out" 
                        style={{ width: '95%' }}
                      ></div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Stats Cards - Mobile Responsive */}
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              <Card className="bg-white dark:bg-zinc-900">
                <CardContent className="pt-4 sm:pt-6">
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <h3 className="text-xs sm:text-sm font-medium">Next Class</h3>
                    <Button variant="ghost" size="icon" className="h-6 sm:h-8 w-6 sm:w-8">
                      <MoreHorizontal className="h-3 sm:h-4 w-3 sm:w-4" />
                    </Button>
                  </div>
                  <div className="space-y-1 sm:space-y-2">
                    <div className="text-lg sm:text-xl font-bold">{nextClass.subject}</div>
                    <div className="text-xs sm:text-sm text-primary flex items-center gap-1">
                      <Clock className="h-3 sm:h-4 w-3 sm:w-4" /> Starts in 2 hours
                    </div>
                    <div className="text-xs sm:text-sm text-muted-foreground">{nextClass.topic}</div>
                  </div>
                  <Button variant="outline" className="w-full mt-3 sm:mt-4 text-primary text-sm">
                    <PlayCircle className="h-4 w-4 mr-2" /> Join Class
                  </Button>
                </CardContent>
              </Card>

              <Card className="bg-white dark:bg-zinc-900">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-medium">Pending Tasks</h3>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-2">
                    <div className="text-2xl font-bold">4</div>
                    <div className="text-sm text-red-500 flex items-center gap-1">
                      2 due tomorrow
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="text-sm text-muted-foreground">• Physics Assignment</div>
                    <div className="text-sm text-muted-foreground">• Math Quiz</div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white dark:bg-zinc-900">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-medium">Recent Grades</h3>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-2">
                    <div className="text-2xl font-bold">88%</div>
                    <div className="text-sm text-green-600 flex items-center gap-1">
                      <span>↑</span> Last quiz score
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="text-sm text-muted-foreground flex justify-between">
                      <span>Chemistry</span>
                      <span className="font-medium">92%</span>
                    </div>
                    <div className="text-sm text-muted-foreground flex justify-between">
                      <span>Biology</span>
                      <span className="font-medium">85%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Progress Chart - Mobile Responsive */}
            <Card className="lg:col-span-8 bg-white dark:bg-zinc-900">
              <CardHeader>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
                  <CardTitle className="text-lg sm:text-xl">Learning Progress</CardTitle>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" className="text-xs sm:text-sm">This Month</Button>
                    <Button variant="ghost" size="sm" className="text-xs sm:text-sm">Last Month</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[200px] sm:h-[300px]">
                  <ReactECharts 
                    option={getMainChartOptions(studyProgressData)}
                    style={{ height: '100%', width: '100%' }}
                  />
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
                <div className="space-y-3 sm:space-y-4">
                  {Array.from({ length: 2 }).map((_, index) => (
                    <div key={index} className="relative pl-3 sm:pl-4 before:absolute before:left-0 before:top-0 before:bottom-0 before:w-[2px] before:bg-primary/20">
                      <div className="absolute left-0 top-2 w-1 h-1 rounded-full bg-primary -translate-x-[2px]"></div>
                      <div className="bg-primary/5 rounded-lg p-2 sm:p-3">
                        <div className="text-sm sm:text-base font-medium">Mathematics</div>
                        <div className="text-xs sm:text-sm text-muted-foreground">10:00 AM - 11:30 AM</div>
                        <div className="text-xs text-primary mt-1">Advanced Calculus</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  )
} 