
import { useEffect, useMemo, useState } from 'react';
import type { QRContent, QRDesign, QRType } from '../lib/qrTypes';
import { DEFAULT_QR_DESIGN } from '../lib/qrTypes';
import { generateQRCodeDataURL, getQRText } from '../lib/qrEngine';

interface QRDisplayProps {
  type: QRType;
  content: QRContent;
  design?: Partial<QRDesign>;
  size?: number;
  showActions?: boolean;
  showSafetyWarning?: boolean;
  qrId?: string;
  isDynamic?: boolean;
  className?: string;
  onGenerated?: (dataUrl: string) => void;
}

export function QRDisplay({
  type,
  content,
  design,
  size,
  showActions = true,
  showSafetyWarning = false,
  qrId,
  isDynamic = false,
  className = '',
  onGenerated,
}: QRDisplayProps) {
  const [dataUrl, setDataUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const resolvedDesign: QRDesign = useMemo(
    () => ({
      ...DEFAULT_QR_DESIGN,
      ...design,
      ...(size ? { size } : {}),
    }),
    [design, size],
  );

  const qrToGenerate = useMemo(() => {
    if (isDynamic && qrId) {
      const trackingUrl = `https://project-one-ochre-15.vercel.app/r/${qrId}`;

      return {
        type: 'url' as QRType,
        content: { url: trackingUrl } as QRContent,
      };
    }

    return { type, content };
  }, [type, content, qrId, isDynamic]);

  useEffect(() => {
    let cancelled = false;

    async function generate() {
      setLoading(true);
      setError('');
      setDataUrl('');

      try {
        const result = await generateQRCodeDataURL({
          type: qrToGenerate.type,
          content: qrToGenerate.content,
          design: resolvedDesign,
        });

        if (!result || !result.startsWith('data:image/')) {
          throw new Error('QR image was not generated correctly.');
        }

        if (!cancelled) {
          setDataUrl(result);
          onGenerated?.(result);
        }
      } catch (err) {
        if (!cancelled) {
          setDataUrl('');
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to generate QR code.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void generate();

    return () => {
      cancelled = true;
    };
  }, [qrToGenerate, resolvedDesign, onGenerated]);

  function downloadQR() {
    if (!dataUrl) return;

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'qr-code.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function copyQRText() {
    try {
      const text = getQRText(qrToGenerate.type, qrToGenerate.content);

      if (!text) {
        throw new Error('QR content is empty.');
      }

      await navigator.clipboard.writeText(text);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to copy QR content.',
      );
    }
  }

  return (
    <div
      className={`flex flex-col items-center ${className}`}
      data-qr-id={qrId}
    >
      <div
        className="flex items-center justify-center overflow-hidden rounded-xl"
        style={{
          width: size ?? resolvedDesign.size,
          height: size ?? resolvedDesign.size,
          backgroundColor: resolvedDesign.transparentBackground
            ? 'transparent'
            : resolvedDesign.backgroundColor,
        }}
      >
        {loading ? (
          <div className="flex flex-col items-center gap-3 text-slate-400">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
            <span className="text-xs">Generating QR...</span>
          </div>
        ) : error ? (
          <div className="px-5 text-center text-xs text-rose-600">
            {error}
          </div>
        ) : dataUrl ? (
          <img
            src={dataUrl}
            alt="Generated QR code"
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="text-xs text-slate-400">
            QR code unavailable
          </span>
        )}
      </div>

      {showSafetyWarning && (
        <p className="mt-2 max-w-xs text-center text-xs text-amber-600">
          Before sharing, scan and verify that this QR code opens the
          intended destination.
        </p>
      )}

      {showActions && dataUrl && !loading && !error && (
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={downloadQR}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Download PNG
          </button>

          <button
            type="button"
            onClick={copyQRText}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Copy content
          </button>
        </div>
      )}
    </div>
  );
}

export default QRDisplay;
