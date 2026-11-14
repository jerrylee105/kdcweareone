import type { TributeCard } from '../types/newspaper';

const DEFAULT_TRIBUTE_SHEET_URL =
  'https://script.google.com/macros/s/AKfycbxawegwQcp25rr-__wk59MeuraqDAcXTxxf0LvGoFJETwShOoSN8rZXA1SF6rqQCYoc/exec';

export interface TributeSubmitResult {
  synced: boolean;
  approved: boolean;
  card: TributeCard;
}

export function getTributeSheetUrl(): string {
  const configured = import.meta.env.VITE_TRIBUTE_SHEET_URL?.trim();
  return configured || DEFAULT_TRIBUTE_SHEET_URL;
}

function normalizeSheetTributeItem(raw: unknown): TributeCard | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const sender = typeof obj.sender === 'string' ? obj.sender.trim() : '';
  const message = typeof obj.message === 'string' ? obj.message.trim() : '';
  if (!sender || !message) return null;

  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : `sheet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const role =
    typeof obj.role === 'string' && obj.role.trim()
      ? obj.role.trim()
      : 'Đồng nghiệp KDC';
  const recipient =
    typeof obj.recipient === 'string' && obj.recipient.trim()
      ? obj.recipient.trim()
      : 'Quý Thầy Cô KDC Education';

  return {
    id,
    sender,
    role,
    recipient,
    message,
    accentColor:
      typeof obj.accentColor === 'string' && obj.accentColor.trim()
        ? obj.accentColor.trim()
        : '#F4702F',
    isUserCreated: true,
  };
}

/**
 * Tải danh sách lời tri ân đã được duyệt (approved = TRUE) từ Google Sheet Web App.
 */
export async function fetchApprovedTributes(
  signal?: AbortSignal
): Promise<TributeCard[]> {
  const res = await fetch(getTributeSheetUrl(), {
    method: 'GET',
    redirect: 'follow',
    cache: 'no-store',
    signal,
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const data = (await res.json()) as { ok?: boolean; items?: unknown[] };
  if (!data || data.ok !== true || !Array.isArray(data.items)) {
    throw new Error('Dữ liệu Google Sheet không hợp lệ');
  }

  return data.items
    .map(normalizeSheetTributeItem)
    .filter((item): item is TributeCard => item !== null);
}

/**
 * Gửi một lời tri ân mới lên Google Sheet qua Content-Type text/plain
 * để tránh CORS preflight khi gọi Google Apps Script từ trình duyệt.
 */
export async function submitTributeToSheet(
  card: TributeCard
): Promise<TributeSubmitResult> {
  try {
    const res = await fetch(getTributeSheetUrl(), {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        id: card.id,
        sender: card.sender,
        role: card.role,
        recipient: card.recipient,
        message: card.message,
      }),
    });

    if (!res.ok) {
      return { synced: false, approved: true, card };
    }

    const data = (await res.json()) as {
      ok?: boolean;
      approved?: boolean;
      item?: unknown;
    };

    if (!data || data.ok !== true) {
      return { synced: false, approved: true, card };
    }

    const normalized = normalizeSheetTributeItem(data.item) ?? card;
    return {
      synced: true,
      approved: data.approved !== false,
      card: normalized,
    };
  } catch {
    return { synced: false, approved: true, card };
  }
}
