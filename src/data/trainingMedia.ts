import type { MediaItem } from '../types/newspaper';

const PHOTO_SPECS: readonly [string, number, number, string][] = [
  ['01', 1280, 854, 'Tập huấn ứng dụng AI trong thiết kế dạy học KDC'],
  ['02', 1280, 854, 'Chuyên đề AI tạo sinh và hệ sinh thái công cụ số KDC'],
  ['03', 1280, 854, 'Thầy cô thực hành trực tiếp trên laptop tại phòng tập huấn'],
  ['04', 1280, 960, 'Thực hành xây dựng học liệu và quy trình lớp học số'],
  ['05', 1280, 960, 'Thuyết trình sản phẩm thảo luận nhóm Giáo dục Công dân số'],
  ['06', 1280, 960, 'Hoạt động khởi động gắn kết đội ngũ tập huấn KDC'],
  ['07', 1280, 960, 'Khoảnh khắc hào hứng của thầy cô bên laptop trong giờ thực hành số tại KDC'],
  ['08', 1280, 960, 'Chuyên đề Tạo hứng thú học tập cho học sinh trong Giáo dục Kỹ năng Công dân số'],
];

/**
 * Bộ 9 tư liệu tập huấn riêng cho Chặng 1 (Dấu ấn KDC)
 * Chuyển đổi từ thư mục nguồn "Hình 20_11/Hinhtraining" (8 ảnh + 1 video).
 */
export const TRAINING_MEDIA: MediaItem[] = [
  ...PHOTO_SPECS.slice(0, 4).map(([num, width, height, caption]): MediaItem => ({
    id: `training-photo-${num}`,
    type: 'photo',
    src: `/media/training/full/training-photo-${num}.webp`,
    thumb: `/media/training/thumb/training-photo-${num}.webp`,
    width,
    height,
    category: 'kdc-imprint',
    featured: true,
    caption,
    tags: [],
  })),
  {
    id: 'training-video-01',
    type: 'video',
    src: '/media/training/videos/training-video-01.mp4',
    thumb: '/media/training/videos/posters/training-video-01.webp',
    width: 720,
    height: 406,
    durationSec: 64.6,
    category: 'kdc-imprint',
    featured: true,
    caption: 'Video khoảnh khắc giao lưu và thực hành đứng lớp tại KDC',
    tags: [],
  },
  ...PHOTO_SPECS.slice(4).map(([num, width, height, caption]): MediaItem => ({
    id: `training-photo-${num}`,
    type: 'photo',
    src: `/media/training/full/training-photo-${num}.webp`,
    thumb: `/media/training/thumb/training-photo-${num}.webp`,
    width,
    height,
    category: 'kdc-imprint',
    featured: true,
    caption,
    tags: [],
  })),
];

const SLIDE_SPECS: readonly [string, number, number, string][] = [
  ['01', 1280, 721, 'Sơ đồ KDC Công dân số và vòng tròn HS trải nghiệm tại KDC Education.'],
  ['02', 1280, 715, 'Slide chuyên đề Phương pháp giảng dạy Kỹ năng Công dân số.'],
  ['03', 1280, 712, 'Slide chuyên đề Phương pháp dạy tại KDC Education.'],
  ['04', 1280, 723, 'Slide bìa Kiến thức và Nội dung chương trình năm học 2025 - 2026.'],
  ['05', 1280, 711, 'Phần 1: Tổng quan về Chương trình Giáo dục Kỹ năng Công dân số.'],
  ['06', 1280, 720, 'Phần 2: Kiến thức chung về Giáo dục Kỹ năng Công dân số.'],
];

/**
 * Bộ 6 slide trình chiếu tập huấn lấy từ "Hình 20_11/Hinhtraining/slidetaphuan".
 */
export const TRAINING_SLIDES: MediaItem[] = SLIDE_SPECS.map(([num, width, height, caption]) => ({
  id: `training-slide-${num}`,
  type: 'photo',
  src: `/media/training/slides/full/training-slide-${num}.webp`,
  thumb: `/media/training/slides/thumb/training-slide-${num}.webp`,
  width,
  height,
  category: 'kdc-imprint',
  featured: true,
  caption,
  tags: [],
}));
