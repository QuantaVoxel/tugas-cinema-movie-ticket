import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { cancel } from '@/actions/App/Http/Controllers/Customer/BookingController';
import { store as storePaymentProof } from '@/actions/App/Http/Controllers/Customer/PaymentProofController';
import { AppShell } from '@/components/cinema';
import {
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    FileUploader,
    Input,
    Modal,
    Textarea,
    type BadgeVariant,
} from '@/components/ui';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import type {
    Booking,
    BookingStatus,
    PaymentMethod,
    PaymentMethodType,
    SharedProps,
} from '@/types';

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

const STATUS_BADGE_MAP: Record<
    BookingStatus,
    { label: string; variant: BadgeVariant }
> = {
    pending_payment: { label: 'Menunggu Pembayaran', variant: 'warning' },
    waiting_verification: {
        label: 'Menunggu Verifikasi Admin',
        variant: 'blue',
    },
    confirmed: { label: 'Terkonfirmasi / Lunas', variant: 'success' },
    rejected: { label: 'Ditolak Admin', variant: 'red' },
    expired: { label: 'Kedaluwarsa', variant: 'muted' },
    cancelled: { label: 'Dibatalkan', variant: 'muted' },
};

const METHOD_TYPE_LABEL: Record<PaymentMethodType, string> = {
    bank_transfer: 'Transfer Bank',
    ewallet: 'E-Wallet',
    qris: 'QRIS',
};

function computeRemainingSeconds(
    expiresAt: string | null,
    serverOffsetMs: number,
): number {
    if (!expiresAt) {
        return 0;
    }

    const expiresMs = Date.parse(expiresAt);
    if (Number.isNaN(expiresMs)) {
        return 0;
    }

    const adjustedNowMs = Date.now() + serverOffsetMs;

    return Math.max(0, Math.floor((expiresMs - adjustedNowMs) / 1000));
}

function formatCountdown(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatDateTime(isoString: string | null): string {
    if (!isoString) {
        return '-';
    }

    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) {
        return isoString;
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(parsed);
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
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethodType>(
        'all',
    );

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

    const filteredMethods = useMemo(() => {
        if (methodFilter === 'all') {
            return paymentMethods;
        }

        return paymentMethods.filter((method) => method.type === methodFilter);
    }, [methodFilter, paymentMethods]);

    const handleCopy = async (key: string, value: string) => {
        try {
            await navigator.clipboard.writeText(value);
            setCopiedKey(key);
            window.setTimeout(() => {
                setCopiedKey((current) => (current === key ? null : current));
            }, 2000);
        } catch {
            // Clipboard permission may be restricted in non-HTTPS environments.
        }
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

    const statusBadge = STATUS_BADGE_MAP[booking.status];
    const showtime = booking.showtime;
    const seats = booking.seats ?? [];

    return (
        <AppShell activeNav="tickets">
            <Head title={`Pembayaran ${booking.booking_code}`} />

            <div className="flex flex-1 flex-col">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEF0F2] px-6 py-6 sm:px-10">
                    <div>
                        <p className="text-[11px] text-[#8A8F98]">
                            checkout &amp; pembayaran manual
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl leading-7 text-[#23262D]">
                                <span className="font-bold">Pembayaran</span>{' '}
                                <span className="font-mono font-normal text-[#6B7078]">
                                    {booking.booking_code}
                                </span>
                            </h1>
                            <Badge variant={statusBadge.variant}>
                                {statusBadge.label}
                            </Badge>
                        </div>
                    </div>

                    {isPendingPayment ? (
                        <div
                            aria-live="polite"
                            className={cn(
                                'flex items-center gap-3 rounded-[14px] border px-4 py-2.5',
                                isHoldExpired
                                    ? 'border-[#E8402F]/30 bg-[#FFF5F4]'
                                    : remainingSeconds <= 180
                                      ? 'border-amber-200 bg-amber-50'
                                      : 'border-[#6DBFE6]/35 bg-[#6DBFE6]/10',
                            )}
                        >
                            <div>
                                <p className="text-[10px] font-medium tracking-wider text-[#6B7078] uppercase">
                                    Sisa Waktu Hold Kursi
                                </p>
                                <p
                                    className={cn(
                                        'font-mono text-lg leading-tight font-bold tabular-nums',
                                        isHoldExpired
                                            ? 'text-[#C42D1E]'
                                            : remainingSeconds <= 180
                                              ? 'text-amber-800'
                                              : 'text-[#1D7FA8]',
                                    )}
                                >
                                    {formatCountdown(remainingSeconds)}
                                </p>
                            </div>
                        </div>
                    ) : booking.status === 'waiting_verification' ? (
                        <div className="rounded-[14px] border border-[#6DBFE6]/35 bg-[#6DBFE6]/10 px-4 py-2.5 text-right">
                            <p className="text-[10px] font-medium tracking-wider text-[#1D7FA8] uppercase">
                                Hold Timer Dihentikan
                            </p>
                            <p className="text-xs font-semibold text-[#23262D]">
                                Kursi aman menunggu verifikasi Admin
                            </p>
                        </div>
                    ) : null}
                </header>

                <div className="flex-1 space-y-6 bg-[#F8F8F9] px-6 py-6 sm:px-10 sm:py-8">
                    {props.flash?.success && (
                        <div
                            role="status"
                            className="rounded-[14px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
                        >
                            {props.flash.success}
                        </div>
                    )}

                    {props.flash?.error && (
                        <div
                            role="alert"
                            className="rounded-[14px] border border-[#E8402F]/25 bg-[#FFF5F4] px-4 py-3 text-xs font-medium text-[#B83225]"
                        >
                            {props.flash.error}
                        </div>
                    )}

                    {isHoldExpired && (
                        <div
                            role="alert"
                            className="rounded-[14px] border border-[#E8402F]/30 bg-[#FFF5F4] px-4 py-3 text-xs font-medium text-[#B83225]"
                        >
                            Batas waktu hold 15 menit telah berakhir.
                            Pengunggahan bukti pembayaran tidak lagi tersedia
                            dan kursi akan dilepas oleh sistem.
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <div className="space-y-6 lg:col-span-7">
                            {isPendingPayment ? (
                                <>
                                    <Card>
                                        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                            <div>
                                                <CardTitle>
                                                    Pilih Metode Pembayaran
                                                    Manual
                                                </CardTitle>
                                                <CardDescription>
                                                    Transfer tepat sesuai total
                                                    tagihan, lalu pilih metode
                                                    yang dipakai saat mengunggah
                                                    bukti.
                                                </CardDescription>
                                            </div>
                                        </CardHeader>

                                        <CardContent className="space-y-4">
                                            {paymentMethods.length > 0 && (
                                                <div
                                                    role="tablist"
                                                    aria-label="Filter metode pembayaran"
                                                    className="flex flex-wrap items-center gap-2"
                                                >
                                                    {(
                                                        [
                                                            ['all', 'Semua'],
                                                            [
                                                                'bank_transfer',
                                                                'Transfer Bank',
                                                            ],
                                                            [
                                                                'ewallet',
                                                                'E-Wallet',
                                                            ],
                                                            ['qris', 'QRIS'],
                                                        ] as const
                                                    ).map(([key, label]) => (
                                                        <button
                                                            key={key}
                                                            type="button"
                                                            role="tab"
                                                            aria-selected={
                                                                methodFilter ===
                                                                key
                                                            }
                                                            onClick={() =>
                                                                setMethodFilter(
                                                                    key,
                                                                )
                                                            }
                                                            className={cn(
                                                                'cursor-pointer rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors',
                                                                methodFilter ===
                                                                    key
                                                                    ? 'bg-[#6DBFE6] text-white'
                                                                    : 'bg-[#F3F4F6] text-[#6B7078] hover:bg-[#E8E9EC] hover:text-[#23262D]',
                                                            )}
                                                        >
                                                            {label}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}

                                            {filteredMethods.length === 0 ? (
                                                <div className="rounded-[16px] border border-dashed border-[#D5D8DD] bg-[#F8F8F9] p-6 text-center">
                                                    <p className="text-xs font-semibold text-[#23262D]">
                                                        Belum ada metode
                                                        pembayaran aktif pada
                                                        kategori ini.
                                                    </p>
                                                    <p className="mt-1 text-[11px] text-[#8A8F98]">
                                                        Pilih kategori lain atau
                                                        hubungi Admin bioskop.
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="space-y-3">
                                                    {filteredMethods.map(
                                                        (method) => {
                                                            const isSelected =
                                                                form.data
                                                                    .payment_method_id ===
                                                                method.id;

                                                            return (
                                                                <div
                                                                    key={
                                                                        method.id
                                                                    }
                                                                    onClick={() =>
                                                                        form.setData(
                                                                            'payment_method_id',
                                                                            method.id,
                                                                        )
                                                                    }
                                                                    role="button"
                                                                    tabIndex={0}
                                                                    onKeyDown={(
                                                                        e,
                                                                    ) => {
                                                                        if (
                                                                            e.key ===
                                                                                'Enter' ||
                                                                            e.key ===
                                                                                ' '
                                                                        ) {
                                                                            e.preventDefault();
                                                                            form.setData(
                                                                                'payment_method_id',
                                                                                method.id,
                                                                            );
                                                                        }
                                                                    }}
                                                                    aria-pressed={
                                                                        isSelected
                                                                    }
                                                                    className={cn(
                                                                        'cursor-pointer rounded-[16px] border p-4 transition-all duration-150',
                                                                        isSelected
                                                                            ? 'border-[#6DBFE6] bg-[#6DBFE6]/8 shadow-[0_4px_14px_rgba(109,191,230,0.16)]'
                                                                            : 'border-[#EEF0F2] bg-[#F8F8F9] hover:border-[#D5D8DD]',
                                                                    )}
                                                                >
                                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                                        <div className="flex items-center gap-2">
                                                                            <span
                                                                                className={cn(
                                                                                    'inline-flex h-4 w-4 items-center justify-center rounded-full border',
                                                                                    isSelected
                                                                                        ? 'border-[#1D7FA8] bg-[#6DBFE6]'
                                                                                        : 'border-[#C9CCD2] bg-white',
                                                                                )}
                                                                            >
                                                                                {isSelected && (
                                                                                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                                                                )}
                                                                            </span>
                                                                            <span className="text-sm font-bold text-[#23262D]">
                                                                                {
                                                                                    method.name
                                                                                }
                                                                            </span>
                                                                        </div>
                                                                        <Badge
                                                                            variant={
                                                                                method.type ===
                                                                                'qris'
                                                                                    ? 'red'
                                                                                    : method.type ===
                                                                                        'bank_transfer'
                                                                                      ? 'blue'
                                                                                      : 'neutral'
                                                                            }
                                                                        >
                                                                            {
                                                                                METHOD_TYPE_LABEL[
                                                                                    method
                                                                                        .type
                                                                                ]
                                                                            }
                                                                        </Badge>
                                                                    </div>

                                                                    {method.type ===
                                                                    'qris' ? (
                                                                        <div className="mt-3 flex flex-wrap items-center gap-4 rounded-[12px] bg-white p-3">
                                                                            {method.qr_code_url ? (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={(
                                                                                        e,
                                                                                    ) => {
                                                                                        e.stopPropagation();
                                                                                        setQrPreviewMethod(
                                                                                            method,
                                                                                        );
                                                                                    }}
                                                                                    className="h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-[10px] border border-[#E6E8EB] bg-white p-1 transition-transform hover:scale-105"
                                                                                    aria-label={`Perbesar QRIS ${method.name}`}
                                                                                >
                                                                                    <img
                                                                                        src={
                                                                                            method.qr_code_url
                                                                                        }
                                                                                        alt={`QR Code ${method.name}`}
                                                                                        className="h-full w-full object-contain"
                                                                                    />
                                                                                </button>
                                                                            ) : (
                                                                                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[10px] border border-dashed border-[#D5D8DD] text-[11px] text-[#8A8F98]">
                                                                                    Tanpa
                                                                                    QR
                                                                                </div>
                                                                            )}
                                                                            <div className="min-w-0 flex-1 space-y-2">
                                                                                <p className="text-xs font-semibold text-[#23262D]">
                                                                                    {method.account_holder ??
                                                                                        'QRIS Merchant'}
                                                                                </p>
                                                                                <div className="flex flex-wrap items-center gap-2">
                                                                                    {method.qr_code_url && (
                                                                                        <>
                                                                                            <Button
                                                                                                type="button"
                                                                                                variant="outline"
                                                                                                size="sm"
                                                                                                onClick={(
                                                                                                    e,
                                                                                                ) => {
                                                                                                    e.stopPropagation();
                                                                                                    setQrPreviewMethod(
                                                                                                        method,
                                                                                                    );
                                                                                                }}
                                                                                            >
                                                                                                Perbesar
                                                                                                QR
                                                                                            </Button>
                                                                                            <a
                                                                                                href={
                                                                                                    method.qr_code_url
                                                                                                }
                                                                                                download
                                                                                                onClick={(
                                                                                                    e,
                                                                                                ) =>
                                                                                                    e.stopPropagation()
                                                                                                }
                                                                                                className="inline-flex h-9 items-center rounded-[10px] bg-[#F3F4F6] px-3 text-xs font-medium text-[#23262D] hover:bg-[#E8E9EC]"
                                                                                            >
                                                                                                Unduh
                                                                                                QR
                                                                                            </a>
                                                                                        </>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    ) : (
                                                                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-white px-3.5 py-2.5">
                                                                            <div className="min-w-0">
                                                                                <p className="font-mono text-sm font-bold tracking-wide text-[#23262D]">
                                                                                    {method.account_number ??
                                                                                        '-'}
                                                                                </p>
                                                                                {method.account_holder && (
                                                                                    <p className="text-[11px] text-[#6B7078]">
                                                                                        a.n.{' '}
                                                                                        {
                                                                                            method.account_holder
                                                                                        }
                                                                                    </p>
                                                                                )}
                                                                            </div>
                                                                            {method.account_number && (
                                                                                <Button
                                                                                    type="button"
                                                                                    variant="secondary"
                                                                                    size="sm"
                                                                                    onClick={(
                                                                                        e,
                                                                                    ) => {
                                                                                        e.stopPropagation();
                                                                                        void handleCopy(
                                                                                            `method-${method.id}`,
                                                                                            method.account_number ??
                                                                                                '',
                                                                                        );
                                                                                    }}
                                                                                >
                                                                                    {copiedKey ===
                                                                                    `method-${method.id}`
                                                                                        ? 'Tersalin!'
                                                                                        : 'Salin'}
                                                                                </Button>
                                                                            )}
                                                                        </div>
                                                                    )}

                                                                    {method.instructions && (
                                                                        <p className="mt-2.5 text-xs leading-relaxed text-[#6B7078]">
                                                                            {
                                                                                method.instructions
                                                                            }
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            );
                                                        },
                                                    )}
                                                </div>
                                            )}

                                            {form.errors.payment_method_id && (
                                                <p className="text-xs font-medium text-[#B83225]">
                                                    {
                                                        form.errors
                                                            .payment_method_id
                                                    }
                                                </p>
                                            )}
                                        </CardContent>
                                    </Card>

                                    <Card>
                                        <form onSubmit={handleUploadSubmit}>
                                            <CardHeader>
                                                <div>
                                                    <CardTitle>
                                                        Unggah Bukti Pembayaran
                                                    </CardTitle>
                                                    <CardDescription>
                                                        Bukti transfer disimpan
                                                        secara privat dan hanya
                                                        dapat diakses oleh Anda
                                                        serta Admin verifikasi.
                                                    </CardDescription>
                                                </div>
                                            </CardHeader>

                                            <CardContent className="space-y-4">
                                                {selectedMethod && (
                                                    <div className="flex items-center justify-between rounded-[12px] bg-[#F8F8F9] px-3.5 py-2.5 text-xs">
                                                        <span className="text-[#6B7078]">
                                                            Metode dipilih:
                                                        </span>
                                                        <span className="font-bold text-[#23262D]">
                                                            {
                                                                selectedMethod.name
                                                            }
                                                        </span>
                                                    </div>
                                                )}

                                                <FileUploader
                                                    label="File Bukti Pembayaran (JPG, PNG, WebP, atau PDF — maks. 5 MB)"
                                                    accept="image/jpeg,image/png,image/webp,application/pdf"
                                                    maxSizeMb={5}
                                                    value={form.data.proof}
                                                    disabled={
                                                        isHoldExpired ||
                                                        form.processing
                                                    }
                                                    onChange={(file) =>
                                                        form.setData(
                                                            'proof',
                                                            file,
                                                        )
                                                    }
                                                    error={form.errors.proof}
                                                />

                                                <Input
                                                    name="sender_name"
                                                    label="Nama Pengirim / Pemilik Rekening (Opsional)"
                                                    placeholder="Contoh: Budi Santoso"
                                                    value={
                                                        form.data.sender_name
                                                    }
                                                    disabled={
                                                        isHoldExpired ||
                                                        form.processing
                                                    }
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'sender_name',
                                                            e.target.value,
                                                        )
                                                    }
                                                    error={
                                                        form.errors.sender_name
                                                    }
                                                />

                                                <Textarea
                                                    name="customer_note"
                                                    label="Catatan untuk Admin (Opsional)"
                                                    placeholder="Contoh: Transfer dari BCA Mobile pukul 19:12"
                                                    value={
                                                        form.data.customer_note
                                                    }
                                                    disabled={
                                                        isHoldExpired ||
                                                        form.processing
                                                    }
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'customer_note',
                                                            e.target.value,
                                                        )
                                                    }
                                                    error={
                                                        form.errors
                                                            .customer_note
                                                    }
                                                />
                                            </CardContent>

                                            <CardFooter>
                                                <Button
                                                    type="submit"
                                                    variant="primary"
                                                    isLoading={form.processing}
                                                    disabled={
                                                        isHoldExpired ||
                                                        !form.data.proof ||
                                                        !form.data
                                                            .payment_method_id
                                                    }
                                                >
                                                    Kirim Bukti Pembayaran
                                                </Button>
                                            </CardFooter>
                                        </form>
                                    </Card>
                                </>
                            ) : (
                                <Card elevated>
                                    <CardHeader>
                                        <div>
                                            <CardTitle>
                                                {booking.status ===
                                                'waiting_verification'
                                                    ? 'Bukti Pembayaran Sedang Diverifikasi'
                                                    : booking.status ===
                                                        'confirmed'
                                                      ? 'Pembayaran Terkonfirmasi'
                                                      : booking.status ===
                                                          'rejected'
                                                        ? 'Pembayaran Ditolak Admin'
                                                        : booking.status ===
                                                            'expired'
                                                          ? 'Pesanan Kedaluwarsa'
                                                          : 'Pesanan Dibatalkan'}
                                            </CardTitle>
                                            <CardDescription>
                                                {booking.status ===
                                                'waiting_verification'
                                                    ? 'Tim Admin kami sedang memeriksa bukti transfer Anda. Kursi Anda tetap terkunci selama proses verifikasi.'
                                                    : booking.status ===
                                                        'confirmed'
                                                      ? 'Pembayaran Anda telah disetujui dan kursi berstatus BUYOUT.'
                                                      : booking.status ===
                                                          'rejected'
                                                        ? 'Pesanan tidak dapat dilanjutkan dan kursi telah dilepas kembali ke peta kursi.'
                                                        : 'Kursi pesanan ini telah dilepas kembali agar dapat dipesan ulang.'}
                                            </CardDescription>
                                        </div>
                                    </CardHeader>

                                    <CardContent className="space-y-4">
                                        {booking.status === 'confirmed' &&
                                            booking.eticket_code && (
                                                <div className="rounded-[16px] border border-emerald-200 bg-emerald-50 px-4 py-3.5">
                                                    <p className="text-[11px] font-medium text-emerald-700">
                                                        Kode E-Ticket
                                                    </p>
                                                    <p className="mt-0.5 font-mono text-lg font-bold text-emerald-900">
                                                        {booking.eticket_code}
                                                    </p>
                                                </div>
                                            )}

                                        {booking.status === 'rejected' &&
                                            booking.rejection_reason && (
                                                <div className="rounded-[16px] border border-[#E8402F]/25 bg-[#FFF5F4] px-4 py-3.5">
                                                    <p className="text-[11px] font-semibold text-[#B83225]">
                                                        Alasan Penolakan Admin
                                                    </p>
                                                    <p className="mt-1 text-xs leading-relaxed text-[#23262D]">
                                                        {
                                                            booking.rejection_reason
                                                        }
                                                    </p>
                                                </div>
                                            )}

                                        {booking.latest_payment && (
                                            <div className="space-y-2 rounded-[16px] bg-[#F8F8F9] p-4 text-xs">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-[#8A8F98]">
                                                        Metode Pembayaran
                                                    </span>
                                                    <span className="font-semibold text-[#23262D]">
                                                        {
                                                            booking
                                                                .latest_payment
                                                                .payment_method_snapshot
                                                                .name
                                                        }
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-[#8A8F98]">
                                                        Waktu Unggah
                                                    </span>
                                                    <span className="font-medium text-[#23262D]">
                                                        {formatDateTime(
                                                            booking
                                                                .latest_payment
                                                                .uploaded_at,
                                                        )}
                                                    </span>
                                                </div>
                                                {booking.latest_payment
                                                    .sender_name && (
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-[#8A8F98]">
                                                            Nama Pengirim
                                                        </span>
                                                        <span className="font-medium text-[#23262D]">
                                                            {
                                                                booking
                                                                    .latest_payment
                                                                    .sender_name
                                                            }
                                                        </span>
                                                    </div>
                                                )}
                                                {booking.latest_payment
                                                    .customer_note && (
                                                    <div className="pt-1">
                                                        <span className="text-[#8A8F98]">
                                                            Catatan:
                                                        </span>
                                                        <p className="mt-0.5 text-[#23262D]">
                                                            {
                                                                booking
                                                                    .latest_payment
                                                                    .customer_note
                                                            }
                                                        </p>
                                                    </div>
                                                )}
                                                {booking.latest_payment
                                                    .proof_url && (
                                                    <div className="pt-2">
                                                        <a
                                                            href={
                                                                booking
                                                                    .latest_payment
                                                                    .proof_url
                                                            }
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex h-9 items-center rounded-[10px] border border-[#E6E8EB] bg-white px-3.5 text-xs font-semibold text-[#23262D] hover:bg-[#F3F4F6]"
                                                        >
                                                            Lihat Berkas Bukti
                                                            Pembayaran
                                                        </a>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </CardContent>

                                    <CardFooter>
                                        <Link
                                            href={home.url()}
                                            className="inline-flex h-10 items-center justify-center rounded-[12px] bg-[#E8402F] px-5 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(232,64,47,0.35)] transition-transform hover:-translate-y-px"
                                        >
                                            Kembali ke Layar Pemesanan
                                        </Link>
                                    </CardFooter>
                                </Card>
                            )}
                        </div>

                        <div className="space-y-6 lg:col-span-5">
                            <Card>
                                <CardHeader>
                                    <div>
                                        <CardTitle>Ringkasan Pesanan</CardTitle>
                                        <CardDescription>
                                            Detail film, jadwal tayang, dan
                                            kursi yang dikunci.
                                        </CardDescription>
                                    </div>
                                </CardHeader>

                                <CardContent className="space-y-4">
                                    {showtime && (
                                        <div className="flex gap-3.5 rounded-[16px] bg-[#F8F8F9] p-3.5">
                                            {showtime.movie.poster_url ? (
                                                <img
                                                    src={
                                                        showtime.movie
                                                            .poster_url
                                                    }
                                                    alt={showtime.movie.title}
                                                    className="h-20 w-14 shrink-0 rounded-[10px] object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-[10px] bg-[#E8E9EC] text-xs font-bold text-[#6B7078]">
                                                    M
                                                </div>
                                            )}

                                            <div className="min-w-0 space-y-1">
                                                <p className="truncate text-sm font-bold text-[#23262D]">
                                                    {showtime.movie.title}
                                                </p>
                                                <p className="text-xs text-[#6B7078]">
                                                    {
                                                        showtime.studio.cinema
                                                            .name
                                                    }{' '}
                                                    · {showtime.studio.name}
                                                </p>
                                                <p className="text-xs font-semibold text-[#23262D]">
                                                    {showtime.show_date} ·{' '}
                                                    {showtime.starts_at_time}
                                                </p>
                                                {showtime.movie
                                                    .duration_minutes && (
                                                    <Badge variant="neutral">
                                                        {
                                                            showtime.movie
                                                                .duration_minutes
                                                        }{' '}
                                                        min
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-2">
                                        <p className="text-xs font-semibold text-[#23262D]">
                                            Kursi Terpilih ({seats.length})
                                        </p>
                                        <div className="space-y-1.5">
                                            {seats.map((seat) => (
                                                <div
                                                    key={seat.id}
                                                    className="flex items-center justify-between rounded-[12px] bg-[#F8F8F9] px-3.5 py-2 text-xs"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono font-bold text-[#23262D]">
                                                            {seat.seat_code}
                                                        </span>
                                                        <Badge
                                                            variant={
                                                                seat.seat_type ===
                                                                'vip'
                                                                    ? 'blue'
                                                                    : 'neutral'
                                                            }
                                                        >
                                                            {seat.seat_type ===
                                                            'vip'
                                                                ? 'VIP'
                                                                : 'Regular'}
                                                        </Badge>
                                                    </div>
                                                    <span className="font-semibold text-[#23262D]">
                                                        {formatCurrency(
                                                            seat.unit_price,
                                                            props.currency,
                                                        )}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between border-t border-[#EEF0F2] pt-4">
                                        <div>
                                            <p className="text-[11px] text-[#8A8F98]">
                                                Total Tagihan
                                            </p>
                                            <p className="text-lg font-bold text-[#23262D]">
                                                {formatCurrency(
                                                    booking.total_amount,
                                                    props.currency,
                                                )}
                                            </p>
                                        </div>

                                        <Button
                                            type="button"
                                            variant="secondary"
                                            size="sm"
                                            onClick={() =>
                                                void handleCopy(
                                                    'total-amount',
                                                    String(
                                                        booking.total_amount,
                                                    ),
                                                )
                                            }
                                        >
                                            {copiedKey === 'total-amount'
                                                ? 'Tersalin!'
                                                : 'Salin Nominal'}
                                        </Button>
                                    </div>
                                </CardContent>

                                {isPendingPayment && (
                                    <CardFooter className="justify-between">
                                        <Link
                                            href={home.url()}
                                            className="text-xs font-medium text-[#6B7078] hover:text-[#23262D]"
                                        >
                                            Kembali ke Beranda
                                        </Link>

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setCancelModalOpen(true)
                                            }
                                            className="border-[#E8402F]/30 text-[#C42D1E] hover:border-[#E8402F]/50 hover:bg-[#FFF5F4]"
                                        >
                                            Batalkan Pesanan
                                        </Button>
                                    </CardFooter>
                                )}
                            </Card>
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
                    <div className="flex flex-col items-center gap-4 rounded-[16px] bg-[#F8F8F9] p-6">
                        <img
                            src={qrPreviewMethod.qr_code_url}
                            alt={`QR Code ${qrPreviewMethod.name}`}
                            className="max-h-72 w-full rounded-[12px] bg-white object-contain p-3 shadow-[0_6px_18px_rgba(30,40,60,0.06)]"
                        />
                        <p className="text-xs font-semibold text-[#23262D]">
                            Nominal:{' '}
                            {formatCurrency(
                                booking.total_amount,
                                props.currency,
                            )}
                        </p>
                    </div>
                )}
            </Modal>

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
                <p className="text-xs leading-relaxed text-[#6B7078]">
                    Setelah dibatalkan, Anda dapat memilih kursi kembali dari
                    layar pemesanan utama selama kursi masih tersedia.
                </p>
            </Modal>
        </AppShell>
    );
}
