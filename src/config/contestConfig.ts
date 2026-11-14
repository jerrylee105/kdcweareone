/**
 * ============================================================================
 * CẤU HÌNH TRUNG TÂM BÁO TƯỜNG SỐ 20/11 — KDC EDUCATION
 * ----------------------------------------------------------------------------
 * Anh/Chị có thể chỉnh sửa trực tiếp tên đội thi, danh sách thành viên nhóm
 * thực hiện, tiêu đề báo tường hoặc lời kêu gọi bình chọn ngay tại file này
 * bất cứ lúc nào mà không cần sửa code giao diện bên trong.
 * ============================================================================
 */

export interface ContestConfig {
  /** Tên tập thể / đội dự thi hiển thị ở đầu báo và chân trang */
  teamName: string;
  /** Tiêu đề chính của tờ báo tường số */
  newspaperTitle: string;
  /** Tiêu đề phụ mô tả chủ đề hành trình Sóng Cam */
  subtitle: string;
  /** Ghi chú hướng dẫn cập nhật danh sách thành viên */
  membersNote: string;
  /** Danh sách thành viên thực hiện (thay thế hoặc thêm/bớt tên tại đây) */
  members: string[];
  /** Email ban tổ chức cuộc thi */
  contestEmail: string;
  /** Thông điệp kêu gọi bình chọn hiển thị ở chặng tri ân / chân trang */
  votingCta: string;
  /** Bảng màu thương hiệu KDC Education (Sóng Cam) */
  brandColors: {
    orange: string;
    waveMid: string;
    waveLight: string;
  };
}

export const CONTEST_CONFIG: ContestConfig = {
  teamName: 'Tập thể Giáo viên KDC Education',
  newspaperTitle: '“Load” ngàn bỡ ngỡ - “Code” vạn yêu thương',
  subtitle: 'Nắng mưa rèn chí kiên cường - Trò cười, thầy vững, dặm đường nở hoa',

  // Lưu ý dành cho người quản trị nội dung khi cập nhật danh sách thành viên:
  membersNote:
    'Danh sách mẫu mặc định — vui lòng thay bằng họ tên đầy đủ các thầy cô trong nhóm thực hiện trước khi gửi bài dự thi.',
  members: [
    'Thầy/Cô Thành viên 01 (Cập nhật họ tên)',
    'Thầy/Cô Thành viên 02 (Cập nhật họ tên)',
    'Thầy/Cô Thành viên 03 (Cập nhật họ tên)',
    'Thầy/Cô Thành viên 04 (Cập nhật họ tên)',
    'Thầy/Cô Thành viên 05 (Cập nhật họ tên)',
  ],

  contestEmail: 'event@kdi.edu.vn',
  votingCta: 'Bình chọn cho đội ngũ Giáo viên KDC Education — Chuyến đò thời đại số!',

  brandColors: {
    orange: '#F4702F',
    waveMid: '#F9AA71',
    waveLight: '#FCD1A6',
  },
};
