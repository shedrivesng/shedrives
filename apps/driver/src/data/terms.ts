import type { LegalDocument } from '@shedrives/ui/components/shared/legal-document';

export const driverTerms: LegalDocument = {
  title: 'Terms & Conditions',
  app: 'SheDrives Drivers App',
  effectiveDate: 'June 2025 | Nigeria',
  sections: [
    {
      number: '1',
      title: 'ACCEPTANCE OF TERMS',
      blocks: [
        {
          type: 'p',
          text: 'By registering and using the SheDrives Drivers App ("the App"), you agree to be bound by these Terms and Conditions ("Terms"). If you do not agree with any part of these Terms, you must not use the App.',
        },
        {
          type: 'p',
          text: 'These Terms constitute a legally binding agreement between you ("Driver") and SheDrives Nigeria ("SheDrives", "we", "us", or "our"). SheDrives reserves the right to amend these Terms at any time. Continued use of the App constitutes your acceptance of any updated Terms.',
        },
      ],
    },
    {
      number: '2',
      title: 'NATURE OF RELATIONSHIP',
      blocks: [
        { type: 'p', text: 'You acknowledge and agree that:' },
        {
          type: 'bullets',
          items: [
            'You are an independent contractor, NOT an employee, agent, or partner of SheDrives',
            'SheDrives provides a technology platform that connects you with Riders — it is not a transport company',
            'You are solely responsible for your tax obligations, vehicle maintenance, insurance, and compliance with all applicable Nigerian laws',
            'Nothing in these Terms shall be construed as creating an employment relationship between you and SheDrives',
          ],
        },
      ],
    },
    {
      number: '3',
      title: 'ELIGIBILITY REQUIREMENTS',
      blocks: [
        { type: 'p', text: 'To register and operate as a SheDrives Driver, you must:' },
        { type: 'subheading', number: '3.1', text: 'Personal Requirements' },
        {
          type: 'bullets',
          items: [
            'Be female (SheDrives is an exclusively female-driver platform)',
            'Be at least 21 years of age',
            "Hold a valid Nigerian driver's licence appropriate for the vehicle class",
            'Have a minimum of 2 years of active driving experience',
            'Have no criminal convictions related to violence, sexual offences, fraud, or drug-related offences',
            'Be physically and mentally fit to drive',
          ],
        },
        { type: 'subheading', number: '3.2', text: 'Vehicle Requirements' },
        {
          type: 'bullets',
          items: [
            'Vehicle must not be more than 10 years old from the year of manufacture',
            'Vehicle must be in good, roadworthy condition',
            'Must have valid vehicle registration documents (vehicle licence)',
            'Must have a valid Hackney Permit or equivalent operating permit',
            'Must carry valid third-party or comprehensive vehicle insurance',
            "Vehicle must pass SheDrives' onboarding inspection",
          ],
        },
        { type: 'subheading', number: '3.3', text: 'Documentation Required' },
        {
          type: 'bullets',
          items: [
            'Valid National ID, International Passport, or Voters Card',
            "Valid Nigerian driver's licence",
            'Vehicle licence/registration certificate',
            'Vehicle insurance certificate',
            'Proof of address (utility bill, bank statement not older than 3 months)',
            'Clear passport photograph',
            'Any additional documentation as required by SheDrives',
          ],
        },
      ],
    },
    {
      number: '4',
      title: 'ONBOARDING & VERIFICATION',
      blocks: [
        {
          type: 'p',
          text: "All prospective drivers must complete SheDrives' onboarding process, which includes:",
        },
        {
          type: 'bullets',
          items: [
            'Submission and verification of all required documents',
            'Background check',
            'Vehicle inspection',
            'Mandatory orientation and safety training',
          ],
        },
        {
          type: 'p',
          text: "SheDrives reserves the right to reject any application without providing a reason. Approval is at SheDrives' sole discretion.",
        },
      ],
    },
    {
      number: '5',
      title: 'DRIVER OBLIGATIONS',
      blocks: [
        { type: 'subheading', number: '5.1', text: 'Service Standards' },
        { type: 'p', text: 'As a SheDrives Driver, you agree to:' },
        {
          type: 'bullets',
          items: [
            'Maintain a professional, courteous, and respectful demeanour at all times with Riders',
            'Arrive at pickup locations on time and within the confirmed location',
            'Follow the route provided by the App or the most reasonable route if directed otherwise by the Rider',
            'Keep the vehicle clean, hygienic, and in a pleasant condition at all times',
            'Ensure the air conditioning or windows are functional for passenger comfort',
            'Not use your mobile phone while driving except with a hands-free device',
            'Not smoke, vape, or consume alcohol before or during any ride',
            'Not carry any passengers other than those booked through the App',
            'Not share your login credentials or allow another person to use your Driver account',
          ],
        },
        { type: 'subheading', number: '5.2', text: 'Safety Obligations' },
        {
          type: 'bullets',
          items: [
            'Obey all Nigerian Road Traffic Laws and regulations at all times',
            'Do not drive under the influence of alcohol, drugs, or any substance that impairs judgement',
            'Ensure all passengers wear seatbelts before commencing each trip',
            'Do not drive if you are fatigued, unwell, or otherwise unfit to drive',
            'Carry a functional mobile phone with the SheDrives Driver App active during working hours',
          ],
        },
        { type: 'subheading', number: '5.3', text: 'Female-Only Driver Commitment' },
        {
          type: 'p',
          text: 'You understand and agree that SheDrives is an exclusively female-driver platform. Misrepresenting your gender during registration or allowing a male to operate your registered account is a serious breach of these Terms and will result in immediate and permanent deactivation.',
        },
      ],
    },
    {
      number: '6',
      title: 'EARNINGS, FARES & PAYMENTS',
      blocks: [
        { type: 'subheading', number: '6.1', text: 'Fare Structure' },
        {
          type: 'p',
          text: 'Fares are determined by SheDrives based on distance, ride type, time, and demand. SheDrives may adjust the fare structure at any time with reasonable notice.',
        },
        { type: 'subheading', number: '6.2', text: 'Driver Earnings' },
        {
          type: 'p',
          text: "You will receive a percentage of the fare for each completed trip as specified in your Driver Agreement. SheDrives' service fee (commission) will be deducted from each fare before your earnings are remitted.",
        },
        { type: 'subheading', number: '6.3', text: 'Payout' },
        {
          type: 'p',
          text: 'Earnings are paid out to your registered bank account on a weekly basis or as otherwise agreed. You are responsible for providing accurate bank account details. SheDrives is not liable for failed payments due to incorrect banking information provided by you.',
        },
        { type: 'subheading', number: '6.4', text: 'Deductions' },
        {
          type: 'p',
          text: 'SheDrives reserves the right to deduct from your earnings in cases of:',
        },
        {
          type: 'bullets',
          items: [
            'Rider refunds caused by driver error or service failure',
            'Damage claims verified against the driver',
            'Any outstanding amounts owed to SheDrives',
          ],
        },
        { type: 'subheading', number: '6.5', text: 'Taxes' },
        {
          type: 'p',
          text: 'You are solely responsible for declaring and remitting all applicable taxes on your earnings to the Federal Inland Revenue Service (FIRS) or relevant state tax authority. SheDrives does not deduct or remit income tax on your behalf.',
        },
      ],
    },
    {
      number: '7',
      title: 'RATINGS & PERFORMANCE',
      blocks: [
        {
          type: 'p',
          text: 'SheDrives operates a rider-rating system. Your average rating reflects your service quality. Drivers are expected to maintain a minimum rating as communicated during onboarding.',
        },
        { type: 'p', text: 'Persistently low ratings may result in:' },
        {
          type: 'bullets',
          items: [
            'A formal performance review',
            'Mandatory retraining',
            'Temporary suspension',
            'Permanent deactivation from the platform',
          ],
        },
        {
          type: 'p',
          text: 'SheDrives will provide notice and an opportunity to respond before any deactivation based on ratings.',
        },
      ],
    },
    {
      number: '8',
      title: 'PROHIBITED CONDUCT',
      blocks: [
        {
          type: 'p',
          text: 'The following are strictly prohibited and may result in immediate account deactivation:',
        },
        {
          type: 'bullets',
          items: [
            'Accepting cash payments for rides booked through the App without authorisation',
            'Soliciting Riders to book rides outside the SheDrives platform',
            'Engaging in any form of harassment, verbal abuse, or threatening behaviour toward Riders',
            'Sharing or falsifying trip data, GPS information, or ride records',
            'Carrying unauthorised passengers (non-App booked)',
            'Abandoning a Rider mid-trip without valid cause',
            'Using the App while suspended',
            'Providing false information during registration or any subsequent update',
            'Operating an unlicensed, uninsured, or unroadworthy vehicle',
          ],
        },
      ],
    },
    {
      number: '9',
      title: 'INSURANCE & LIABILITY',
      blocks: [
        { type: 'subheading', number: '9.1', text: 'Your Insurance Obligation' },
        {
          type: 'p',
          text: 'You are required to maintain valid vehicle insurance (at minimum third-party) at all times. It is your responsibility to ensure your insurance policy covers commercial/hire vehicle use. SheDrives does not provide vehicle insurance for drivers.',
        },
        { type: 'subheading', number: '9.2', text: "Limitation of SheDrives' Liability" },
        { type: 'p', text: 'SheDrives is not liable for:' },
        {
          type: 'bullets',
          items: [
            'Accidents, injuries, or property damage arising from your operation of the vehicle',
            'Traffic violations or fines incurred during your rides',
            'Mechanical failures of your vehicle',
            'Loss of earnings due to platform downtime, low demand, or account suspension',
          ],
        },
        {
          type: 'p',
          text: "To the maximum extent permitted by Nigerian law, SheDrives' total liability to any Driver shall not exceed the total platform fees paid by that Driver in the 30 days preceding the event giving rise to the claim.",
        },
      ],
    },
    {
      number: '10',
      title: 'PRIVACY & DATA PROTECTION',
      blocks: [
        {
          type: 'p',
          text: 'SheDrives collects and processes your personal data in accordance with the Nigeria Data Protection Act (NDPA) 2023 and our Privacy Policy.',
        },
        { type: 'p', text: 'Data we collect includes:' },
        {
          type: 'bullets',
          items: [
            'Full name, gender, date of birth, contact details',
            'Government-issued identification documents',
            'Vehicle information and inspection records',
            'Location data (during active trips)',
            'Trip history, earnings, and performance data',
            'Bank account details (for payout purposes)',
          ],
        },
        {
          type: 'p',
          text: 'Your data is stored securely and used only for platform operations. For full details, visit our Privacy Policy at [Website coming soon].',
        },
      ],
    },
    {
      number: '11',
      title: 'ACCOUNT SUSPENSION & DEACTIVATION',
      blocks: [
        { type: 'subheading', number: '11.1', text: 'Temporary Suspension' },
        {
          type: 'p',
          text: 'SheDrives may temporarily suspend your account pending investigation of:',
        },
        {
          type: 'bullets',
          items: ['Safety incidents or complaints', 'Unusual account activity', 'Document expiry or non-renewal'],
        },
        { type: 'subheading', number: '11.2', text: 'Permanent Deactivation' },
        { type: 'p', text: 'SheDrives may permanently deactivate your account for:' },
        {
          type: 'bullets',
          items: [
            'Verified harassment, assault, or criminal behaviour',
            'Gender misrepresentation or account sharing',
            'Fraudulent activity',
            'Repeated or serious breach of these Terms',
            'Criminal conviction relevant to passenger safety',
          ],
        },
        { type: 'subheading', number: '11.3', text: 'Appeals' },
        {
          type: 'p',
          text: 'You have the right to appeal a suspension or deactivation by writing to supportShedrives10@gmail.com within 14 days of notification. SheDrives will review appeals within 7 working days.',
        },
      ],
    },
    {
      number: '12',
      title: 'INTELLECTUAL PROPERTY',
      blocks: [
        {
          type: 'p',
          text: 'All content, trademarks, logos, and intellectual property within the SheDrives Driver App are the exclusive property of SheDrives Nigeria. You are granted a limited, non-exclusive, non-transferable licence to use the App solely for the purposes of providing transportation services through the platform. This licence is revocable at any time.',
        },
      ],
    },
    {
      number: '13',
      title: 'AMENDMENTS TO TERMS',
      blocks: [
        {
          type: 'p',
          text: 'SheDrives reserves the right to amend these Terms at any time. You will be notified of material changes via the App or email. Your continued use of the App after such notification constitutes your acceptance of the revised Terms. If you do not agree, you must stop using the App and notify SheDrives of your intention to deactivate your account.',
        },
      ],
    },
    {
      number: '14',
      title: 'GOVERNING LAW & DISPUTE RESOLUTION',
      blocks: [
        {
          type: 'p',
          text: "These Terms are governed by the laws of the Federal Republic of Nigeria. Any dispute shall first be resolved through SheDrives' internal resolution process. Unresolved disputes shall be referred to the courts of competent jurisdiction in Nigeria.",
        },
      ],
    },
    {
      number: '15',
      title: 'CONTACT US',
      blocks: [
        {
          type: 'p',
          text: 'For any questions, concerns, or support related to your Driver account, please contact:',
        },
        {
          type: 'p',
          text: 'SheDrives Nigeria\nEmail: supportShedrives10@gmail.com\nInstagram: @shedrivesng',
        },
      ],
    },
  ],
  closing:
    'By registering on the SheDrives Drivers App, you confirm that you have read, understood, and agreed to these Terms and Conditions.',
};
