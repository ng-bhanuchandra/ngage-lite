import React, { useEffect } from 'react'
import { cn } from "@/lib/utils"
import { Button } from "@/componentsv2/ui/button"
import { ScrollArea } from "@/componentsv2/ui/scroll-area"
import { 
  PlusCircle, 
  BarChart3, 
  Users, 
  Timer,
  ChevronRight,
  BarChart2,
  CheckCircle2,
  Clock,
  MessageCircle
} from 'lucide-react'
import { formatDistanceToNow, isValid } from 'date-fns'
import { Progress } from "@/componentsv2/ui/progress"
import { Card, CardContent } from "@/componentsv2/ui/card"
import { Badge } from "@/componentsv2/ui/badge"

interface QuestionOption {
  id: string
  text: string
  count: number
}

interface Question {
  id: string
  question: string
  options: QuestionOption[]
  totalResponses: number
  isActive: boolean
  createdAt: Date | string
  correctAnswer: string
}

interface LiveQAProps {
  questions: Question[]
  isHost?: boolean
  onCreateQuestion?: () => void
  onAnswerQuestion?: (questionId: string, optionId: string) => void
}

export function LiveQA({
  questions,
  isHost = false,
  onCreateQuestion,
  onAnswerQuestion
}: LiveQAProps) {
  // Store selected answers in a state variable as a key-value map (questionId -> optionId)
  const [selectedAnswers, setSelectedAnswers] = React.useState<Record<string, string>>({})

  // Calculate percentages for options
  const getOptionPercentage = (count: number, total: number) => {
    if (total === 0) return 0
    return Math.round((count / total) * 100)
  }

  // Format date with validation
  const formatDate = (date: Date | string) => {
    try {
      const dateObj = typeof date === 'string' ? new Date(date) : date
      if (!isValid(dateObj)) return 'Invalid date'
      return formatDistanceToNow(dateObj, { addSuffix: true })
    } catch (error) {
      return 'Invalid date'
    }
  }

  // Get the highest voted option
  const getHighestVotedOption = (options: QuestionOption[]) => {
    return options.reduce((prev, current) => 
      (prev.count > current.count) ? prev : current
    )
  }

  const handleCreateQuestion = () => {
    if (onCreateQuestion) {
      onCreateQuestion()
    } else {
      console.log('No onCreateQuestion handler provided')
    }
  }

  const handleAnswerQuestion = (questionId: string, optionId: string) => {
    if(selectedAnswers[questionId]) return; // To capture only one attempt
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: optionId
    }))
    if (onAnswerQuestion) {
      onAnswerQuestion(questionId, optionId)
    } else {
      console.log('No onAnswerQuestion handler provided')
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header Section */}
      <div className="flex-none p-4 border-b flex items-center justify-between bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
            <MessageCircle className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-1">Live Q&A</h3>
            <p className="text-sm text-muted-foreground">
              {isHost ? "Create and monitor questions" : "Answer questions from the host"}
            </p>
          </div>
        </div>
        {isHost && (
          <Button 
            onClick={handleCreateQuestion} 
            className="gap-2"
            size="sm"
          >
            <PlusCircle className="h-4 w-4" />
            New Question
          </Button>
        )}
      </div>

      {/* Questions List */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-4 space-y-4">
          {!questions || questions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[200px] text-center">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <h4 className="text-lg font-medium mb-2">No Active Questions</h4>
              <p className="text-sm text-muted-foreground max-w-[300px]">
                {isHost 
                  ? "Create a new question to start gathering responses from participants."
                  : "Wait for the host to post questions."}
              </p>
            </div>
          ) : (
            questions.map((question) => (
              <Card 
                key={question.id} 
                className={cn(
                  "border shadow-sm transition-all duration-200",
                  question.isActive 
                    ? "bg-card hover:shadow-md" 
                    : "bg-muted/30"
                )}
              >
                <CardContent className="p-4">
                  {/* Question Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={question.isActive ? "default" : "secondary"} className="gap-1 h-5">
                          {question.isActive ? (
                            <>
                              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                              Active
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              Ended
                            </>
                          )}
                        </Badge>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(question.createdAt)}
                        </span>
                      </div>
                      <h4 className="text-base font-medium leading-tight">{question.question}</h4>
                    </div>
                    {isHost && (
                      <Button variant="outline" size="sm" className="h-7 gap-1 text-xs">
                        Details
                        <ChevronRight className="h-3 w-3" />
                      </Button>
                    )}
                  </div>

                  {/* Metrics Section for Host - More Compact */}
                  {isHost && (
                    <div className="flex gap-4 mb-4 pb-4 border-b">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-muted/50 flex items-center justify-center">
                          <Users className="h-4 w-4 text-foreground/70" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Responses</p>
                          <p className="text-sm font-semibold">{question.totalResponses}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-muted/50 flex items-center justify-center">
                          <BarChart2 className="h-4 w-4 text-foreground/70" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Participation</p>
                          <p className="text-sm font-semibold">78%</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-muted/50 flex items-center justify-center">
                          <Timer className="h-4 w-4 text-foreground/70" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Avg. Time</p>
                          <p className="text-sm font-semibold">12s</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Options Section */}
                  <div className="space-y-2">
                    {question.options?.map((option) => {
                      const percentage = getOptionPercentage(option.count, question.totalResponses)
                      const isHighestVoted = isHost && 
                        getHighestVotedOption(question.options).id === option.id
                      const { correctAnswer, id } = question;
                      const selectedAnswerIndex = selectedAnswers[id] || null;
                      const selectedAnswer = selectedAnswerIndex ? question.options.find(option => option.id === selectedAnswerIndex).text : "";
                      const isCorrect = selectedAnswer && selectedAnswer === correctAnswer;
                      
                      return (
                        <div 
                          key={option.id} 
                          className={cn(
                            "p-3 border rounded-lg transition-all duration-200 hover:bg-primary/10 cursor-pointer",
                            isHighestVoted ? "border-primary/30 bg-primary/5" : "border-input",
                            !isHost && selectedAnswer === option.text && (isCorrect ? "bg-green-600 text-white hover:bg-green-600" : "bg-red-600 text-white hover:bg-red-600")
                          )}
                          onClick={() => handleAnswerQuestion(question.id, option.id)}
                        >
                          <div className={cn("flex items-center justify-between", isHost ? "mb-2" : "")}>
                            <div className="flex items-center gap-2 flex-1">
                              {!isHost && question.isActive ? (
                                <span className="text-sm">
                                  {option.text}
                                </span>
                              ) : (
                                <div className="flex-1">
                                  <span className="text-sm">
                                    {option.text}
                                    {isHighestVoted && (
                                      <Badge variant="secondary" className="ml-2 text-[10px]">
                                        Most Selected
                                      </Badge>
                                    )}
                                  </span>
                                </div>
                              )}
                              {isHost && (
                                <span className="text-sm font-medium w-12 text-right">
                                  {percentage}%
                                </span>
                              )}
                            </div>
                          </div>
                          {isHost && (
                            <>
                              <Progress 
                                value={percentage} 
                                className={cn(
                                  "h-1.5",
                                  isHighestVoted ? "bg-primary/20" : "bg-muted"
                                )}
                              />
                              <div className="mt-1 text-xs text-muted-foreground">
                                {option.count} {option.count === 1 ? 'response' : 'responses'}
                              </div>
                            </>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  )
} 