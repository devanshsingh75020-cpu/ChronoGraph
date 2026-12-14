import React, { useState, useRef } from 'react';
import { RagApiService } from '../services/api';

interface DocumentUploadPanelProps {
  onUploadSuccess?: () => void;
}

export const DocumentUploadPanel: React.FC<DocumentUploadPanelProps> = ({ onUploadSuccess }) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError(null);
    setJobStatus(null);

    try {
      const res = await RagApiService.uploadDocument(file);
      setJobId(res.job_id);

      // Poll status
      const interval = setInterval(async () => {
        try {
          const status = await RagApiService.pollJobStatus(res.job_id);
          setJobStatus(status);
          if (status.status === 'completed' || status.status === 'failed') {
            clearInterval(interval);
            setUploading(false);
            if (status.status === 'completed' && onUploadSuccess) {
              onUploadSuccess();
            }
          }
        } catch (err: any) {
          clearInterval(interval);
          setUploading(false);
          setError(err.message);
        }
      }, 1000);
    } catch (err: any) {
      setUploading(false);
      setError(err.message);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 mb-6 text-slate-200 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <span className="text-cyan-400">📄</span> Ingestion Pipeline & File Upload
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Upload PDF, Markdown, or TXT documents to trigger background chunking, pgvector embeddings, and Graphiti knowledge graph extraction.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".pdf,.md,.markdown,.txt"
          className="text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-cyan-500/10 file:text-cyan-400 hover:file:bg-cyan-500/20 cursor-pointer"
        />

        <button
          onClick={handleUpload}
          disabled={!file || uploading}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
            !file || uploading
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
              : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/30'
          }`}
        >
          {uploading ? (
            <>
              <span className="animate-spin inline-block w-3 h-3 border-2 border-white border-t-transparent rounded-full" />
              Ingesting...
            </>
          ) : (
            'Start Ingestion'
          )}
        </button>
      </div>

      {error && (
        <div className="mt-3 text-xs text-rose-400 bg-rose-950/40 border border-rose-900/50 p-2.5 rounded-lg">
          {error}
        </div>
      )}

      {jobStatus && (
        <div className="mt-4 p-3 bg-slate-950/60 border border-slate-800 rounded-lg text-xs">
          <div className="flex justify-between items-center mb-1">
            <span className="font-mono text-slate-400">Job: {jobStatus.job_id.slice(0, 8)}...</span>
            <span
              className={`font-semibold uppercase tracking-wider px-2 py-0.5 rounded text-[10px] ${
                jobStatus.status === 'completed'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : jobStatus.status === 'failed'
                  ? 'bg-rose-500/20 text-rose-400'
                  : 'bg-amber-500/20 text-amber-400'
              }`}
            >
              {jobStatus.status}
            </span>
          </div>

          <div className="w-full bg-slate-800 rounded-full h-1.5 my-2">
            <div
              className="bg-cyan-500 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${jobStatus.progress}%` }}
            />
          </div>

          <div className="flex justify-between text-slate-400 text-[11px]">
            <span>Chunks Created: <strong className="text-white">{jobStatus.chunks_created}</strong></span>
            <span>Entities Extracted: <strong className="text-white">{jobStatus.entities_created}</strong></span>
          </div>
        </div>
      )}
    </div>
  );
};
