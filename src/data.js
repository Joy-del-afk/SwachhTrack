// Fixed lists and the simulated starting reports.

export const CATEGORIES = ['uncollected', 'overflowing', 'dumping', 'drain']
export const STATUSES = ['pending', 'progress', 'resolved']
export const SEVERITIES = ['low', 'medium', 'high']

// Rough box around the city: south, west, north, east.
export const BOUNDS = { south: 23.05, west: 79.8, north: 23.27, east: 80.08 }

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
]

export function seedComplaints(now = Date.now()) {
  return ROWS.map(([category, severity, localityId, [dLat, dLng], hours, mine, landmark, description], i) => {
    const place = LOCALITIES.find((l) => l.id === localityId)
    return {
      id: `JBP-${1001 + i}`,
      category,
      severity,
      localityId,
      lat: place.lat + dLat,
      lng: place.lng + dLng,
      landmark: { en: landmark[0], hi: landmark[1] },
      description: { en: description[0], hi: description[1] },
      photo: null,
      mine,
      simulated: true,
      history: hours.map((h, n) => ({ status: STATUSES[n], at: now - h * HOUR })),
    }
  })
}
