import { useEffect } from 'react';
import { BookOpen, Clock, Feather, Play, Quote, User, X } from 'lucide-react';
import type { MediaItem, NewspaperArticle } from '../../types/newspaper';

export interface ArticleModalProps {
  article: NewspaperArticle | null;
  allMedia: MediaItem[];
  onClose: () => void;
  onOpenMedia: (mediaId: string) => void;
}

const GENRE_LABELS: Record<NewspaperArticle['genre'], string> = {
  editorial: 'Lời Ngỏ · Xã Luận',
  story: 'Bút Ký Nghề Giáo',
  poem: 'Thơ 20/11',
  reflection: 'Tản Văn Sóng Cam',
};

export function ArticleModal({
  article,
  allMedia,
  onClose,
  onOpenMedia,
}: ArticleModalProps) {
  useEffect(() => {
    if (!article) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [article, onClose]);

  if (!article) return null;

  const relatedMedia = (article.relatedMediaIds ?? [])
    .map((id) => allMedia.find((m) => m.id === id))
    .filter((item): item is MediaItem => Boolean(item));

  const isPoem = article.genre === 'poem';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="article-modal-title"
      onClick={onClose}
    >
      <article
        key={article.id}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-orange-200/80 bg-[#FFFDF9] text-stone-900 shadow-2xl"
      >
        {/* Viền cam Sóng Tín Hiệu phía trên */}
        <div
          aria-hidden="true"
          className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#FCD1A6] via-[#F4702F] to-[#F9AA71]"
        />

        {/* Header tạp chí */}
        <div className="flex items-start justify-between gap-3 border-b border-stone-200/80 bg-[#FFFDF9] px-5 pt-4 pb-3.5 sm:px-8 sm:pt-6 sm:pb-4">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#C94D12]">
                <BookOpen className="h-3 w-3" aria-hidden="true" />
                {article.pillarLabel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-[11px] font-semibold text-stone-700">
                {isPoem && <Feather className="h-3 w-3 text-[#F4702F]" aria-hidden="true" />}
                {GENRE_LABELS[article.genre]}
              </span>
            </div>

            <h2
              id="article-modal-title"
              className="text-xl font-extrabold leading-snug tracking-tight text-stone-950 sm:text-2xl"
            >
              {article.title}
            </h2>

            {article.subtitle && (
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600 sm:text-[15px]">
                {article.subtitle}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-stone-500">
              <span className="inline-flex items-center gap-1.5 text-stone-700">
                <User className="h-3.5 w-3.5 text-[#F4702F]" aria-hidden="true" />
                {article.authorLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-stone-400" aria-hidden="true" />
                {article.readTime}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bài viết"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-[#F4702F]"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        {/* Nội dung bài viết cuộn mượt */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
          {isPoem ? (
            <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-b from-amber-50/70 to-orange-50/40 px-4 py-6 text-center sm:px-8 sm:py-8">
              <div
                aria-hidden="true"
                className="mb-5 flex items-center justify-center gap-2 text-xs font-bold tracking-[0.25em] text-[#F4702F]/80"
              >
                <span>━━</span>
                <span>✦</span>
                <span>━━</span>
              </div>

              <div className="space-y-6">
                {article.content.map((stanza, index) => (
                  <p
                    key={index}
                    className="whitespace-pre-line text-base font-medium italic leading-relaxed tracking-wide text-stone-800 sm:text-lg sm:leading-8"
                  >
                    {stanza}
                  </p>
                ))}
              </div>

              <div
                aria-hidden="true"
                className="mt-6 flex items-center justify-center gap-2 text-xs font-bold tracking-[0.25em] text-[#F4702F]/80"
              >
                <span>━━</span>
                <span>20/11</span>
                <span>━━</span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {article.content.map((paragraph, index) => (
                <p
                  key={index}
                  className={`whitespace-pre-line text-[15px] leading-7 text-stone-800 sm:text-base sm:leading-8 ${
                    index === 0 ? 'font-medium text-stone-900' : ''
                  }`}
                >
                  {paragraph}
                </p>
              ))}
            </div>
          )}

          {/* Trích dẫn nổi bật với viền trái #F4702F */}
          {article.highlightQuote && (
            <blockquote className="my-6 rounded-r-2xl border-l-4 border-[#F4702F] bg-orange-50/80 px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="flex items-start gap-2.5">
                <Quote className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#F4702F]" aria-hidden="true" />
                <p className="text-sm font-semibold italic leading-relaxed text-stone-900 sm:text-base">
                  “{article.highlightQuote}”
                </p>
              </div>
            </blockquote>
          )}

          {/* Dải tư liệu liên quan (chỉ dùng thumb WebP lazy) */}
          {relatedMedia.length > 0 && (
            <section className="mt-6 border-t border-stone-200/80 pt-5">
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-stone-600">
                Khoảnh khắc gắn với bài viết ({relatedMedia.length})
              </h3>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {relatedMedia.map((media) => (
                  <button
                    key={media.id}
                    type="button"
                    onClick={() => onOpenMedia(media.id)}
                    className="group relative aspect-[4/3] cursor-pointer overflow-hidden rounded-xl border border-stone-200 bg-stone-100 text-left focus:outline-none focus:ring-2 focus:ring-[#F4702F]"
                  >
                    <img
                      src={media.thumb}
                      alt={media.caption}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    {media.type === 'video' && (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-stone-950/75 px-2 py-0.5 text-[10px] font-bold text-white">
                        <Play className="h-2.5 w-2.5 fill-white" aria-hidden="true" />
                        Video
                      </span>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-stone-950/80 via-stone-950/35 to-transparent p-2">
                      <p className="line-clamp-2 text-[11px] font-medium leading-snug text-white">
                        {media.caption}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Footer đóng nhanh */}
        <div className="flex items-center justify-between border-t border-stone-200/80 bg-stone-50/80 px-5 py-3 sm:px-8">
          <span className="text-xs font-medium text-stone-500">
            Báo Tường Số KDC Education · 20/11
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full bg-[#F4702F] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#dc5d1f]"
          >
            Đóng bài đọc
          </button>
        </div>
      </article>
    </div>
  );
}
