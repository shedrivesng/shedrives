// Vehicle make → model options for driver KYC. Makes are ordered by how common
// they are on Nigerian roads; models are a clean, curated set (families rather
// than every engine-code trim). This list does NOT need to be exhaustive: the
// KYC make/model Dropdowns are `searchable` + `allowCustom`, so a driver whose
// vehicle isn't pre-loaded just types it in and picks "Use …". Seeded/expanded
// from NHTSA's free vPIC API — see scripts/fetch-vehicle-data.mjs to refresh.
export const vehicleData = {
  Toyota: [
    'Camry', 'Corolla', 'Corolla Matrix', 'Corolla Cross', 'Yaris', 'Vitz',
    'Avalon', 'Prius', 'C-HR', 'RAV4', 'Venza', 'Highlander', '4Runner',
    'Fortuner', 'Land Cruiser', 'Prado', 'Rush', 'Sequoia', 'Sienna', 'Hiace',
    'Hilux', 'Tacoma', 'Tundra',
  ],
  Lexus: [
    'RX 300', 'RX 330', 'RX 350', 'RX 450h', 'NX 200', 'NX 300', 'ES 330',
    'ES 350', 'IS 250', 'IS 350', 'GS 350', 'GX 460', 'GX 470', 'LX 570',
    'LX 470', 'UX 200',
  ],
  Honda: [
    'Accord', 'Civic', 'City', 'Insight', 'CR-V', 'HR-V', 'Pilot', 'Passport',
    'Odyssey', 'Element', 'Ridgeline',
  ],
  Acura: ['ILX', 'TLX', 'RLX', 'TL', 'TSX', 'RDX', 'MDX', 'ZDX'],
  Nissan: [
    'Almera', 'Sentra', 'Altima', 'Maxima', 'Micra', 'Versa', 'Note', 'Rogue',
    'Murano', 'Pathfinder', 'Armada', 'X-Trail', 'Qashqai', 'Juke', 'Kicks',
    'Frontier', 'Navara', 'Quest', '350Z', '370Z',
  ],
  Infiniti: [
    'Q50', 'Q60', 'Q70', 'QX50', 'QX60', 'QX70', 'QX80', 'FX35', 'FX45',
    'G35', 'G37', 'M35', 'M37',
  ],
  'Mercedes-Benz': [
    'A-Class', 'B-Class', 'C-Class', 'E-Class', 'S-Class', 'CLA', 'CLS', 'CLK',
    'GLA', 'GLB', 'GLC', 'GLE', 'GLK', 'GLS', 'ML', 'G-Class', 'GL', 'SLK',
    'SL', 'AMG GT',
  ],
  BMW: [
    '1 Series', '2 Series', '3 Series', '4 Series', '5 Series', '6 Series',
    '7 Series', '8 Series', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'Z3',
    'Z4', 'i3', 'i4', 'i5', 'i7', 'i8', 'iX', 'M2', 'M3', 'M4', 'M5',
  ],
  Audi: [
    'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q3', 'Q5', 'Q7', 'Q8', 'TT', 'R8',
    'S4', 'S5', 'RS 5', 'e-tron',
  ],
  Volkswagen: [
    'Polo', 'Golf', 'Jetta', 'Passat', 'Beetle', 'CC', 'Arteon', 'Tiguan',
    'Touareg', 'Atlas', 'Touran', 'Sharan', 'Amarok',
  ],
  Hyundai: [
    'i10', 'i20', 'i30', 'Accent', 'Elantra', 'Sonata', 'Azera', 'Veloster',
    'Genesis', 'Kona', 'Creta', 'Tucson', 'Santa Fe', 'Palisade', 'Ioniq',
    'Venue',
  ],
  Kia: [
    'Picanto', 'Rio', 'Cerato', 'Forte', 'Optima', 'K5', 'Stinger', 'Soul',
    'Stonic', 'Seltos', 'Sportage', 'Sorento', 'Telluride', 'Carnival',
    'Sedona',
  ],
  Ford: [
    'Fiesta', 'Focus', 'Fusion', 'Taurus', 'Mustang', 'EcoSport', 'Escape',
    'Kuga', 'Edge', 'Explorer', 'Expedition', 'Flex', 'Everest', 'Bronco',
    'Bronco Sport', 'Ranger', 'F-150', 'Escort', 'Transit',
  ],
  Chevrolet: [
    'Spark', 'Sonic', 'Aveo', 'Optra', 'Cruze', 'Malibu', 'Impala', 'Camaro',
    'Trax', 'Trailblazer', 'Equinox', 'Captiva', 'Blazer', 'Traverse', 'Tahoe',
    'Suburban', 'Colorado', 'Silverado',
  ],
  GMC: ['Terrain', 'Acadia', 'Yukon', 'Envoy', 'Canyon', 'Sierra', 'Savana'],
  Jeep: [
    'Renegade', 'Compass', 'Cherokee', 'Grand Cherokee', 'Wrangler',
    'Gladiator', 'Wagoneer', 'Patriot', 'Liberty', 'Commander',
  ],
  Dodge: [
    'Charger', 'Challenger', 'Dart', 'Avenger', 'Journey', 'Durango', 'Nitro',
    'Caravan', 'Grand Caravan', 'Ram',
  ],
  Mazda: [
    'Mazda2', 'Mazda3', 'Mazda5', 'Mazda6', 'CX-3', 'CX-30', 'CX-5', 'CX-7',
    'CX-9', 'MX-5 Miata', 'Tribute',
  ],
  Mitsubishi: [
    'Mirage', 'Lancer', 'Galant', 'Attrage', 'Eclipse', 'Eclipse Cross', 'ASX',
    'Outlander', 'Outlander Sport', 'Pajero', 'Montero', 'Endeavor', 'L200',
    'Triton',
  ],
  Suzuki: [
    'Alto', 'Celerio', 'Swift', 'Baleno', 'Ciaz', 'SX4', 'Vitara',
    'Grand Vitara', 'Jimny', 'Ertiga', 'S-Cross',
  ],
  Subaru: [
    'Impreza', 'Legacy', 'WRX', 'BRZ', 'XV', 'Crosstrek', 'Forester',
    'Outback', 'Ascent', 'Tribeca',
  ],
  'Land Rover': [
    'Defender', 'Discovery', 'Discovery Sport', 'Freelander', 'Range Rover',
    'Range Rover Sport', 'Range Rover Evoque', 'Range Rover Velar',
  ],
  Volvo: [
    'S40', 'S60', 'S80', 'S90', 'V40', 'V60', 'V90', 'XC40', 'XC60', 'XC70',
    'XC90', 'C30', 'C70',
  ],
  Jaguar: [
    'XE', 'XF', 'XJ', 'XK', 'F-Type', 'E-Pace', 'F-Pace', 'I-Pace', 'S-Type',
    'X-Type',
  ],
  Porsche: [
    '911', '718 Cayman', '718 Boxster', 'Panamera', 'Macan', 'Cayenne',
    'Taycan',
  ],
  MINI: ['Cooper', 'Clubman', 'Countryman', 'Paceman', 'Convertible'],
  Peugeot: [
    '206', '207', '208', '301', '307', '308', '406', '407', '508', '2008',
    '3008', '5008', 'Partner',
  ],
  Renault: [
    'Clio', 'Megane', 'Logan', 'Sandero', 'Duster', 'Captur', 'Koleos',
    'Kadjar', 'Fluence',
  ],
  Fiat: ['500', '500L', '500X', 'Punto', 'Panda', 'Tipo', 'Doblo'],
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
