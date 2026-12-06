export type UserRole = 'customer' | 'admin';

export interface CinemaSummary {
    id: number;
    name: string;
    city: string;
}

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    avatar_url: string | null;
    default_cinema_id: number | null;
    phone?: string | null;
}

export interface User extends AuthUser {
    avatar?: string | null;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface Auth {
    user: AuthUser | null;
}

export interface CurrencyConfig {
    code: 'IDR' | 'USD';
    symbol: string;
    minorUnit: number;
}

export interface FlashMessages {
    success?: string;
    error?: string;
}

export interface SharedProps {
    name: string;
    currency: CurrencyConfig;
    auth: Auth;
    flash: FlashMessages;
    activeCinema?: CinemaSummary | null;
    [key: string]: unknown;
}
