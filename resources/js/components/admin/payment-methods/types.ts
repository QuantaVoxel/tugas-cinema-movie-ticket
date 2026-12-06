import type { PaymentMethod, PaymentMethodType } from '@/types';

export interface AdminPaymentMethodItem extends PaymentMethod {
    type_label: string;
    payments_count: number;
    can_delete: boolean;
}

export interface TypeOption {
    value: PaymentMethodType;
    label: string;
}

export interface PaymentMethodsIndexProps {
    paymentMethods: AdminPaymentMethodItem[];
    pendingVerificationsCount: number;
    typeOptions: TypeOption[];
}

export interface PaymentMethodFormData {
    name: string;
    type: PaymentMethodType;
    account_number: string;
    account_holder: string;
    qr_code: File | null;
    instructions: string;
    is_active: boolean;
    sort_order: string;
}

export const INITIAL_PAYMENT_METHOD_FORM: PaymentMethodFormData = {
    name: '',
    type: 'bank_transfer',
    account_number: '',
    account_holder: '',
    qr_code: null,
    instructions: '',
    is_active: true,
    sort_order: '0',
};

export const TYPE_BADGE_VARIANT: Record<
    PaymentMethodType,
    'blue' | 'neutral' | 'red'
> = {
    bank_transfer: 'blue',
    ewallet: 'neutral',
    qris: 'red',
};
