
import React from 'react';
import type { QRDesign } from '../lib/qrTypes';
import { DEFAULT_QR_DESIGN } from '../lib/qrTypes';

interface QRDesignerProps {
  design?: QRDesign;
  value?: QRDesign;
  onChange?: (design: QRDesign) => void;
  onDesignChange?: (design: QRDesign) => void;
  disabled?: boolean;
}

const patterns: QRDesign['pattern'][] = [
  'square',
  'dots',
  'rounded',
  'classy',
  'classy-rounded',
  'extra-rounded',
];

const eyeStyles: QRDesign['eyeStyle'][] = [
  'square',
  'rounded',
  'dot',
];

const corrections: QRDesign['errorCorrection'][] = [
  'L',
  'M',
  'Q',
  'H',
];

export function QRDesigner({
  design,
  value,
  onChange,
  onDesignChange,
  disabled = false,
}: QRDesignerProps) {
  const current = design ?? value ?? DEFAULT_QR_DESIGN;
  const update = onChange ?? onDesignChange;

  function change<K extends keyof QRDesign>(
    key: K,
    nextValue: QRDesign[K]
  ) {
    update?.({
      ...DEFAULT_QR_DESIGN,
      ...current,
      [key]: nextValue,
    });
  }

  function handleLogo(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      event.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      window.alert('Logo image must be smaller than 2 MB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result ?? '');

      if (result) {
        update?.({
          ...DEFAULT_QR_DESIGN,
          ...current,
          logo: result,
          logoUrl: result,
        });
      }
    };

    reader.readAsDataURL(file);
    event.target.value = '';
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white';

  const labelClass =
    'mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300';

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Colors
        </h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Foreground</label>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 p-2 dark:border-slate-700">
              <input
                type="color"
                value={current.foregroundColor}
                disabled={disabled}
                onChange={(e) =>
                  change('foregroundColor', e.target.value)
                }
                className="h-8 w-9 cursor-pointer rounded"
              />
              <span className="text-xs text-slate-500">
                {current.foregroundColor}
              </span>
            </div>
          </div>

          <div>
            <label className={labelClass}>Background</label>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 p-2 dark:border-slate-700">
              <input
                type="color"
                value={current.backgroundColor}
                disabled={disabled || current.transparentBackground}
                onChange={(e) =>
                  change('backgroundColor', e.target.value)
                }
                className="h-8 w-9 cursor-pointer rounded"
              />
              <span className="text-xs text-slate-500">
                {current.backgroundColor}
              </span>
            </div>
          </div>
        </div>

        <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={Boolean(current.transparentBackground)}
            disabled={disabled}
            onChange={(e) =>
              change('transparentBackground', e.target.checked)
            }
            className="h-4 w-4 accent-indigo-600"
          />
          Transparent background
        </label>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          QR Pattern
        </h3>

        <div className="grid grid-cols-3 gap-2">
          {patterns.map((pattern) => (
            <button
              key={pattern}
              type="button"
              disabled={disabled}
              onClick={() => change('pattern', pattern)}
              className={`rounded-xl border px-3 py-3 text-xs font-semibold capitalize transition ${
                current.pattern === pattern
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                  : 'border-slate-200 text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {pattern.replace(/-/g, ' ')}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Eye Style
        </h3>

        <div className="grid grid-cols-3 gap-2">
          {eyeStyles.map((style) => (
            <button
              key={style}
              type="button"
              disabled={disabled}
              onClick={() => change('eyeStyle', style)}
              className={`rounded-xl border px-3 py-3 text-xs font-semibold capitalize transition ${
                current.eyeStyle === style
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'
                  : 'border-slate-200 text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {style}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Gradient
          </h3>

          <input
            type="checkbox"
            checked={Boolean(
              current.gradientEnabled ?? current.gradient
            )}
            disabled={disabled}
            onChange={(e) => {
              const enabled = e.target.checked;

              update?.({
                ...DEFAULT_QR_DESIGN,
                ...current,
                gradient: enabled,
                gradientEnabled: enabled,
              });
            }}
            className="h-4 w-4 accent-indigo-600"
          />
        </div>

        {(current.gradientEnabled ?? current.gradient) && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Start color</label>
              <input
                type="color"
                value={current.gradientStart ?? current.foregroundColor}
                disabled={disabled}
                onChange={(e) =>
                  change('gradientStart', e.target.value)
                }
                className="h-10 w-full cursor-pointer rounded-lg"
              />
            </div>

            <div>
              <label className={labelClass}>End color</label>
              <input
                type="color"
                value={
                  current.gradientEnd ??
                  current.gradientColor ??
                  '#4f46e5'
                }
                disabled={disabled}
                onChange={(e) => {
                  update?.({
                    ...DEFAULT_QR_DESIGN,
                    ...current,
                    gradientEnd: e.target.value,
                    gradientColor: e.target.value,
                  });
                }}
                className="h-10 w-full cursor-pointer rounded-lg"
              />
            </div>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Logo
        </h3>

        <label className="block cursor-pointer rounded-xl border border-dashed border-slate-300 p-4 text-center transition hover:border-indigo-500 dark:border-slate-700">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Upload logo
          </span>
          <span className="mt-1 block text-xs text-slate-400">
            PNG, JPG or SVG · Maximum 2 MB
          </span>
          <input
            type="file"
            accept="image/*"
            disabled={disabled}
            onChange={handleLogo}
            className="hidden"
          />
        </label>

        {(current.logoUrl || current.logo) && (
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <img
              src={current.logoUrl ?? current.logo}
              alt="QR logo"
              className="h-12 w-12 rounded-lg object-contain"
            />
            <span className="min-w-0 flex-1 truncate text-xs text-slate-500">
              Logo added
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                update?.({
                  ...DEFAULT_QR_DESIGN,
                  ...current,
                  logo: undefined,
                  logoUrl: undefined,
                });
              }}
              className="text-xs font-semibold text-rose-600"
            >
              Remove
            </button>
          </div>
        )}

        <div>
          <label className={labelClass}>Logo size (%)</label>
          <input
            type="range"
            min="10"
            max="40"
            value={current.logoSize ?? 22}
            disabled={disabled}
            onChange={(e) =>
              change('logoSize', Number(e.target.value))
            }
            className="w-full accent-indigo-600"
          />
          <p className="text-right text-xs text-slate-400">
            {current.logoSize ?? 22}%
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          QR Settings
        </h3>

        <div>
          <label className={labelClass}>QR Size</label>
          <select
            value={current.size}
            disabled={disabled}
            onChange={(e) =>
              change('size', Number(e.target.value))
            }
            className={inputClass}
          >
            <option value={256}>256 × 256</option>
            <option value={384}>384 × 384</option>
            <option value={512}>512 × 512</option>
            <option value={768}>768 × 768</option>
            <option value={1024}>1024 × 1024</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>Error Correction</label>
          <select
            value={current.errorCorrection}
            disabled={disabled}
            onChange={(e) =>
              change(
                'errorCorrection',
                e.target.value as QRDesign['errorCorrection']
              )
            }
            className={inputClass}
          >
            {corrections.map((level) => (
              <option key={level} value={level}>
                {level} - {
                  {
                    L: 'Low',
                    M: 'Medium',
                    Q: 'Quartile',
                    H: 'High',
                  }[level]
                }
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>Quiet Zone / Margin</label>
          <input
            type="range"
            min="0"
            max="20"
            value={current.quietZone ?? current.margin}
            disabled={disabled}
            onChange={(e) => {
              const margin = Number(e.target.value);

              update?.({
                ...DEFAULT_QR_DESIGN,
                ...current,
                margin,
                quietZone: margin,
              });
            }}
            className="w-full accent-indigo-600"
          />
          <p className="text-right text-xs text-slate-400">
            {current.quietZone ?? current.margin}
          </p>
        </div>
      </section>
    </div>
  );
}

export default QRDesigner;
