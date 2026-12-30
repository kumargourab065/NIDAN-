import { useCallback, useEffect, useRef, useState } from 'react';
import { transcribeAudio } from '../services/api';

export type RecordingState = 'idle' | 'recording' | 'paused' | 'processing';

interface UseVoiceRecorderOptions {
  onIncrementalTranscript?: (text: string) => void;
  onFinalTranscript?: (text: string) => void;
  onFinalAudio?: (audioBlob: Blob) => Promise<void> | void;
  onError?: (err: string) => void;
}

export function useVoiceRecorder({
  onIncrementalTranscript,
  onFinalTranscript,
  onFinalAudio,
  onError,
}: UseVoiceRecorderOptions) {
  const [state, setState] = useState<RecordingState>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const chunkIntervalRef = useRef<number | null>(null);
  const isTranscribingRef = useRef(false);
  const mimeTypeRef = useRef<string>('audio/webm');

  const cleanupMedia = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (chunkIntervalRef.current) {
      window.clearInterval(chunkIntervalRef.current);
      chunkIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAnalyser(null);
  }, []);

  useEffect(() => {
    return () => cleanupMedia();
  }, [cleanupMedia]);

  const sendIncrementalChunk = useCallback(async () => {
    if (isTranscribingRef.current || chunksRef.current.length === 0) return;
    isTranscribingRef.current = true;
    try {
      const blob = new Blob(chunksRef.current, { type: mimeTypeRef.current });
      if (blob.size < 1000) return;
      const res = await transcribeAudio(blob);
      if (res.rawText) {
        onIncrementalTranscript?.(res.rawText);
      }
    } catch {
      // Incremental chunk errors are non-fatal; final transcription will run on stop
    } finally {
      isTranscribingRef.current = false;
    }
  }, [onIncrementalTranscript]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyserNode = audioCtx.createAnalyser();
      analyserNode.fftSize = 256;
      source.connect(analyserNode);
      setAnalyser(analyserNode);

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      mimeTypeRef.current = preferredMime;

      const recorder = new MediaRecorder(stream, { mimeType: preferredMime });
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        cleanupMedia();
        const fullBlob = new Blob(chunksRef.current, { type: mimeTypeRef.current });
        chunksRef.current = [];
        if (fullBlob.size > 500) {
          setState('processing');
          try {
            if (onFinalAudio) {
              await onFinalAudio(fullBlob);
            } else {
              const res = await transcribeAudio(fullBlob);
              onFinalTranscript?.(res.rawText || res.text || '');
            }
          } catch (err) {
            onError?.(err instanceof Error ? err.message : 'Transcription failed');
          }
        }
        setState('idle');
        setElapsedSeconds(0);
      };

      recorder.start(1000);
      setElapsedSeconds(0);
      setState('recording');

      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);

      // Incremental live transcription every 4 seconds
      chunkIntervalRef.current = window.setInterval(() => {
        if (mediaRecorderRef.current?.state === 'recording') {
          sendIncrementalChunk();
        }
      }, 4000);
    } catch (err) {
      cleanupMedia();
      setState('idle');
      onError?.(
        err instanceof Error
          ? err.message
          : 'Microphone permission denied or unavailable'
      );
    }
  }, [cleanupMedia, onError, onFinalAudio, onFinalTranscript, sendIncrementalChunk]);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.pause();
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setState('paused');
    }
  }, []);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'paused') {
      mediaRecorderRef.current.resume();
      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
      setState('recording');
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      (mediaRecorderRef.current.state === 'recording' ||
        mediaRecorderRef.current.state === 'paused')
    ) {
      mediaRecorderRef.current.stop();
    }
  }, []);

  return {
    state,
    elapsedSeconds,
    analyser,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
  };
}
