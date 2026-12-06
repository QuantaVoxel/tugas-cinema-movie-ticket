import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import {
    approve as approveVerification,
    index as verificationsIndex,
    reject as rejectVerification,
} from '@/actions/App/Http/Controllers/Admin/PaymentVerificationController';
import { AdminShell } from '@/components/admin/AdminShell';
import {
    ApproveConfirmModal,
    ProofLightboxModal,
    RejectReasonModal,
    SEAT_LOCK_BADGE_MAP,
    STATUS_BADGE_MAP,
    formatBookingCurrency,
    formatBytes,
    formatDateTime,
    type VerificationShowBooking,
} from '@/components/admin/verifications';
import { Badge, Button, SplitPane } from '@/components/ui';
import type { SharedProps } from '@/types';

interface VerificationShowProps {
    booking: VerificationShowBooking;
    queuePosition: number | null;
    pendingVerificationsCount: number;
}

export default function VerificationShow({
    booking,
    queuePosition,
    pendingVerificationsCount,
}: VerificationShowProps) {
    const { props } = usePage<SharedProps>();
    const pageErrors = (props.errors ?? {}) as Record<string, string>;

    const [zoomLevel, setZoomLevel] = useState(1);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [approveModalOpen, setApproveModalOpen] = useState(false);
    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [rejectClientError, setRejectClientError] = useState<
        string | undefined
    >(undefined);
    const [approving, setApproving] = useState(false);

    const rejectForm = useForm<{ rejection_reason: string }>({
        rejection_reason: '',
    });

    const isWaiting = booking.status === 'waiting_verification';
    const statusBadge = STATUS_BADGE_MAP[booking.status];
    const payment = booking.latest_payment ?? null;
    const proofUrl = payment?.proof_url ?? null;
    const isPdf = payment?.proof_mime === 'application/pdf';
    const seats = booking.seats ?? [];
    const showtime = booking.showtime;
    const amountMatches =
        payment !== null && payment.amount === booking.total_amount;

    const handleApprove = () => {
        setApproving(true);

        router.post(
            approveVerification.url(booking.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setApproving(false);
                    setApproveModalOpen(false);
                },
            },
        );
    };

    const handleOpenRejectModal = () => {
        rejectForm.setData('rejection_reason', '');
        rejectForm.clearErrors();
        setRejectClientError(undefined);
        setRejectModalOpen(true);
    };

    const handleRejectSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const trimmed = rejectForm.data.rejection_reason.trim();
        if (trimmed.length < 5) {
            setRejectClientError(
                'Alasan penolakan wajib diisi minimal 5 karakter.',
            );
            return;
        }

        setRejectClientError(undefined);
        rejectForm.post(rejectVerification.url(booking.id), {
            preserveScroll: true,
            onSuccess: () => {
                setRejectModalOpen(false);
                rejectForm.reset();
            },
        });
    };

    return (
        <AdminShell
            title={`Verifikasi ${booking.booking_code}`}
            subtitle="Periksa kesesuaian nominal, metode transfer, dan bukti pembayaran sebelum mengambil keputusan."
            activeNav="verifications"
            pendingVerificationsCount={pendingVerificationsCount}
            compact
            fullHeight
            maxWidth="wide"
            actions={
                <Link href={verificationsIndex.url()}>
                    <Button variant="outline" size="sm">
                        &larr; Kembali ke Antrean
                    </Button>
                </Link>
            }
            toolbar={
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#23262D]">
                            {booking.booking_code}
                        </span>
                        <Badge variant={statusBadge.variant}>
                            {statusBadge.label}
                        </Badge>
                        {queuePosition !== null && isWaiting && (
                            <Badge
                                variant={
                                    queuePosition === 1 ? 'red' : 'neutral'
                                }
                            >
                                Antrean FIFO #{queuePosition}
                            </Badge>
                        )}
                        {booking.eticket_code && (
                            <Badge variant="blue">
                                E-Ticket: {booking.eticket_code}
                            </Badge>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B7078]">
                        <span>
                            Dibuat:{' '}
                            <strong className="font-semibold text-[#23262D]">
                                {formatDateTime(booking.created_at)}
                            </strong>
                        </span>
                        {booking.submitted_at && (
                            <span>
                                Diunggah:{' '}
                                <strong className="font-semibold text-[#23262D]">
                                    {formatDateTime(booking.submitted_at)}
                                </strong>
                            </span>
                        )}
                    </div>
                </div>
            }
        >
            <Head title={`Verifikasi ${booking.booking_code} — Admin`} />

            {pageErrors.booking && (
                <div
                    role="alert"
                    className="shrink-0 rounded-[12px] border border-[#E8402F]/25 bg-[#FFF5F4] px-4 py-2.5 text-xs font-medium text-[#B83225]"
                >
                    {pageErrors.booking}
                </div>
            )}

            <SplitPane
                ratio="1/2"
                height="fill"
                surface="card"
                leftAriaLabel="Pratinjau bukti pembayaran"
                rightAriaLabel="Ringkasan pesanan dan keputusan verifikasi"
                leftBodyClassName="p-0"
                rightBodyClassName="p-0"
                leftHeader={
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                            <h2 className="text-sm font-bold text-[#23262D]">
                                Pratinjau{' '}
                                <span className="font-normal text-[#6B7078]">
                                    Bukti Pembayaran
                                </span>
                            </h2>
                            <p className="truncate text-[11px] text-[#8A8F98]">
                                {payment
                                    ? `${payment.proof_mime} · ${formatBytes(payment.proof_size)}`
                                    : 'Disajikan dari private storage terotorisasi'}
                            </p>
                        </div>

                        {proofUrl && (
                            <div className="flex flex-wrap items-center gap-1.5">
                                {!isPdf && (
                                    <>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={zoomLevel <= 1}
                                            onClick={() =>
                                                setZoomLevel((z) =>
                                                    Math.max(
                                                        1,
                                                        Number(
                                                            (z - 0.5).toFixed(
                                                                1,
                                                            ),
                                                        ),
                                                    ),
                                                )
                                            }
                                            aria-label="Perkecil pratinjau"
                                            className="h-8 rounded-[9px] px-2.5"
                                        >
                                            −
                                        </Button>
                                        <span className="min-w-10 text-center text-[11px] font-semibold text-[#23262D]">
                                            {Math.round(zoomLevel * 100)}%
                                        </span>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={zoomLevel >= 3}
                                            onClick={() =>
                                                setZoomLevel((z) =>
                                                    Math.min(
                                                        3,
                                                        Number(
                                                            (z + 0.5).toFixed(
                                                                1,
                                                            ),
                                                        ),
                                                    ),
                                                )
                                            }
                                            aria-label="Perbesar pratinjau"
                                            className="h-8 rounded-[9px] px-2.5"
                                        >
                                            +
                                        </Button>
                                    </>
                                )}
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => setLightboxOpen(true)}
                                    className="h-8 rounded-[9px] px-3 text-xs"
                                >
                                    Perbesar
                                </Button>
                                <a
                                    href={proofUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex h-8 items-center rounded-[9px] border border-[#E6E8EB] bg-white px-2.5 text-xs font-medium text-[#23262D] focus-ring-blue hover:bg-[#F3F4F6]"
                                >
                                    Tab Baru
                                </a>
                            </div>
                        )}
                    </div>
                }
                left={
                    <div className="flex h-full min-h-[300px] flex-col p-4">
                        {proofUrl ? (
                            isPdf ? (
                                <div className="flex-1 overflow-hidden rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9]">
                                    <iframe
                                        src={proofUrl}
                                        title={`Pratinjau PDF ${booking.booking_code}`}
                                        className="h-full min-h-[320px] w-full bg-white"
                                    />
                                </div>
                            ) : (
                                <div className="flex scrollbar-thin flex-1 items-center justify-center overflow-auto rounded-[16px] border border-[#EEF0F2] bg-[#F8F8F9] p-3">
                                    <img
                                        src={proofUrl}
                                        alt={`Bukti transfer ${booking.booking_code}`}
                                        onClick={() => setLightboxOpen(true)}
                                        style={{
                                            transform: `scale(${zoomLevel})`,
                                            transformOrigin: 'center center',
                                        }}
                                        className="max-h-full max-w-full cursor-zoom-in rounded-[12px] object-contain transition-transform duration-150"
                                    />
                                </div>
                            )
                        ) : (
                            <div className="flex flex-1 flex-col items-center justify-center rounded-[16px] border border-dashed border-[#D5D8DD] bg-[#F8F8F9] px-5 py-10 text-center">
                                <p className="text-xs font-semibold text-[#23262D]">
                                    Belum ada bukti pembayaran yang diunggah
                                </p>
                                <p className="mt-1 text-[11px] text-[#8A8F98]">
                                    Pesanan ini belum memiliki lampiran
                                    pembayaran.
                                </p>
                            </div>
                        )}
                    </div>
                }
                leftFooter={
                    payment ? (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
                            <div>
                                <p className="text-[10px] font-medium text-[#8A8F98]">
                                    Metode Tujuan
                                </p>
                                <p className="truncate font-semibold text-[#23262D]">
                                    {payment.payment_method_snapshot.name}
                                </p>
                                {payment.payment_method_snapshot
                                    .account_number && (
                                    <p className="truncate font-mono text-[11px] text-[#6B7078]">
                                        {
                                            payment.payment_method_snapshot
                                                .account_number
                                        }
                                    </p>
                                )}
                            </div>
                            <div>
                                <p className="text-[10px] font-medium text-[#8A8F98]">
                                    Pengirim
                                </p>
                                <p className="truncate font-semibold text-[#23262D]">
                                    {payment.sender_name || '-'}
                                </p>
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                                <p className="text-[10px] font-medium text-[#8A8F98]">
                                    Nominal Bukti
                                </p>
                                <p className="font-bold text-[#23262D]">
                                    {formatBookingCurrency(
                                        payment.amount,
                                        booking.currency,
                                    )}
                                </p>
                            </div>
                            {payment.customer_note && (
                                <div className="col-span-2 border-t border-[#E6E8EB] pt-1.5 sm:col-span-3">
                                    <span className="text-[11px] text-[#8A8F98]">
                                        Catatan:{' '}
                                    </span>
                                    <span className="text-[11px] text-[#23262D]">
                                        {payment.customer_note}
                                    </span>
                                </div>
                            )}
                        </div>
                    ) : undefined
                }
                rightHeader={
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-sm font-bold text-[#23262D]">
                                Ringkasan{' '}
                                <span className="font-normal text-[#6B7078]">
                                    Pesanan &amp; Pembeli
                                </span>
                            </h2>
                            <p className="text-[11px] text-[#8A8F98]">
                                Verifikasi kecocokan pembeli, jadwal, dan kursi.
                            </p>
                        </div>

                        <div className="text-right">
                            <p className="text-[10px] font-medium text-[#8A8F98]">
                                Total Tagihan
                            </p>
                            <p className="text-base leading-tight font-bold text-[#23262D]">
                                {formatBookingCurrency(
                                    booking.total_amount,
                                    booking.currency,
                                )}
                            </p>
                        </div>
                    </div>
                }
                right={
                    <div className="space-y-3.5 p-4 sm:p-5">
                        {/* Amount comparison banner */}
                        {payment && (
                            <div className="flex items-center justify-between gap-2 rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] px-3.5 py-2.5 text-xs">
                                <div>
                                    <span className="text-[#6B7078]">
                                        Kecocokan Nominal Transfer
                                    </span>
                                    <p className="font-semibold text-[#23262D]">
                                        Bukti{' '}
                                        {formatBookingCurrency(
                                            payment.amount,
                                            booking.currency,
                                        )}{' '}
                                        vs Tagihan{' '}
                                        {formatBookingCurrency(
                                            booking.total_amount,
                                            booking.currency,
                                        )}
                                    </p>
                                </div>
                                <Badge
                                    variant={amountMatches ? 'success' : 'red'}
                                >
                                    {amountMatches
                                        ? 'Nominal Cocok'
                                        : 'Nominal Berbeda'}
                                </Badge>
                            </div>
                        )}

                        {/* Buyer Info */}
                        <div className="rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] p-3.5 text-xs">
                            <p className="text-[11px] text-[#8A8F98]">
                                Data Pembeli
                            </p>
                            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                                <p className="text-sm font-bold text-[#23262D]">
                                    {booking.user.name}
                                </p>
                                {booking.user.phone && (
                                    <span className="font-mono text-[11px] text-[#6B7078]">
                                        {booking.user.phone}
                                    </span>
                                )}
                            </div>
                            <p className="text-[#6B7078]">
                                {booking.user.email}
                            </p>
                        </div>

                        {/* Showtime Info */}
                        {showtime && (
                            <div className="flex gap-3 rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] p-3.5">
                                {showtime.movie.poster_url ? (
                                    <img
                                        src={showtime.movie.poster_url}
                                        alt={showtime.movie.title}
                                        className="h-18 w-12 shrink-0 rounded-[8px] object-cover"
                                    />
                                ) : (
                                    <div className="flex h-18 w-12 shrink-0 items-center justify-center rounded-[8px] bg-[#E8E9EC] text-xs font-bold text-[#6B7078]">
                                        M
                                    </div>
                                )}

                                <div className="min-w-0 flex-1 space-y-0.5">
                                    <p className="truncate text-sm font-bold text-[#23262D]">
                                        {showtime.movie.title}
                                    </p>
                                    <p className="truncate text-xs text-[#6B7078]">
                                        {showtime.studio.cinema.name} ·{' '}
                                        {showtime.studio.name}
                                    </p>
                                    <p className="text-xs font-semibold text-[#23262D]">
                                        {showtime.formatted_date ??
                                            showtime.show_date}
                                    </p>
                                    <p className="text-[11px] text-[#6B7078]">
                                        Jam {showtime.starts_at_time}
                                        {showtime.ends_at_time
                                            ? ` – ${showtime.ends_at_time}`
                                            : ''}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Seats List */}
                        <div className="space-y-2">
                            <p className="text-xs font-semibold text-[#23262D]">
                                Daftar Kursi ({seats.length})
                            </p>
                            <div className="divide-y divide-[#EEF0F2] rounded-[14px] border border-[#EEF0F2] bg-white">
                                {seats.map((seat) => {
                                    const lockBadge =
                                        SEAT_LOCK_BADGE_MAP[seat.lock_status];

                                    return (
                                        <div
                                            key={seat.id}
                                            className="flex items-center justify-between px-3.5 py-2 text-xs"
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono font-bold text-[#23262D]">
                                                    {seat.seat_code}
                                                </span>
                                                <Badge
                                                    variant={
                                                        seat.seat_type === 'vip'
                                                            ? 'red'
                                                            : 'neutral'
                                                    }
                                                >
                                                    {seat.seat_type === 'vip'
                                                        ? 'VIP'
                                                        : 'Regular'}
                                                </Badge>
                                                <Badge
                                                    variant={lockBadge.variant}
                                                >
                                                    {lockBadge.label}
                                                </Badge>
                                            </div>
                                            <span className="font-semibold text-[#23262D]">
                                                {formatBookingCurrency(
                                                    seat.unit_price,
                                                    booking.currency,
                                                )}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Terminal Decision Audit */}
                        {!isWaiting && (
                            <div className="space-y-2.5 rounded-[14px] border border-[#EEF0F2] bg-[#F8F8F9] p-3.5 text-xs">
                                <p className="text-[11px] font-semibold text-[#23262D]">
                                    Riwayat Keputusan
                                </p>

                                {booking.status === 'confirmed' && (
                                    <div className="rounded-[12px] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                                        <p className="text-[11px] font-medium text-emerald-700">
                                            E-Ticket Terbit
                                        </p>
                                        <p className="mt-0.5 font-mono text-base font-bold text-emerald-900">
                                            {booking.eticket_code}
                                        </p>
                                    </div>
                                )}

                                {booking.status === 'rejected' &&
                                    booking.rejection_reason && (
                                        <div className="rounded-[12px] border border-[#E8402F]/25 bg-[#FFF5F4] px-3.5 py-2.5">
                                            <p className="text-[11px] font-semibold text-[#B83225]">
                                                Alasan Penolakan
                                            </p>
                                            <p className="mt-0.5 leading-relaxed text-[#23262D]">
                                                {booking.rejection_reason}
                                            </p>
                                        </div>
                                    )}

                                {booking.verifier && (
                                    <div className="flex items-center justify-between text-[11px]">
                                        <span className="text-[#8A8F98]">
                                            Diverifikasi oleh
                                        </span>
                                        <span className="font-semibold text-[#23262D]">
                                            {booking.verifier.name} ·{' '}
                                            {formatDateTime(
                                                booking.verified_at,
                                            )}
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                }
                rightFooter={
                    isWaiting ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0">
                                <p className="text-[11px] text-[#8A8F98]">
                                    Keputusan Verifikasi
                                </p>
                                <p className="text-xs font-semibold text-[#23262D]">
                                    Setujui terbitkan E-Ticket atau Tolak lepas
                                    kursi
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleOpenRejectModal}
                                    className="border-[#E8402F]/35 text-[#C42D1E] hover:border-[#E8402F] hover:bg-[#FFF5F4]"
                                >
                                    Tolak
                                </Button>
                                <Button
                                    type="button"
                                    variant="primary"
                                    size="sm"
                                    isLoading={approving}
                                    onClick={() => setApproveModalOpen(true)}
                                >
                                    Setujui (Terbitkan E-Ticket)
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs text-[#6B7078]">
                                Status terminal tidak dapat diubah kembali.
                            </span>
                            <Link href={verificationsIndex.url()}>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                >
                                    Lihat Antrean Lainnya
                                </Button>
                            </Link>
                        </div>
                    )
                }
            />

            <ProofLightboxModal
                booking={booking}
                open={lightboxOpen}
                onClose={() => setLightboxOpen(false)}
            />

            <ApproveConfirmModal
                booking={booking}
                open={approveModalOpen}
                processing={approving}
                onClose={() => setApproveModalOpen(false)}
                onConfirm={handleApprove}
            />

            <RejectReasonModal
                booking={booking}
                open={rejectModalOpen}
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
                onClose={() => setRejectModalOpen(false)}
                onSubmit={handleRejectSubmit}
            />
        </AdminShell>
    );
}
