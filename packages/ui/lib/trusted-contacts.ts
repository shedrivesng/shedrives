// Trusted / emergency contacts store. No backend yet, so this is an in-memory
// module store (seeded). Each app compiles its own copy of @shedrives/ui, so
// rider and driver get independent instances — the SOS modal and the
// trusted-contacts screen in each app read/write the same per-app store.

export type TrustedContact = {
  id: string;
  name: string;
  // WhatsApp / phone number the SOS alert is sent to.
  phone: string;
};

const seed: TrustedContact[] = [
  { id: 'tc1', name: 'Adaeze Chinda', phone: '+234 802 000 0000' },
];

let contacts: TrustedContact[] = [...seed];

export function getTrustedContacts(): TrustedContact[] {
  return contacts;
}

export function addTrustedContact(contact: Omit<TrustedContact, 'id'>): TrustedContact {
  const created: TrustedContact = { ...contact, id: `tc${Date.now()}` };
  contacts = [...contacts, created];
  return created;
}

export function removeTrustedContact(id: string): void {
  contacts = contacts.filter((c) => c.id !== id);
}
