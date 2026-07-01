import type { LegalDocument } from '@shedrives/ui/components/shared/legal-document';

// Source: client "Terms and Conditions For Drivers" (June 2026). Adapted to the
// live app where the doc described a model the app doesn't run: SheDrives takes
// NO per-trip commission and does NOT collect/pay out fares — Riders pay the
// Driver-Partner DIRECTLY, and access to the Platform is via a SheDrives
// SUBSCRIPTION (the driver keeps 100% of fares). Tiers are SheGo/SheComfort/
// SheElite only; sign-in is passwordless (phone OTP); all contact points use the
// official support@shedrivesng.com mailbox.
export const driverTerms: LegalDocument = {
  title: 'Terms & Conditions',
  app: 'SheDrives Drivers App',
  effectiveDate: 'June 2026 | Nigeria',
  sections: [
    {
      number: '1',
      title: 'Acceptance of Terms',
      blocks: [
        {
          type: 'p',
          text: 'These Terms are a legally binding agreement between you (the “Driver-Partner”) and SheDrives Limited (RC 9225367) (“SheDrives”, “we”, “us”, or “our”).',
        },
        {
          type: 'p',
          text: 'By registering on the SheDrives Drivers App (“the App”), you confirm you have read, understood, and agreed to these Terms. If you do not agree, do not use the App.',
        },
        {
          type: 'p',
          text: 'These Terms are governed by Nigerian law, including the Federal Competition and Consumer Protection Act 2018 (FCCPA), the Nigeria Data Protection Act 2023 (NDPA), and the Arbitration and Mediation Act 2023 (AMA).',
        },
      ],
    },
    {
      number: '2',
      title: 'Key Definitions',
      blocks: [
        {
          type: 'cards',
          items: [
            { title: 'App', lines: [{ text: 'The SheDrives mobile application available on iOS and Android.' }] },
            {
              title: 'Driver-Partner',
              lines: [{ text: 'An independent, self-employed female contractor who uses the Platform to offer transportation services to Riders.' }],
            },
            {
              title: 'Platform',
              lines: [{ text: 'SheDrives’ full technology system - the App, dashboards, and any other tools we make available.' }],
            },
            { title: 'Rider', lines: [{ text: 'A person who uses the Platform to request and receive transportation services.' }] },
            { title: 'Trip', lines: [{ text: 'A single completed or attempted journey arranged through the Platform.' }] },
            { title: 'FRSC', lines: [{ text: 'The Federal Road Safety Corps.' }] },
            { title: 'NRS', lines: [{ text: 'The Nigeria Revenue Service.' }] },
            { title: 'FCCPA', lines: [{ text: 'Federal Competition and Consumer Protection Act 2018.' }] },
            { title: 'NDPA', lines: [{ text: 'Nigeria Data Protection Act 2023.' }] },
          ],
        },
      ],
    },
    {
      number: '3',
      title: 'Your Status - You Are Not an Employee',
      blocks: [
        {
          type: 'callout',
          tone: 'info',
          title: 'Important',
          text: 'You are an independent, self-employed contractor. You are NOT an employee, worker, agent, or partner of SheDrives. SheDrives is a technology platform, not a transport company.',
        },
        { type: 'p', text: 'This means:' },
        {
          type: 'bullets',
          items: [
            'You set your own working hours and can decline any Trip request.',
            'You may use other ride-hailing platforms at the same time.',
            'SheDrives does not guarantee a minimum number of Trips or a minimum income.',
            'You are responsible for your own tax obligations, vehicle maintenance, and insurance.',
            'Nothing in these Terms creates an employment relationship.',
          ],
        },
      ],
    },
    {
      number: '4',
      title: 'Who Can Join as a Driver-Partner',
      blocks: [
        { type: 'subheading', number: '4.1', text: 'Personal Requirements' },
        {
          type: 'bullets',
          items: [
            'You must be female. SheDrives is an exclusively female-driver platform.',
            'You must be at least 21 years of age.',
            'You must hold a valid Nigerian driver’s licence (FRSC-issued) for your vehicle category.',
            'You must have at least 2 years of active driving experience.',
            'You must have no criminal convictions for violence, sexual offences, fraud, or drug-related offences.',
            'You must be physically and mentally fit to drive safely.',
          ],
        },
        { type: 'subheading', number: '4.2', text: 'Vehicle Requirements' },
        {
          type: 'cards',
          items: [
            { title: 'Vehicle age', lines: [{ text: 'Not more than 10 years old from the year of manufacture.' }] },
            { title: 'Roadworthiness', lines: [{ text: 'Current VIO certificate and valid vehicle registration documents.' }] },
            {
              title: 'Insurance',
              lines: [{ text: 'Valid compulsory third-party motor vehicle insurance (at minimum). Certain service categories may require comprehensive insurance.' }],
            },
            { title: 'Operating permit', lines: [{ text: 'Valid Hackney Permit or equivalent permit for your area.' }] },
            { title: 'Vehicle inspection', lines: [{ text: 'Must pass SheDrives’ onboarding vehicle inspection.' }] },
            { title: 'Cleanliness', lines: [{ text: 'Clean, hygienic, and maintained to a standard suitable for carrying passengers.' }] },
          ],
        },
        { type: 'subheading', number: '4.3', text: 'Documents You Need to Provide' },
        {
          type: 'bullets',
          items: [
            'Valid National ID, International Passport, or Voter’s Card.',
            'Your National Identification Number (NIN) for identity verification.',
            'Valid Nigerian driver’s licence.',
            'Vehicle licence / registration certificate.',
            'Vehicle insurance certificate.',
            'Proof of address (utility bill or bank statement not older than 3 months).',
            'A clear passport photograph.',
            'Any additional documents SheDrives may require.',
          ],
        },
      ],
    },
    {
      number: '5',
      title: 'Onboarding & Verification',
      blocks: [
        { type: 'p', text: 'Before you can drive on the platform, you must complete our onboarding process:' },
        {
          type: 'bullets',
          items: [
            'Submit and verify all required documents.',
            'Pass a background check.',
            'Pass a vehicle inspection.',
            'Complete mandatory orientation and safety training.',
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Please note',
          text: 'SheDrives may decline any application without giving a reason. All approvals are at SheDrives’ sole discretion. SheDrives will periodically re-verify your documents. If any document lapses or is revoked, you will be suspended immediately until it is renewed.',
        },
      ],
    },
    {
      number: '6',
      title: 'Account Security',
      blocks: [
        {
          type: 'p',
          text: 'SheDrives is passwordless - you sign in with your phone number and a one-time code (OTP). Your account is personal to you. You must:',
        },
        {
          type: 'bullets',
          items: [
            'Keep your phone secure and never share your one-time code (OTP) with anyone.',
            'Contact us immediately at support@shedrivesng.com if you suspect your account has been accessed without your permission.',
            'Never allow another person to use your Driver-Partner account.',
          ],
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Warning',
          text: 'SheDrives will never ask for your one-time code (OTP) by email, phone, or SMS. Do not share it with anyone. Watch out for phishing and scam attempts.',
        },
      ],
    },
    {
      number: '7',
      title: 'Your Obligations as a Driver-Partner',
      blocks: [
        { type: 'subheading', number: '7.1', text: 'Service Standards' },
        { type: 'p', text: 'You must:' },
        {
          type: 'bullets',
          items: [
            'Be professional, courteous, and respectful to all Riders at all times.',
            'Arrive at pickup locations on time.',
            'Follow the route shown in the App, or the safest reasonable route if the Rider requests a change.',
            'Keep your vehicle clean, hygienic, and comfortable at all times.',
            'Ensure air conditioning or windows are working for passenger comfort.',
            'Only use a mobile phone with a hands-free device while driving.',
            'Not smoke, vape, or consume alcohol before or during any ride.',
            'Only carry passengers booked through the App.',
            'Never share your login credentials or allow another person to use your account.',
            'Collect only the fare shown in the App. Do not demand or accept extra payment beyond that fare.',
            'Report any safety incident, accident, or criminal activity to SheDrives immediately through the App or at support@shedrivesng.com.',
          ],
        },
        { type: 'subheading', number: '7.2', text: 'Safe and Lawful Driving' },
        { type: 'p', text: 'At all times you must:' },
        {
          type: 'bullets',
          items: [
            'Comply with the FRSC Highway Code and all Nigerian road traffic laws.',
            'Not drive under the influence of alcohol, drugs, or any substance that affects your ability to drive.',
            'Ensure every passenger is wearing a seatbelt before starting a Trip.',
            'Ensure children are in age-appropriate restraints.',
            'Not drive while fatigued, unwell, or otherwise unfit.',
            'Keep your mobile phone inactive (or hands-free only) while driving.',
          ],
        },
        { type: 'subheading', number: '7.3', text: 'Document & Insurance Compliance' },
        {
          type: 'p',
          text: 'You must keep all required licences, registrations, insurance policies, and permits active and valid at all times. You must notify SheDrives immediately if any document is suspended, revoked, or expires.',
        },
        { type: 'subheading', number: '7.4', text: 'Female-Only Commitment' },
        {
          type: 'callout',
          tone: 'danger',
          title: 'Zero Tolerance',
          text: 'SheDrives is exclusively a female-driver platform. Misrepresenting your gender during registration, or allowing a male to operate your account, is a serious breach of these Terms and will result in immediate and permanent deactivation.',
        },
      ],
    },
    {
      number: '8',
      title: 'Service Tiers',
      blocks: [
        {
          type: 'p',
          text: 'Your account is assigned a ride tier based on your vehicle and verification status. The tiers are:',
        },
        {
          type: 'cards',
          items: [
            {
              title: 'SheGo',
              lines: [{ text: 'Affordable everyday rides in standard vehicles. Immediate and scheduled bookings.' }],
            },
            {
              title: 'SheComfort',
              lines: [{ text: 'More comfortable rides in higher-rated cars. Immediate and scheduled bookings.' }],
            },
            {
              title: 'SheElite',
              lines: [{ text: 'Our premium tier - top-tier vehicles and drivers. Immediate and scheduled bookings.' }],
            },
          ],
        },
      ],
    },
    {
      number: '9',
      title: 'Fares & Payments',
      blocks: [
        { type: 'subheading', number: '9.1', text: 'How Fares Work' },
        {
          type: 'p',
          text: 'SheDrives sets the fares shown to Riders in the App, based on the ride tier and the time and distance of the Trip. The Rider pays you DIRECTLY - by cash or bank transfer - at the end of the Trip. SheDrives does not collect, hold, or process ride payments on your behalf.',
        },
        { type: 'subheading', number: '9.2', text: 'Your Earnings' },
        {
          type: 'callout',
          tone: 'info',
          title: 'You keep your fares',
          text: 'You keep 100% of the fares you collect from Riders. SheDrives does NOT take a per-trip commission. Because Riders pay you directly, SheDrives never deducts from your earnings.',
        },
        { type: 'subheading', number: '9.3', text: 'Platform Subscription' },
        {
          type: 'p',
          text: 'Access to the Platform requires an active SheDrives subscription. The available plans and their prices are shown in the App. Your subscription renews automatically until you cancel. If you cancel, you keep access until the end of your current paid period, after which your account becomes inactive until you subscribe again. You can view your payment history and manage your subscription in the App at any time.',
        },
        { type: 'subheading', number: '9.4', text: 'Your Tax Responsibilities' },
        {
          type: 'callout',
          tone: 'info',
          title: 'Important',
          text: 'You are solely responsible for declaring and paying all taxes on your income, including personal income tax and any applicable VAT. SheDrives does not deduct, remit, or file taxes on your behalf.',
        },
      ],
    },
    {
      number: '10',
      title: 'Ratings & Performance',
      blocks: [
        {
          type: 'p',
          text: 'Riders rate you after each completed Trip on a scale of 1 to 5 stars. Your average rating over a rolling 365-day period is visible to Riders before they accept a match, and is used by SheDrives to monitor platform quality.',
        },
        {
          type: 'p',
          text: 'You are expected to maintain the minimum rating threshold communicated during onboarding. If your rating falls below the threshold, we will:',
        },
        {
          type: 'bullets',
          items: [
            'Send you a formal notice with written feedback.',
            'Give you an opportunity to respond and improve.',
            'Provide performance improvement resources and guidance.',
            'Move to temporary suspension or permanent deactivation if standards are not met.',
          ],
        },
        {
          type: 'p',
          text: 'SheDrives will always give you notice and an opportunity to respond before any deactivation based on ratings.',
        },
      ],
    },
    {
      number: '11',
      title: 'Prohibited Conduct',
      blocks: [
        {
          type: 'p',
          text: 'The following are strictly prohibited and may result in immediate account deactivation and/or referral to law enforcement:',
        },
        {
          type: 'bullets',
          items: [
            'Demanding or accepting payment above the fare shown in the App.',
            'Asking Riders to book rides outside the SheDrives platform.',
            'Any form of harassment, verbal abuse, threatening behaviour, or intimidation toward Riders or anyone else.',
            'Recording a Rider or anyone in the vehicle without their explicit consent.',
            'Sharing, falsifying, or manipulating trip data, GPS information, or ride records.',
            'Carrying passengers not booked through the App.',
            'Abandoning a Rider mid-trip without a valid reason.',
            'Using the App while your account is suspended.',
            'Providing false information during registration or any update.',
            'Operating an unlicensed, uninsured, or unroadworthy vehicle.',
            'Impersonating another person or creating a false account.',
            'Tampering with the ratings system or soliciting ratings from Riders.',
            'Using the Platform for any unlawful purpose.',
          ],
        },
      ],
    },
    {
      number: '12',
      title: 'Privacy & Data Protection',
      blocks: [
        {
          type: 'p',
          text: 'SheDrives collects and uses your personal data in accordance with the Nigeria Data Protection Act 2023 (NDPA) and our Privacy Policy. Data we collect includes:',
        },
        {
          type: 'bullets',
          items: [
            'Your name, gender, date of birth, and contact details.',
            'Government-issued ID documents and your NIN.',
            'Vehicle information and inspection records.',
            'Location data (during active Trips only).',
            'Trip history and performance data.',
            'Your bank account details (so Riders can pay you directly).',
          ],
        },
        {
          type: 'p',
          text: 'Your data is stored securely and used only for platform operations. You have rights over your data under the NDPA 2023, including the right to access, correct, delete, or transfer it. To exercise these rights, contact our Data Protection Officer at support@shedrivesng.com.',
        },
      ],
    },
    {
      number: '13',
      title: 'Our Liability to You',
      blocks: [
        { type: 'p', text: 'SheDrives provides a technology intermediation platform. We are not liable for:' },
        {
          type: 'bullets',
          items: [
            'Accidents, injuries, or property damage arising from your operation of a vehicle.',
            'Traffic violations or fines you incur during rides.',
            'Mechanical failures of your vehicle.',
            'Loss of earnings due to platform downtime, low demand, or account suspension.',
            'Any indirect, special, or consequential loss.',
          ],
        },
        {
          type: 'p',
          text: 'To the maximum extent permitted by Nigerian law, SheDrives’ total liability to any Driver-Partner shall not exceed the total subscription fees paid by that Driver-Partner in the 3 months before the event giving rise to the claim.',
        },
      ],
    },
    {
      number: '14',
      title: 'Your Indemnification Obligations',
      blocks: [
        {
          type: 'p',
          text: 'You agree to protect SheDrives against any claims, losses, or costs (including legal fees) that arise from:',
        },
        {
          type: 'bullets',
          items: [
            'Your breach of these Terms or any Nigerian law.',
            'Your unlawful or unauthorised use of the Platform.',
            'False or misleading information you provided to SheDrives or a Rider.',
            'Any third-party claim relating to your conduct on the Platform.',
          ],
        },
      ],
    },
    {
      number: '15',
      title: 'Force Majeure',
      blocks: [
        {
          type: 'p',
          text: 'Neither party is responsible for delays or failures caused by events outside their reasonable control, such as natural disasters, war, government orders, pandemics, or utility failures. If this happens, the affected party must notify the other as soon as possible and take reasonable steps to resolve the situation.',
        },
      ],
    },
    {
      number: '16',
      title: 'Account Suspension & Deactivation',
      blocks: [
        { type: 'subheading', number: '16.1', text: 'Temporary Suspension' },
        { type: 'p', text: 'SheDrives may temporarily suspend your account while investigating:' },
        {
          type: 'bullets',
          items: [
            'Safety incidents or complaints.',
            'Unusual account activity.',
            'Expired or lapsed documents.',
          ],
        },
        {
          type: 'p',
          text: 'During a suspension, you may be unable to access the Platform. We will notify you as soon as the investigation is concluded.',
        },
        { type: 'subheading', number: '16.2', text: 'Permanent Deactivation' },
        { type: 'p', text: 'SheDrives may permanently deactivate your account for:' },
        {
          type: 'bullets',
          items: [
            'Verified harassment, assault, or criminal behaviour.',
            'Gender misrepresentation or account sharing.',
            'Fraudulent activity.',
            'Repeated or serious breach of these Terms.',
            'A criminal conviction relevant to passenger safety.',
          ],
        },
        {
          type: 'callout',
          tone: 'danger',
          title: 'Zero Tolerance',
          text: 'Sexual harassment, sexual assault, physical violence, or any criminal conduct will result in immediate permanent deactivation and a report to the Nigerian Police Force. SheDrives will cooperate fully with any investigation.',
        },
        { type: 'subheading', number: '16.3', text: 'Notice & Your Right to Appeal' },
        {
          type: 'p',
          text: 'For deactivations other than zero-tolerance offences:',
        },
        {
          type: 'bullets',
          items: [
            'You will receive 7 days’ written notice where minimum performance standards are consistently not met (after a prior warning).',
            'You will receive 14 days’ written notice for other non-misconduct reasons.',
            'You have the right to appeal any suspension or deactivation within 14 days of receiving notice.',
            'Submit your appeal by email to support@shedrivesng.com with the reasons and any supporting evidence.',
            'SheDrives will acknowledge your appeal within 5 business days and respond fully within 14 business days.',
          ],
        },
      ],
    },
    {
      number: '17',
      title: 'Dispute Resolution',
      blocks: [
        { type: 'subheading', text: 'Step 1 - Contact Us First' },
        {
          type: 'p',
          text: 'If you have a complaint, contact SheDrives first. We will acknowledge within 24 hours and aim to resolve within 10 business days. Contact us in the App or at support@shedrivesng.com.',
        },
        { type: 'subheading', text: 'Step 2 - Negotiation' },
        {
          type: 'p',
          text: 'If the complaint is not resolved, both parties will try to resolve it through good-faith discussion within 30 days of a written notice of dispute.',
        },
        { type: 'subheading', text: 'Step 3 - Mediation & Arbitration' },
        {
          type: 'p',
          text: 'If negotiation fails, either party may refer the matter to mediation. If mediation does not resolve it within a further 30 days, the dispute will be settled by binding arbitration under the Arbitration and Mediation Act 2023 (AMA). The seat of arbitration is Lagos, Nigeria, and the language is English. The arbitral award is final and binding. Nothing here prevents either party from seeking urgent court relief in Nigeria if necessary.',
        },
        {
          type: 'p',
          text: 'Governing Law: These Terms are governed by the laws of the Federal Republic of Nigeria.',
        },
      ],
    },
    {
      number: '18',
      title: 'Changes to These Terms',
      blocks: [
        {
          type: 'p',
          text: 'SheDrives may update these Terms at any time. For important changes, we will notify you at least 14 days before they take effect via the App or by email. Minor corrections may take effect immediately. Your continued use of the App after the effective date means you accept the updated Terms.',
        },
        {
          type: 'p',
          text: 'If you do not agree with any change, stop using the App and email support@shedrivesng.com to close your account.',
        },
      ],
    },
    {
      number: '19',
      title: 'General Provisions',
      blocks: [
        {
          type: 'bullets',
          items: [
            'Entire Agreement. These Terms, together with the Privacy Policy, are the full agreement between you and SheDrives for your use of the Platform.',
            'Severability. If any part of these Terms is found to be unenforceable, the rest of the Terms continue to apply.',
            'No Waiver. If SheDrives does not enforce a right under these Terms, that does not mean the right is waived.',
            'No Assignment. You may not transfer your rights or obligations under these Terms without SheDrives’ written consent.',
            'Language. These Terms are written in English. If translated, the English version prevails.',
            'Relationship. These Terms do not create an employment, partnership, or agency relationship between you and SheDrives.',
          ],
        },
      ],
    },
    {
      number: '20',
      title: 'Contact Directory',
      blocks: [
        {
          type: 'cards',
          items: [
            { title: 'General Driver Support', lines: [{ text: 'support@shedrivesng.com · In-app Help chat' }] },
            { title: 'Safety Helpline (24/7)', lines: [{ text: 'support@shedrivesng.com' }] },
            { title: 'Data Protection Officer', lines: [{ text: 'support@shedrivesng.com' }] },
            { title: 'Instagram', lines: [{ text: '@shedrivesng' }] },
            { title: 'FRSC (Road Safety)', lines: [{ text: 'frsc.gov.ng' }] },
            { title: 'Nigerian Police Emergency', lines: [{ text: '199' }] },
            { title: 'NEMA Emergency', lines: [{ text: '112' }] },
          ],
        },
      ],
    },
  ],
  closing:
    'By registering on the SheDrives Drivers App, you confirm that you have read, understood, and agreed to these Terms and Conditions.',
};
