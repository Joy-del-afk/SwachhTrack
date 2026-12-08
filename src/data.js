// Fixed lists and the simulated starting reports.

export const CATEGORIES = ['uncollected', 'overflowing', 'dumping', 'drain']
export const STATUSES = ['pending', 'progress', 'resolved']
export const SEVERITIES = ['low', 'medium', 'high']

// Rough box around the city: south, west, north, east.
export const BOUNDS = { south: 23.05, west: 79.8, north: 23.27, east: 80.08 }

// A made-up starting point for collection rounds, not a real municipal depot.
export const DEPOT = { lat: 23.1838, lng: 79.9389 }

// Real places. Coordinates are from OpenStreetMap and mark one point in each locality.
export const LOCALITIES = [
  { id: 'adhartal', en: 'Adhartal', hi: 'अधारताल', lat: 23.2081, lng: 79.9508 },
  { id: 'dhanvantri', en: 'Dhanvantri Nagar', hi: 'धन्वंतरि नगर', lat: 23.1634, lng: 79.8853 },
  { id: 'ghamapur', en: 'Ghamapur', hi: 'घमापुर', lat: 23.1767, lng: 79.9462 },
  { id: 'gorakhpur', en: 'Gorakhpur', hi: 'गोरखपुर', lat: 23.1497, lng: 79.9304 },
  { id: 'gwarighat', en: 'Gwarighat', hi: 'ग्वारीघाट', lat: 23.1092, lng: 79.9252 },
  { id: 'station', en: 'Jabalpur Railway Station', hi: 'जबलपुर रेलवे स्टेशन', lat: 23.165, lng: 79.9513 },
  { id: 'madanmahal', en: 'Madan Mahal', hi: 'मदन महल', lat: 23.1603, lng: 79.9208 },
  { id: 'napier', en: 'Napier Town', hi: 'नेपियर टाउन', lat: 23.1614, lng: 79.9242 },
  { id: 'sadar', en: 'Sadar', hi: 'सदर', lat: 23.1516, lng: 79.9461 },
  // Not in OpenStreetMap: placed by hand, so this one is approximate.
  { id: 'shaktinagar', en: 'Shakti Nagar', hi: 'शक्ति नगर', lat: 23.146, lng: 79.9075 },
  { id: 'vijaynagar', en: 'Vijay Nagar', hi: 'विजय नगर', lat: 23.1883, lng: 79.9093 },
  { id: 'wright', en: 'Wright Town', hi: 'राइट टाउन', lat: 23.1636, lng: 79.9251 },
]

const HOUR = 3600_000

// Each row: category, severity, locality, small offset from its point, hours since each status, mine, landmark, description.
const ROWS = [
  ['overflowing', 'high', 'wright', [0.0016, 0.0022], [30], false,
    ['Near the market', 'बाज़ार के पास'],
    ['The bin has been full for two days and waste is on the footpath.', 'कूड़ेदान दो दिन से भरा है और कचरा फुटपाथ पर फैल गया है।']],
  ['dumping', 'high', 'gwarighat', [0.0012, 0.0008], [52, 20], false,
    ['Beside the road to the ghat', 'घाट जाने वाली सड़क के किनारे'],
    ['Construction debris and plastic have been dumped beside the road.', 'सड़क के किनारे मलबा और प्लास्टिक फेंका गया है।']],
  ['uncollected', 'medium', 'adhartal', [-0.0018, 0.0011], [26], false,
    ['Lane behind the school', 'स्कूल के पीछे वाली गली'],
    ['The collection vehicle missed this lane three mornings in a row.', 'कचरा गाड़ी लगातार तीन सुबह इस गली में नहीं आई।']],
  ['drain', 'medium', 'sadar', [0.0009, -0.0014], [98, 80, 44], true,
    ['Opposite the bus stop', 'बस स्टॉप के सामने'],
    ['Plastic waste is blocking the roadside drain.', 'प्लास्टिक कचरे से सड़क किनारे की नाली बंद है।']],
  ['uncollected', 'low', 'vijaynagar', [0.0011, 0.0017], [41, 9], true,
    ['Beside the park gate', 'पार्क के गेट के पास'],
    ['Bags of dry waste have been lying here since the weekend.', 'सूखे कचरे के थैले सप्ताहांत से यहीं पड़े हैं।']],
  ['overflowing', 'medium', 'gorakhpur', [-0.0012, 0.0009], [17], false,
    ['Vegetable market corner', 'सब्ज़ी मंडी का मोड़'],
    ['Wet waste from the stalls has filled both bins.', 'दुकानों के गीले कचरे से दोनों कूड़ेदान भर गए हैं।']],
  ['dumping', 'high', 'ghamapur', [0.0007, 0.0013], [120, 97, 60], false,
    ['Empty plot near the crossing', 'चौराहे के पास खाली प्लॉट'],
    ['People are using the empty plot as a dumping ground.', 'लोग खाली प्लॉट में कचरा फेंक रहे हैं।']],
  ['overflowing', 'high', 'station', [0.0013, -0.0016], [6], false,
    ['Auto stand outside the station', 'स्टेशन के बाहर ऑटो स्टैंड'],
    ['Food waste around the bins is attracting stray animals.', 'कूड़ेदान के आसपास खाने का कचरा आवारा पशुओं को आकर्षित कर रहा है।']],
  ['drain', 'low', 'dhanvantri', [0.0012, 0.0012], [33], false,
    ['Service road', 'सर्विस रोड'],
    ['Leaves and wrappers are starting to collect over the drain.', 'नाली के ऊपर पत्ते और रैपर जमा होने लगे हैं।']],
  ['uncollected', 'high', 'shaktinagar', [0.0011, -0.0006], [22], false,
    ['Badanpur lanes', 'बदनपुर की गलियाँ'],
    ['No vehicle has come for four days and bags are piling up at the corner.', 'चार दिन से गाड़ी नहीं आई और मोड़ पर थैलों का ढेर लग गया है।']],
  ['overflowing', 'medium', 'shaktinagar', [-0.0014, 0.0012], [12], false,
    ['Near the general store', 'किराना दुकान के पास'],
    ['The community bin is full and dogs are pulling waste onto the road.', 'सामुदायिक कूड़ेदान भरा है और कुत्ते कचरा सड़क पर फैला रहे हैं।']],
]

// Older reports, so that the heatmap and charts have something to show. Same columns, without the texts.
const PAST = [
  ['uncollected', 'high', 'shaktinagar', [0.0005, 0.0009], [310, 292, 270]],
  ['uncollected', 'medium', 'shaktinagar', [0.0018, 0.0004], [262, 240, 196]],
  ['dumping', 'medium', 'shaktinagar', [-0.0006, -0.0013], [190, 160, 121]],
  ['overflowing', 'high', 'wright', [0.0009, 0.0029], [284, 272, 251]],
  ['overflowing', 'medium', 'wright', [0.0022, 0.0017], [208, 196, 170]],
  ['uncollected', 'low', 'napier', [-0.0011, 0.0016], [168, 150, 138]],
  ['overflowing', 'high', 'station', [0.0005, -0.0007], [236, 228, 213]],
  ['overflowing', 'medium', 'station', [0.0019, -0.0024], [146, 139, 118]],
  ['dumping', 'high', 'gwarighat', [0.0021, -0.0009], [330, 300, 238]],
  ['dumping', 'medium', 'gwarighat', [0.0003, 0.0018], [175, 130, 93]],
  ['drain', 'medium', 'ghamapur', [-0.0012, 0.0004], [219, 200, 166]],
  ['overflowing', 'medium', 'sadar', [0.0017, 0.0008], [156, 148, 127]],
  ['uncollected', 'medium', 'adhartal', [0.0013, -0.0017], [134, 112, 72]],
  ['overflowing', 'low', 'gorakhpur', [0.0015, -0.0008], [108, 96, 76]],
  ['uncollected', 'low', 'madanmahal', [-0.0016, -0.0012], [87, 70, 49]],
  ['drain', 'low', 'dhanvantri', [-0.0013, 0.0015], [74, 60, 27]],
  ['uncollected', 'medium', 'vijaynagar', [-0.0017, -0.0012], [66, 47, 14]],
]
const PAST_TEXT = {
  uncollected: ['Waste was not collected from this lane on time.', 'इस गली से कचरा समय पर नहीं उठा।'],
  overflowing: ['The bin was full and waste had spilled out.', 'कूड़ेदान भर गया था और कचरा बाहर फैल गया था।'],
  dumping: ['Waste was dumped on open ground.', 'खुली जगह पर कचरा फेंका गया था।'],
  drain: ['Waste was blocking the drain.', 'कचरे से नाली बंद थी।'],
}

// Simulated smart bins: locality, small offset, how full in percent, how fast it fills in percent per hour.
const BIN_ROWS = [
  ['wright', [-0.0022, 0.0031], 92, 4], ['napier', [0.0026, -0.0038], 61, 3], ['madanmahal', [-0.0024, -0.0031], 38, 2],
  ['station', [0.0031, 0.0024], 88, 6], ['sadar', [-0.0029, 0.0018], 47, 3], ['gorakhpur', [-0.0034, -0.0021], 83, 4],
  ['shaktinagar', [0.0034, -0.0029], 96, 5], ['ghamapur', [0.0031, 0.0038], 58, 4], ['vijaynagar', [0.0033, -0.0026], 24, 2],
  ['adhartal', [-0.0041, 0.0022], 71, 3], ['dhanvantri', [0.0024, -0.0031], 33, 2], ['gwarighat', [0.0047, 0.0014], 85, 5],
]

export const seedBins = () =>
  BIN_ROWS.map(([localityId, [dLat, dLng], fill, rate], i) => {
    const place = LOCALITIES.find((l) => l.id === localityId)
    return { id: `BIN-${String(i + 1).padStart(2, '0')}`, localityId, lat: place.lat + dLat, lng: place.lng + dLng, fill, rate }
  })

// Used by the "new urgent report" button on the route page.
export const SURPRISES = [
  { localityId: 'sadar', offset: [-0.0016, -0.0019] }, { localityId: 'madanmahal', offset: [0.0019, -0.0024] },
  { localityId: 'vijaynagar', offset: [0.0029, 0.0028] }, { localityId: 'adhartal', offset: [0.0022, 0.0029] },
  { localityId: 'napier', offset: [0.0017, 0.0034] }, { localityId: 'dhanvantri', offset: [0.0031, 0.0019] },
]

export function seedComplaints(now = Date.now()) {
  const past = PAST.map(([category, severity, localityId, offset, hours]) =>
    [category, severity, localityId, offset, hours, false, null, PAST_TEXT[category]])
  return [...ROWS, ...past].map(([category, severity, localityId, [dLat, dLng], hours, mine, landmark, description], i) => {
    const place = LOCALITIES.find((l) => l.id === localityId)
    return {
      id: `JBP-${1001 + i}`,
      category,
      severity,
      localityId,
      lat: place.lat + dLat,
      lng: place.lng + dLng,
      landmark: landmark && { en: landmark[0], hi: landmark[1] },
      description: { en: description[0], hi: description[1] },
      photo: null,
      mine,
      simulated: true,
      history: hours.map((h, n) => ({ status: STATUSES[n], at: now - h * HOUR })),
    }
  })
}
