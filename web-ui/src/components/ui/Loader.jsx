import React from 'react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';
import * as Progress from '@radix-ui/react-progress';

const LoaderSizes = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
    xl: 'h-12 w-12',
};

/**
 * Centered page loader component
 * @param {Object} props - Component props
 * @param {string} [props.text='Loading...'] - Text to display under the loader
 * @param {'sm'|'md'|'lg'|'xl'} [props.size='md'] - Size of the spinner
 * @param {boolean} [props.showProgress=false] - Whether to show a progress bar
 * @param {number} [props.progress=0] - Progress value (0-100)
 * @param {string} [props.className] - Additional CSS classes
 */
const Loader = ({
    text = 'Loading...',
    size = 'md',
    showProgress = false,
    progress = 0,
    className
}) => {
    return (
        <div className={cn(
            'fixed inset-0 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm z-50',
            className
        )}>
            <div className="flex flex-col items-center gap-4">
                <Loader2 className={cn('animate-spin text-primary', LoaderSizes[size])} />

                {text && (
                    <p className="text-sm text-muted-foreground font-medium">{text}</p>
                )}

                {showProgress && (
                    <div className="w-48">
                        <Progress.Root
                            className="relative overflow-hidden h-2 w-full rounded-full bg-secondary"
                            value={progress}
                        >
                            <Progress.Indicator
                                className="bg-primary h-full transition-all duration-300 ease-in-out rounded-full"
                                style={{ transform: `translateX(-${100 - progress}%)` }}
                            />
                        </Progress.Root>
                        <p className="text-xs text-center mt-1 text-muted-foreground">{Math.round(progress)}%</p>
                    </div>
                )}
            </div>
        </div>
    );
};

/**
 * Simple inline spinner component
 */
export const Spinner = ({ size = 'sm', className }) => {
    return (
        <Loader2 className={cn('animate-spin', LoaderSizes[size], className)} />
    );
};

export default Loader;