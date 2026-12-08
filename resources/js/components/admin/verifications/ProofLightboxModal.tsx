import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { Button, Modal } from '@/components/ui';
import type { Booking } from '@/types';
import { formatBookingCurrency } from './types';

export interface ProofLightboxModalProps {
    booking: Booking | null;
    open: boolean;
    onClose: () => void;
    detailHref?: string;
}

export function ProofLightboxModal({
    booking,
    open,
    onClose,
    detailHref,
}: ProofLightboxModalProps) {
    const [zoom, setZoom] = useState(1);

    const payment = booking?.latest_payment ?? null;
    const proofUrl = payment?.proof_url ?? null;
    const isPdf = payment?.proof_mime === 'application/pdf';

    const handleClose = () => {
        setZoom(1);
        onClose();
    };

    return (
        <Modal
            open={open && Boolean(booking && proofUrl)}
            onClose={handleClose}
            title={
                booking ? `Bukti Pembayaran ${booking.booking_code}` : undefined
            }
            description={
                booking
                    ? `${booking.user?.name ?? 'Pembeli'} · ${formatBookingCurrency(booking.total_amount, booking.currency)}`
                    : undefined
            }
            size="2xl"
            footer={
                proofUrl ? (
                    <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                        {!isPdf ? (
                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={zoom <= 1}
                                    onClick={() =>
                                        setZoom((z) =>
                                            Math.max(
                                                1,
                                                Number((z - 0.5).toFixed(1)),
                                            ),
                                        )
                                    }
                                    aria-label="Perkecil gambar bukti pembayaran"
                                >
                                    −
                                </Button>
                                <span className="min-w-12 text-center font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                                    {Math.round(zoom * 100)}%
                                </span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={zoom >= 3}
                                    onClick={() =>
                                        setZoom((z) =>
                                            Math.min(
                                                3,
                                                Number((z + 0.5).toFixed(1)),
                                            ),
                                        )
                                    }
                                    aria-label="Perbesar gambar bukti pembayaran"
                                >
                                    +
                                </Button>
                                {zoom !== 1 && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setZoom(1)}
                                    >
                                        Reset
                                    </Button>
                                )}
                            </div>
                        ) : (
                            <span className="text-xs text-[var(--text-muted)]">
                                Dokumen PDF · Private Storage
                            </span>
                        )}

                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                            <a
                                href={proofUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-9 items-center rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-subtle)]"
                            >
                                Buka Tab Baru
                            </a>
                            {detailHref && (
                                <Link href={detailHref}>
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="sm"
                                    >
                                        Halaman Penuh
                                    </Button>
                                </Link>
                            )}
                            <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={handleClose}
                            >
                                Tutup
                            </Button>
                        </div>
                    </div>
                ) : undefined
            }
        >
            {booking && proofUrl && (
                /* Latar gelap terkendali (--bg-canvas dark) untuk kontras optimal saat inspeksi struk transfer di Dark & Light Mode */
                <div
                    data-theme="dark"
                    className="scrollbar-thin max-h-[68vh] overflow-auto rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 sm:p-4"
                >
                    {isPdf ? (
                        <iframe
                            src={proofUrl}
                            title={`Bukti Pembayaran PDF ${booking.booking_code}`}
                            className="h-[62vh] w-full rounded-[12px] bg-white"
                        />
                    ) : (
                        <div className="flex min-h-[340px] items-center justify-center overflow-auto">
                            <img
                                src={proofUrl}
                                alt={`Bukti pembayaran ${booking.booking_code}`}
                                onClick={() => setZoom((z) => (z >= 2 ? 1 : 2))}
                                style={{
                                    transform: `scale(${zoom})`,
                                    transformOrigin: 'center center',
                                }}
                                className={
                                    zoom >= 2
                                        ? 'max-h-[62vh] cursor-zoom-out rounded-[12px] object-contain shadow-[var(--shadow-elevated)] transition-transform duration-150'
                                        : 'max-h-[62vh] cursor-zoom-in rounded-[12px] object-contain shadow-[var(--shadow-elevated)] transition-transform duration-150'
                                }
                            />
                        </div>
                    )}
                </div>
            )}
        </Modal>
    );
}
