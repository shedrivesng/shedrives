import type { LegalDocument } from '@shedrives/ui/components/shared/legal-document';

// Source: client "Terms and Conditions For Riders" (June 2026). Adapted to the
// live app where the doc described features that don't exist yet: riders pay the
// Driver-Partner DIRECTLY (no SheDrives wallet / card processing / coupons), the
// tiers are SheGo/SheComfort/SheElite only (no SheExec/Airport/School/etc.), and
// the app is passwordless (phone OTP). All contact points use the official
// support@shedrivesng.com mailbox.
export const riderTerms: LegalDocument = {
  title: 'Terms & Conditions',
  app: 'SheDrives Riders App',
  effectiveDate: 'June 2026 | Nigeria',
  sections: [
    {
      number: '1',
      title: 'Acceptance of Terms',
      blocks: [
        {
          type: 'p',
          text: 'These Terms are a legally binding agreement between you (the “Rider”) and SheDrives Limited (RC 9225367) (“SheDrives”, “we”, “us”, or “our”).',
        },
        {
          type: 'p',
          text: 'By downloading, registering, or using the SheDrives Riders App (“the App”), you confirm you have read, understood, and agreed to these Terms. If you do not agree, do not use the App.',
        },
        {
          type: 'p',
          text: 'These Terms are governed by Nigerian law, including the Federal Competition and Consumer Protection Act 2018 (FCCPA), the Nigeria Data Protection Act 2023 (NDPA), and the Arbitration and Mediation Act 2023 (AMA).',
        },
      ],
    },
    {
      number: '2',
      title: 'About SheDrives',
      blocks: [
        {
          type: 'p',
          text: 'SheDrives is a technology platform that connects passengers with verified, female-only drivers across Nigeria. We are an intermediary, not a transport company.',
        },
        {
          type: 'bullets',
          items: [
            'All drivers on our platform are independent contractors, not SheDrives employees.',
            'Every driver is female, verified, trained, and has passed a background check.',
            'This female-only driver model is a core feature of our service and will not change.',
          ],
        },
      ],
    },
    {
      number: '3',
      title: 'Key Definitions',
      blocks: [
        {
          type: 'cards',
          items: [
            { title: 'App', lines: [{ text: 'The SheDrives mobile application available on iOS and Android.' }] },
            {
              title: 'Driver-Partner',
              lines: [{ text: 'An independent, self-employed female contractor offering transportation services through the Platform.' }],
            },
            {
              title: 'Platform',
              lines: [{ text: 'SheDrives’ full technology system — the App, dashboards, and any tools we make available.' }],
            },
            { title: 'Rider', lines: [{ text: 'A person who uses the Platform to request and receive transportation services.' }] },
            { title: 'Trip', lines: [{ text: 'A single completed or attempted journey arranged through the Platform.' }] },
            { title: 'FCCPA', lines: [{ text: 'Federal Competition and Consumer Protection Act 2018.' }] },
            { title: 'NDPA', lines: [{ text: 'Nigeria Data Protection Act 2023.' }] },
            { title: 'FRSC', lines: [{ text: 'The Federal Road Safety Corps.' }] },
          ],
        },
      ],
    },
    {
      number: '4',
      title: 'Who Can Use the Riders App',
      blocks: [
        { type: 'p', text: 'To use the SheDrives Riders App, you must:' },
        {
          type: 'bullets',
          items: [
            'Be at least 18 years of age. If you are aged 16 or 17, a parent or legal guardian must register and accept these Terms on your behalf.',
            'Provide accurate and complete registration information.',
            'Have a valid Nigerian phone number.',
            'Not have been previously suspended or removed from the SheDrives platform.',
          ],
        },
      ],
    },
    {
      number: '5',
      title: 'Account Registration & Security',
      blocks: [
        { type: 'subheading', number: '5.1', text: 'Creating Your Account' },
        {
          type: 'p',
          text: 'You must create an account to use the App. You agree to provide truthful information and keep your details up to date. Each person may only hold one active Rider account. Creating multiple accounts to get around a suspension is not allowed.',
        },
        { type: 'subheading', number: '5.2', text: 'Keeping Your Account Safe' },
        {
          type: 'p',
          text: 'SheDrives is passwordless — you sign in with your phone number and a one-time code (OTP). Your account is personal to you. You must:',
        },
        {
          type: 'bullets',
          items: [
            'Keep your phone secure and never share your one-time code (OTP) with anyone.',
            'Contact SheDrives immediately at support@shedrivesng.com if you suspect unauthorised access to your account.',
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
      number: '6',
      title: 'Services Available to Riders',
      blocks: [
        {
          type: 'p',
          text: 'SheDrives offers the following ride tiers through the Platform. Availability may vary by location.',
        },
        {
          type: 'cards',
          items: [
            {
              title: 'SheGo',
              lines: [
                { text: 'Affordable rides for everyday trips.' },
                { label: 'Features', text: 'Standard vehicles; immediate and scheduled bookings.' },
              ],
            },
            {
              title: 'SheComfort',
              lines: [
                { text: 'More comfortable rides in higher-rated cars with top-rated drivers.' },
                { label: 'Features', text: 'Premium cars; immediate and scheduled bookings.' },
              ],
            },
            {
              title: 'SheElite',
              lines: [
                { text: 'Our premium tier for the highest level of comfort.' },
                { label: 'Features', text: 'Top-tier vehicles and drivers; immediate and scheduled bookings.' },
              ],
            },
          ],
        },
        {
          type: 'p',
          text: 'SheDrives is committed to accessibility. If you need a particular vehicle type or adaptation, please indicate this in your booking or contact support@shedrivesng.com in advance and we will do our best to help.',
        },
      ],
    },
    {
      number: '7',
      title: 'Booking a Ride',
      blocks: [
        { type: 'subheading', number: '7.1', text: 'How to Book' },
        {
          type: 'p',
          text: 'To book a Trip: open the App, enter your destination, confirm your pickup point, and review the estimated fare. Tap ‘Book Ride’ and we will match you with a nearby Driver-Partner.',
        },
        { type: 'subheading', number: '7.2', text: 'After Booking' },
        {
          type: 'p',
          text: 'Once a Driver-Partner accepts your request, the App shows you their name, photo, vehicle make and model, and registration plate. You can track their arrival in real time and message them through in-app chat — your personal phone number is never shared.',
        },
        { type: 'subheading', number: '7.3', text: 'Booking is Binding' },
        {
          type: 'p',
          text: 'When a Driver-Partner accepts your Trip, a binding agreement is formed between you and the Driver-Partner. SheDrives is not a party to that agreement but facilitates it through the Platform.',
        },
        { type: 'subheading', number: '7.4', text: 'Scheduled Trips' },
        {
          type: 'p',
          text: 'You can schedule a ride in advance for a specific date and time. We will work to match you with a Driver-Partner ahead of your pickup.',
        },
      ],
    },
    {
      number: '8',
      title: 'Fares, Pricing & Payment',
      blocks: [
        { type: 'subheading', number: '8.1', text: 'How Your Fare Is Calculated' },
        {
          type: 'p',
          text: 'Your fare is based on the ride tier you choose and the estimated time and distance of your Trip. You always see an estimated fare before you confirm your booking, and time spent in heavy traffic is charged at a reduced rate. You do not have to book if the price does not suit you.',
        },
        { type: 'subheading', number: '8.2', text: 'How You Pay' },
        {
          type: 'p',
          text: 'You pay your Driver-Partner directly at the end of the Trip. SheDrives is a marketplace and does not hold, collect, or process ride payments.',
        },
        {
          type: 'cards',
          items: [
            { title: 'Cash', lines: [{ text: 'Pay your Driver-Partner in cash at the end of your Trip.' }] },
            { title: 'Bank Transfer', lines: [{ text: 'Transfer the fare directly to your Driver-Partner after the Trip.' }] },
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Good to know',
          text: 'Because payment goes straight to your Driver-Partner, SheDrives never holds your ride money and cannot deduct it from a card or wallet.',
        },
        { type: 'subheading', number: '8.3', text: 'Receipts' },
        {
          type: 'p',
          text: 'A summary of every completed Trip, including the fare, is saved in the App.',
        },
        { type: 'subheading', number: '8.4', text: 'Fare Disputes' },
        {
          type: 'p',
          text: 'If you believe a fare was calculated incorrectly, raise it with your Driver-Partner first. You can also report it in the App or by emailing support@shedrivesng.com within 7 days of the Trip, and we will help mediate and respond within 5 business days.',
        },
      ],
    },
    {
      number: '9',
      title: 'Your Responsibilities as a Rider',
      blocks: [
        { type: 'subheading', number: '9.1', text: 'General Conduct' },
        {
          type: 'p',
          text: 'SheDrives expects all Riders to treat Driver-Partners and other users with dignity and respect. As a Rider, you must:',
        },
        {
          type: 'bullets',
          items: [
            'Wear your seatbelt throughout every Trip, as required by the FRSC Highway Code.',
            'Ensure any children travelling with you are properly secured in age-appropriate restraints.',
            'Be at your confirmed pickup location within the waiting time shown in the App.',
            'Not bring animals into a vehicle without first checking with the Driver-Partner.',
            'Not consume food or drink in a way that soils the vehicle.',
            'Not smoke, vape, or use tobacco products in any vehicle.',
          ],
        },
        { type: 'subheading', number: '9.2', text: 'Prohibited Conduct' },
        {
          type: 'p',
          text: 'The following conduct is strictly prohibited and will result in account suspension or termination:',
        },
        {
          type: 'bullets',
          items: [
            'Harassment, verbal abuse, threatening behaviour, or intimidation directed at a Driver-Partner or anyone else.',
            'Recording a Driver-Partner or anyone else in the vehicle without their explicit consent.',
            'Transporting illegal substances, weapons, or contraband.',
            'Requesting or encouraging a Driver-Partner to break road traffic laws.',
            'Any conduct that endangers the safety of the Driver-Partner, other passengers, or third parties.',
            'Allowing more passengers than the vehicle’s stated capacity.',
          ],
        },
        { type: 'subheading', number: '9.3', text: 'Zero Tolerance' },
        {
          type: 'callout',
          tone: 'danger',
          title: 'Zero Tolerance',
          text: 'Sexual harassment, sexual assault, physical violence, or any criminal conduct will result in immediate permanent account deactivation and a report to the Nigerian Police Force. SheDrives will cooperate fully with any investigation.',
        },
        { type: 'subheading', number: '9.4', text: 'Children Travelling Alone' },
        {
          type: 'p',
          text: 'You may not use the Platform to book a Trip for a child under 18 travelling without a responsible adult.',
        },
      ],
    },
    {
      number: '10',
      title: 'Ratings & Feedback',
      blocks: [
        {
          type: 'p',
          text: 'After each completed Trip, you and your Driver-Partner can rate each other on a scale of 1 to 5 stars. Ratings are used to maintain service quality and inform future matching.',
        },
        {
          type: 'bullets',
          items: [
            'Please rate based on your genuine experience. Ratings given in bad faith or to manipulate the Platform may be removed.',
            'Consistently low ratings may result in warnings or account suspension.',
            'Where either party gives a 1-star rating, they can choose to ‘Block Future Requests’, and you will not be matched again.',
            'Driver-Partners who rate a Rider 1 to 3 stars are required to provide written feedback.',
          ],
        },
        {
          type: 'p',
          text: 'Your average rating over a rolling 365-day period determines your eligibility to continue using the Platform.',
        },
      ],
    },
    {
      number: '11',
      title: 'Safety Features',
      blocks: [
        { type: 'p', text: 'SheDrives builds the following safety tools into the App for every Rider:' },
        {
          type: 'cards',
          items: [
            {
              title: 'SOS Button',
              lines: [{ text: 'One tap shares your live location and trip details with your registered emergency contacts.' }],
            },
            {
              title: 'Share My Trip',
              lines: [{ text: 'Share a real-time link to your route and driver details with any contact via SMS, WhatsApp, or email during a Trip.' }],
            },
            {
              title: 'Driver Verification',
              lines: [{ text: 'See your Driver-Partner’s name, photo, vehicle details, and plate number before they arrive. Always verify these match before getting in the vehicle.' }],
            },
            {
              title: 'In-app Chat',
              lines: [{ text: 'Message your Driver-Partner in the App without sharing your personal phone number.' }],
            },
            { title: '24/7 Safety Helpline', lines: [{ text: 'support@shedrivesng.com' }] },
          ],
        },
        {
          type: 'p',
          text: 'All Driver-Partners undergo background checks, document verification, and licence validation before being onboarded. Credentials are periodically re-verified, and a Driver-Partner with a lapsed document is suspended immediately until valid documentation is confirmed.',
        },
      ],
    },
    {
      number: '12',
      title: 'Your Consumer Rights',
      blocks: [
        {
          type: 'p',
          text: 'As a consumer using SheDrives, you have rights under the Federal Competition and Consumer Protection Act 2018 (FCCPA), including the right to:',
        },
        {
          type: 'bullets',
          items: [
            'Receive services of a quality that meets reasonable expectations.',
            'Receive accurate and transparent information about fares, cancellation fees, and any applicable charges.',
            'Seek redress for defective or unsatisfactory services.',
            'Be protected from unfair trading practices and misleading representations.',
            'Lodge a complaint with the FCCPC at fccpc.gov.ng at any time.',
          ],
        },
        {
          type: 'p',
          text: 'Nothing in these Terms removes or limits your rights under the FCCPA. If any part of these Terms conflicts with your FCCPA rights, your FCCPA rights prevail.',
        },
      ],
    },
    {
      number: '13',
      title: 'Lost Property',
      blocks: [
        {
          type: 'p',
          text: 'If you leave something in a vehicle, contact SheDrives as soon as possible through the App or at support@shedrivesng.com. We will try to put you in contact with your Driver-Partner to arrange collection.',
        },
        {
          type: 'bullets',
          items: [
            'SheDrives is not liable for lost or stolen items.',
            'SheDrives may charge a reasonable fee to facilitate the return of property.',
            'SheDrives is not responsible for perishable items, cash, or items of significant value left in a vehicle.',
          ],
        },
      ],
    },
    {
      number: '14',
      title: 'Privacy & Data Protection',
      blocks: [
        {
          type: 'p',
          text: 'SheDrives collects and uses your personal data in accordance with the Nigeria Data Protection Act 2023 (NDPA) and our Privacy Policy. Data we collect includes:',
        },
        {
          type: 'bullets',
          items: [
            'Your name, phone number, and email address.',
            'Location data (during active Trips only).',
            'Trip history.',
            'Device information.',
          ],
        },
        {
          type: 'p',
          text: 'We do not sell your personal data to third parties. You have rights under the NDPA 2023, including the right to access, correct, delete, or transfer your data. To exercise these rights, contact our Data Protection Officer at support@shedrivesng.com.',
        },
      ],
    },
    {
      number: '15',
      title: 'Our Liability to You',
      blocks: [
        { type: 'p', text: 'SheDrives is a technology intermediary. We are not liable for:' },
        {
          type: 'bullets',
          items: [
            'Actions, omissions, or negligence of Driver-Partners.',
            'Loss or damage to personal belongings during a Trip.',
            'Delays caused by traffic, weather, or circumstances outside our control.',
            'Any indirect, incidental, or consequential loss arising from use of the App.',
          ],
        },
        {
          type: 'p',
          text: 'To the maximum extent permitted by Nigerian law, SheDrives’ total liability to any Rider shall not exceed the total amount you paid for the specific Trip giving rise to the claim.',
        },
      ],
    },
    {
      number: '16',
      title: 'Account Suspension & Termination',
      blocks: [
        { type: 'subheading', number: '16.1', text: 'You Can Close Your Account Anytime' },
        {
          type: 'p',
          text: 'You may delete your account at any time through the App settings or by emailing support@shedrivesng.com. Closing your account does not remove any outstanding payment obligations.',
        },
        { type: 'subheading', number: '16.2', text: 'When SheDrives May Suspend or Terminate Your Account' },
        {
          type: 'p',
          text: 'SheDrives may suspend or close your account, with 14 days’ prior notice, if your usage pattern changes significantly or for other non-misconduct reasons. SheDrives may suspend or close your account immediately, without notice, for:',
        },
        {
          type: 'bullets',
          items: [
            'Fraud, misrepresentation, or dishonest conduct.',
            'Repeated or serious breach of these Terms.',
            'Harassment, abuse, or unsafe conduct toward Driver-Partners.',
            'Creating multiple accounts.',
            'Using the Platform for unlawful purposes.',
          ],
        },
        {
          type: 'callout',
          tone: 'danger',
          title: 'Zero Tolerance',
          text: 'Any form of sexual harassment, physical assault, or criminal conduct will result in immediate permanent ban and a report to the Nigerian Police Force.',
        },
      ],
    },
    {
      number: '17',
      title: 'Dispute Resolution',
      blocks: [
        { type: 'subheading', text: 'Step 1 — Contact Us First' },
        {
          type: 'p',
          text: 'If you have a complaint, contact SheDrives first. We will acknowledge within 24 hours and aim to resolve within 10 business days. Contact us in the App or at support@shedrivesng.com. You may also refer a consumer complaint to the FCCPC at fccpc.gov.ng at any time.',
        },
        { type: 'subheading', text: 'Step 2 — Negotiation' },
        {
          type: 'p',
          text: 'If the complaint is not resolved, both parties will try to resolve it through good-faith discussion within 30 days of a written notice of dispute.',
        },
        { type: 'subheading', text: 'Step 3 — Mediation & Arbitration' },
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
            { title: 'General Rider Support (24/7)', lines: [{ text: 'support@shedrivesng.com · In-app Help chat' }] },
            { title: 'Safety Helpline (24/7)', lines: [{ text: 'support@shedrivesng.com' }] },
            { title: 'Data Protection Officer', lines: [{ text: 'support@shedrivesng.com' }] },
            { title: 'Instagram', lines: [{ text: '@shedrivesng' }] },
            { title: 'FCCPC (Consumer Protection)', lines: [{ text: 'fccpc.gov.ng' }] },
            { title: 'NDPC (Data Protection)', lines: [{ text: 'ndpc.gov.ng' }] },
            { title: 'Nigerian Police Emergency', lines: [{ text: '199' }] },
            { title: 'NEMA Emergency', lines: [{ text: '112' }] },
          ],
        },
      ],
    },
  ],
  closing:
    'By using the SheDrives Riders App, you confirm that you have read, understood, and agreed to these Terms and Conditions.',
};
