import { createContext, useContext, useState, type ReactNode } from 'react';

import { driverProfile } from '@/data/profile';

type Ctx = {
  email: string;
  setEmail: (next: string) => void;
  verified: boolean;
  markVerified: () => void;
};

const EmailVerificationContext = createContext<Ctx | null>(null);

// Lightweight shared state so personal-info (the screen with the switch) and
// verify-email (the OTP screen) can coordinate without route-param contortions.
export function EmailVerificationProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState(driverProfile.email);
  const [verified, setVerified] = useState(driverProfile.emailVerified);

  return (
    <EmailVerificationContext.Provider
      value={{
        email,
        setEmail,
        verified,
        markVerified: () => setVerified(true),
      }}>
      {children}
    </EmailVerificationContext.Provider>
  );
}

export function useEmailVerification(): Ctx {
  const ctx = useContext(EmailVerificationContext);
  if (!ctx) {
    throw new Error('useEmailVerification must be used within EmailVerificationProvider');
  }
  return ctx;
}
