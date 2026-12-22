import { useRef, useState } from 'react';
import { FileUp, ShieldCheck } from 'lucide-react';

interface DropZoneProps {
  multiple?: boolean;
  isLoading?: boolean;
  title: string;
  subtitle: string;
  buttonLabel: string;
  compact?: boolean;
  onFilesSelected: (files: File[]) => void;
}

export function DropZone({
  multiple = false,
  isLoading = false,
  title,
  subtitle,
  buttonLabel,
  compact = false,
  onFilesSelected,
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    onFilesSelected(multiple ? files : [files[0]]);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isLoading && !isDragging) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDragging(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (!isLoading) {
          handleFiles(e.dataTransfer.files);
        }
      }}
      className={`relative rounded-2xl border-2 border-dashed transition-colors duration-150 ${
        isDragging
          ? 'border-blue-600 bg-blue-50/70'
          : 'border-slate-300 bg-white hover:border-blue-400'
      } ${compact ? 'px-6 py-8' : 'px-6 py-12 sm:px-10 sm:py-16'}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple={multiple}
        disabled={isLoading}
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
        aria-label={buttonLabel}
      />

      <div className="flex flex-col items-center text-center max-w-xl mx-auto">
        <div
          className={`flex items-center justify-center rounded-xl transition-colors ${
            isDragging ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600'
          } paper-icon ${compact ? 'w-12 h-12 mb-4' : 'w-14 h-14 mb-5'}`}
        >
          <FileUp className={compact ? 'w-5 h-5' : 'w-6 h-6'} aria-hidden="true" />
        </div>

        <h3
          className={`font-display font-semibold text-slate-900 tracking-tight ${
            compact ? 'text-lg' : 'text-xl sm:text-2xl'
          }`}
        >
          {title}
        </h3>

        <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
          {subtitle}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
          >
            {isLoading ? 'Reading PDF...' : buttonLabel}
          </button>
        </div>

        <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
          <span>Processed locally in your browser · Files never leave your device</span>
        </div>
      </div>
    </div>
  );
}
