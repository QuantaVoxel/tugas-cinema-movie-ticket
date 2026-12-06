<?php

namespace App\Http\Requests\Admin;

use App\Enums\PaymentMethodType;
use App\Models\PaymentMethod;

class UpdatePaymentMethodRequest extends StorePaymentMethodRequest
{
    protected function isQrUploadRequired(): bool
    {
        if ($this->input('type') !== PaymentMethodType::Qris->value) {
            return false;
        }

        $paymentMethod = $this->route('payment_method') ?? $this->route('paymentMethod');

        return ! ($paymentMethod instanceof PaymentMethod && filled($paymentMethod->qr_code_path));
    }
}
