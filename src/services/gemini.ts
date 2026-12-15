import type { ExtractedItem, ItemKind, SourceDocument } from '../types';
import { uid } from '../types';

export function getGeminiApiKey(): string | undefined {
  const key = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  return key && key.trim().length > 0 ? key.trim() : undefined;
}

export const isGeminiConfigured = (): boolean => Boolean(getGeminiApiKey());

interface GeminiItem {
  refId: string;
  kind: ItemKind;
  title: string;
  detail: string;
  citation: string;
  sourceDocName: string;
}

const PROMPT = `You are an extraction engine for machinery compliance evidence.
From the documents below, extract every requirement, hazard, and piece of
verification evidence (test results, calculations, inspections).
Rules:
- refId: the ID used in the source (e.g. REQ-001, HAZ-002, TEST-014); if none, invent REQ-A1, HAZ-A1, EV-A1 style IDs.
- kind: "requirement", "hazard", or "evidence".
- citation: an exact quoted snippet from the source document that grounds the item. Never invent a citation.
- sourceDocName: the exact document name the item came from.
- Do not extract mere cross-references as separate items.
Return ONLY a JSON array of objects with keys: refId, kind, title, detail, citation, sourceDocName.

Documents:
`;

/**
 * Gemini extraction with structured JSON output. Throws on any failure so the
 * caller can fall back to local extraction.
 */
export async function extractWithGemini(documents: SourceDocument[]): Promise<ExtractedItem[]> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) throw new Error('No Gemini API key configured');

  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey });

  const corpus = documents
    .map((d) => `--- DOCUMENT: ${d.name} (type: ${d.type}) ---\n${d.text}`)
    .join('\n\n');

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: PROMPT + corpus,
    config: { responseMimeType: 'application/json', temperature: 0.1 },
  });

  const text = response.text ?? '';
  const parsed = JSON.parse(text) as GeminiItem[];
  if (!Array.isArray(parsed)) throw new Error('Gemini did not return a JSON array');

  const docByName = new Map(documents.map((d) => [d.name, d]));
  return parsed
    .filter((p) => p && p.refId && p.title && ['requirement', 'hazard', 'evidence'].includes(p.kind))
    .map((p) => {
      const doc = docByName.get(p.sourceDocName) ?? documents[0];
      return {
        id: uid('item'),
        refId: p.refId,
        kind: p.kind,
        title: p.title,
        detail: p.detail ?? p.title,
        sourceDocId: doc?.id ?? '',
        sourceDocName: p.sourceDocName ?? doc?.name ?? '',
        citation: p.citation ?? '',
        status: 'pending' as const,
        extractedBy: 'gemini' as const,
      };
    });
}
