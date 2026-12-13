import { useMemo, useState } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import type { RecommendationStatus } from '../../types';
import EmptyState from '../../components/ui/EmptyState';

export default function RecommendationsPage() {
  const {
    activeBrand,
    campaigns,
    recommendations,
    reviewRecommendation,
    generateRecommendationsFromData,
  } = useWorkspace();

  const [statusFilter, setStatusFilter] = useState<'all' | RecommendationStatus>('all');
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [generating, setGenerating] = useState(false);

  const visibleRecs = useMemo(() => {
    const priorityRank = { high: 0, medium: 1, low: 2 };
    const filtered =
      statusFilter === 'all'
        ? recommendations
        : recommendations.filter((r) => r.status === statusFilter);
    return [...filtered].sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
  }, [recommendations, statusFilter]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await generateRecommendationsFromData();
    } finally {
      setGenerating(false);
    }
  };

  if (!activeBrand) {
    return (
      <EmptyState
        title="Brand Profile Required"
        description="Select a brand profile to inspect campaign recommendations."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">
            Recommendation Engine
          </h1>
          <p className="text-sm text-[#A5B0A8] mt-1">
            Prioritised analytical guidance for {activeBrand.businessName} with mandatory human
            approval.
          </p>
        </div>

        <button
          type="button"
          disabled={generating || campaigns.length === 0}
          onClick={handleGenerate}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-50 text-white rounded-lg"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
          Analyze Campaign Data
        </button>
      </div>

      {/* Mandatory Human Review Notice */}
      <div className="bg-[#17231D] border border-[#D5B77A]/40 rounded-xl p-4 flex items-start gap-3 text-xs">
        <ShieldAlert className="w-4 h-4 text-[#D5B77A] shrink-0 mt-0.5" />
        <p className="text-[#A5B0A8] leading-relaxed">
          <strong className="text-[#F2F3EF]">Human-in-the-Loop Governance:</strong>{' '}
          Recommendations never modify live advertising accounts automatically. All impact
          figures are estimates based on observed brand data and require explicit user review.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#17231D] border border-[#24362C] rounded-lg w-fit">
        {(['all', 'pending', 'saved', 'reviewed', 'accepted', 'rejected'] as const).map(
          (status) => (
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
          ),
        )}
      </div>

      {visibleRecs.length === 0 ? (
        <EmptyState
          title={
            campaigns.length === 0
              ? 'Insufficient Campaign Data'
              : 'No Recommendations in Selected Filter'
          }
          description={
            campaigns.length === 0
              ? 'ADSMART AI never fabricates insights without real campaign records. Upload or add campaigns first.'
              : 'Click "Analyze Campaign Data" to evaluate your current campaigns against brand targets.'
          }
          actionLabel={campaigns.length > 0 ? 'Analyze Campaign Data' : undefined}
          onAction={campaigns.length > 0 ? handleGenerate : undefined}
        />
      ) : (
        <div className="space-y-4">
          {visibleRecs.map((rec) => {
            const isTerminal = rec.status === 'accepted' || rec.status === 'rejected';
            const noteVal = notesMap[rec.id] ?? rec.decisionNotes ?? '';
            return (
              <div
                key={rec.id}
                className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`font-mono uppercase font-semibold ${
                          rec.priority === 'high'
                            ? 'text-rose-400'
                            : rec.priority === 'medium'
                              ? 'text-[#D5B77A]'
                              : 'text-[#10B981]'
                        }`}
                      >
                        {rec.priority} priority
                      </span>
                      <span className="text-[#A5B0A8]">·</span>
                      <span className="text-[#A5B0A8]">
                        Data Confidence: {rec.confidence}
                      </span>
                      <span className="text-[#A5B0A8]">·</span>
                      <span className="capitalize text-[#F2F3EF]">Status: {rec.status}</span>
                    </div>
                    <h2 className="mt-1.5 text-base font-semibold text-[#F2F3EF]">
                      {rec.campaignName}
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-lg bg-[#101713] border border-[#24362C] space-y-2">
                    <p className="text-[#D5B77A] font-medium">Issue Identified</p>
                    <p className="text-[#F2F3EF] leading-relaxed">{rec.issueIdentified}</p>
                    <p className="text-[#A5B0A8] pt-1">
                      <strong className="text-[#F2F3EF]">Evidence:</strong> {rec.evidence}
                    </p>
                  </div>

                  <div className="p-4 rounded-lg bg-[#101713] border border-[#24362C] space-y-2">
                    <p className="text-[#10B981] font-medium">Suggested Action</p>
                    <p className="text-[#F2F3EF] leading-relaxed">{rec.suggestedAction}</p>
                    <p className="text-[#A5B0A8] pt-1">
                      <strong className="text-[#F2F3EF]">Expected Impact (Estimate):</strong>{' '}
                      {rec.estimatedImpact}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-[#A5B0A8] leading-relaxed">{rec.explanation}</p>

                {isTerminal ? (
                  <div className="pt-3 border-t border-[#24362C] text-xs text-[#A5B0A8]">
                    Decision locked as <strong className="text-[#F2F3EF] uppercase">{rec.status}</strong>
                    {rec.decisionNotes ? ` — Notes: "${rec.decisionNotes}"` : '.'}
                  </div>
                ) : (
                  <div className="pt-3 border-t border-[#24362C] space-y-3">
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) =>
                        setNotesMap((prev) => ({ ...prev, [rec.id]: e.target.value }))
                      }
                      placeholder="Optional decision notes for audit trail..."
                      className="w-full px-3 py-2 text-xs bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] placeholder-[#6F7B73]"
                    />
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => reviewRecommendation(rec.id, 'accepted', noteVal)}
                        className="px-3.5 py-1.5 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewRecommendation(rec.id, 'rejected', noteVal)}
                        className="px-3.5 py-1.5 text-xs font-medium border border-rose-800/70 hover:bg-rose-950/40 text-rose-300 rounded-lg"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewRecommendation(rec.id, 'saved', noteVal)}
                        className="px-3.5 py-1.5 text-xs font-medium border border-[#2A3F33] hover:bg-[#1E3027] text-[#F2F3EF] rounded-lg"
                      >
                        Save for Later
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewRecommendation(rec.id, 'reviewed', noteVal)}
                        className="px-3.5 py-1.5 text-xs font-medium border border-[#2A3F33] hover:bg-[#1E3027] text-[#D5B77A] rounded-lg"
                      >
                        Mark as Reviewed
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
