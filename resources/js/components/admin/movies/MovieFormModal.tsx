import type { Movie } from '@/types';
import { MovieWizardForm } from './MovieWizardForm';
import type { SelectOption } from './types';

export interface MovieFormModalProps {
    open: boolean;
    movie: Movie | null;
    statusOptions: SelectOption[];
    onClose: () => void;
    onSaved?: () => void;
}

export function MovieFormModal({
    open,
    movie,
    statusOptions,
    onClose,
    onSaved,
}: MovieFormModalProps) {
    if (!open) {
        return null;
    }

    return (
        <MovieWizardForm
            key={movie ? `edit-movie-${movie.id}` : 'create-movie'}
            movie={movie}
            statusOptions={statusOptions}
            variant="modal"
            open={open}
            onClose={onClose}
            onSaved={onSaved ?? onClose}
        />
    );
}
