import { FormEvent, useMemo, useState } from 'react';
import { RefreshCw, Sliders } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import type { AlertStatus } from '../../types';
import EmptyState from '../../components/ui/EmptyState';

export default function AlertsPage() {
  const {
    activeBrand,
    alerts,
    campaigns,
    editBrand,
    acknowledgeAlert,
    resolveAlert,
    runIssueScan,
  } = useWorkspace();

  const [statusFilter, setStatusFilter] = useState<'all' | AlertStatus>('all');
  const [showThresholds, setShowThresholds] = useState(false);
  const [zeroConvSpend, setZeroConvSpend] = useState(
    String(activeBrand?.zeroConvSpendThreshold ?? 5000),
  );
  const [lowCtr, setLowCtr] = useState(String(activeBrand?.lowConvCtrThreshold ?? 1.0));
  const [targetCpa, setTargetCpa] = useState(String(activeBrand?.targetCpa ?? 500));
  const [targetRoas, setTargetRoas] = useState(String(activeBrand?.targetRoas ?? 3.0));
  const [scanning, setScanning] = useState(false);
  const [savingThresholds, setSavingThresholds] = useState(false);

  const visibleAlerts = useMemo(() => {
    if (statusFilter === 'all') return alerts;
    return alerts.filter((a) => a.status === statusFilter);
  }, [alerts, statusFilter]);

  const handleScan = async () => {
    setScanning(true);
    try {
      await runIssueScan();
    } finally {
      setScanning(false);
    }
  };

  const handleSaveThresholds = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeBrand) return;
    setSavingThresholds(true);
    try {
      await editBrand(activeBrand.id, {
        zeroConvSpendThreshold: Math.max(0, Number(zeroConvSpend) || 0),
        lowConvCtrThreshold: Math.max(0, Number(lowCtr) || 0),
        targetCpa: Math.max(0, Number(targetCpa) || 0),
        targetRoas: Math.max(0, Number(targetRoas) || 0),
      });
      setShowThresholds(false);
    } finally {
      setSavingThresholds(false);
    }
  };

  if (!activeBrand) {
    return (
      <EmptyState
        title="Brand Profile Required"
        description="Configure a brand profile to evaluate campaign alert thresholds."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">Issues & Alerts</h1>
          <p className="text-sm text-[#A5B0A8] mt-1">
            Transparent rule-based diagnostics evaluated against {activeBrand.businessName}{' '}
            thresholds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setZeroConvSpend(String(activeBrand.zeroConvSpendThreshold ?? 5000));
              setLowCtr(String(activeBrand.lowConvCtrThreshold ?? 1.0));
              setTargetCpa(String(activeBrand.targetCpa));
              setTargetRoas(String(activeBrand.targetRoas));
              setShowThresholds((v) => !v);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-[#2A3F33] hover:bg-[#1E3027] rounded-lg text-[#F2F3EF]"
          >
            <Sliders className="w-3.5 h-3.5 text-[#D5B77A]" />
            Configure Thresholds
          </button>

          <button
            type="button"
            disabled={scanning || campaigns.length === 0}
            onClick={handleScan}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-50 text-white rounded-lg"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
            Run Threshold Scan
          </button>
        </div>
      </div>

      {showThresholds && (
        <form
          onSubmit={handleSaveThresholds}
          className="bg-[#17231D] border border-[#2A3F33] rounded-xl p-6 space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#F2F3EF]">Detection Thresholds</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">
                Zero-Conv Spend Limit
              </label>
              <input
                type="number"
                min={0}
                required
                value={zeroConvSpend}
                onChange={(e) => setZeroConvSpend(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">
                Min Healthy CTR (%)
              </label>
              <input
                type="number"
                min={0}
                step="0.1"
                required
                value={lowCtr}
                onChange={(e) => setLowCtr(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Target CPA</label>
              <input
                type="number"
                min={0}
                required
                value={targetCpa}
                onChange={(e) => setTargetCpa(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Target ROAS (x)</label>
              <input
                type="number"
                min={0}
                step="0.1"
                required
                value={targetRoas}
                onChange={(e) => setTargetRoas(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowThresholds(false)}
              className="px-3.5 py-2 text-xs border border-[#2A3F33] rounded-lg text-[#A5B0A8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingThresholds}
              className="px-4 py-2 text-xs font-semibold bg-[#16A34A] text-white rounded-lg"
            >
              {savingThresholds ? 'Saving...' : 'Save Thresholds'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex items-center gap-1 p-1 bg-[#17231D] border border-[#24362C] rounded-lg w-fit">
        {(['all', 'open', 'acknowledged', 'resolved'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
              statusFilter === status
                ? 'bg-[#1E3027] text-[#F2F3EF]'
                : 'text-[#A5B0A8] hover:text-[#F2F3EF]'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {visibleAlerts.length === 0 ? (
        <EmptyState
          title="No Alerts in Current View"
          description={
            campaigns.length === 0
              ? 'Upload or create campaign records first, then run a threshold scan.'
              : 'Run a threshold scan to evaluate campaigns against your latest brand KPI targets.'
          }
          actionLabel={campaigns.length > 0 ? 'Run Threshold Scan' : undefined}
          onAction={campaigns.length > 0 ? handleScan : undefined}
        />
      ) : (
        <div className="space-y-4">
          {visibleAlerts.map((alert) => (
            <div
              key={alert.id}
              className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`font-mono uppercase font-semibold ${
                        alert.severity === 'critical'
                          ? 'text-rose-400'
                          : alert.severity === 'warning'
                            ? 'text-amber-400'
                            : 'text-[#10B981]'
                      }`}
                    >
                      {alert.severity}
                    </span>
                    <span className="text-[#A5B0A8]">·</span>
                    <span className="text-[#D5B77A]">{alert.ruleName}</span>
                    <span className="text-[#A5B0A8]">·</span>
                    <span className="text-[#A5B0A8] capitalize">Status: {alert.status}</span>
                  </div>
                  <h2 className="mt-1.5 text-base font-semibold text-[#F2F3EF]">
                    {alert.campaignName}
                  </h2>
                </div>

                {alert.status !== 'resolved' && (
                  <div className="flex items-center gap-2">
                    {alert.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => acknowledgeAlert(alert.id)}
                        className="px-3 py-1.5 text-xs font-medium border border-[#2A3F33] hover:bg-[#1E3027] rounded-lg text-[#F2F3EF]"
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => resolveAlert(alert.id)}
                      className="px-3 py-1.5 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] rounded-lg text-white"
                    >
                      Mark Resolved
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg bg-[#101713] border border-[#24362C] text-xs">
                <div>
                  <p className="text-[#A5B0A8]">Configured Threshold</p>
                  <p className="mt-0.5 font-mono text-[#F2F3EF]">{alert.thresholdValue}</p>
                </div>
                <div>
                  <p className="text-[#A5B0A8]">Observed Value</p>
                  <p className="mt-0.5 font-mono text-rose-300">{alert.observedValue}</p>
                </div>
              </div>

              <p className="text-xs text-[#A5B0A8] leading-relaxed">{alert.explanation}</p>
              <p className="text-xs text-[#F2F3EF]">
                <strong className="text-[#D5B77A]">Suggested Next Action:</strong>{' '}
                {alert.suggestedAction}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
