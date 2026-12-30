// Shared localStorage-backed data store for College Bus Transport

const SUPABASE_URL = 'https://wcvjpjtplywfbavpsodm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_A0_5xVffPnvuDipV6Bx5LQ_KW8DYu7l';
const ADMIN_PASS_SESSION_KEY = 'campusride_admin_passcode';

const STORAGE_KEYS = {
  ROUTES: 'campusride_routes_v3',
  NOTICES: 'campusride_notices_v2',
  SETTINGS: 'campusride_settings_v3',
  MAP_BAYS: 'campusride_map_bays_v6',
  MAP_BUILDINGS: 'campusride_map_buildings_v3',
  MAP_ZONES: 'campusride_map_zones_v3'
};

const DEFAULT_SETTINGS = {
  collegeName: 'R.M.K. Engineering College',
  logoDataUrl: 'assets/logo-crest.png',
  transportOfficePhone: '+91 44 6790 6790',
  emergencyHelpline: '+91 98400 00112',
  officeHours: 'Mon - Sat, 6:00 AM - 6:30 PM',
  adminPasscode: 'rmkadmin2026'
};

function makeStops(list) {
  return list.map(([name, time, landmark]) => ({
    name,
    time: time || 'Via Route',
    landmark: landmark || 'Scheduled Boarding Point'
  }));
}

function makeRoute(id, startingPoint, departureTime, arrivalTime, bayZone, stopsList, extra = {}) {
  return {
    id: String(id),
    name: `${startingPoint} → College`,
    busNumber: extra.busNumber || `TN-20-RMK-${id}`,
    driverName: extra.driverName || 'Transport Dept. Driver',
    driverPhone: extra.driverPhone || '+91 44 6790 6790',
    capacity: extra.capacity || 52,
    shift: extra.shift || 'Morning & Evening',
    departureTime,
    returnTime: extra.returnTime || '03:20 PM',
    arrivalTime,
    bayZone,
    status: extra.status || 'On Time',
    delayNote: extra.delayNote || '',
    stops: makeStops(stopsList)
  };
}

const DEFAULT_ROUTES = [
  makeRoute('111', 'Thiruvanmiyur', '6:20 AM', '8:10 AM', '11x Series (Main Gate Right)', [
    ['Thiruvanmiyur Bus Terminus (Bypass)', '6:20 AM'],
    ['Adyar Depot', '6:30 AM'],
    ['Adyar Signal', '6:35 AM'],
    ['Madhya Kailash', '6:37 AM'],
    ['Guindy Race Course', '6:50 AM'],
    ['Nehru Statue', '6:52 AM'],
    ['Kasi Theatre', '6:55 AM'],
    ['Ashok Pillar', '7:00 AM'],
    ['Vadapalani Signal', '7:10 AM'],
    ['MMDA', '7:12 AM'],
    ['Koyambedu Roundana', '7:15 AM'],
    ['College', '8:10 AM', 'Main Gate Bay 111']
  ]),
  makeRoute('112', 'Tambaram', '6:00 AM', '8:15 AM', '11x Series (Main Gate Right)', [
    ['Tambaram Yard', '6:00 AM'],
    ['Selaiyur Bharath College', '6:10 AM'],
    ['Camp Road Junction', '6:15 AM'],
    ['Tambaram BT', '6:20 AM'],
    ['Tambaram Sanitorium', '6:25 AM'],
    ['Chrompet', '6:30 AM'],
    ['Pallavaram', '6:35 AM'],
    ['Meenambakkam', '6:40 AM'],
    ['Palavanthangal', '6:45 AM'],
    ['Alandur', '6:48 AM'],
    ['Guindy Kathipara', '6:50 AM'],
    ['K.K. Nagar', '6:58 AM'],
    ['Vadapalani Signal', '7:10 AM'],
    ['Anna Nagar Depot', '7:20 AM'],
    ['Nallur Tollgate', '7:50 AM'],
    ['College', '8:15 AM', 'Main Gate Bay 112']
  ]),
  makeRoute('121', 'Porur', '6:35 AM', '8:10 AM', 'Entry Road Left', [
    ['Iyappan Thangal', '6:35 AM'],
    ['Porur Signal', '6:45 AM'],
    ['Valasarawakkam', '6:50 AM'],
    ['Virugambakkam', '6:55 AM'],
    ['Avichi', '6:58 AM'],
    ['Natesan Nagar', '7:00 AM'],
    ['Chinmaya Nagar', '7:05 AM'],
    ['Koyambedu', '7:10 AM'],
    ['Anna Nagar Depot', '7:15 AM'],
    ['College', '8:10 AM', 'Entry Road Left Bay 121']
  ]),
  makeRoute('131', 'Tiruvallur', '6:10 AM', '8:10 AM', '13x Series (North Parking)', [
    ['Tiruvallur', '6:10 AM'],
    ['Kakkalur', '6:15 AM'],
    ['Ramapuram', '6:20 AM'],
    ['Sevvaipettai', '6:25 AM'],
    ['Veppampattu', '6:30 AM'],
    ['Thiruninravur', '6:35 AM'],
    ['Jaya College', '6:40 AM'],
    ['Pattabiram', '6:50 AM'],
    ['Hindu College', '6:55 AM'],
    ['Avadi Bus Terminus', '7:00 AM'],
    ['Thirumulaivoyal', '7:05 AM'],
    ['Ambattur Rakki', '7:10 AM'],
    ['College', '8:10 AM', 'North Parking Bay 131']
  ]),
  makeRoute('132', 'Ambattur', '7:00 AM', '8:10 AM', '13x Series (North Parking)', [
    ['Ambattur TI Cycles', '7:00 AM'],
    ['Britannia', '7:05 AM'],
    ['Korattur', '7:10 AM'],
    ['Lucas - TVS', '7:15 AM'],
    ['Senthil Nagar', '7:17 AM'],
    ['College', '8:10 AM', 'North Parking Bay 132']
  ]),
  makeRoute('132A', 'Korattur Bus Stand', '7:10 AM', '8:10 AM', '13x Series (North Parking)', [
    ['Korattur Bus Stand', '7:10 AM'],
    ['Padi Saravana Stores', '7:20 AM'],
    ['Senthil Nagar', '7:25 AM'],
    ['Ambedkar Nagar', '7:28 AM'],
    ['Padiyanallur', '7:40 AM'],
    ['Karanodai', '7:50 AM'],
    ['College', '8:10 AM', 'North Parking Bay 132A']
  ]),
  makeRoute('135', 'Ambattur Ram Nagar', '7:10 AM', '8:10 AM', '13x Series (North Parking)', [
    ['Ambattur Rakki', '7:10 AM'],
    ['Oragadam', '7:18 AM'],
    ['Pudur', '7:20 AM'],
    ['Kallikuppam', '7:25 AM'],
    ['Puzhal Camp', '7:35 AM'],
    ['College', '8:10 AM', 'North Parking Bay 135']
  ]),
  makeRoute('135A', 'Murugappa Polytechnic', '7:05 AM', '8:10 AM', '13x Series (North Parking)', [
    ['Murugappa Polytechnic', '7:05 AM'],
    ['Ambattur Rakki', '7:15 AM'],
    ['Oragadam', '7:20 AM'],
    ['Pudur', '7:25 AM'],
    ['Wireless', '7:28 AM'],
    ['Kallikuppam', '7:31 AM'],
    ['Puzhal Camp', '7:35 AM'],
    ['College', '8:10 AM', 'North Parking Bay 135A']
  ]),
  makeRoute('136', 'Pattabiram', '7:05 AM', '8:10 AM', '13x Series (North Parking)', [
    ['Murugappa Polytechnic', '7:05 AM'],
    ['Thirumullaivoyal', '7:10 AM'],
    ['Ambattur Rakki', '7:15 AM'],
    ['Pudur', '7:17 AM'],
    ['Kallikuppam', '7:20 AM'],
    ['Surapet', '7:25 AM'],
    ['Velammal', '7:30 AM'],
    ['Kavankarai', '7:40 AM'],
    ['Red Hills', '7:45 AM'],
    ['College', '8:10 AM', 'North Parking Bay 136']
  ]),
  makeRoute('137', 'Puzhal Camp', '7:30 AM', '8:10 AM', '13x Series (North Parking)', [
    ['Puzhal Camp', '7:30 AM'],
    ['Puzhal Jail Stop', '7:32 AM'],
    ['Kavankarai', '7:35 AM'],
    ['Vadakarai', '7:40 AM'],
    ['Ambika Theatre', '7:45 AM'],
    ['Redhills', '7:50 AM'],
    ['College', '8:10 AM', 'North Parking Bay 137']
  ]),
  makeRoute('138', 'Avadi', '7:00 AM', '8:10 AM', '13x Series (North Parking)', [
    ['Avadi Depot', '7:00 AM'],
    ['Murugappa Polytechnic', '7:05 AM'],
    ['Thirumullaivoyal', '7:10 AM'],
    ['College', '8:10 AM', 'North Parking Bay 138']
  ]),
  makeRoute('141', 'T. Nagar', '6:45 AM', '8:10 AM', 'Central Avenue Right', [
    ['T. Nagar Panagal Park', '6:45 AM'],
    ['Pondy Bazaar', '6:50 AM'],
    ['Vani Mahal', '6:52 AM'],
    ['Vidhyodaya School', '6:55 AM'],
    ['Valluvarkottam', '7:00 AM'],
    ['Sterling Road', '7:03 AM'],
    ['Metha Nagar', '7:05 AM'],
    ['Anna Arch', '7:10 AM'],
    ['Roundana', '7:12 AM'],
    ['K4 Police Station', '7:15 AM'],
    ['Nathamuni', '7:20 AM'],
    ['College', '8:10 AM', 'Central Avenue Bay 141']
  ]),
  makeRoute('145', 'Kodambakkam', '6:50 AM', '8:10 AM', 'Central Avenue Right', [
    ['Meenakshi College', '6:50 AM'],
    ['Mahalingapuram', '6:55 AM'],
    ['Chetpet Signal', '6:55 AM'],
    ['Ega', '6:58 AM'],
    ["Pachaiyappa's College", '7:02 AM'],
    ['Aminjikarai Market', '7:06 AM'],
    ['Shenoy Nagar', '7:10 AM'],
    ['Chinthamani', '7:12 AM'],
    ['Nathamuni', '7:20 AM'],
    ['College', '8:10 AM', 'Central Avenue Bay 145']
  ]),
  makeRoute('153', 'Mogappair West', '7:00 AM', '8:10 AM', 'Main Parking Lot', [
    ['Mogappair West Depot', '7:00 AM'],
    ['Mosque', '7:05 AM'],
    ['Golden Flats', '7:10 AM'],
    ['Collector Nagar', '7:13 AM'],
    ['Waves', '7:15 AM'],
    ['Petrol Bunk', '7:17 AM'],
    ['Anna Nagar Depot', '7:19 AM'],
    ['Senthil Nagar', '7:25 AM'],
    ['RTO Office', '7:28 AM'],
    ['College', '8:10 AM', 'Main Campus Parking']
  ]),
  makeRoute('156', 'Mogappair East', '7:00 AM', '8:10 AM', 'Main Parking Lot', [
    ['Mogappair East Depot', '7:00 AM'],
    ['Collector Nagar', '7:05 AM'],
    ['College', '8:10 AM', 'Main Campus Parking']
  ]),
  makeRoute('157', 'Thiruverkadu Arch', '6:50 AM', '8:10 AM', 'Main Parking Lot', [
    ['Thiruverkadu Arch', '6:50 AM'],
    ['Maduravoyal', '6:55 AM'],
    ['Nerkundram', '7:00 AM'],
    ['Thirumangalam Signal', '7:05 AM'],
    ['Blue Star', '7:10 AM'],
    ['Shanthi Colony', '7:15 AM'],
    ['Anna Nagar West Depot', '7:20 AM'],
    ['College', '8:10 AM', 'Main Campus Parking']
  ]),
  makeRoute('158', 'Collector Nagar', '7:05 AM', '8:10 AM', 'Main Parking Lot', [
    ['Collector Nagar Bus Stop', '7:05 AM'],
    ['Padikuppam Road', '7:07 AM'],
    ['Thirumangalam', '7:15 AM'],
    ['College', '8:10 AM', 'Main Campus Parking']
  ]),
  makeRoute('162', 'Mandaveli', '6:35 AM', '8:10 AM', 'Central Avenue Right', [
    ['Kaliappa', '6:35 AM'],
    ['Mylapore Luz', '6:40 AM'],
    ['Ajantha', '6:42 AM'],
    ['Triplicane Post Office', '6:45 AM'],
    ['Royapettah Hospital', '6:45 AM'],
    ['Tarapore Towers', '6:48 AM'],
    ['Pudupet', '6:50 AM'],
    ['Egmore', '6:55 AM'],
    ['Kilpauk Garden', '7:02 AM'],
    ['ESI', '7:05 AM'],
    ['Ayanavaram', '7:07 AM'],
    ['I.C.F.', '7:10 AM'],
    ['Villivakkam', '7:12 AM'],
    ['Nathamuni', '7:15 AM'],
    ['College', '8:10 AM', 'Central Avenue Bay 162']
  ]),
  makeRoute('163', 'Purasawalkam', '6:45 AM', '8:10 AM', '16x Series (East Corner)', [
    ["Kelly's Signal", '6:45 AM'],
    ['Abirami Theatre', '6:47 AM'],
    ['Purasawalkam Tank', '6:50 AM'],
    ['Doveton', '6:53 AM'],
    ['Bhuvaneswari', '6:55 AM'],
    ['Otteri', '6:58 AM'],
    ['Agaram', '7:05 AM'],
    ['College', '8:10 AM', 'East Corner Bay 163']
  ]),
  makeRoute('165', 'Perambur', '7:00 AM', '8:10 AM', '16x Series (East Corner)', [
    ['Perambur Bus Depot', '7:00 AM'],
    ['Perambur Church', '7:05 AM'],
    ['Venus', '7:10 AM'],
    ['Kolathur', '7:15 AM'],
    ['Rettery', '7:20 AM'],
    ['College', '8:10 AM', 'East Corner Bay 165']
  ]),
  makeRoute('166', 'Thiru Vi Ka Nagar', '7:05 AM', '8:10 AM', '16x Series (East Corner)', [
    ['Thiru Vi Ka Nagar', '7:05 AM'],
    ['Agaram', '7:10 AM'],
    ['Periyar Nagar', '7:15 AM'],
    ['Kolathur Anna Statue', '7:20 AM'],
    ['Moogambikai', '7:25 AM'],
    ['Rettery', '7:30 AM'],
    ['College', '8:10 AM', 'East Corner Bay 166']
  ]),
  makeRoute('167', 'Kolathur Anna Statue', '7:10 AM', '8:10 AM', '16x Series (East Corner)', [
    ['Kolathur Anna Statue', '7:10 AM'],
    ['Moogambigai', '7:15 AM'],
    ['Rettery', '7:20 AM'],
    ['Vinayagapuram', '7:25 AM'],
    ['College', '8:10 AM', 'East Corner Bay 167']
  ]),
  makeRoute('172', 'Tollgate', '6:45 AM', '8:10 AM', '17x Series (Entry Road Left)', [
    ['Tollgate', '6:45 AM'],
    ['Tondiarpet Bus Depot', '6:50 AM'],
    ['Maharani', '6:55 AM'],
    ['Mint', '7:00 AM'],
    ['College', '8:10 AM', 'Entry Road Left Bay 172']
  ]),
  makeRoute('173', 'Kasimedu', '6:50 AM', '8:10 AM', '17x Series (Entry Road Left)', [
    ['Royapuram Market', '6:50 AM'],
    ['Tambuchetty', '7:05 AM'],
    ['Stanley Hospital', '7:10 AM'],
    ['Basin Bridge', '7:15 AM'],
    ['EB Bus Stand', '7:20 AM'],
    ['MR Nagar', '7:25 AM'],
    ['Sharma Nagar', '7:30 AM'],
    ['College', '8:10 AM', 'Entry Road Left Bay 173']
  ]),
  makeRoute('174', 'Ambedkar College Viyasarpadi', '7:05 AM', '8:10 AM', '17x Series (Entry Road Left)', [
    ['Mathur 1st Main Road', '7:05 AM'],
    ['Milk Colony Gate', '7:10 AM'],
    ['Arul Nagar', '7:15 AM'],
    ['Thapal Petty', '7:20 AM'],
    ['Cycle Shop', '7:25 AM'],
    ['Moolakadai', '7:30 AM'],
    ['Ambika Theatre', '7:35 AM'],
    ['Madhavaram 100 ft Road', '7:37 AM'],
    ['Camp', '7:45 AM'],
    ['College', '8:10 AM', 'Entry Road Left Bay 174']
  ]),
  makeRoute('175', 'Manali Market', '7:00 AM', '8:10 AM', '17x Series (Entry Road Left)', [
    ['Manali Market', '7:00 AM'],
    ['Mathur', '7:05 AM'],
    ['Milk Colony FG', '7:08 AM'],
    ['Milk Colony SG', '7:13 AM'],
    ['Arul Nagar', '7:17 AM'],
    ['Thapal Petty', '7:20 AM'],
    ['Moolakadai', '7:25 AM'],
    ['College', '8:10 AM', 'Entry Road Left Bay 175']
  ]),
  makeRoute('176', 'Madhavaram Bus Stand', '7:20 AM', '8:05 AM', '17x Series (Entry Road Left)', [
    ['Moolakkadai', '7:20 AM'],
    ['Thapalpetty', '7:25 AM'],
    ['Madhavaram Bus Stand', '7:30 AM'],
    ['Madhavaram Roundana', '7:40 AM'],
    ['College', '8:05 AM', 'Main Campus Parking']
  ]),
  makeRoute('181', 'Tiruvottiyur', '6:35 AM', '8:10 AM', '18x Series (Mini Forest East)', [
    ['Rajakadai', '6:35 AM'],
    ['Kaladipet', '6:38 AM'],
    ['Thiruvottiyur Police Station', '6:41 AM'],
    ['Ellaiamman Koil', '6:45 AM'],
    ['Theradi', '6:45 AM'],
    ['Vellanchetti School', '6:45 AM'],
    ['Tiruvottiyur Ajax', '6:45 AM'],
    ['Ennore Lift Gate', '6:50 AM'],
    ['Jothi Nagar', '6:55 AM'],
    ['MFL Corner', '7:05 AM'],
    ['College', '8:10 AM', 'Mini Forest East Bay 181']
  ]),
  makeRoute('182', 'Manali New Town', '6:50 AM', '8:10 AM', '18x Series (Mini Forest East)', [
    ['Manali New Town', '6:50 AM'],
    ['MMDA', '6:52 AM'],
    ['Nappalayam', '6:55 AM'],
    ['Athipattu', '7:00 AM'],
    ['Minjur', '7:10 AM'],
    ['College', '8:10 AM', 'Mini Forest East Bay 182']
  ]),
  makeRoute('183', 'Ponneri', '7:40 AM', '8:10 AM', '18x Series (Mini Forest East)', [
    ['Ponneri', '7:40 AM'],
    ['Anna Statue', '7:45 AM'],
    ['Thatchur', '7:55 AM'],
    ['College', '8:10 AM', 'Mini Forest East Bay 183']
  ]),
  makeRoute('184', 'Tiruvottiyur Ajax', '6:50 AM', '8:10 AM', '18x Series (Mini Forest East)', [
    ['Tiruvottiyur Ajax', '6:50 AM'],
    ['Ennore Lift Gate', '7:00 AM'],
    ['Jothi Nagar', '7:05 AM'],
    ['Sathyamurthy Nagar', '7:10 AM'],
    ['Minjur', '7:30 AM'],
    ['Ponneri', '7:45 AM'],
    ['College', '8:10 AM', 'Mini Forest East Bay 184']
  ]),
  makeRoute('191', 'Sunnambukulam', '7:20 AM', '8:10 AM', '190x Series (South of Main Block)', [
    ['Arambakkam', '7:20 AM'],
    ['Ramapuram', '7:25 AM'],
    ['Elavur', '7:35 AM'],
    ['IRT', '7:40 AM'],
    ['Gummidipoondi Bypass', '7:45 AM'],
    ['College', '8:10 AM', 'South Main Block Bay 191']
  ]),
  makeRoute('192', 'Uthukottai', '7:10 AM', '8:10 AM', '190x Series (South of Main Block)', [
    ['Uthukottai', '7:10 AM'],
    ['Komakkam Road', '7:15 AM'],
    ['Tharatchi', '7:20 AM'],
    ['Peranthur', '7:22 AM'],
    ['Palavakkam', '7:25 AM'],
    ['Thandalam', '7:35 AM'],
    ['Periyapalayam', '7:40 AM'],
    ['Kosavanpettai', '7:45 AM'],
    ['Arani', '7:50 AM'],
    ['Agaram', '7:55 AM'],
    ['Panapakkam', '8:00 AM'],
    ['College', '8:10 AM', 'South Main Block Bay 192']
  ]),
  makeRoute('193', 'Gummidipoondi Bazar', '7:40 AM', '8:10 AM', '190x Series (South of Main Block)', [
    ['Gummidipoondi Bazar', '7:40 AM'],
    ['Panapakkam', '7:50 AM'],
    ['College', '8:10 AM', 'South Main Block Bay 193']
  ]),
  makeRoute('194', 'Thiruvallur - Manavalan Nagar', '6:35 AM', '8:10 AM', '190x Series (South of Main Block)', [
    ['Manavalan Nagar', '6:35 AM'],
    ['Tiruvallur Railway Station', '6:40 AM'],
    ['Govt. Hospital', '6:45 AM'],
    ['Tiruvallur Bus Stand', '6:48 AM'],
    ['Theradi', '6:50 AM'],
    ['Thamaraipakkam Kootroad', '7:20 AM'],
    ['Periyapalayam', '7:40 AM'],
    ['Arani', '7:50 AM'],
    ['College', '8:10 AM', 'South Main Block Bay 194']
  ]),
  makeRoute('195', 'Uthukottai (Express)', '7:10 AM', '8:10 AM', '190x Series (South of Main Block)', [
    ['Uthukottai', '7:10 AM'],
    ['Palavakkam', '7:25 AM'],
    ['Periyapalayam', '7:40 AM'],
    ['Arani', '7:50 AM'],
    ['College', '8:10 AM', 'Main Block Bay']
  ]),
  makeRoute('196', 'Thiruvallur', '6:45 AM', '8:10 AM', '190x Series (South of Main Block)', [
    ['Thiruvallur', '6:45 AM'],
    ['Theradi', '6:40 AM'],
    ['Ekadu', '7:00 AM'],
    ['Thamaraipakkam Kootroad', '7:15 AM'],
    ['Vengal', '7:30 AM'],
    ['Kanniputhur', '7:40 AM'],
    ['Manjankaranai', '7:45 AM'],
    ['Janappanchathiram', '7:55 AM'],
    ['College', '8:10 AM', 'South Main Block Bay 196']
  ]),
  makeRoute('Spare', 'Wheels India (Standby)', '8:00 AM', '9:00 AM', 'Maintenance Standby', [
    ['Wheels India', '8:00 AM'],
    ['College', '9:00 AM', 'Only for breakdown maintenance purpose']
  ], {
    shift: 'Standby / Maintenance',
    busNumber: 'TN-20-RMK-SPARE'
  })
];

const DEFAULT_NOTICES = [
  {
    id: 'N-1',
    title: 'All 38 Campus Bus Routes Active',
    priority: 'normal',
    date: 'Dec 30, 2026',
    body: 'Students can check their boarding time, stop sequence, and evening campus parking bay in the Interactive Campus Bay Map below.'
  },
  {
    id: 'N-2',
    title: 'Route 112 & 111 Evening Boarding',
    priority: 'normal',
    date: 'Dec 30, 2026',
    body: '111 and 112 buses are parked along the Main Gate entry road (right side). Please board 10 minutes before departure.'
  },
  {
    id: 'N-3',
    title: 'Spare Bus Standby Notice',
    priority: 'delay',
    date: 'Dec 30, 2026',
    body: 'Spare bus (Wheels India 8:00 AM → College 9:00 AM) operates strictly for breakdown or maintenance backup.'
  }
];

const DEFAULT_MAP_BAYS = [
  // Main Bus Parking Lot - Left vertical stack (top to bottom: 131, 136, 138, 138A, 135, 132, 137)
  { bayId: 'B-131', routeId: '131', zone: 'Main Bus Parking Lot (13x)', x: 100, y: 312, w: 50, h: 30 },
  { bayId: 'B-136', routeId: '136', zone: 'Main Bus Parking Lot (13x)', x: 100, y: 348, w: 50, h: 30 },
  { bayId: 'B-138', routeId: '138', zone: 'Main Bus Parking Lot (13x)', x: 100, y: 384, w: 50, h: 30 },
  { bayId: 'B-138A', routeId: '138A', zone: 'Main Bus Parking Lot (13x)', x: 100, y: 420, w: 50, h: 30 },
  { bayId: 'B-135', routeId: '135', zone: 'Main Bus Parking Lot (13x)', x: 100, y: 456, w: 50, h: 30 },
  { bayId: 'B-132', routeId: '132', zone: 'Main Bus Parking Lot (13x)', x: 100, y: 492, w: 50, h: 30 },
  { bayId: 'B-137', routeId: '137', zone: 'Main Bus Parking Lot (13x)', x: 100, y: 528, w: 50, h: 30 },

  // Main Bus Parking Lot - Top right (Ex, 166, 165, 163)
  { bayId: 'B-EX1', routeId: '', zone: 'Main Bus Parking Lot', x: 214, y: 292, w: 38, h: 28 },
  { bayId: 'B-166', routeId: '166', zone: 'Main Bus Parking Lot (16x)', x: 154, y: 326, w: 32, h: 28 },
  { bayId: 'B-165', routeId: '165', zone: 'Main Bus Parking Lot (16x)', x: 188, y: 326, w: 32, h: 28 },
  { bayId: 'B-163', routeId: '163', zone: 'Main Bus Parking Lot (16x)', x: 222, y: 326, w: 32, h: 28 },

  // Spine Road (RMK College Rd) - 157, 153
  { bayId: 'B-157', routeId: '157', zone: 'RMK College Rd (Spine)', x: 262, y: 508, w: 46, h: 28 },
  { bayId: 'B-153', routeId: '153', zone: 'RMK College Rd (Spine)', x: 262, y: 542, w: 46, h: 28 },

  // Entry Road (Left of Roundabout)
  { bayId: 'B-111', routeId: '111', zone: 'Main Gate Entry Road (11x)', x: 118, y: 586, w: 48, h: 28 },
  { bayId: 'B-112', routeId: '112', zone: 'Main Gate Entry Road (11x)', x: 172, y: 586, w: 48, h: 28 },
  { bayId: 'B-121', routeId: '121', zone: 'Main Gate Entry Road', x: 118, y: 642, w: 48, h: 28 },
  { bayId: 'B-172', routeId: '172', zone: 'Main Gate Entry Road (17x)', x: 172, y: 642, w: 48, h: 28 },

  // Entry Road (Right of Roundabout)
  { bayId: 'B-162', routeId: '162', zone: 'Central Entry Road', x: 318, y: 586, w: 48, h: 28 },
  { bayId: 'B-141', routeId: '141', zone: 'Central Entry Road', x: 372, y: 586, w: 48, h: 28 },
  { bayId: 'B-145', routeId: '145', zone: 'Central Entry Road', x: 426, y: 586, w: 48, h: 28 },
  { bayId: 'B-173', routeId: '173', zone: 'Central Entry Road (17x)', x: 318, y: 642, w: 48, h: 28 },
  { bayId: 'B-174', routeId: '174', zone: 'Central Entry Road (17x)', x: 372, y: 642, w: 48, h: 28 },
  { bayId: 'B-175', routeId: '175', zone: 'Central Entry Road (17x)', x: 426, y: 642, w: 48, h: 28 },

  // Cross Road (Above Mini Forest) - 181, 184, 182, 183, 186
  { bayId: 'B-181', routeId: '181', zone: 'Cross Road (18x)', x: 332, y: 316, w: 50, h: 28 },
  { bayId: 'B-184', routeId: '184', zone: 'Cross Road (18x)', x: 388, y: 316, w: 50, h: 28 },
  { bayId: 'B-182', routeId: '182', zone: 'Cross Road (18x)', x: 444, y: 316, w: 50, h: 28 },
  { bayId: 'B-183', routeId: '183', zone: 'Cross Road (18x)', x: 500, y: 316, w: 50, h: 28 },
  { bayId: 'B-186', routeId: '186', zone: 'Cross Road (18x)', x: 556, y: 316, w: 50, h: 28 },

  // Above Main Block - 191A
  { bayId: 'B-191A', routeId: '191A', zone: 'Main Block North Bay', x: 492, y: 460, w: 54, h: 28 },

  // South Bus Parking (190x Series)
  { bayId: 'B-193', routeId: '193', zone: 'South Bus Parking (190x)', x: 618, y: 552, w: 54, h: 28 },
  { bayId: 'B-191', routeId: '191', zone: 'South Bus Parking (190x)', x: 694, y: 552, w: 54, h: 28 },
  { bayId: 'B-192', routeId: '192', zone: 'South Bus Parking (190x)', x: 756, y: 552, w: 54, h: 28 },
  { bayId: 'B-194', routeId: '194', zone: 'South Bus Parking (190x)', x: 818, y: 552, w: 54, h: 28 },
  { bayId: 'B-196', routeId: '196', zone: 'South Bus Parking (190x)', x: 880, y: 552, w: 54, h: 28 }
];

const DEFAULT_MAP_BUILDINGS = [
  { buildingId: 'BLD-LIB', title: 'LIB & LAB', subtitle: 'Library & Laboratories', shape: 'rect', x: 548, y: 120, w: 220, h: 150 },
  { buildingId: 'BLD-MAIN', title: 'MAIN BLOCK', subtitle: 'IOB Bank • ATM', shape: 'stepped-l', x: 478, y: 496, w: 108, h: 268 },
  { buildingId: 'BLD-TEMPLE', title: 'Vinayagar Temple', subtitle: '', shape: 'temple', x: 155, y: 715, w: 110, h: 72 }
];

const DEFAULT_MAP_ZONES = [
  { zoneId: 'Z-HIGHWAY', label: 'GNT RD / HIGHWAY', sublabel: '', kind: 'road', x: 12, y: 18, w: 58, h: 820, dashed: false },
  { zoneId: 'Z-GATE', label: 'MAIN GATE', sublabel: '', kind: 'dark', x: 74, y: 580, w: 32, h: 88, dashed: false },
  { zoneId: 'Z-ENTRY-RD', label: '', sublabel: '', kind: 'road', x: 106, y: 602, w: 372, h: 42, dashed: false },
  { zoneId: 'Z-SPINE-RD', label: '', sublabel: '', kind: 'road', x: 260, y: 292, w: 50, h: 310, dashed: false },
  { zoneId: 'Z-CROSS-RD', label: '', sublabel: '', kind: 'road', x: 318, y: 310, w: 510, h: 40, dashed: false },
  { zoneId: 'Z-BUS-LOT', label: 'MAIN BUS PARKING LOT', sublabel: '', kind: 'parking', x: 86, y: 286, w: 170, h: 280, dashed: false, labelPos: 'top' },
  { zoneId: 'Z-FOREST', label: 'MINI FOREST', sublabel: 'Green Belt', kind: 'park', x: 324, y: 368, w: 168, h: 172, dashed: true },
  { zoneId: 'Z-SOUTH-PARK', label: 'SOUTH GARDEN', sublabel: '', kind: 'park', x: 324, y: 682, w: 150, h: 148, dashed: true },
  { zoneId: 'Z-SOUTH-LOT', label: 'SOUTH BUS PARKING (190x)', sublabel: '', kind: 'parking', x: 598, y: 530, w: 450, h: 72, dashed: true, labelPos: 'bottom' }
];

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return structuredClone(fallback);
    return JSON.parse(raw);
  } catch {
    return structuredClone(fallback);
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

const CLOUD_KEY_MAP = {
  routes: STORAGE_KEYS.ROUTES,
  notices: STORAGE_KEYS.NOTICES,
  settings: STORAGE_KEYS.SETTINGS,
  map_bays: STORAGE_KEYS.MAP_BAYS,
  map_buildings: STORAGE_KEYS.MAP_BUILDINGS,
  map_zones: STORAGE_KEYS.MAP_ZONES
};

async function pushCloudState(cloudKey, value) {
  const passcode = sessionStorage.getItem(ADMIN_PASS_SESSION_KEY);
  if (!passcode) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/save_transport_state`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        p_passcode: passcode,
        p_key: cloudKey,
        p_data: value
      })
    });
    if (!res.ok) return false;
    return await res.json();
  } catch {
    return false;
  }
}

export const TransportStore = {
  async syncFromCloud() {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/campus_transport_state?select=key,data`,
        {
          headers: { apikey: SUPABASE_KEY }
        }
      );
      if (!res.ok) return false;
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length) return false;
      for (const row of rows) {
        const storageKey = CLOUD_KEY_MAP[row.key];
        if (storageKey && row.data !== undefined && row.data !== null) {
          saveJSON(storageKey, row.data);
        }
      }
      return true;
    } catch {
      return false;
    }
  },
  async verifyPasscodeCloud(passcode) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/verify_admin_passcode`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ p_passcode: passcode })
      });
      if (!res.ok) return passcode === (this.getSettings().adminPasscode || 'rmkadmin2026');
      return Boolean(await res.json());
    } catch {
      return passcode === (this.getSettings().adminPasscode || 'rmkadmin2026');
    }
  },
  async updatePasscodeCloud(currentPasscode, newPasscode) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/update_admin_passcode`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          p_current_passcode: currentPasscode,
          p_new_passcode: newPasscode
        })
      });
      if (!res.ok) return false;
      return Boolean(await res.json());
    } catch {
      return false;
    }
  },
  getSettings() {
    return loadJSON(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  },
  saveSettings(settings) {
    const publicSettings = { ...settings };
    delete publicSettings.adminPasscode;
    saveJSON(STORAGE_KEYS.SETTINGS, publicSettings);
    pushCloudState('settings', publicSettings);
  },
  getRoutes() {
    return loadJSON(STORAGE_KEYS.ROUTES, DEFAULT_ROUTES);
  },
  saveRoutes(routes) {
    saveJSON(STORAGE_KEYS.ROUTES, routes);
    pushCloudState('routes', routes);
  },
  upsertRoute(route) {
    const routes = this.getRoutes();
    const idx = routes.findIndex((r) => r.id === route.id);
    if (idx >= 0) {
      routes[idx] = route;
    } else {
      routes.unshift(route);
    }
    this.saveRoutes(routes);
    return routes;
  },
  deleteRoute(id) {
    const routes = this.getRoutes().filter((r) => r.id !== id);
    this.saveRoutes(routes);
    return routes;
  },
  getNotices() {
    return loadJSON(STORAGE_KEYS.NOTICES, DEFAULT_NOTICES);
  },
  saveNotices(notices) {
    saveJSON(STORAGE_KEYS.NOTICES, notices);
    pushCloudState('notices', notices);
  },
  addNotice(notice) {
    const notices = this.getNotices();
    notices.unshift(notice);
    this.saveNotices(notices);
    return notices;
  },
  deleteNotice(id) {
    const notices = this.getNotices().filter((n) => n.id !== id);
    this.saveNotices(notices);
    return notices;
  },
  getMapBays() {
    return loadJSON(STORAGE_KEYS.MAP_BAYS, DEFAULT_MAP_BAYS);
  },
  saveMapBays(bays) {
    saveJSON(STORAGE_KEYS.MAP_BAYS, bays);
    pushCloudState('map_bays', bays);
  },
  resetMapBays() {
    saveJSON(STORAGE_KEYS.MAP_BAYS, DEFAULT_MAP_BAYS);
    pushCloudState('map_bays', DEFAULT_MAP_BAYS);
    return structuredClone(DEFAULT_MAP_BAYS);
  },
  getMapBuildings() {
    return loadJSON(STORAGE_KEYS.MAP_BUILDINGS, DEFAULT_MAP_BUILDINGS);
  },
  saveMapBuildings(buildings) {
    saveJSON(STORAGE_KEYS.MAP_BUILDINGS, buildings);
    pushCloudState('map_buildings', buildings);
  },
  resetMapBuildings() {
    saveJSON(STORAGE_KEYS.MAP_BUILDINGS, DEFAULT_MAP_BUILDINGS);
    pushCloudState('map_buildings', DEFAULT_MAP_BUILDINGS);
    return structuredClone(DEFAULT_MAP_BUILDINGS);
  },
  getMapZones() {
    return loadJSON(STORAGE_KEYS.MAP_ZONES, DEFAULT_MAP_ZONES);
  },
  saveMapZones(zones) {
    saveJSON(STORAGE_KEYS.MAP_ZONES, zones);
    pushCloudState('map_zones', zones);
  },
  resetMapZones() {
    saveJSON(STORAGE_KEYS.MAP_ZONES, DEFAULT_MAP_ZONES);
    pushCloudState('map_zones', DEFAULT_MAP_ZONES);
    return structuredClone(DEFAULT_MAP_ZONES);
  },
  resetAll() {
    this.saveRoutes(DEFAULT_ROUTES);
    this.saveNotices(DEFAULT_NOTICES);
    this.saveSettings(DEFAULT_SETTINGS);
    this.saveMapBays(DEFAULT_MAP_BAYS);
    this.saveMapBuildings(DEFAULT_MAP_BUILDINGS);
    this.saveMapZones(DEFAULT_MAP_ZONES);
  }
};
