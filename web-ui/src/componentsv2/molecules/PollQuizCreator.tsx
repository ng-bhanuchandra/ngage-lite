
import React, { useState } from "react"
import { Button } from "@/componentsv2/ui/button"
import { Input } from "@/componentsv2/ui/input"
import { Textarea } from "@/componentsv2/ui/textarea"
import {
  Plus,
  X,
  Trash2,
  ChevronDown,
  ChevronUp,
  Check,
  Clock,
  AlertCircle
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/componentsv2/ui/select"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/componentsv2/ui/tooltip"
import { generate10DigitNumber } from "src/utils/Helpers"
import { PollQuizItem, PollQuizQuestion } from "src/components/PollQuizList"


interface PollQuizCreatorProps {
  onCancel: () => void;
  onSave: (item: PollQuizItem) => void;
  savedItems?: PollQuizItem[]; // Previously saved items
}


/**
 * PollQuizCreator - A component for creating polls and quizzes
 * 
 * This component provides an intuitive interface for creating polls and quizzes
 * with multiple questions and options. It supports both single and multiple choice
 * questions, time limits, and various settings.
 */
export function PollQuizCreator({ onCancel, onSave, savedItems = [] }: PollQuizCreatorProps) {
  // Mode for the creator (create new, use existing, import)
  const [creatorMode, setCreatorMode] = useState<'create' | 'existing' | 'import'>('create');

  const [selectedSavedItemId, setSelectedSavedItemId] = useState<string | null>(null)
  // State for the poll/quiz item
  const [itemType, setItemType] = useState<'poll' | 'quiz'>('poll')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [questions, setQuestions] = useState<PollQuizQuestion[]>([
    {
      id: String(generate10DigitNumber()),
      question: '',
      options: [
        { id: String(generate10DigitNumber()), value: '', isCorrect: false, votes: 0, selected: false },
        { id: String(generate10DigitNumber()), value: '', isCorrect: false, votes: 0, selected: false }
      ],
      type: 'single',
      timeLimit: 30,
      totalVotes: 0
    }
  ])
  const [settings, setSettings] = useState({
    showResults: true,
    allowRevote: false,
    anonymous: false,
    // New display timing settings
    displayTiming: 'immediate' as 'immediate' | 'scheduled' | 'manual',
    scheduledDelay: 10, // Default 10 seconds
    // New display location settings
    displayLocation: 'overlay' as 'overlay' | 'sidebar' | 'tab'
  })

  // State for UI
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0)
  // const [showSettings, setShowSettings] = useState(false)
  const [errors, setErrors] = useState<{
    title?: string;
    questions?: { [key: string]: { text?: string; options?: string } }
  }>({})

  // Add a new question
  // const handleAddQuestion = () => {
  //   const newQuestion: PollQuizQuestion = {
  //     id: String(generate10DigitNumber()),
  //     text: '',
  //     options: [
  //       { id: String(generate10DigitNumber()), text: '', isCorrect: false },
  //       { id: String(generate10DigitNumber()), text: '', isCorrect: false }
  //     ],
  //     type: 'single',
  //     timeLimit: 30
  //   }

  //   setQuestions([...questions, newQuestion])
  //   setActiveQuestionIndex(questions.length) // Set focus to the new question
  // }

  // Remove a question
  const handleRemoveQuestion = (index: number) => {
    if (questions.length <= 1) return // Don't remove the last question

    const newQuestions = [...questions]
    newQuestions.splice(index, 1)
    setQuestions(newQuestions)

    // Adjust active question index if needed
    if (activeQuestionIndex >= newQuestions.length) {
      setActiveQuestionIndex(newQuestions.length - 1)
    }

    // Clear any errors for this question
    if (errors.questions && errors.questions[questions[index].id]) {
      const newErrors = { ...errors }
      delete newErrors.questions?.[questions[index].id]
      setErrors(newErrors)
    }
  }

  // Update question text
  const handleQuestionTextChange = (index: number, text: string) => {
    const newQuestions = [...questions]
    newQuestions[index].question = text
    setQuestions(newQuestions)

    // Clear error if text is not empty
    if (text && errors.questions?.[newQuestions[index].id]?.text) {
      const newErrors = { ...errors }
      if (newErrors.questions?.[newQuestions[index].id]) {
        delete newErrors.questions[newQuestions[index].id].text
        if (Object.keys(newErrors.questions[newQuestions[index].id]).length === 0) {
          delete newErrors.questions[newQuestions[index].id]
        }
      }
      setErrors(newErrors)
    }
  }

  // Update question type
  const handleQuestionTypeChange = (index: number, type: 'single' | 'multiple') => {
    const newQuestions = [...questions]
    newQuestions[index].type = type
    setQuestions(newQuestions)
  }

  // Update question time limit
  const handleQuestionTimeLimitChange = (index: number, timeLimit: number) => {
    const newQuestions = [...questions]
    newQuestions[index].timeLimit = timeLimit
    setQuestions(newQuestions)
  }

  // Add a new option to a question
  const handleAddOption = (questionIndex: number) => {
    const newQuestions = [...questions]
    newQuestions[questionIndex].options.push({
      id: String(generate10DigitNumber()),
      value: '',
      isCorrect: false,
      votes: 0,
      selected: false
    })
    setQuestions(newQuestions)
  }

  // Remove an option from a question
  const handleRemoveOption = (questionIndex: number, optionIndex: number) => {
    if (questions[questionIndex].options.length <= 2) return // Don't remove if only 2 options

    const newQuestions = [...questions]
    newQuestions[questionIndex].options.splice(optionIndex, 1)
    setQuestions(newQuestions)
  }

  // Update option text
  const handleOptionTextChange = (questionIndex: number, optionIndex: number, text: string) => {
    const newQuestions = [...questions]
    newQuestions[questionIndex].options[optionIndex].value = text
    setQuestions(newQuestions)

    // Clear options error if all options have text
    if (text && errors.questions?.[newQuestions[questionIndex].id]?.options) {
      const allOptionsFilled = newQuestions[questionIndex].options.every(o => o.value.trim() !== '')
      if (allOptionsFilled) {
        const newErrors = { ...errors }
        if (newErrors.questions?.[newQuestions[questionIndex].id]) {
          delete newErrors.questions[newQuestions[questionIndex].id].options
          if (Object.keys(newErrors.questions[newQuestions[questionIndex].id]).length === 0) {
            delete newErrors.questions[newQuestions[questionIndex].id]
          }
        }
        setErrors(newErrors)
      }
    }
  }

  // Toggle correct answer for quiz options
  const handleToggleCorrect = (questionIndex: number, optionIndex: number) => {
    if (itemType !== 'quiz') return // Only for quizzes

    const newQuestions = [...questions]
    const question = newQuestions[questionIndex]

    if (question.type === 'single') {
      // For single choice, only one option can be correct
      question.options.forEach((option, i) => {
        option.isCorrect = i === optionIndex
      })
    } else {
      // For multiple choice, toggle the current option
      question.options[optionIndex].isCorrect = !question.options[optionIndex].isCorrect
    }

    setQuestions(newQuestions)
  }

  // Move question up or down
  const handleMoveQuestion = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === questions.length - 1)
    ) {
      return; // Can't move beyond boundaries
    }

    const newQuestions = [...questions];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    // Swap questions
    const temp = newQuestions[index];
    newQuestions[index] = newQuestions[targetIndex];
    newQuestions[targetIndex] = temp;

    setQuestions(newQuestions);
    setActiveQuestionIndex(targetIndex); // Follow the moved question
  }

  // Validate the form before saving
  const validateForm = (): boolean => {
    const newErrors: {
      title?: string;
      questions?: { [key: string]: { text?: string; options?: string } }
    } = {}

    // Validate title
    if (!title.trim()) {
      newErrors.title = 'Title is required'
    }

    // Validate questions
    const questionErrors: { [key: string]: { text?: string; options?: string } } = {}

    questions.forEach((question) => {
      const errors: { text?: string; options?: string } = {}

      // Check question text
      if (!question.question.trim()) {
        errors.text = 'Question text is required'
      }

      // Check options
      const emptyOptions = question.options.some(option => !option.value.trim())
      if (emptyOptions) {
        errors.options = 'All options must have text'
      }

      // For quizzes, check if at least one option is marked as correct
      if (itemType === 'quiz' && !question.options.some(option => option.isCorrect)) {
        errors.options = 'At least one correct answer must be selected'
      }

      if (Object.keys(errors).length > 0) {
        questionErrors[question.id] = errors
      }
    })

    if (Object.keys(questionErrors).length > 0) {
      newErrors.questions = questionErrors
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Load a saved item
  // const loadSavedItem = (itemId: string) => {
  //   const item = availableSavedItems.find(i => i.id === itemId);
  //   if (!item) return;

  //   setItemType(item.type);
  //   setTitle(item.title);
  //   setDescription(item.description);
  //   setQuestions(item.questions);
  //   // Ensure scheduledDelay has a default value
  //   setSettings({
  //     ...item.settings,
  //     scheduledDelay: item.settings.scheduledDelay ?? 10
  //   });
  //   setCreatorMode('create'); // Switch to edit mode
  //   setSelectedSavedItemId(null);
  // }

  // Handle import from file
  // const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
  //   const file = event.target.files?.[0];
  //   if (!file) return;

  //   const reader = new FileReader();
  //   reader.onload = (e) => {
  //     try {
  //       const importedData = JSON.parse(e.target?.result as string);
  //       if (importedData.type && importedData.title && importedData.questions) {
  //         setItemType(importedData.type);
  //         setTitle(importedData.title);
  //         setDescription(importedData.description || '');
  //         setQuestions(importedData.questions);
  //         // Ensure scheduledDelay has a default value if it's undefined
  //         const importedSettings = importedData.settings || {};
  //         setSettings({
  //           ...settings,
  //           ...importedSettings,
  //           scheduledDelay: importedSettings.scheduledDelay ?? settings.scheduledDelay
  //         });
  //         setCreatorMode('create'); // Switch to edit mode
  //       } else {
  //         alert('Invalid file format. Could not import poll/quiz.');
  //       }
  //     } catch (error) {
  //       alert('Error importing file. Please check the file format.');
  //     }
  //   };
  //   reader.readAsText(file);
  // }

  // Reset form to create a new poll/quiz
  // const resetForm = () => {
  //   setItemType('poll');
  //   setTitle('');
  //   setDescription('');
  //   setQuestions([{
  //     id: String(generate10DigitNumber()),
  //     text: '',
  //     options: [
  //       { id: String(generate10DigitNumber()), text: '', isCorrect: false },
  //       { id: String(generate10DigitNumber()), text: '', isCorrect: false }
  //     ],
  //     type: 'single',
  //     timeLimit: 30
  //   }]);
  //   setActiveQuestionIndex(0);
  //   setErrors({});
  // }

  // Handle save
  const handleSave = () => {
    if (!validateForm()) return

    const newItem: PollQuizItem = {
      id: String(generate10DigitNumber()),
      type: itemType,
      title,
      description,
      questions,
      createdAt: new Date(),
      status: 'draft',
      settings
    }

    onSave(newItem)
  }

  return (
    <div className="py-4 max-h-[calc(100vh-180px)] overflow-y-auto">
      <div className="mb-4">
        <div className="space-y-4">
          <div>
            <Input
              placeholder="Enter title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value)
                if (e.target.value && errors.title) {
                  setErrors({ ...errors, title: undefined })
                }
              }}
              className={cn(
                "mb-2",
                errors.title && "border-red-500 focus-visible:ring-red-500"
              )}
            />
            {errors.title && (
              <p className="text-xs text-red-500 mb-2">{errors.title}</p>
            )}

            <Textarea
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="resize-none h-20 text-sm"
            />
          </div>

          <div className="border rounded-lg overflow-hidden bg-white shadow-sm">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium shadow-sm",
                    itemType === 'poll'
                      ? "bg-blue-100 text-blue-700"
                      : "bg-purple-100 text-purple-700"
                  )}>
                    {activeQuestionIndex + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-medium">Question</h3>
                    <p className="text-xs text-muted-foreground">Define your {itemType} question</p>
                  </div>
                </div>

                {/* <div className="flex items-center gap-1.5 bg-muted/20 p-1 rounded-lg">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={cn(
                            "h-8 w-8 rounded-md",
                            activeQuestionIndex === 0 ? "text-muted-foreground" : "hover:bg-muted/50"
                          )}
                          onClick={() => handleMoveQuestion(activeQuestionIndex, 'up')}
                          disabled={activeQuestionIndex === 0}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Move up</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={cn(
                            "h-8 w-8 rounded-md",
                            activeQuestionIndex === questions.length - 1 ? "text-muted-foreground" : "hover:bg-muted/50"
                          )}
                          onClick={() => handleMoveQuestion(activeQuestionIndex, 'down')}
                          disabled={activeQuestionIndex === questions.length - 1}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Move down</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <div className="w-px h-6 bg-muted mx-1"></div>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={cn(
                            "h-8 w-8 rounded-md",
                            questions.length <= 1 ? "text-muted-foreground" : "text-destructive hover:bg-destructive/10"
                          )}
                          onClick={() => handleRemoveQuestion(activeQuestionIndex)}
                          disabled={questions.length <= 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Delete question</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div> */}
              </div>

              <div className="mb-5">
                <div className="relative">
                  <Input
                    placeholder="Enter your question"
                    value={questions[activeQuestionIndex].question}
                    onChange={(e) => handleQuestionTextChange(activeQuestionIndex, e.target.value)}
                    className={cn(
                      "pl-4 py-3 h-auto text-sm shadow-sm",
                      itemType === 'poll' ? "focus-visible:ring-blue-500" : "focus-visible:ring-purple-500",
                      errors.questions?.[questions[activeQuestionIndex].id]?.text &&
                      "border-red-300 focus-visible:ring-red-500 bg-red-50/50"
                    )}
                  />
                  {questions[activeQuestionIndex].question && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-xs bg-muted/20 px-2 py-0.5 rounded-full">
                      <span className="text-muted-foreground">{questions[activeQuestionIndex].question.length}</span>
                      <span className="text-muted-foreground/50">chars</span>
                    </div>
                  )}
                </div>
                {errors.questions?.[questions[activeQuestionIndex].id]?.text && (
                  <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1.5">
                    <AlertCircle className="h-3 w-3" />
                    {errors.questions[questions[activeQuestionIndex].id].text}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-6 mb-5 p-4 bg-muted/10 rounded-lg border border-muted/50">
                <div>
                  <label className="text-xs font-medium mb-1.5 block flex items-center gap-1.5">
                    <div className={cn(
                      "w-4 h-4 rounded-full flex items-center justify-center",
                      itemType === 'poll' ? "bg-blue-100" : "bg-purple-100"
                    )}>
                      <Check className={cn("h-2.5 w-2.5", itemType === 'poll' ? "text-blue-600" : "text-purple-600")} />
                    </div>
                    Answer Type
                  </label>
                  <Select
                    value={questions[activeQuestionIndex].type}
                    onValueChange={(value) =>
                      handleQuestionTypeChange(activeQuestionIndex, value as 'single' | 'multiple')
                    }
                  >
                    <SelectTrigger className={cn(
                      "w-[160px] h-9 text-xs border-muted/50 shadow-sm",
                      itemType === 'poll' ? "focus:ring-blue-500" : "focus:ring-purple-500"
                    )}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="single" className="text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full border border-muted-foreground/50"></div>
                          Single Choice
                        </div>
                      </SelectItem>
                      {/* <SelectItem value="multiple" className="text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded border border-muted-foreground/50"></div>
                          Multiple Choice
                        </div>
                      </SelectItem> */}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-medium mb-1.5 block flex items-center gap-1.5">
                    <div className={cn(
                      "w-4 h-4 rounded-full flex items-center justify-center",
                      itemType === 'poll' ? "bg-blue-100" : "bg-purple-100"
                    )}>
                      <Clock className={cn("h-2.5 w-2.5", itemType === 'poll' ? "text-blue-600" : "text-purple-600")} />
                    </div>
                    Time Limit
                  </label>
                  <div className="flex items-center gap-2">
                    <Select
                      value={String(questions[activeQuestionIndex].timeLimit || 0)}
                      onValueChange={(value) =>
                        handleQuestionTimeLimitChange(activeQuestionIndex, parseInt(value))
                      }
                    >
                      <SelectTrigger className={cn(
                        "w-[120px] h-9 text-xs border-muted/50 shadow-sm",
                        itemType === 'poll' ? "focus:ring-blue-500" : "focus:ring-purple-500"
                      )}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="15" className="text-xs">15 seconds</SelectItem>
                        <SelectItem value="30" className="text-xs">30 seconds</SelectItem>
                        <SelectItem value="45" className="text-xs">45 seconds</SelectItem>
                        <SelectItem value="60" className="text-xs">1 minute</SelectItem>
                        <SelectItem value="120" className="text-xs">2 minutes</SelectItem>
                        <SelectItem value="180" className="text-xs">3 minutes</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="text-xs text-muted-foreground bg-muted/20 px-2 py-1 rounded-full">
                      {questions[activeQuestionIndex].timeLimit
                        ? questions[activeQuestionIndex].timeLimit >= 60
                          ? `${Math.floor(questions[activeQuestionIndex].timeLimit / 60)}m ${questions[activeQuestionIndex].timeLimit % 60}s`
                          : `${questions[activeQuestionIndex].timeLimit}s`
                        : "∞"
                      }
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium flex items-center gap-2">
                    <div className={cn(
                      "w-5 h-5 rounded-full flex items-center justify-center",
                      itemType === 'poll' ? "bg-blue-100" : "bg-purple-100"
                    )}>
                      <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                    </div>
                    Answer Options
                  </h4>
                  {errors.questions?.[questions[activeQuestionIndex].id]?.options && (
                    <p className="text-xs text-red-500 flex items-center gap-1.5">
                      <AlertCircle className="h-3 w-3" />
                      {errors.questions[questions[activeQuestionIndex].id].options}
                    </p>
                  )}
                </div>

                <div className="space-y-3 mt-3">
                  {questions[activeQuestionIndex].options.map((option, optionIndex) => (
                    <div
                      key={option.id}
                      className="flex items-center gap-2 group"
                    >
                      <div className="w-7 h-7 rounded-full bg-muted/30 flex items-center justify-center text-xs font-medium text-muted-foreground">
                        {String.fromCharCode(65 + optionIndex)}
                      </div>

                      {itemType === 'quiz' && (
                        <button
                          type="button"
                          onClick={() => handleToggleCorrect(activeQuestionIndex, optionIndex)}
                          className={cn(
                            "w-7 h-7 rounded-md border flex items-center justify-center transition-all",
                            option.isCorrect
                              ? "bg-green-100 border-green-300 text-green-700"
                              : "bg-white border-muted hover:bg-muted/10"
                          )}
                        >
                          {option.isCorrect ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            questions[activeQuestionIndex].type === 'single' ? (
                              <div className="w-3 h-3 rounded-full border-2 border-muted-foreground/40"></div>
                            ) : (
                              <div className="w-3 h-3 rounded border-2 border-muted-foreground/40"></div>
                            )
                          )}
                        </button>
                      )}

                      <div className="relative flex-1">
                        <Input
                          placeholder={`Option ${optionIndex + 1}`}
                          value={option.value}
                          onChange={(e) => handleOptionTextChange(activeQuestionIndex, optionIndex, e.target.value)}
                          className={cn(
                            "pr-8 shadow-sm border-muted/50",
                            itemType === 'poll' ? "focus-visible:ring-blue-500" : "focus-visible:ring-purple-500",
                            errors.questions?.[questions[activeQuestionIndex].id]?.options &&
                            !option.value.trim() &&
                            "border-red-300 focus-visible:ring-red-500 bg-red-50/50"
                          )}
                        />

                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-full absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleRemoveOption(activeQuestionIndex, optionIndex)}
                          disabled={questions[activeQuestionIndex].options.length <= 2}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "w-full mt-4 text-xs gap-1.5 border-dashed shadow-sm",
                    itemType === 'poll'
                      ? "text-blue-600 border-blue-200 hover:bg-blue-50"
                      : "text-purple-600 border-purple-200 hover:bg-purple-50"
                  )}
                  onClick={() => handleAddOption(activeQuestionIndex)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Option
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-6">
        <Button
          variant="outline"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSave}
        >
          Save {itemType === 'poll' ? 'Poll' : 'Quiz'}
        </Button>
      </div>
    </div>
  )
}
