import { useMemo, useState } from 'react';
import { SeatMap } from '@/components/cinema';
import { Badge, Button, Modal } from '@/components/ui';
import {
    buildTemplateSeatRows,
    type CinemaItem,
    type StudioItem,
} from './types';

export interface SeatPreviewModalProps {
    open: boolean;
    onClose: () => void;
    studio: StudioItem | null;
    cinema: CinemaItem | null;
}

export function SeatPreviewModal({
    open,
    onClose,
    studio,
    cinema,
}: SeatPreviewModalProps) {
    const [templateSide, setTemplateSide] = useState<8 | 9>(8);

    const previewRows = useMemo(() => {
        if (studio && studio.seat_rows.length > 0) {
            return studio.seat_rows;
        }

        return buildTemplateSeatRows(templateSide);
    }, [studio, templateSide]);

    const r1PerSide = studio ? studio.r1_seats_per_side : templateSide;
    const totalSeats = studio
        ? studio.total_seats
        : templateSide === 8
          ? 132
          : 134;

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="xl"
            title={
                studio && cinema
                    ? `Denah Kursi: ${cinema.name} · ${studio.name}`
                    : 'Pratinjau Template Layout Kursi'
            }
            description={`R1 (${r1PerSide}+${r1PerSide}) · R2–R7 (9+9 + walkway R2/R3) · VIP (R8, 4+4) = ${totalSeats} kursi`}
            headerExtra={
                studio ? (
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={studio.is_active ? 'success' : 'muted'}>
                            {studio.is_active ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                        <Badge
                            variant="neutral"
                            className="font-mono tabular-nums"
                        >
                            {studio.total_seats} kursi
                        </Badge>
                        <Badge
                            variant="info"
                            className="font-mono tabular-nums"
                        >
                            {studio.showtimes_count} jadwal tayang
                        </Badge>
                        {studio.has_locked_layout && (
                            <Badge variant="warning">Layout terkunci</Badge>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant={templateSide === 8 ? 'accent' : 'outline'}
                            size="sm"
                            aria-pressed={templateSide === 8}
                            onClick={() => setTemplateSide(8)}
                        >
                            132 Kursi (R1 8+8)
                        </Button>
                        <Button
                            variant={templateSide === 9 ? 'accent' : 'outline'}
                            size="sm"
                            aria-pressed={templateSide === 9}
                            onClick={() => setTemplateSide(9)}
                        >
                            134 Kursi (R1 9+9)
                        </Button>
                    </div>
                )
            }
            bodyClassName="p-0"
            footer={
                <div className="flex w-full flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        R1: {r1PerSide}+{r1PerSide} · R2–R7: 9+9 · VIP: 4+4
                    </span>
                    <Button variant="secondary" size="sm" onClick={onClose}>
                        Tutup Pratinjau
                    </Button>
                </div>
            }
        >
            <div className="bg-[var(--bg-surface)]">
                <SeatMap rows={previewRows} selectedSeatIds={[]} readOnly />
            </div>
        </Modal>
    );
}
