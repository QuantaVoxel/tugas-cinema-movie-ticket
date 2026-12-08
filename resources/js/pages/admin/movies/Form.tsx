import { Head, Link } from '@inertiajs/react';
import { index } from '@/actions/App/Http/Controllers/Admin/MovieController';
import { AdminShell } from '@/components/admin/AdminShell';
import { MovieWizardForm, type SelectOption } from '@/components/admin/movies';
import type { Movie } from '@/types';

interface FormProps {
    movie: Movie | null;
    statusOptions: SelectOption[];
    sourceOptions: SelectOption[];
}

export default function AdminMovieForm({ movie, statusOptions }: FormProps) {
    const isEditing = movie !== null;

    return (
        <AdminShell
            title={isEditing ? `Edit Film: ${movie.title}` : 'Tambah Film'}
            subtitle="Alur 3 langkah ringkas: tarik metadata KinoCheck API atau isi detail lokal secara manual."
            activeNav="movies"
            compact
            fullHeight
            maxWidth="wide"
            actions={
                <Link
                    href={index.url()}
                    className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] shadow-[var(--shadow-card)] focus-ring transition-colors hover:border-[var(--border-control-hover)] hover:bg-[var(--bg-elevated)]"
                >
                    Kembali ke Daftar Film
                </Link>
            }
        >
            <Head
                title={
                    isEditing
                        ? `Edit ${movie.title} — Admin`
                        : 'Tambah Film — Admin'
                }
            />

            <MovieWizardForm
                key={movie ? `page-edit-${movie.id}` : 'page-create'}
                movie={movie}
                statusOptions={statusOptions}
                variant="page"
                cancelHref={index.url()}
            />
        </AdminShell>
    );
}
