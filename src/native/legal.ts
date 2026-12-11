import legal from '../content/legal.json';

/**
 * Contact address shown in the privacy policy, terms and account-deletion page.
 * Must be a real, monitored mailbox before release (both stores require it).
 */
export const LEGAL_CONTACT_EMAIL = 'support@runway.mn';

/**
 * Public URLs of the same documents (built from src/content/legal.json by
 * `npm run legal:build` into docs/). Enter these in Play Console / App Store Connect.
 */
export const LEGAL_BASE_URL = 'https://orshikhjargal1990-prog.github.io/Runway';
export const PRIVACY_POLICY_URL = `${LEGAL_BASE_URL}/privacy-policy.html`;
export const TERMS_URL = `${LEGAL_BASE_URL}/terms.html`;
export const DELETE_ACCOUNT_URL = `${LEGAL_BASE_URL}/delete-account.html`;

export type LegalDocKey = 'privacy' | 'terms' | 'deleteAccount';

export type LegalDoc = {
  title: string;
  intro: string;
  updatedAt: string;
  sections: { heading: string; items: string[] }[];
};

function fill(text: string) {
  return text.split('{{CONTACT_EMAIL}}').join(LEGAL_CONTACT_EMAIL);
}

export function getLegalDoc(key: LegalDocKey): LegalDoc {
  const doc = legal[key];
  return {
    title: doc.title,
    intro: fill(doc.intro),
    updatedAt: legal.updatedAt,
    sections: doc.sections.map(section => ({ heading: section.heading, items: section.items.map(fill) }))
  };
}
