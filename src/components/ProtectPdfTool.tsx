import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  RotateCcw,
} from 'lucide-react';
import type { PdfFileItem, ProcessedPdfResult } from '../types/pdf';
import { formatFileSize, triggerPdfDownload, validateAndLoadPdf } from '../utils/pdfEngine';
import { protectPdfFile } from '../utils/pdfAdvanced';
import { DropZone } from './DropZone';

interface ProtectPdfToolProps {
  initialFile: PdfFileItem | null;
  onFileLoaded?: (file: PdfFileItem) => void;
  onResetAll: () => void;
}

export function ProtectPdfTool({
  initialFile,
  onFileLoaded,
  onResetAll,
}: ProtectPdfToolProps) {
  const [fileItem, setFileItem] = useState<PdfFileItem | null>(initialFile);
  const [userPassword, setUserPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  const [allowPrinting, setAllowPrinting] = useState(true);
  const [allowCopying, setAllowCopying] = useState(false);
  const [allowModifying, setAllowModifying] = useState(false);

  const [loadingFile, setLoadingFile] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedPdfResult | null>(null);

  useEffect(() => {
    if (initialFile && initialFile.id !== fileItem?.id) {
      setFileItem(initialFile);
      setResult(null);
      setError(null);
    }
  }, [initialFile, fileItem?.id]);

  const handleFileSelected = async (selected: File[]) => {
    const file = selected[0];
    if (!file) return;

    setError(null);
    setResult(null);
    setLoadingFile(true);
    try {
      const item = await validateAndLoadPdf(file);
      setFileItem(item);
      onFileLoaded?.(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the selected PDF.');
    } finally {
      setLoadingFile(false);
    }
  };

  const handleProtect = async () => {
    if (!fileItem) return;

    if (!userPassword) {
      setError('Enter a password required to open the PDF.');
      return;
    }
    if (userPassword.length < 4) {
      setError('Use a password of at least 4 characters.');
      return;
    }
    if (userPassword !== confirmPassword) {
      setError('Passwords do not match. Re-enter both fields.');
      return;
    }

    setError(null);
    setProcessing(true);
    try {
      const protectedResult = await protectPdfFile(fileItem, userPassword, ownerPassword, {
        allowPrinting,
        allowCopying,
        allowModifying,
      });
      setResult(protectedResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to encrypt PDF.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    setFileItem(null);
    setUserPassword('');
    setConfirmPassword('');
    setOwnerPassword('');
    setResult(null);
    setError(null);
    onResetAll();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-700">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <span className="font-semibold text-slate-900">
            Real RC4 128-bit PDF Encryption:
          </span>{' '}
          Encrypts PDF strings and streams locally using the ISO 32000 Standard Security Handler
          via <code className="font-mono text-xs">@pdfsmaller/pdf-encrypt-lite</code>. Standard
          ASCII/Latin characters are supported for passwords.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Unable to protect PDF</p>
            <p className="mt-0.5 text-red-800">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs font-medium text-red-700 hover:text-red-900 underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {!fileItem ? (
        <DropZone
          multiple={false}
          isLoading={loadingFile}
          title="Select a PDF file to password-protect"
          subtitle="Apply genuine RC4 128-bit password encryption and document permissions directly inside your browser."
          buttonLabel="Choose PDF File"
          onFilesSelected={handleFileSelected}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold text-slate-900 truncate">
                {fileItem.name}
              </h3>
              <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                {fileItem.pageCount} page{fileItem.pageCount === 1 ? '' : 's'} ·{' '}
                {formatFileSize(fileItem.size)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="protect-user-pw"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Open password (required)
              </label>
              <div className="relative">
                <input
                  id="protect-user-pw"
                  type={showPasswords ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={userPassword}
                  onChange={(e) => {
                    setResult(null);
                    setUserPassword(e.target.value);
                  }}
                  placeholder="Minimum 4 characters"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 pr-11 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords((s) => !s)}
                  aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="protect-confirm-pw"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Confirm open password
              </label>
              <input
                id="protect-confirm-pw"
                type={showPasswords ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setResult(null);
                  setConfirmPassword(e.target.value);
                }}
                placeholder="Re-enter password"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="protect-owner-pw"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Permissions / owner password (optional)
            </label>
            <input
              id="protect-owner-pw"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              value={ownerPassword}
              onChange={(e) => {
                setResult(null);
                setOwnerPassword(e.target.value);
              }}
              placeholder="Leave blank to derive automatically"
              className="w-full sm:max-w-md rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <p className="text-sm font-medium text-slate-900">Reader permissions</p>
            <div className="grid gap-2.5 sm:grid-cols-3 text-sm">
              <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={allowPrinting}
                  onChange={(e) => {
                    setResult(null);
                    setAllowPrinting(e.target.checked);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Allow printing</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={allowCopying}
                  onChange={(e) => {
                    setResult(null);
                    setAllowCopying(e.target.checked);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Allow copying text</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={allowModifying}
                  onChange={(e) => {
                    setResult(null);
                    setAllowModifying(e.target.checked);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Allow editing</span>
              </label>
            </div>
          </div>

          {result ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-display font-semibold text-slate-900">
                    Protected PDF Ready
                  </p>
                  <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                    {result.fileName} · RC4 128-bit encrypted · {formatFileSize(result.size)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => triggerPdfDownload(result.bytes, result.fileName)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Protected PDF</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500">
                Encrypted locally · Password is never transmitted or stored.
              </p>

              <button
                type="button"
                disabled={processing || !userPassword || !confirmPassword}
                onClick={handleProtect}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Encrypting PDF...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    <span>Encrypt &amp; Protect PDF</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
