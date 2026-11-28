import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Clock3,
  ExternalLink,
  Eye,
  Plus,
  QrCode,
  ScanLine,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { DashboardLayout } from '../components/DashboardLayout';
import { EmptyState } from '../components/EmptyState';
import { supabase } from '../lib/supabase';

interface ScanRecord {
  qr_id: string;
  scanned_at: string;
  user_agent: string | null;
}

export function DashboardPage() {
  const [totalQRs, setTotalQRs] = useState(0);
  const [totalScans, setTotalScans] = useState(0);
  const [uniqueDevices, setUniqueDevices] = useState(0);
  const [dailyScans, setDailyScans] = useState<number[]>([]);
  const [peakTime, setPeakTime] = useState('No scan data yet');
  const [topDestination, setTopDestination] = useState('No scan data yet');
  const [mostScannedName, setMostScannedName] = useState('No scans yet');
  const [mostScannedCount, setMostScannedCount] = useState(0);
  const [growth, setGrowth] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setError('');

      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
          throw new Error('Please sign in to view your dashboard.');
        }

        const qrRows: {
          id: string;
          name: string;
          type: string;
          is_active: boolean;
          created_at: string;
          destination: string | null;
        }[] = [];

        const pageSize = 1000;
        let qrOffset = 0;

        while (true) {
          const { data, error: qrError } = await supabase
            .from('qr_codes')
            .select('id, name, type, is_active, created_at, destination')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .range(qrOffset, qrOffset + pageSize - 1);

          if (qrError) throw qrError;

          const page = data || [];
          qrRows.push(...page);

          if (page.length < pageSize) break;
          qrOffset += pageSize;
        }

        const qrIds = qrRows.map((qr) => qr.id);

        const scanRows: ScanRecord[] = [];
        let scanOffset = 0;

        if (qrIds.length > 0) {
          while (true) {
            const { data, error: scanError } = await supabase
              .from('qr_scans')
              .select('qr_id, scanned_at, user_agent')
              .in('qr_id', qrIds)
              .order('scanned_at', { ascending: false })
              .range(scanOffset, scanOffset + pageSize - 1);

            if (scanError) throw scanError;

            const page = (data || []) as ScanRecord[];
            scanRows.push(...page);

            if (page.length < pageSize) break;
            scanOffset += pageSize;
          }
        }

        const scanCounts = new Map<string, number>();

        scanRows.forEach((scan) => {
          scanCounts.set(
            scan.qr_id,
            (scanCounts.get(scan.qr_id) || 0) + 1
          );
        });

        const devices = new Set(
          scanRows
            .map((scan) => scan.user_agent)
            .filter((agent): agent is string => Boolean(agent))
        );

        const now = new Date();
        const daily: number[] = [];

        for (let index = 17; index >= 0; index--) {
          const day = new Date(now);
          day.setHours(0, 0, 0, 0);
          day.setDate(day.getDate() - index);

          const nextDay = new Date(day);
          nextDay.setDate(nextDay.getDate() + 1);

          const count = scanRows.filter((scan) => {
            const date = new Date(scan.scanned_at);
            return date >= day && date < nextDay;
          }).length;

          daily.push(count);
        }

        const hourCounts = new Array(24).fill(0);

        scanRows.forEach((scan) => {
          const hour = new Date(scan.scanned_at).getHours();
          hourCounts[hour]++;
        });

        const peakHourCount = Math.max(...hourCounts);
        const peakHour = hourCounts.indexOf(peakHourCount);

        const formatHour = (hour: number) => {
          const start = `${hour % 12 || 12}:00 ${hour < 12 ? 'AM' : 'PM'}`;
          const endHour = (hour + 1) % 24;
          const end = `${endHour % 12 || 12}:00 ${endHour < 12 ? 'AM' : 'PM'}`;
          return `${start} – ${end}`;
        };

        const qrById = new Map(qrRows.map((qr) => [qr.id, qr]));

        let mostScannedQRId = '';
        let highestScanCount = 0;

        scanCounts.forEach((count, qrId) => {
          if (count > highestScanCount) {
            highestScanCount = count;
            mostScannedQRId = qrId;
          }
        });

        const mostScannedQR = qrById.get(mostScannedQRId);

        const currentStart = new Date(now);
        currentStart.setDate(currentStart.getDate() - 30);

        const previousStart = new Date(now);
        previousStart.setDate(previousStart.getDate() - 60);

        const currentPeriod = scanRows.filter(
          (scan) => new Date(scan.scanned_at) >= currentStart
        ).length;

        const previousPeriod = scanRows.filter((scan) => {
          const date = new Date(scan.scanned_at);
          return date >= previousStart && date < currentStart;
        }).length;

        let growthValue: string | null = null;

        if (previousPeriod > 0) {
          const percentage =
            ((currentPeriod - previousPeriod) / previousPeriod) * 100;
          growthValue = `${percentage >= 0 ? '+' : ''}${percentage.toFixed(1)}%`;
        } else if (currentPeriod === 0) {
          growthValue = '0%';
        }

        if (!cancelled) {
          setTotalQRs(qrRows.length);
          setTotalScans(scanRows.length);
          setUniqueDevices(devices.size);
          setDailyScans(daily);
          setPeakTime(
            peakHourCount > 0 ? formatHour(peakHour) : 'No scan data yet'
          );
          setTopDestination(
            mostScannedQR?.destination || 'No scan data yet'
          );
          setMostScannedName(
            mostScannedQR?.name || 'No scans yet'
          );
          setMostScannedCount(highestScanCount);
          setGrowth(growthValue);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load dashboard data.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const hasData = totalQRs > 0;
  const maxDailyScan = Math.max(...dailyScans, 1);

  const topDestinationDisplay = (() => {
    if (!topDestination || topDestination === 'No scan data yet') {
      return topDestination;
    }

    try {
      return new URL(topDestination).hostname;
    } catch {
      return topDestination;
    }
  })();

  const dateLabels = dailyScans.map((_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (17 - index));
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  });

  return (
    <DashboardLayout>
      <div className="space-y-7">
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Overview
            </p>

            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950 dark:text-white sm:text-3xl">
              Your QR workspace
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
              Create, manage and measure every QR campaign from one
              place.
            </p>
          </div>

          <Link
            to="/create"
            className="inline-flex w-fit items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700"
          >
            <Plus size={17} />
            Create QR code
          </Link>
        </section>

        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        {!loading && !error && !hasData ? (
          <EmptyState
            title="Create your first QR code"
            description="Build a beautiful QR code for a website, Wi-Fi network, contact card, event, payment, social profile and more."
            actionLabel="Create QR code"
            onAction={() => {
              window.location.href = '/create';
            }}
          />
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                icon={QrCode}
                label="Total QR codes"
                value={loading ? '...' : totalQRs.toLocaleString()}
                change="All time"
              />

              <StatCard
                icon={ScanLine}
                label="Total scans"
                value={loading ? '...' : totalScans.toLocaleString()}
                change="All time"
              />

              <StatCard
                icon={Users}
                label="Unique devices"
                value={loading ? '...' : uniqueDevices.toLocaleString()}
                change="Recorded devices"
              />

              <StatCard
                icon={TrendingUp}
                label="Avg. scans per QR"
                value={
                  loading
                    ? '...'
                    : totalQRs > 0
                      ? (totalScans / totalQRs).toFixed(1)
                      : '0'
                }
                change="All time"
              />
            </section>

            <section className="grid gap-5 xl:grid-cols-[1.4fr_0.6fr]">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-slate-950 dark:text-white">
                        Scan activity
                      </h2>

                      <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        Last 18 days
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Actual QR scans across your codes
                    </p>
                  </div>

                  <Link
                    to="/analytics"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                  >
                    View analytics
                    <ArrowRight size={14} />
                  </Link>
                </div>

                <div className="mt-8 flex h-64 items-end gap-2">
                  {dailyScans.map((count, index) => (
                    <div
                      key={index}
                      className="group relative flex h-full flex-1 items-end"
                    >
                      <div
                        className="w-full rounded-t-lg bg-indigo-500/80 transition group-hover:bg-indigo-600"
                        style={{
                          height:
                            count === 0
                              ? '0%'
                              : `${Math.max((count / maxDailyScan) * 100, 3)}%`,
                        }}
                      />

                      <div className="pointer-events-none absolute bottom-full left-1/2 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-950 px-2 py-1 text-[10px] font-semibold text-white shadow-xl group-hover:block">
                        {count.toLocaleString()} scans
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex justify-between text-[10px] font-medium text-slate-400">
                  <span>{dateLabels[0] || ''}</span>
                  <span>{dateLabels[4] || ''}</span>
                  <span>{dateLabels[8] || ''}</span>
                  <span>{dateLabels[13] || ''}</span>
                  <span>{dateLabels[17] || ''}</span>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-950 dark:text-white">
                      Quick insights
                    </h2>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Calculated from recorded scans
                    </p>
                  </div>

                  <Activity
                    size={19}
                    className="text-indigo-500"
                  />
                </div>

                <div className="mt-6 space-y-5">
                  <InsightRow
                    icon={Eye}
                    label="Most scanned"
                    value={mostScannedName}
                    detail={
                      mostScannedCount > 0
                        ? `${mostScannedCount.toLocaleString()} scans`
                        : 'No recorded scans'
                    }
                  />

                  <InsightRow
                    icon={Clock3}
                    label="Peak time"
                    value={peakTime}
                    detail="Based on recorded scan times"
                  />

                  <InsightRow
                    icon={ExternalLink}
                    label="Top destination"
                    value={topDestinationDisplay}
                    detail="Destination of your most scanned QR code"
                  />

                  <InsightRow
                    icon={BarChart3}
                    label="Growth"
                    value={growth ?? 'Not enough data'}
                    detail="Compared with previous 30 days"
                  />
                </div>

                <Link
                  to="/analytics"
                  className="mt-7 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Explore full analytics
                  <ArrowRight size={14} />
                </Link>
              </div>
            </section>

            <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-700 p-6 text-white shadow-xl shadow-indigo-600/10 sm:p-8">
              <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-200">
                    Build something new
                  </p>

                  <h2 className="mt-2 text-2xl font-black tracking-tight">
                    Turn any destination into a polished QR experience.
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-indigo-100">
                    Choose from URLs, contact cards, Wi-Fi, payments,
                    social profiles, events, coupons, multi-links and
                    more.
                  </p>
                </div>

                <Link
                  to="/create"
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 transition hover:bg-indigo-50"
                >
                  <Plus size={17} />
                  Create QR code
                </Link>
              </div>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  change,
}: {
  icon: typeof QrCode;
  label: string;
  value: string;
  change: string;
}) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
          <Icon size={19} />
        </div>

        <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          {change}
        </span>
      </div>

      <p className="mt-5 text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </p>

      <p className="mt-1 text-2xl font-black tracking-tight text-slate-950 dark:text-white">
        {value}
      </p>
    </div>
  );
}

function InsightRow({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Eye;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        <Icon size={16} />
      </div>

      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>

        <p className="mt-0.5 truncate text-sm font-bold text-slate-900 dark:text-white">
          {value}
        </p>

        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {detail}
        </p>
      </div>
    </div>
  );
}