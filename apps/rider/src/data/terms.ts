import type { LegalDocument } from '@shedrives/ui/components/shared/legal-document';

export const riderTerms: LegalDocument = {
  title: 'Terms & Conditions',
  app: 'SheDrives Riders App',
  effectiveDate: 'June 2025 | Nigeria',
  sections: [
    {
      number: '1',
      title: 'ACCEPTANCE OF TERMS',
      blocks: [
        {
          type: 'p',
          text: 'By downloading, registering, or using the SheDrives Riders App ("the App"), you agree to be bound by these Terms and Conditions ("Terms"). If you do not agree, please do not use the App.',
        },
        {
          type: 'p',
          text: 'These Terms constitute a legally binding agreement between you ("Rider") and SheDrives Nigeria ("SheDrives", "we", "us", or "our"). SheDrives reserves the right to update these Terms at any time. Continued use of the App after any changes constitutes your acceptance of the updated Terms.',
        },
      ],
    },
    {
      number: '2',
      title: 'ABOUT SHEDRIVES',
      blocks: [
        {
          type: 'p',
          text: 'SheDrives is a technology platform that connects female-only drivers with passengers seeking safe, reliable, and comfortable transportation in Nigeria. SheDrives acts solely as an intermediary between Riders and Drivers and is not a transportation company.',
        },
        {
          type: 'p',
          text: "SheDrives does not employ drivers. All drivers on the platform are independent contractors who have agreed to SheDrives' Driver Terms and Conditions.",
        },
      ],
    },
    {
      number: '3',
      title: 'ELIGIBILITY',
      blocks: [
        { type: 'p', text: 'To use the SheDrives Riders App, you must:' },
        {
          type: 'bullets',
          items: [
            'Be at least 18 years of age, or 16-17 years with verifiable parental/guardian consent',
            'Provide accurate, current, and complete registration information',
            'Have a valid Nigerian phone number',
            'Have a valid payment method linked to your account',
            'Not have been previously suspended or removed from the SheDrives platform',
          ],
        },
      ],
    },
    {
      number: '4',
      title: 'ACCOUNT REGISTRATION & SECURITY',
      blocks: [
        { type: 'subheading', number: '4.1', text: 'Registration' },
        {
          type: 'p',
          text: 'You must create an account to use the App. You agree to provide truthful information during registration and to keep your account details up to date.',
        },
        { type: 'subheading', number: '4.2', text: 'Account Security' },
        {
          type: 'p',
          text: 'You are responsible for maintaining the confidentiality of your login credentials. You must immediately notify SheDrives at supportShedrives10@gmail.com if you suspect any unauthorized use of your account.',
        },
        { type: 'subheading', number: '4.3', text: 'One Account Policy' },
        {
          type: 'p',
          text: 'Each individual may only maintain one active Rider account. Creating multiple accounts to circumvent suspensions or bans is strictly prohibited.',
        },
      ],
    },
    {
      number: '5',
      title: 'BOOKING & RIDE SERVICES',
      blocks: [
        { type: 'subheading', number: '5.1', text: 'Requesting a Ride' },
        {
          type: 'p',
          text: 'Riders can book rides through the App by entering their pickup and drop-off locations. Available ride options include standard rides, scheduled rides, airport pickups, hourly bookings, and long-duration rides.',
        },
        { type: 'subheading', number: '5.2', text: 'Ride Confirmation' },
        {
          type: 'p',
          text: 'A ride is only confirmed once a driver accepts your request. SheDrives does not guarantee availability of drivers at all times.',
        },
        { type: 'subheading', number: '5.3', text: 'Female Drivers Only' },
        {
          type: 'p',
          text: 'All drivers on the SheDrives platform are verified, trained female professionals. This is a core feature of our service and will not be compromised.',
        },
        { type: 'subheading', number: '5.4', text: 'Ride Tracking' },
        {
          type: 'p',
          text: 'All rides are tracked in real time via the App for your safety. You are encouraged to share your live trip status with trusted contacts using the in-app share feature.',
        },
        { type: 'subheading', number: '5.5', text: 'Cancellations' },
        {
          type: 'p',
          text: 'You may cancel a ride before the driver arrives. Cancellations made after a driver has been dispatched for more than 3 minutes may attract a cancellation fee. Repeated cancellations may lead to temporary suspension of your account.',
        },
      ],
    },
    {
      number: '6',
      title: 'FARES & PAYMENTS',
      blocks: [
        { type: 'subheading', number: '6.1', text: 'Fare Calculation' },
        {
          type: 'p',
          text: 'Fares are calculated based on distance, time, ride type, and applicable surge pricing. An estimated fare is displayed before you confirm your booking.',
        },
        { type: 'subheading', number: '6.2', text: 'Payment Methods' },
        { type: 'p', text: 'SheDrives accepts the following payment methods:' },
        {
          type: 'bullets',
          items: ['Debit/Credit cards', 'Bank transfers', 'SheDrives Wallet', 'Cash (where available)'],
        },
        { type: 'subheading', number: '6.3', text: 'Receipts' },
        {
          type: 'p',
          text: 'A digital receipt will be sent to your registered email address or accessible in-app after every completed ride.',
        },
        { type: 'subheading', number: '6.4', text: 'Disputes' },
        {
          type: 'p',
          text: 'Fare disputes must be raised within 48 hours of the completed ride via the App or by contacting supportShedrives10@gmail.com. SheDrives reserves the right to make the final determination on all fare disputes.',
        },
        { type: 'subheading', number: '6.5', text: 'Surge Pricing' },
        {
          type: 'p',
          text: 'During periods of high demand, fares may increase. You will be notified of surge pricing before confirming your ride.',
        },
      ],
    },
    {
      number: '7',
      title: 'RIDER CONDUCT & RESPONSIBILITIES',
      blocks: [
        { type: 'p', text: 'As a Rider, you agree to:' },
        {
          type: 'bullets',
          items: [
            'Treat all SheDrives drivers with respect and dignity',
            'Not engage in verbal abuse, harassment, intimidation, or any form of discriminatory behaviour toward drivers',
            'Not physically harm, threaten, or make unwanted contact with any driver',
            'Not request or pressure drivers to violate traffic laws or drive unsafely',
            'Not bring illegal substances, weapons, or prohibited items into a vehicle',
            'Not smoke, vape, or consume alcohol inside any SheDrives vehicle',
            'Wear a seatbelt at all times during the ride',
            'Not allow more passengers than the stated vehicle capacity',
            'Ensure you or your group are ready at the pickup point within the agreed time',
          ],
        },
        {
          type: 'p',
          text: 'Violation of any of the above may result in immediate account suspension or permanent ban from the platform.',
        },
      ],
    },
    {
      number: '8',
      title: 'SAFETY POLICY',
      blocks: [
        { type: 'subheading', number: '8.1', text: 'Zero Tolerance for Harassment' },
        {
          type: 'p',
          text: 'SheDrives has a strict zero-tolerance policy for any form of sexual harassment, physical assault, verbal abuse, or intimidation of drivers. Any Rider found in violation will be permanently banned and may be reported to the appropriate law enforcement authorities.',
        },
        { type: 'subheading', number: '8.2', text: 'Emergency Features' },
        {
          type: 'p',
          text: 'The App includes an SOS/emergency button that connects you to emergency services and alerts your registered emergency contact. You are encouraged to use this if you ever feel unsafe.',
        },
        { type: 'subheading', number: '8.3', text: 'Incident Reporting' },
        {
          type: 'p',
          text: 'All safety incidents must be reported through the App immediately or within 24 hours via supportShedrives10@gmail.com. SheDrives will investigate all reports promptly and confidentially.',
        },
      ],
    },
    {
      number: '9',
      title: 'PRIVACY & DATA PROTECTION',
      blocks: [
        {
          type: 'p',
          text: 'SheDrives collects and processes your personal data in accordance with the Nigeria Data Protection Act (NDPA) 2023 and our Privacy Policy.',
        },
        { type: 'p', text: 'Data we collect includes but is not limited to:' },
        {
          type: 'bullets',
          items: [
            'Name, phone number, email address',
            'Location data (during active rides)',
            'Payment information',
            'Trip history',
            'Device information',
          ],
        },
        {
          type: 'p',
          text: 'We do not sell your personal data to third parties. For full details, please read our Privacy Policy available at [Website coming soon].',
        },
      ],
    },
    {
      number: '10',
      title: 'RATINGS & FEEDBACK',
      blocks: [
        {
          type: 'p',
          text: 'After each ride, you will be asked to rate your driver. Ratings are anonymous and help maintain service quality. Consistently low ratings by drivers may affect their standing on the platform.',
        },
        {
          type: 'p',
          text: 'SheDrives reserves the right to remove false, abusive, or fraudulent reviews.',
        },
      ],
    },
    {
      number: '11',
      title: 'LIMITATION OF LIABILITY',
      blocks: [
        { type: 'p', text: 'SheDrives is a technology intermediary and is not liable for:' },
        {
          type: 'bullets',
          items: [
            'Actions, omissions, or negligence of drivers',
            'Loss or damage to personal belongings during a ride',
            'Delays caused by traffic, weather, or circumstances beyond our control',
            'Indirect, incidental, or consequential losses arising from use of the App',
          ],
        },
        {
          type: 'p',
          text: "To the maximum extent permitted by Nigerian law, SheDrives' total liability to any Rider shall not exceed the total amount paid for the specific ride giving rise to the claim.",
        },
      ],
    },
    {
      number: '12',
      title: 'INTELLECTUAL PROPERTY',
      blocks: [
        {
          type: 'p',
          text: 'All content, trademarks, logos, and intellectual property within the SheDrives App are owned by SheDrives Nigeria and are protected under applicable Nigerian and international intellectual property laws. You may not copy, reproduce, or distribute any content from the App without express written permission.',
        },
      ],
    },
    {
      number: '13',
      title: 'ACCOUNT SUSPENSION & TERMINATION',
      blocks: [
        {
          type: 'p',
          text: 'SheDrives reserves the right to suspend or permanently terminate your account for:',
        },
        {
          type: 'bullets',
          items: [
            'Providing false registration information',
            'Harassment, abuse, or unsafe conduct toward drivers',
            'Fraudulent payment activity',
            'Creating multiple accounts',
            'Violating any provision of these Terms',
          ],
        },
        {
          type: 'p',
          text: 'You may delete your account at any time through the App settings. Deletion of your account does not erase outstanding payment obligations.',
        },
      ],
    },
    {
      number: '14',
      title: 'GOVERNING LAW & DISPUTE RESOLUTION',
      blocks: [
        {
          type: 'p',
          text: "These Terms are governed by the laws of the Federal Republic of Nigeria. Any dispute arising from the use of the App shall first be addressed through SheDrives' internal dispute resolution process. If unresolved, disputes shall be submitted to the appropriate courts of competent jurisdiction in Nigeria.",
        },
      ],
    },
    {
      number: '15',
      title: 'CONTACT US',
      blocks: [
        { type: 'p', text: 'If you have any questions, complaints, or feedback, please contact us:' },
        {
          type: 'p',
          text: 'SheDrives Nigeria\nEmail: supportShedrives10@gmail.com\nInstagram: @shedrivesng',
        },
      ],
    },
  ],
  closing:
    'By using the SheDrives Riders App, you confirm that you have read, understood, and agreed to these Terms and Conditions.',
};
