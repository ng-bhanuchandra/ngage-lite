import React, { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Search, Filter, ChevronDown, ChevronUp, Star, Bookmark, Play, Download, Grid, List, X, Upload
} from 'lucide-react'

import { Button } from '@/componentsv2/ui/button'
import { Input } from '@/componentsv2/ui/input'
import { Badge } from '@/componentsv2/ui/badge'
// import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/componentsv2/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/componentsv2/ui/select'
import { Slider } from '@/componentsv2/ui/slider'
import { Separator } from '@/componentsv2/ui/separator'
import { Card, CardContent } from '@/componentsv2/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/componentsv2/ui/avatar'
import { BottomNav } from '@/componentsv2/molecules/navigation/bottom-nav'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs';
import { searchRecordings } from 'src/api/recordings';
import { formatDate } from 'src/utils/Helpers'
import VideoUploadDialog from 'src/components/VideoUploadDialog'

// Component for displaying tags with view more/less functionality
const TagsDisplay = ({ tags, sessionId }: { tags: string[], sessionId: string }) => {
  const [showAllTags, setShowAllTags] = useState(false);
  const maxVisibleTags = 3;
  
  if (!tags || tags.length === 0) return null;
  
  const visibleTags = showAllTags ? tags : tags.slice(0, maxVisibleTags);
  const hasMoreTags = tags.length > maxVisibleTags;
  
  return (
    <div className="flex items-center gap-1 flex-wrap my-3">
      {visibleTags.map((tag, index) => (
        <Badge key={`${sessionId}-${tag}-${index}`} variant="outline" className="text-xs bg-muted/50">
          {tag}
        </Badge>
      ))}
      {hasMoreTags && (
        <Button
          variant="link"
          size="sm"
          className="h-5 px-1 text-xs text-blue-500 hover:text-blue-700"
          onClick={(e) => {
            e.stopPropagation();
            setShowAllTags(!showAllTags);
          }}
        >
          {showAllTags ? 'View less' : `+${tags.length - maxVisibleTags} more`}
        </Button>
      )}
    </div>
  );
};

export default function PastSessionsPage() {

  const filterRecordingsLimit = 100;

  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [nextKey, setNextKey] = useState(null);
  const [showUploadDialog, setShowUploadDialog] = useState(false);

  const filterRecordedSessions = (recordings) =>
    recordings.filter((rec) => rec.isSessionRecorded === true);

  const sortSessionsByStartTime = (recordings) =>
    recordings.slice().sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());



  const formatDuration = (seconds: number): string => {
    if (!seconds || seconds <= 0) return 'N/A';
    
    const hours: number = Math.floor(seconds / 3600);
    const minutes: number = Math.floor((seconds % 3600) / 60);
    const secs: number = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const transformSessions = (sessions) => {
    const normalized = sessions.map((session) => {
      let startTime = session.startTime;
      let endTime = session.endTime;

      // Detect and convert ISO 8601 strings to epoch seconds
      const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+Z$/;
      if (typeof session.startTime === 'string' && isoPattern.test(session.startTime)) {
        startTime = Math.floor(Date.parse(session.startTime) / 1000);
      }
      if (typeof session.endTime === 'string' && isoPattern.test(session.endTime)) {
        endTime = Math.floor(Date.parse(session.endTime) / 1000);
      }

      return {
        ...session,
        startTime,
        endTime,
      };
    });
    const result = normalized.map((session) => ({
      ...session,
      id: session.sessionId,
      title: session?.insights?.title || 'Untitled',
      host: session.username,
      date: session.startTime ? formatDate(session.startTime) : null,
      duration: session.endTime && session.startTime ? formatDuration(session.endTime - session.startTime) : 'N/A',
      category: session.sessionType,
      tags: session?.insights?.keywords || [],
      thumbnail: session.thumbnail || '',
      views: session.views || 0,
      rating: session.rating || 0,
      description: session?.insights?.summary || 'No description available',
      isBookmarked: session.isBookmarked || false,
    }))
    const filteredSessions = filterRecordedSessions(result);
    const sortedSessions = sortSessionsByStartTime(filteredSessions);
    return sortedSessions;
  };

  useEffect(() => {
    const fetchSessions = async () => {
      setLoading(true);
      try {
        const { result } = await searchRecordings("", filterRecordingsLimit)
        setSessions(transformSessions(result.sessions));
        setNextKey(result?.lastEvaluatedKey || null);
      } catch (error) {
        console.error('Error fetching sessions:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSessions();
  }, []);

  // Categories for filtering
  const categories = [
    'All Categories',
    'Mathematics',
    'Physics',
    'Chemistry',
    'Biology',
    'Computer Science',
    'Languages',
    'Social Sciences'
  ];

  // Time periods for filtering
  const timePeriods = [
    { label: 'All Time', value: 'all' },
    { label: 'Last Week', value: 'week' },
    { label: 'Last Month', value: 'month' },
    { label: 'Last 3 Months', value: '3months' },
    { label: 'Last Year', value: 'year' }
  ];

  // State for search and filters
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedTimePeriod, setSelectedTimePeriod] = useState('all');
  const [selectedHost, setSelectedHost] = useState('All Hosts');
  const [minRating, setMinRating] = useState(0);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const debounceTimeout = useRef(null);

  // Get unique hosts from sessions
  const hosts = ['All Hosts', ...Array.from(new Set(sessions.map(session => session.host)))];

  // Filter sessions based on search and filters
  // const filteredSessions = transformedSessions.filter(session => {
  //   // Search query filter
  //   const matchesSearch = searchQuery === '' || 
  //     session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
  //     session.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
  //     session.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

  //   // Category filter
  //   const matchesCategory = selectedCategory === 'All Categories' || session.category === selectedCategory;

  //   // Host filter
  //   const matchesHost = selectedHost === 'All Hosts' || session.host === selectedHost;

  //   // Rating filter
  //   const matchesRating = session.rating >= minRating;

  //   return matchesSearch && matchesCategory && matchesHost && matchesRating;
  // });

  // Sort filtered sessions
  // const sortedSessions = [...filteredSessions].sort((a, b) => {
  //   let comparison = 0;

  //   switch (sortBy) {
  //     case 'date':
  //       comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
  //       break;
  //     case 'title':
  //       comparison = a.title.localeCompare(b.title);
  //       break;
  //     case 'rating':
  //       comparison = a.rating - b.rating;
  //       break;
  //     case 'views':
  //       comparison = a.views - b.views;
  //       break;
  //     case 'duration':
  //       const aDuration = parseInt(a.duration.split('h')[0]) * 60 + parseInt(a.duration.split('h')[1].split('m')[0]);
  //       const bDuration = parseInt(b.duration.split('h')[0]) * 60 + parseInt(b.duration.split('h')[1].split('m')[0]);
  //       comparison = aDuration - bDuration;
  //       break;
  //     default:
  //       comparison = 0;
  //   }

  //   return sortOrder === 'asc' ? comparison : -comparison;
  // });

  const sortedSessions = sessions;
  const handleUploadSuccess = async () => {
    setLoading(true);
    try {
      const { result } = await searchRecordings("", filterRecordingsLimit);
      setSessions(transformSessions(result.sessions));
      setNextKey(result?.lastEvaluatedKey || null);
    } catch (error) {
      console.error('Error fetching sessions:', error);
    } finally {
      setLoading(false);
    }
  };
  
  // Toggle sort order
  const toggleSortOrder = () => {
    setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
  };

  // Reset all filters
  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All Categories');
    setSelectedTimePeriod('all');
    setSelectedHost('All Hosts');
    setMinRating(0);
    setSortBy('date');
    setSortOrder('desc');
  };

  const handleSearchInput = (query = "") => {
    setSearchQuery(query); // Update the state with the input value
    if (query?.trim().length > 0 && query.trim().length < 3) {
      return;
    }

    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    debounceTimeout.current = setTimeout(async () => {
      try {
        setLoading(true); // Show loading state

        const { result } = await searchRecordings(query, filterRecordingsLimit)
        setSessions(transformSessions(result.sessions));
        setNextKey(result?.lastEvaluatedKey || null);

        // const filtered = result.sessions ? result.sessions : [];
        // const sortedRecordings = sortRecordings(filtered);
        // allRecordings = [...sortedRecordings]
        // setNoOfPages(Math.ceil(filtered?.length / 10));
        // setRecordings(paginateArray(1, 10));
        // setActivePage(1);
      } catch (error) {
        console.error("Error searching sessions:", error);
      } finally {
        setLoading(false); // Hide loading state
      }
    }, 500); // 500ms debounce delay
  };

  const loadMore = async () => {
      if (!nextKey) return;
      setLoading(true);
      try {
        const { result } = await searchRecordings(searchQuery, filterRecordingsLimit, nextKey)
        setSessions((prevSessions) => transformSessions([...prevSessions, ...result.sessions]));
        setNextKey(result?.lastEvaluatedKey || null);
      } catch (err) {
        console.error("Load more error:", err);
      } finally {
        setLoading(false);
      }
    };

  return (
    <>
      {/* <DraggableNav className="hidden md:block" /> */}
      <BottomNav />
      <div className="bg-background pb-16 md:pb-0">
        <div className="max-w-[1500px] mx-auto h-[calc(100vh-6rem)] rounded-[1.25rem] border border-gray-200 bg-white dark:bg-gray-950 shadow-[1px_4px_1px_1px_#000] dark:shadow-[1px_8px_1px_1px_rgba(0,0,0,0.8)] dark:border-gray-800 overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="text-2xl font-bold">Recordings</h1>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                  onClick={() => setShowUploadDialog(true)}
                >
                  <Upload className="h-4 w-4" />
                  Upload Video
                </Button>
                <div className="relative flex-1 sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search sessions..."
                    className="pl-9 w-full"
                    value={searchQuery}
                    onChange={(e) => handleSearchInput(e.target.value)}
                  />
                </div>

                {/* Hidden for now - this is from UX app */}
                {/* <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => setShowFilters(!showFilters)}
                  className={showFilters ? 'bg-primary/10' : ''}
                >
                  <Filter className="h-4 w-4" />
                </Button> */}

                <div className="hidden sm:flex items-center border rounded-md">
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`rounded-none ${viewMode === 'grid' ? 'bg-primary/10' : ''}`}
                    onClick={() => setViewMode('grid')}
                  >
                    <Grid className="h-4 w-4" />
                  </Button>
                  <Separator orientation="vertical" className="h-6" />
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`rounded-none ${viewMode === 'list' ? 'bg-primary/10' : ''}`}
                    onClick={() => setViewMode('list')}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Filters section */}
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="text-sm font-medium block mb-1">Category</label>
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category} value={category}>{category}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium block mb-1">Time Period</label>
                    <Select value={selectedTimePeriod} onValueChange={setSelectedTimePeriod}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select time period" />
                      </SelectTrigger>
                      <SelectContent>
                        {timePeriods.map((period) => (
                          <SelectItem key={period.value} value={period.value}>{period.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium block mb-1">Host</label>
                    <Select value={selectedHost} onValueChange={setSelectedHost}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select host" />
                      </SelectTrigger>
                      <SelectContent>
                        {hosts.map((host) => (
                          <SelectItem key={host} value={host}>{host}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium block mb-1">Minimum Rating</label>
                    <div className="flex items-center gap-4">
                      <Slider
                        value={[minRating]}
                        min={0}
                        max={5}
                        step={0.5}
                        onValueChange={(value) => setMinRating(value[0])}
                        className="flex-1"
                      />
                      <span className="text-sm font-medium w-10 text-right">{minRating}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Sort by:</span>
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Sort by" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="date">Date</SelectItem>
                        <SelectItem value="title">Title</SelectItem>
                        <SelectItem value="rating">Rating</SelectItem>
                        <SelectItem value="views">Views</SelectItem>
                        <SelectItem value="duration">Duration</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" onClick={toggleSortOrder}>
                      {sortOrder === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>

                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    <X className="h-4 w-4 mr-1" />
                    Reset Filters
                  </Button>
                </div>
              </motion.div>
            )}
          </div>

          {/* Main content */}
          <div className="p-4 overflow-y-auto h-[calc(100%-6rem)] bg-gradient-to-br from-gray-50 to-white ">
            {/* Results count */}
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-muted-foreground">
                Showing <span className="font-medium">{sortedSessions.length}</span> sessions
              </p>

              <div className="flex items-center gap-2 sm:hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  className={viewMode === 'grid' ? 'bg-primary/10' : ''}
                  onClick={() => setViewMode('grid')}
                >
                  <Grid className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={viewMode === 'list' ? 'bg-primary/10' : ''}
                  onClick={() => setViewMode('list')}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-[400px]">
                <p>Loading...</p>
              </div>
            ) : sortedSessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[400px]">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                  <Search className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium mb-1">No sessions found</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Try adjusting your search or filter criteria
                </p>
                {/* Hidden for now - this is from UX app */}
                {/* <Button variant="outline" onClick={resetFilters}>
                  Reset Filters
                </Button> */}
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {sortedSessions.map((session) => (
                  <Card
                    key={session.id}
                    className="overflow-hidden hover:shadow-md transition-all duration-200 group pt-0 cursor-pointer"
                    onClick={() => navigate(`/play-recording?sessionId=${session.id}`)}
                  >
                    <div className="relative">
                      <div className="aspect-video bg-muted overflow-hidden relative">
                         <img
                            src={session.thumbnail ? session.thumbnail : "https://images.unsplash.com/photo-1501504905252-473c47e087f8?q=80&w=1974&auto=format&fit=crop"}
                            alt={session.title}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105 relative z-10"
                          />
                      </div>
                      {/* <div className="absolute top-2 right-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8 bg-black/50 text-white hover:bg-black/70 backdrop-blur-sm">
                          {session.isBookmarked ?
                            <Bookmark className="h-4 w-4 fill-current" /> :
                            <Bookmark className="h-4 w-4" />
                          }
                        </Button>
                      </div> */}
                      <div className="absolute bottom-1 right-1 z-20">
                         <Badge variant="secondary" className="bg-black/50 text-white hover:bg-black/70 backdrop-blur-sm">
                          {session.duration}
                        </Badge>
                      </div>
                      {/* group-hover:opacity-100 changed to opacity-100 */}
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 backdrop-blur-sm z-20">
                        <Button
                          className="rounded-full"
                          onClick={() => navigate(`/play-recording?sessionId=${session.id}`)}
                        >
                          <Play className="h-4 w-4 mr-1" />
                          Watch Now
                        </Button>
                      </div>
                    </div>

                    <CardContent className="p-3">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-medium text-sm line-clamp-2">{session.title}</h3>
                        <div className="flex items-center gap-0.5 text-amber-500 flex-shrink-0">
                          {/* <Star className="h-3 w-3 fill-current" />
                          <span className="text-xs font-medium">{session.rating}</span> */}
                        </div>
                      </div>

                      <TagsDisplay tags={session.tags} sessionId={session.id}  />

                      {/* <div className="flex items-center gap-2 mb-2">
                        <Avatar className="h-5 w-5">
                          <AvatarImage src={session.hostAvatar} alt={session.host} />
                          <AvatarFallback>{session.host[0]}</AvatarFallback>
                        </Avatar>
                        <span className="text-xs text-muted-foreground">{session.host}</span>
                      </div> */}

                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{session.date}</span>
                        {/* <span>{session.views} views</span> */}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {sortedSessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex gap-4 p-3 border rounded-lg hover:shadow-sm transition-all duration-200 group bg-white dark:bg-gray-950 cursor-pointer"
                    onClick={() => navigate(`/play-recording?sessionId=${session.id}`)}
                  >
                    <div className="relative flex-shrink-0 w-48 h-28 rounded-md overflow-hidden">
                      <div className="absolute inset-0 bg-cover bg-center blur-md opacity-50 scale-110" />
                          <img
                            src={session.thumbnail ? session.thumbnail : "https://images.unsplash.com/photo-1501504905252-473c47e087f8?q=80&w=1974&auto=format&fit=crop"}
                            alt={session.title}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105 relative z-10"
                          />
                      <div className="absolute bottom-1 right-1 z-20">
                         <Badge variant="secondary" className="bg-black/50 text-white hover:bg-black/70 backdrop-blur-sm">
                          {session.duration}
                        </Badge>
                      </div>
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 backdrop-blur-sm z-20">
                        <Button
                          size="sm"
                          className="rounded-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/play-recording?sessionId=${session.id}`);
                          }}
                        >
                          <Play className="h-3 w-3 mr-1" />
                          Watch Now
                        </Button>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-medium text-base">{session.title}</h3>
                        <div className="flex items-center gap-1 text-amber-500 flex-shrink-0">
                          {/* <Star className="h-4 w-4 fill-current" />
                          <span className="text-sm font-medium">{session.rating}</span> */}
                        </div>
                      </div>

                      <p className="text-sm text-muted-foreground line-clamp-1 mb-1">{session.description}</p>

                      <div className="flex items-center gap-3 mb-2">
                        {/* <div className="flex items-center gap-1">
                          <Avatar className="h-5 w-5">
                            <AvatarImage src={session.hostAvatar} alt={session.host} />
                            <AvatarFallback>{session.host[0]}</AvatarFallback>
                          </Avatar>
                          <span className="text-xs">{session.host}</span>
                        </div> */}
                        <span className="text-xs text-muted-foreground">{session.date}</span>
                        {/* <span className="text-xs text-muted-foreground">{session.views} views</span> */}
                      </div>

                      <TagsDisplay tags={session.tags} sessionId={session.id} />
                    </div>

                    {/* <div className="flex flex-col items-center gap-2 ml-2">
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        {session.isBookmarked ?
                          <Bookmark className="h-4 w-4 fill-current" /> :
                          <Bookmark className="h-4 w-4" />
                        }
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Download className="h-4 w-4" />
                      </Button>
                    </div> */}
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-center mt-6">
              <Button
                variant="default"
                size="sm"
                disabled={loading || !nextKey}
                onClick={loadMore}
              >
                Load More
              </Button>
            </div>
          </div>
        </div>
        <VideoUploadDialog
          open={showUploadDialog}
          onOpenChange={setShowUploadDialog}
          onUploadSuccess={handleUploadSuccess}
        />
      </div>
    </>
  )
}
