import React, { useEffect, useRef } from 'react';
import {
  Mic,
  Square,
  Pause,
  Play,
  Trash2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { ModelStatus, VerifyRefactorResponse } from '../types';
import { RecordingState } from '../hooks/useVoiceRecorder';

interface VoiceAssistantPanelProps {
  recordingState: RecordingState;
  elapsedSeconds: number;
  analyser: AnalyserNode | null;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  commandMode: boolean;
  onToggleCommandMode: () => void;
  modelStatus: ModelStatus | null;
  activeSection: string | null;
  liveTranscript: string;
  onChangeLiveTranscript: (t: string) => void;
  onInsertTranscript: () => void;
  onClearTranscript: () => void;
  unmatchedItems: string[];
  onInsertUnmatched: (item: string, idx: number) => void;
  onClearUnmatched: () => void;
  warnings: string[];
  llmResult: VerifyRefactorResponse | null;
  isVerifyingLlm: boolean;
  error: string | null;
}

function formatTime(secs: number): string {
  const m = Math.floor(secs / 60)
    .toString()
    .padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export const VoiceAssistantPanel: React.FC<VoiceAssistantPanelProps> = ({
  recordingState,
  elapsedSeconds,
  analyser,
  onStart,
  onPause,
  onResume,
  onStop,
  commandMode,
  onToggleCommandMode,
  modelStatus,
  activeSection,
  liveTranscript,
  onChangeLiveTranscript,
  onInsertTranscript,
  onClearTranscript,
  unmatchedItems,
  onInsertUnmatched,
  onClearUnmatched,
  warnings,
  llmResult,
  isVerifyingLlm,
  error,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const drawIdle = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, canvas.height / 2);
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
    };

    if (!analyser || recordingState !== 'recording') {
      drawIdle();
      return;
    }

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const renderFrame = () => {
      animId = requestAnimationFrame(renderFrame);
      analyser.getByteTimeDomainData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0d9488';
      ctx.beginPath();

      const sliceWidth = canvas.width / bufferLength;
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
    };

    renderFrame();
    return () => cancelAnimationFrame(animId);
  }, [analyser, recordingState]);

  const isRecording = recordingState === 'recording';
  const isPaused = recordingState === 'paused';
  const isProcessing = recordingState === 'processing';

  return (
    <aside className="no-print w-full lg:w-[30%] bg-white border-l border-slate-200 flex flex-col h-full overflow-y-auto p-4 gap-4">
      {/* Microphone & Recording Controls */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col items-center gap-3">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (isRecording) onStop();
            else if (isPaused) onResume();
            else onStart();
          }}
          disabled={isProcessing}
          aria-label={isRecording ? 'Stop recording' : 'Start microphone'}
          className={`w-16 h-16 rounded-full flex items-center justify-center shadow-md transition-all ${
            isRecording
              ? 'bg-rose-600 hover:bg-rose-700 text-white ring-4 ring-rose-200 animate-pulse'
              : isPaused
              ? 'bg-amber-500 hover:bg-amber-600 text-white ring-4 ring-amber-100'
              : 'bg-teal-600 hover:bg-teal-700 text-white ring-4 ring-teal-100'
          } disabled:opacity-50`}
        >
          {isRecording ? <Square className="w-6 h-6" /> : <Mic className="w-7 h-7" />}
        </button>

        <div className="text-center">
          <div className="font-mono text-lg font-bold text-slate-800">
            {formatTime(elapsedSeconds)}
          </div>
          <div className="text-xs text-slate-500 capitalize">
            {isProcessing ? 'Transcribing audio...' : recordingState}
          </div>
        </div>

        {/* Real Audio Waveform */}
        <canvas
          ref={canvasRef}
          width={280}
          height={44}
          className="w-full h-11 bg-white border border-slate-200 rounded-md"
        />

        {/* Start / Pause / Resume / Stop Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 w-full">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onStart}
            disabled={isRecording || isPaused || isProcessing}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-40"
          >
            <Mic className="w-3.5 h-3.5" /> Start
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onPause}
            disabled={!isRecording}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-40"
          >
            <Pause className="w-3.5 h-3.5" /> Pause
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onResume}
            disabled={!isPaused}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-teal-500 text-white hover:bg-teal-600 disabled:opacity-40"
          >
            <Play className="w-3.5 h-3.5" /> Resume
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onStop}
            disabled={!isRecording && !isPaused}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-40"
          >
            <Square className="w-3.5 h-3.5" /> Stop
          </button>
        </div>
      </div>

      {isVerifyingLlm && (
        <div className="flex items-center gap-2 text-xs bg-teal-50 border border-teal-200 text-teal-800 rounded-md p-2.5 animate-pulse">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Refining medical terms &amp; populating report...</span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 text-xs bg-rose-50 border border-rose-200 text-rose-800 rounded-md p-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="flex flex-col gap-1 text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-md p-2.5">
          <div className="font-semibold flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> Review Needed:
          </div>
          {warnings.map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </div>
      )}

      {/* Live Transcript */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="live-transcript-box"
          className="text-xs font-semibold text-slate-700 uppercase tracking-wider"
        >
          Transcript
        </label>
        <textarea
          id="live-transcript-box"
          rows={5}
          readOnly
          value={liveTranscript}
          placeholder="Spoken words will appear here..."
          className="w-full text-xs leading-relaxed border border-slate-300 rounded-lg p-2.5 bg-slate-50 text-slate-800 focus:outline-none cursor-default select-text"
        />
        <div className="flex items-center justify-end">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClearTranscript}
            disabled={!liveTranscript.trim()}
            className="inline-flex items-center justify-center gap-1 py-1.5 px-3 text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40 rounded-md"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Refactored Output from LLM */}
      {llmResult && !isVerifyingLlm && (
        <div className="flex flex-col gap-1.5 text-xs bg-teal-50/60 border border-teal-200 rounded-lg p-2.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-teal-800 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Refactored Output
            </span>
            <span className="text-[10px] text-slate-500">{llmResult.model}</span>
          </div>

          {llmResult.correctedTranscript && (
            <div className="text-slate-800 bg-white border border-teal-100 rounded p-2 leading-snug">
              {llmResult.correctedTranscript}
            </div>
          )}

          {llmResult.corrections.length > 0 && (
            <ul className="list-disc list-inside text-[11px] text-emerald-800 space-y-0.5">
              {llmResult.corrections.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          )}

          {(Object.keys(llmResult.placeholders).length > 0 ||
            Object.keys(llmResult.sectionTexts).length > 0) && (
            <div className="text-[11px] text-slate-700 space-y-0.5 pt-0.5">
              {Object.entries(llmResult.placeholders).map(([k, v]) => (
                <div key={k}>
                  <span className="font-semibold">{k}:</span> {v}
                </div>
              ))}
              {Object.entries(llmResult.sectionTexts).map(([sec, lines]) => (
                <div key={sec}>
                  <span className="font-semibold uppercase">{sec}:</span> {lines.join(' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Unmatched Text Area (only shown when needed) */}
      {unmatchedItems.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Unmatched Text ({unmatchedItems.length})
            </span>
            <button
              type="button"
              onClick={onClearUnmatched}
              className="text-[11px] text-slate-500 hover:text-slate-800 underline"
            >
              Clear all
            </button>
          </div>
          <div className="space-y-1.5">
            {unmatchedItems.map((item, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-2 bg-amber-50 border border-amber-200 rounded-md p-2 text-xs text-slate-800"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onInsertUnmatched(item, idx)}
                  className="shrink-0 px-2 py-1 bg-teal-600 text-white rounded text-[11px] hover:bg-teal-700"
                >
                  Insert
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};
