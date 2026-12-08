import {
    useEffect,
    useId,
    useRef,
    useState,
    type ChangeEvent,
    type DragEvent,
} from 'react';
import { cn } from '@/lib/utils';

export interface FileUploaderProps {
    label?: string;
    accept?: string;
    maxSizeMb?: number;
    hint?: string;
    error?: string;
    value?: File | null;
    existingPreviewUrl?: string | null;
    onChange: (file: File | null) => void;
    disabled?: boolean;
    className?: string;
}

export function FileUploader({
    label,
    accept = 'image/jpeg,image/png,image/webp,application/pdf',
    maxSizeMb = 5,
    hint,
    error,
    value = null,
    existingPreviewUrl = null,
    onChange,
    disabled = false,
    className,
}: FileUploaderProps) {
    const inputId = useId();
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [localError, setLocalError] = useState<string | null>(null);
    const [objectUrl, setObjectUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!value || !value.type.startsWith('image/')) {
            setObjectUrl(null);
            return;
        }

        const nextUrl = URL.createObjectURL(value);
        setObjectUrl(nextUrl);

        return () => {
            URL.revokeObjectURL(nextUrl);
        };
    }, [value]);

    const handleFile = (file: File | null) => {
        if (!file) {
            setLocalError(null);
            onChange(null);
            return;
        }

        const maxBytes = maxSizeMb * 1024 * 1024;
        if (file.size > maxBytes) {
            setLocalError(`Ukuran berkas melebihi batas ${maxSizeMb} MB.`);
            return;
        }

        setLocalError(null);
        onChange(file);
    };

    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0] ?? null;
        handleFile(file);
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDragging(false);
        if (disabled) {
            return;
        }
        const file = event.dataTransfer.files?.[0] ?? null;
        handleFile(file);
    };

    const handleClear = () => {
        if (inputRef.current) {
            inputRef.current.value = '';
        }
        setLocalError(null);
        onChange(null);
    };

    const previewUrl = objectUrl ?? existingPreviewUrl;
    const displayError = error ?? localError;

    return (
        <div className={cn('space-y-1.5', className)}>
            {label && (
                <label
                    htmlFor={inputId}
                    className="block text-xs font-medium text-[var(--text-primary)]"
                >
                    {label}
                </label>
            )}

            <div
                onDragOver={(e) => {
                    e.preventDefault();
                    if (!disabled) {
                        setIsDragging(true);
                    }
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={cn(
                    'relative flex flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed bg-[var(--bg-elevated)] p-5 text-center transition-colors duration-150',
                    isDragging
                        ? 'border-[var(--accent-secondary-ink)] bg-[var(--accent-secondary-soft)]'
                        : 'border-[var(--border-control)] hover:border-[var(--accent-secondary-ink)]',
                    displayError &&
                        'border-[var(--status-danger-text)] bg-[var(--status-danger-bg)]',
                    disabled && 'cursor-not-allowed opacity-60',
                )}
            >
                <input
                    ref={inputRef}
                    id={inputId}
                    type="file"
                    accept={accept}
                    disabled={disabled}
                    onChange={handleInputChange}
                    className="sr-only"
                />

                {previewUrl ? (
                    <div className="flex w-full items-center gap-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 shadow-[var(--shadow-card)]">
                        <img
                            src={previewUrl}
                            alt="Pratinjau berkas"
                            className="h-14 w-14 shrink-0 rounded-[10px] object-cover"
                        />
                        <div className="min-w-0 flex-1 text-left">
                            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                {value?.name ?? 'Berkas terunggah'}
                            </p>
                            {value && (
                                <p className="text-[11px] text-[var(--text-muted)]">
                                    {(value.size / 1024).toFixed(0)} KB
                                </p>
                            )}
                        </div>
                        {value && (
                            <button
                                type="button"
                                onClick={handleClear}
                                className="focus-ring cursor-pointer rounded-[8px] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                            >
                                Hapus
                            </button>
                        )}
                    </div>
                ) : value ? (
                    <div className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-[var(--shadow-card)]">
                        <div className="min-w-0 text-left">
                            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                {value.name}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                                {(value.size / 1024).toFixed(0)} KB
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleClear}
                            className="focus-ring cursor-pointer rounded-[8px] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                            Hapus
                        </button>
                    </div>
                ) : null}

                <div className="flex flex-col items-center gap-1">
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => inputRef.current?.click()}
                        className="focus-ring cursor-pointer rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-[var(--shadow-card)] transition-all hover:-translate-y-px hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-elevated)]"
                    >
                        {value || existingPreviewUrl
                            ? 'Ganti Berkas'
                            : 'Pilih Berkas'}
                    </button>
                    <p className="text-[11px] text-[var(--text-muted)]">
                        Atau seret dan lepas di sini (maks. {maxSizeMb} MB)
                    </p>
                </div>
            </div>

            {displayError ? (
                <p className="text-xs font-medium text-[var(--status-danger-text)]">
                    {displayError}
                </p>
            ) : hint ? (
                <p className="text-xs text-[var(--text-muted)]">{hint}</p>
            ) : null}
        </div>
    );
}
