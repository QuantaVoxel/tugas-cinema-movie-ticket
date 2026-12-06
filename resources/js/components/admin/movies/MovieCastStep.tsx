import { useEffect, useState, type ChangeEvent } from 'react';
import { Badge, Button, Input } from '@/components/ui';
import type { MovieStatus } from '@/types';
import type {
    CastFormRow,
    MovieFormData,
    MovieReadiness,
    SelectOption,
} from './types';

export interface MovieCastStepProps {
    data: MovieFormData;
    statusOptions: SelectOption[];
    errors: Record<string, string | undefined>;
    readiness: MovieReadiness;
    onAddCastRow: () => void;
    onRemoveCastRow: (localKey: string) => void;
    onUpdateCastRow: (localKey: string, patch: Partial<CastFormRow>) => void;
    onStatusChange: (status: MovieStatus) => void;
    onJumpToDetails: () => void;
}

const STATUS_DESCRIPTIONS: Record<MovieStatus, string> = {
    draft: 'Disimpan privat di admin; belum tampil di katalog pembeli.',
    coming_soon: 'Tampil di daftar segera tayang tanpa jadwal aktif.',
    now_playing: 'Tayang aktif dan siap dijadwalkan untuk pemesanan tiket.',
    archived: 'Diarsipkan dari katalog aktif pembeli.',
};

function CastAvatarThumb({
    file,
    existingUrl,
    actorName,
}: {
    file: File | null;
    existingUrl: string | null;
    actorName: string;
}) {
    const [objectUrl, setObjectUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!file || !file.type.startsWith('image/')) {
            setObjectUrl(null);
            return;
        }

        const nextUrl = URL.createObjectURL(file);
        setObjectUrl(nextUrl);

        return () => {
            URL.revokeObjectURL(nextUrl);
        };
    }, [file]);

    const src = objectUrl ?? existingUrl;
    const initials = actorName.trim()
        ? actorName.trim().slice(0, 2).toUpperCase()
        : 'MC';

    return (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F3F4F6] text-xs font-bold text-[#6B7078]">
            {src ? (
                <img
                    src={src}
                    alt={actorName || 'Avatar pemeran'}
                    className="h-full w-full object-cover"
                />
            ) : (
                initials
            )}
        </div>
    );
}

export function MovieCastStep({
    data,
    statusOptions,
    errors,
    readiness,
    onAddCastRow,
    onRemoveCastRow,
    onUpdateCastRow,
    onStatusChange,
    onJumpToDetails,
}: MovieCastStepProps) {
    const handleCastAvatarInput = (
        localKey: string,
        event: ChangeEvent<HTMLInputElement>,
    ) => {
        const file = event.target.files?.[0] ?? null;
        if (!file) {
            return;
        }

        onUpdateCastRow(localKey, {
            avatar: file,
            remove_avatar: false,
        });
    };

    const checklistItems = [
        {
            key: 'synopsis',
            label: '1. Sinopsis film',
            done: readiness.hasSynopsis,
            detail: readiness.hasSynopsis ? 'Lengkap' : 'Belum diisi',
            requiredForNowPlaying: true,
            onFix: onJumpToDetails,
            fixLabel: 'Isi di Langkah 2',
        },
        {
            key: 'duration',
            label: '2. Durasi (> 0 menit)',
            done: readiness.hasDuration,
            detail: readiness.hasDuration
                ? `${data.duration_minutes} menit`
                : 'Belum diisi',
            requiredForNowPlaying: true,
            onFix: onJumpToDetails,
            fixLabel: 'Isi di Langkah 2',
        },
        {
            key: 'poster',
            label: '3. Poster / Thumbnail API',
            done: readiness.hasPoster,
            detail:
                readiness.posterSource === 'api_thumbnail'
                    ? 'Menggunakan Thumbnail API'
                    : readiness.hasPoster
                      ? 'Poster kustom tersedia'
                      : 'Belum diunggah',
            requiredForNowPlaying: true,
            onFix: onJumpToDetails,
            fixLabel: 'Lengkapi',
        },
        {
            key: 'cast',
            label: '4. Minimal 1 pemeran',
            done: readiness.hasCast,
            detail: readiness.hasCast
                ? `${readiness.filledCastCount} pemeran`
                : 'Belum ditambahkan',
            requiredForNowPlaying: false,
            onFix: onAddCastRow,
            fixLabel: '+ Tambah',
        },
    ] as const;

    const showNowPlayingBlocker =
        data.status === 'now_playing' && !readiness.canPublishNowPlaying;

    return (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Kolom Kiri: Daftar Pemeran Dinamis Ringkas */}
            <div className="flex flex-col space-y-3 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-[#23262D]">
                                Daftar Pemeran (Full Cast)
                            </h3>
                            <Badge variant="neutral">
                                {readiness.filledCastCount} pemeran
                            </Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#8A8F98]">
                            Tambahkan aktor utama beserta karakter dan foto
                            avatar (maks. 1 MB, JPEG/PNG/WebP).
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={onAddCastRow}
                    >
                        + Tambah Pemeran
                    </Button>
                </div>

                {data.casts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-[#D5D8DD] bg-[#F8F8F9] px-5 py-10 text-center">
                        <p className="text-xs font-semibold text-[#23262D]">
                            Belum ada pemeran ditambahkan
                        </p>
                        <p className="mt-1 max-w-xs text-[11px] text-[#8A8F98]">
                            Tambahkan minimal 1 pemeran agar kartu Full Cast di
                            halaman pembeli terlihat lengkap.
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onAddCastRow}
                            className="mt-3"
                        >
                            + Tambah Pemeran Pertama
                        </Button>
                    </div>
                ) : (
                    <div className="scrollbar-thin max-h-[370px] space-y-2.5 overflow-y-auto pr-1">
                        {data.casts.map((castRow, idx) => {
                            const actorError =
                                errors[`casts.${idx}.actor_name`];
                            const roleError = errors[`casts.${idx}.role_name`];
                            const avatarError = errors[`casts.${idx}.avatar`];

                            return (
                                <div
                                    key={castRow.local_key}
                                    className="rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] p-3"
                                >
                                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-start">
                                        <div className="flex items-center gap-2.5 sm:col-span-5">
                                            <CastAvatarThumb
                                                file={castRow.avatar}
                                                existingUrl={
                                                    castRow.remove_avatar
                                                        ? null
                                                        : castRow.existing_avatar_url
                                                }
                                                actorName={castRow.actor_name}
                                            />
                                            <Input
                                                label={`Nama Aktor #${idx + 1} *`}
                                                value={castRow.actor_name}
                                                onChange={(e) =>
                                                    onUpdateCastRow(
                                                        castRow.local_key,
                                                        {
                                                            actor_name:
                                                                e.target.value,
                                                        },
                                                    )
                                                }
                                                error={actorError}
                                                placeholder="Christian Bale"
                                                containerClassName="flex-1"
                                                className="h-9 text-xs"
                                            />
                                        </div>

                                        <div className="sm:col-span-4">
                                            <Input
                                                label="Peran / Karakter"
                                                value={castRow.role_name}
                                                onChange={(e) =>
                                                    onUpdateCastRow(
                                                        castRow.local_key,
                                                        {
                                                            role_name:
                                                                e.target.value,
                                                        },
                                                    )
                                                }
                                                error={roleError}
                                                placeholder="Ken Miles"
                                                className="h-9 text-xs"
                                            />
                                        </div>

                                        <div className="flex items-end justify-between gap-2 sm:col-span-3 sm:pt-5">
                                            <label className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center rounded-[10px] border border-[#E6E8EB] bg-white px-2 text-[11px] font-medium text-[#23262D] transition-colors hover:bg-[#F3F4F6]">
                                                <span className="truncate">
                                                    {castRow.avatar
                                                        ? 'Ganti Foto'
                                                        : castRow.existing_avatar_url &&
                                                            !castRow.remove_avatar
                                                          ? 'Ubah Foto'
                                                          : 'Upload Foto'}
                                                </span>
                                                <input
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    onChange={(e) =>
                                                        handleCastAvatarInput(
                                                            castRow.local_key,
                                                            e,
                                                        )
                                                    }
                                                    className="sr-only"
                                                />
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onRemoveCastRow(
                                                        castRow.local_key,
                                                    )
                                                }
                                                aria-label={`Hapus pemeran ${castRow.actor_name || `#${idx + 1}`}`}
                                                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[#B83225] transition-colors hover:bg-[#FFF5F4]"
                                            >
                                                <svg
                                                    width="15"
                                                    height="15"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="1.8"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    aria-hidden="true"
                                                >
                                                    <path d="M3 6h18" />
                                                    <path d="M8 6V4h8v2" />
                                                    <path d="M19 6l-1 14H6L5 6" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>

                                    {(castRow.avatar ||
                                        (castRow.existing_avatar_url &&
                                            !castRow.remove_avatar) ||
                                        avatarError) && (
                                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 pl-12 text-[11px]">
                                            {castRow.avatar ? (
                                                <span className="truncate text-[#6B7078]">
                                                    Foto baru:{' '}
                                                    {castRow.avatar.name}
                                                </span>
                                            ) : castRow.existing_avatar_url &&
                                              !castRow.remove_avatar ? (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onUpdateCastRow(
                                                            castRow.local_key,
                                                            {
                                                                remove_avatar: true,
                                                            },
                                                        )
                                                    }
                                                    className="cursor-pointer font-medium text-[#B83225] hover:underline"
                                                >
                                                    Hapus foto avatar saat ini
                                                </button>
                                            ) : (
                                                <span />
                                            )}

                                            {avatarError && (
                                                <p className="font-medium text-[#B83225]">
                                                    {avatarError}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Kolom Kanan: Status Publikasi & Checklist 4 Atribut Wajib */}
            <div className="space-y-3.5 lg:col-span-5">
                {/* Status Publikasi */}
                <div className="rounded-[16px] border border-[#EEF0F2] bg-white p-3.5">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#23262D]">
                            Status Publikasi *
                        </p>
                        {errors.status && (
                            <span className="text-[11px] font-medium text-[#B83225]">
                                {errors.status}
                            </span>
                        )}
                    </div>

                    <div
                        role="radiogroup"
                        aria-label="Status Publikasi Film"
                        className="grid grid-cols-2 gap-2"
                    >
                        {statusOptions.map((opt) => {
                            const statusValue = opt.value as MovieStatus;
                            const isSelected = data.status === statusValue;
                            const isNowPlayingBlocked =
                                statusValue === 'now_playing' &&
                                !readiness.canPublishNowPlaying;

                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={isSelected}
                                    onClick={() => onStatusChange(statusValue)}
                                    className={`cursor-pointer rounded-[12px] border p-2.5 text-left transition-all ${
                                        isSelected
                                            ? statusValue === 'now_playing' &&
                                              isNowPlayingBlocked
                                                ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-200'
                                                : 'border-[#6DBFE6] bg-[#F8FBFE] ring-2 ring-[#6DBFE6]/25'
                                            : 'border-[#EEF0F2] bg-[#F8F8F9] hover:border-[#D5D8DD] hover:bg-white'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="text-xs font-bold text-[#23262D]">
                                            {opt.label}
                                        </span>
                                        <span
                                            className={`h-3.5 w-3.5 rounded-full border ${
                                                isSelected
                                                    ? 'border-[#E8402F] bg-[#E8402F] shadow-[inset_0_0_0_2px_#fff]'
                                                    : 'border-[#C9CCD2] bg-white'
                                            }`}
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-[#6B7078]">
                                        {STATUS_DESCRIPTIONS[statusValue] ?? ''}
                                    </p>
                                </button>
                            );
                        })}
                    </div>

                    {showNowPlayingBlocker && (
                        <div
                            role="alert"
                            className="mt-3 rounded-[12px] border border-amber-200 bg-amber-50 p-2.5 text-[11px] leading-4 text-amber-900"
                        >
                            <p className="font-semibold">
                                Belum memenuhi syarat wajib Now Playing
                            </p>
                            <p className="mt-0.5 text-amber-800">
                                Lengkapi Sinopsis, Durasi (&gt; 0 menit), dan
                                Poster / Thumbnail API di Langkah 2, atau simpan
                                sebagai Draft terlebih dahulu.
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={onJumpToDetails}
                                    className="h-7 px-2.5 text-[11px]"
                                >
                                    Lengkapi Langkah 2
                                </Button>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => onStatusChange('draft')}
                                    className="h-7 px-2.5 text-[11px]"
                                >
                                    Ubah ke Draft
                                </Button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Checklist Kesiapan 4 Atribut Lokal */}
                <div className="rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#23262D]">
                            Checklist Kesiapan Now Playing
                        </p>
                        <Badge
                            variant={
                                readiness.isFullyComplete
                                    ? 'success'
                                    : readiness.canPublishNowPlaying
                                      ? 'blue'
                                      : 'warning'
                            }
                        >
                            {readiness.completedCount}/{readiness.totalChecks}{' '}
                            Siap
                        </Badge>
                    </div>

                    <ul className="mt-2.5 space-y-1.5">
                        {checklistItems.map((item) => (
                            <li
                                key={item.key}
                                className="flex items-center justify-between gap-2 rounded-[10px] bg-white px-3 py-2 text-xs"
                            >
                                <div className="flex min-w-0 items-center gap-2">
                                    <span
                                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                            item.done
                                                ? 'bg-emerald-100 text-emerald-700'
                                                : 'bg-amber-100 text-amber-800'
                                        }`}
                                        aria-hidden="true"
                                    >
                                        {item.done ? '✓' : '!'}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="truncate font-semibold text-[#23262D]">
                                            {item.label}
                                        </p>
                                        <p
                                            className={`text-[10px] ${
                                                item.done
                                                    ? 'text-emerald-700'
                                                    : 'text-amber-700'
                                            }`}
                                        >
                                            {item.detail}
                                        </p>
                                    </div>
                                </div>

                                {!item.done && (
                                    <button
                                        type="button"
                                        onClick={item.onFix}
                                        className="shrink-0 cursor-pointer rounded-[8px] bg-[#F3F4F6] px-2 py-1 text-[10px] font-semibold text-[#1D7FA8] transition-colors hover:bg-[#E8E9EC]"
                                    >
                                        {item.fixLabel}
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
