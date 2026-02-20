export type PublicDraftCreative = {
  id: string;
  createdAt: string;
  publicCampaignId: string;
  industry: string;
  format: 'post' | 'story';
  templateId: string;
  primary: string;
  image?: string;
  image_1?: string;
  image_2?: string;
  // If true, the draft page will attempt to AI-generate initial copy within constraints.
  prefillWithAI?: boolean;
  fields?: Record<string, string>;
};

const KEY_PREFIX = 'publicCampaignDraft:';

export function createDraft(draft: Omit<PublicDraftCreative, 'id' | 'createdAt'>): PublicDraftCreative {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const full: PublicDraftCreative = { id, createdAt, ...draft };
  sessionStorage.setItem(KEY_PREFIX + id, JSON.stringify(full));
  return full;
}

export function loadDraft(draftId: string): PublicDraftCreative | null {
  const raw = sessionStorage.getItem(KEY_PREFIX + draftId);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PublicDraftCreative;
  } catch {
    return null;
  }
}

export function updateDraft(draftId: string, patch: Partial<PublicDraftCreative>): PublicDraftCreative | null {
  const cur = loadDraft(draftId);
  if (!cur) return null;
  const next = { ...cur, ...patch };
  sessionStorage.setItem(KEY_PREFIX + draftId, JSON.stringify(next));
  return next;
}

export function deleteDraft(draftId: string) {
  sessionStorage.removeItem(KEY_PREFIX + draftId);
}


