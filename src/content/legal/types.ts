/**
 * Shared shape for structured legal documents, rendered by
 * `LegalPageLayout`. Keeping content as data means the layout owns typography
 * and accessibility while each policy owns its wording.
 */

export interface LegalParagraph {
  kind: 'paragraph';
  text: string;
}

export interface LegalList {
  kind: 'list';
  /** Rendered as an ordered list when true. */
  ordered?: boolean;
  items: string[];
}

export interface LegalCallout {
  kind: 'callout';
  title: string;
  text: string;
}

export type LegalBlock = LegalParagraph | LegalList | LegalCallout;

export interface LegalSection {
  id: string;
  heading: string;
  blocks: LegalBlock[];
}

export interface LegalDocument {
  title: string;
  description: string;
  /** Short plain-language summary shown above the numbered sections. */
  summary: string;
  lastUpdated: string;
  sections: LegalSection[];
}
