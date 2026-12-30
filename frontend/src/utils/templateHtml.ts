import { ReportTemplate } from '../types';
import { PatientHeaderData } from '../components/NidanLetterhead';
import { getExactTemplateHtml } from './exactTemplateHtml';

export function extractPatientHeaderFromTemplate(
  template: ReportTemplate
): PatientHeaderData {
  const fields = template.patientFields || [];
  const get = (key: string, fallback = '') =>
    fields.find((f) => f.key === key)?.default ?? fallback;

  return {
    patientName: get('patientName', 'Mr. Rajesh Sharma'),
    ageGender: get('ageGender', '45 Years/Male'),
    referBy: get('referBy', get('referredBy', 'DR SELF')),
    regCentre: get('regCentre', 'Nidan-Bapuji Nagar'),
    clientName: get('clientName', ''),
    registrationNo: get('registrationNo', '2501130132'),
    regDate: get('regDate', get('reportDate', '22-Dec-26 09:08 AM')),
    reportDate: get('reportDate', '22-Dec-26 10:04 AM'),
  };
}

export function stripLegacyHeaderFooterFromHtml(html: string): string {
  // If old autosaved HTML still contains the pre-letterhead header before "Imaging findings:", strip it
  const idx = html.search(/<p[^>]*>\s*<strong[^>]*>\s*Imaging findings:/i);
  let cleaned = idx > 0 ? html.slice(idx) : html;
  // Also strip old footer starting at <hr><p></p><p><strong>Checked By
  cleaned = cleaned.replace(
    /<hr\s*\/?>\s*(?:<p>\s*<\/p>\s*)?<p[^>]*>\s*<strong[^>]*>\s*Checked By\s*:[\s\S]*$/i,
    ''
  );
  return cleaned;
}

export function buildInitialReportHtml(template: ReportTemplate): string {
  const exact = getExactTemplateHtml(template.id);
  if (exact) return exact;

  const headerHtml = `<p><strong>Imaging findings:</strong></p>`;

  const sectionsHtml = template.sections
    .map((sec) => {
      const lines = (sec.content || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      if (sec.id === 'impression') {
        const impText = lines.length > 0 ? lines.join(' ') : '{{impressionText}}';
        return `
          <h3 data-section-id="impression"><strong>IMPRESSION :</strong></h3>
          <p data-section-text="impression" style="padding-left: 20px;"><strong>• ${escapeHtml(impText)}</strong></p>
        `;
      }

      if (sec.id === 'suggestion') {
        const sugText = lines.length > 0 ? lines.join(' ') : '{{suggestionText}}';
        return `
          <p data-section-text="suggestion">Suggested : ${escapeHtml(sugText)}</p>
        `;
      }

      const bodyHtml = lines
        .map((line) => {
          const isMeasurement = (sec.measurementTemplates || []).some((mt) =>
            mt.placeholders.some((ph) => line.includes(`{{${ph}}}`))
          );
          if (isMeasurement) {
            return `<p data-measurement="true" data-section-id="${escapeHtml(sec.id)}">${escapeHtml(line)}</p>`;
          }
          return `<p data-section-text="${escapeHtml(sec.id)}">${escapeHtml(line)}</p>`;
        })
        .join('');

      return `
        <h3 data-section-id="${escapeHtml(sec.id)}"><strong>${escapeHtml(sec.heading)} :</strong></h3>
        ${bodyHtml || `<p data-section-text="${escapeHtml(sec.id)}"></p>`}
      `;
    })
    .join('');

  return `${headerHtml}${sectionsHtml}`;
}

export function applySmartUpdatesToHtml(
  html: string,
  placeholders: Record<string, string>,
  sectionTexts: Record<string, string[]>
): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="root">${html}</div>`, 'text/html');
  const root = doc.getElementById('root');
  if (!root) return html;

  // 1. Replace placeholder tokens across text nodes
  if (Object.keys(placeholders).length > 0) {
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    let node: Node | null;
    while ((node = walker.nextNode())) {
      textNodes.push(node as Text);
    }

    for (const tNode of textNodes) {
      let val = tNode.nodeValue || '';
      let changed = false;
      for (const [key, replacement] of Object.entries(placeholders)) {
        const token = `{{${key}}}`;
        if (val.includes(token)) {
          val = val.split(token).join(replacement);
          changed = true;
        }
      }
      if (changed) {
        // Use multiplication symbol × for kidney dimensions when both numbers are filled
        val = val.replace(/(\d+(?:\.\d+)?)\s+x\s+(\d+(?:\.\d+)?)\s+cm\./gi, '$1 × $2 cm.');
        tNode.nodeValue = val;
      }
    }

    // Also update already-populated measurement lines when doctor dictates a revised value
    const updateOrganMeasurement = (headingPrefix: string, regex: RegExp, replacement: string) => {
      const h = Array.from(root.querySelectorAll('h3')).find((el) =>
        (el.textContent || '').trim().toUpperCase().startsWith(headingPrefix)
      );
      const p = h?.nextElementSibling;
      if (p && p.textContent && regex.test(p.textContent)) {
        p.textContent = p.textContent.replace(regex, replacement);
      }
    };

    if (placeholders.liverSize) {
      updateOrganMeasurement(
        'LIVER',
        /Normal in size\s*\(\s*\d+(?:\.\d+)?\s*cm\s*\)/i,
        `Normal in size (${placeholders.liverSize} cm)`
      );
    }
    if (placeholders.spleenSize) {
      updateOrganMeasurement(
        'SPLEEN',
        /Normal in size\s*\(\s*\d+(?:\.\d+)?\s*cm\s*\)/i,
        `Normal in size (${placeholders.spleenSize} cm)`
      );
    }
    if (placeholders.prostateVolume) {
      updateOrganMeasurement(
        'PROSTATE',
        /Normal in size,\s*volume-\s*\d+(?:\.\d+)?\s*cc/i,
        `Normal in size, volume-${placeholders.prostateVolume} cc`
      );
    }
    if (placeholders.rightKidneyLength && placeholders.rightKidneyWidth) {
      updateOrganMeasurement(
        'KIDNEYS',
        /Right Kidney measures\s*[-–]\s*\d+(?:\.\d+)?\s*[x×]\s*\d+(?:\.\d+)?\s*cm/i,
        `Right Kidney measures - ${placeholders.rightKidneyLength} × ${placeholders.rightKidneyWidth} cm`
      );
    }
    if (placeholders.leftKidneyLength && placeholders.leftKidneyWidth) {
      updateOrganMeasurement(
        'KIDNEYS',
        /Left Kidney measures\s*[-–]\s*\d+(?:\.\d+)?\s*[x×]\s*\d+(?:\.\d+)?\s*cm/i,
        `Left Kidney measures - ${placeholders.leftKidneyLength} × ${placeholders.leftKidneyWidth} cm`
      );
    }
  }

  // 2. Insert/append section free-text findings (matching by heading text since TipTap strips data-* attrs)
  const SECTION_HEADING_MAP: Record<string, string> = {
    liver: 'LIVER',
    cbd: 'CBD',
    gallbladder: 'GALLBLADDER',
    pancreas: 'PANCREAS',
    aorta: 'AORTA',
    spleen: 'SPLEEN',
    kidneys: 'KIDNEYS',
    right_kidney: 'RIGHT KIDNEY',
    left_kidney: 'LEFT KIDNEY',
    ureters: 'URETERS',
    bladder: 'URINARY BLADDER',
    prostate: 'PROSTATE',
    uterus: 'UTERUS',
    right_ovary: 'RIGHT OVARY',
    left_ovary: 'LEFT OVARY',
    pod: 'POUCH OF DOUGLAS',
    additional: 'ADDITIONAL FINDINGS',
    impression: 'IMPRESSION',
    suggestion: 'SUGGESTED',
  };

  const headings = Array.from(root.querySelectorAll('h3'));

  for (const [secId, lines] of Object.entries(sectionTexts)) {
    if (!lines || lines.length === 0) continue;
    const joined = lines.join(' ');

    const expectedPrefix = SECTION_HEADING_MAP[secId] || secId.toUpperCase();

    // Special handling for inline "Suggested : {{suggestionText}}"
    if (secId === 'suggestion') {
      const sugP = Array.from(root.querySelectorAll('p')).find((p) =>
        (p.textContent || '').trim().toLowerCase().startsWith('suggested')
      );
      if (sugP) {
        sugP.textContent = `Suggested : ${joined}`;
        continue;
      }
    }

    const heading = headings.find((h) =>
      (h.textContent || '').trim().toUpperCase().startsWith(expectedPrefix)
    );
    if (!heading) continue;

    // Collect paragraphs belonging to this section until next <h3> or <hr>
    const sectionParagraphs: Element[] = [];
    let cursor: Element | null = heading.nextElementSibling;
    while (cursor && cursor.tagName !== 'H3' && cursor.tagName !== 'HR') {
      if (cursor.tagName === 'P') {
        sectionParagraphs.push(cursor);
      }
      cursor = cursor.nextElementSibling;
    }

    // Check if any paragraph has an unresolved text placeholder like {{liverText}} or {{additionalFindings}}
    const placeholderP = sectionParagraphs.find((p) =>
      /\{\{[a-zA-Z0-9_]+(?:Text|Findings)\}\}/.test((p.textContent || '').trim())
    );
    if (placeholderP) {
      const existingText = (placeholderP.textContent || '').trim();
      const updated = existingText
        .replace(/\{\{[a-zA-Z0-9_]+(?:Text|Findings)\}\}/g, joined)
        .trim();
      if (secId === 'impression') {
        placeholderP.innerHTML = `<strong>${escapeHtml(updated)}</strong>`;
      } else {
        placeholderP.textContent = updated;
      }
      continue;
    }

    // Ready-made template: skip redundant short measurement snippets when placeholder already updated in-place
    const cleanedJoined = joined.replace(/^[\s,;:-]+/, '').trim();
    const isMeasurementUpdatedForSection =
      (secId === 'liver' && Boolean(placeholders.liverSize)) ||
      (secId === 'spleen' && Boolean(placeholders.spleenSize)) ||
      (secId === 'prostate' && Boolean(placeholders.prostateVolume)) ||
      (secId === 'kidneys' &&
        Boolean(
          placeholders.rightKidneyLength ||
            placeholders.rightKidneyWidth ||
            placeholders.leftKidneyLength ||
            placeholders.leftKidneyWidth
        ));
    if (
      isMeasurementUpdatedForSection &&
      cleanedJoined.length <= 45 &&
      /\d+(?:\.\d+)?\s*(?:cm|mm|cc|ml)/i.test(cleanedJoined)
    ) {
      continue;
    }

    // Replace the existing ready-made paragraph in-place instead of appending a new duplicate line
    if (sectionParagraphs.length > 0 && cleanedJoined) {
      if (secId === 'impression') {
        sectionParagraphs[0].innerHTML = `<strong>• ${escapeHtml(cleanedJoined)}</strong>`;
      } else {
        sectionParagraphs[0].textContent = cleanedJoined;
      }
      continue;
    }

    // Only append if the section had no paragraph at all
    if (cleanedJoined) {
      const newP = doc.createElement('p');
      newP.textContent = cleanedJoined;
      heading.insertAdjacentElement('afterend', newP);
    }
  }

  return root.innerHTML;
}

/**
 * Suppresses unpopulated measurement sentences and removes any unresolved {{...}}
 * placeholder syntax for clean Preview, Print, and PDF output.
 */
export function sanitizeForPreviewOrPrint(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="root">${html}</div>`, 'text/html');
  const root = doc.getElementById('root');
  if (!root) return html;

  const paragraphs = Array.from(root.querySelectorAll('p'));
  for (const p of paragraphs) {
    const text = (p.textContent || '').trim();
    const hasUnresolved = /\{\{[a-zA-Z0-9_]+\}\}/.test(text);
    if (!hasUnresolved) continue;

    // If it's a measurement sentence with an unresolved placeholder, suppress the entire sentence
    if (
      p.getAttribute('data-measurement') === 'true' ||
      /\b(measures|volume-?|volume is|normal in size)\b.*\{\{[a-zA-Z0-9_]+\}\}/i.test(text)
    ) {
      p.remove();
      continue;
    }

    // If it's solely an empty text placeholder like {{gallbladderText}}, remove the empty line
    if (/^\{\{[a-zA-Z0-9_]+\}\}$/.test(text)) {
      p.remove();
      continue;
    }

    // Otherwise strip any remaining {{...}} tokens
    p.innerHTML = p.innerHTML.replace(/\{\{[a-zA-Z0-9_]+\}\}/g, '').trim();
  }

  return root.innerHTML;
}

export function countUnresolvedPlaceholders(html: string): number {
  const matches = html.match(/\{\{[a-zA-Z0-9_]+\}\}/g);
  return matches ? matches.length : 0;
}

const AUDIT_HEADING_TO_ID: Array<[string, string]> = [
  ['LIVER', 'liver'],
  ['CBD', 'cbd'],
  ['GALLBLADDER', 'gallbladder'],
  ['PANCREAS', 'pancreas'],
  ['AORTA', 'aorta'],
  ['SPLEEN', 'spleen'],
  ['RIGHT KIDNEY', 'right_kidney'],
  ['LEFT KIDNEY', 'left_kidney'],
  ['KIDNEYS', 'kidneys'],
  ['URETERS', 'ureters'],
  ['URINARY BLADDER', 'bladder'],
  ['PROSTATE', 'prostate'],
  ['UTERUS', 'uterus'],
  ['RIGHT OVARY', 'right_ovary'],
  ['LEFT OVARY', 'left_ovary'],
  ['POUCH OF DOUGLAS', 'pod'],
  ['ADDITIONAL FINDINGS', 'additional'],
  ['IMPRESSION', 'impression'],
];

export function extractPopulatedSectionsForAudit(
  rawHtml: string
): Array<{ id: string; heading: string; paragraphs: string[] }> {
  const cleanHtml = sanitizeForPreviewOrPrint(rawHtml);
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="root">${cleanHtml}</div>`, 'text/html');
  const root = doc.getElementById('root');
  if (!root) return [];

  const result: Array<{ id: string; heading: string; paragraphs: string[] }> = [];
  const headings = Array.from(root.querySelectorAll('h3'));

  for (const h of headings) {
    const hText = (h.textContent || '').trim();
    const upper = hText.toUpperCase();
    const match = AUDIT_HEADING_TO_ID.find(([prefix]) => upper.startsWith(prefix));
    const secId = match ? match[1] : upper.toLowerCase().replace(/[^a-z0-9]+/g, '_');

    const paragraphs: string[] = [];
    let cursor: Element | null = h.nextElementSibling;
    while (cursor && cursor.tagName !== 'H3' && cursor.tagName !== 'HR') {
      if (cursor.tagName === 'P') {
        const txt = (cursor.textContent || '').trim();
        if (txt && !txt.toLowerCase().startsWith('suggested')) {
          paragraphs.push(txt);
        }
      }
      cursor = cursor.nextElementSibling;
    }

    if (paragraphs.length > 0) {
      result.push({ id: secId, heading: hText, paragraphs });
    }
  }

  return result;
}

export function applyAuditFixesToHtml(
  rawHtml: string,
  fixedSections: Record<string, string[]>
): string {
  if (!fixedSections || Object.keys(fixedSections).length === 0) return rawHtml;

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div id="root">${rawHtml}</div>`, 'text/html');
  const root = doc.getElementById('root');
  if (!root) return rawHtml;

  const headings = Array.from(root.querySelectorAll('h3'));

  for (const [secId, newLines] of Object.entries(fixedSections)) {
    if (!newLines || newLines.length === 0) continue;
    const pair = AUDIT_HEADING_TO_ID.find(([, id]) => id === secId);
    const prefix = pair ? pair[0] : secId.toUpperCase();
    const heading = headings.find((h) =>
      (h.textContent || '').trim().toUpperCase().startsWith(prefix)
    );
    if (!heading) continue;

    // Remove existing <p> elements for this section (except "Suggested :")
    const toRemove: Element[] = [];
    let cursor: Element | null = heading.nextElementSibling;
    while (cursor && cursor.tagName !== 'H3' && cursor.tagName !== 'HR') {
      if (
        cursor.tagName === 'P' &&
        !(cursor.textContent || '').trim().toLowerCase().startsWith('suggested')
      ) {
        toRemove.push(cursor);
      }
      cursor = cursor.nextElementSibling;
    }
    for (const el of toRemove) {
      el.remove();
    }

    // Insert corrected paragraphs right after heading
    let insertAfter: Element = heading;
    for (const line of newLines) {
      const p = doc.createElement('p');
      if (secId === 'impression') {
        const text = line.startsWith('•') ? line : `• ${line}`;
        p.innerHTML = `<strong>${escapeHtml(text)}</strong>`;
      } else {
        p.textContent = line;
      }
      insertAfter.insertAdjacentElement('afterend', p);
      insertAfter = p;
    }
  }

  return root.innerHTML;
}

/**
 * Extracts clean structured JSON state (populated measurements & section texts)
 * instead of raw HTML so the LLM receives minimal, accurate context.
 */
export function extractStructuredDraftState(rawHtml: string): {
  placeholders: Record<string, string>;
  sections: Record<string, string[]>;
} {
  const placeholders: Record<string, string> = {};
  const sections: Record<string, string[]> = {};

  const populated = extractPopulatedSectionsForAudit(rawHtml);
  for (const sec of populated) {
    sections[sec.id] = sec.paragraphs;
    const joined = sec.paragraphs.join(' ');

    if (sec.id === 'liver') {
      const m = joined.match(/Normal in size\s*\(\s*(\d+(?:\.\d+)?)\s*cm\s*\)/i);
      if (m) placeholders.liverSize = m[1];
    } else if (sec.id === 'spleen') {
      const m = joined.match(/Normal in size\s*\(\s*(\d+(?:\.\d+)?)\s*cm\s*\)/i);
      if (m) placeholders.spleenSize = m[1];
    } else if (sec.id === 'prostate') {
      const m = joined.match(/volume-\s*(\d+(?:\.\d+)?)\s*cc/i);
      if (m) placeholders.prostateVolume = m[1];
    } else if (sec.id === 'kidneys') {
      const rm = joined.match(/Right\s+Kidney\s+measures\s*-\s*(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*cm/i);
      if (rm) {
        placeholders.rightKidneyLength = rm[1];
        placeholders.rightKidneyWidth = rm[2];
      }
      const lm = joined.match(/Left\s+Kidney\s+measures\s*-\s*(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*cm/i);
      if (lm) {
        placeholders.leftKidneyLength = lm[1];
        placeholders.leftKidneyWidth = lm[2];
      }
    }
  }

  return { placeholders, sections };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
