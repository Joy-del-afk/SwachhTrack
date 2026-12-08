// The sorting guide: four kinds of waste, as in India's Solid Waste Management Rules, 2026.

export const STREAMS = ['wet', 'dry', 'sanitary', 'special']

// Each item: id, kind, English name, Hindi name, other words people type, optional extra advice key.
const ROWS = [
  ['peels', 'wet', 'Vegetable and fruit peels', 'सब्ज़ी और फल के छिलके', 'chhilka sabzi phal banana kela orange santra apple seb vegetable onion pyaz potato aloo'],
  ['leftovers', 'wet', 'Leftover food', 'बचा हुआ खाना', 'khana roti chawal rice dal bread pizza burger food meal'],
  ['tea', 'wet', 'Tea leaves and coffee grounds', 'चाय पत्ती और कॉफ़ी', 'chai patti coffee teabag'],
  ['eggshell', 'wet', 'Egg shells', 'अंडे के छिलके', 'anda egg'],
  ['bones', 'wet', 'Meat, fish and bones', 'मांस, मछली और हड्डियाँ', 'chicken haddi machli meat'],
  ['flowers', 'wet', 'Flowers and garlands', 'फूल और मालाएँ', 'phool mala pooja puja', 'tipPuja'],
  ['leaves', 'wet', 'Garden leaves and grass', 'पत्ते और घास', 'patte ghas plant garden'],
  ['coconut', 'wet', 'Coconut shell', 'नारियल का खोल', 'nariyal'],
  ['corncob', 'wet', 'Corn cobs', 'भुट्टे', 'bhutta corn makka'],
  ['bottle', 'dry', 'Plastic bottle', 'प्लास्टिक की बोतल', 'botal water paani pet cold drink', 'tipRinse'],
  ['bag', 'dry', 'Plastic bag', 'प्लास्टिक की थैली', 'polythene panni thaili carry bag'],
  ['wrapper', 'dry', 'Chips and biscuit packets', 'चिप्स और बिस्कुट के पैकेट', 'wrapper packet kurkure namkeen chocolate'],
  ['milkpouch', 'dry', 'Milk pouch', 'दूध की थैली', 'doodh milk pouch dahi', 'tipRinse'],
  ['newspaper', 'dry', 'Newspaper and paper', 'अख़बार और कागज़', 'akhbar kagaz copy notebook book kitab comic envelope'],
  ['cardboard', 'dry', 'Cardboard box', 'गत्ते का डिब्बा', 'gatta carton box parcel amazon', 'tipFlatten'],
  ['juicebox', 'dry', 'Juice or milk carton', 'जूस या दूध का कार्टन', 'tetra pak frooti juice', 'tipRinse'],
  ['can', 'dry', 'Metal can or tin', 'धातु का डिब्बा', 'tin aluminium can dabba cold drink', 'tipRinse'],
  ['foil', 'dry', 'Aluminium foil', 'एल्युमिनियम फ़ॉइल', 'foil silver'],
  ['glass', 'dry', 'Glass bottle or jar', 'काँच की बोतल या जार', 'kaanch glass jar achar wine beer', 'tipRinse'],
  ['brokenglass', 'dry', 'Broken glass', 'टूटा काँच', 'toota kaanch sheesha mirror', 'tipWrapSharp'],
  ['thermocol', 'dry', 'Thermocol', 'थर्मोकोल', 'thermocol styrofoam packing'],
  ['clothes', 'dry', 'Old clothes', 'पुराने कपड़े', 'kapda cloth shirt jeans socks fabric', 'tipGive'],
  ['shoes', 'dry', 'Shoes and sandals', 'जूते-चप्पल', 'joota chappal sandal slipper', 'tipGive'],
  ['toys', 'dry', 'Toys without batteries', 'बिना बैटरी वाले खिलौने', 'khilona toy teddy ball', 'tipGive'],
  ['utensils', 'dry', 'Metal utensils', 'धातु के बर्तन', 'bartan spoon chammach pan pot kadhai', 'tipGive'],
  ['pen', 'dry', 'Pens and stationery', 'पेन और स्टेशनरी', 'pen pencil eraser'],
  ['straw', 'dry', 'Straws and plastic cutlery', 'स्ट्रॉ और प्लास्टिक के चम्मच', 'straw disposable spoon fork'],
  ['papercup', 'dry', 'Paper cup or plate', 'कागज़ का कप या प्लेट', 'disposable cup plate glass', 'tipEmpty'],
  ['rubber', 'dry', 'Rubber and tyres', 'रबर और टायर', 'tyre tube rubber'],
  ['bucket', 'dry', 'Plastic bucket or mug', 'प्लास्टिक की बाल्टी या मग', 'balti mug bucket tub'],
  ['diaper', 'sanitary', 'Diaper', 'डायपर', 'nappy baby diaper'],
  ['pad', 'sanitary', 'Sanitary pad or tampon', 'सैनिटरी पैड या टैम्पोन', 'napkin period pad'],
  ['bandage', 'sanitary', 'Used bandage or cotton', 'इस्तेमाल की हुई पट्टी या रुई', 'patti cotton rui band aid bandage swab'],
  ['mask', 'sanitary', 'Used face mask', 'इस्तेमाल किया हुआ मास्क', 'mask covid'],
  ['tissue', 'sanitary', 'Used tissue or wet wipe', 'इस्तेमाल किया टिश्यू या वाइप', 'tissue toilet paper wipe'],
  ['razor', 'special', 'Razor blade', 'रेज़र ब्लेड', 'blade razor', 'tipWrapSharp'],
  ['battery', 'special', 'Battery or cell', 'बैटरी या सेल', 'cell battery power bank', 'tipBattery'],
  ['phone', 'special', 'Old phone', 'पुराना फ़ोन', 'mobile phone charger', 'tipData'],
  ['computer', 'special', 'Laptop and computer parts', 'लैपटॉप और कंप्यूटर के पुर्ज़े', 'laptop keyboard mouse printer monitor', 'tipData'],
  ['charger', 'special', 'Charger, earphones and wires', 'चार्जर, ईयरफ़ोन और तार', 'charger wire cable taar earphone remote'],
  ['appliance', 'special', 'Small electrical appliance', 'छोटा बिजली का उपकरण', 'iron press toaster mixer fan radio tv camera clock'],
  ['bulb', 'special', 'Bulb or tube light', 'बल्ब या ट्यूबलाइट', 'bulb cfl led tubelight', 'tipBulb'],
  ['medicine', 'special', 'Expired medicine', 'एक्सपायर दवाई', 'dawai tablet goli syrup medicine pill', 'tipMedicine'],
  ['syringe', 'special', 'Syringe or needle', 'सिरिंज या सुई', 'injection sui needle syringe', 'tipSharp'],
  ['thermometer', 'special', 'Mercury thermometer', 'पारे वाला थर्मामीटर', 'thermometer para mercury', 'tipMercury'],
  ['paint', 'special', 'Paint or thinner can', 'पेंट या थिनर का डिब्बा', 'paint rang thinner varnish brush'],
  ['pesticide', 'special', 'Pesticide or cleaner bottle', 'कीटनाशक या क्लीनर की बोतल', 'keetnashak hit spray phenyl acid harpic cleaner'],
  ['aerosol', 'special', 'Spray can or lighter', 'स्प्रे कैन या लाइटर', 'deodorant perfume spray lighter', 'tipSpray'],
  ['oil', 'special', 'Engine oil and filters', 'इंजन ऑयल और फ़िल्टर', 'engine oil grease mobil'],
]

export const ITEMS = ROWS.map(([id, stream, en, hi, words, tip]) => ({ id, stream, en, hi, words, tip }))
export const itemById = (id) => ITEMS.find((i) => i.id === id)
export const POPULAR = ['bottle', 'peels', 'wrapper', 'battery', 'medicine', 'diaper', 'cardboard', 'bulb']

/** Finds items by English, Hindi or everyday words. Names that start with the text come first. */
export function findItems(text) {
  const wanted = text.trim().toLowerCase()
  if (!wanted) return []
  const score = ({ en, hi, words }) => {
    const all = `${en} ${hi} ${words}`.toLowerCase()
    if (en.toLowerCase().startsWith(wanted) || hi.startsWith(wanted)) return 3
    if (all.split(/[\s,-]+/).some((w) => w.startsWith(wanted))) return 2
    return wanted.split(/\s+/).every((part) => all.includes(part)) ? 1 : 0
  }
  return ITEMS.map((item) => ({ item, score: score(item) })).filter((f) => f.score).sort((a, b) => b.score - a.score).map((f) => f.item).slice(0, 8)
}

/**
 * The last step of the photo model. Each kind has one weight for every number in the picture's description, plus a starting value.
 * Returns the chance of each kind, most likely first. All chances together are 1.
 */
export function kindChances(numbers, kinds, weights) {
  const width = numbers.length + 1
  const scores = kinds.map((_, k) => {
    let sum = weights[k * width + numbers.length]
    for (let i = 0; i < numbers.length; i++) sum += numbers[i] * weights[k * width + i]
    return sum
  })
  const top = Math.max(...scores)
  const powers = scores.map((s) => Math.exp(s - top))
  const total = powers.reduce((a, b) => a + b)
  return kinds.map((kind, k) => ({ kind, score: powers[k] / total })).sort((a, b) => b.score - a.score)
}

// Which items from the guide belong to each kind the photo model knows.
const ITEMS_OF_KIND = {
  battery: ['battery'], biological: ['peels', 'leftovers', 'eggshell', 'leaves'], cardboard: ['cardboard', 'juicebox'], clothes: ['clothes'],
  glass: ['glass', 'brokenglass'], metal: ['can', 'foil', 'utensils', 'aerosol'], paper: ['newspaper', 'papercup'], plastic: ['bottle', 'bag', 'milkpouch', 'bucket'],
  shoes: ['shoes'], trash: ['wrapper', 'mask', 'diaper', 'tissue'],
}
export const SURE_ENOUGH = 0.5

/** The kinds worth showing, with their items. Empty when the model is not sure enough, so the app can say so. */
export function readGuess(chances) {
  if (chances[0].score < SURE_ENOUGH) return []
  return chances.filter((c) => c.score >= 0.15).slice(0, 2).map((c) => ({ ...c, items: ITEMS_OF_KIND[c.kind].map(itemById) }))
}
