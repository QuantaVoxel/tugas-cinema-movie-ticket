import { Badge, Button } from '@/components/ui';
import type { CinemaOption, MovieOption, ShowtimeFilters } from './types';

export interface ShowtimeFilterBarProps {
    filters: ShowtimeFilters;
    cinemas: CinemaOption[];
    movies: MovieOption[];
    totalCount: number;
    onApply: (nextFilters: ShowtimeFilters) => void;
}

const COMPACT_CONTROL_CLASS =
    'focus-ring h-9 w-full rounded-[10px] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--border-control-hover)] focus:border-[var(--focus-ring)] dark:bg-[var(--bg-elevated)]';

export function ShowtimeFilterBar({
    filters,
    cinemas,
    movies,
    totalCount,
    onApply,
}: ShowtimeFilterBarProps) {
    const hasActiveFilters = Boolean(
        filters.cinema_id ||
        filters.movie_id ||
        filters.show_date ||
        filters.status,
    );

    return (
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-1 lg:flex-wrap lg:items-center">
                <select
                    aria-label="Filter Lokasi Bioskop"
                    value={filters.cinema_id}
                    onChange={(event) =>
                        onApply({
                            ...filters,
                            cinema_id: event.target.value,
                        })
                    }
                    className={`${COMPACT_CONTROL_CLASS} lg:w-[175px]`}
                >
                    <option value="">Semua Lokasi</option>
                    {cinemas.map((cinema) => (
                        <option key={cinema.id} value={String(cinema.id)}>
                            {cinema.name}
                        </option>
                    ))}
                </select>

                <select
                    aria-label="Filter Film"
                    value={filters.movie_id}
                    onChange={(event) =>
                        onApply({
                            ...filters,
                            movie_id: event.target.value,
                        })
                    }
                    className={`${COMPACT_CONTROL_CLASS} lg:w-[210px]`}
                >
                    <option value="">Semua Film</option>
                    {movies.map((movie) => (
                        <option key={movie.id} value={String(movie.id)}>
                            {movie.title}
                        </option>
                    ))}
                </select>

                <input
                    type="date"
                    aria-label="Filter Tanggal Tayang"
                    value={filters.show_date}
                    onChange={(event) =>
                        onApply({
                            ...filters,
                            show_date: event.target.value,
                        })
                    }
                    className={`${COMPACT_CONTROL_CLASS} font-mono tabular-nums lg:w-[152px]`}
                />

                <select
                    aria-label="Filter Status Jadwal"
                    value={filters.status}
                    onChange={(event) =>
                        onApply({
                            ...filters,
                            status: event.target.value,
                        })
                    }
                    className={`${COMPACT_CONTROL_CLASS} lg:w-[140px]`}
                >
                    <option value="">Semua Status</option>
                    <option value="active">Aktif</option>
                    <option value="cancelled">Dibatalkan</option>
                </select>

                {hasActiveFilters && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                            onApply({
                                cinema_id: '',
                                movie_id: '',
                                show_date: '',
                                status: '',
                            })
                        }
                        className="justify-self-start lg:w-auto"
                    >
                        Reset Filter
                    </Button>
                )}
            </div>

            <div className="flex items-center justify-between gap-2 lg:shrink-0 lg:justify-end">
                <Badge variant="neutral" className="font-mono tabular-nums">
                    {totalCount} jadwal
                </Badge>
            </div>
        </div>
    );
}
