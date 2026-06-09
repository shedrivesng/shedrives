import { createContext, useContext, useState, type ReactNode } from 'react';

type Ctx = {
  email: string;
  setEmail: (next: string) => void;
  verified: boolean;
  markVerified: () => void;
  // Set verified explicitly — used to seed from the loaded profile and to reset
  // to false when the email changes.
  setVerified: (value: boolean) => void;
};

const EmailVerificationContext = createContext<Ctx | null>(null);

// Lightweight shared state so personal-info (the screen with the switch) and
// verify-email (the OTP screen) can coordinate without route-param contortions.
// Each app seeds it with its own profile values via the provider props.
export function EmailVerificationProvider({
  children,
  initialEmail = '',
  initialVerified = false,
}: {
  children: ReactNode;
  initialEmail?: string;
  initialVerified?: boolean;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [verified, setVerified] = useState(initialVerified);

  return (
    <EmailVerificationContext.Provider
      value={{ email, setEmail, verified, markVerified: () => setVerified(true), setVerified }}>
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
