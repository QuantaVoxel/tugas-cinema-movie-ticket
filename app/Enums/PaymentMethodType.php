<?php

namespace App\Enums;

enum PaymentMethodType: string
{
    case BankTransfer = 'bank_transfer';
    case EWallet = 'ewallet';
    case Qris = 'qris';

    public function label(): string
    {
        return match ($this) {
            self::BankTransfer => 'Bank Transfer',
            self::EWallet => 'E-Wallet',
            self::Qris => 'QRIS',
        };
    }
}
