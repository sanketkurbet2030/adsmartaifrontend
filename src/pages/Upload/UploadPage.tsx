import { DragEvent, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, UploadCloud } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { uploadCampaignFileToStorage } from '../../firebase/storage';
import {
  ColumnMapping,
  REQUIRED_UPLOAD_FIELDS,
  downloadSampleCsvTemplate,
  guessColumnMapping,
  normalizePlatform,
  parseRawSpreadsheet,
  validateMappedRows,
  validateUploadFile,
} from '../../services/uploadService';
import { formatBytes } from '../../utils/formatters';
import type { ParsedUploadRow } from '../../types';
import EmptyState from '../../components/ui/EmptyState';

export default function UploadPage() {
  const { user, isDemoMode } = useAuth();
  const { activeBrand, uploads, importCampaignBatch, notify } = useWorkspace();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileType, setFileType] = useState<'csv' | 'xlsx'>('csv');
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, unknown>[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [validatedRows, setValidatedRows] = useState<ParsedUploadRow[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const handleFile = async (file: File) => {
    setFileError(null);
    const check = validateUploadFile(file);
    if (!check.valid || !check.fileType) {
      setFileError(check.error ?? 'Invalid file.');
      return;
    }

    try {
      const parsed = await parseRawSpreadsheet(file);
      if (parsed.rows.length === 0) {
        setFileError('The uploaded file contains 0 data rows.');
        return;
      }
      const guessed = guessColumnMapping(parsed.headers);
      const checked = validateMappedRows(parsed.rows, guessed);
      setSelectedFile(file);
      setFileType(check.fileType);
      setRawHeaders(parsed.headers);
      setRawRows(parsed.rows);
      setMapping(guessed);
      setValidatedRows(checked);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Unable to parse spreadsheet.');
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleMappingChange = (fieldKey: keyof ColumnMapping, headerName: string) => {
    if (!mapping) return;
    const next = { ...mapping, [fieldKey]: headerName };
    setMapping(next);
    setValidatedRows(validateMappedRows(rawRows, next));
  };

  const handleInlineEdit = (
    rowIndex: number,
    key: keyof Omit<ParsedUploadRow, 'rowIndex' | 'errors' | 'isValid'>,
    value: string,
  ) => {
    setValidatedRows((prev) =>
      prev.map((row) => {
        if (row.rowIndex !== rowIndex) return row;
        const updated = { ...row, [key]: value };
        const errors: string[] = [];
        const plat = normalizePlatform(String(updated.platform));
        if (!String(updated.platform).trim() || !plat) errors.push('Missing Platform');
        if (!String(updated.campaignName).trim()) errors.push('Missing Campaign Name');
        if (!String(updated.date).trim() || Number.isNaN(Date.parse(String(updated.date))))
          errors.push('Invalid Date');
        for (const numField of ['impressions', 'clicks', 'spend', 'conversions', 'revenue'] as const) {
          const n = Number(updated[numField]);
          if (updated[numField] === '' || !Number.isFinite(n) || n < 0) {
            errors.push(`Invalid ${numField}`);
          }
        }
        if (!String(updated.objective).trim()) errors.push('Missing Objective');
        return {
          ...updated,
          platform: plat ?? String(updated.platform),
          errors,
          isValid: errors.length === 0,
        };
      }),
    );
  };

  const validRows = useMemo(() => validatedRows.filter((r) => r.isValid), [validatedRows]);
  const invalidRows = useMemo(() => validatedRows.filter((r) => !r.isValid), [validatedRows]);

  const handleConfirmImport = async () => {
    if (!activeBrand || !selectedFile) return;
    if (invalidRows.length > 0) {
      notify('error', `Fix or review ${invalidRows.length} invalid row(s) before importing.`);
      return;
    }
    if (validRows.length === 0) {
      notify('error', 'No valid rows available to import.');
      return;
    }

    setImporting(true);
    try {
      let storagePath = `demo/${selectedFile.name}`;
      if (!isDemoMode && user) {
        const uploaded = await uploadCampaignFileToStorage(user.uid, activeBrand.id, selectedFile);
        storagePath = uploaded.storagePath;
      }

      await importCampaignBatch({
        brandId: activeBrand.id,
        fileName: selectedFile.name,
        fileType,
        fileSize: selectedFile.size,
        storagePath,
        rowCount: validatedRows.length,
        errorCount: invalidRows.length,
        rows: validRows.map((r) => ({
          brandId: activeBrand.id,
          platform: normalizePlatform(String(r.platform)) ?? 'Other',
          campaignName: String(r.campaignName).trim(),
          date: String(r.date).trim(),
          impressions: Number(r.impressions),
          clicks: Number(r.clicks),
          spend: Number(r.spend),
          conversions: Number(r.conversions),
          revenue: Number(r.revenue),
          objective: String(r.objective).trim(),
        })),
      });

      setSelectedFile(null);
      setRawHeaders([]);
      setRawRows([]);
      setMapping(null);
      setValidatedRows([]);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to import campaign records.');
    } finally {
      setImporting(false);
    }
  };

  if (!activeBrand) {
    return (
      <EmptyState
        title="Brand Profile Required"
        description="Select or create a brand profile before uploading campaign reports."
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">
            Campaign Data Upload
          </h1>
          <p className="text-sm text-[#A5B0A8] mt-1">
            Import CSV or XLSX ad exports for <strong className="text-[#F2F3EF]">{activeBrand.businessName}</strong> with strict validation.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadSampleCsvTemplate}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#2A3F33] hover:bg-[#1E3027] rounded-lg text-[#D5B77A] transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Download Sample CSV
        </button>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors ${
          dragActive
            ? 'border-[#16A34A] bg-[#1E3027]/60'
            : 'border-[#2A3F33] bg-[#17231D]'
        }`}
      >
        <UploadCloud className="w-8 h-8 text-[#D5B77A] mx-auto" />
        <p className="mt-3 text-sm font-medium text-[#F2F3EF]">
          Drag and drop a CSV or XLSX campaign export here
        </p>
        <p className="mt-1 text-xs text-[#A5B0A8]">
          Maximum file size 10 MB · Required fields: Platform, Campaign Name, Date, Impressions, Clicks, Spend, Conversions, Revenue, Objective
        </p>
        <label className="mt-5 inline-block px-4 py-2 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg cursor-pointer transition-colors">
          Select File
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </label>
      </div>

      {fileError && (
        <div className="p-4 rounded-xl bg-rose-950/50 border border-rose-800/60 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{fileError}</span>
        </div>
      )}

      {/* Column Mapping + Validation Preview */}
      {selectedFile && mapping && (
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#24362C]">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="w-5 h-5 text-[#10B981]" />
              <div>
                <p className="text-sm font-semibold text-[#F2F3EF]">{selectedFile.name}</p>
                <p className="text-xs text-[#A5B0A8] font-mono tabular-nums">
                  {formatBytes(selectedFile.size)} · {validatedRows.length} rows ·{' '}
                  <span className="text-[#10B981]">{validRows.length} valid</span> ·{' '}
                  <span className={invalidRows.length > 0 ? 'text-rose-400' : 'text-[#A5B0A8]'}>
                    {invalidRows.length} errors
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  setValidatedRows([]);
                  setMapping(null);
                }}
                className="px-3 py-2 text-xs border border-[#2A3F33] rounded-lg text-[#A5B0A8] hover:text-[#F2F3EF]"
              >
                Discard
              </button>
              <button
                type="button"
                disabled={importing || invalidRows.length > 0 || validRows.length === 0}
                onClick={handleConfirmImport}
                className="px-4 py-2 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-50 text-white rounded-lg transition-colors"
              >
                {importing
                  ? 'Importing...'
                  : invalidRows.length > 0
                    ? `Resolve ${invalidRows.length} Error(s) First`
                    : `Confirm Import (${validRows.length} Rows)`}
              </button>
            </div>
          </div>

          {/* Column Mapping */}
          <div>
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#D5B77A] mb-3">
              Column Mapping
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {REQUIRED_UPLOAD_FIELDS.map((field) => (
                <div key={field.key}>
                  <label className="block text-[11px] text-[#A5B0A8] mb-1">{field.label}</label>
                  <select
                    value={mapping[field.key]}
                    onChange={(e) => handleMappingChange(field.key, e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
                  >
                    <option value="">-- Unmapped --</option>
                    {rawHeaders.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Inline Preview & Correction Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#24362C] text-[#A5B0A8]">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Platform</th>
                  <th className="py-2 px-2">Campaign Name</th>
                  <th className="py-2 px-2">Date</th>
                  <th className="py-2 px-2">Impr.</th>
                  <th className="py-2 px-2">Clicks</th>
                  <th className="py-2 px-2">Spend</th>
                  <th className="py-2 px-2">Conv.</th>
                  <th className="py-2 px-2">Revenue</th>
                  <th className="py-2 px-2">Objective</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#24362C]">
                {validatedRows.slice(0, 50).map((row) => (
                  <tr key={row.rowIndex} className={row.isValid ? '' : 'bg-rose-950/25'}>
                    <td className="py-2 pr-3 font-mono text-[#A5B0A8]">{row.rowIndex}</td>
                    <td className="py-2 px-2 whitespace-nowrap">
                      {row.isValid ? (
                        <span className="inline-flex items-center gap-1 text-[#10B981]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                        </span>
                      ) : (
                        <span className="text-rose-400" title={row.errors.join(', ')}>
                          {row.errors[0]}
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.platform}
                        onChange={(e) => handleInlineEdit(row.rowIndex, 'platform', e.target.value)}
                        className="w-28 px-2 py-1 bg-[#101713] border border-[#2A3F33] rounded text-[#F2F3EF]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.campaignName}
                        onChange={(e) =>
                          handleInlineEdit(row.rowIndex, 'campaignName', e.target.value)
                        }
                        className="w-40 px-2 py-1 bg-[#101713] border border-[#2A3F33] rounded text-[#F2F3EF]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.date}
                        onChange={(e) => handleInlineEdit(row.rowIndex, 'date', e.target.value)}
                        className="w-24 px-2 py-1 font-mono bg-[#101713] border border-[#2A3F33] rounded text-[#F2F3EF]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.impressions}
                        onChange={(e) =>
                          handleInlineEdit(row.rowIndex, 'impressions', e.target.value)
                        }
                        className="w-20 px-2 py-1 font-mono bg-[#101713] border border-[#2A3F33] rounded text-[#F2F3EF]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.clicks}
                        onChange={(e) => handleInlineEdit(row.rowIndex, 'clicks', e.target.value)}
                        className="w-16 px-2 py-1 font-mono bg-[#101713] border border-[#2A3F33] rounded text-[#F2F3EF]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.spend}
                        onChange={(e) => handleInlineEdit(row.rowIndex, 'spend', e.target.value)}
                        className="w-20 px-2 py-1 font-mono bg-[#101713] border border-[#2A3F33] rounded text-[#F2F3EF]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.conversions}
                        onChange={(e) =>
                          handleInlineEdit(row.rowIndex, 'conversions', e.target.value)
                        }
                        className="w-16 px-2 py-1 font-mono bg-[#101713] border border-[#2A3F33] rounded text-[#F2F3EF]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.revenue}
                        onChange={(e) => handleInlineEdit(row.rowIndex, 'revenue', e.target.value)}
                        className="w-20 px-2 py-1 font-mono bg-[#101713] border border-[#2A3F33] rounded text-[#F2F3EF]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.objective}
                        onChange={(e) =>
                          handleInlineEdit(row.rowIndex, 'objective', e.target.value)
                        }
                        className="w-24 px-2 py-1 bg-[#101713] border border-[#2A3F33] rounded text-[#F2F3EF]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload History */}
      <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6">
        <h2 className="text-sm font-semibold text-[#F2F3EF] mb-4">Upload History</h2>
        {uploads.length === 0 ? (
          <p className="text-xs text-[#A5B0A8]">No campaign files uploaded for this brand yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#24362C] text-[#A5B0A8]">
                  <th className="py-2.5 pr-4">File Name</th>
                  <th className="py-2.5 px-3">Format</th>
                  <th className="py-2.5 px-3 text-right">Size</th>
                  <th className="py-2.5 px-3 text-right">Rows Imported</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#24362C]">
                {uploads.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4 font-medium text-[#F2F3EF]">{u.fileName}</td>
                    <td className="py-3 px-3 uppercase font-mono text-[#A5B0A8]">{u.fileType}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#A5B0A8]">
                      {formatBytes(u.fileSize)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#F2F3EF]">
                      {u.validCount} / {u.rowCount}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono text-[#10B981]">{u.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
