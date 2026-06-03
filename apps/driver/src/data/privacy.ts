import type { LegalDocument } from '@shedrives/ui/components/shared/legal-document';

// Placeholder — real privacy policy copy to be supplied by the client.
export const driverPrivacy: LegalDocument = {
  title: 'Privacy Policy',
  app: 'SheDrives Drivers App',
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
