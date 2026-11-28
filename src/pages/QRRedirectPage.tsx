
import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useParams } from 'react-router-dom';

function detectDevice(): string {
  const ua = navigator.userAgent.toLowerCase();

  if (/ipad|tablet/.test(ua)) return 'Tablet';
  if (/mobile|iphone|android/.test(ua)) return 'Mobile';

  return 'Desktop';
}

function detectBrowser(): string {
  const ua = navigator.userAgent;

  if (/edg\//i.test(ua)) return 'Edge';
  if (/opr\//i.test(ua)) return 'Opera';
  if (/chrome|crios/i.test(ua)) return 'Chrome';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/safari/i.test(ua)) return 'Safari';

  return 'Other';
}

export function QRRedirectPage() {
  const { id } = useParams<{ id: string }>();
  const [error, setError] = useState('');

  const requestRef = useRef<{
    id: string;
    promise: Promise<string | null>;
  } | null>(null);

  const redirectedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    redirectedRef.current = false;
    setError('');

    if (!id) {
      setError('Invalid QR code link.');
      return;
    }

    if (!requestRef.current || requestRef.current.id !== id) {
      const promise = (async (): Promise<string | null> => {
        const response = await fetch('/api/scan', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            id,
            device: detectDevice(),
            browser: detectBrowser(),
            user_agent: navigator.userAgent,
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || 'Unable to process this QR code.'
          );
        }

        return typeof result.destination === 'string'
          ? result.destination.trim()
          : null;
      })();

      requestRef.current = {
        id,
        promise,
      };
    }

    requestRef.current.promise
      .then((destination) => {
        if (cancelled || redirectedRef.current) return;

        if (!destination) {
          setError(
            'This QR code has no valid redirect destination.'
          );
          return;
        }

        let destinationUrl: URL;

        try {
          destinationUrl = new URL(destination);
        } catch {
          setError('The QR code destination URL is invalid.');
          return;
        }

        if (
          destinationUrl.protocol !== 'http:' &&
          destinationUrl.protocol !== 'https:'
        ) {
          setError('This QR code has an unsupported destination.');
          return;
        }

        redirectedRef.current = true;
        window.location.replace(destinationUrl.href);
      })
      .catch((err: unknown) => {
        if (cancelled) return;

        console.error('QR scan failed:', err);

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to process this QR code.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-semibold">
            QR code unavailable
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            {error}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="flex items-center gap-3 text-gray-600">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span>Processing QR code…</span>
      </div>
    </main>
  );
}

export default QRRedirectPage;
