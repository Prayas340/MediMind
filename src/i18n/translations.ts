import { MealTiming, TimeOfDay, VoiceLanguage } from '../types/medical';

export interface TranslationStrings {
  // Bottom tabs
  tabToday: string;
  tabScan: string;
  tabGenerics: string;
  tabRecords: string;

  // Common
  loading: string;
  close: string;
  clear: string;
  remove: string;
  confirm: string;
  refresh: string;
  directions: string;
  map: string;
  days: string;
  asDirected: string;

  // TodayScreen
  dailyAdherence: string;
  dosesTakenSuffix: string;
  todaysTimetable: string;
  todayEmptyBody: string;
  scanPrescription: string;
  noDosesScheduledFor: string;
  doseSingular: string;
  dosePlural: string;
  shareTodaysProgress: string;
  morning: string;
  afternoon: string;
  evening: string;
  night: string;

  // Meal timings
  mealBeforeFood: string;
  mealAfterFood: string;
  mealEmptyStomach: string;
  mealWithFood: string;
  mealAnytime: string;

  // ScanScreen
  decodePrescription: string;
  captureClearPhotoSub: string;
  retake: string;
  cameraPreviewReady: string;
  cameraPermissionBody: string;
  enableCamera: string;
  capturePhoto: string;
  captureAnotherPhoto: string;
  uploadFromGallery: string;
  analyzingRx: string;
  invalidPrescriptionTitle: string;
  scanStatusTitle: string;
  addedToRoutineTitle: string;
  decodedMedicinesTitle: string;
  itemsExtracted: string;
  durationLabel: string;
  janAushadhiMatch: string;
  genericSaltMatch: string;
  brandLabel: string;
  genericLabel: string;
  viewCompAndShops: string;
  openTodaysTimetable: string;
  compareGenericsBtn: string;
  safetyNoticeTitle: string;
  clinicalAlertSingular: string;
  clinicalAlertPlural: string;

  // GenericsScreen
  genericAlternativesTitle: string;
  genericAlternativesSub: string;
  searchPlaceholder: string;
  allExamplesToggle: string;
  scannedMatchesToggle: string;
  saltMatchedSaverTitle: string;
  saltMatchedSaverBody: string;
  totalEstimatedSavings: string;
  acrossComparableMeds: string;
  myScannedRxMatches: string;
  activeChemicalSalt: string;
  prescribedBrand: string;
  janAushadhiGenericCol: string;
  genericEquivalentCol: string;
  saltMatch100: string;
  matchLabel: string;
  janAushadhiWebsiteLink: string;
  verifyWithGemini: string;
  verifyingWithGemini: string;
  pmbjpCatalogTitle: string;
  pmbjpCatalogSub: string;
  typicalBrands: string;
  janAushadhiRate: string;

  // Nearby Shops Card
  nearestShopHeader: string;
  closestPharmacyHeading: string;
  nearLabel: string;
  requestingLocation: string;
  searchingShops: string;
  locationPromptBody: string;
  useLocationBtn: string;
  retryLocationBtn: string;
  nearestMedShopBadge: string;
  nearestJanAushadhiMedShopBadge: string;
  openDirectionsBtn: string;
  nearestJanAushadhiKendraLabel: string;
  allNearbyMedShopsMaps: string;
  janAushadhiStoresMaps: string;
  poweredByGeminiGps: string;

  // RecordsScreen
  savedPrescriptionsTitle: string;
  signOut: string;
  cloudSynced: string;
  localStorageReady: string;
  initializingStorage: string;
  prescriptionArchiveTitle: string;
  zeroPrescriptionsBody: string;
  medicineSingular: string;
  medicinePlural: string;
  appLanguageHeading: string;
  appLanguageSub: string;
  doseAlarmTestTitle: string;
  doseAlarmTestBody: string;
  testAlarmBuzzBtn: string;
  clearAllDataBtn: string;
  clearAllConfirmBtn: string;
  diagnosisSummaryTitle: string;
  prescribedMedicinesTitle: string;

  // Medicine Detail Modal & Remove Button
  exactCompositionTitle: string;
  verifiedSaltBadge: string;
  saltCompositionBadge: string;
  therapeuticUseTitle: string;
  dosageSafetyNoteTitle: string;
  priceComparisonTitle: string;
  brandedMrpLabel: string;
  janAushadhiPriceLabel: string;
  whereToBuyTitle: string;
  noLongerTaking: string;
  stopRemoveMedicine: string;
  tapAgainConfirmRemoval: string;
  locateOfficialPmbjpPortal: string;
  buyApollo: string;
  buyTata1mg: string;

  // Dose Alarm Overlay
  doseAlarmActiveLabel: string;
  testAlarmTitle: string;
  testAlarmSubtitle: string;
  intakeTimeTitle: string;
  markTakenStopBuzz: string;
  dismissAlarm: string;
}

export const TRANSLATIONS: Record<VoiceLanguage, TranslationStrings> = {
  en: {
    tabToday: 'Today',
    tabScan: 'Scan',
    tabGenerics: 'Generics',
    tabRecords: 'Records',
    loading: 'Loading...',
    close: 'Close',
    clear: 'Clear',
    remove: 'Remove',
    confirm: 'Confirm',
    refresh: 'Refresh',
    directions: 'Directions',
    map: 'Map',
    days: 'days',
    asDirected: 'As directed',

    dailyAdherence: 'Daily Adherence',
    dosesTakenSuffix: 'doses taken',
    todaysTimetable: 'Today’s Timetable',
    todayEmptyBody:
      'No active medication schedule yet. Scan a prescription to auto-populate your daily timetable.',
    scanPrescription: 'Scan Prescription',
    noDosesScheduledFor: 'No doses scheduled for',
    doseSingular: 'dose',
    dosePlural: 'doses',
    shareTodaysProgress: 'Share Today’s Progress',
    morning: 'Morning',
    afternoon: 'Afternoon',
    evening: 'Evening',
    night: 'Night',

    mealBeforeFood: 'Before Food',
    mealAfterFood: 'After Food',
    mealEmptyStomach: 'Empty Stomach',
    mealWithFood: 'With Food',
    mealAnytime: 'Anytime',

    decodePrescription: 'Decode Prescription',
    captureClearPhotoSub: 'Capture clear photo of handwritten Rx',
    retake: 'Retake',
    cameraPreviewReady: 'Camera Preview Ready',
    cameraPermissionBody:
      'Grant camera permission to scan handwritten prescriptions live, or upload an existing prescription photo below.',
    enableCamera: 'Enable Camera',
    capturePhoto: 'Capture Photo',
    captureAnotherPhoto: 'Capture Another Photo',
    uploadFromGallery: 'Upload from Gallery',
    analyzingRx: 'Analyzing handwriting & active salts...',
    invalidPrescriptionTitle: 'Invalid Prescription',
    scanStatusTitle: 'Scan Status',
    addedToRoutineTitle: 'Added to Routine',
    decodedMedicinesTitle: 'Decoded Medicines',
    itemsExtracted: 'items extracted',
    durationLabel: 'Duration',
    janAushadhiMatch: 'Jan Aushadhi Match',
    genericSaltMatch: 'Generic Salt Match',
    brandLabel: 'Brand',
    genericLabel: 'Generic',
    viewCompAndShops: 'View Composition & Nearby Shops',
    openTodaysTimetable: 'Open Today’s Timetable',
    compareGenericsBtn: 'Compare Cheap Generic Alternatives',
    safetyNoticeTitle: 'Safety & Interaction Notice',
    clinicalAlertSingular: 'Clinical Alert',
    clinicalAlertPlural: 'Clinical Alerts',

    genericAlternativesTitle: 'Generic Alternatives',
    genericAlternativesSub:
      'Exact active-salt parity across prescribed brands & PMBJP reference rates',
    searchPlaceholder: 'Search by salt, brand, or condition...',
    allExamplesToggle: 'All 25 Jan Aushadhi Examples',
    scannedMatchesToggle: 'My Scanned Rx Matches',
    saltMatchedSaverTitle: 'Salt-Matched Cost Saver',
    saltMatchedSaverBody:
      'Scan a prescription to automatically compare expensive brand prices against identical-salt generic equivalents.',
    totalEstimatedSavings: 'Total Estimated Savings',
    acrossComparableMeds: 'price-matched medicines',
    myScannedRxMatches: 'My Scanned Rx Matches',
    activeChemicalSalt: 'Active Chemical Salt',
    prescribedBrand: 'Prescribed Brand',
    janAushadhiGenericCol: 'Jan Aushadhi / Generic',
    genericEquivalentCol: 'Generic Equivalent',
    saltMatch100: '100% Salt Match',
    matchLabel: 'Match',
    janAushadhiWebsiteLink: 'Jan Aushadhi Website Link',
    verifyWithGemini: 'Verify Link via Gemini AI',
    verifyingWithGemini: 'Verifying via Gemini...',
    pmbjpCatalogTitle: 'PMBJP Jan Aushadhi Reference Catalog',
    pmbjpCatalogSub:
      '25 real public-sector generic formulations with official active salts, indicative Jan Aushadhi prices, and common branded equivalents.',
    typicalBrands: 'Typical Brands',
    janAushadhiRate: 'Jan Aushadhi Rate',

    nearestShopHeader: 'Nearest Medical Shop Locator',
    closestPharmacyHeading: 'Closest Pharmacy & Jan Aushadhi Kendra',
    nearLabel: 'Near',
    requestingLocation: 'Requesting your location permission…',
    searchingShops: 'Using Gemini AI & GPS to find nearest medical shops…',
    locationPromptBody:
      'Allow location access so Gemini AI + GPS can locate your closest medical shop and Jan Aushadhi Kendra with directions.',
    useLocationBtn: 'Use My Location & Find Nearest Med Shop',
    retryLocationBtn: 'Retry Location & Find Nearest Med Shop',
    nearestMedShopBadge: 'Nearest Med Shop',
    nearestJanAushadhiMedShopBadge: 'Nearest Jan Aushadhi & Med Shop',
    openDirectionsBtn: 'Open Turn-by-Turn Directions',
    nearestJanAushadhiKendraLabel: 'Nearest Jan Aushadhi Kendra',
    allNearbyMedShopsMaps: 'All Nearby Med Shops (Maps)',
    janAushadhiStoresMaps: 'Jan Aushadhi Stores (Maps)',
    poweredByGeminiGps: 'Gemini AI + GPS Verified',

    savedPrescriptionsTitle: 'Saved Prescriptions',
    signOut: 'Sign Out',
    cloudSynced: 'Cloud Firestore Synced',
    localStorageReady: 'Local Device Storage Ready',
    initializingStorage: 'Initializing Local Storage...',
    prescriptionArchiveTitle: 'Prescription Archive',
    zeroPrescriptionsBody:
      '0 prescriptions stored. Scanned prescriptions will appear here chronologically.',
    medicineSingular: 'medicine',
    medicinePlural: 'medicines',
    appLanguageHeading: 'App & Voice Language',
    appLanguageSub:
      'Changes the entire app interface language as well as spoken reminders.',
    doseAlarmTestTitle: 'Dose Alarm & Vibration Test',
    doseAlarmTestBody:
      'Triggers the real intake alarm chime, heavy vibration pulse, and active dose alert used at medication times.',
    testAlarmBuzzBtn: 'Test Alarm Buzz',
    clearAllDataBtn: 'Clear All Stored Data',
    clearAllConfirmBtn: 'Tap Again to Clear All Stored Data',
    diagnosisSummaryTitle: 'Diagnosis Summary',
    prescribedMedicinesTitle: 'Prescribed Medicines',

    exactCompositionTitle: 'Exact Chemical Composition',
    verifiedSaltBadge: '100% Identical Active Salt — WHO-GMP Certified',
    saltCompositionBadge: 'Salt Composition',
    therapeuticUseTitle: 'Therapeutic Use',
    dosageSafetyNoteTitle: 'Dosage & Safety Note',
    priceComparisonTitle: 'Price Comparison',
    brandedMrpLabel: 'Branded MRP',
    janAushadhiPriceLabel: 'Jan Aushadhi Price',
    whereToBuyTitle: 'Where to Buy Same Composition',
    noLongerTaking: 'No longer taking',
    stopRemoveMedicine: 'Stop & Remove Medicine',
    tapAgainConfirmRemoval: 'Tap Again to Confirm Removal',
    locateOfficialPmbjpPortal: 'Official PMBJP Kendra Locator',
    buyApollo: 'Buy Salt on Apollo Pharmacy',
    buyTata1mg: 'Buy Salt on Tata 1mg',

    doseAlarmActiveLabel: 'Medication Intake Alarm',
    testAlarmTitle: 'MediMind Test Dose Alarm',
    testAlarmSubtitle:
      'Real alarm sound & vibration test active. This exact alert rings and buzzes when a scheduled intake time arrives.',
    intakeTimeTitle: 'Time for Your Medicine',
    markTakenStopBuzz: 'Mark Taken & Stop Buzz',
    dismissAlarm: 'Stop Buzz / Dismiss',
  },
  bn: {
    tabToday: 'আজ',
    tabScan: 'স্ক্যান',
    tabGenerics: 'জেনেরিক',
    tabRecords: 'রেকর্ড',
    loading: 'লোড হচ্ছে...',
    close: 'বন্ধ করুন',
    clear: 'মুছুন',
    remove: 'বাদ দিন',
    confirm: 'নিশ্চিত',
    refresh: 'রিফ্রেশ',
    directions: 'দিকনির্দেশ',
    map: 'ম্যাপ',
    days: 'দিন',
    asDirected: 'চিকিৎসকের পরামর্শ অনুযায়ী',

    dailyAdherence: 'দৈনিক নিয়মমান্যতা',
    dosesTakenSuffix: 'ডোজ নেওয়া হয়েছে',
    todaysTimetable: 'আজকের সময়সূচি',
    todayEmptyBody:
      'এখনো কোনো ওষুধের সময়সূচি নেই। আপনার দৈনিক সময়সূচি তৈরি করতে প্রেসক্রিপশন স্ক্যান করুন।',
    scanPrescription: 'প্রেসক্রিপশন স্ক্যান করুন',
    noDosesScheduledFor: 'কোনো ডোজ নির্ধারিত নেই:',
    doseSingular: 'ডোজ',
    dosePlural: 'ডোজ',
    shareTodaysProgress: 'আজকের অগ্রগতি শেয়ার করুন',
    morning: 'সকাল',
    afternoon: 'দুপুর',
    evening: 'সন্ধ্যা',
    night: 'রাত',

    mealBeforeFood: 'খাবারের আগে',
    mealAfterFood: 'খাবারের পরে',
    mealEmptyStomach: 'খালি পেটে',
    mealWithFood: 'খাবারের সাথে',
    mealAnytime: 'যেকোনো সময়',

    decodePrescription: 'প্রেসক্রিপশন পড়ুন',
    captureClearPhotoSub: 'হাতে লেখা প্রেসক্রিপশনের পরিষ্কার ছবি তুলুন',
    retake: 'আবার তুলুন',
    cameraPreviewReady: 'ক্যামেরা প্রিভিউ প্রস্তুত',
    cameraPermissionBody:
      'সরাসরি স্ক্যান করতে ক্যামেরার অনুমতি দিন, অথবা নিচ থেকে গ্যালারি ছবি আপলোড করুন।',
    enableCamera: 'ক্যামেরা চালু করুন',
    capturePhoto: 'ছবি তুলুন',
    captureAnotherPhoto: 'আরেকটি ছবি তুলুন',
    uploadFromGallery: 'গ্যালারি থেকে আপলোড',
    analyzingRx: 'হাতের লেখা ও রাসায়নিক উপাদান বিশ্লেষণ করা হচ্ছে...',
    invalidPrescriptionTitle: 'অবৈধ প্রেসক্রিপশন',
    scanStatusTitle: 'স্ক্যান অবস্থা',
    addedToRoutineTitle: 'সময়সূচিতে যুক্ত হয়েছে',
    decodedMedicinesTitle: 'শনাক্তকৃত ওষুধসমূহ',
    itemsExtracted: 'টি ওষুধ পাওয়া গেছে',
    durationLabel: 'মেয়াদ',
    janAushadhiMatch: 'জন ঔষধি ম্যাচ',
    genericSaltMatch: 'জেনেরিক সল্ট ম্যাচ',
    brandLabel: 'ব্র্যান্ড',
    genericLabel: 'জেনেরিক',
    viewCompAndShops: 'উপাদান ও কাছের দোকান দেখুন',
    openTodaysTimetable: 'আজকের সময়সূচি দেখুন',
    compareGenericsBtn: 'সস্তা জেনেরিক বিকল্প তুলনা করুন',
    safetyNoticeTitle: 'সুরক্ষা ও সতর্কতা বার্তা',
    clinicalAlertSingular: 'ক্লিনিক্যাল সতর্কতা',
    clinicalAlertPlural: 'ক্লিনিক্যাল সতর্কতা',

    genericAlternativesTitle: 'জেনেরিক বিকল্প',
    genericAlternativesSub:
      'নির্ধারিত ব্র্যান্ড এবং সরকারি PMBJP জন ঔষধি ওষুধের সমান উপাদান ও দাম',
    searchPlaceholder: 'ওষুধ, সল্ট বা ব্র্যান্ড খুঁজুন...',
    allExamplesToggle: 'সব ২৫টি জন ঔষধি তালিকা',
    scannedMatchesToggle: 'আমার স্ক্যান করা ওষুধ',
    saltMatchedSaverTitle: 'সম-উপাদান সাশ্রয়ী বিকল্প',
    saltMatchedSaverBody:
      'দামী ব্র্যান্ডের সাথে সমান রাসায়নিক উপাদানের সাশ্রয়ী জেনেরিক ওষুধ তুলনা করতে প্রেসক্রিপশন স্ক্যান করুন।',
    totalEstimatedSavings: 'মোট আনুমানিক সাশ্রয়',
    acrossComparableMeds: 'টি তুলনীয় ওষুধে সাশ্রয়',
    myScannedRxMatches: 'আমার স্ক্যান করা ওষুধের মিল',
    activeChemicalSalt: 'সক্রিয় রাসায়নিক উপাদান (সল্ট)',
    prescribedBrand: 'নির্ধারিত ব্র্যান্ড',
    janAushadhiGenericCol: 'জন ঔষধি / জেনেরিক',
    genericEquivalentCol: 'জেনেরিক বিকল্প',
    saltMatch100: '১০০% সমান উপাদান',
    matchLabel: 'মিল',
    janAushadhiWebsiteLink: 'জন ঔষধি ওয়েবসাইট লিংক',
    verifyWithGemini: 'Gemini দিয়ে লিংক যাচাই',
    verifyingWithGemini: 'Gemini যাচাই করছে...',
    pmbjpCatalogTitle: 'PMBJP জন ঔষধি রেফারেন্স তালিকা',
    pmbjpCatalogSub:
      'সরকারি জন ঔষধি জেনেরিক ফর্মুলেশন, সক্রিয় উপাদান ও প্রচলিত ব্র্যান্ডের দাম।',
    typicalBrands: 'প্রচলিত ব্র্যান্ড',
    janAushadhiRate: 'জন ঔষধি মূল্য',

    nearestShopHeader: 'কাছের ওষুধের দোকান লোকেটর',
    closestPharmacyHeading: 'নিকটতম ফার্মেসি ও জন ঔষধি কেন্দ্র',
    nearLabel: 'নিকটবর্তী এলাকা',
    requestingLocation: 'লোকেশন অনুমতি নেওয়া হচ্ছে…',
    searchingShops: 'Gemini AI ও GPS দিয়ে কাছের দোকান খোঁজা হচ্ছে…',
    locationPromptBody:
      'দূরত্ব ও দিকনির্দেশনা সহ আপনার কাছের ওষুধের দোকান এবং জন ঔষধি কেন্দ্র খুঁজতে লোকেশন চালু করুন।',
    useLocationBtn: 'লোকেশন দিয়ে কাছের দোকান খুঁজুন',
    retryLocationBtn: 'আবার লোকেশন দিয়ে চেষ্টা করুন',
    nearestMedShopBadge: 'নিকটতম ওষুধের দোকান',
    nearestJanAushadhiMedShopBadge: 'নিকটতম জন ঔষধি ও ফার্মেসি',
    openDirectionsBtn: 'ম্যাপে দিকনির্দেশনা খুলুন',
    nearestJanAushadhiKendraLabel: 'নিকটতম জন ঔষধি কেন্দ্র',
    allNearbyMedShopsMaps: 'সব কাছের ওষুধের দোকান',
    janAushadhiStoresMaps: 'জন ঔষধি স্টোর (ম্যাপ)',
    poweredByGeminiGps: 'Gemini AI + GPS যাচাইকৃত',

    savedPrescriptionsTitle: 'সংরক্ষিত প্রেসক্রিপশন',
    signOut: 'লগ আউট',
    cloudSynced: 'ক্লাউড ফায়ারস্টোর সিঙ্কড',
    localStorageReady: 'ডিভাইস স্টোরেজ প্রস্তুত',
    initializingStorage: 'স্টোরেজ চালু হচ্ছে...',
    prescriptionArchiveTitle: 'প্রেসক্রিপশন আর্কাইভ',
    zeroPrescriptionsBody:
      '০টি প্রেসক্রিপশন সংরক্ষিত আছে। স্ক্যান করা প্রেসক্রিপশন এখানে দেখা যাবে।',
    medicineSingular: 'ওষুধ',
    medicinePlural: 'ওষুধ',
    appLanguageHeading: 'অ্যাপ ও ভয়েস ভাষা',
    appLanguageSub: 'সম্পূর্ণ অ্যাপের ভাষা এবং ভয়েস নির্দেশনা পরিবর্তন করে।',
    doseAlarmTestTitle: 'ডোজ অ্যালার্ম ও ভাইব্রেশন টেস্ট',
    doseAlarmTestBody:
      'ওষুধ খাওয়ার সময় যেভাবে আসল অ্যালার্ম বাজে ও ভাইব্রেট হয়, ঠিক সেভাবে পরীক্ষা করুন।',
    testAlarmBuzzBtn: 'অ্যালার্ম বাজ পরীক্ষা করুন',
    clearAllDataBtn: 'সব সংরক্ষিত ডেটা মুছুন',
    clearAllConfirmBtn: 'সব ডেটা মুছতে আবার ট্যাপ করুন',
    diagnosisSummaryTitle: 'রোগ নির্ণয় সারসংক্ষেপ',
    prescribedMedicinesTitle: 'নির্ধারিত ওষুধসমূহ',

    exactCompositionTitle: 'সঠিক রাসায়নিক উপাদান',
    verifiedSaltBadge: '১০০% সমান সক্রিয় উপাদান — WHO-GMP অনুমোদিত',
    saltCompositionBadge: 'রাসায়নিক উপাদান',
    therapeuticUseTitle: 'চিকিৎসা ব্যবহার',
    dosageSafetyNoteTitle: 'ডোজ ও সুরক্ষা নির্দেশনা',
    priceComparisonTitle: 'মূল্য তুলনা',
    brandedMrpLabel: 'ব্র্যান্ডের দাম',
    janAushadhiPriceLabel: 'জন ঔষধি মূল্য',
    whereToBuyTitle: 'সমান উপাদানের ওষুধ কোথায় পাবেন',
    noLongerTaking: 'আর এই ওষুধটি খাচ্ছেন না?',
    stopRemoveMedicine: 'ওষুধ বন্ধ করুন ও বাদ দিন',
    tapAgainConfirmRemoval: 'বাদ দিতে আবার ট্যাপ করুন',
    locateOfficialPmbjpPortal: 'সরকারি PMBJP কেন্দ্র খুঁজুন',
    buyApollo: 'Apollo Pharmacy-তে খুঁজুন',
    buyTata1mg: 'Tata 1mg-তে খুঁজুন',

    doseAlarmActiveLabel: 'ওষুধ খাওয়ার অ্যালার্ম',
    testAlarmTitle: 'MediMind টেস্ট ডোজ অ্যালার্ম',
    testAlarmSubtitle:
      'আসল অ্যালার্ম শব্দ ও ভাইব্রেশন চালু আছে। ওষুধ খাওয়ার নির্ধারিত সময়েও ঠিক এই অ্যালার্ম বাজবে।',
    intakeTimeTitle: 'এখন আপনার ওষুধ খাওয়ার সময়',
    markTakenStopBuzz: 'খাওয়া হয়েছে — অ্যালার্ম বন্ধ করুন',
    dismissAlarm: 'বাজ বন্ধ করুন',
  },
  hi: {
    tabToday: 'आज',
    tabScan: 'स्कैन',
    tabGenerics: 'जेनेरिक',
    tabRecords: 'रिकॉर्ड',
    loading: 'लोड हो रहा है...',
    close: 'बंद करें',
    clear: 'साफ़ करें',
    remove: 'हटाएँ',
    confirm: 'पुष्टि करें',
    refresh: 'रीफ़्रेश',
    directions: 'रास्ता देखें',
    map: 'मैप',
    days: 'दिन',
    asDirected: 'डॉक्टर के निर्देशानुसार',

    dailyAdherence: 'दैनिक नियमितता',
    dosesTakenSuffix: 'खुराक ली गई',
    todaysTimetable: 'आज की समय-सारणी',
    todayEmptyBody:
      'अभी कोई सक्रिय दवा सूची नहीं है। अपनी दैनिक समय-सारणी बनाने के लिए पर्चा स्कैन करें।',
    scanPrescription: 'पर्चा स्कैन करें',
    noDosesScheduledFor: 'कोई खुराक निर्धारित नहीं:',
    doseSingular: 'खुराक',
    dosePlural: 'खुराकें',
    shareTodaysProgress: 'आज की प्रगति साझा करें',
    morning: 'सुबह',
    afternoon: 'दोपहर',
    evening: 'शाम',
    night: 'रात',

    mealBeforeFood: 'खाने से पहले',
    mealAfterFood: 'खाने के बाद',
    mealEmptyStomach: 'खाली पेट',
    mealWithFood: 'खाने के साथ',
    mealAnytime: 'कभी भी',

    decodePrescription: 'पर्चा पढ़ें',
    captureClearPhotoSub: 'हाथ से लिखे पर्चे की साफ़ फोटो लें',
    retake: 'फिर से लें',
    cameraPreviewReady: 'कैमरा प्रीव्यू तैयार है',
    cameraPermissionBody:
      'सीधे स्कैन करने के लिए कैमरा अनुमति दें, या नीचे गैलरी से फोटो अपलोड करें।',
    enableCamera: 'कैमरा चालू करें',
    capturePhoto: 'फोटो लें',
    captureAnotherPhoto: 'दूसरी फोटो लें',
    uploadFromGallery: 'गैलरी से अपलोड करें',
    analyzingRx: 'लिखावट और सक्रिय सॉल्ट का विश्लेषण हो रहा है...',
    invalidPrescriptionTitle: 'अमान्य पर्चा',
    scanStatusTitle: 'स्कैन स्थिति',
    addedToRoutineTitle: 'रूटीन में जोड़ा गया',
    decodedMedicinesTitle: 'पहचानी गई दवाइयाँ',
    itemsExtracted: 'दवाइयाँ मिलीं',
    durationLabel: 'अवधि',
    janAushadhiMatch: 'जन औषधि मैच',
    genericSaltMatch: 'जेनेरिक सॉल्ट मैच',
    brandLabel: 'ब्रांड',
    genericLabel: 'जेनेरिक',
    viewCompAndShops: 'सॉल्ट और पास की दुकान देखें',
    openTodaysTimetable: 'आज की समय-सारणी खोलें',
    compareGenericsBtn: 'सस्ते जेनेरिक विकल्प देखें',
    safetyNoticeTitle: 'सुरक्षा और सावधानी सूचना',
    clinicalAlertSingular: 'क्लीनिकल चेतावनी',
    clinicalAlertPlural: 'क्लीनिकल चेतावनियाँ',

    genericAlternativesTitle: 'जेनेरिक विकल्प',
    genericAlternativesSub:
      'ब्रांडेड दवाओं के समान सक्रिय सॉल्ट और सरकारी PMBJP जन औषधि दरें',
    searchPlaceholder: 'दवा, सॉल्ट या ब्रांड खोजें...',
    allExamplesToggle: 'सभी 25 जन औषधि उदाहरण',
    scannedMatchesToggle: 'मेरी स्कैन की हुई दवाइयाँ',
    saltMatchedSaverTitle: 'समान-सॉल्ट बचत खोजक',
    saltMatchedSaverBody:
      'महंगे ब्रांड की तुलना समान सॉल्ट वाली किफायती जेनेरिक दवाओं से करने के लिए पर्चा स्कैन करें।',
    totalEstimatedSavings: 'कुल अनुमानित बचत',
    acrossComparableMeds: 'दवाओं में तुलनात्मक बचत',
    myScannedRxMatches: 'मेरी स्कैन की गई दवाइयाँ',
    activeChemicalSalt: 'सक्रिय रासायनिक सॉल्ट',
    prescribedBrand: 'निर्धारित ब्रांड',
    janAushadhiGenericCol: 'जन औषधि / जेनेरिक',
    genericEquivalentCol: 'जेनेरिक विकल्प',
    saltMatch100: '100% समान सॉल्ट',
    matchLabel: 'मैच',
    janAushadhiWebsiteLink: 'जन औषधि वेबसाइट लिंक',
    verifyWithGemini: 'Gemini से लिंक जांचें',
    verifyingWithGemini: 'Gemini जांच रहा है...',
    pmbjpCatalogTitle: 'PMBJP जन औषधि संदर्भ सूची',
    pmbjpCatalogSub:
      '25 सरकारी जन औषधि जेनेरिक दवाइयाँ, सक्रिय सॉल्ट और ब्रांडेड कीमतों की तुलना।',
    typicalBrands: 'प्रमुख ब्रांड',
    janAushadhiRate: 'जन औषधि दर',

    nearestShopHeader: 'नज़दीकी मेडिकल स्टोर लोकेटर',
    closestPharmacyHeading: 'सबसे पास की फार्मेसी और जन औषधि केंद्र',
    nearLabel: 'नज़दीकी क्षेत्र',
    requestingLocation: 'आपकी लोकेशन अनुमति मांगी जा रही है…',
    searchingShops: 'Gemini AI और GPS से पास की दुकानें खोजी जा रही हैं…',
    locationPromptBody:
      'दूरी और दिशा के साथ पास का मेडिकल स्टोर और जन औषधि केंद्र खोजने के लिए लोकेशन की अनुमति दें।',
    useLocationBtn: 'मेरी लोकेशन से पास की दुकान खोजें',
    retryLocationBtn: 'फिर से लोकेशन जांचें',
    nearestMedShopBadge: 'सबसे पास मेडिकल स्टोर',
    nearestJanAushadhiMedShopBadge: 'सबसे पास जन औषधि स्टोर',
    openDirectionsBtn: 'मैप पर रास्ता खोलें',
    nearestJanAushadhiKendraLabel: 'नज़दीकी जन औषधि केंद्र',
    allNearbyMedShopsMaps: 'पास के सभी मेडिकल स्टोर',
    janAushadhiStoresMaps: 'जन औषधि केंद्र (मैप)',
    poweredByGeminiGps: 'Gemini AI + GPS सत्यापित',

    savedPrescriptionsTitle: 'सहेजे गए पर्चे',
    signOut: 'लॉग आउट',
    cloudSynced: 'क्लाउड फ़ायरस्टोर सिंक',
    localStorageReady: 'डिवाइस स्टोरेज तैयार',
    initializingStorage: 'स्टोरेज शुरू हो रहा है...',
    prescriptionArchiveTitle: 'पर्चा संग्रह',
    zeroPrescriptionsBody:
      '0 पर्चे सहेजे गए हैं। स्कैन किए गए पर्चे यहाँ क्रम से दिखेंगे।',
    medicineSingular: 'दवा',
    medicinePlural: 'दवाइयाँ',
    appLanguageHeading: 'ऐप और आवाज़ भाषा',
    appLanguageSub: 'पूरे ऐप की भाषा और बोलने वाले निर्देश बदलता है।',
    doseAlarmTestTitle: 'खुराक अलार्म और वाइब्रेशन टेस्ट',
    doseAlarmTestBody:
      'दवा लेने के समय बजने वाले असली अलार्म साउंड, वाइब्रेशन और अलर्ट को तुरंत टेस्ट करें।',
    testAlarmBuzzBtn: 'अलार्म बज़ टेस्ट करें',
    clearAllDataBtn: 'सारा सहेजा डेटा हटाएँ',
    clearAllConfirmBtn: 'सारा डेटा हटाने के लिए फिर टैप करें',
    diagnosisSummaryTitle: 'निदान सारांश',
    prescribedMedicinesTitle: 'निर्धारित दवाइयाँ',

    exactCompositionTitle: 'सटीक रासायनिक संरचना',
    verifiedSaltBadge: '100% समान सक्रिय सॉल्ट — WHO-GMP प्रमाणित',
    saltCompositionBadge: 'सॉल्ट संरचना',
    therapeuticUseTitle: 'चिकित्सीय उपयोग',
    dosageSafetyNoteTitle: 'खुराक और सुरक्षा नोट',
    priceComparisonTitle: 'मूल्य तुलना',
    brandedMrpLabel: 'ब्रांडेड मूल्य',
    janAushadhiPriceLabel: 'जन औषधि मूल्य',
    whereToBuyTitle: 'समान सॉल्ट की दवा कहाँ खरीदें',
    noLongerTaking: 'अब यह दवा नहीं ले रहे हैं?',
    stopRemoveMedicine: 'दवा रोकें और हटाएँ',
    tapAgainConfirmRemoval: 'हटाने के लिए फिर टैप करें',
    locateOfficialPmbjpPortal: 'आधिकारिक PMBJP केंद्र खोजें',
    buyApollo: 'Apollo Pharmacy पर खोजें',
    buyTata1mg: 'Tata 1mg पर खोजें',

    doseAlarmActiveLabel: 'दवा लेने का अलार्म',
    testAlarmTitle: 'MediMind टेस्ट डोज़ अलार्म',
    testAlarmSubtitle:
      'असली अलार्म ध्वनि और वाइब्रेशन चालू है। दवा के तय समय पर भी ठीक यही अलार्म बजेगा।',
    intakeTimeTitle: 'दवा लेने का समय हो गया है',
    markTakenStopBuzz: 'दवा ले ली — अलार्म बंद करें',
    dismissAlarm: 'अलार्म बंद करें',
  },
};

export function translateTimeOfDay(
  period: TimeOfDay,
  language: VoiceLanguage
): string {
  const s = TRANSLATIONS[language];
  switch (period) {
    case 'Morning':
      return s.morning;
    case 'Afternoon':
      return s.afternoon;
    case 'Evening':
      return s.evening;
    case 'Night':
      return s.night;
  }
}

export function translateMealTiming(
  timing: MealTiming,
  language: VoiceLanguage
): string {
  const s = TRANSLATIONS[language];
  switch (timing) {
    case 'Before Food':
      return s.mealBeforeFood;
    case 'After Food':
      return s.mealAfterFood;
    case 'Empty Stomach':
      return s.mealEmptyStomach;
    case 'With Food':
      return s.mealWithFood;
    case 'Anytime':
      return s.mealAnytime;
  }
}
