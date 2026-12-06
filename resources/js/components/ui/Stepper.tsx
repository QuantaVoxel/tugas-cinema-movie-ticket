import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type StepStatus = 'completed' | 'current' | 'upcoming';

export interface StepItem {
    id: string;
    label: string;
    description?: string;
    status?: StepStatus;
    hasError?: boolean;
    errorMessage?: string;
    disabled?: boolean;
    icon?: ReactNode;
}

export interface StepperProps {
    steps: readonly StepItem[];
    currentStep: number;
    onStepClick?: (stepIndex: number, step: StepItem) => void;
    allowFutureClick?: boolean;
    size?: 'sm' | 'md';
    className?: string;
    ariaLabel?: string;
}

export function Stepper({
    steps,
    currentStep,
    onStepClick,
    allowFutureClick = false,
    size = 'md',
    className,
    ariaLabel = 'Langkah pengisian',
}: StepperProps) {
    const isCompact = size === 'sm';

    return (
        <nav aria-label={ariaLabel} className={cn('w-full', className)}>
            <ol className="flex w-full items-center gap-1.5 sm:gap-2.5">
                {steps.map((step, index) => {
                    const resolvedStatus: StepStatus =
                        step.status ??
                        (index < currentStep
                            ? 'completed'
                            : index === currentStep
                              ? 'current'
                              : 'upcoming');

                    const isCompleted = resolvedStatus === 'completed';
                    const isCurrent = resolvedStatus === 'current';
                    const isClickable =
                        Boolean(onStepClick) &&
                        !step.disabled &&
                        !isCurrent &&
                        (isCompleted || allowFutureClick || Boolean(step.hasError));

                    const isLast = index === steps.length - 1;
                    const connectorActive = isCompleted;

                    const indicatorNode = (
                        <span
                            className={cn(
                                'relative inline-flex shrink-0 items-center justify-center rounded-full font-bold transition-all duration-150 ease-out',
                                isCompact
                                    ? 'h-7 w-7 text-[11px]'
                                    : 'h-8 w-8 text-xs',
                                step.hasError
                                    ? isCurrent
                                        ? 'bg-[#E8402F] text-white shadow-[0_4px_12px_rgba(232,64,47,0.32)] ring-4 ring-[#E8402F]/18'
                                        : 'border border-[#E8402F]/40 bg-[#FFF5F4] text-[#C42D1E]'
                                    : isCurrent
                                      ? 'bg-[#E8402F] text-white shadow-[0_4px_12px_rgba(232,64,47,0.32)]'
                                      : isCompleted
                                        ? 'bg-[#3FA9D8] text-white'
                                        : 'bg-[#F3F4F6] text-[#8A8F98]',
                            )}
                            aria-hidden="true"
                        >
                            {step.hasError ? (
                                <svg
                                    width={isCompact ? 13 : 14}
                                    height={isCompact ? 13 : 14}
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M12 8v5" />
                                    <circle
                                        cx="12"
                                        cy="16.5"
                                        r="0.75"
                                        fill="currentColor"
                                    />
                                </svg>
                            ) : isCompleted ? (
                                <svg
                                    width={isCompact ? 13 : 14}
                                    height={isCompact ? 13 : 14}
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M5 12.5 9.5 17 19 7.5" />
                                </svg>
                            ) : (
                                (step.icon ?? index + 1)
                            )}
                        </span>
                    );

                    const labelNode = (
                        <span className="min-w-0 text-left">
                            <span
                                className={cn(
                                    'block truncate leading-tight transition-colors',
                                    isCompact ? 'text-xs' : 'text-[13px]',
                                    step.hasError
                                        ? 'font-semibold text-[#C42D1E]'
                                        : isCurrent
                                          ? 'font-bold text-[#23262D]'
                                          : isCompleted
                                            ? 'font-semibold text-[#23262D]'
                                            : 'font-medium text-[#8A8F98]',
                                )}
                            >
                                {step.label}
                            </span>
                            {step.description && (
                                <span
                                    className={cn(
                                        'mt-0.5 hidden truncate leading-tight sm:block',
                                        isCompact
                                            ? 'text-[10px]'
                                            : 'text-[11px]',
                                        step.hasError
                                            ? 'text-[#C42D1E]/85'
                                            : 'text-[#8A8F98]',
                                    )}
                                >
                                    {step.hasError && step.errorMessage
                                        ? step.errorMessage
                                        : step.description}
                                </span>
                            )}
                            {step.hasError && (
                                <span className="sr-only">
                                    {step.errorMessage
                                        ? `Error: ${step.errorMessage}`
                                        : 'Langkah ini memiliki kesalahan validasi'}
                                </span>
                            )}
                        </span>
                    );

                    return (
                        <li
                            key={step.id}
                            className={cn(
                                'flex min-w-0 items-center',
                                !isLast && 'flex-1',
                            )}
                        >
                            {isClickable ? (
                                <button
                                    type="button"
                                    onClick={() => onStepClick?.(index, step)}
                                    aria-invalid={step.hasError || undefined}
                                    title={
                                        step.hasError && step.errorMessage
                                            ? step.errorMessage
                                            : `Kembali ke langkah ${index + 1}: ${step.label}`
                                    }
                                    className={cn(
                                        'focus-ring-blue group inline-flex min-w-0 cursor-pointer items-center gap-2.5 rounded-[12px] px-2 py-1.5 transition-colors hover:bg-[#F3F4F6]',
                                        isCompact && 'gap-2 px-1.5 py-1',
                                    )}
                                >
                                    {indicatorNode}
                                    {labelNode}
                                </button>
                            ) : (
                                <div
                                    aria-current={
                                        isCurrent ? 'step' : undefined
                                    }
                                    aria-invalid={step.hasError || undefined}
                                    className={cn(
                                        'inline-flex min-w-0 items-center gap-2.5 rounded-[12px] px-2 py-1.5',
                                        isCompact && 'gap-2 px-1.5 py-1',
                                    )}
                                >
                                    {indicatorNode}
                                    {labelNode}
                                </div>
                            )}

                            {!isLast && (
                                <div
                                    aria-hidden="true"
                                    className={cn(
                                        'mx-1.5 h-[2px] min-w-4 flex-1 rounded-full transition-colors duration-200 sm:mx-2.5',
                                        connectorActive
                                            ? 'bg-[#6DBFE6]'
                                            : 'bg-[#EEF0F2]',
                                    )}
                                />
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
