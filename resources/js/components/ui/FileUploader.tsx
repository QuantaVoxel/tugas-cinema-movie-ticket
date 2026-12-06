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
                    className="block text-xs font-medium text-[#23262D]"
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
                    'relative flex flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed bg-[#F8F8F9] p-5 text-center transition-colors duration-150',
                    isDragging
                        ? 'border-[#6DBFE6] bg-[#6DBFE6]/8'
                        : 'border-[#D5D8DD] hover:border-[#6DBFE6]',
                    displayError && 'border-[#C94132] bg-[#FFF9F8]',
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
                    <div className="flex w-full items-center gap-3 rounded-[12px] bg-white p-2.5 shadow-[0_4px_12px_rgba(30,40,60,0.06)]">
                        <img
                            src={previewUrl}
                            alt="Pratinjau berkas"
                            className="h-14 w-14 shrink-0 rounded-[10px] object-cover"
                        />
                        <div className="min-w-0 flex-1 text-left">
                            <p className="truncate text-xs font-semibold text-[#23262D]">
                                {value?.name ?? 'Berkas terunggah'}
                            </p>
                            {value && (
                                <p className="text-[11px] text-[#8A8F98]">
                                    {(value.size / 1024).toFixed(0)} KB
                                </p>
                            )}
                        </div>
                        {value && (
                            <button
                                type="button"
                                onClick={handleClear}
                                className="cursor-pointer rounded-[8px] bg-[#F3F4F6] px-2.5 py-1.5 text-xs font-medium text-[#6B7078] hover:bg-[#E8E9EC] hover:text-[#23262D]"
                            >
                                Hapus
                            </button>
                        )}
                    </div>
                ) : value ? (
                    <div className="flex w-full items-center justify-between gap-3 rounded-[12px] bg-white px-3.5 py-2.5 shadow-[0_4px_12px_rgba(30,40,60,0.06)]">
                        <div className="min-w-0 text-left">
                            <p className="truncate text-xs font-semibold text-[#23262D]">
                                {value.name}
                            </p>
                            <p className="text-[11px] text-[#8A8F98]">
                                {(value.size / 1024).toFixed(0)} KB
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleClear}
                            className="cursor-pointer rounded-[8px] bg-[#F3F4F6] px-2.5 py-1.5 text-xs font-medium text-[#6B7078] hover:bg-[#E8E9EC] hover:text-[#23262D]"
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
                        className="cursor-pointer rounded-[10px] bg-white px-3.5 py-2 text-xs font-semibold text-[#23262D] shadow-[0_2px_8px_rgba(30,40,60,0.06)] transition-transform hover:-translate-y-px"
                    >
                        {value || existingPreviewUrl
                            ? 'Ganti Berkas'
                            : 'Pilih Berkas'}
                    </button>
                    <p className="text-[11px] text-[#8A8F98]">
                        Atau seret dan lepas di sini (maks. {maxSizeMb} MB)
                    </p>
                </div>
            </div>

            {displayError ? (
                <p className="text-xs font-medium text-[#B83225]">
                    {displayError}
                </p>
            ) : hint ? (
                <p className="text-xs text-[#8A8F98]">{hint}</p>
            ) : null}
        </div>
    );
}
