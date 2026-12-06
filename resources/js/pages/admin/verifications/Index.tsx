import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import {
    approve as approveVerification,
    index as verificationsIndex,
    reject as rejectVerification,
    show as verificationShow,
} from '@/actions/App/Http/Controllers/Admin/PaymentVerificationController';
import { AdminShell } from '@/components/admin/AdminShell';
import {
    ApproveConfirmModal,
    ProofLightboxModal,
    QueueListPane,
    QueuePaginationFooter,
    RejectReasonModal,
    STATUS_BADGE_MAP,
    VERIFICATION_TABS,
    VerificationInspector,
    formatBookingCurrency,
    type VerificationBookingItem,
    type VerificationTabKey,
} from '@/components/admin/verifications';
import {
    Badge,
    Button,
    Input,
    SplitPane,
    Tabs,
    type TabItem,
} from '@/components/ui';
import type { PaginatedData } from '@/types';

interface VerificationsIndexProps {
    bookings: PaginatedData<VerificationBookingItem>;
    activeStatus: VerificationTabKey;
    search: string;
    statusCounts: Record<VerificationTabKey, number>;
    pendingVerificationsCount: number;
}

export default function VerificationsIndex({
    bookings,
    activeStatus,
    search,
    statusCounts,
    pendingVerificationsCount,
}: VerificationsIndexProps) {
    const [searchInput, setSearchInput] = useState(search);
    const [selectedId, setSelectedId] = useState<number | null>(
        bookings.data[0]?.id ?? null,
    );
    const [lightboxBooking, setLightboxBooking] =
        useState<VerificationBookingItem | null>(null);
    const [approveTarget, setApproveTarget] =
        useState<VerificationBookingItem | null>(null);
    const [rejectTarget, setRejectTarget] =
        useState<VerificationBookingItem | null>(null);
    const [rejectClientError, setRejectClientError] = useState<
        string | undefined
    >(undefined);
    const [approvingId, setApprovingId] = useState<number | null>(null);

    const rejectForm = useForm<{
        rejection_reason: string;
        return_to: string;
    }>({
        rejection_reason: '',
        return_to: 'index',
    });

    const isFifoQueue = activeStatus === 'waiting_verification';

    const selectedIndex = bookings.data.findIndex((b) => b.id === selectedId);
    const resolvedIndex = selectedIndex >= 0 ? selectedIndex : 0;
    const selectedBooking = bookings.data[resolvedIndex] ?? null;
    const selectedQueuePosition =
        selectedBooking && isFifoQueue
            ? (bookings.current_page - 1) * bookings.per_page +
              resolvedIndex +
              1
            : null;

    const tabItems: TabItem<VerificationTabKey>[] = VERIFICATION_TABS.map(
        (tab) => {
            const count = statusCounts[tab.key] ?? 0;
            return {
                value: tab.key,
                label: tab.label,
                count,
                badgeVariant:
                    tab.key === 'waiting_verification' && count > 0
                        ? 'red'
                        : 'neutral',
            };
        },
    );

    const handleTabChange = (status: VerificationTabKey) => {
        router.get(
            verificationsIndex.url({
                query: {
                    status,
                    ...(searchInput.trim() !== ''
                        ? { search: searchInput.trim() }
                        : {}),
                },
            }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => setSelectedId(null),
            },
        );
    };

    const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(
            verificationsIndex.url({
                query: {
                    status: activeStatus,
                    ...(searchInput.trim() !== ''
                        ? { search: searchInput.trim() }
                        : {}),
                },
            }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => setSelectedId(null),
            },
        );
    };

    const handleClearSearch = () => {
        setSearchInput('');
        router.get(
            verificationsIndex.url({
                query: { status: activeStatus },
            }),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => setSelectedId(null),
            },
        );
    };

    const handleConfirmApprove = () => {
        if (!approveTarget) {
            return;
        }

        const targetId = approveTarget.id;
        setApprovingId(targetId);

        router.post(
            approveVerification.url(targetId),
            { return_to: 'index' },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedId(null);
                },
                onFinish: () => {
                    setApprovingId(null);
                    setApproveTarget(null);
                },
            },
        );
    };

    const handleOpenRejectModal = (booking: VerificationBookingItem) => {
        rejectForm.setData({
            rejection_reason: '',
            return_to: 'index',
        });
        rejectForm.clearErrors();
        setRejectClientError(undefined);
        setRejectTarget(booking);
    };

    const handleSubmitReject = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!rejectTarget) {
            return;
        }

        const trimmed = rejectForm.data.rejection_reason.trim();
        if (trimmed.length < 5) {
            setRejectClientError(
                'Alasan penolakan wajib diisi minimal 5 karakter.',
            );
            return;
        }

        setRejectClientError(undefined);
        rejectForm.post(rejectVerification.url(rejectTarget.id), {
            preserveScroll: true,
            onSuccess: () => {
                setRejectTarget(null);
                setSelectedId(null);
                rejectForm.reset();
            },
        });
    };

    const selectedStatusBadge = selectedBooking
        ? STATUS_BADGE_MAP[selectedBooking.status]
        : null;

    const activeTabLabel =
        VERIFICATION_TABS.find((t) => t.key === activeStatus)?.label ??
        activeStatus;

    return (
        <AdminShell
            title="Verifikasi Pembayaran"
            subtitle="Periksa antrean transfer manual FIFO (paling awal diunggah berada di atas) tanpa scroll panjang."
            activeNav="verifications"
            pendingVerificationsCount={pendingVerificationsCount}
            compact
            fullHeight
            maxWidth="wide"
            actions={
                <span className="inline-flex items-center gap-2 rounded-[10px] bg-[#F3F4F6] px-3 py-1.5 text-xs font-medium text-[#6B7078]">
                    Antrean FIFO aktif:
                    <strong className="font-bold text-[#23262D]">
                        {pendingVerificationsCount}
                    </strong>
                </span>
            }
            toolbar={
                <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
                    <Tabs
                        items={tabItems}
                        value={activeStatus}
                        onChange={handleTabChange}
                        variant="pills"
                        size="sm"
                        ariaLabel="Filter status verifikasi pembayaran"
                    />

                    <form
                        onSubmit={handleSearchSubmit}
                        className="flex items-center gap-2 xl:w-[290px] xl:shrink-0"
                    >
                        <Input
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Cari kode CT-, ETK-, nama, email..."
                            aria-label="Cari pesanan verifikasi"
                            containerClassName="flex-1"
                            className="h-9 rounded-[10px] text-xs"
                        />
                        <Button type="submit" variant="secondary" size="sm">
                            Cari
                        </Button>
                        {search !== '' && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={handleClearSearch}
                            >
                                Reset
                            </Button>
                        )}
                    </form>
                </div>
            }
        >
            <Head title="Verifikasi Pembayaran — Admin" />

            <SplitPane
                ratio="2/5"
                height="fill"
                surface="card"
                leftAriaLabel="Daftar antrean verifikasi FIFO"
                rightAriaLabel="Panel inspeksi pembayaran"
                leftBodyClassName="p-0"
                rightBodyClassName="p-0"
                leftHeader={
                    <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                            <h2 className="truncate text-sm font-bold text-[#23262D]">
                                {isFifoQueue ? (
                                    <>
                                        Antrean{' '}
                                        <span className="font-normal text-[#6B7078]">
                                            FIFO
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        Daftar{' '}
                                        <span className="font-normal text-[#6B7078]">
                                            {activeTabLabel}
                                        </span>
                                    </>
                                )}
                            </h2>
                            <p className="truncate text-[11px] text-[#8A8F98]">
                                {isFifoQueue
                                    ? 'Urutan unggah paling awal (submitted_at ASC)'
                                    : `Menampilkan ${bookings.total} pesanan`}
                            </p>
                        </div>
                        <Badge variant={isFifoQueue ? 'blue' : 'neutral'}>
                            {bookings.total} pesanan
                        </Badge>
                    </div>
                }
                left={
                    <QueueListPane
                        bookings={bookings}
                        selectedId={selectedBooking?.id ?? null}
                        isFifoQueue={isFifoQueue}
                        search={search}
                        onSelect={(booking) => setSelectedId(booking.id)}
                        onClearSearch={handleClearSearch}
                    />
                }
                leftFooter={
                    bookings.last_page > 1 ? (
                        <QueuePaginationFooter bookings={bookings} />
                    ) : undefined
                }
                rightHeader={
                    selectedBooking ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                                <span className="font-mono text-sm font-bold text-[#23262D]">
                                    {selectedBooking.booking_code}
                                </span>
                                {selectedStatusBadge && (
                                    <Badge
                                        variant={selectedStatusBadge.variant}
                                    >
                                        {selectedStatusBadge.label}
                                    </Badge>
                                )}
                                {selectedQueuePosition !== null && (
                                    <Badge
                                        variant={
                                            selectedQueuePosition === 1
                                                ? 'red'
                                                : 'neutral'
                                        }
                                    >
                                        FIFO #{selectedQueuePosition}
                                    </Badge>
                                )}
                                {selectedBooking.eticket_code && (
                                    <Badge variant="blue">
                                        {selectedBooking.eticket_code}
                                    </Badge>
                                )}
                            </div>

                            <Link
                                href={verificationShow.url(selectedBooking.id)}
                            >
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-8 rounded-[9px] px-3 text-xs"
                                >
                                    Detail Penuh
                                </Button>
                            </Link>
                        </div>
                    ) : (
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-[#23262D]">
                                Panel Inspeksi
                            </span>
                            <span className="text-xs text-[#8A8F98]">
                                Tidak ada data terpilih
                            </span>
                        </div>
                    )
                }
                right={
                    <VerificationInspector
                        booking={selectedBooking}
                        queuePosition={selectedQueuePosition}
                        onOpenLightbox={(booking) =>
                            setLightboxBooking(booking)
                        }
                    />
                }
                rightFooter={
                    selectedBooking ? (
                        selectedBooking.status === 'waiting_verification' ? (
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-[11px] text-[#8A8F98]">
                                        Nominal Tagihan ·{' '}
                                        {selectedBooking.seat_count} kursi
                                    </p>
                                    <p className="text-sm font-bold text-[#23262D]">
                                        {formatBookingCurrency(
                                            selectedBooking.total_amount,
                                            selectedBooking.currency,
                                        )}
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            handleOpenRejectModal(
                                                selectedBooking,
                                            )
                                        }
                                        className="border-[#E8402F]/35 text-[#C42D1E] hover:border-[#E8402F] hover:bg-[#FFF5F4]"
                                    >
                                        Tolak
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="primary"
                                        size="sm"
                                        isLoading={
                                            approvingId === selectedBooking.id
                                        }
                                        onClick={() =>
                                            setApproveTarget(selectedBooking)
                                        }
                                    >
                                        Setujui (Terbitkan E-Ticket)
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs text-[#6B7078]">
                                    Status terminal:{' '}
                                    <strong className="text-[#23262D]">
                                        {selectedStatusBadge?.label}
                                    </strong>
                                </span>
                                <Link
                                    href={verificationShow.url(
                                        selectedBooking.id,
                                    )}
                                >
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="sm"
                                    >
                                        Buka Detail Lengkap
                                    </Button>
                                </Link>
                            </div>
                        )
                    ) : undefined
                }
            />

            <ProofLightboxModal
                booking={lightboxBooking}
                open={lightboxBooking !== null}
                onClose={() => setLightboxBooking(null)}
                detailHref={
                    lightboxBooking
                        ? verificationShow.url(lightboxBooking.id)
                        : undefined
                }
            />

            <ApproveConfirmModal
                booking={approveTarget}
                open={approveTarget !== null}
                processing={approvingId !== null}
                onClose={() => setApproveTarget(null)}
                onConfirm={handleConfirmApprove}
            />

            <RejectReasonModal
                booking={rejectTarget}
                open={rejectTarget !== null}
                reason={rejectForm.data.rejection_reason}
                error={rejectForm.errors.rejection_reason}
                clientError={rejectClientError}
                processing={rejectForm.processing}
                onChangeReason={(value) => {
                    rejectForm.setData('rejection_reason', value);
                    if (rejectClientError && value.trim().length >= 5) {
                        setRejectClientError(undefined);
                    }
                }}
                onClose={() => setRejectTarget(null)}
                onSubmit={handleSubmitReject}
            />
        </AdminShell>
    );
}
