import { Link, useForm, useHttp } from '@inertiajs/react';
import {
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type FormEvent,
} from 'react';
import {
    lookup,
    trailers,
} from '@/actions/App/Http/Controllers/Admin/KinoCheckController';
import {
    index,
    store,
    update,
} from '@/actions/App/Http/Controllers/Admin/MovieController';
import { TrailerModal } from '@/components/cinema/TrailerModal';
import { Badge, Button, Modal, Stepper, type StepItem } from '@/components/ui';
import type { KinoCheckPreview, Movie, MovieStatus } from '@/types';
import { KinoCheckStep } from './KinoCheckStep';
import { MovieCastStep } from './MovieCastStep';
import { MovieDetailsStep } from './MovieDetailsStep';
import {
    buildInitialFormData,
    computeMovieReadiness,
    createEmptyCastRow,
    getStepErrorSummary,
    parseErrorMessage,
    type CastFormRow,
    type KinoCheckFeed,
    type LookupApiResponse,
    type MovieFormData,
    type SelectOption,
    type TrailerPreviewTarget,
    type TrailersApiResponse,
    type WizardStepIndex,
} from './types';

export interface MovieWizardFormProps {
    movie: Movie | null;
    statusOptions: SelectOption[];
    variant: 'modal' | 'page';
    open?: boolean;
    onClose?: () => void;
    cancelHref?: string;
    onSaved?: () => void;
}

export function MovieWizardForm({
    movie,
    statusOptions,
    variant,
    open = true,
    onClose,
    cancelHref,
    onSaved,
}: MovieWizardFormProps) {
    const isEditing = movie !== null;
    const formId = useId();
    const isVisible = variant === 'page' || open;

    const [currentStep, setCurrentStep] = useState<WizardStepIndex>(
        isEditing ? 1 : 0,
    );
    const [lookupQuery, setLookupQuery] = useState('');
    const [activeFeed, setActiveFeed] = useState<KinoCheckFeed>('trending');
    const [genreFilter, setGenreFilter] = useState('');
    const [trailerItems, setTrailerItems] = useState<KinoCheckPreview[]>([]);
    const [lookupResult, setLookupResult] = useState<KinoCheckPreview | null>(
        null,
    );
    const [kinocheckError, setKinocheckError] = useState<string | null>(null);
    const [kinocheckNotice, setKinocheckNotice] = useState<string | null>(null);
    const [previewTrailer, setPreviewTrailer] =
        useState<TrailerPreviewTarget | null>(null);
    const [clientErrors, setClientErrors] = useState<Record<string, string>>(
        {},
    );
    const [submitWarning, setSubmitWarning] = useState<string | null>(null);
    const hasLoadedInitialFeedRef = useRef(false);

    const trailersHttp = useHttp<Record<string, never>, TrailersApiResponse>(
        {},
    );
    const lookupHttp = useHttp<Record<string, never>, LookupApiResponse>({});

    const { data, setData, post, processing, errors, transform, clearErrors } =
        useForm<MovieFormData>(() => buildInitialFormData(movie));

    const mergedErrors = useMemo<Record<string, string | undefined>>(
        () => ({
            ...clientErrors,
            ...(errors as Record<string, string | undefined>),
        }),
        [clientErrors, errors],
    );

    const readiness = useMemo(
        () => computeMovieReadiness(data, movie),
        [data, movie],
    );

    const stepErrorSummary = useMemo(
        () => getStepErrorSummary(mergedErrors),
        [mergedErrors],
    );

    // Jump to first step with server validation error when errors arrive.
    useEffect(() => {
        const serverErrorSummary = getStepErrorSummary(
            errors as Record<string, string | undefined>,
        );
        if (serverErrorSummary.firstErrorStep === null) {
            return;
        }

        const currentStepHasError =
            (currentStep === 1 && Boolean(serverErrorSummary.step2Error)) ||
            (currentStep === 2 && Boolean(serverErrorSummary.step3Error));

        if (!currentStepHasError) {
            setCurrentStep(serverErrorSummary.firstErrorStep);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [errors]);

    const loadTrailers = (feed: KinoCheckFeed, genre = '') => {
        setKinocheckError(null);
        setActiveFeed(feed);

        const query: Record<string, string | number> = {
            feed,
            limit: 6,
            page: 1,
            language: 'en',
        };

        if (genre.trim() !== '') {
            query.genre = genre.trim();
        }

        trailersHttp
            .get(trailers.url({ query }), {
                onSuccess: (response) => {
                    setTrailerItems(response.items ?? []);
                    if ((response.items ?? []).length === 0) {
                        setKinocheckError(
                            'Tidak ada trailer film ditemukan dari KinoCheck untuk filter ini.',
                        );
                    }
                },
                onHttpException: (httpResponse) => {
                    setKinocheckError(
                        parseErrorMessage(
                            httpResponse.data,
                            'Gagal mengambil daftar trailer dari KinoCheck. Silakan gunakan Input Manual.',
                        ),
                    );
                    return false;
                },
                onNetworkError: () => {
                    setKinocheckError(
                        'Koneksi ke KinoCheck API gagal. Silakan lanjutkan dengan Input Manual.',
                    );
                    return false;
                },
            })
            .catch(() => undefined);
    };

    useEffect(() => {
        if (
            isVisible &&
            currentStep === 0 &&
            !hasLoadedInitialFeedRef.current &&
            trailerItems.length === 0
        ) {
            hasLoadedInitialFeedRef.current = true;
            loadTrailers('trending');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isVisible, currentStep]);

    const handleLookupSubmit = () => {
        const trimmed = lookupQuery.trim();
        if (trimmed === '') {
            setKinocheckError(
                'Masukkan KinoCheck ID, TMDB ID, atau IMDb ID terlebih dahulu.',
            );
            return;
        }

        setKinocheckError(null);
        setKinocheckNotice(null);

        lookupHttp
            .get(
                lookup.url({
                    query: {
                        query: trimmed,
                        language: 'en',
                    },
                }),
                {
                    onSuccess: (response) => {
                        setLookupResult(response.movie);
                    },
                    onError: (validationErrors) => {
                        const firstError = Object.values(validationErrors)[0];
                        setKinocheckError(
                            typeof firstError === 'string'
                                ? firstError
                                : 'ID pencarian KinoCheck tidak valid.',
                        );
                    },
                    onHttpException: (httpResponse) => {
                        setLookupResult(null);
                        setKinocheckError(
                            parseErrorMessage(
                                httpResponse.data,
                                'Film tidak ditemukan atau KinoCheck API sedang bermasalah. Gunakan Input Manual.',
                            ),
                        );
                        return false;
                    },
                    onNetworkError: () => {
                        setLookupResult(null);
                        setKinocheckError(
                            'Koneksi ke KinoCheck API timeout. Silakan gunakan Input Manual.',
                        );
                        return false;
                    },
                },
            )
            .catch(() => undefined);
    };

    const applyKinoCheckMetadata = (preview: KinoCheckPreview) => {
        setData((prev) => ({
            ...prev,
            source: 'kinocheck',
            kinocheck_id: preview.kinocheck_id || prev.kinocheck_id,
            title: preview.title || prev.title,
            release_year:
                preview.release_year !== null
                    ? String(preview.release_year)
                    : prev.release_year,
            release_date: preview.release_date ?? prev.release_date,
            genres: preview.genres.length > 0 ? preview.genres : prev.genres,
            trailer_youtube_id:
                preview.trailer_youtube_id ?? prev.trailer_youtube_id,
            trailer_url: preview.trailer_url ?? prev.trailer_url,
            trailer_thumbnail_url:
                preview.trailer_thumbnail_url ?? prev.trailer_thumbnail_url,
        }));

        setClientErrors((prev) => {
            const next = { ...prev };
            delete next.title;
            return next;
        });

        setKinocheckNotice(
            `Metadata "${preview.title}" dari KinoCheck berhasil diisikan. Lengkapi sinopsis & durasi di Langkah 2 (Thumbnail API otomatis digunakan sebagai poster jika tidak mengunggah poster kustom).`,
        );
    };

    const handleSelectLookupResult = (preview: KinoCheckPreview) => {
        applyKinoCheckMetadata(preview);
        setCurrentStep(1);
    };

    const handleSelectTrailerCard = (item: KinoCheckPreview) => {
        applyKinoCheckMetadata(item);
        setCurrentStep(1);

        if (!item.kinocheck_id) {
            return;
        }

        // Enrich with /movies?id=... for canonical movie title and release date; keep trailer data if it fails.
        lookupHttp
            .get(
                lookup.url({
                    query: {
                        query: item.kinocheck_id,
                        language: 'en',
                    },
                }),
                {
                    onSuccess: (response) => {
                        applyKinoCheckMetadata(response.movie);
                        setLookupResult(response.movie);
                    },
                    onHttpException: () => false,
                    onNetworkError: () => false,
                },
            )
            .catch(() => undefined);
    };

    const handleSkipManual = () => {
        if (!data.kinocheck_id.trim()) {
            setData('source', 'manual');
        }
        setKinocheckError(null);
        setCurrentStep(1);
    };

    const handleChangeField = <K extends keyof MovieFormData>(
        field: K,
        value: MovieFormData[K],
    ) => {
        setData((prev) => ({ ...prev, [field]: value }));
        setSubmitWarning(null);
        setClientErrors((prev) => {
            if (!(field in prev)) {
                return prev;
            }
            const next = { ...prev };
            delete next[field as string];
            return next;
        });
    };

    const handleUpdateData = (
        updater: (prev: MovieFormData) => MovieFormData,
    ) => {
        setData(updater);
        setSubmitWarning(null);
    };

    const handleAddCastRow = () => {
        setData('casts', [
            ...data.casts,
            createEmptyCastRow(data.casts.length),
        ]);
    };

    const handleRemoveCastRow = (localKey: string) => {
        const filtered = data.casts
            .filter((row) => row.local_key !== localKey)
            .map((row, idx) => ({ ...row, sort_order: idx }));
        setData('casts', filtered);
    };

    const handleUpdateCastRow = (
        localKey: string,
        patch: Partial<CastFormRow>,
    ) => {
        setData(
            'casts',
            data.casts.map((row) =>
                row.local_key === localKey ? { ...row, ...patch } : row,
            ),
        );
    };

    const handleStatusChange = (status: MovieStatus) => {
        setData('status', status);
        setSubmitWarning(null);
    };

    const handleNextStep = () => {
        setSubmitWarning(null);

        if (currentStep === 0) {
            handleSkipManual();
            return;
        }

        if (currentStep === 1) {
            if (data.title.trim() === '') {
                setClientErrors((prev) => ({
                    ...prev,
                    title: 'Judul film wajib diisi sebelum melanjutkan.',
                }));
                return;
            }

            setCurrentStep(2);
        }
    };

    const handlePrevStep = () => {
        setSubmitWarning(null);
        if (currentStep === 2) {
            setCurrentStep(1);
        } else if (currentStep === 1) {
            setCurrentStep(0);
        }
    };

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        setSubmitWarning(null);

        if (data.title.trim() === '') {
            setClientErrors((prev) => ({
                ...prev,
                title: 'Judul film wajib diisi.',
            }));
            setCurrentStep(1);
            return;
        }

        if (data.status === 'now_playing' && !readiness.canPublishNowPlaying) {
            const missing: string[] = [];
            if (!readiness.hasSynopsis) {
                missing.push('Sinopsis');
            }
            if (!readiness.hasDuration) {
                missing.push('Durasi (> 0 menit)');
            }
            if (!readiness.hasPoster) {
                missing.push('Poster Vertikal');
            }

            setSubmitWarning(
                `Status Now Playing belum bisa disimpan karena ${missing.join(', ')} belum lengkap. Lengkapi di Langkah 2 atau ubah status ke Draft.`,
            );
            setCurrentStep(2);
            return;
        }

        clearErrors();

        transform((current) => ({
            ...current,
            casts: current.casts
                .filter((row) => row.actor_name.trim() !== '')
                .map((row, idx) => ({
                    id: row.id,
                    actor_name: row.actor_name.trim(),
                    role_name: row.role_name.trim(),
                    avatar: row.avatar,
                    remove_avatar: row.remove_avatar,
                    sort_order: idx,
                })),
        }));

        const targetUrl = isEditing ? update.url(movie.id) : store.url();

        post(targetUrl, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                onSaved?.();
            },
        });
    };

    const steps: StepItem[] = [
        {
            id: 'source',
            label: 'Sumber & KinoCheck',
            description:
                data.source === 'kinocheck'
                    ? 'Metadata KinoCheck'
                    : 'KinoCheck atau Manual',
            status:
                currentStep === 0
                    ? 'current'
                    : currentStep > 0
                      ? 'completed'
                      : 'upcoming',
        },
        {
            id: 'details',
            label: 'Detail & Poster',
            description: 'Judul, sinopsis, durasi & poster',
            hasError: Boolean(stepErrorSummary.step2Error),
            errorMessage: stepErrorSummary.step2Error,
            status:
                currentStep === 1
                    ? 'current'
                    : currentStep > 1
                      ? 'completed'
                      : 'upcoming',
        },
        {
            id: 'cast-publish',
            label: 'Pemeran & Publikasi',
            description: 'Full Cast & status tayang',
            hasError: Boolean(stepErrorSummary.step3Error),
            errorMessage: stepErrorSummary.step3Error,
            status: currentStep === 2 ? 'current' : 'upcoming',
        },
    ];

    const stepperHeader = (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <Stepper
                steps={steps}
                currentStep={currentStep}
                allowFutureClick={isEditing || data.title.trim() !== ''}
                size="sm"
                onStepClick={(stepIndex) => {
                    setSubmitWarning(null);
                    setCurrentStep(stepIndex as WizardStepIndex);
                }}
                ariaLabel="Langkah formulir film"
                className="min-w-0 flex-1"
            />
            <Badge
                variant={
                    readiness.isFullyComplete
                        ? 'success'
                        : readiness.canPublishNowPlaying
                          ? 'info'
                          : 'warning'
                }
                className="hidden shrink-0 font-mono tabular-nums sm:inline-flex"
            >
                {readiness.completedCount}/{readiness.totalChecks} Kesiapan
            </Badge>
        </div>
    );

    const stepBody = (
        <form id={formId} onSubmit={handleSubmit} className="space-y-4">
            {currentStep === 1 && kinocheckNotice && (
                <div
                    role="status"
                    className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-3.5 py-2 text-xs font-medium text-[var(--status-info-text)]"
                >
                    <span>{kinocheckNotice}</span>
                    <button
                        type="button"
                        onClick={() => setKinocheckNotice(null)}
                        aria-label="Tutup pemberitahuan"
                        className="cursor-pointer rounded-[6px] px-1.5 py-0.5 text-[var(--status-info-text)] focus-ring transition-colors hover:bg-[var(--accent-secondary-soft)]"
                    >
                        ×
                    </button>
                </div>
            )}

            {submitWarning && (
                <div
                    role="alert"
                    className="rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger-text)]"
                >
                    {submitWarning}
                </div>
            )}

            {currentStep === 0 && (
                <KinoCheckStep
                    lookupQuery={lookupQuery}
                    onLookupQueryChange={setLookupQuery}
                    onLookupSubmit={handleLookupSubmit}
                    lookupProcessing={lookupHttp.processing}
                    lookupResult={lookupResult}
                    activeFeed={activeFeed}
                    genreFilter={genreFilter}
                    onGenreFilterChange={setGenreFilter}
                    onLoadTrailers={loadTrailers}
                    trailersProcessing={trailersHttp.processing}
                    trailerItems={trailerItems}
                    kinocheckError={kinocheckError}
                    kinocheckNotice={kinocheckNotice}
                    selectedKinocheckId={data.kinocheck_id}
                    onSelectLookupResult={handleSelectLookupResult}
                    onSelectTrailerCard={handleSelectTrailerCard}
                    onPreviewTrailer={setPreviewTrailer}
                    onSkipManual={handleSkipManual}
                />
            )}

            {currentStep === 1 && (
                <MovieDetailsStep
                    data={data}
                    movie={movie}
                    errors={mergedErrors}
                    readiness={readiness}
                    onChangeField={handleChangeField}
                    onUpdateData={handleUpdateData}
                    onPreviewTrailer={setPreviewTrailer}
                    onOpenKinoCheckStep={() => setCurrentStep(0)}
                />
            )}

            {currentStep === 2 && (
                <MovieCastStep
                    data={data}
                    statusOptions={statusOptions}
                    errors={mergedErrors}
                    readiness={readiness}
                    onAddCastRow={handleAddCastRow}
                    onRemoveCastRow={handleRemoveCastRow}
                    onUpdateCastRow={handleUpdateCastRow}
                    onStatusChange={handleStatusChange}
                    onJumpToDetails={() => setCurrentStep(1)}
                />
            )}
        </form>
    );

    const footerErrorJumpStep =
        stepErrorSummary.firstErrorStep !== null &&
        stepErrorSummary.firstErrorStep !== currentStep
            ? stepErrorSummary.firstErrorStep
            : null;

    const footerBar = (
        <div className="flex w-full flex-col-reverse gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span className="shrink-0 font-semibold text-[var(--text-primary)]">
                    Langkah {currentStep + 1} dari 3
                </span>
                <span
                    aria-hidden="true"
                    className="shrink-0 text-[var(--text-faint)]"
                >
                    ·
                </span>
                {footerErrorJumpStep !== null ? (
                    <button
                        type="button"
                        onClick={() => setCurrentStep(footerErrorJumpStep)}
                        className="cursor-pointer truncate rounded-[4px] font-semibold text-[var(--status-danger-text)] underline focus-ring"
                    >
                        Ada error di Langkah {footerErrorJumpStep + 1} — Periksa
                    </button>
                ) : (
                    <span className="truncate text-[var(--text-muted)]">
                        {currentStep === 0
                            ? 'Pilih film dari KinoCheck atau lewati ke input manual.'
                            : currentStep === 1
                              ? 'Lengkapi detail utama dan poster (atau gunakan Thumbnail API).'
                              : isEditing
                                ? 'Periksa pemeran & status sebelum menyimpan perubahan.'
                                : 'Simpan sebagai Draft jika data belum lengkap.'}
                    </span>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
                {variant === 'modal' ? (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={processing}
                        onClick={onClose}
                    >
                        Batal
                    </Button>
                ) : (
                    <Link
                        href={cancelHref ?? index.url()}
                        className="inline-flex h-9 items-center justify-center rounded-[10px] px-3.5 text-xs font-medium text-[var(--text-secondary)] focus-ring transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    >
                        Batal
                    </Link>
                )}

                {currentStep > 0 && (
                    <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={processing}
                        onClick={handlePrevStep}
                    >
                        Kembali
                    </Button>
                )}

                {currentStep < 2 ? (
                    <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={handleNextStep}
                    >
                        {currentStep === 0
                            ? data.title.trim() !== ''
                                ? 'Lanjut ke Detail'
                                : 'Lewati / Manual'
                            : 'Lanjut ke Pemeran'}
                    </Button>
                ) : (
                    <Button
                        type="submit"
                        form={formId}
                        variant="primary"
                        size="sm"
                        isLoading={processing}
                    >
                        {isEditing ? 'Simpan Perubahan' : 'Simpan Film'}
                    </Button>
                )}
            </div>
        </div>
    );

    const trailerModalNode = (
        <TrailerModal
            open={previewTrailer !== null}
            onClose={() => setPreviewTrailer(null)}
            title={previewTrailer?.title ?? ''}
            youtubeId={previewTrailer?.youtubeId ?? null}
        />
    );

    if (variant === 'modal') {
        return (
            <>
                <Modal
                    open={open}
                    onClose={() => {
                        if (!processing) {
                            onClose?.();
                        }
                    }}
                    title={
                        isEditing ? `Edit Film: ${movie.title}` : 'Tambah Film'
                    }
                    description={
                        isEditing
                            ? 'Perbarui metadata, poster, pemeran, dan status publikasi film.'
                            : 'Tarik metadata dari KinoCheck API atau isi secara manual dalam 3 langkah ringkas.'
                    }
                    headerExtra={stepperHeader}
                    footer={footerBar}
                    size="2xl"
                    closeOnBackdrop={!processing && previewTrailer === null}
                    closeOnEscape={!processing && previewTrailer === null}
                    bodyClassName="p-4 sm:p-5"
                    footerClassName="px-4 py-3 sm:px-5"
                >
                    {stepBody}
                </Modal>
                {trailerModalNode}
            </>
        );
    }

    return (
        <>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
                <div className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5">
                    {stepperHeader}
                </div>

                <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 py-4">
                    {stepBody}
                </div>

                <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-3">
                    {footerBar}
                </div>
            </div>
            {trailerModalNode}
        </>
    );
}
