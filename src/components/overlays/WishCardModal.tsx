import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Heart, Send, Sparkles, X } from 'lucide-react';
import type { TributeCard } from '../../types/newspaper';
import { downloadKeepsakeCardPng } from '../../utils/cardExporter';

export interface WishCardAddResult {
  synced: boolean;
  approved: boolean;
}

export interface WishCardModalProps {
  isOpen: boolean;
  teamName: string;
  onClose: () => void;
  onAddCard: (
    card: Omit<TributeCard, 'id'>
  ) => Promise<WishCardAddResult> | WishCardAddResult | void;
}

const PRESET_MESSAGES: { label: string; text: string }[] = [
  {
    label: 'Chúc Sóng Cam bền bỉ',
    text: 'Chúc thầy cô KDC luôn giữ vững ngọn lửa Sóng Cam, vượt nắng thắng mưa để đưa thêm thật nhiều chuyến đò kỹ năng số cập bến tri thức!',
  },
  {
    label: 'Tri ân đồng đội AI',
    text: 'Cảm ơn những người đồng đội KDC đã kiên nhẫn cầm tay chỉ việc, cùng nhau thắp sáng từng tiết học kỹ năng số và ứng dụng AI đầy tiếng cười.',
  },
  {
    label: 'Lời chúc 20/11 bình an',
    text: 'Nhân ngày Nhà giáo Việt Nam 20/11, kính chúc quý thầy cô thật nhiều sức khỏe, vững tay chèo và luôn tìm thấy niềm vui bên từng ánh mắt học trò.',
  },
];

export function WishCardModal({
  isOpen,
  teamName,
  onClose,
  onAddCard,
}: WishCardModalProps) {
  const [sender, setSender] = useState('');
  const [role, setRole] = useState('Đồng nghiệp KDC');
  const [recipient, setRecipient] = useState('');
  const [message, setMessage] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentFeedback, setSentFeedback] = useState(false);
  const [syncNotice, setSyncNotice] = useState<
    'synced-approved' | 'synced-pending' | 'offline-saved' | null
  >(null);
  const [isSending, setIsSending] = useState(false);
  const [downloadFeedback, setDownloadFeedback] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setErrorMsg(null);
      setSentFeedback(false);
      setSyncNotice(null);
      setIsSending(false);
      setDownloadFeedback(false);
      return;
    }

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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const validateFields = (requireRole: boolean): boolean => {
    if (
      !sender.trim() ||
      (requireRole && !role.trim()) ||
      !recipient.trim() ||
      !message.trim()
    ) {
      setErrorMsg('Vui lòng điền đầy đủ Người gửi, Vai trò, Gửi tới và Lời chúc 20/11.');
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const handleSendToSky = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSending) return;
    if (!validateFields(true)) return;

    setIsSending(true);
    setErrorMsg(null);
    setDownloadFeedback(false);
    try {
      const result = await onAddCard({
        sender: sender.trim(),
        role: role.trim() || 'Đồng nghiệp KDC',
        recipient: recipient.trim(),
        message: message.trim(),
        accentColor: '#F4702F',
        isUserCreated: true,
      });

      if (result && result.synced && !result.approved) {
        setSyncNotice('synced-pending');
      } else if (result && !result.synced) {
        setSyncNotice('offline-saved');
      } else {
        setSyncNotice('synced-approved');
      }
      setSentFeedback(true);
    } catch {
      setErrorMsg('Chưa gửi được lời chúc lúc này. Vui lòng thử lại.');
    } finally {
      setIsSending(false);
    }
  };

  const handleDownloadPng = async () => {
    if (!validateFields(false)) return;

    setIsExporting(true);
    setErrorMsg(null);
    try {
      await downloadKeepsakeCardPng({
        sender: sender.trim(),
        recipient: recipient.trim(),
        message: message.trim(),
        teamName,
      });
      setDownloadFeedback(true);
    } catch {
      setErrorMsg('Không thể xuất file PNG lúc này. Vui lòng thử lại.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleResetForm = () => {
    setSender('');
    setRole('Đồng nghiệp KDC');
    setRecipient('');
    setMessage('');
    setErrorMsg(null);
    setSentFeedback(false);
    setSyncNotice(null);
    setDownloadFeedback(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wish-card-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-orange-200 bg-[#FFFDF9] text-stone-900 shadow-2xl"
      >
        <div
          aria-hidden="true"
          className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#FCD1A6] via-[#F4702F] to-[#F9AA71]"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-stone-200/80 px-5 pt-4 pb-3.5 sm:px-6">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#C94D12]">
              <Heart className="h-3 w-3 fill-[#F4702F] text-[#F4702F]" aria-hidden="true" />
              Tri Ân 20/11 · Sóng Cam KDC
            </span>
            <h2
              id="wish-card-modal-title"
              className="mt-1.5 text-lg font-extrabold text-stone-950 sm:text-xl"
            >
              Viết & Tải Thiệp Kỷ Niệm 20/11
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại viết thiệp"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-[#F4702F]"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        {/* Form cuộn mượt */}
        <form onSubmit={handleSendToSky} className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wish-sender"
                className="mb-1 block text-xs font-bold text-stone-700"
              >
                Người gửi <span className="text-[#F4702F]">*</span>
              </label>
              <input
                id="wish-sender"
                type="text"
                value={sender}
                onChange={(e) => {
                  setSender(e.target.value);
                  setSentFeedback(false);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Ví dụ: Cô Minh Anh"
                maxLength={80}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#F4702F] focus:outline-none focus:ring-2 focus:ring-[#F4702F]/25"
              />
            </div>

            <div>
              <label
                htmlFor="wish-role"
                className="mb-1 block text-xs font-bold text-stone-700"
              >
                Vai trò <span className="text-[#F4702F]">*</span>
              </label>
              <input
                id="wish-role"
                type="text"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  setSentFeedback(false);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Đồng nghiệp KDC"
                maxLength={60}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#F4702F] focus:outline-none focus:ring-2 focus:ring-[#F4702F]/25"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="wish-recipient"
              className="mb-1 block text-xs font-bold text-stone-700"
            >
              Gửi tới <span className="text-[#F4702F]">*</span>
            </label>
            <input
              id="wish-recipient"
              type="text"
              value={recipient}
              onChange={(e) => {
                setRecipient(e.target.value);
                setSentFeedback(false);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Ví dụ: Tập thể Thầy Cô KDC Education"
              maxLength={100}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#F4702F] focus:outline-none focus:ring-2 focus:ring-[#F4702F]/25"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="wish-message"
                className="text-xs font-bold text-stone-700"
              >
                Lời chúc 20/11 <span className="text-[#F4702F]">*</span>
              </label>
              <span className="text-[11px] font-medium text-stone-400">
                {message.length}/400
              </span>
            </div>

            {/* 3 mẫu lời chúc chạm nhanh */}
            <div className="mb-2 flex flex-wrap gap-1.5">
              {PRESET_MESSAGES.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setMessage(preset.text);
                    setSentFeedback(false);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-orange-200 bg-orange-50/80 px-2.5 py-1 text-[11px] font-semibold text-[#C94D12] transition hover:bg-orange-100"
                >
                  <Sparkles className="h-3 w-3 text-[#F4702F]" aria-hidden="true" />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>

            <textarea
              id="wish-message"
              rows={4}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setSentFeedback(false);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Viết những lời tri ân chân thành gửi đến đồng đội và quý thầy cô KDC Education..."
              maxLength={400}
              className="w-full resize-none rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm leading-relaxed text-stone-900 placeholder:text-stone-400 focus:border-[#F4702F] focus:outline-none focus:ring-2 focus:ring-[#F4702F]/25"
            />
          </div>

          {/* Thông báo lỗi hoặc xác nhận tức thì */}
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              {errorMsg}
            </div>
          )}

          {sentFeedback && (
            <div
              role="status"
              className="flex items-start justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800"
            >
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>
                  {syncNotice === 'synced-pending'
                    ? 'Đã gửi lời tri ân vào hệ thống! Lời chúc sẽ hiển thị lên Bầu Trời Tri Ân sau khi được duyệt.'
                    : syncNotice === 'offline-saved'
                      ? 'Mạng đang chập chờn — lời chúc đã được lưu tạm trên máy và hiển thị ngay, hệ thống sẽ tự đồng bộ khi có mạng.'
                      : 'Lời chúc đã lưu, bạn có thể tải ngay tấm thiệp PNG làm kỷ niệm.'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleResetForm}
                className="shrink-0 cursor-pointer underline hover:text-emerald-950"
              >
                Viết mới
              </button>
            </div>
          )}

          {downloadFeedback && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs font-semibold text-[#C94D12]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F4702F]" aria-hidden="true" />
              <span>Đã tải xuống Thiệp Kỷ Niệm 20/11 (PNG) thành công!</span>
            </div>
          )}

          {/* 2 nút hành động chính */}
          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <button
              type="submit"
              disabled={isSending}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#F4702F] px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-[#F4702F]/25 transition hover:bg-[#dc5d1f] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
            >
              <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isSending ? 'Đang gửi lời chúc...' : 'Gửi Lên Bầu Trời Tri Ân'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExporting}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#F4702F] bg-white px-4 py-2.5 text-sm font-bold text-[#C94D12] transition hover:bg-orange-50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isExporting ? 'Đang tạo thiệp PNG...' : 'Tải Thiệp Kỷ Niệm 20/11 (PNG)'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
