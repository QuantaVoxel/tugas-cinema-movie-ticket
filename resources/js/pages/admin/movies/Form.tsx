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
            actions={
                <Link
                    href={index.url()}
                    className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[#E6E8EB] bg-white px-3.5 text-xs font-semibold text-[#23262D] transition-colors hover:bg-[#F8F8F9]"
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
