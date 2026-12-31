/* ==========================================================
   NITYASEVA 2.0 — Astronomical Hindu Calendar & Panchang Engine
   Pure client-side Drik-Siddhanta calculations (Jean Meeus solar
   & lunar algorithms + Chitrapaksha / Lahiri Ayanamsha)
   - Location-dependent Sunrise, Sunset, Moonrise, Moonset
   - Accurate Tithi, Nakshatra, Yoga, Karana with transition times
   - Amanta (Maharashtra) & Purnimanta lunar months + Adhik Maas
   - Shaka Samvat & 60-year Samvatsar cycle
   - Rahukal, Yamaganda, Gulika, Abhijit Muhurta, Brahma & Pradosh
   - Astronomical Festival & Vrat rules linked to real NITYASEVA IDs
   - Zero hardcoded daily fake data • Zero exposed secret API keys
   ========================================================== */

'use strict';

(function (global) {
  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;
  const CACHE_KEY = 'nityaseva_panchang_cache_v1';

  /* Optional backend proxy endpoint (NEVER put secret API keys here!)
     If you configure a server-side proxy backed by env vars, set its URL. */
  const API_CONFIG = {
    endpoint: '', // e.g. '/api/panchang'
    timeoutMs: 6000
  };

  /* ================= CITY DATABASE ================= */
  const CITIES = [
    { id: 'pune', nameMr: 'पुणे', nameEn: 'Pune', state: 'महाराष्ट्र', region: 'maharashtra', lat: 18.5204, lon: 73.8567, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'mumbai', nameMr: 'मुंबई', nameEn: 'Mumbai', state: 'महाराष्ट्र', region: 'maharashtra', lat: 19.0760, lon: 72.8777, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'dombivli', nameMr: 'डोंबिवली', nameEn: 'Dombivli', state: 'महाराष्ट्र', region: 'maharashtra', lat: 19.2183, lon: 73.0867, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'thane', nameMr: 'ठाणे', nameEn: 'Thane', state: 'महाराष्ट्र', region: 'maharashtra', lat: 19.2183, lon: 72.9781, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'nagpur', nameMr: 'नागपूर', nameEn: 'Nagpur', state: 'महाराष्ट्र', region: 'maharashtra', lat: 21.1458, lon: 79.0882, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'nashik', nameMr: 'नाशिक', nameEn: 'Nashik', state: 'महाराष्ट्र', region: 'maharashtra', lat: 19.9975, lon: 73.7898, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'sambhajinagar', nameMr: 'छत्रपती संभाजीनगर', nameEn: 'Chh. Sambhajinagar', state: 'महाराष्ट्र', region: 'maharashtra', lat: 19.8762, lon: 75.3433, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'kolhapur', nameMr: 'कोल्हापूर', nameEn: 'Kolhapur', state: 'महाराष्ट्र', region: 'maharashtra', lat: 16.7050, lon: 74.2433, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'satara', nameMr: 'सातारा', nameEn: 'Satara', state: 'महाराष्ट्र', region: 'maharashtra', lat: 17.6805, lon: 74.0183, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'sangli', nameMr: 'सांगली', nameEn: 'Sangli', state: 'महाराष्ट्र', region: 'maharashtra', lat: 16.8524, lon: 74.5815, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'solapur', nameMr: 'सोलापूर', nameEn: 'Solapur', state: 'महाराष्ट्र', region: 'maharashtra', lat: 17.6599, lon: 75.9064, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'akkalkot', nameMr: 'अक्कलकोट', nameEn: 'Akkalkot', state: 'महाराष्ट्र', region: 'maharashtra', lat: 17.5240, lon: 76.2057, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'pandharpur', nameMr: 'पंढरपूर', nameEn: 'Pandharpur', state: 'महाराष्ट्र', region: 'maharashtra', lat: 17.6749, lon: 75.3237, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'shirdi', nameMr: 'शिर्डी', nameEn: 'Shirdi', state: 'महाराष्ट्र', region: 'maharashtra', lat: 19.7645, lon: 74.4762, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'tryambakeshwar', nameMr: 'त्र्यंबकेश्वर', nameEn: 'Trimbakeshwar', state: 'महाराष्ट्र', region: 'maharashtra', lat: 19.9322, lon: 73.5306, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'ahilyanagar', nameMr: 'अहिल्यानगर', nameEn: 'Ahilyanagar', state: 'महाराष्ट्र', region: 'maharashtra', lat: 19.0948, lon: 74.7480, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'jalgaon', nameMr: 'जळगाव', nameEn: 'Jalgaon', state: 'महाराष्ट्र', region: 'maharashtra', lat: 21.0077, lon: 75.5626, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'amravati', nameMr: 'अमरावती', nameEn: 'Amravati', state: 'महाराष्ट्र', region: 'maharashtra', lat: 20.9320, lon: 77.7523, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'akola', nameMr: 'अकोला', nameEn: 'Akola', state: 'महाराष्ट्र', region: 'maharashtra', lat: 20.7002, lon: 77.0082, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'ratnagiri', nameMr: 'रत्नागिरी', nameEn: 'Ratnagiri', state: 'महाराष्ट्र', region: 'maharashtra', lat: 16.9902, lon: 73.3120, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'nanded', nameMr: 'नांदेड', nameEn: 'Nanded', state: 'महाराष्ट्र', region: 'maharashtra', lat: 19.1383, lon: 77.3210, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'latur', nameMr: 'लातूर', nameEn: 'Latur', state: 'महाराष्ट्र', region: 'maharashtra', lat: 18.4088, lon: 76.5604, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'ganagapur', nameMr: 'गाणगापूर', nameEn: 'Ganagapur', state: 'कर्नाटक', region: 'india', lat: 17.1904, lon: 76.5269, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'belagavi', nameMr: 'बेळगाव', nameEn: 'Belagavi', state: 'कर्नाटक', region: 'india', lat: 15.8497, lon: 74.4977, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'goa', nameMr: 'पणजी (गोवा)', nameEn: 'Panaji (Goa)', state: 'गोवा', region: 'india', lat: 15.4909, lon: 73.8278, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'indore', nameMr: 'इंदूर', nameEn: 'Indore', state: 'मध्य प्रदेश', region: 'india', lat: 22.7196, lon: 75.8577, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'ujjain', nameMr: 'उज्जैन', nameEn: 'Ujjain', state: 'मध्य प्रदेश', region: 'india', lat: 23.1765, lon: 75.7885, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'varanasi', nameMr: 'वाराणसी (काशी)', nameEn: 'Varanasi', state: 'उत्तर प्रदेश', region: 'india', lat: 25.3176, lon: 82.9739, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'delhi', nameMr: 'नवी दिल्ली', nameEn: 'New Delhi', state: 'दिल्ली', region: 'india', lat: 28.6139, lon: 77.2090, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'hyderabad', nameMr: 'हैदराबाद', nameEn: 'Hyderabad', state: 'तेलंगणा', region: 'india', lat: 17.3850, lon: 78.4867, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'bengaluru', nameMr: 'बेंगळुरू', nameEn: 'Bengaluru', state: 'कर्नाटक', region: 'india', lat: 12.9716, lon: 77.5946, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'kolkata', nameMr: 'कोलकाता', nameEn: 'Kolkata', state: 'पश्चिम बंगाल', region: 'india', lat: 22.5726, lon: 88.3639, tz: 'Asia/Kolkata', tzOffsetMin: 330 },
    { id: 'ahmedabad', nameMr: 'अहमदाबाद', nameEn: 'Ahmedabad', state: 'गुजरात', region: 'india', lat: 23.0225, lon: 72.5714, tz: 'Asia/Kolkata', tzOffsetMin: 330 }
  ];

  const DEFAULT_CITY = CITIES[0]; // पुणे

  /* ================= MARATHI TERMINOLOGY ================= */
  const WEEKDAYS_MR = ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
  const WEEKDAYS_SHORT_MR = ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
  const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const GREG_MONTHS_MR = [
    'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
    'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'
  ];

  const HINDU_MONTHS_MR = [
    'चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ', 'श्रावण', 'भाद्रपद',
    'आश्विन', 'कार्तिक', 'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन'
  ];

  const TITHI_NAMES_MR = [
    'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी',
    'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
    'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पौर्णिमा',
    'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी',
    'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
    'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'अमावस्या'
  ];

  const NAKSHATRA_NAMES_MR = [
    'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा',
    'पुनर्वसू', 'पुष्य', 'आश्लेषा', 'मघा', 'पूर्वा फाल्गुनी', 'उत्तरा फाल्गुनी',
    'हस्त', 'चित्रा', 'स्वाती', 'विशाखा', 'अनुराधा', 'ज्येष्ठा',
    'मूळ', 'पूर्वाषाढा', 'उत्तराषाढा', 'श्रवण', 'धनिष्ठा', 'शततारका',
    'पूर्वा भाद्रपदा', 'उत्तरा भाद्रपदा', 'रेवती'
  ];

  const YOGA_NAMES_MR = [
    'विष्कंभ', 'प्रीती', 'आयुष्मान', 'सौभाग्य', 'शोभन', 'अतिगंड',
    'सुकर्मा', 'धृती', 'शूल', 'गंड', 'वृद्धी', 'ध्रुव',
    'व्याघात', 'हर्षण', 'वज्र', 'सिद्धी', 'व्यतीपात', 'वरीयान',
    'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल',
    'ब्रह्म', 'ऐंद्र', 'वैधृति'
  ];

  const KARANA_ROTATING_MR = ['बव', 'बालव', 'कौलव', 'तैतिल', 'गर', 'वणिज', 'विष्टी (भद्रा)'];

  const RASHI_NAMES_MR = [
    'मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या',
    'तुळ', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'
  ];

  const SAMVATSARS_MR = [
    'प्रभव', 'विभव', 'शुक्ल', 'प्रमोद', 'प्रजापती', 'अंगिरा', 'श्रीमुख', 'भाव', 'युवा', 'धाता',
    'ईश्वर', 'बहुधान्य', 'प्रमाथी', 'विक्रम', 'वृषप्रजापती', 'चित्रभानू', 'स्वभानू', 'तारण', 'पार्थिव', 'व्यय',
    'सर्वजित', 'सर्वधारी', 'विरोधी', 'विकृती', 'खर', 'नंदन', 'विजय', 'जय', 'मन्मथ', 'दुर्मुख',
    'हेमलंब', 'विलंब', 'विकारी', 'शर्वरी', 'प्लव', 'शुभकृत', 'शोभकृत', 'क्रोधी', 'विश्वावसु', 'पराभव',
    'प्लवंग', 'कीलक', 'सौम्य', 'साधारण', 'विरोधकृत', 'परिधावी', 'प्रमादी', 'आनंद', 'राक्षस', 'नल',
    'पिंगल', 'काळयुक्त', 'सिद्धार्थी', 'रौद्र', 'दुर्मती', 'दुंदुभी', 'रुधिरोद्गारी', 'रक्ताक्ष', 'क्रोधन', 'अक्षय'
  ];

  /* Daytime Choghadiya order (from sunrise, 8 segments) */
  const CHOGHADIYA_MAP = {
    'उद्वेग': { type: 'ashubh', label: 'उद्वेग (अशुभ)' },
    'चर': { type: 'neutral', label: 'चर (सामान्य/प्रवास)' },
    'लाभ': { type: 'shubh', label: 'लाभ (शुभ)' },
    'अमृत': { type: 'shubh', label: 'अमृत (उत्तम शुभ)' },
    'काळ': { type: 'ashubh', label: 'काळ (अशुभ)' },
    'शुभ': { type: 'shubh', label: 'शुभ' },
    'रोग': { type: 'ashubh', label: 'रोग (अशुभ)' }
  };
  const DAY_CHOGHADIYA_START = { 0: 'उद्वेग', 1: 'अमृत', 2: 'रोग', 3: 'लाभ', 4: 'शुभ', 5: 'चर', 6: 'काळ' };
  const CHOGHADIYA_SEQ = ['उद्वेग', 'चर', 'लाभ', 'अमृत', 'काळ', 'शुभ', 'रोग'];

  /* Rahukal, Yamaganda, Gulika 1-indexed segments of 8 daytime parts by weekday (0=Sun..6=Sat) */
  const RAHUKAL_SEG = [8, 2, 7, 5, 6, 4, 3];
  const YAMAGANDA_SEG = [5, 4, 3, 2, 1, 7, 6];
  const GULIKA_SEG = [7, 6, 5, 4, 3, 2, 1];

  const MARATHI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  function toMr(v) {
    return String(v).replace(/\d/g, (d) => MARATHI_DIGITS[Number(d)]);
  }
  function norm360(x) {
    const r = x % 360;
    return r < 0 ? r + 360 : r;
  }
  function norm180(x) {
    let r = norm360(x);
    if (r > 180) r -= 360;
    return r;
  }
  function karanaName(idx60) {
    if (idx60 === 0) return 'किंस्तुघ्न';
    if (idx60 === 57) return 'शकुनि';
    if (idx60 === 58) return 'चतुष्पाद';
    if (idx60 === 59) return 'नाग';
    return KARANA_ROTATING_MR[(idx60 - 1) % 7];
  }

  /* ================= JULIAN DAY HELPERS ================= */
  function toJD(y, m, d, utHours) {
    const hh = utHours || 0;
    let yy = y;
    let mm = m;
    if (mm <= 2) {
      yy -= 1;
      mm += 12;
    }
    const A = Math.floor(yy / 100);
    const B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (yy + 4716)) + Math.floor(30.6001 * (mm + 1)) + d + hh / 24 + B - 1524.5;
  }

  function jdToLocalParts(jd, tzOffsetMin) {
    const localJD = jd + (tzOffsetMin || 330) / 1440;
    const z = Math.floor(localJD + 0.5);
    const f = localJD + 0.5 - z;
    let a = z;
    if (z >= 2299161) {
      const alpha = Math.floor((z - 1867216.25) / 36524.25);
      a = z + 1 + alpha - Math.floor(alpha / 4);
    }
    const b = a + 1524;
    const c = Math.floor((b - 122.1) / 365.25);
    const d = Math.floor(365.25 * c);
    const e = Math.floor((b - d) / 30.6001);
    const day = b - d - Math.floor(30.6001 * e);
    const month = e < 14 ? e - 1 : e - 13;
    const year = month > 2 ? c - 4716 : c - 4715;
    const totalMin = Math.round(f * 1440);
    const hour = Math.floor(totalMin / 60);
    const minute = totalMin % 60;
    return { year, month, day, hour, minute };
  }

  function formatTimeMr(jd, tzOffsetMin, refDateKey) {
    if (jd === null || jd === undefined || !isFinite(jd)) return 'उपलब्ध नाही';
    const p = jdToLocalParts(jd, tzOffsetMin);
    let h = p.hour;
    let m = p.minute;
    let dayShift = 0;
    if (h >= 24) { h -= 24; dayShift = 1; }
    const hh12 = h % 12 === 0 ? 12 : h % 12;
    const period = h < 12 ? (h < 4 ? 'रात्री' : h < 12 ? 'स.' : '') : (h < 16 ? 'दु.' : h < 20 ? 'सायं.' : 'रात्री');
    const base = `${period} ${toMr(String(hh12))}:${toMr(String(m).padStart(2, '0'))}`;
    if (refDateKey) {
      const shifted = dayShift ? addDays(p.year, p.month, p.day, dayShift) : { y: p.year, m: p.month, d: p.day };
      const key = dateKey(shifted.y, shifted.m, shifted.d);
      if (key > refDateKey) {
        return `${base} (पुढील दिवस)`;
      }
      if (key < refDateKey) {
        return `${base} (मागील दिवस)`;
      }
    }
    return base;
  }

  function formatTime24(jd, tzOffsetMin) {
    if (jd === null || jd === undefined || !isFinite(jd)) return '--:--';
    const p = jdToLocalParts(jd, tzOffsetMin);
    let h = p.hour >= 24 ? p.hour - 24 : p.hour;
    return `${String(h).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
  }

  function dateKey(y, m, d) {
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  function addDays(y, m, d, delta) {
    const dt = new Date(Date.UTC(y, m - 1, d + delta));
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }

  function weekdayOf(y, m, d) {
    return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  }

  /* ================= SOLAR, LUNAR & AYANAMSHA ================= */
  // Jean Meeus Astronomical Algorithms Ch. 25 (Sun apparent geocentric longitude)
  function sunLongitude(jd) {
    const T = (jd - 2451545.0) / 36525.0;
    const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    const M = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    const Mr = M * DEG2RAD;
    const C =
      (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr) +
      (0.019993 - 0.000101 * T) * Math.sin(2 * Mr) +
      0.000289 * Math.sin(3 * Mr);
    const trueLon = L0 + C;
    const omega = 125.04 - 1934.136 * T;
    const apparentLon = trueLon - 0.00569 - 0.00478 * Math.sin(omega * DEG2RAD);
    return norm360(apparentLon);
  }

  function meanObliquity(T) {
    return 23.439291 - 0.0130042 * T - 1.64e-7 * T * T + 5.04e-7 * T * T * T;
  }

  function nutationLon(T) {
    const omega = (125.04452 - 1934.136261 * T) * DEG2RAD;
    const L = (280.4665 + 36000.7698 * T) * DEG2RAD;
    const Lp = (218.3165 + 481267.8813 * T) * DEG2RAD;
    return (-17.20 * Math.sin(omega) - 1.32 * Math.sin(2 * L) - 0.23 * Math.sin(2 * Lp) + 0.21 * Math.sin(2 * omega)) / 3600;
  }

  // Jean Meeus Astronomical Algorithms Ch. 47 (principal terms for Moon lon, lat, distance)
  function moonPosition(jd) {
    const T = (jd - 2451545.0) / 36525.0;
    const T2 = T * T;
    const T3 = T2 * T;
    const T4 = T3 * T;

    const Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000);
    const D = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000);
    const M = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000);
    const Mp = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000);
    const F = norm360(93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000);

    const A1 = norm360(119.75 + 131.849 * T);
    const A2 = norm360(53.09 + 479264.290 * T);
    const A3 = norm360(313.45 + 481266.484 * T);

    const E = 1 - 0.002516 * T - 0.0000074 * T2;
    const E2 = E * E;

    // [D, M, Mp, F, coeffLon (1e-6 deg), coeffDist (1e-3 km)]
    const LON_TERMS = [
      [0, 0, 1, 0, 6288774, -20905355],
      [2, 0, -1, 0, 1274027, -3699111],
      [2, 0, 0, 0, 658314, -2955968],
      [0, 0, 2, 0, 213618, -569925],
      [0, 1, 0, 0, -185116, 48888],
      [0, 0, 0, 2, -114332, -3149],
      [2, 0, -2, 0, 58793, 246158],
      [2, -1, -1, 0, 57066, -152138],
      [2, 0, 1, 0, 53322, -170733],
      [2, -1, 0, 0, 45758, -204586],
      [0, 1, -1, 0, -40923, -129620],
      [1, 0, 0, 0, -34720, 108743],
      [0, 1, 1, 0, -30383, 104755],
      [2, 0, 0, -2, 15327, 10321],
      [0, 0, 1, 2, -12528, 0],
      [0, 0, 1, -2, 10980, 79661],
      [4, 0, -1, 0, 10675, -34782],
      [0, 0, 3, 0, 10034, -23210],
      [4, 0, -2, 0, 8548, -21636],
      [2, 1, -1, 0, -7888, 24208],
      [2, 1, 0, 0, -6766, 30824],
      [1, 0, -1, 0, -5163, -8379],
      [1, 1, 0, 0, 4987, -16675],
      [2, -1, 1, 0, 4036, -12831],
      [2, 0, 2, 0, 3994, -10445],
      [4, 0, 0, 0, 3861, -11650],
      [2, 0, -3, 0, 3665, 14403],
      [0, 1, -2, 0, -2689, -7003],
      [2, 0, -1, 2, -2602, 0],
      [2, -1, -2, 0, 2390, 10056],
      [1, 0, 1, 0, -2348, 6322],
      [2, -2, 0, 0, 2236, -9884],
      [0, 1, 2, 0, -2120, 5751],
      [0, 2, 0, 0, -2069, 0],
      [2, -2, -1, 0, 2048, -4950],
      [2, 0, 1, -2, -1773, 4130],
      [2, 0, 0, 2, -1595, 0],
      [4, -1, -1, 0, 1215, -3958],
      [0, 0, 2, 2, -1110, 0],
      [3, 0, -1, 0, -892, 3258],
      [2, 1, 1, 0, -810, 2616],
      [4, -1, -2, 0, 759, -1897],
      [0, 2, -1, 0, -713, -2117],
      [2, 2, -1, 0, -700, 2354],
      [2, 1, -2, 0, 691, 0],
      [2, -1, 0, -2, 596, 0],
      [4, 0, 1, 0, 549, -1423],
      [0, 0, 4, 0, 537, -1117],
      [4, -1, 0, 0, 520, -1571],
      [1, 0, -2, 0, -487, -1739]
    ];

    let sumL = 0;
    let sumR = 0;
    for (let i = 0; i < LON_TERMS.length; i++) {
      const [cD, cM, cMp, cF, sL, sR] = LON_TERMS[i];
      const arg = (cD * D + cM * M + cMp * Mp + cF * F) * DEG2RAD;
      const absM = Math.abs(cM);
      const eFac = absM === 1 ? E : absM === 2 ? E2 : 1;
      sumL += sL * eFac * Math.sin(arg);
      if (sR !== 0) sumR += sR * eFac * Math.cos(arg);
    }
    sumL += 3958 * Math.sin(A1 * DEG2RAD) + 1962 * Math.sin((Lp - F) * DEG2RAD) + 318 * Math.sin(A2 * DEG2RAD);

    // Latitude principal terms (1e-6 deg)
    const LAT_TERMS = [
      [0, 0, 0, 1, 5128122],
      [0, 0, 1, 1, 280602],
      [0, 0, 1, -1, 277693],
      [2, 0, 0, -1, 173237],
      [2, 0, -1, 1, 55413],
      [2, 0, -1, -1, 46271],
      [2, 0, 0, 1, 32573],
      [0, 0, 2, 1, 17198],
      [2, 0, 1, -1, 9266],
      [0, 0, 2, -1, 8822],
      [2, -1, 0, -1, 8216],
      [2, 0, -2, -1, 4324],
      [2, 0, 1, 1, 4200]
    ];
    let sumB = 0;
    for (let i = 0; i < LAT_TERMS.length; i++) {
      const [cD, cM, cMp, cF, sB] = LAT_TERMS[i];
      const arg = (cD * D + cM * M + cMp * Mp + cF * F) * DEG2RAD;
      const eFac = Math.abs(cM) === 1 ? E : 1;
      sumB += sB * eFac * Math.sin(arg);
    }
    sumB += -2235 * Math.sin(Lp * DEG2RAD) + 382 * Math.sin(A3 * DEG2RAD) + 175 * Math.sin((A1 - F) * DEG2RAD) + 175 * Math.sin((A1 + F) * DEG2RAD);

    const apparentLon = norm360(Lp + sumL / 1e6 + nutationLon(T));
    const lat = sumB / 1e6;
    const distKm = 385000.56 + sumR / 1000;
    return { lon: apparentLon, lat, distKm };
  }

  function moonLongitude(jd) {
    return moonPosition(jd).lon;
  }

  // Lahiri / Chitrapaksha Ayanamsha (Indian Astronomical Ephemeris standard)
  // At J2000.0 (2451545.0): 23° 51' 11.4" = 23.85317°, precession ~50.290966"/yr
  function lahiriAyanamsha(jd) {
    const T = (jd - 2451545.0) / 36525.0;
    return 23.8531667 + 1.3969713 * T + 0.0003086 * T * T;
  }

  function siderealSunLon(jd) {
    return norm360(sunLongitude(jd) - lahiriAyanamsha(jd));
  }

  function siderealMoonLon(jd) {
    return norm360(moonLongitude(jd) - lahiriAyanamsha(jd));
  }

  function phaseAngle(jd) {
    return norm360(moonLongitude(jd) - sunLongitude(jd));
  }

  function yogaAngle(jd) {
    return norm360(siderealSunLon(jd) + siderealMoonLon(jd));
  }

  /* ================= SUNRISE / SUNSET (NOAA / MEEUS) ================= */
  function gmstDeg(jd) {
    const T = (jd - 2451545.0) / 36525.0;
    return norm360(280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T - (T * T * T) / 38710000);
  }

  function eclipticToEquatorial(lonDeg, latDeg, jd) {
    const T = (jd - 2451545.0) / 36525.0;
    const eps = meanObliquity(T) * DEG2RAD;
    const lam = lonDeg * DEG2RAD;
    const bet = latDeg * DEG2RAD;
    const sinDec = Math.sin(bet) * Math.cos(eps) + Math.cos(bet) * Math.sin(eps) * Math.sin(lam);
    const dec = Math.asin(Math.max(-1, Math.min(1, sinDec)));
    const y = Math.sin(lam) * Math.cos(eps) - Math.tan(bet) * Math.sin(eps);
    const x = Math.cos(lam);
    const ra = norm360(Math.atan2(y, x) * RAD2DEG);
    return { ra, dec: dec * RAD2DEG };
  }

  function bodyAltitude(jd, latDeg, lonDeg, isMoon) {
    const phi = latDeg * DEG2RAD;
    let eq;
    let parallaxDeg = 0;
    if (isMoon) {
      const mp = moonPosition(jd);
      eq = eclipticToEquatorial(mp.lon, mp.lat, jd);
      parallaxDeg = Math.asin(6378.14 / mp.distKm) * RAD2DEG;
    } else {
      const sLon = sunLongitude(jd);
      eq = eclipticToEquatorial(sLon, 0, jd);
    }
    const H = norm180(gmstDeg(jd) + lonDeg - eq.ra) * DEG2RAD;
    const dec = eq.dec * DEG2RAD;
    const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H);
    const geomAlt = Math.asin(Math.max(-1, Math.min(1, sinAlt))) * RAD2DEG;
    return geomAlt - (isMoon ? parallaxDeg : 0);
  }

  function refineCrossing(jdA, jdB, fA, targetAlt, latDeg, lonDeg, isMoon) {
    let lo = jdA;
    let hi = jdB;
    let flo = fA - targetAlt;
    for (let i = 0; i < 12; i++) {
      const mid = 0.5 * (lo + hi);
      const fm = bodyAltitude(mid, latDeg, lonDeg, isMoon) - targetAlt;
      if ((flo <= 0 && fm <= 0) || (flo >= 0 && fm >= 0)) {
        lo = mid;
        flo = fm;
      } else {
        hi = mid;
      }
    }
    return 0.5 * (lo + hi);
  }

  function computeRiseSetForLocalDay(y, m, d, latDeg, lonDeg, tzOffsetMin, isMoon) {
    const jdStart = toJD(y, m, d, -(tzOffsetMin / 60)); // local 00:00 in UT JD
    // For sun: refraction (34') + semidiameter (16') = 50' => -0.8333°
    // For moon: refraction (34') - semidiameter (15.5') => geometric-parallax target ~ -0.30°
    const targetAlt = isMoon ? -0.30 : -0.8333;
    const stepMin = isMoon ? 60 : 60;
    const steps = Math.floor(1440 / stepMin);
    let rise = null;
    let set = null;
    let prevJd = jdStart;
    let prevAlt = bodyAltitude(prevJd, latDeg, lonDeg, isMoon);
    for (let i = 1; i <= steps; i++) {
      const curJd = jdStart + (i * stepMin) / 1440;
      const curAlt = bodyAltitude(curJd, latDeg, lonDeg, isMoon);
      if (rise === null && prevAlt < targetAlt && curAlt >= targetAlt) {
        rise = refineCrossing(prevJd, curJd, prevAlt, targetAlt, latDeg, lonDeg, isMoon);
      } else if (set === null && prevAlt >= targetAlt && curAlt < targetAlt) {
        set = refineCrossing(prevJd, curJd, prevAlt, targetAlt, latDeg, lonDeg, isMoon);
      }
      prevJd = curJd;
      prevAlt = curAlt;
    }
    return { rise, set, jdStart };
  }

  /* ================= FAST NEW MOON & TRANSITION FINDER ================= */
  // Fast secant/bisection refinement around analytical New Moon estimate (~20x faster)
  function refineNewMoon(approxJd) {
    let lo = approxJd - 2.2;
    let hi = approxJd + 2.2;
    for (let i = 0; i < 18; i++) {
      const mid = 0.5 * (lo + hi);
      if (norm180(phaseAngle(mid)) < 0) lo = mid; else hi = mid;
    }
    return 0.5 * (lo + hi);
  }

  function findAngleCrossing(angleFn, jdStart, targetDeg, maxDays) {
    const stepDays = 2 / 24; // 2-hour step
    const limit = jdStart + maxDays;
    let prevJd = jdStart;
    let prevDiff = norm180(angleFn(prevJd) - targetDeg);
    for (let jd = jdStart + stepDays; jd <= limit; jd += stepDays) {
      const diff = norm180(angleFn(jd) - targetDeg);
      if (prevDiff <= 0 && diff >= 0 && Math.abs(diff - prevDiff) < 90) {
        let lo = prevJd;
        let hi = jd;
        for (let k = 0; k < 14; k++) {
          const mid = 0.5 * (lo + hi);
          const dm = norm180(angleFn(mid) - targetDeg);
          if (dm <= 0) lo = mid; else hi = mid;
        }
        return 0.5 * (lo + hi);
      }
      prevJd = jd;
      prevDiff = diff;
    }
    return null;
  }

  function findPrevAngleCrossing(angleFn, jdStart, targetDeg, maxDays) {
    const stepDays = 2 / 24;
    const limit = jdStart - maxDays;
    let prevJd = jdStart;
    let prevDiff = norm180(angleFn(prevJd) - targetDeg);
    for (let jd = jdStart - stepDays; jd >= limit; jd -= stepDays) {
      const diff = norm180(angleFn(jd) - targetDeg);
      if (diff <= 0 && prevDiff >= 0 && Math.abs(prevDiff - diff) < 90) {
        let lo = jd;
        let hi = prevJd;
        for (let k = 0; k < 14; k++) {
          const mid = 0.5 * (lo + hi);
          const dm = norm180(angleFn(mid) - targetDeg);
          if (dm <= 0) lo = mid; else hi = mid;
        }
        return 0.5 * (lo + hi);
      }
      prevJd = jd;
      prevDiff = diff;
    }
    return null;
  }

  /* ================= LUNAR MONTH & ADHIK MAAS ================= */
  const _dayMemo = new Map();
  const _nmCache = new Map();
  const _monthGridMemo = new Map();
  const _upcomingMemo = new Map();

  function _setBoundedMemo(map, key, val, maxEntries) {
    if (map.has(key)) map.delete(key);
    map.set(key, val);
    while (map.size > maxEntries) {
      const oldest = map.keys().next().value;
      if (oldest === undefined) break;
      map.delete(oldest);
    }
  }

  function _cityMemoKey(cityObj) {
    const loc = cityObj || DEFAULT_CITY;
    const tz = typeof loc.tzOffsetMin === 'number' ? loc.tzOffsetMin : 330;
    return `${loc.id}_${loc.lat.toFixed(3)}_${loc.lon.toFixed(3)}_${tz}`;
  }

  function getNewMoonAround(approxJd) {
    const bucket = Math.round(approxJd / 29.530588);
    if (_nmCache.has(bucket)) return _nmCache.get(bucket);
    const val = refineNewMoon(approxJd);
    _setBoundedMemo(_nmCache, bucket, val, 180);
    return val;
  }

  function getLunarMonthInfo(jdRef) {
    const SYNODIC = 29.530588853;
    const pAngle = phaseAngle(jdRef);
    const estPrev = jdRef - (pAngle / 360) * SYNODIC;
    let prevNewMoon = getNewMoonAround(estPrev);
    if (prevNewMoon > jdRef) prevNewMoon = getNewMoonAround(prevNewMoon - SYNODIC);
    let nextNewMoon = getNewMoonAround(prevNewMoon + SYNODIC);
    if (nextNewMoon <= jdRef) {
      prevNewMoon = nextNewMoon;
      nextNewMoon = getNewMoonAround(prevNewMoon + SYNODIC);
    }

    const startRashi = Math.floor(siderealSunLon(prevNewMoon) / 30);
    const endRashi = Math.floor(siderealSunLon(nextNewMoon) / 30);

    // If Sun does NOT change sidereal Rashi between two consecutive New Moons => Adhik Maas!
    const isAdhik = startRashi === endRashi;
    const amantaIndex = isAdhik ? (endRashi + 1) % 12 : endRashi;
    // Detect if this normal month follows an Adhik Maas => Nija Maas
    let isNija = false;
    if (!isAdhik) {
      const prevPrevNewMoon = getNewMoonAround(prevNewMoon - SYNODIC);
      if (Math.floor(siderealSunLon(prevPrevNewMoon) / 30) === startRashi) isNija = true;
    }

    const isKrishna = pAngle >= 180;
    const purnimantaIndex = isKrishna ? (amantaIndex + 1) % 12 : amantaIndex;

    const localGreg = jdToLocalParts(jdRef, 330);
    let shakaYear = localGreg.year - 78;
    if (localGreg.month <= 4 && amantaIndex >= 9) {
      shakaYear = localGreg.year - 79;
    }
    const samvatsarIdx = ((shakaYear + 11) % 60 + 60) % 60;

    return {
      amantaIndex,
      amantaName: (isAdhik ? 'अधिक ' : isNija ? 'निज ' : '') + HINDU_MONTHS_MR[amantaIndex],
      amantaBaseName: HINDU_MONTHS_MR[amantaIndex],
      purnimantaIndex,
      purnimantaName: (isAdhik ? 'अधिक ' : '') + HINDU_MONTHS_MR[purnimantaIndex],
      isAdhik,
      isNija,
      shakaYear,
      vikramYear: shakaYear + 135,
      samvatsar: SAMVATSARS_MR[samvatsarIdx],
      prevNewMoon,
      nextNewMoon
    };
  }

  /* ================= VERIFIED NITYASEVA ITEM LINKS ================= */
  const RELATED_LINKS = {
    ganpati: ['aarti-ganpati', 'ganpati-dhyan', 'ganpati-atharvashirsha', 'ganpati-stotra', 'ganpati-varadavinayak'],
    shankar: ['aarti-shankar', 'shankar-dhyan', 'shankar-mahimna', 'shankar-shivlilamrut-11', 'shankar-namavali'],
    vishnu: ['aarti-narayan', 'other-vishnusahasranama', 'other-venkatesh', 'other-gajendramoksha', 'mantra-vishnu'],
    pournima: ['vidhi-pournima', 'aarti-swami-1', 'swami-charitra-avtaranika', 'swami-shrisukta-sa', 'other-pasaydan'],
    amavasya: ['swami-shrisukta-mr', 'swami-shrisukta-sa', 'aarti-devi', 'mantra-kuber', 'datta-shanti-stotra'],
    devi: ['aarti-devi', 'kuldevta-durga', 'kuldevta-siddhakunjika', 'kuldevta-tuljabhavani', 'vidhi-kunkumarchan'],
    datta: ['aarti-datta-1', 'datta-sankatharan', 'datta-stotra', 'datta-gurucharitra-avtaranika', 'vidhi-guruwar'],
    hanuman: ['maruti-stotra', 'maruti-panchamukhi-kavach', 'mantra-hanuman'],
    ram: ['other-ramraksha', 'aarti-narayan', 'mantra-gayatri'],
    nag: ['vidhi-shuddha-panchami', 'extra-navanag-stotra'],
    surya: ['mantra-surya', 'mantra-surya-gayatri', 'mantra-gayatri'],
    krishna: ['aarti-narayan', 'other-vishnusahasranama', 'mantra-santan-gopal'],
    dhan: ['mantra-dhanvantari', 'mantra-kuber', 'swami-shrisukta-sa'],
    daily: ['aarti-bhupali', 'aarti-swami-1', 'ganpati-atharvashirsha', 'mantra-swami-tarak']
  };

  /* ================= WEEKDAY DEVOTIONAL GUIDANCE ================= */
  const WEEKDAY_DEVOTION = [
    { deity: 'सूर्यदेव व श्री स्वामी समर्थ', guidance: 'सूर्य नमस्कार, गायत्री मंत्र व आदित्य/सूर्य मंत्र जप शुभ मानला जातो.', relatedIds: ['mantra-surya', 'mantra-surya-gayatri', 'mantra-gayatri', 'aarti-swami-1'] },
    { deity: 'भगवान श्री शंकर', guidance: 'शिवलिंगावर जलाभिषेक, ‘ॐ नमः शिवाय’ जप व शिवमहिम्न स्तोत्र पठण.', relatedIds: ['aarti-shankar', 'shankar-mahimna', 'shankar-namavali'] },
    { deity: 'श्री गणपती, श्री कुलदेवता व हनुमान', guidance: 'गणपती अथर्वशीर्ष, देवी स्तोत्र व मारुती स्तोत्र पठण.', relatedIds: ['ganpati-atharvashirsha', 'kuldevta-durga', 'maruti-stotra'] },
    { deity: 'श्री गणपती व श्री विठ्ठल/विष्णू', guidance: 'संकटनाशन गणपती स्तोत्र व श्रीविष्णू नामस्मरण.', relatedIds: ['ganpati-stotra', 'other-vishnusahasranama', 'aarti-narayan'] },
    { deity: 'श्री दत्त महाराज व श्री स्वामी समर्थ', guidance: 'गुरुवारचा विधी, श्री दत्त स्तोत्र, संकटहरण स्तोत्र व स्वामी सेवा.', relatedIds: ['vidhi-guruwar', 'datta-sankatharan', 'aarti-swami-1', 'aarti-datta-1'] },
    { deity: 'श्री कुलदेवता / महालक्ष्मी', guidance: 'श्रीसूक्त पठण, कुंकुमार्चन व देवीची आरती.', relatedIds: ['swami-shrisukta-sa', 'vidhi-kunkumarchan', 'aarti-devi'] },
    { deity: 'श्री हनुमान व श्री शनिदेव', guidance: 'श्री मारुती स्तोत्र, पंचमुखी हनुमान कवच व कालभैरवाष्टक.', relatedIds: ['maruti-stotra', 'maruti-panchamukhi-kavach', 'other-kalbhairavashtak'] }
  ];

  /* ================= FULL DAILY PANCHANG ================= */
  function getFullPanchang(y, m, d, cityObj) {
    const loc = cityObj || DEFAULT_CITY;
    const tz = typeof loc.tzOffsetMin === 'number' ? loc.tzOffsetMin : 330;
    const dk = dateKey(y, m, d);
    const memoKey = `${dk}_${_cityMemoKey(loc)}`;
    if (_dayMemo.has(memoKey)) return _dayMemo.get(memoKey);
    const wd = weekdayOf(y, m, d);

    const sunRS = computeRiseSetForLocalDay(y, m, d, loc.lat, loc.lon, tz, false);
    const moonRS = computeRiseSetForLocalDay(y, m, d, loc.lat, loc.lon, tz, true);

    // Fallback to 06:00 / 18:00 local only for extreme polar latitudes (never happens in India)
    const jdLocalMidnight = sunRS.jdStart;
    const sunriseJd = sunRS.rise || (jdLocalMidnight + 6 / 24);
    const sunsetJd = sunRS.set || (jdLocalMidnight + 18 / 24);
    const solarNoonJd = 0.5 * (sunriseJd + sunsetJd);

    // Tithi at sunrise (traditional Udaya Tithi)
    const pAngleRise = phaseAngle(sunriseJd);
    const tithiIdx = Math.floor(pAngleRise / 12); // 0..29
    const tithiEndTarget = ((tithiIdx + 1) * 12) % 360;
    const tithiEndJd = findAngleCrossing(phaseAngle, sunriseJd, tithiEndTarget, 2);
    const tithiStartJd = findPrevAngleCrossing(phaseAngle, sunriseJd, (tithiIdx * 12) % 360, 2);
    const nextTithiIdx = (tithiIdx + 1) % 30;
    const paksha = tithiIdx < 15 ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष';
    const nextPaksha = nextTithiIdx < 15 ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष';

    // Check if another tithi also spans the day (ksaya tithi detection)
    let tithiEndsToday = false;
    if (tithiEndJd) {
      const ep = jdToLocalParts(tithiEndJd, tz);
      tithiEndsToday = dateKey(ep.year, ep.month, ep.day) === dk;
    }

    // Nakshatra at sunrise
    const mSidRise = siderealMoonLon(sunriseJd);
    const nakIdx = Math.floor(mSidRise / (360 / 27));
    const nakEndTarget = ((nakIdx + 1) * (360 / 27)) % 360;
    const nakEndJd = findAngleCrossing(siderealMoonLon, sunriseJd, nakEndTarget, 2);
    const nextNakIdx = (nakIdx + 1) % 27;

    // Yoga at sunrise
    const yAngRise = yogaAngle(sunriseJd);
    const yogaIdx = Math.floor(yAngRise / (360 / 27));
    const yogaEndTarget = ((yogaIdx + 1) * (360 / 27)) % 360;
    const yogaEndJd = findAngleCrossing(yogaAngle, sunriseJd, yogaEndTarget, 2);
    const nextYogaIdx = (yogaIdx + 1) % 27;

    // Karana (first & second)
    const kar1Idx = Math.floor(pAngleRise / 6);
    const kar1EndJd = findAngleCrossing(phaseAngle, sunriseJd, ((kar1Idx + 1) * 6) % 360, 1.5);
    const kar2Idx = (kar1Idx + 1) % 60;
    const kar2EndJd = kar1EndJd ? findAngleCrossing(phaseAngle, kar1EndJd + 0.0005, ((kar2Idx + 1) * 6) % 360, 1.5) : null;

    // Sun & Moon Rashi
    const sunSid = siderealSunLon(sunriseJd);
    const sunRashiIdx = Math.floor(sunSid / 30);
    const moonRashiIdx = Math.floor(mSidRise / 30);

    // Lunar Month (Amanta & Purnimanta) + Adhik Maas + Samvatsar + Shaka
    const monthInfo = getLunarMonthInfo(sunriseJd);

    // Location-dependent Kaal & Muhurta segments
    const dayDur = sunsetJd - sunriseJd;
    const seg = (n) => {
      const s = sunriseJd + ((n - 1) * dayDur) / 8;
      const e = sunriseJd + (n * dayDur) / 8;
      return { startJd: s, endJd: e, text: `${formatTimeMr(s, tz)} ते ${formatTimeMr(e, tz)}` };
    };
    const rahukal = seg(RAHUKAL_SEG[wd]);
    const yamaganda = seg(YAMAGANDA_SEG[wd]);
    const gulika = seg(GULIKA_SEG[wd]);

    const muhurtaDur = dayDur / 15;
    const abhijitStart = sunriseJd + 7 * muhurtaDur;
    const abhijitEnd = sunriseJd + 8 * muhurtaDur;
    const abhijit = {
      startJd: abhijitStart,
      endJd: abhijitEnd,
      isWednesdayCaution: wd === 3,
      text: `${formatTimeMr(abhijitStart, tz)} ते ${formatTimeMr(abhijitEnd, tz)}`,
      note: wd === 3 ? 'बुधवारी पारंपरिकदृष्ट्या अभिजित मुहूर्त वर्ज्य मानला जातो.' : 'दुपारचा शुभ मुहूर्त (सूर्य मध्यान्हकाळी)'
    };

    const brahmaStart = sunriseJd - 96 / 1440;
    const brahmaEnd = sunriseJd - 48 / 1440;
    const pradoshStart = sunsetJd;
    const pradoshEnd = sunsetJd + 144 / 1440;

    // Daytime Choghadiya
    const startIdx = CHOGHADIYA_SEQ.indexOf(DAY_CHOGHADIYA_START[wd]);
    const choghadiya = [];
    for (let i = 0; i < 8; i++) {
      const nm = CHOGHADIYA_SEQ[(startIdx + i) % 7];
      const s = sunriseJd + (i * dayDur) / 8;
      const e = sunriseJd + ((i + 1) * dayDur) / 8;
      choghadiya.push({
        name: nm,
        ...CHOGHADIYA_MAP[nm],
        startJd: s,
        endJd: e,
        timeText: `${formatTimeMr(s, tz)} – ${formatTimeMr(e, tz)}`
      });
    }

    // Check Makar Sankranti crossing on this local calendar day
    const sunStart = siderealSunLon(jdLocalMidnight);
    const sunEnd = siderealSunLon(jdLocalMidnight + 1);
    const isMakarSankranti = sunStart < 270 && sunEnd >= 270;
    let makarSankrantiJd = null;
    if (isMakarSankranti) {
      makarSankrantiJd = findAngleCrossing(siderealSunLon, jdLocalMidnight, 270, 1.1);
    }

    // Also compute tithis at key ritual times (for accurate festival/vrat rules!)
    const aparahnaJd = sunriseJd + dayDur * 0.65; // Afternoon
    const pradoshCheckJd = sunsetJd + 45 / 1440; // Evening Pradosh
    const nextSunriseJd = sunriseJd + 1; // Within ~1 min of tomorrow's sunrise for Nishita check
    const nishitaJd = sunsetJd + 0.5 * (nextSunriseJd - sunsetJd); // Local lunar/solar midnight
    const arunodayaJd = sunriseJd - 72 / 1440;

    const tithiAt = (jd) => Math.floor(phaseAngle(jd) / 12);
    const tithiAparahna = tithiAt(aparahnaJd);
    const tithiPradosh = tithiAt(pradoshCheckJd);
    const tithiNishita = tithiAt(nishitaJd);
    const tithiArunodaya = tithiAt(arunodayaJd);
    const tithiMoonrise = moonRS.rise ? tithiAt(moonRS.rise) : null;
    const tithiNoon = tithiAt(solarNoonJd);

    const pData = {
      dateKey: dk,
      gregorian: { year: y, month: m, day: d, monthNameMr: GREG_MONTHS_MR[m - 1] },
      weekdayIdx: wd,
      weekdayMr: WEEKDAYS_MR[wd],
      weekdayEn: WEEKDAYS_EN[wd],
      location: {
        id: loc.id,
        nameMr: loc.nameMr,
        nameEn: loc.nameEn,
        state: loc.state || '',
        lat: loc.lat,
        lon: loc.lon,
        tz: loc.tz || 'Asia/Kolkata',
        tzOffsetMin: tz
      },
      tithi: {
        idx: tithiIdx,
        number: (tithiIdx % 15) + 1,
        name: TITHI_NAMES_MR[tithiIdx],
        paksha,
        fullLabel: `${paksha} ${TITHI_NAMES_MR[tithiIdx]}`,
        startJd: tithiStartJd,
        endJd: tithiEndJd,
        endTimeText: tithiEndJd ? formatTimeMr(tithiEndJd, tz, dk) : 'पूर्ण दिवस',
        endsToday: tithiEndsToday,
        nextName: `${nextPaksha} ${TITHI_NAMES_MR[nextTithiIdx]}`
      },
      nakshatra: {
        idx: nakIdx,
        name: NAKSHATRA_NAMES_MR[nakIdx],
        endJd: nakEndJd,
        endTimeText: nakEndJd ? formatTimeMr(nakEndJd, tz, dk) : 'पूर्ण दिवस',
        nextName: NAKSHATRA_NAMES_MR[nextNakIdx]
      },
      yoga: {
        idx: yogaIdx,
        name: YOGA_NAMES_MR[yogaIdx],
        endJd: yogaEndJd,
        endTimeText: yogaEndJd ? formatTimeMr(yogaEndJd, tz, dk) : 'पूर्ण दिवस',
        nextName: YOGA_NAMES_MR[nextYogaIdx]
      },
      karana: {
        first: {
          idx: kar1Idx,
          name: karanaName(kar1Idx),
          endTimeText: kar1EndJd ? formatTimeMr(kar1EndJd, tz, dk) : 'पूर्ण दिवस'
        },
        second: {
          idx: kar2Idx,
          name: karanaName(kar2Idx),
          endTimeText: kar2EndJd ? formatTimeMr(kar2EndJd, tz, dk) : 'पुढील दिवस'
        }
      },
      hinduMonth: {
        amanta: monthInfo.amantaName,
        amantaBase: monthInfo.amantaBaseName,
        amantaIndex: monthInfo.amantaIndex,
        purnimanta: monthInfo.purnimantaName,
        isAdhik: monthInfo.isAdhik,
        isNija: monthInfo.isNija,
        shakaYear: monthInfo.shakaYear,
        vikramYear: monthInfo.vikramYear,
        samvatsar: monthInfo.samvatsar
      },
      rashi: {
        sun: RASHI_NAMES_MR[sunRashiIdx],
        moon: RASHI_NAMES_MR[moonRashiIdx]
      },
      sun: {
        riseJd: sunriseJd,
        setJd: sunsetJd,
        sunriseText: sunRS.rise ? formatTimeMr(sunRS.rise, tz) : 'उपलब्ध नाही',
        sunsetText: sunRS.set ? formatTimeMr(sunRS.set, tz) : 'उपलब्ध नाही',
        sunrise24: formatTime24(sunRS.rise, tz),
        sunset24: formatTime24(sunRS.set, tz),
        dayLengthText: (() => {
          const mins = Math.round(dayDur * 1440);
          return `${toMr(Math.floor(mins / 60))} तास ${toMr(mins % 60)} मि.`;
        })()
      },
      moon: {
        riseJd: moonRS.rise,
        setJd: moonRS.set,
        moonriseText: moonRS.rise ? formatTimeMr(moonRS.rise, tz) : 'आज चंद्रोदय नाही',
        moonsetText: moonRS.set ? formatTimeMr(moonRS.set, tz) : 'आज चंद्रास्त नाही'
      },
      timings: {
        rahukal,
        yamaganda,
        gulika,
        abhijit,
        brahma: { text: `${formatTimeMr(brahmaStart, tz)} ते ${formatTimeMr(brahmaEnd, tz)}` },
        pradosh: { text: `${formatTimeMr(pradoshStart, tz)} ते ${formatTimeMr(pradoshEnd, tz)}` },
        choghadiya,
        shubhPeriods: choghadiya.filter((c) => c.type === 'shubh'),
        ashubhPeriods: choghadiya.filter((c) => c.type === 'ashubh')
      },
      ritualTithis: {
        sunrise: tithiIdx,
        noon: tithiNoon,
        aparahna: tithiAparahna,
        pradosh: tithiPradosh,
        nishita: tithiNishita,
        arunodaya: tithiArunodaya,
        moonrise: tithiMoonrise
      },
      isMakarSankranti,
      makarSankrantiTimeText: makarSankrantiJd ? formatTimeMr(makarSankrantiJd, tz) : null,
      ayanamsha: lahiriAyanamsha(sunriseJd).toFixed(4) + '°',
      weekdayDevotion: WEEKDAY_DEVOTION[wd],
      meta: {
        sourceLabel: 'खगोलीय गणना • दृक्-पंचांग (Lahiri Ayanamsha)',
        isApiVerified: false,
        computedAt: new Date().toISOString()
      }
    };

    pData.events = evaluateEventsForDay(pData);
    _setBoundedMemo(_dayMemo, memoKey, pData, 900);
    return pData;
  }

  /* ================= FESTIVAL & VRAT RULE ENGINE ================= */
  function evaluateEventsForDay(p) {
    const events = [];
    const push = (ev) => {
      if (!events.some((e) => e.id === ev.id)) events.push(ev);
    };

    const mIdx = p.hinduMonth.amantaIndex; // 0=चैत्र..11=फाल्गुन
    const isAdhik = p.hinduMonth.isAdhik;
    const rt = p.ritualTithis;
    const wd = p.weekdayIdx;

    // 1. SOLAR: Makar Sankranti (exact astronomical crossing into sidereal Makar)
    if (p.isMakarSankranti) {
      push({
        id: 'makar-sankranti',
        name: 'मकरसंक्रांत (उत्तरायण)',
        category: 'festival',
        importance: 'high',
        badge: 'saffron',
        shortDesc: `सूर्याचा मकर राशीत प्रवेश (${p.makarSankrantiTimeText}). महाराष्ट्रात तिळगूळ देऊन परस्पर स्नेहवृद्धीचा सण.`,
        significance: 'सूर्य उत्तरायणाकडे प्रयाण करतो. हा सण सौहार्द, दानधर्म व सूर्योपासनेचा प्रमुख दिवस मानला जातो.',
        pujaInfo: 'स्नानानंतर सूर्यदेवास अर्घ्य, तिळगूळ व दानाचा संकल्प करावा. “तिळगूळ घ्या आणि गोड गोड बोला!”',
        sourceRef: 'खगोलीय संक्रांत वेळ (Lahiri Ayanamsha)',
        relatedIds: RELATED_LINKS.surya
      });
    }

    // 2. MONTHLY VRATS (applicable in both normal & Adhik Maas)
    // Ekadashi (Udaya Tithi 10=Shukla, 25=Krishna; plus Kshaya Ekadashi spanning noon+pradosh)
    const isShuklaEk = rt.sunrise === 10 || (rt.sunrise === 9 && rt.noon === 10 && rt.pradosh === 10);
    const isKrishnaEk = rt.sunrise === 25 || (rt.sunrise === 24 && rt.noon === 25 && rt.pradosh === 25);
    if (isShuklaEk || isKrishnaEk) {
      const isShukla = isShuklaEk;
      let ekName = isShukla ? 'शुद्ध (शुक्ल) एकादशी' : 'वद्य (कृष्ण) एकादशी';
      let ekImp = 'medium';
      let ekDesc = `${p.hinduMonth.amanta} महिन्यातील एकादशी व्रत. श्रीविष्णू व विठ्ठल उपासनेचा पवित्र दिवस.`;
      if (!isAdhik && mIdx === 3 && isShukla) {
        ekName = 'आषाढी एकादशी (देवशयनी एकादशी)';
        ekImp = 'high';
        ekDesc = 'पंढरपूर वारीचा महासोहळा! चातुर्मासाचा आरंभ व श्रीविठ्ठल-रखुमाई भक्तीचा अत्यंत पवित्र दिवस.';
      } else if (!isAdhik && mIdx === 7 && isShukla) {
        ekName = 'कार्तिकी एकादशी (प्रबोधिनी एकादशी)';
        ekImp = 'high';
        ekDesc = 'चातुर्मासाची सांगता व श्रीहरि प्रबोधनाचा दिवस. पंढरपूर येथे कार्तिकी यात्रा भरते.';
      } else if (!isAdhik && mIdx === 2 && isShukla) {
        ekName = 'निर्जला एकादशी';
        ekImp = 'medium';
        ekDesc = 'ज्येष्ठ शुद्ध एकादशी — वर्षातील प्रमुख व पुण्यदायी एकादशी व्रत.';
      } else if (isAdhik) {
        ekName = isShukla ? 'पद्मिनी / कमला एकादशी (अधिक मास)' : 'परमा एकादशी (अधिक मास)';
      }
      push({
        id: isShukla ? 'shukla-ekadashi' : 'krishna-ekadashi',
        name: ekName,
        category: 'vrat',
        importance: ekImp,
        badge: 'gold',
        shortDesc: ekDesc,
        significance: 'भगवान श्रीविष्णूची भक्ती, उपवास, नामस्मरण व सात्त्विक आचरण. (स्मार्त व भागवत एकादशीत तिथी-वेळेनुसार १ दिवसाचा फरक असू शकतो.)',
        pujaInfo: 'तुळशीपत्र अर्पण करून श्रीविष्णूसहस्रनाम, श्री नारायणाची आरती किंवा हरिनाम जप करावा.',
        sourceRef: 'सूर्योदयाची तिथी आधारित (स्मार्त/भागवत परंपरा नोंद)',
        relatedIds: RELATED_LINKS.vishnu
      });
    }

    // Pradosh Vrat (Trayodashi at Pradosh / evening: 12=Shukla, 27=Krishna)
    if (rt.pradosh === 12 || rt.pradosh === 27) {
      const prefix = wd === 1 ? 'सोम ' : wd === 2 ? 'भौम ' : wd === 6 ? 'शनि ' : '';
      push({
        id: 'pradosh-vrat',
        name: `${prefix}प्रदोष व्रत`,
        category: 'vrat',
        importance: prefix ? 'high' : 'medium',
        badge: 'maroon',
        shortDesc: `सूर्यास्तानंतर प्रदोषकाळी त्रयोदशी तिथी असल्यामुळे भगवान श्री शंकराच्या उपासनेचे ${prefix}प्रदोष व्रत.`,
        significance: 'प्रदोषकाळी भगवान शिव व पार्वतीचे स्मरण, अभिषेक व स्तोत्रपठण अत्यंत फलदायी मानले जाते.',
        pujaInfo: `प्रदोष काळ (${p.timings.pradosh.text}): दिवा लावून शिवमहिम्न स्तोत्र, शिवस्तुती व आरती करावी.`,
        sourceRef: 'प्रदोषकाळी त्रयोदशी (स्थानिक सूर्यास्त आधारित)',
        relatedIds: RELATED_LINKS.shankar
      });
    }

    // Sankashti Chaturthi (Krishna Chaturthi = 18 at Moonrise)
    if (rt.moonrise === 18) {
      const isAngarki = wd === 2;
      push({
        id: 'sankashti-chaturthi',
        name: isAngarki ? 'अंगारकी संकष्टी चतुर्थी' : 'संकष्टी चतुर्थी',
        category: 'vrat',
        importance: isAngarki ? 'high' : 'medium',
        badge: 'saffron',
        shortDesc: `${isAngarki ? 'मंगळवारी आलेली अत्यंत शुभ अंगारकी संकष्टी! ' : ''}चंद्रोदय (${p.moon.moonriseText}) वेळी कृष्ण चतुर्थी असल्यामुळे संकष्टी व्रत.`,
        significance: 'श्री गणरायाच्या कृपेसाठी व विघ्ननिवारणासाठी उपवास करून रात्री चंद्रदर्शनानंतर भोजन केले जाते.',
        pujaInfo: 'श्री गणपती अथर्वशीर्ष आवर्तने, संकटनाशन गणपती स्तोत्र व आरती करावी. चंद्रोदयानंतर अर्घ्य द्यावे.',
        sourceRef: 'स्थानिक चंद्रोदयानुसार कृष्ण चतुर्थी',
        relatedIds: RELATED_LINKS.ganpati
      });
    }

    // Vinayak Chaturthi (Shukla Chaturthi = 3 at Noon) — skip Ganesh Chaturthi special handled below
    if (rt.noon === 3 && !(!isAdhik && mIdx === 5)) {
      push({
        id: 'vinayak-chaturthi',
        name: 'विनायक चतुर्थी',
        category: 'vrat',
        importance: 'medium',
        badge: 'saffron',
        shortDesc: 'मध्यान्ही शुक्ल पक्षातील चतुर्थी तिथी — श्री गणपती उपासनेचा शुभ दिवस.',
        significance: 'विघ्नहर्ता गणरायाचे स्मरण, दूर्वा अर्पण व अथर्वशीर्ष पठणासाठी उत्तम तिथी.',
        pujaInfo: 'दुपारी गणेश पूजा, गणपती अथर्वशीर्ष व आरती करावी.',
        sourceRef: 'मध्यान्हकाळी शुक्ल चतुर्थी',
        relatedIds: RELATED_LINKS.ganpati
      });
    }

    // Masik Shivratri (Krishna Chaturdashi = 28 at Nishita / midnight) — Mahashivratri handled separately
    if (rt.nishita === 28 && !(!isAdhik && mIdx === 10)) {
      push({
        id: 'masik-shivratri',
        name: 'मासिक शिवरात्री',
        category: 'vrat',
        importance: 'medium',
        badge: 'maroon',
        shortDesc: 'निशीथकाळी कृष्ण चतुर्दशी असल्यामुळे मासिक शिवरात्री व्रत.',
        significance: 'रात्रीच्या निशीथकाळी भगवान शिवाचे ध्यान, नामजप व स्तोत्रपठणास विशेष महत्त्व आहे.',
        pujaInfo: 'शिवनामावली, शिवमहिम्न स्तोत्र किंवा ‘ॐ नमः शिवाय’ मंत्राचा जप करावा.',
        sourceRef: 'निशीथकाळी कृष्ण चतुर्दशी',
        relatedIds: RELATED_LINKS.shankar
      });
    }

    // Purnima (14) — special festival names added below
    const isPurnimaDay = rt.sunrise === 14 || (rt.pradosh === 14 && rt.sunrise !== 14 && !isAdhik);
    if (rt.sunrise === 14) {
      push({
        id: 'pournima',
        name: `${p.hinduMonth.amanta} पौर्णिमा`,
        category: 'tithi',
        importance: 'medium',
        badge: 'gold',
        shortDesc: `${p.hinduMonth.amanta} महिन्यातील पौर्णिमा. श्री सत्यनारायण पूजा व पौर्णिमा विधीसाठी शुभ दिवस.`,
        significance: 'पौर्णिमेस चंद्र पूर्ण कलेने असतो. उपासना, दानधर्म, कुलदेवता व गुरुस्मरण विशेष पुण्यदायी मानले जाते.',
        pujaInfo: 'मूळ नित्यसेवा ग्रंथातील ‘पौर्णिमेचा विधी’ व श्री सत्यनारायण पूजेचा पाठ करावा.',
        sourceRef: 'सूर्योदयाची पौर्णिमा तिथी',
        relatedIds: RELATED_LINKS.pournima
      });
    }

    // Amavasya (29)
    if (rt.sunrise === 29) {
      const prefix = wd === 1 ? 'सोमवती ' : wd === 6 ? 'शनैश्चरी ' : '';
      push({
        id: 'amavasya',
        name: `${prefix}अमावस्या (${p.hinduMonth.amanta})`,
        category: 'tithi',
        importance: prefix ? 'high' : 'medium',
        badge: 'maroon',
        shortDesc: `${prefix ? 'विशेष योग: ' + prefix + 'अमावस्या. ' : ''}पितृस्मरण, कुलदेवता उपासना व नामस्मरणासाठी विशेष तिथी.`,
        significance: 'अमावस्येला पितरांचे स्मरण, दीपदान व शांत उपासना करण्याची परंपरा आहे.',
        pujaInfo: 'दिवे स्वच्छ करून सायंकाळी देवापुढे शांतपणे नामस्मरण व आरती करावी.',
        sourceRef: 'सूर्योदयाची अमावस्या तिथी',
        relatedIds: RELATED_LINKS.amavasya
      });
    }

    // 3. ANNUAL HINDU & MAHARASHTRA FESTIVALS (suppressed during Adhik Maas)
    if (!isAdhik) {
      // Chaitra (0) — handle both normal Udaya Pratipada and Kshaya Pratipada (starting right after sunrise on Falgun Amavasya)
      const isGudiPadwaNormal = mIdx === 0 && rt.sunrise === 0;
      const isGudiPadwaKshaya = mIdx === 11 && rt.sunrise === 29 && rt.noon === 0 && rt.pradosh === 0;
      if (isGudiPadwaNormal || isGudiPadwaKshaya) {
        const gpShaka = isGudiPadwaKshaya ? p.hinduMonth.shakaYear + 1 : p.hinduMonth.shakaYear;
        const gpSamvatsar = SAMVATSARS_MR[((gpShaka + 11) % 60 + 60) % 60];
        push({
          id: 'gudi-padwa',
          name: 'गुढीपाडवा (मराठी नववर्ष आरंभ)',
          category: 'festival',
          importance: 'high',
          badge: 'saffron',
          shortDesc: `शालिवाहन शक ${toMr(gpShaka)} — '${gpSamvatsar}' नाम संवत्सर आरंभ! महाराष्ट्रातील साडेतीन मुहूर्तांपैकी एक.`,
          significance: 'नवीन वर्षाचे स्वागत, विजयाचे प्रतीक गुढी उभारणे आणि कडुलिंब-गूळ प्रसादाने आरोग्य व समृद्धीची प्रार्थना.',
          pujaInfo: 'सकाळी दारासमोर गुढी उभारून पूजा करावी. नवीन वर्षाचा संकल्प व कुलदेवता-स्वामी स्मरण करावे.',
          sourceRef: 'चैत्र शुद्ध प्रतिपदा (अमांत महाराष्ट्र पंचांग)',
          relatedIds: ['aarti-bhupali', 'aarti-ganpati', 'aarti-swami-1', 'swami-shrisukta-sa']
        });
      }
      if (mIdx === 0 && rt.noon === 8) {
        push({
          id: 'ram-navami',
          name: 'श्री रामनवमी',
          category: 'festival',
          importance: 'high',
          badge: 'saffron',
          shortDesc: 'मर्यादा पुरुषोत्तम प्रभू श्रीरामचंद्र यांचा जन्मोत्सव. दुपारी १२ वाजता श्रीराम जन्मकाळ साजरा केला जातो.',
          significance: 'चैत्र शुद्ध नवमीस मध्यान्हकाळी प्रभू श्रीरामांचा जन्म झाला.',
          pujaInfo: 'श्री रामरक्षा स्तोत्राचे पठण, पाळणा व आरती करावी.',
          sourceRef: 'चैत्र शुद्ध नवमी (मध्यान्हकाळ)',
          relatedIds: RELATED_LINKS.ram
        });
      }
      if (mIdx === 0 && rt.sunrise === 14) {
        push({
          id: 'hanuman-jayanti',
          name: 'श्री हनुमान जयंती',
          category: 'festival',
          importance: 'high',
          badge: 'saffron',
          shortDesc: 'चैत्र पौर्णिमा — महाबली श्री मारुतीरायांचा जन्मोत्सव.',
          significance: 'शक्ती, भक्ती, निष्ठा आणि निर्भयतेचे प्रतीक असलेल्या हनुमंताच्या उपासनेचा पवित्र दिवस.',
          pujaInfo: 'श्री मारुती स्तोत्र, पंचमुखी हनुमान कवच व श्री हनुमान मंत्र जप करावा.',
          sourceRef: 'चैत्र पौर्णिमा',
          relatedIds: RELATED_LINKS.hanuman
        });
      }

      // Vaishakha (1)
      if (mIdx === 1 && rt.sunrise === 2) {
        push({
          id: 'akshaya-tritiya',
          name: 'अक्षय्य तृतीया',
          category: 'festival',
          importance: 'high',
          badge: 'gold',
          shortDesc: 'साडेतीन मुहूर्तांपैकी एक अत्यंत शुभ मुहूर्त. दानधर्म, पितृतर्पण व शुभकार्यांसाठी उत्तम दिवस.',
          significance: 'या दिवशी केलेले सत्कर्म व दान ‘अक्षय’ (अविनाशी) फळ देते अशी धार्मिक मान्यता आहे.',
          pujaInfo: 'कुंभदान/जलदान, पितृस्मरण, श्रीविष्णू व श्रीलक्ष्मी पूजन करावे.',
          sourceRef: 'वैशाख शुद्ध तृतीया',
          relatedIds: RELATED_LINKS.vishnu
        });
      }

      // Jyeshtha (2)
      if (mIdx === 2 && rt.sunrise === 14) {
        push({
          id: 'vat-pournima',
          name: 'वटपौर्णिमा',
          category: 'festival',
          importance: 'high',
          badge: 'maroon',
          shortDesc: 'ज्येष्ठ पौर्णिमा — सावित्री-सत्यवान कथेच्या स्मरणासह सुवासिनींनी वटवृक्षाची पूजा करण्याचे व्रत.',
          significance: 'पतीचे दीर्घायुष्य, कुटुंबाचे आरोग्य व सौभाग्यासाठी वटवृक्षाची पूजा आणि प्रदक्षिणा केली जाते.',
          pujaInfo: 'वटवृक्षाचे पूजन, सूत गुंडाळून प्रदक्षिणा व पौर्णिमेचा विधी करावा.',
          sourceRef: 'ज्येष्ठ पौर्णिमा (अमांत)',
          relatedIds: RELATED_LINKS.pournima
        });
      }

      // Ashadha (3)
      if (mIdx === 3 && rt.sunrise === 14) {
        push({
          id: 'guru-pournima',
          name: 'गुरुपौर्णिमा (व्यासपौर्णिमा)',
          category: 'festival',
          importance: 'high',
          badge: 'gold',
          shortDesc: 'आषाढ पौर्णिमा — सद्गुरूंप्रती कृतज्ञता व्यक्त करण्याचा अत्यंत पवित्र दिवस.',
          significance: 'महर्षी व्यासांचे स्मरण व आपल्या जीवनमार्गदर्शक सद्गुरूंची पूजा-सेवा केली जाते.',
          pujaInfo: 'श्री स्वामी समर्थ आरती, श्री गुरुचरित्र अवतरणिका व पौर्णिमेचा विधी करावा.',
          sourceRef: 'आषाढ पौर्णिमा',
          relatedIds: ['aarti-swami-1', 'aarti-datta-1', 'datta-gurucharitra-avtaranika', 'swami-charitra-avtaranika', 'vidhi-pournima']
        });
      }

      // Shravana (4)
      if (mIdx === 4 && rt.sunrise === 4) {
        push({
          id: 'nag-panchami',
          name: 'नागपंचमी',
          category: 'festival',
          importance: 'high',
          badge: 'gold',
          shortDesc: 'श्रावण शुद्ध पंचमी — नागदेवता पूजन व शेतकऱ्यांच्या सण-परंपरेतील प्रमुख दिवस.',
          significance: 'निसर्ग व सर्पांप्रती आदर व्यक्त करत श्रद्धेने पूजन करण्याची भारतीय परंपरा आहे.',
          pujaInfo: 'मूळ ग्रंथातील ‘शुद्ध पंचमीचा विधी व नवनाग स्तोत्र’ वाचावे.',
          sourceRef: 'श्रावण शुद्ध पंचमी',
          relatedIds: RELATED_LINKS.nag
        });
      }
      if (mIdx === 4 && rt.sunrise === 14) {
        push({
          id: 'narali-pournima',
          name: 'नारळी पौर्णिमा / रक्षाबंधन',
          category: 'festival',
          importance: 'high',
          badge: 'saffron',
          shortDesc: 'महाराष्ट्र व कोकणात समुद्रास श्रीफळ अर्पण करून नारळी पौर्णिमा, तर देशभर बहीण-भावाचे रक्षाबंधन.',
          significance: 'वरुणदेवतेची कृतज्ञता आणि बहीण-भावामधील अतुट प्रेमाचा उत्सव.',
          pujaInfo: 'कुलदेवता, ग्रामदेवता व वरुणदेवतेचे स्मरण व पौर्णिमेची पूजा करावी.',
          sourceRef: 'श्रावण पौर्णिमा',
          relatedIds: RELATED_LINKS.pournima
        });
      }
      if (mIdx === 4 && (rt.nishita === 22 || (rt.sunrise === 22 && rt.pradosh === 22 && rt.nishita === 23))) {
        push({
          id: 'janmashtami',
          name: 'श्री कृष्ण जन्माष्टमी',
          category: 'festival',
          importance: 'high',
          badge: 'gold',
          shortDesc: 'श्रावण कृष्ण अष्टमीस मध्यरात्री भगवान श्रीकृष्णांचा जन्मोत्सव.',
          significance: 'भगवान श्रीकृष्णांचा जन्म, गीतोपदेशाचे स्मरण व भक्ती-उत्सवाचा दिवस.',
          pujaInfo: 'श्रीविष्णूसहस्रनाम, श्री नारायणाची आरती व मध्यरात्री जन्मोत्सव आरती करावी.',
          sourceRef: 'श्रावण कृष्ण अष्टमी (निशीथकाळ)',
          relatedIds: RELATED_LINKS.krishna
        });
      }
      if (mIdx === 4 && rt.sunrise === 29) {
        push({
          id: 'pola',
          name: 'बैल पोळा (पिठोरी अमावस्या)',
          category: 'festival',
          importance: 'medium',
          badge: 'saffron',
          shortDesc: 'महाराष्ट्रातील कृषी संस्कृतीचा सण — वर्षभर कष्ट करणाऱ्या बैलांप्रती कृतज्ञता.',
          significance: 'शेतकरी व पशुपालकांसाठी बैलांना सजवून पूजा व नैवेद्य अर्पण करण्याचा दिवस.',
          pujaInfo: 'संध्याकाळी पूजन करून पारंपरिक आरती व प्रसाद अर्पण करावा.',
          sourceRef: 'श्रावण अमावस्या (महाराष्ट्र परंपरा)',
          relatedIds: RELATED_LINKS.daily
        });
      }

      // Bhadrapada (5)
      if (mIdx === 5 && rt.sunrise === 2) {
        push({
          id: 'hartalika',
          name: 'हरतालिका तृतीया',
          category: 'vrat',
          importance: 'medium',
          badge: 'maroon',
          shortDesc: 'भाद्रपद शुद्ध तृतीया — शिव-पार्वती पूजनाचे स्त्रियांचे प्रमुख व्रत.',
          significance: 'सौभाग्य व सुखी गृहस्थाश्रमासाठी पार्थिव शिवलिंग आणि पार्वतीची पूजा केली जाते.',
          pujaInfo: 'शिव-पार्वती पूजन, श्री पार्वती स्तोत्र व आरती करावी.',
          sourceRef: 'भाद्रपद शुद्ध तृतीया',
          relatedIds: ['kuldevta-parvati', 'aarti-shankar', 'aarti-devi']
        });
      }
      if (mIdx === 5 && rt.noon === 3) {
        push({
          id: 'ganesh-chaturthi',
          name: 'श्री गणेश चतुर्थी (गणेशोत्सव आरंभ)',
          category: 'festival',
          importance: 'high',
          badge: 'saffron',
          shortDesc: 'महाराष्ट्राचा सर्वात मोठा व लाडका उत्सव! मध्यान्हकाळी श्री गणेशाची प्राणप्रतिष्ठा.',
          significance: 'बुद्धी, विवेक व मंगलमयतेची देवता श्री गणरायाचे घराघरात स्वागत व गणेशोत्सवाचा शुभारंभ.',
          pujaInfo: 'श्री गणपती ध्यान, अथर्वशीर्ष, गणपती स्तोत्र व पंचारती करावी.',
          sourceRef: 'भाद्रपद शुद्ध चतुर्थी (मध्यान्हकाळ)',
          relatedIds: RELATED_LINKS.ganpati
        });
      }
      if (mIdx === 5 && rt.sunrise === 13) {
        push({
          id: 'anant-chaturdashi',
          name: 'अनंत चतुर्दशी (गणेश विसर्जन)',
          category: 'festival',
          importance: 'high',
          badge: 'saffron',
          shortDesc: 'भाद्रपद शुद्ध चतुर्दशी — भगवान अनंत पूजा आणि दहा दिवसांच्या गणेशोत्सवाची सांगता व विसर्जन.',
          significance: '“गणपती बाप्पा मोरया, पुढच्या वर्षी लवकर या!” या जयघोषाने बाप्पाला भावपूर्ण निरोप.',
          pujaInfo: 'उत्तरपूजा, अथर्वशीर्ष व आरती करून विसर्जनाची परंपरा पाळावी.',
          sourceRef: 'भाद्रपद शुद्ध चतुर्दशी',
          relatedIds: RELATED_LINKS.ganpati
        });
      }
      if (mIdx === 5 && rt.sunrise === 29) {
        push({
          id: 'sarvapitri-amavasya',
          name: 'सर्वपित्री अमावस्या (पितृपक्ष समाप्ती)',
          category: 'tithi',
          importance: 'high',
          badge: 'maroon',
          shortDesc: 'भाद्रपद अमावस्या — सर्व ज्ञात-अज्ञात पितरांच्या स्मरणाचा व श्राद्ध-तर्पणाचा मुख्य दिवस.',
          significance: 'पितृपक्षाचा अंतिम व विशेष महत्त्वपूर्ण दिवस.',
          pujaInfo: 'पितरांचे स्मरण, अन्नदान व सायंकाळी शांततेने नामस्मरण करावे.',
          sourceRef: 'भाद्रपद अमावस्या (अमांत)',
          relatedIds: RELATED_LINKS.amavasya
        });
      }

      // Ashvina (6)
      if (mIdx === 6 && rt.sunrise === 0) {
        push({
          id: 'ghatasthapana',
          name: 'घटस्थापना (शारदीय नवरात्र आरंभ)',
          category: 'festival',
          importance: 'high',
          badge: 'maroon',
          shortDesc: 'आश्विन शुद्ध प्रतिपदा — आदिशक्ती दुर्गा देवीच्या नऊ दिवसांच्या नवरात्रोत्सवाचा शुभारंभ.',
          significance: 'अखंड नंदादीप, घटस्थापना आणि कुलदेवता उपासनेचा पवित्र काळ.',
          pujaInfo: 'कुलदेवतेची पूजा, श्री दुर्गा स्तोत्र, सिद्धकुञ्जिका व देवीची आरती करावी.',
          sourceRef: 'आश्विन शुद्ध प्रतिपदा',
          relatedIds: RELATED_LINKS.devi
        });
      }
      if (mIdx === 6 && rt.aparahna === 9 && rt.pradosh === 9) {
        push({
          id: 'dasara',
          name: 'विजयादशमी (दसरा)',
          category: 'festival',
          importance: 'high',
          badge: 'saffron',
          shortDesc: 'साडेतीन मुहूर्तांपैकी एक! असत्यावर सत्याचा विजय, शमी/आपट्याची पाने (सोनं) लुटण्याचा सण.',
          significance: 'सरस्वती पूजन, शस्त्र व वाहन पूजन, सीमोल्लंघन व शुभेच्छांचा दिवस.',
          pujaInfo: 'श्री सरस्वती स्तोत्र, दुर्गा स्तोत्र व देवीची आरती करावी.',
          sourceRef: 'आश्विन शुद्ध दशमी (अपराह्नकाळ)',
          relatedIds: ['kuldevta-saraswati', 'kuldevta-durga', 'aarti-devi', 'kuldevta-tuljabhavani']
        });
      }
      if (mIdx === 6 && rt.nishita === 14) {
        push({
          id: 'kojagiri-pournima',
          name: 'कोजागरी पौर्णिमा (शरद पौर्णिमा)',
          category: 'festival',
          importance: 'high',
          badge: 'gold',
          shortDesc: 'आश्विन पौर्णिमा — मध्यरात्री लक्ष्मीपूजन व चंद्रप्रकाशात मसाला दुधाचा नैवेद्य.',
          significance: 'रात्री महालक्ष्मी जागृत भक्तांवर कृपा करते अशी श्रद्धा आहे.',
          pujaInfo: 'श्रीसूक्त पठण, लक्ष्मी गायत्री व पौर्णिमेचा विधी करावा.',
          sourceRef: 'आश्विन पौर्णिमा (निशीथकाळ)',
          relatedIds: ['swami-shrisukta-sa', 'swami-shrisukta-mr', 'vidhi-pournima', 'mantra-lakshmi-gayatri']
        });
      }
      if (mIdx === 6 && rt.pradosh === 26) {
        push({
          id: 'vasubaras',
          name: 'वसुबारस (गोवत्स द्वादशी)',
          category: 'festival',
          importance: 'medium',
          badge: 'gold',
          shortDesc: 'दिवाळी पर्वाचा पहिला दिवस — गाई-वासरांप्रती कृतज्ञता व पूजन.',
          significance: 'गोमातेच्या पूजेने दीपोत्सवाचा शुभ आरंभ होतो.',
          pujaInfo: 'गाई-वासरांची पूजा व सायंकाळी दीपप्रज्वलन करावे.',
          sourceRef: 'आश्विन कृष्ण द्वादशी (प्रदोष)',
          relatedIds: RELATED_LINKS.daily
        });
      }
      if (mIdx === 6 && rt.pradosh === 27) {
        push({
          id: 'dhanatrayodashi',
          name: 'धनत्रयोदशी (धन्वन्तरी जयंती)',
          category: 'festival',
          importance: 'high',
          badge: 'gold',
          shortDesc: 'आश्विन कृष्ण त्रयोदशी — आरोग्यदेवता श्री धन्वन्तरी जयंती व दीपदान.',
          significance: 'आरोग्य, दीर्घायुष्य आणि समृद्धीसाठी श्री धन्वन्तरी, कुबेर व यमदीपदान.',
          pujaInfo: 'धन्वन्तरी मंत्र, कुबेर मंत्र व श्रीसूक्त पठण करावे.',
          sourceRef: 'आश्विन कृष्ण त्रयोदशी (प्रदोष)',
          relatedIds: RELATED_LINKS.dhan
        });
      }
      if (mIdx === 6 && rt.arunodaya === 28) {
        push({
          id: 'narak-chaturdashi',
          name: 'नरक चतुर्दशी (दिवाळी)',
          category: 'festival',
          importance: 'high',
          badge: 'saffron',
          shortDesc: 'आश्विन कृष्ण चतुर्दशी — सूर्योदयापूर्वी अभ्यंगस्नान व दीपप्रज्वलन.',
          significance: 'अज्ञानाचा व नकारात्मकतेचा नाश करून प्रकाशाचे स्वागत करण्याचा सण.',
          pujaInfo: 'अभ्यंगस्नानानंतर देवपूजा व नित्य आरती करावी.',
          sourceRef: 'आश्विन कृष्ण चतुर्दशी (अरुणोदय)',
          relatedIds: RELATED_LINKS.daily
        });
      }
      if (mIdx === 6 && rt.pradosh === 29) {
        push({
          id: 'lakshmi-pujan',
          name: 'लक्ष्मीपूजन (दीपावली)',
          category: 'festival',
          importance: 'high',
          badge: 'gold',
          shortDesc: 'दीपोत्सवाचा मुख्य दिवस! प्रदोषकाळी श्री महालक्ष्मी, श्री गणपती व कुबेराचे पूजन.',
          significance: 'प्रकाशाचा विजयोत्सव — ज्ञान, ऐश्वर्य आणि सात्त्विक समृद्धीची उपासना.',
          pujaInfo: 'श्रीसूक्त पठण, लक्ष्मी गायत्री, कुबेर मंत्र व श्री गणपती/देवीची आरती करावी.',
          sourceRef: 'आश्विन अमावस्या (प्रदोषकाळ)',
          relatedIds: ['swami-shrisukta-sa', 'swami-shrisukta-mr', 'mantra-lakshmi-gayatri', 'mantra-kuber', 'aarti-ganpati', 'aarti-devi']
        });
      }

      // Kartika (7)
      if (mIdx === 7 && rt.sunrise === 0) {
        push({
          id: 'bali-pratipada',
          name: 'दिवाळी पाडवा (बलिप्रतिपदा)',
          category: 'festival',
          importance: 'high',
          badge: 'saffron',
          shortDesc: 'साडेतीन मुहूर्तांपैकी एक! कार्तिक शुद्ध प्रतिपदा — गोवर्धन पूजा, बलिप्रतिपदा व पती-पत्नी औक्षण.',
          significance: 'नवीन आर्थिक-व्यापारी संकल्प व कौटुंबिक स्नेहाचा शुभ दिवस.',
          pujaInfo: 'अभ्यंगस्नान, देवपूजा, औक्षण व आरती करावी.',
          sourceRef: 'कार्तिक शुद्ध प्रतिपदा',
          relatedIds: RELATED_LINKS.daily
        });
      }
      if (mIdx === 7 && rt.aparahna === 1) {
        push({
          id: 'bhaubeej',
          name: 'भाऊबीज (यमद्वितीया)',
          category: 'festival',
          importance: 'high',
          badge: 'saffron',
          shortDesc: 'कार्तिक शुद्ध द्वितीया — बहीण-भावाच्या प्रेमाचा व औक्षणाचा पवित्र सण.',
          significance: 'दीपोत्सवाची मंगल सांगता.',
          pujaInfo: 'औक्षण करून शुभ चिंतन करावे व देवतेची आरती करावी.',
          sourceRef: 'कार्तिक शुद्ध द्वितीया',
          relatedIds: RELATED_LINKS.daily
        });
      }
      if (mIdx === 7 && rt.pradosh === 11) {
        push({
          id: 'tulsi-vivah',
          name: 'तुळशी विवाह आरंभ',
          category: 'festival',
          importance: 'medium',
          badge: 'gold',
          shortDesc: 'कार्तिक शुद्ध द्वादशीपासून पौर्णिमेपर्यंत तुळशी विवाहाची परंपरा.',
          significance: 'शालिग्राम (श्रीविष्णू) व तुळस यांचा प्रतीकात्मक विवाह — मंगलकार्यांचा शुभारंभ.',
          pujaInfo: 'संध्याकाळी तुळशीजवळ दीप प्रज्वलित करून श्री नारायणाची आरती करावी.',
          sourceRef: 'कार्तिक शुद्ध द्वादशी',
          relatedIds: RELATED_LINKS.vishnu
        });
      }

      // Margashirsha (8)
      if (mIdx === 8 && rt.pradosh === 14) {
        push({
          id: 'datta-jayanti',
          name: 'श्री दत्त जयंती',
          category: 'festival',
          importance: 'high',
          badge: 'saffron',
          shortDesc: 'मार्गशीर्ष पौर्णिमा — ब्रह्मा, विष्णू, महेश या त्रिगुणात्मक श्री दत्तात्रेयांचा जन्मोत्सव.',
          significance: 'सायंकाळी दत्तजन्माचा सोहळा व दत्त संप्रदायाचा सर्वात मोठा उत्सव.',
          pujaInfo: 'श्री दत्तात्रेयांची आरती, संकटहरण स्तोत्र, दत्त स्तोत्र व श्री गुरुचरित्र अवतरणिका पठण करावे.',
          sourceRef: 'मार्गशीर्ष पौर्णिमा (प्रदोषकाळ)',
          relatedIds: RELATED_LINKS.datta
        });
      }

      // Magha (10)
      if (mIdx === 10 && rt.nishita === 28) {
        push({
          id: 'mahashivratri',
          name: 'महाशिवरात्री',
          category: 'festival',
          importance: 'high',
          badge: 'maroon',
          shortDesc: 'माघ कृष्ण चतुर्दशी — निशीथकाळी भगवान श्री शंकराच्या उपासनेची सर्वात मोठी रात्र.',
          significance: 'उपवास, रुद्राभिषेक, शिवलीलामृत पठण व रात्रभर शिवनामस्मरणास अनन्यसाधारण महत्त्व आहे.',
          pujaInfo: 'शिवमहिम्न स्तोत्र, द्वादशज्योतिर्लिंग स्तोत्र, शिवलीलामृत अ. ११ व शिवाष्टोत्तरशत नामावली वाचावी.',
          sourceRef: 'माघ कृष्ण चतुर्दशी (निशीथकाळ)',
          relatedIds: RELATED_LINKS.shankar
        });
      }

      // Phalguna (11)
      if (mIdx === 11 && rt.pradosh === 14) {
        push({
          id: 'holi',
          name: 'होळी (हुताशनी पौर्णिमा)',
          category: 'festival',
          importance: 'high',
          badge: 'saffron',
          shortDesc: 'फाल्गुन पौर्णिमा — सायंकाळी होलिका प्रज्वलन व नकारात्मक वृत्तींचे दहन.',
          significance: 'वसंत ऋतूचे स्वागत आणि भक्ती-सत्त्वाच्या विजयाचा उत्सव.',
          pujaInfo: 'होलिका पूजन, पुरणपोळी नैवेद्य व श्री नारायणाची/कुलदेवतेची आरती.',
          sourceRef: 'फाल्गुन पौर्णिमा (प्रदोषकाळ)',
          relatedIds: RELATED_LINKS.pournima
        });
      }
      if (mIdx === 11 && rt.sunrise === 15) {
        push({
          id: 'dhulivandan',
          name: 'धूलिवंदन',
          category: 'festival',
          importance: 'medium',
          badge: 'saffron',
          shortDesc: 'फाल्गुन कृष्ण प्रतिपदा — वसंतोत्सवाचा आनंद व बंधुभावाचा दिवस.',
          significance: 'रंगांच्या व आनंदाच्या माध्यमातून सलोखा जपण्याचा सण.',
          pujaInfo: 'होळीची राख वंदन करून शांततेने सण साजरा करावा.',
          sourceRef: 'फाल्गुन कृष्ण प्रतिपदा',
          relatedIds: RELATED_LINKS.daily
        });
      }
      if (mIdx === 11 && rt.sunrise === 19) {
        push({
          id: 'rang-panchami',
          name: 'रंगपंचमी',
          category: 'festival',
          importance: 'medium',
          badge: 'saffron',
          shortDesc: 'फाल्गुन कृष्ण पंचमी — महाराष्ट्रात विशेष उत्साहात साजरी होणारी रंगपंचमी.',
          significance: 'सद्भावना, आनंद व वसंत ऋतूतील सौहार्दाचा उत्सव.',
          pujaInfo: 'नित्यपूजा करून आनंदात रंगोत्सव साजरा करावा.',
          sourceRef: 'फाल्गुन कृष्ण पंचमी',
          relatedIds: RELATED_LINKS.daily
        });
      }
    }

    // Add Adhik Maas informational tag if active
    if (isAdhik) {
      push({
        id: 'adhik-maas-note',
        name: `${p.hinduMonth.amanta} (पुरुषोत्तम मास सुरू)`,
        category: 'tithi',
        importance: 'medium',
        badge: 'gold',
        shortDesc: 'सूर्यसंक्रांत नसल्यामुळे सध्या अधिक मास सुरू आहे. या महिन्यात श्रीविष्णू व दानधर्माचे विशेष महत्त्व मानले जाते.',
        significance: 'वार्षिक सण अधिक मासात न येता निज मासात साजरे केले जातात.',
        pujaInfo: 'श्रीविष्णूसहस्रनाम, नामजप व नित्यसेवा नियमित सुरू ठेवावी.',
        sourceRef: 'खगोलीय संक्रांत नसलेला चांद्र मास',
        relatedIds: RELATED_LINKS.vishnu
      });
    }

    // Sort high importance first
    const rank = { high: 0, medium: 1, low: 2 };
    events.sort((a, b) => (rank[a.importance] ?? 2) - (rank[b.importance] ?? 2));
    return events;
  }

  /* ================= MONTH & UPCOMING HELPERS ================= */
  function isMonthGridCached(year, month1to12, cityObj) {
    const key = `${year}-${String(month1to12).padStart(2, '0')}_${_cityMemoKey(cityObj)}`;
    return _monthGridMemo.has(key);
  }

  function isUpcomingCached(fromY, fromM, fromD, cityObj, daysAhead = 90) {
    const fromDk = dateKey(fromY, fromM, fromD);
    const locKey = _cityMemoKey(cityObj);
    const exactKey = `${fromDk}_${daysAhead}_${locKey}`;
    if (_upcomingMemo.has(exactKey)) return true;
    const basePrefix = `${fromDk}_`;
    const baseSuffix = `_${locKey}`;
    for (const [k, entry] of _upcomingMemo) {
      if (k.startsWith(basePrefix) && k.endsWith(baseSuffix) && entry.daysAhead >= daysAhead) {
        return true;
      }
    }
    return false;
  }

  function getMonthGrid(year, month1to12, cityObj) {
    const memoKey = `${year}-${String(month1to12).padStart(2, '0')}_${_cityMemoKey(cityObj)}`;
    if (_monthGridMemo.has(memoKey)) return _monthGridMemo.get(memoKey);
    const daysInMonth = new Date(year, month1to12, 0).getDate();
    const firstWd = new Date(year, month1to12 - 1, 1).getDay();
    const cells = [];
    for (let i = 0; i < firstWd; i++) {
      cells.push({ empty: true });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        empty: false,
        day,
        panchang: getFullPanchang(year, month1to12, day, cityObj)
      });
    }
    _setBoundedMemo(_monthGridMemo, memoKey, cells, 36);
    return cells;
  }

  function getUpcomingEvents(fromY, fromM, fromD, cityObj, daysAhead = 90) {
    const fromDk = dateKey(fromY, fromM, fromD);
    const locKey = _cityMemoKey(cityObj);
    const exactKey = `${fromDk}_${daysAhead}_${locKey}`;
    if (_upcomingMemo.has(exactKey)) return _upcomingMemo.get(exactKey).list;

    // Reuse a longer cached window for the same city + start date when available
    const basePrefix = `${fromDk}_`;
    const baseSuffix = `_${locKey}`;
    for (const [k, entry] of _upcomingMemo) {
      if (k.startsWith(basePrefix) && k.endsWith(baseSuffix) && entry.daysAhead >= daysAhead) {
        const sliced = entry.list.filter((ev) => ev.daysRemaining <= daysAhead);
        _setBoundedMemo(_upcomingMemo, exactKey, { daysAhead, list: sliced }, 24);
        return sliced;
      }
    }

    const list = [];
    for (let offset = 0; offset <= daysAhead; offset++) {
      const dt = addDays(fromY, fromM, fromD, offset);
      const p = getFullPanchang(dt.y, dt.m, dt.d, cityObj);
      const important = p.events.filter((e) => e.id !== 'adhik-maas-note');
      important.forEach((ev) => {
        list.push({
          ...ev,
          dateKey: p.dateKey,
          year: dt.y,
          month: dt.m,
          day: dt.d,
          weekdayMr: p.weekdayMr,
          monthNameMr: p.gregorian.monthNameMr,
          hinduMonth: p.hinduMonth.amanta,
          tithiLabel: p.tithi.fullLabel,
          daysRemaining: offset
        });
      });
    }
    _setBoundedMemo(_upcomingMemo, exactKey, { daysAhead, list }, 24);
    return list;
  }

  function getCityById(id) {
    return CITIES.find((c) => c.id === id) || DEFAULT_CITY;
  }

  function findNearestCity(lat, lon) {
    let best = DEFAULT_CITY;
    let bestDist = Infinity;
    for (const c of CITIES) {
      const dLat = c.lat - lat;
      const dLon = c.lon - lon;
      const dist = dLat * dLat + dLon * dLon;
      if (dist < bestDist) {
        bestDist = dist;
        best = c;
      }
    }
    return best;
  }

  /* ================= HONEST CACHE & OPTIONAL API HOOK ================= */
  function saveCache(pData) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        dateKey: pData.dateKey,
        locationId: pData.location.id,
        locationName: pData.location.nameMr,
        savedAt: new Date().toISOString(),
        data: pData
      }));
    } catch {}
  }

  function loadCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async function fetchPanchangWithFallback(y, m, d, cityObj) {
    // Pure local astronomical computation works 100% offline & location-accurately.
    // If an external backend proxy endpoint is explicitly configured, attempt it honestly.
    const computed = getFullPanchang(y, m, d, cityObj);
    if (!API_CONFIG.endpoint) {
      saveCache(computed);
      return { data: computed, apiError: null, usedStaleCache: false };
    }
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), API_CONFIG.timeoutMs);
      const url = `${API_CONFIG.endpoint}?date=${dateKey(y, m, d)}&lat=${cityObj.lat}&lon=${cityObj.lon}&tz=${encodeURIComponent(cityObj.tz || 'Asia/Kolkata')}`;
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const merged = {
        ...computed,
        ...json,
        meta: { sourceLabel: json.sourceLabel || 'बाह्य पंचांग API (सत्यापित)', isApiVerified: true, computedAt: new Date().toISOString() }
      };
      saveCache(merged);
      return { data: merged, apiError: null, usedStaleCache: false };
    } catch (err) {
      const cached = loadCache();
      return {
        data: computed,
        apiError: `बाह्य पंचांग API उपलब्ध नाही (${err.message || 'नेटवर्क त्रुटी'}). खाली स्थानिक खगोलीय गणना दर्शवली आहे.`,
        staleCacheInfo: cached && cached.dateKey !== computed.dateKey ? { dateKey: cached.dateKey, locationName: cached.locationName, savedAt: cached.savedAt } : null,
        usedStaleCache: false
      };
    }
  }

  /* ================= EXPORT ================= */
  global.NityaPanchang = {
    CITIES,
    DEFAULT_CITY,
    API_CONFIG,
    WEEKDAYS_MR,
    WEEKDAYS_SHORT_MR,
    GREG_MONTHS_MR,
    HINDU_MONTHS_MR,
    NO_FESTIVAL_MESSAGE: 'आज कोणताही प्रमुख सण नाही. आजची नित्यसेवा आणि उपासना नियमित करा.',
    toMr,
    dateKey,
    addDays,
    getCityById,
    findNearestCity,
    getFullPanchang,
    getMonthGrid,
    getUpcomingEvents,
    isMonthGridCached,
    isUpcomingCached,
    fetchPanchangWithFallback,
    loadCache
  };
})(window);
