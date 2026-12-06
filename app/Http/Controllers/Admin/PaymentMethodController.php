<?php

namespace App\Http\Controllers\Admin;

use App\Enums\BookingStatus;
use App\Enums\PaymentMethodType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StorePaymentMethodRequest;
use App\Http\Requests\Admin\UpdatePaymentMethodRequest;
use App\Models\Booking;
use App\Models\PaymentMethod;
use App\Services\Storage\MediaStorageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class PaymentMethodController extends Controller
{
    public function __construct(
        private readonly MediaStorageService $mediaStorage,
    ) {}

    public function index(): Response
    {
        $paymentMethods = PaymentMethod::query()
            ->withCount('payments')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(function (PaymentMethod $method): array {
                $paymentsCount = (int) ($method->getAttribute('payments_count') ?? 0);

                return [
                    'id' => $method->id,
                    'name' => $method->name,
                    'type' => $method->type->value,
                    'type_label' => $method->type->label(),
                    'account_number' => $method->account_number,
                    'account_holder' => $method->account_holder,
                    'qr_code_path' => $method->qr_code_path,
                    'qr_code_url' => $method->qr_code_url,
                    'instructions' => $method->instructions,
                    'is_active' => $method->is_active,
                    'sort_order' => $method->sort_order,
                    'payments_count' => $paymentsCount,
                    'can_delete' => $paymentsCount === 0,
                ];
            })
            ->values();

        $pendingVerificationsCount = Booking::query()
            ->where('status', BookingStatus::WaitingVerification)
            ->count();

        return Inertia::render('admin/payment-methods/Index', [
            'paymentMethods' => $paymentMethods,
            'pendingVerificationsCount' => $pendingVerificationsCount,
            'typeOptions' => array_map(
                fn (PaymentMethodType $type): array => [
                    'value' => $type->value,
                    'label' => $type->label(),
                ],
                PaymentMethodType::cases(),
            ),
        ]);
    }

    public function store(StorePaymentMethodRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $type = PaymentMethodType::from((string) $validated['type']);
        $uploadedQrPath = null;

        $qrFile = $request->file('qr_code');
        if ($type === PaymentMethodType::Qris && $qrFile instanceof UploadedFile) {
            $uploadedQrPath = $this->mediaStorage->storePublic($qrFile, 'payment-methods/qr');
        }

        try {
            $paymentMethod = DB::transaction(fn (): PaymentMethod => PaymentMethod::query()->create([
                'name' => (string) $validated['name'],
                'type' => $type,
                'account_number' => $type === PaymentMethodType::Qris ? null : ($validated['account_number'] ?? null),
                'account_holder' => $validated['account_holder'] ?? null,
                'qr_code_path' => $uploadedQrPath,
                'instructions' => $validated['instructions'] ?? null,
                'is_active' => $request->boolean('is_active', true),
                'sort_order' => (int) ($validated['sort_order'] ?? 0),
            ]));
        } catch (Throwable $exception) {
            $this->mediaStorage->deletePublic($uploadedQrPath);

            throw $exception;
        }

        return to_route('admin.payment-methods.index')
            ->with('success', "Metode pembayaran \"{$paymentMethod->name}\" berhasil ditambahkan.");
    }

    public function update(UpdatePaymentMethodRequest $request, PaymentMethod $paymentMethod): RedirectResponse
    {
        $validated = $request->validated();
        $type = PaymentMethodType::from((string) $validated['type']);
        $oldQrPath = $paymentMethod->qr_code_path;
        $newUploadedQrPath = null;

        $qrFile = $request->file('qr_code');
        if ($type === PaymentMethodType::Qris && $qrFile instanceof UploadedFile) {
            $newUploadedQrPath = $this->mediaStorage->storePublic($qrFile, 'payment-methods/qr');
        }

        $nextQrPath = match ($type) {
            PaymentMethodType::Qris => $newUploadedQrPath ?? $oldQrPath,
            PaymentMethodType::BankTransfer, PaymentMethodType::EWallet => null,
        };

        try {
            DB::transaction(function () use ($paymentMethod, $validated, $type, $nextQrPath, $request): void {
                $paymentMethod->update([
                    'name' => (string) $validated['name'],
                    'type' => $type,
                    'account_number' => $type === PaymentMethodType::Qris ? null : ($validated['account_number'] ?? null),
                    'account_holder' => $validated['account_holder'] ?? null,
                    'qr_code_path' => $nextQrPath,
                    'instructions' => $validated['instructions'] ?? null,
                    'is_active' => $request->boolean('is_active', true),
                    'sort_order' => (int) ($validated['sort_order'] ?? 0),
                ]);
            });
        } catch (Throwable $exception) {
            $this->mediaStorage->deletePublic($newUploadedQrPath);

            throw $exception;
        }

        if ($oldQrPath !== null && $oldQrPath !== $nextQrPath) {
            $this->mediaStorage->deletePublic($oldQrPath);
        }

        return to_route('admin.payment-methods.index')
            ->with('success', "Metode pembayaran \"{$paymentMethod->name}\" berhasil diperbarui.");
    }

    public function toggle(PaymentMethod $paymentMethod): RedirectResponse
    {
        $paymentMethod->update([
            'is_active' => ! $paymentMethod->is_active,
        ]);

        $statusLabel = $paymentMethod->is_active ? 'diaktifkan' : 'dinonaktifkan';

        return to_route('admin.payment-methods.index')
            ->with('success', "Metode pembayaran \"{$paymentMethod->name}\" berhasil {$statusLabel}.");
    }

    public function destroy(PaymentMethod $paymentMethod): RedirectResponse
    {
        if ($paymentMethod->payments()->exists()) {
            return to_route('admin.payment-methods.index')
                ->with('error', "Metode pembayaran \"{$paymentMethod->name}\" sudah dipakai pada transaksi dan tidak dapat dihapus. Nonaktifkan metode ini sebagai gantinya.");
        }

        $name = $paymentMethod->name;
        $qrPath = $paymentMethod->qr_code_path;

        $paymentMethod->delete();
        $this->mediaStorage->deletePublic($qrPath);

        return to_route('admin.payment-methods.index')
            ->with('success', "Metode pembayaran \"{$name}\" berhasil dihapus.");
    }
}
