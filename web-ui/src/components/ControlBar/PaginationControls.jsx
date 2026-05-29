import { ChevronLeft, ChevronRight } from "lucide-react";

const PaginationControls = ({ pageNumber, setPageNumber, totalPages }) => {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="bg-black/70 backdrop-blur-md rounded-full px-4 py-2 shadow-lg">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setPageNumber?.(Math.max(1, pageNumber - 1));
          }}
          disabled={pageNumber === 1}
          className={`h-8 w-8 rounded-full flex items-center justify-center ${
            pageNumber === 1
              ? "pointer-events-none opacity-50"
              : "cursor-pointer hover:bg-white/10"
          }`}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-5 w-5 text-white" />
        </button>

        <span className="text-sm text-white font-medium px-3">
          {pageNumber} / {totalPages}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setPageNumber?.(Math.min(totalPages, pageNumber + 1));
          }}
          disabled={pageNumber === totalPages}
          className={`h-8 w-8 rounded-full flex items-center justify-center ${
            pageNumber === totalPages
              ? "pointer-events-none opacity-50"
              : "cursor-pointer hover:bg-white/10"
          }`}
          aria-label="Next page"
        >
          <ChevronRight className="h-5 w-5 text-white" />
        </button>
      </div>
    </div>
  );
};

export default PaginationControls;
