import type { LegalDocument } from '../components/shared/legal-document';

// Shared between the rider and driver apps — one privacy policy to maintain.
// Placeholder copy; real policy to be supplied by the client.
export const privacyPolicy: LegalDocument = {
  title: 'Privacy Policy',
  app: 'SheDrives',
  effectiveDate: 'June 2025 | Nigeria',
  sections: [
    {
      number: '1',
      title: 'OVERVIEW',
      blocks: [
        {
          type: 'p',
          text: 'This Privacy Policy explains how SheDrives collects, uses, and protects your personal information. The full policy will be published here shortly.',
        },
      ],
    },
  ],
};
