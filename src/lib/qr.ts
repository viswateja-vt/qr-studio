
import QRCode from 'qrcode';

import {
  generateQRCodeDataURL,
  getQRText,
} from './qrEngine';

import type {
  QRContent,
  QRType,
  QRDesign,
} from './qrTypes';

type LegacyQRType =
  | QRType
  | 'multi_link'
  | 'business_card'
  | 'maps'
  | 'pdf'
  | 'image'
  | 'video';

interface LegacyDesign extends Partial<QRDesign> {
  foreground?: string;
  background?: string;
}

function normalizeType(type: string): QRType {
  const aliases: Record<string, QRType> = {
    multi_link: 'multi-link',
    business_card: 'business',
    maps: 'location',
  };

  return aliases[type] ?? (type as QRType);
}

export function buildQRPayload(
  type: LegacyQRType,
  destination = '',
  data: Record<string, any> = {}
): string {
  const normalizedType = normalizeType(type);

  switch (normalizedType) {
    case 'url':
      return String(data.url ?? destination);

    case 'text':
      return String(data.text ?? destination);

    case 'email':
      return String(data.email ?? destination);

    case 'phone':
    case 'sms':
    case 'whatsapp':
      return String(data.phone ?? destination);

    case 'location':
      return [
        data.latitude ?? data.lat ?? '',
        data.longitude ?? data.lng ?? '',
      ].join(',');

    case 'upi':
      return String(
        data.upiId ?? data.upi_id ?? destination
      );

    case 'dynamic':
      return String(data.destination ?? destination);

    case 'multi-link':
      return String(
        data.links?.find((link: any) => link.url)?.url ??
          destination
      );

    case 'business':
      return [
        data.name,
        data.phone,
        data.email,
        data.website,
        data.address,
      ]
        .filter(Boolean)
        .join('\n');

    default:
      return destination || JSON.stringify(data);
  }
}

export async function generateQRDataURL(
  valueOrOptions:
    | string
    | {
        type: QRType;
        content: QRContent;
        design?: LegacyDesign;
      },
  design?: LegacyDesign
): Promise<string> {
  if (typeof valueOrOptions === 'string') {
    const foreground =
      design?.foregroundColor ??
      design?.foreground ??
      '#111827';

    const background =
      design?.backgroundColor ??
      design?.background ??
      '#ffffff';

    return QRCode.toDataURL(valueOrOptions, {
      width: design?.size ?? 512,
      margin: design?.quietZone ?? design?.margin ?? 4,
      errorCorrectionLevel:
        design?.errorCorrection ?? 'M',
      color: {
        dark: foreground,
        light: design?.transparentBackground
          ? '#00000000'
          : background,
      },
    });
  }

  return generateQRCodeDataURL({
    type: valueOrOptions.type,
    content: valueOrOptions.content,
    design: valueOrOptions.design,
  });
}

export async function downloadFile(
  data: string | Blob | Uint8Array,
  filename: string,
  mimeType = 'application/octet-stream'
): Promise<void> {
  let blob: Blob;

  if (data instanceof Blob) {
    blob = data;
  } else if (data instanceof Uint8Array) {
    const buffer = new ArrayBuffer(data.byteLength);
    new Uint8Array(buffer).set(data);
    blob = new Blob([buffer], { type: mimeType });
  } else if (data.startsWith('data:')) {
    const response = await fetch(data);
    blob = await response.blob();
  } else {
    blob = new Blob([data], { type: mimeType });
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

export { getQRText };
