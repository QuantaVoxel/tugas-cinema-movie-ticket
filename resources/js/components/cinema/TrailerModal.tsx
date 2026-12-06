import { Modal } from '@/components/ui/Modal';

export interface TrailerModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    youtubeId: string | null;
}

export function TrailerModal({
    open,
    onClose,
    title,
    youtubeId,
}: TrailerModalProps) {
    const safeYoutubeId = youtubeId?.trim() ?? '';
    const embedUrl = safeYoutubeId
        ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(safeYoutubeId)}?autoplay=1&rel=0`
        : null;

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Trailer — ${title}`}
            size="lg"
        >
            {embedUrl ? (
                <div className="aspect-video w-full overflow-hidden rounded-[16px] bg-[#23262D]">
                    <iframe
                        src={embedUrl}
                        title={`Trailer ${title}`}
                        className="h-full w-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    />
                </div>
            ) : (
                <div className="flex aspect-video w-full items-center justify-center rounded-[16px] bg-[#F8F8F9] p-6 text-center text-xs text-[#8A8F98]">
                    Video trailer belum tersedia untuk film ini.
                </div>
            )}
        </Modal>
    );
}
