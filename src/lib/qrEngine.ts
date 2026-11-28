
import QRCodeStyling from 'qr-code-styling';

import type {
  QRContent,
  QRDesign,
  QRType,
} from './qrTypes';

function clean(value: unknown): string {
  return String(value ?? '').trim();
}

function escapeWiFi(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

function escapeICal(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function toCalendarDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function encodeContent(type: QRType, content: QRContent): string {
  const data = content as Record<string, any>;

  switch (type) {
    case 'url':
      return clean(data.url);

    case 'text':
      return clean(data.text);

    case 'email': {
      const email = clean(data.email);
      if (!email) return '';

      const params = new URLSearchParams();

      if (data.subject) {
        params.set('subject', clean(data.subject));
      }

      if (data.body) {
        params.set('body', clean(data.body));
      }

      const query = params.toString();

      return `mailto:${email}${query ? `?${query}` : ''}`;
    }

    case 'phone': {
      const phone = clean(data.phone);
      return phone ? `tel:${phone}` : '';
    }

    case 'sms': {
      const phone = clean(data.phone);

      if (!phone) return '';

      return `SMSTO:${phone}:${clean(data.message)}`;
    }

    case 'wifi': {
      const ssid = clean(data.ssid);

      if (!ssid) return '';

      const security =
        data.security === 'nopass'
          ? 'nopass'
          : clean(data.security || data.encryption || 'WPA');

      return `WIFI:T:${security};S:${escapeWiFi(ssid)};P:${escapeWiFi(clean(data.password))};H:${data.hidden ? 'true' : 'false'};;`;
    }

    case 'vcard': {
      const firstName = clean(data.firstName);
      const lastName = clean(data.lastName);

      if (!firstName && !lastName) return '';

      const fullName = [firstName, lastName]
        .filter(Boolean)
        .join(' ');

      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${lastName};${firstName};;;`,
        `FN:${fullName}`,
      ];

      if (data.organization) {
        lines.push(`ORG:${clean(data.organization)}`);
      }

      if (data.title) {
        lines.push(`TITLE:${clean(data.title)}`);
      }

      if (data.phone) {
        lines.push(`TEL:${clean(data.phone)}`);
      }

      if (data.email) {
        lines.push(`EMAIL:${clean(data.email)}`);
      }

      if (data.website) {
        lines.push(`URL:${clean(data.website)}`);
      }

      if (
        data.street ||
        data.city ||
        data.state ||
        data.postalCode ||
        data.country
      ) {
        lines.push(
          `ADR:;;${clean(data.street)};${clean(data.city)};${clean(data.state)};${clean(data.postalCode)};${clean(data.country)}`
        );
      }

      lines.push('END:VCARD');

      return lines.join('\n');
    }

    case 'location': {
      const latitude = clean(data.latitude ?? data.lat);
      const longitude = clean(data.longitude ?? data.lng);

      if (!latitude || !longitude) return '';

      const label = clean(data.label);

      return label
        ? `geo:${latitude},${longitude}?q=${encodeURIComponent(label)}`
        : `geo:${latitude},${longitude}`;
    }

    case 'whatsapp': {
      const phone = clean(data.phone);

      if (!phone) return '';

      const message = clean(data.message);

      return `https://wa.me/${phone.replace(/[^\d+]/g, '')}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
    }

    case 'social':
      return clean(data.url);

    case 'app':
      return (
        clean(data.fallbackUrl) ||
        clean(data.iosUrl) ||
        clean(data.androidUrl)
      );

    case 'multi-link': {
      const firstLink = data.links?.find(
        (link: any) => clean(link.url)
      );

      return firstLink ? clean(firstLink.url) : '';
    }

    case 'dynamic':
      return clean(data.destination);

    case 'event': {
      if (!clean(data.title) || !clean(data.startDate)) {
        return '';
      }

      const start = toCalendarDate(data.startDate);
      const end = data.endDate
        ? toCalendarDate(data.endDate)
        : start;

      const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'BEGIN:VEVENT',
        `SUMMARY:${escapeICal(clean(data.title))}`,
      ];

      if (start) {
        lines.push(`DTSTART:${start}`);
      }

      if (end) {
        lines.push(`DTEND:${end}`);
      }

      if (data.description) {
        lines.push(
          `DESCRIPTION:${escapeICal(clean(data.description))}`
        );
      }

      if (data.location) {
        lines.push(
          `LOCATION:${escapeICal(clean(data.location))}`
        );
      }

      lines.push('END:VEVENT', 'END:VCALENDAR');

      return lines.join('\n');
    }

    case 'coupon': {
      return [
        clean(data.title),
        clean(data.description),
        data.code ? `Code: ${clean(data.code)}` : '',
        data.discount ? `Offer: ${clean(data.discount)}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }

    case 'upi': {
      const upiId = clean(data.upiId);

      if (!upiId) return '';

      const params = new URLSearchParams();

      params.set('pa', upiId);

      const payeeName = clean(data.payeeName || data.name);

      if (payeeName) {
        params.set('pn', payeeName);
      }

      if (data.amount) {
        params.set('am', clean(data.amount));
      }

      if (data.currency) {
        params.set('cu', clean(data.currency));
      }

      if (data.note) {
        params.set('tn', clean(data.note));
      }

      return `upi://pay?${params.toString()}`;
    }

    case 'business': {
      return [
        clean(data.name),
        clean(data.description),
        clean(data.phone),
        clean(data.email),
        clean(data.website),
        clean(data.address),
        [
          data.city,
          data.state,
          data.postalCode,
          data.country,
        ]
          .map(clean)
          .filter(Boolean)
          .join(', '),
      ]
        .filter(Boolean)
        .join('\n');
    }

    default:
      return '';
  }
}

export function contentToString(
  type: QRType,
  content: QRContent
): string {
  return encodeContent(type, content);
}

export interface QRGenerateOptions {
  type: QRType;
  content: QRContent;
  design?: Partial<QRDesign>;
}

type DotType =
  | 'square'
  | 'dots'
  | 'rounded'
  | 'extra-rounded'
  | 'classy'
  | 'classy-rounded';

function getDotType(
  pattern?: QRDesign['pattern']
): DotType {
  switch (pattern) {
    case 'dots':
      return 'dots';

    case 'rounded':
      return 'rounded';

    case 'classy':
      return 'classy';

    case 'classy-rounded':
      return 'classy-rounded';

    case 'extra-rounded':
      return 'extra-rounded';

    default:
      return 'square';
  }
}

function getEyeType(
  style?: QRDesign['eyeStyle']
): 'square' | 'dot' | 'extra-rounded' {
  switch (style) {
    case 'dot':
      return 'dot';

    case 'rounded':
      return 'extra-rounded';

    default:
      return 'square';
  }
}

function getDesignOptions(design?: Partial<QRDesign>) {
  const size = Math.max(
    128,
    Math.min(2048, design?.size ?? 512)
  );

  const foreground =
    design?.foregroundColor ?? '#111827';

  const background = design?.transparentBackground
    ? 'transparent'
    : design?.backgroundColor ?? '#ffffff';

  const gradientEnabled = Boolean(
    design?.gradientEnabled ?? design?.gradient
  );

  const gradientStart =
    design?.gradientStart ?? foreground;

  const gradientEnd =
    design?.gradientEnd ??
    design?.gradientColor ??
    '#4f46e5';

  const angle = design?.gradientAngle ?? 45;

  const dotsColor = gradientEnabled
    ? undefined
    : foreground;

  const dotsGradient = gradientEnabled
    ? {
        type: 'linear' as const,
        rotation: (angle * Math.PI) / 180,
        colorStops: [
          { offset: 0, color: gradientStart },
          { offset: 1, color: gradientEnd },
        ],
      }
    : undefined;

  const eyeType = getEyeType(design?.eyeStyle);

  const logo =
    design?.logoUrl || design?.logo || undefined;

  const logoSize = Math.max(
    0.1,
    Math.min(0.4, (design?.logoSize ?? 22) / 100)
  );

  return {
    width: size,
    height: size,
    type: 'canvas' as const,
    data: '',
    margin: Math.max(
      0,
      Math.min(
        32,
        design?.quietZone ?? design?.margin ?? 4
      )
    ),
    qrOptions: {
      errorCorrectionLevel:
        design?.errorCorrection ?? 'M',
    },
    dotsOptions: {
      type: getDotType(design?.pattern),
      color: dotsColor,
      gradient: dotsGradient,
    },
    backgroundOptions: {
      color: background,
    },
    cornersSquareOptions: {
      type: eyeType,
      color: gradientEnabled
        ? gradientStart
        : foreground,
    },
    cornersDotOptions: {
      type:
        eyeType === 'square'
          ? ('square' as const)
          : ('dot' as const),
      color: gradientEnabled
        ? gradientEnd
        : foreground,
    },
    image: logo,
    imageOptions: {
      hideBackgroundDots: true,
      imageSize: logoSize,
      margin: Math.max(
        0,
        design?.logoMargin ?? 4
      ),
      crossOrigin: 'anonymous' as const,
    },
  };
}

function createQRCode(
  options: QRGenerateOptions,
  outputType: 'canvas' | 'svg' = 'canvas'
) {
  const value = contentToString(
    options.type,
    options.content
  );

  if (!value) {
    throw new Error(
      'Please provide content for this QR code.'
    );
  }

  const designOptions = getDesignOptions(options.design);

  return new QRCodeStyling({
    ...designOptions,
    type: outputType,
    data: value,
  });
}

/**
 * Converts QRCodeStyling output into a browser Blob.
 * Uint8Array is copied into a fresh ArrayBuffer to avoid
 * BlobPart / SharedArrayBuffer TypeScript incompatibilities.
 */
function asBlob(value: Blob | Uint8Array): Blob {
  if (value instanceof Blob) {
    return value;
  }

  const buffer = new ArrayBuffer(value.byteLength);
  new Uint8Array(buffer).set(value);

  return new Blob([buffer]);
}

function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      resolve(String(reader.result));
    };

    reader.onerror = () => {
      reject(
        new Error('Unable to read generated QR code.')
      );
    };

    reader.readAsDataURL(blob);
  });
}

export async function generateQRCodeDataURL(
  options: QRGenerateOptions
): Promise<string> {
  const qrCode = createQRCode(options, 'canvas');

  const blob = await qrCode.getRawData('png');

  if (!blob) {
    throw new Error(
      'Unable to generate QR code image.'
    );
  }

  return blobToDataURL(asBlob(blob));
}

export async function generateQRCodeSVG(
  options: QRGenerateOptions
): Promise<string> {
  const qrCode = createQRCode(options, 'svg');

  const blob = await qrCode.getRawData('svg');

  if (!blob) {
    throw new Error(
      'Unable to generate QR code SVG.'
    );
  }

  return asBlob(blob).text();
}

export async function generateQRCodeBuffer(
  options: QRGenerateOptions,
  type: 'png' | 'jpeg' | 'svg' = 'png'
): Promise<Uint8Array> {
  const qrCode = createQRCode(
    options,
    type === 'svg' ? 'svg' : 'canvas'
  );

  const blob = await qrCode.getRawData(type);

  if (!blob) {
    throw new Error(
      'Unable to generate QR code file.'
    );
  }

  return new Uint8Array(
    await asBlob(blob).arrayBuffer()
  );
}

export function validateQRContent(
  type: QRType,
  content: QRContent
): string[] {
  const errors: string[] = [];
  const data = content as Record<string, any>;

  switch (type) {
    case 'url': {
      const value = clean(data.url);

      if (!value) {
        errors.push('Website URL is required.');
      } else {
        try {
          new URL(value);
        } catch {
          errors.push(
            'Please enter a valid website URL.'
          );
        }
      }

      break;
    }

    case 'text':
      if (!clean(data.text)) {
        errors.push('Text content is required.');
      }
      break;

    case 'email': {
      const email = clean(data.email);

      if (!email) {
        errors.push('Email address is required.');
      } else if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ) {
        errors.push(
          'Please enter a valid email address.'
        );
      }

      break;
    }

    case 'phone':
    case 'sms':
    case 'whatsapp':
      if (!clean(data.phone)) {
        errors.push('Phone number is required.');
      }
      break;

    case 'wifi':
      if (!clean(data.ssid)) {
        errors.push(
          'Wi-Fi network name is required.'
        );
      }
      break;

    case 'vcard':
      if (
        !clean(data.firstName) &&
        !clean(data.lastName)
      ) {
        errors.push(
          'Please enter a first or last name.'
        );
      }
      break;

    case 'location':
      if (!clean(data.latitude ?? data.lat)) {
        errors.push('Latitude is required.');
      }

      if (!clean(data.longitude ?? data.lng)) {
        errors.push('Longitude is required.');
      }
      break;

    case 'social':
      if (!clean(data.url)) {
        errors.push(
          'Social profile URL is required.'
        );
      }
      break;

    case 'app':
      if (
        !clean(data.iosUrl) &&
        !clean(data.androidUrl) &&
        !clean(data.fallbackUrl)
      ) {
        errors.push(
          'At least one app destination is required.'
        );
      }
      break;

    case 'multi-link':
      if (!clean(data.title)) {
        errors.push('Page title is required.');
      }

      if (
        !data.links?.some(
          (link: any) => clean(link.url)
        )
      ) {
        errors.push('Add at least one valid link.');
      }

      break;

    case 'dynamic':
      if (!clean(data.destination)) {
        errors.push(
          'Destination URL is required.'
        );
      }
      break;

    case 'event':
      if (!clean(data.title)) {
        errors.push('Event title is required.');
      }

      if (!clean(data.startDate)) {
        errors.push(
          'Event start date is required.'
        );
      }
      break;

    case 'coupon':
      if (!clean(data.title)) {
        errors.push('Coupon title is required.');
      }
      break;

    case 'upi':
      if (!clean(data.upiId)) {
        errors.push('UPI ID is required.');
      }
      break;

    case 'business':
      if (!clean(data.name)) {
        errors.push('Business name is required.');
      }
      break;

    default:
      break;
  }

  return errors;
}

export function getQRText(
  type: QRType,
  content: QRContent
): string {
  return contentToString(type, content);
}
