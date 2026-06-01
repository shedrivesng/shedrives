export const vehicleData = {
  Toyota: [
    'Camry',
    'Corolla',
    'Yaris',
    'RAV4',
    'Highlander',
    'Prado',
    'Land Cruiser',
    'Hilux',
    'Sienna',
    'Avalon',
  ],
  Lexus: [
    'RX 330',
    'RX 350',
    'RX 450h',
    'GX 460',
    'LX 570',
    'ES 350',
    'IS 250',
  ],

  Honda: [
    'Accord',
    'Civic',
    'CR-V',
    'Pilot',
    'HR-V',
    'Odyssey',
  ],

  'Mercedes-Benz': [
    'C-Class',
    'E-Class',
    'S-Class',
    'GLA',
    'GLC',
    'GLE',
    'GLS',
  ],
  BMW: [
    '3 Series',
    '5 Series',
    '7 Series',
    'X3',
    'X5',
    'X6',
  ],
  Hyundai: [
    'Elantra',
    'Sonata',
    'Tucson',
    'Santa Fe',
    'Creta',
  ],

  Kia: [
    'Rio',
    'Cerato',
    'Sportage',
    'Sorento',
    'Picanto',
  ],
  Nissan: [
    'Altima',
    'Sentra',
    'Pathfinder',
    'X-Trail',
    'Frontier',
  ],
  Ford: [
    'Escape',
    'Explorer',
    'Edge',
    'Ranger',
    'F-150',
  ],
  Peugeot: [
    '206',
    '307',
    '308',
    '406',
    '508',
  ],
}

export const vehicleColors = [
  'Black',
  'White',
  'Silver',
  'Gray',
  'Blue',
  'Red',
  'Green',
  'Brown',
  'Gold',
  'Champagne',
  'Burgundy',
  'Purple',
  'Yellow',
  'Orange',
  'Cream',
  'Other',
];

export const vehicleYears = Array.from(
  { length: new Date().getFullYear() - 1980 + 1 },
  (_, i) => String(new Date().getFullYear() - i)
);