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
    'h-9 rounded-[10px] border border-[#E6E8EB] bg-[#F8F8F9] px-3 text-xs text-[#23262D] transition-colors hover:border-[#D5D8DD] focus:border-[#6DBFE6] focus:bg-white focus:outline-none';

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
        <div className="flex flex-wrap items-center gap-2">
            <select
                aria-label="Filter Lokasi Bioskop"
                value={filters.cinema_id}
                onChange={(event) =>
                    onApply({
                        ...filters,
                        cinema_id: event.target.value,
                    })
                }
                className={`${COMPACT_CONTROL_CLASS} min-w-[140px] flex-1 sm:max-w-[180px]`}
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
                className={`${COMPACT_CONTROL_CLASS} min-w-[150px] flex-1 sm:max-w-[200px]`}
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
                className={`${COMPACT_CONTROL_CLASS} w-[142px]`}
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
                className={`${COMPACT_CONTROL_CLASS} w-[132px]`}
            >
                <option value="">Semua Status</option>
                <option value="active">Aktif</option>
                <option value="cancelled">Dibatalkan</option>
            </select>

            {hasActiveFilters && (
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                        onApply({
                            cinema_id: '',
                            movie_id: '',
                            show_date: '',
                            status: '',
                        })
                    }
                >
                    Reset
                </Button>
            )}

            <div className="ml-auto hidden items-center gap-2 xl:flex">
                <Badge variant="neutral">{totalCount} jadwal</Badge>
            </div>
        </div>
    );
}
