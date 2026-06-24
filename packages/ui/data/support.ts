// Shared Help & Support content for BOTH apps (rider + driver), so contact
// details and FAQs stay identical and are maintained in one place. The
// HelpSupportContent component renders this; each app just wraps it in its own
// screen header.

// SheDrives support line. The WhatsApp/dial numbers are the same line in
// international format (Nigeria +234, dropping the leading 0).
export const SUPPORT = {
  phoneDisplay: '0904 842 3033',
  phoneDial: '+2349048423033',
  whatsapp: '2349048423033',
  email: 'support@shedrivesng.com',
};

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

// Phrased to suit riders and drivers alike (referrals/payment model match the
// current product: riders pay drivers directly; SOS alerts trusted contacts).
export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'safety',
    question: 'How does SheDrives keep me safe?',
    answer:
      'SheDrives is women-only: every rider and driver is verified through our ID and (for drivers) vehicle and background checks. You can share your live trip with trusted contacts and tap the SOS button at any time to text them your live location instantly.',
  },
  {
    id: 'payment',
    question: 'How does payment work?',
    answer:
      'Riders pay drivers directly after each ride — by cash or bank transfer. SheDrives is a marketplace and does not hold or process your money.',
  },
  {
    id: 'cancel',
    question: 'Can a ride be cancelled?',
    answer:
      'Yes. A ride can be cancelled before pickup without a fee. Cancelling after pickup, or descheduling a booked ride close to its time, may incur a small charge.',
  },
  {
    id: 'issue',
    question: 'What if I have a problem during a ride?',
    answer:
      'Reach our team any time through the contact options below, or use the in-app report option after a ride. We take every report seriously.',
  },
];
