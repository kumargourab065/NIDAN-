import {
  AuditReportResponse,
  GraphPipelineResult,
  ModelStatus,
  ReportTemplate,
  SavedDraft,
  TemplateSummary,
  TranscribeResponse,
} from '../types';

const API_BASE = '/api';

export async function fetchModelStatus(): Promise<ModelStatus> {
  const res = await fetch(`${API_BASE}/model-status`);
  if (!res.ok) throw new Error('Failed to fetch model status');
  return res.json();
}

export async function fetchTemplates(): Promise<TemplateSummary[]> {
  const res = await fetch(`${API_BASE}/templates`);
  if (!res.ok) throw new Error('Failed to fetch templates');
  const data = await res.json();
  return data.templates || [];
}

export async function fetchTemplate(templateId: string): Promise<ReportTemplate> {
  const res = await fetch(`${API_BASE}/templates/${encodeURIComponent(templateId)}`);
  if (!res.ok) throw new Error(`Failed to fetch template: ${templateId}`);
  return res.json();
}

export async function transcribeAudio(
  audioBlob: Blob,
  previousText = ''
): Promise<TranscribeResponse> {
  const formData = new FormData();
  const ext = audioBlob.type.includes('wav') ? 'wav' : 'webm';
  formData.append('file', audioBlob, `recording.${ext}`);
  formData.append('previousText', previousText);

  const res = await fetch(`${API_BASE}/transcribe`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || 'Transcription failed');
  }
  return res.json();
}

export async function fetchDrafts(): Promise<SavedDraft[]> {
  const res = await fetch(`${API_BASE}/drafts`);
  if (!res.ok) throw new Error('Failed to fetch drafts');
  const data = await res.json();
  return data.drafts || [];
}

export async function saveDraftApi(payload: {
  templateId: string;
  templateName: string;
  html: string;
  isAutosave?: boolean;
  rawTranscript?: string;
  llmOutput?: Record<string, unknown>;
}): Promise<SavedDraft> {
  const res = await fetch(`${API_BASE}/drafts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to save draft');
  return res.json();
}

export async function fetchAutosaveApi(templateId: string): Promise<SavedDraft | null> {
  const res = await fetch(`${API_BASE}/drafts/autosave/${encodeURIComponent(templateId)}`);
  if (!res.ok) return null;
  const data = await res.json();
  return data.draft || null;
}

export async function auditReportApi(payload: {
  templateId: string;
  sections: Array<{ id: string; heading: string; paragraphs: string[] }>;
}): Promise<AuditReportResponse> {
  const res = await fetch(`${API_BASE}/audit-report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Report audit failed');
  }
  return res.json();
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to encode audio blob'));
    reader.readAsDataURL(blob);
  });
}

export async function runNidanGraphWs(payload: {
  audioBlob?: Blob;
  transcript?: string;
  templateId: string;
  currentDraft?: Record<string, unknown>;
  onStatus?: (step: string, message: string) => void;
}): Promise<GraphPipelineResult> {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}/ws/nidan-graph`;
  const audioBase64 = payload.audioBlob ? await blobToBase64(payload.audioBlob) : undefined;
  const suffix = payload.audioBlob?.type.includes('wav') ? '.wav' : '.webm';

  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let settled = false;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          templateId: payload.templateId,
          audioBase64,
          suffix,
          transcript: payload.transcript || '',
          currentDraft: payload.currentDraft,
        })
      );
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'status') {
          payload.onStatus?.(msg.step, msg.message);
        } else if (msg.type === 'result') {
          settled = true;
          ws.close();
          resolve(msg as GraphPipelineResult);
        } else if (msg.type === 'error') {
          settled = true;
          ws.close();
          reject(new Error(msg.message || 'LangGraph WebSocket error'));
        }
      } catch (err) {
        settled = true;
        ws.close();
        reject(err instanceof Error ? err : new Error('Invalid WebSocket response'));
      }
    };

    ws.onerror = () => {
      if (!settled) {
        settled = true;
        reject(new Error('WebSocket connection to LangGraph pipeline failed'));
      }
    };

    ws.onclose = () => {
      if (!settled) {
        settled = true;
        reject(new Error('LangGraph WebSocket closed before returning a result'));
      }
    };
  });
}
