import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  Play,
  X,
} from 'lucide-react';
import type { MediaItem } from '../../types/newspaper';

export interface MediaLightboxProps {
  isOpen: boolean;
  items: MediaItem[];
  activeItemId: string | null;
  scope?: 'all' | 'training' | 'training-slides' | 'classroom';
  onSelectItem: (id: string | null) => void;
  onClose: () => void;
}

type FilterKey =
  | 'all'
  | 'featured'
  | 'kdc-imprint'
  | 'career-story'
  | 'classroom'
  | 'photo'
  | 'video';

function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds)) return '0:00';
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const OBJECT_POSITION_CLASS: Record<'top' | 'center' | 'bottom', string> = {
  top: 'object-top',
  center: 'object-center',
  bottom: 'object-bottom',
};

export function MediaLightbox({
  isOpen,
  items,
  activeItemId,
  scope = 'all',
  onSelectItem,
  onClose,
}: MediaLightboxProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const isTrainingSlidesScope = scope === 'training-slides';
  const isClassroomScope = scope === 'classroom';
  const isScopedMode = scope === 'training' || isTrainingSlidesScope || isClassroomScope;

  const counts = useMemo(() => {
    let featured = 0;
    let kdcImprint = 0;
    let careerStory = 0;
    let classroom = 0;
    let photo = 0;
    let video = 0;

    for (const item of items) {
      if (item.featured) featured += 1;
      if (item.category === 'kdc-imprint') kdcImprint += 1;
      if (item.category === 'career-story') careerStory += 1;
      if (item.category === 'classroom') classroom += 1;
      if (item.type === 'photo') photo += 1;
      if (item.type === 'video') video += 1;
    }

    return {
      all: items.length,
      featured,
      'kdc-imprint': kdcImprint,
      'career-story': careerStory,
      classroom,
      photo,
      video,
    };
  }, [items]);

  const filterOptions: { key: FilterKey; label: string; count: number }[] = isTrainingSlidesScope
    ? [{ key: 'all', label: 'Tất cả slide', count: counts.all }]
    : isScopedMode
      ? [
          { key: 'all', label: 'Tất cả', count: counts.all },
          { key: 'photo', label: 'Hình ảnh', count: counts.photo },
          { key: 'video', label: 'Video', count: counts.video },
        ]
      : [
          { key: 'all', label: 'Tất cả', count: counts.all },
          { key: 'featured', label: 'Nổi bật', count: counts.featured },
          { key: 'kdc-imprint', label: 'Dấu ấn KDC', count: counts['kdc-imprint'] },
          { key: 'career-story', label: 'Chuyện nghề', count: counts['career-story'] },
          { key: 'classroom', label: 'Chuyện lớp học', count: counts.classroom },
          { key: 'photo', label: 'Hình ảnh', count: counts.photo },
          { key: 'video', label: 'Video', count: counts.video },
        ];

  const filteredItems = useMemo(() => {
    switch (filter) {
      case 'featured':
        return items.filter((item) => item.featured);
      case 'kdc-imprint':
      case 'career-story':
      case 'classroom':
        return items.filter((item) => item.category === filter);
      case 'photo':
        return items.filter((item) => item.type === 'photo');
      case 'video':
        return items.filter((item) => item.type === 'video');
      default:
        return items;
    }
  }, [items, filter]);

  const activeItem = useMemo(
    () => (activeItemId ? items.find((item) => item.id === activeItemId) ?? null : null),
    [items, activeItemId]
  );

  // Điều hướng Prev/Next theo danh sách đang lọc (nếu mục mở từ ngoài bộ lọc thì dùng toàn bộ items)
  const navList = useMemo(() => {
    if (!activeItem) return filteredItems;
    return filteredItems.some((item) => item.id === activeItem.id) ? filteredItems : items;
  }, [activeItem, filteredItems, items]);

  const activeIndex = activeItem
    ? navList.findIndex((item) => item.id === activeItem.id)
    : -1;

  const goPrev = () => {
    if (navList.length <= 1 || activeIndex < 0) return;
    const prevIdx = (activeIndex - 1 + navList.length) % navList.length;
    onSelectItem(navList[prevIdx].id);
  };

  const goNext = () => {
    if (navList.length <= 1 || activeIndex < 0) return;
    const nextIdx = (activeIndex + 1) % navList.length;
    onSelectItem(navList[nextIdx].id);
  };

  useEffect(() => {
    setFilter('all');
  }, [scope]);

  useEffect(() => {
    if (!isOpen) {
      setFilter('all');
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (!activeItem || navList.length <= 1 || activeIndex < 0) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const prevIdx = (activeIndex - 1 + navList.length) % navList.length;
        onSelectItem(navList[prevIdx].id);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        const nextIdx = (activeIndex + 1) % navList.length;
        onSelectItem(navList[nextIdx].id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, activeItem, activeIndex, navList, onClose, onSelectItem]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 p-0 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={
        isTrainingSlidesScope
          ? 'Nội Dung Trình Chiếu Tập Huấn KDC Education'
          : isClassroomScope
            ? 'Gallery Hình Ảnh & Video Học Sinh KDC Education'
            : isScopedMode
              ? 'Khoảnh Khắc Tập Huấn KDC Education'
              : 'Kho Kỷ Niệm Sóng Cam KDC Education'
      }
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full flex-col overflow-hidden bg-[#FFFDF9] text-stone-900 shadow-2xl sm:h-[90vh] sm:max-w-5xl sm:rounded-3xl sm:border sm:border-orange-200/70"
      >
        {/* Header chung */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-stone-200/80 bg-white px-3.5 py-3 sm:px-6">
          {activeItem ? (
            <button
              type="button"
              onClick={() => onSelectItem(null)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#C94D12] transition hover:bg-orange-100 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Quay lại lưới ảnh</span>
            </button>
          ) : (
            <div className="min-w-0">
              <h2 className="truncate text-base font-extrabold text-stone-900 sm:text-xl">
                {isTrainingSlidesScope
                  ? 'Nội Dung Trình Chiếu Tập Huấn KDC'
                  : isClassroomScope
                    ? 'Gallery Hình Ảnh & Video Học Sinh'
                    : isScopedMode
                      ? 'Khoảnh Khắc Tập Huấn KDC'
                      : 'Kho Kỷ Niệm Chuyến Đò Số'}
              </h2>
              <p className="truncate text-[11px] font-medium text-stone-500 sm:text-xs">
                {isTrainingSlidesScope
                  ? `${items.length} trang slide tài liệu tập huấn tại KDC Education`
                  : isClassroomScope
                    ? `${items.length} khoảnh khắc đáng nhớ của học trò tại lớp học KDC Education`
                    : isScopedMode
                      ? `${items.length} hình ảnh & video thực tế từ phòng tập huấn KDC Education`
                      : `${items.length} khoảnh khắc thực tế tại lớp học & mái nhà KDC Education`}
              </p>
            </div>
          )}

          <div className="flex shrink-0 items-center gap-2">
            {activeItem && activeIndex >= 0 && (
              <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-bold tabular-nums text-stone-600">
                {activeIndex + 1} / {navList.length}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng Kho Kỷ Niệm"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-[#F4702F]"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* CHẾ ĐỘ 1: LƯỚI THUMBNAIL (chỉ render item.thumb lazy, KHÔNG mount full hoặc video) */}
        {!activeItem ? (
          <>
            <div className="shrink-0 border-b border-stone-200/70 bg-orange-50/40 px-3.5 py-2.5 sm:px-6">
              <div className="flex flex-wrap items-center gap-1.5">
                {filterOptions.map((option) => {
                  const isActive = filter === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setFilter(option.key)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                        isActive
                          ? 'bg-[#F4702F] text-white shadow-xs'
                          : 'border border-stone-200 bg-white text-stone-700 hover:border-orange-300 hover:text-[#C94D12]'
                      }`}
                    >
                      <span>{option.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                          isActive
                            ? 'bg-white/25 text-white'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {option.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 sm:p-6">
              {filteredItems.length === 0 ? (
                <div className="flex h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-4 text-center">
                  <ImageIcon className="mb-2 h-8 w-8 text-stone-400" aria-hidden="true" />
                  <p className="text-sm font-semibold text-stone-700">
                    Chưa có tư liệu trong nhóm lọc này
                  </p>
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className="mt-3 cursor-pointer rounded-full bg-[#F4702F] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#dc5d1f]"
                  >
                    Xem tất cả ({items.length})
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 sm:gap-3.5">
                  {filteredItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectItem(item.id)}
                      className="group relative aspect-[4/3] cursor-pointer overflow-hidden rounded-2xl border border-stone-200/90 bg-stone-100 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#F4702F] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#F4702F]"
                    >
                      <img
                        src={item.thumb}
                        alt={item.caption}
                        loading="lazy"
                        decoding="async"
                        className={`h-full w-full object-cover ${item.objectPosition ? OBJECT_POSITION_CLASS[item.objectPosition] : 'object-center'} transition duration-300 group-hover:scale-105`}
                      />

                      {item.type === 'video' && (
                        <>
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 flex items-center justify-center bg-stone-950/20 transition group-hover:bg-stone-950/30"
                          >
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#F4702F] shadow-md transition group-hover:scale-110">
                              <Play className="ml-0.5 h-5 w-5 fill-[#F4702F]" />
                            </span>
                          </span>
                          <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-stone-950/80 px-2 py-0.5 text-[10px] font-bold tabular-nums text-white">
                            <Film className="h-2.5 w-2.5" aria-hidden="true" />
                            {formatDuration(item.durationSec)}
                          </span>
                        </>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* CHẾ ĐỘ 2: LIGHTBOX CHI TIẾT (chỉ mount 1 ảnh full hoặc 1 video activeItem) */
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-stone-950 text-white">
            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-6">
              {navList.length > 1 && (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Tư liệu trước"
                  className="absolute left-2 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-stone-900/75 text-white backdrop-blur-xs transition hover:border-[#F4702F] hover:bg-[#F4702F] sm:left-4 sm:h-11 sm:w-11"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
              )}

              {activeItem.type === 'video' ? (
                <video
                  key={activeItem.id}
                  src={activeItem.src}
                  poster={activeItem.thumb}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                  className="max-h-full max-w-full rounded-xl bg-black shadow-2xl"
                />
              ) : (
                <img
                  key={activeItem.id}
                  src={activeItem.src}
                  alt={activeItem.caption}
                  className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
                />
              )}

              {navList.length > 1 && (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Tư liệu tiếp theo"
                  className="absolute right-2 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-stone-900/75 text-white backdrop-blur-xs transition hover:border-[#F4702F] hover:bg-[#F4702F] sm:right-4 sm:h-11 sm:w-11"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
