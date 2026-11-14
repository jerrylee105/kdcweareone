import { CONTEST_CONFIG } from '../config/contestConfig';

export interface KeepsakeCardParams {
  sender: string;
  recipient: string;
  message: string;
  teamName: string;
}

const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1350;
const FONT_FAMILY =
  "'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const paragraphs = normalized.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmedPara = para.trim();
    if (!trimmedPara) {
      lines.push('');
      continue;
    }

    const words = trimmedPara.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
          currentLine = '';
        }

        // Handle ultra-long unbroken tokens safely
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of Array.from(word)) {
            const nextChunk = chunk + ch;
            if (ctx.measureText(nextChunk).width <= maxWidth) {
              chunk = nextChunk;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          currentLine = chunk;
        } else {
          currentLine = word;
        }
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

async function waitForFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, 800);
      }),
    ]);
  } catch {
    // Ignore font readiness errors; fallback system fonts remain crisp
  }
}

async function loadLogoImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return null;

  return new Promise((resolve) => {
    let settled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 2000);

    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(img.naturalWidth > 0 ? img : null);
    };

    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(null);
    };

    img.src = src;
  });
}

function drawSignalArcs(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radii: [number, number, number],
  startAngle: number,
  endAngle: number,
  colors: [string, string, string],
  lineWidths: [number, number, number]
): void {
  ctx.save();
  ctx.lineCap = 'round';
  radii.forEach((radius, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.strokeStyle = colors[idx];
    ctx.lineWidth = lineWidths[idx];
    ctx.stroke();
  });
  ctx.restore();
}

function drawFallbackKdcBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const startX = x + Math.max(0, (w - 165) / 2);
  ctx.save();
  drawSignalArcs(
    ctx,
    startX + 34,
    y + h / 2 + 8,
    [15, 24, 33],
    Math.PI * 1.15,
    Math.PI * 1.85,
    ['#F4702F', '#F9AA71', '#FCD1A6'],
    [4.5, 4, 3.5]
  );

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F4702F';
  ctx.font = `800 30px ${FONT_FAMILY}`;
  ctx.fillText('KDC', startX + 76, y + h / 2 - 11);

  ctx.fillStyle = '#9A3412';
  ctx.font = `700 13px ${FONT_FAMILY}`;
  ctx.fillText('EDUCATION', startX + 77, y + h / 2 + 17);
  ctx.restore();
}

function drawCommemorativeSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.08);

  // Outer dashed seal ring
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.fillStyle = '#FFF7ED';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#F4702F';
  ctx.setLineDash([7, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Inner ring
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#F9AA71';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F4702F';
  ctx.font = `800 33px ${FONT_FAMILY}`;
  ctx.fillText('20/11', 0, -7);

  ctx.fillStyle = '#9A3412';
  ctx.font = `700 13px ${FONT_FAMILY}`;
  ctx.fillText('TRI ÂN SÓNG CAM', 0, 22);

  ctx.restore();
}

async function triggerCanvasDownload(
  canvas: HTMLCanvasElement,
  filename: string
): Promise<void> {
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/png');
  });

  const anchor = document.createElement('a');
  anchor.download = filename;
  anchor.style.display = 'none';

  if (blob) {
    const objectUrl = URL.createObjectURL(blob);
    anchor.href = objectUrl;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    return;
  }

  // Fallback for browsers where toBlob returns null
  anchor.href = canvas.toDataURL('image/png');
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

/**
 * Renders a 1080x1350 warm KDC Sóng Cam 20/11 keepsake greeting card on an
 * off-screen canvas and triggers an instant PNG download.
 */
export async function downloadKeepsakeCardPng(
  params: KeepsakeCardParams
): Promise<void> {
  if (typeof document === 'undefined') return;

  await waitForFonts();
  const logoImg = await loadLogoImage('/kdc_logo_orange.webp');

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const sender = params.sender.trim() || 'Giáo viên KDC Education';
  const recipient = params.recipient.trim() || 'Quý Thầy Cô KDC Education';
  const teamName = params.teamName.trim() || CONTEST_CONFIG.teamName;
  const message =
    params.message.trim() ||
    'Chúc Quý Thầy Cô ngày Nhà giáo Việt Nam 20/11 thật nhiều sức khỏe, niềm vui và mãi giữ vững ngọn lửa Sóng Cam trên hành trình đưa đò Kỹ năng số!';

  // 1. Warm cream & amber background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  bgGrad.addColorStop(0, '#FFFBF5');
  bgGrad.addColorStop(0.55, '#FEF3E2');
  bgGrad.addColorStop(1, '#FDE5C4');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Subtle decorative ambient dots
  ctx.save();
  ctx.fillStyle = 'rgba(249, 170, 113, 0.16)';
  for (let gx = 60; gx < CARD_WIDTH; gx += 72) {
    for (let gy = 430; gy < CARD_HEIGHT - 40; gy += 72) {
      ctx.beginPath();
      ctx.arc(gx + ((gy / 72) % 2 === 0 ? 0 : 28), gy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Outer editorial border frame
  drawRoundedRectPath(ctx, 26, 26, CARD_WIDTH - 52, CARD_HEIGHT - 52, 38);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#F9AA71';
  ctx.stroke();

  drawRoundedRectPath(ctx, 40, 40, CARD_WIDTH - 80, CARD_HEIGHT - 80, 30);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#FCD1A6';
  ctx.stroke();

  // 2. KDC Orange Header Banner with curved wave edge & 3-wave signal arcs
  ctx.save();
  drawRoundedRectPath(ctx, 40, 40, CARD_WIDTH - 80, CARD_HEIGHT - 80, 30);
  ctx.clip();

  const headerGrad = ctx.createLinearGradient(40, 40, CARD_WIDTH - 40, 390);
  headerGrad.addColorStop(0, '#F4702F');
  headerGrad.addColorStop(0.6, '#EA5E1F');
  headerGrad.addColorStop(1, '#D94A10');

  ctx.beginPath();
  ctx.moveTo(40, 40);
  ctx.lineTo(CARD_WIDTH - 40, 40);
  ctx.lineTo(CARD_WIDTH - 40, 354);
  ctx.bezierCurveTo(790, 406, 330, 322, 40, 376);
  ctx.closePath();
  ctx.fillStyle = headerGrad;
  ctx.fill();

  // Signature 3-wave Sóng Cam signal arcs inside header
  drawSignalArcs(
    ctx,
    935,
    130,
    [125, 195, 265],
    Math.PI * 0.52,
    Math.PI * 1.18,
    ['rgba(255,255,255,0.22)', 'rgba(252,209,166,0.34)', 'rgba(249,170,113,0.42)'],
    [13, 11, 9]
  );
  drawSignalArcs(
    ctx,
    130,
    360,
    [85, 138, 192],
    Math.PI * 1.45,
    Math.PI * 1.98,
    ['rgba(255,255,255,0.12)', 'rgba(252,209,166,0.18)', 'rgba(249,170,113,0.22)'],
    [9, 8, 7]
  );
  ctx.restore();

  // Logo white pill inside header
  ctx.save();
  ctx.shadowColor = 'rgba(124, 45, 18, 0.22)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  drawRoundedRectPath(ctx, 84, 76, 236, 98, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  if (logoImg) {
    const padX = 20;
    const padY = 14;
    const boxW = 236 - padX * 2;
    const boxH = 98 - padY * 2;
    const scale = Math.min(boxW / logoImg.naturalWidth, boxH / logoImg.naturalHeight);
    const drawW = logoImg.naturalWidth * scale;
    const drawH = logoImg.naturalHeight * scale;
    const drawX = 84 + (236 - drawW) / 2;
    const drawY = 76 + (98 - drawH) / 2;
    ctx.drawImage(logoImg, drawX, drawY, drawW, drawH);
  } else {
    drawFallbackKdcBadge(ctx, 84, 76, 236, 98);
  }

  // Date pill badge top-right
  drawRoundedRectPath(ctx, 636, 95, 360, 58, 29);
  ctx.fillStyle = 'rgba(255, 251, 245, 0.2)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 20px ${FONT_FAMILY}`;
  ctx.fillText('20/11 · NGÀY NHÀ GIÁO VIỆT NAM', 816, 125);

  // Header Title
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(124, 45, 18, 0.28)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.font = `800 35px ${FONT_FAMILY}`;
  const titleLines = wrapTextLines(
    ctx,
    'VƯỢT NẮNG THẮNG MƯA — ĐƯA ĐÒ KỸ NĂNG SỐ',
    900
  );
  let titleY = 204;
  for (const line of titleLines.slice(0, 2)) {
    ctx.fillText(line, CARD_WIDTH / 2, titleY);
    titleY += 46;
  }

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#FEF3C7';
  ctx.font = `600 20px ${FONT_FAMILY}`;
  ctx.fillText('Hành trình Sóng Cam — Dạy Kỹ năng số & Ứng dụng AI', CARD_WIDTH / 2, titleY + 8);
  ctx.restore();

  // 3. Elevated Greeting Card Body
  ctx.save();
  ctx.shadowColor = 'rgba(244, 112, 47, 0.14)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  drawRoundedRectPath(ctx, 80, 422, 920, 704, 30);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  drawRoundedRectPath(ctx, 80, 422, 920, 704, 30);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FCD1A6';
  ctx.stroke();

  // Top accent ribbon inside card
  ctx.save();
  drawRoundedRectPath(ctx, 80, 422, 920, 704, 30);
  ctx.clip();
  const barGrad = ctx.createLinearGradient(80, 422, 1000, 422);
  barGrad.addColorStop(0, '#F4702F');
  barGrad.addColorStop(0.5, '#F9AA71');
  barGrad.addColorStop(1, '#FCD1A6');
  ctx.fillStyle = barGrad;
  ctx.fillRect(80, 422, 920, 12);
  ctx.restore();

  // Recipient row
  drawRoundedRectPath(ctx, 132, 468, 136, 40, 20);
  ctx.fillStyle = '#FFF1E8';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#EA580C';
  ctx.font = `800 16px ${FONT_FAMILY}`;
  ctx.fillText('KÍNH GỬI', 200, 489);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1F2937';
  ctx.font = `700 30px ${FONT_FAMILY}`;
  const recipientLines = wrapTextLines(ctx, recipient, 650);
  let recipientY = 470;
  for (const rLine of recipientLines.slice(0, 2)) {
    ctx.fillText(rLine, 286, recipientY);
    recipientY += 38;
  }

  // Soft divider below recipient
  const dividerY = Math.max(534, recipientY + 14);
  ctx.beginPath();
  ctx.moveTo(132, dividerY);
  ctx.lineTo(948, dividerY);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FDE8CD';
  ctx.stroke();

  // Decorative opening quote mark
  ctx.fillStyle = '#FCD1A6';
  ctx.font = `800 96px ${FONT_FAMILY}`;
  ctx.fillText('“', 124, dividerY + 14);

  // Word-wrapped Vietnamese message (auto-scaled to fit cleanly)
  const msgStartY = dividerY + 54;
  const msgMaxBottomY = 980;
  const msgMaxHeight = msgMaxBottomY - msgStartY;
  const msgMaxWidth = 788;

  const sizeCandidates = [
    { fontSize: 32, lineHeight: 48 },
    { fontSize: 28, lineHeight: 42 },
    { fontSize: 24, lineHeight: 36 },
    { fontSize: 21, lineHeight: 31 },
  ];

  let chosenSize = sizeCandidates[sizeCandidates.length - 1];
  let wrappedMessageLines: string[] = [];

  for (const candidate of sizeCandidates) {
    ctx.font = `500 ${candidate.fontSize}px ${FONT_FAMILY}`;
    const candidateLines = wrapTextLines(ctx, message, msgMaxWidth);
    const totalHeight = candidateLines.length * candidate.lineHeight;
    if (totalHeight <= msgMaxHeight) {
      chosenSize = candidate;
      wrappedMessageLines = candidateLines;
      break;
    }
    wrappedMessageLines = candidateLines;
  }

  ctx.font = `500 ${chosenSize.fontSize}px ${FONT_FAMILY}`;
  ctx.fillStyle = '#292524';
  const maxLinesAllowed = Math.max(1, Math.floor(msgMaxHeight / chosenSize.lineHeight));
  const linesToRender = wrappedMessageLines.slice(0, maxLinesAllowed);

  if (wrappedMessageLines.length > maxLinesAllowed && linesToRender.length > 0) {
    let last = linesToRender[linesToRender.length - 1].replace(/[.,;:!?…\s]+$/, '');
    while (last.length > 1 && ctx.measureText(`${last}…`).width > msgMaxWidth) {
      last = last.slice(0, -1);
    }
    linesToRender[linesToRender.length - 1] = `${last}…`;
  }

  let cursorY = msgStartY;
  for (const line of linesToRender) {
    if (line !== '') {
      ctx.fillText(line, 146, cursorY);
    }
    cursorY += chosenSize.lineHeight;
  }

  // Signature block inside bottom of greeting card
  ctx.beginPath();
  ctx.moveTo(132, 1002);
  ctx.lineTo(948, 1002);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#FEF3E2';
  ctx.stroke();

  // Mini KDC 3-wave icon bottom-left of card
  drawSignalArcs(
    ctx,
    144,
    1070,
    [16, 26, 36],
    Math.PI * 1.48,
    Math.PI * 1.98,
    ['#F4702F', '#F9AA71', '#FCD1A6'],
    [4.5, 4, 3.5]
  );
  ctx.fillStyle = '#9A3412';
  ctx.font = `700 18px ${FONT_FAMILY}`;
  ctx.fillText('Thiệp Tri Ân · Sóng Cam 20/11', 194, 1052);

  // Sender signature bottom-right of card
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#78716C';
  ctx.font = `italic 500 21px ${FONT_FAMILY}`;
  ctx.fillText('Thân gửi,', 944, 1020);

  ctx.fillStyle = '#EA580C';
  ctx.font = `800 30px ${FONT_FAMILY}`;
  let displaySender = sender;
  while (displaySender.length > 3 && ctx.measureText(displaySender).width > 470) {
    displaySender = displaySender.slice(0, -1);
  }
  if (displaySender !== sender) {
    displaySender = `${displaySender.trimEnd()}…`;
  }
  ctx.fillText(displaySender, 944, 1052);
  ctx.restore();

  // 4. Footer Team Info & 20/11 Stamp
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#9A3412';
  ctx.font = `800 25px ${FONT_FAMILY}`;
  const teamLines = wrapTextLines(ctx, teamName, 670);
  let teamY = 1172;
  for (const tLine of teamLines.slice(0, 2)) {
    ctx.fillText(tLine, 84, teamY);
    teamY += 32;
  }

  ctx.fillStyle = '#B45309';
  ctx.font = `600 19px ${FONT_FAMILY}`;
  ctx.fillText('Báo Tường Số 20/11 · KDC Education', 84, teamY + 6);
  ctx.restore();

  drawCommemorativeSeal(ctx, 916, 1222);

  await triggerCanvasDownload(canvas, 'thiep-tri-an-kdc-20-11.png');
}
