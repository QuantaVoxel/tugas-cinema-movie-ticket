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
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Input,
    Modal,
    Textarea,
    type BadgeVariant,
} from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Booking, BookingStatus, PaginatedData } from '@/types';

type VerificationTabKey =
    | 'waiting_verification'
    | 'pending_payment'
    | 'confirmed'
    | 'rejected'
    | 'expired';

interface VerificationBookingItem extends Booking {
    user: {
        id: number;
        name: string;
        email: string;
    };
    verifier?: {
        id: number;
        name: string;
    } | null;
}

interface VerificationsIndexProps {
    bookings: PaginatedData<VerificationBookingItem>;
    activeStatus: VerificationTabKey;
    search: string;
    statusCounts: Record<VerificationTabKey, number>;
    pendingVerificationsCount: number;
}

const TABS: Array<{ key: VerificationTabKey; label: string }> = [
    { key: 'waiting_verification', label: 'Menunggu Verifikasi (FIFO)' },
    { key: 'pending_payment', label: 'Belum Upload' },
    { key: 'confirmed', label: 'Disetujui' },
    { key: 'rejected', label: 'Ditolak' },
    { key: 'expired', label: 'Kedaluwarsa' },
];

const STATUS_BADGE_MAP: Record<
    BookingStatus,
    { label: string; variant: BadgeVariant }
> = {
    pending_payment: { label: 'Menunggu Pembayaran', variant: 'warning' },
    waiting_verification: { label: 'Menunggu Verifikasi', variant: 'blue' },
    confirmed: { label: 'Confirmed · BUYOUT', variant: 'success' },
    rejected: { label: 'Ditolak', variant: 'red' },
    expired: { label: 'Kedaluwarsa', variant: 'muted' },
    cancelled: { label: 'Dibatalkan', variant: 'muted' },
};

function formatDateTime(isoString: string | null): string {
    if (!isoString) {
        return '-';
    }

    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
        return isoString;
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

export default function VerificationsIndex({
    bookings,
    activeStatus,
    search,
    statusCounts,
    pendingVerificationsCount,
}: VerificationsIndexProps) {
    const [searchInput, setSearchInput] = useState(search);
    const [previewBooking, setPreviewBooking] =
        useState<VerificationBookingItem | null>(null);
    const [previewZoom, setPreviewZoom] = useState(1);
    const [approveTarget, setApproveTarget] =
        useState<VerificationBookingItem | null>(null);
    const [rejectTarget, setRejectTarget] =
        useState<VerificationBookingItem | null>(null);
    const [approvingId, setApprovingId] = useState<number | null>(null);

    const rejectForm = useForm<{
        rejection_reason: string;
        return_to: string;
    }>({
        rejection_reason: '',
        return_to: 'index',
    });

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
            { preserveState: true, preserveScroll: true },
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
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleClearSearch = () => {
        setSearchInput('');
        router.get(
            verificationsIndex.url({
                query: { status: activeStatus },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleOpenPreview = (booking: VerificationBookingItem) => {
        setPreviewZoom(1);
        setPreviewBooking(booking);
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
        setRejectTarget(booking);
    };

    const handleSubmitReject = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!rejectTarget) {
            return;
        }

        rejectForm.post(rejectVerification.url(rejectTarget.id), {
            preserveScroll: true,
            onSuccess: () => {
                setRejectTarget(null);
                rejectForm.reset();
            },
        });
    };

    const isFifoQueue = activeStatus === 'waiting_verification';

    return (
        <AdminShell
            title="Verifikasi Pembayaran"
            subtitle="Proses antrean bukti transfer manual secara berurutan (FIFO: paling awal diunggah berada di posisi teratas)."
            activeNav="verifications"
            pendingVerificationsCount={pendingVerificationsCount}
        >
            <Head title="Verifikasi Pembayaran — Admin" />

            {/* Status Filter Tabs + Search */}
            <Card>
                <CardContent className="space-y-4">
                    <div
                        role="tablist"
                        aria-label="Filter status verifikasi pembayaran"
                        className="flex flex-wrap items-center gap-2"
                    >
                        {TABS.map((tab) => {
                            const isActive = tab.key === activeStatus;
                            const count = statusCounts[tab.key] ?? 0;

                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => handleTabChange(tab.key)}
                                    className={cn(
                                        'inline-flex cursor-pointer items-center gap-2 rounded-[12px] px-3.5 py-2 text-xs font-semibold transition-all duration-150',
                                        isActive
                                            ? 'bg-[#6DBFE6] text-white shadow-[0_6px_14px_rgba(109,191,230,0.32)]'
                                            : 'bg-[#F3F4F6] text-[#6B7078] hover:bg-[#E8E9EC] hover:text-[#23262D]',
                                    )}
                                >
                                    <span>{tab.label}</span>
                                    <span
                                        className={cn(
                                            'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                                            isActive
                                                ? 'bg-white/25 text-white'
                                                : tab.key ===
                                                        'waiting_verification' &&
                                                    count > 0
                                                  ? 'bg-[#E8402F] text-white'
                                                  : 'bg-white text-[#23262D]',
                                        )}
                                    >
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <form
                        onSubmit={handleSearchSubmit}
                        className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
                    >
                        <div className="flex-1">
                            <Input
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Cari kode booking (CT-...), kode E-Ticket (ETK-...), nama, atau email pembeli..."
                                aria-label="Cari pesanan verifikasi"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <Button type="submit" variant="secondary" size="md">
                                Cari
                            </Button>
                            {search !== '' && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="md"
                                    onClick={handleClearSearch}
                                >
                                    Reset
                                </Button>
                            )}
                        </div>
                    </form>
                </CardContent>
            </Card>

            {/* Queue List */}
            <Card>
                <CardHeader>
                    <div>
                        <CardTitle>
                            {isFifoQueue ? (
                                <>
                                    Antrean{' '}
                                    <span className="font-normal text-[#6B7078]">
                                        Menunggu Verifikasi (FIFO)
                                    </span>
                                </>
                            ) : (
                                <>
                                    Daftar Pesanan{' '}
                                    <span className="font-normal text-[#6B7078]">
                                        {TABS.find(
                                            (t) => t.key === activeStatus,
                                        )?.label ?? activeStatus}
                                    </span>
                                </>
                            )}
                        </CardTitle>
                        <CardDescription>
                            {isFifoQueue
                                ? 'Diurutkan dari waktu unggah bukti paling awal (submitted_at ASC) untuk pemrosesan yang adil.'
                                : `Menampilkan ${bookings.total} pesanan pada tab ini.`}
                        </CardDescription>
                    </div>
                </CardHeader>

                <CardContent>
                    {bookings.data.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#E6E8EB] bg-[#F8F8F9] px-6 py-12 text-center">
                            <p className="text-sm font-bold text-[#23262D]">
                                {search !== ''
                                    ? 'Tidak ada pesanan yang cocok dengan pencarian'
                                    : isFifoQueue
                                      ? 'Antrean verifikasi pembayaran kosong'
                                      : 'Belum ada data pada status ini'}
                            </p>
                            <p className="mt-1 text-xs text-[#8A8F98]">
                                {search !== ''
                                    ? 'Coba ubah kata kunci pencarian atau reset filter.'
                                    : 'Pesanan baru yang bukti pembayarannya diunggah pembeli akan otomatis masuk ke antrean FIFO ini.'}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3.5">
                            {bookings.data.map((booking, index) => {
                                const queueNumber =
                                    (bookings.current_page - 1) *
                                        bookings.per_page +
                                    index +
                                    1;
                                const statusBadge =
                                    STATUS_BADGE_MAP[booking.status];
                                const seatCodes = (booking.seats ?? []).map(
                                    (s) => s.seat_code,
                                );
                                const proofUrl =
                                    booking.latest_payment?.proof_url ?? null;
                                const isWaiting =
                                    booking.status === 'waiting_verification';

                                return (
                                    <div
                                        key={booking.id}
                                        data-testid={`verification-row-${booking.booking_code}`}
                                        className="rounded-[18px] border border-[#EEF0F2] bg-[#F8F8F9] p-4 transition-colors hover:border-[#D5D8DD]"
                                    >
                                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                                            <div className="flex min-w-0 flex-1 items-start gap-3.5">
                                                {isFifoQueue && (
                                                    <div
                                                        className={cn(
                                                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-xs font-bold',
                                                            queueNumber === 1
                                                                ? 'bg-[#E8402F] text-white shadow-[0_6px_14px_rgba(232,64,47,0.28)]'
                                                                : 'bg-white text-[#23262D] shadow-[0_2px_8px_rgba(30,40,60,0.06)]',
                                                        )}
                                                        title={`Urutan FIFO #${queueNumber}`}
                                                    >
                                                        #{queueNumber}
                                                    </div>
                                                )}

                                                <div className="min-w-0 flex-1 space-y-1.5">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <Link
                                                            href={verificationShow.url(
                                                                booking.id,
                                                            )}
                                                            className="font-mono text-sm font-bold text-[#23262D] hover:text-[#E8402F]"
                                                        >
                                                            {
                                                                booking.booking_code
                                                            }
                                                        </Link>
                                                        <Badge
                                                            variant={
                                                                statusBadge.variant
                                                            }
                                                        >
                                                            {statusBadge.label}
                                                        </Badge>
                                                        {booking.eticket_code && (
                                                            <Badge variant="blue">
                                                                {
                                                                    booking.eticket_code
                                                                }
                                                            </Badge>
                                                        )}
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7078]">
                                                        <span className="font-semibold text-[#23262D]">
                                                            {booking.user.name}
                                                        </span>
                                                        <span>
                                                            {booking.user.email}
                                                        </span>
                                                        {booking.showtime && (
                                                            <span>
                                                                ·{' '}
                                                                <strong className="font-semibold text-[#23262D]">
                                                                    {
                                                                        booking
                                                                            .showtime
                                                                            .movie
                                                                            .title
                                                                    }
                                                                </strong>{' '}
                                                                (
                                                                {
                                                                    booking
                                                                        .showtime
                                                                        .studio
                                                                        .cinema
                                                                        .name
                                                                }{' '}
                                                                ·{' '}
                                                                {
                                                                    booking
                                                                        .showtime
                                                                        .studio
                                                                        .name
                                                                }{' '}
                                                                ·{' '}
                                                                {
                                                                    booking
                                                                        .showtime
                                                                        .show_date
                                                                }{' '}
                                                                {
                                                                    booking
                                                                        .showtime
                                                                        .starts_at_time
                                                                }
                                                                )
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#8A8F98]">
                                                        <span>
                                                            Kursi:{' '}
                                                            <strong className="font-semibold text-[#23262D]">
                                                                {seatCodes.length >
                                                                0
                                                                    ? seatCodes.join(
                                                                          ', ',
                                                                      )
                                                                    : `${booking.seat_count} kursi`}
                                                            </strong>
                                                        </span>
                                                        {booking.latest_payment && (
                                                            <span>
                                                                Metode:{' '}
                                                                <strong className="font-semibold text-[#23262D]">
                                                                    {
                                                                        booking
                                                                            .latest_payment
                                                                            .payment_method_snapshot
                                                                            .name
                                                                    }
                                                                </strong>
                                                            </span>
                                                        )}
                                                        <span>
                                                            Unggah:{' '}
                                                            <strong className="font-medium text-[#23262D]">
                                                                {formatDateTime(
                                                                    booking.submitted_at,
                                                                )}
                                                            </strong>
                                                        </span>
                                                    </div>

                                                    {booking.status ===
                                                        'rejected' &&
                                                        booking.rejection_reason && (
                                                            <p className="rounded-[10px] border border-[#E8402F]/20 bg-[#FFF5F4] px-3 py-1.5 text-[11px] text-[#B83225]">
                                                                Alasan:{' '}
                                                                {
                                                                    booking.rejection_reason
                                                                }
                                                            </p>
                                                        )}
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF0F2] pt-3 lg:justify-end lg:border-t-0 lg:pt-0">
                                                <div className="text-left lg:mr-2 lg:text-right">
                                                    <p className="text-[10px] font-medium tracking-wider text-[#8A8F98] uppercase">
                                                        Total Tagihan
                                                    </p>
                                                    <p className="text-sm font-bold text-[#23262D]">
                                                        {formatCurrency(
                                                            booking.total_amount,
                                                        )}
                                                    </p>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-2">
                                                    {proofUrl && (
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() =>
                                                                handleOpenPreview(
                                                                    booking,
                                                                )
                                                            }
                                                        >
                                                            Pratinjau Bukti
                                                        </Button>
                                                    )}

                                                    <Link
                                                        href={verificationShow.url(
                                                            booking.id,
                                                        )}
                                                    >
                                                        <Button
                                                            type="button"
                                                            variant="secondary"
                                                            size="sm"
                                                        >
                                                            Detail
                                                        </Button>
                                                    </Link>

                                                    {isWaiting && (
                                                        <>
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() =>
                                                                    handleOpenRejectModal(
                                                                        booking,
                                                                    )
                                                                }
                                                                className="border-[#E8402F]/30 text-[#C42D1E] hover:border-[#E8402F]/50 hover:bg-[#FFF5F4]"
                                                            >
                                                                Tolak
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                variant="primary"
                                                                size="sm"
                                                                isLoading={
                                                                    approvingId ===
                                                                    booking.id
                                                                }
                                                                onClick={() =>
                                                                    setApproveTarget(
                                                                        booking,
                                                                    )
                                                                }
                                                            >
                                                                Setujui
                                                            </Button>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Pagination */}
                    {bookings.last_page > 1 && (
                        <nav
                            aria-label="Navigasi halaman verifikasi"
                            className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF0F2] pt-4"
                        >
                            <p className="text-xs text-[#8A8F98]">
                                Halaman {bookings.current_page} dari{' '}
                                {bookings.last_page} ({bookings.total} pesanan)
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                                {bookings.links.map((link, idx) =>
                                    link.url ? (
                                        <Link
                                            key={idx}
                                            href={link.url}
                                            preserveScroll
                                            className={cn(
                                                'inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] px-2.5 text-xs font-medium transition-colors',
                                                link.active
                                                    ? 'bg-[#6DBFE6] font-bold text-white'
                                                    : 'bg-[#F3F4F6] text-[#6B7078] hover:bg-[#E8E9EC] hover:text-[#23262D]',
                                            )}
                                        >
                                            {link.label
                                                .replace('&laquo;', '«')
                                                .replace('&raquo;', '»')}
                                        </Link>
                                    ) : (
                                        <span
                                            key={idx}
                                            className="inline-flex h-8 min-w-8 items-center justify-center rounded-[10px] px-2.5 text-xs text-[#C9CCD2]"
                                        >
                                            {link.label
                                                .replace('&laquo;', '«')
                                                .replace('&raquo;', '»')}
                                        </span>
                                    ),
                                )}
                            </div>
                        </nav>
                    )}
                </CardContent>
            </Card>

            {/* Proof Preview Modal (Image Zoom + PDF) */}
            <Modal
                open={previewBooking !== null}
                onClose={() => setPreviewBooking(null)}
                title={
                    previewBooking
                        ? `Bukti Pembayaran ${previewBooking.booking_code}`
                        : undefined
                }
                description={
                    previewBooking
                        ? `${previewBooking.user.name} · ${formatCurrency(previewBooking.total_amount)}`
                        : undefined
                }
                size="xl"
                footer={
                    previewBooking?.latest_payment?.proof_url ? (
                        <>
                            {previewBooking.latest_payment.proof_mime !==
                                'application/pdf' && (
                                <div className="mr-auto flex items-center gap-1.5">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={previewZoom <= 1}
                                        onClick={() =>
                                            setPreviewZoom((z) =>
                                                Math.max(1, z - 0.5),
                                            )
                                        }
                                    >
                                        -
                                    </Button>
                                    <span className="min-w-12 text-center text-xs font-semibold text-[#23262D]">
                                        {Math.round(previewZoom * 100)}%
                                    </span>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={previewZoom >= 3}
                                        onClick={() =>
                                            setPreviewZoom((z) =>
                                                Math.min(3, z + 0.5),
                                            )
                                        }
                                    >
                                        +
                                    </Button>
                                    {previewZoom !== 1 && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setPreviewZoom(1)}
                                        >
                                            Reset
                                        </Button>
                                    )}
                                </div>
                            )}
                            <a
                                href={previewBooking.latest_payment.proof_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-9 items-center rounded-[10px] border border-[#E6E8EB] bg-white px-3.5 text-xs font-medium text-[#23262D] hover:bg-[#F3F4F6]"
                            >
                                Buka Tab Baru
                            </a>
                            <Link
                                href={verificationShow.url(previewBooking.id)}
                            >
                                <Button variant="primary" size="sm">
                                    Buka Detail Verifikasi
                                </Button>
                            </Link>
                        </>
                    ) : undefined
                }
            >
                {previewBooking?.latest_payment?.proof_url && (
                    <div className="max-h-[65vh] overflow-auto rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9] p-3">
                        {previewBooking.latest_payment.proof_mime ===
                        'application/pdf' ? (
                            <iframe
                                src={previewBooking.latest_payment.proof_url}
                                title={`Bukti Pembayaran PDF ${previewBooking.booking_code}`}
                                className="h-[58vh] w-full rounded-[12px] bg-white"
                            />
                        ) : (
                            <div className="flex min-h-[300px] items-center justify-center overflow-auto">
                                <img
                                    src={
                                        previewBooking.latest_payment.proof_url
                                    }
                                    alt={`Bukti pembayaran ${previewBooking.booking_code}`}
                                    style={{
                                        transform: `scale(${previewZoom})`,
                                        transformOrigin: 'center center',
                                    }}
                                    className="max-h-[58vh] rounded-[12px] object-contain transition-transform duration-150"
                                />
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* Approve Confirmation Modal */}
            <Modal
                open={approveTarget !== null}
                onClose={() => {
                    if (approvingId === null) {
                        setApproveTarget(null);
                    }
                }}
                title="Setujui Pembayaran?"
                description={
                    approveTarget
                        ? `Pesanan ${approveTarget.booking_code} atas nama ${approveTarget.user.name} akan dikonfirmasi.`
                        : undefined
                }
                size="sm"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={approvingId !== null}
                            onClick={() => setApproveTarget(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            isLoading={approvingId !== null}
                            onClick={handleConfirmApprove}
                        >
                            Ya, Setujui &amp; Terbitkan E-Ticket
                        </Button>
                    </>
                }
            >
                {approveTarget && (
                    <div className="space-y-3 rounded-[14px] bg-[#F8F8F9] p-4 text-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[#8A8F98]">Nominal</span>
                            <span className="font-bold text-[#23262D]">
                                {formatCurrency(approveTarget.total_amount)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-[#8A8F98]">Kursi</span>
                            <span className="font-semibold text-[#23262D]">
                                {(approveTarget.seats ?? [])
                                    .map((s) => s.seat_code)
                                    .join(', ')}
                            </span>
                        </div>
                        <p className="pt-1 text-[11px] leading-relaxed text-[#6B7078]">
                            Status pesanan akan berubah menjadi{' '}
                            <strong>confirmed</strong>, kursi menjadi{' '}
                            <strong>BUYOUT</strong>, dan E-Ticket otomatis
                            terbit di menu Tickets pembeli.
                        </p>
                    </div>
                )}
            </Modal>

            {/* Reject Reason Modal */}
            <Modal
                open={rejectTarget !== null}
                onClose={() => {
                    if (!rejectForm.processing) {
                        setRejectTarget(null);
                    }
                }}
                title="Tolak Pembayaran"
                description={
                    rejectTarget
                        ? `Masukkan alasan penolakan untuk pesanan ${rejectTarget.booking_code} (minimal 5 karakter).`
                        : undefined
                }
                size="md"
            >
                <form onSubmit={handleSubmitReject} className="space-y-4">
                    <Textarea
                        name="rejection_reason"
                        label="Alasan Penolakan (Wajib)"
                        placeholder="Contoh: Nominal transfer tidak sesuai total tagihan atau bukti transfer buram/tidak terbaca."
                        value={rejectForm.data.rejection_reason}
                        onChange={(e) =>
                            rejectForm.setData(
                                'rejection_reason',
                                e.target.value,
                            )
                        }
                        error={rejectForm.errors.rejection_reason}
                        hint="Minimal 5 karakter. Alasan ini akan ditampilkan kepada pembeli."
                        required
                    />

                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={rejectForm.processing}
                            onClick={() => setRejectTarget(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            isLoading={rejectForm.processing}
                        >
                            Tolak &amp; Lepas Kursi
                        </Button>
                    </div>
                </form>
            </Modal>
        </AdminShell>
    );
}
