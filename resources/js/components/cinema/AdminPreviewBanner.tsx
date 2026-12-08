import { Link, usePage } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { dashboard as adminDashboard } from '@/routes/admin';
import { index as showtimesIndex } from '@/routes/admin/showtimes';
import type { SharedProps } from '@/types';

export interface AdminPreviewBannerProps {
    compact?: boolean;
    className?: string;
}

export function AdminPreviewBanner({
    compact = false,
    className,
}: AdminPreviewBannerProps) {
    const { props } = usePage<SharedProps>();
    const isAdmin = props.auth?.user?.role === 'admin';

    if (!isAdmin) {
        return null;
    }

    return (
        <section
            role="status"
            aria-label="Mode Pratinjau Admin"
            data-testid="admin-preview-banner"
            className={cn(
                'flex flex-wrap items-center justify-between gap-2.5 rounded-[14px] border border-[var(--status-info-border)] bg-[var(--accent-secondary-soft)] text-xs',
                compact ? 'px-3.5 py-2' : 'px-4 py-3',
                className,
            )}
        >
            <div className="flex min-w-0 items-center gap-2.5">
                <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-secondary-ink)]"
                />
                <div className="min-w-0">
                    <span className="font-display font-bold text-[var(--accent-secondary-ink)]">
                        Mode Pratinjau Admin (Read-Only)
                    </span>
                    <span className="mx-1.5 hidden text-[var(--text-muted)] sm:inline">
                        ·
                    </span>
                    <p className="text-[11px] leading-snug text-[var(--text-secondary)] sm:inline">
                        {compact
                            ? 'Pemilihan kursi & checkout dinonaktifkan untuk akun Admin.'
                            : 'Anda melihat tampilan situs pembeli dalam mode baca saja. Pemesanan kursi dan pembayaran dinonaktifkan.'}
                    </p>
                </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Link
                    href={showtimesIndex.url()}
                    className="inline-flex h-8 items-center justify-center rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-[11px] font-semibold text-[var(--text-primary)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-elevated)]"
                >
                    Kelola Jadwal
                </Link>
                <Link
                    href={adminDashboard.url()}
                    className="inline-flex h-8 items-center justify-center rounded-[10px] bg-[var(--accent-primary)] px-3 text-[11px] font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-primary-glow)] focus-ring transition-colors hover:bg-[var(--accent-primary-hover)]"
                >
                    Panel Admin
                </Link>
            </div>
        </section>
    );
}
