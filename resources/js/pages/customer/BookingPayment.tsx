import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { cancel } from '@/actions/App/Http/Controllers/Customer/BookingController';
import { store as storePaymentProof } from '@/actions/App/Http/Controllers/Customer/PaymentProofController';
import { index as ticketsIndex } from '@/actions/App/Http/Controllers/Customer/TicketController';
import { AppShell } from '@/components/cinema';
import {
    BOOKING_STATUS_BADGE_MAP,
    BookingSummaryColumn,
    PaymentMethodPicker,
    PaymentProofForm,
    PaymentProofModal,
    PaymentStatusPanel,
    computeRemainingSeconds,
} from '@/components/customer/payment';
import { Badge, Button, Modal } from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import type { Booking, PaymentMethod, SharedProps } from '@/types';

interface BookingPaymentProps {
    booking: Booking;
    paymentMethods: PaymentMethod[];
    serverNow: string;
}

interface PaymentProofFormData {
    payment_method_id: number | '';
    proof: File | null;
    sender_name: string;
    customer_note: string;
}

export default function BookingPayment({
    booking,
    paymentMethods,
    serverNow,
}: BookingPaymentProps) {
    const { props } = usePage<SharedProps>();

    const serverOffsetMs = useMemo(() => {
        const parsedServer = Date.parse(serverNow);

        return Number.isNaN(parsedServer) ? 0 : parsedServer - Date.now();
    }, [serverNow]);

    const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
        computeRemainingSeconds(booking.expires_at, serverOffsetMs),
    );
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [qrPreviewMethod, setQrPreviewMethod] =
        useState<PaymentMethod | null>(null);
    const [proofModalOpen, setProofModalOpen] = useState(false);
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    const isPendingPayment = booking.status === 'pending_payment';
    const isHoldExpired = isPendingPayment && remainingSeconds <= 0;

    useEffect(() => {
        setRemainingSeconds(
            computeRemainingSeconds(booking.expires_at, serverOffsetMs),
        );

        if (!isPendingPayment || !booking.expires_at) {
            return;
        }

        const timer = window.setInterval(() => {
            const next = computeRemainingSeconds(
                booking.expires_at,
                serverOffsetMs,
            );
            setRemainingSeconds(next);

            if (next <= 0) {
                window.clearInterval(timer);
            }
        }, 1000);

        return () => {
            window.clearInterval(timer);
        };
    }, [booking.expires_at, isPendingPayment, serverOffsetMs]);

    const form = useForm<PaymentProofFormData>({
        payment_method_id: paymentMethods[0]?.id ?? '',
        proof: null,
        sender_name: '',
        customer_note: '',
    });

    const selectedMethod = useMemo(
        () =>
            paymentMethods.find(
                (method) => method.id === form.data.payment_method_id,
            ) ?? null,
        [paymentMethods, form.data.payment_method_id],
    );

    const handleCopy = (key: string, value: string) => {
        void (async () => {
            try {
                await navigator.clipboard.writeText(value);
                setCopiedKey(key);
                window.setTimeout(() => {
                    setCopiedKey((current) =>
                        current === key ? null : current,
                    );
                }, 2000);
            } catch {
                // Clipboard permission may be restricted in non-HTTPS environments.
            }
        })();
    };

    const handleUploadSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!isPendingPayment || isHoldExpired) {
            return;
        }

        form.post(storePaymentProof.url(booking.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.reset('proof', 'sender_name', 'customer_note');
            },
        });
    };

    const handleCancelBooking = () => {
        setCancelling(true);

        router.post(
            cancel.url(booking.id),
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setCancelling(false);
                    setCancelModalOpen(false);
                },
            },
        );
    };

    const statusBadge = BOOKING_STATUS_BADGE_MAP[booking.status];

    return (
        <AppShell activeNav="tickets" size="wide">
            <Head title={`Pembayaran ${booking.booking_code}`} />

            <div className="flex flex-1 flex-col">
                {/* Compact Header */}
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 sm:px-7">
                    <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                        <h1 className="font-display text-lg leading-6 tracking-[-0.015em] text-[var(--text-primary)]">
                            <span className="font-bold">Pembayaran</span>{' '}
                            <span className="font-mono text-base font-medium text-[var(--text-secondary)]">
                                {booking.booking_code}
                            </span>
                        </h1>
                        <Badge variant={statusBadge.variant}>
                            {statusBadge.label}
                        </Badge>
                    </div>

                    <Link
                        href={ticketsIndex.url()}
                        className="inline-flex min-h-9 items-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-secondary)] focus-ring transition-colors hover:border-[var(--border-control)] hover:text-[var(--text-primary)]"
                    >
                        Daftar Tiket Saya &rarr;
                    </Link>
                </header>

                {/* Responsive 2-Column Body (no rigid overflow-hidden clipping) */}
                <div className="flex flex-1 flex-col gap-4 bg-[var(--bg-seatmap)] p-4 sm:p-6">
                    {props.flash?.success && (
                        <div
                            role="status"
                            className="rounded-[12px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-4 py-2.5 text-xs font-medium text-[var(--status-success-text)]"
                        >
                            {props.flash.success}
                        </div>
                    )}

                    {props.flash?.error && (
                        <div
                            role="alert"
                            className="rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-2.5 text-xs font-medium text-[var(--status-danger-text)]"
                        >
                            {props.flash.error}
                        </div>
                    )}

                    {isHoldExpired && (
                        <div
                            role="alert"
                            className="rounded-[12px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-2.5 text-xs font-medium text-[var(--status-danger-text)]"
                        >
                            Batas waktu hold 15 menit telah berakhir. Unggah
                            bukti tidak tersedia dan kursi akan dilepas
                            otomatis.
                        </div>
                    )}

                    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-5">
                        {/* Left Column: Summary & Hold Timer */}
                        <div className="lg:sticky lg:top-6 lg:col-span-5">
                            <BookingSummaryColumn
                                booking={booking}
                                currency={props.currency}
                                isPendingPayment={isPendingPayment}
                                isHoldExpired={isHoldExpired}
                                remainingSeconds={remainingSeconds}
                                copiedKey={copiedKey}
                                onCopy={handleCopy}
                                onOpenCancelModal={() =>
                                    setCancelModalOpen(true)
                                }
                            />
                        </div>

                        {/* Right Column: Payment Instructions + Proof Upload OR Status Panel */}
                        <div className="lg:col-span-7">
                            {isPendingPayment ? (
                                <PaymentProofForm
                                    selectedMethod={selectedMethod}
                                    totalAmount={booking.total_amount}
                                    currency={props.currency}
                                    proof={form.data.proof}
                                    senderName={form.data.sender_name}
                                    customerNote={form.data.customer_note}
                                    errors={form.errors}
                                    processing={form.processing}
                                    disabled={isHoldExpired}
                                    onProofChange={(file) =>
                                        form.setData('proof', file)
                                    }
                                    onSenderNameChange={(value) =>
                                        form.setData('sender_name', value)
                                    }
                                    onCustomerNoteChange={(value) =>
                                        form.setData('customer_note', value)
                                    }
                                    onSubmit={handleUploadSubmit}
                                >
                                    <PaymentMethodPicker
                                        paymentMethods={paymentMethods}
                                        selectedMethodId={
                                            form.data.payment_method_id
                                        }
                                        onSelectMethod={(id) =>
                                            form.setData(
                                                'payment_method_id',
                                                id,
                                            )
                                        }
                                        totalAmount={booking.total_amount}
                                        currency={props.currency}
                                        copiedKey={copiedKey}
                                        onCopy={handleCopy}
                                        onPreviewQr={setQrPreviewMethod}
                                        error={form.errors.payment_method_id}
                                    />
                                </PaymentProofForm>
                            ) : (
                                <PaymentStatusPanel
                                    booking={booking}
                                    onOpenProofModal={() =>
                                        setProofModalOpen(true)
                                    }
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal Pratinjau QRIS */}
            <Modal
                open={qrPreviewMethod !== null}
                onClose={() => setQrPreviewMethod(null)}
                size="sm"
                title={qrPreviewMethod?.name ?? 'Pratinjau QRIS'}
                description={
                    qrPreviewMethod?.account_holder ??
                    'Pindai QR Code berikut untuk membayar'
                }
            >
                {qrPreviewMethod?.qr_code_url && (
                    <div className="flex flex-col items-center gap-4 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6">
                        <div className="rounded-[14px] bg-white p-3 shadow-[var(--shadow-card)]">
                            <img
                                src={qrPreviewMethod.qr_code_url}
                                alt={`QR Code ${qrPreviewMethod.name}`}
                                className="max-h-72 w-full object-contain"
                            />
                        </div>
                        <p className="font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                            Nominal:{' '}
                            {formatCurrency(
                                booking.total_amount,
                                props.currency,
                            )}
                        </p>
                    </div>
                )}
            </Modal>

            {/* Modal Pratinjau Bukti Pembayaran */}
            <PaymentProofModal
                open={proofModalOpen}
                onClose={() => setProofModalOpen(false)}
                payment={booking.latest_payment ?? null}
                bookingCode={booking.booking_code}
                currency={props.currency}
            />

            {/* Modal Konfirmasi Pembatalan */}
            <Modal
                open={cancelModalOpen}
                onClose={() => {
                    if (!cancelling) {
                        setCancelModalOpen(false);
                    }
                }}
                size="sm"
                title="Batalkan Pesanan Ini?"
                description={`Pesanan ${booking.booking_code} akan dibatalkan dan seluruh kursi yang dikunci akan dilepas kembali menjadi AVAILABLE.`}
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={cancelling}
                            onClick={() => setCancelModalOpen(false)}
                        >
                            Tutup
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            isLoading={cancelling}
                            onClick={handleCancelBooking}
                        >
                            Ya, Batalkan Pesanan
                        </Button>
                    </>
                }
            >
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    Setelah dibatalkan, Anda dapat memilih kursi kembali dari
                    layar pemesanan utama selama kursi masih tersedia.
                </p>
            </Modal>
        </AppShell>
    );
}
