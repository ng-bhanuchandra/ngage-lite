import { Dialog, DialogContent } from "@/componentsv2/ui/dialog";
import { LiveQA } from "@/componentsv2/molecules/LiveQA";

interface QuizData {
  question: string;
  options: string[];
  answer: string;
}
interface LiveQAOverlayProps {
  quizData: QuizData[];
  timestamp: Date;
  isOpen: boolean;
  onClose: () => void;
}

interface QuestionOption {
  id: string;
  text: string;
  count: number;
}

interface Question {
  id: string;
  question: string;
  options: QuestionOption[];
  totalResponses: number;
  isActive: boolean;
  createdAt: Date | string;
  correctAnswer: string;
}

/**
 * Transforms question data to match the Question interface format
 * @param sourceData Array of basic question objects
 * @returns Array of properly formatted Question objects
 */
const transformToQuestionFormat = (
  sourceData: QuizData[],
  timestamp: Date
): Question[] => {
  return sourceData.map((item, index) => {
    // Transform string options to QuestionOption objects
    const formattedOptions = item.options.map((option, optIndex) => ({
      id: (optIndex + 1).toString(),
      text: option,
      count: Math.floor(Math.random() * 10) + 1, // Generate random count for demo
    }));

    // Calculate total responses based on option counts
    const totalResponses = formattedOptions.reduce(
      (sum, opt) => sum + opt.count,
      0
    );

    return {
      id: (index + 1).toString(),
      question: item.question,
      options: formattedOptions,
      totalResponses: totalResponses,
      isActive: true,
      createdAt: timestamp,
      correctAnswer: item.options.find(
        (option) => option.charAt(0) === item.answer
      ),
    };
  });
};

export function LiveQAOverlay({
  quizData,
  timestamp,
  isOpen,
  onClose,
}: LiveQAOverlayProps) {
  // Transform the quizData to match the required Question format
  const formattedQuestions = transformToQuestionFormat(quizData, timestamp);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl h-[80vh] flex flex-col p-0">
        <LiveQA questions={formattedQuestions} />
      </DialogContent>
    </Dialog>
  );
}
