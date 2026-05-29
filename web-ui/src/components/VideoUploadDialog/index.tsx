import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/componentsv2/ui/dialog';
import {
  Upload,
  AlertCircle,
  X,
  FileVideo,
  Check,
  Info,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/componentsv2/ui/button';
import { fetchPresignedUploadUrl, registerUploadedVideo } from 'src/api/recordings';
import React, {
  useState,
  useRef,
  useEffect,
  ChangeEvent,
  KeyboardEvent,
  MouseEvent,
} from 'react';
import { v4 as uuidv4 } from 'uuid';

// Supported video formats with extensions and MIME types
const SUPPORTED_FORMATS = [
  { ext: 'mp4', mime: 'video/mp4' },
  // { ext: 'webm', mime: 'video/webm' },
  // { ext: 'mov', mime: 'video/quicktime' },
  // { ext: 'avi', mime: 'video/x-msvideo' }
];

const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB
const MAX_DURATION = 120 * 60; // 120 minutes
const MAX_RETRY_ATTEMPTS = 2;

type VideoUploadDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploadSuccess: (sessionId: string) => void;
};

type SupportedFormat = {
  ext: string;
  mime: string;
};

type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

const VideoUploadDialog: React.FC<VideoUploadDialogProps> = ({
  open,
  onOpenChange,
  onUploadSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [uploading, setUploading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string>('');
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>('idle');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dropAreaRef = useRef<HTMLDivElement | null>(null);
  const [uploadAttempts, setUploadAttempts] = useState<number>(0);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Validate file format
  const isValidFileType = (file: File): boolean => {
    return SUPPORTED_FORMATS.some(
      (format: SupportedFormat) =>
        file.type === format.mime ||
        file.name.toLowerCase().endsWith(`.${format.ext}`)
    );
  };

  // Clean up resources when component unmounts
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview]);

  // Handle drag and drop events
  useEffect(() => {
    const dropArea = dropAreaRef.current;
    if (!dropArea) return;

    const preventDefault = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const highlight = () =>
      dropArea.classList.add('border-primary', 'bg-primary/5');
    const unhighlight = () =>
      dropArea.classList.remove('border-primary', 'bg-primary/5');

    const handleDrop = (e: DragEvent) => {
      preventDefault(e);
      unhighlight();
      if (uploading) return;
      const dt = e.dataTransfer;
      const files = dt?.files;
      if (files && files.length) handleFile(files[0]);
    };

    dropArea.addEventListener('dragenter', preventDefault);
    dropArea.addEventListener('dragover', preventDefault);
    dropArea.addEventListener('dragenter', highlight);
    dropArea.addEventListener('dragover', highlight);
    dropArea.addEventListener('dragleave', unhighlight);
    dropArea.addEventListener('drop', handleDrop);

    return () => {
      dropArea.removeEventListener('dragenter', preventDefault);
      dropArea.removeEventListener('dragover', preventDefault);
      dropArea.removeEventListener('dragenter', highlight);
      dropArea.removeEventListener('dragover', highlight);
      dropArea.removeEventListener('dragleave', unhighlight);
      dropArea.removeEventListener('drop', handleDrop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploading]);

  const resetVideoElement = () => {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.removeAttribute('src');
      videoRef.current.load();
    }
  };

  const handleFile = (selectedFile: File | null) => {
    if (!selectedFile) return;
    setError('');
    setUploadStatus('idle');
    setUploadAttempts(0);

    if (!selectedFile.type.startsWith('video/')) {
      setError('Please select a valid video file');
      return;
    }
    if (!isValidFileType(selectedFile)) {
      const formats = SUPPORTED_FORMATS.map((f) => f.ext.toUpperCase()).join(', ');
      setError(`Unsupported file format. Please use ${formats}`);
      return;
    }
    if (selectedFile.size > MAX_FILE_SIZE) {
      setError(`File size exceeds ${MAX_FILE_SIZE / (1024 * 1024)}MB limit`);
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    resetVideoElement();
    setFile(selectedFile);

    const url = URL.createObjectURL(selectedFile);
    setPreview(url);

    if (videoRef.current) {
      videoRef.current.src = url;
      videoRef.current.onerror = () => {
        setError('Unable to preview video. The file might be corrupted.');
        URL.revokeObjectURL(url);
        setPreview('');
        setFile(null);
      };
      videoRef.current.onloadedmetadata = () => {
        const duration = Math.round(videoRef.current?.duration || 0);
        setVideoDuration(duration);
        if (duration > MAX_DURATION) {
          setError(
            `Video duration exceeds the maximum limit of ${MAX_DURATION / 60} minutes`
          );
        }
      };
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  };

  const handleUpload = () => {
    console.log('coming soon..')
  }

  const handleClose = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    if (preview) URL.revokeObjectURL(preview);
    resetVideoElement();
    setFile(null);
    setPreview('');
    setError('');
    setProgress(0);
    setUploadStatus('idle');
    setUploadAttempts(0);
    onOpenChange(false);
  };

  const handleRemoveVideo = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (preview) URL.revokeObjectURL(preview);
    resetVideoElement();
    setFile(null);
    setPreview('');
    setError('');
    setProgress(0);
    setUploadStatus('idle');
    setUploadAttempts(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDuration = (seconds: number): string => {
    if (!seconds || seconds <= 0) return '00:00';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(
        2,
        '0'
      )}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const supportedFormatsString = SUPPORTED_FORMATS.map((f) =>
    f.ext.toUpperCase()
  ).join(', ');

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => !uploading && onOpenChange(isOpen)}
    >
      <DialogContent className="sm:max-w-md w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Upload Video</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-3">
          {/* Video preview */}
          {preview ? (
            <div className="relative aspect-video bg-black rounded-md overflow-hidden group">
              <video
                src={preview}
                className="w-full h-full object-contain"
                controls
                ref={videoRef}
                onError={() =>
                  setError('Video preview failed. The file might be corrupted.')
                }
              />
              {!uploading && uploadStatus !== 'success' && (
                <button
                  className="absolute top-2 right-2 bg-black/70 text-white p-1.5 rounded-full opacity-70 hover:opacity-100 transition-opacity"
                  onClick={handleRemoveVideo}
                  aria-label="Remove video"
                  type="button"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <div
              ref={dropAreaRef}
              className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-md p-8 text-center cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors"
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e: KeyboardEvent<HTMLDivElement>) =>
                e.key === 'Enter' && fileInputRef.current?.click()
              }
              tabIndex={0}
              role="button"
              aria-label="Click to select a video"
            >
              <div className="flex flex-col items-center justify-center space-y-2">
                <div className="p-3 bg-primary/10 rounded-full">
                  <FileVideo className="h-8 w-8 text-primary" />
                </div>
                <p className="text-sm font-medium">
                  Click to select a video
                </p>
                <p className="text-xs text-muted-foreground">
                  {supportedFormatsString} (max {MAX_FILE_SIZE / (1024 * 1024)}MB)
                </p>
              </div>
            </div>
          )}

          <input
            type="file"
            ref={fileInputRef}
            id="video-file-input"
            accept={SUPPORTED_FORMATS.map((f) => f.mime).join(',')}
            className="hidden"
            onChange={handleFileSelect}
            disabled={uploading}
            aria-label="Select video file"
          />

          {/* File info */}
          {file && (
            <div className="bg-muted/30 p-3 rounded-md text-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileVideo className="h-4 w-4 text-primary" />
                  <span className="font-medium truncate max-w-[200px]">
                    {file.name}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {formatFileSize(file.size)}
                </span>
              </div>
              {videoDuration > 0 && (
                <div className="text-xs text-muted-foreground mt-1">
                  Duration: {formatDuration(videoDuration)}
                </div>
              )}
            </div>
          )}

          {/* Requirements info */}
          {!file && !error && (
            <div className="flex items-start gap-2 p-3 text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400 rounded-md text-xs">
              <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">Video requirements:</p>
                <ul className="list-disc list-inside mt-1 ml-1 space-y-0.5">
                  <li>Supported formats: {supportedFormatsString}</li>
                  <li>
                    Maximum file size: {MAX_FILE_SIZE / (1024 * 1024)}MB
                  </li>
                  <li>Maximum duration: {MAX_DURATION / 60} minutes</li>
                </ul>
              </div>
            </div>
          )}

          {/* Error message with retry button if appropriate */}
          {error && (
            <div className="flex items-start gap-2 p-3 text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400 rounded-md text-sm">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p>{error}</p>
                {uploadStatus === 'error' &&
                  uploadAttempts >= MAX_RETRY_ATTEMPTS &&
                  file && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2 bg-red-50 dark:bg-red-900/20 border-red-200 text-red-600 hover:text-red-700 hover:bg-red-100"
                      onClick={() => {
                        setUploadAttempts(0);
                        handleUpload();
                      }}
                    >
                      <RefreshCw className="h-3 w-3 mr-1" />
                      Try again
                    </Button>
                  )}
              </div>
            </div>
          )}

          {/* Upload progress */}
          {uploading && (
            <div className="space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="font-medium">
                  {uploadAttempts > 0
                    ? `Retrying upload (Attempt ${
                        uploadAttempts + 1
                      }/${MAX_RETRY_ATTEMPTS + 1})...`
                    : 'Uploading video...'}
                </span>
                <span className="text-primary font-medium">
                  {Math.round(progress)}%
                </span>
              </div>
              <div className="h-2.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300 rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground text-center animate-pulse">
                Please don't close this window
              </p>
            </div>
          )}

          {/* Success state */}
          {uploadStatus === 'success' && (
            <div className="flex items-center gap-2 p-3 text-green-600 bg-green-50 dark:bg-green-900/20 dark:text-green-400 rounded-md text-sm">
              <Check className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <p>Video uploaded successfully!</p>
            </div>
          )}
        </div>

        <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={uploading}
            className="w-full sm:w-auto"
          >
            {uploadStatus === 'success' ? 'Close' : 'Cancel'}
          </Button>
          {uploadStatus !== 'success' && (
            <Button
              onClick={handleUpload}
              disabled={!file || uploading || videoDuration > MAX_DURATION}
              className={`w-full ml-2 sm:w-auto ${
                progress === 100 ? 'bg-green-600 hover:bg-green-700' : ''
              }`}
            >
              {uploading
                ? `Uploading (${Math.round(progress)}%)`
                : uploadStatus === 'error'
                ? 'Retry Upload'
                : 'Upload Video'}
            </Button>
          )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
export default VideoUploadDialog;