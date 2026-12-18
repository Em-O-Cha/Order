// สร้างอัตโนมัติจาก Members.gs ด้วย tools/gas-port/extract.mjs (target shop-order) — ห้ามแก้ไฟล์นี้ตรงๆ
// ให้รันสคริปต์ใหม่แทน — 237 รายการ (162 ฟังก์ชัน)
/* eslint-disable */
export function createGas(env) {
  const { SpreadsheetApp, CacheService, PropertiesService, Utilities, Logger, LockService, Session, Date,
          verifyLineIdToken_, logErrorToSheet_, ensureDebugLogSheet_, logSlowAction_, logRegistrationQueueWait_, notifyBuyerOrderConfirmation_, notifyAdminNewOrder_, checkAndGrantReferralOnFirstPurchase_, checkAndGrantPurchaseReferral_, sendLineMessages_, notifyBuyerPendingSlip_, notifyBuyerOrderCancelled_, DriveApp, scheduleSlipFinalize_, deleteExistingOrderRows_, reverseRedeemedPointsForOrder_, shopStockCheck_, shopStockApply_, shopStockRestore_, shopStockSyncMasterIfDirty_, shopStockIsDeferred_, shopStockDefer_ } = env;

var MEMBERS_SHEET_ID = '15yYmENUcxz5VO1ajhkAgU-seeZ3cMCs43Jm4xlYKvFk';

var MEMBERS_SHEET_NAME = 'Members';

var _sheetCache_ = {};

function ensureMembersSheet_() {
  if (_sheetCache_.members) return _sheetCache_.members;
  var ss = SpreadsheetApp.openById(MEMBERS_SHEET_ID);
  var sheet = ss.getSheetByName(MEMBERS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(MEMBERS_SHEET_NAME);
    sheet.appendRow(['LINE UID', 'ชื่อที่แสดงใน LINE', 'รูปโปรไฟล์', 'เบอร์โทร', 'วันที่สมัคร', 'แต้มสะสม', 'ระดับ Tier', 'ที่อยู่จัดส่งล่าสุด', 'จังหวัดล่าสุด', 'ชื่อ-นามสกุล', 'วันเกิด', 'ยอดซื้อสะสม', 'รหัสสมาชิก', 'แนะนำโดย(LINE UID ผู้แนะนำ)', 'ให้รางวัลแนะนำเพื่อนแล้ว(TRUE/FALSE)', 'บล็อก LINE OA แล้ว(TRUE/FALSE)', 'วันที่เช็ค', 'บล็อกครั้งแรกเมื่อ(ประมาณ)', 'บล็อกเก็บเงินปลายทาง(TRUE/FALSE)', 'เหตุผล/วันที่บล็อกเก็บเงินปลายทาง']);
  } else if (sheet.getLastColumn() < 20) {
    if (sheet.getLastColumn() < 8) sheet.getRange(1, 8).setValue('ที่อยู่จัดส่งล่าสุด');
    if (sheet.getLastColumn() < 9) sheet.getRange(1, 9).setValue('จังหวัดล่าสุด');
    if (sheet.getLastColumn() < 12) sheet.getRange(1, 10, 1, 3).setValues([['ชื่อ-นามสกุล', 'วันเกิด', 'ยอดซื้อสะสม']]);
    if (sheet.getLastColumn() < 13) sheet.getRange(1, 13).setValue('รหัสสมาชิก');
    // ⚡ เพิ่ม (25/8/69) — คอลัมน์ 14-15 สำหรับระบบแนะนำเพื่อน (MGM): เก็บว่าใครแนะนำสมาชิกคนนี้มา (LINE UID
    // ของผู้แนะนำ) และเช็คว่าให้รางวัลแนะนำเพื่อนไปแล้วหรือยัง (กันให้รางวัลซ้ำ ถ้าทริกเกอร์เป็น "ซื้อครั้งแรก")
    if (sheet.getLastColumn() < 14) sheet.getRange(1, 14).setValue('แนะนำโดย(LINE UID ผู้แนะนำ)');
    if (sheet.getLastColumn() < 15) sheet.getRange(1, 15).setValue('ให้รางวัลแนะนำเพื่อนแล้ว(TRUE/FALSE)');
    // ⚡ เพิ่ม — คอลัมน์ 16-18: สถานะบล็อก LINE OA ของลูกค้าคนนี้ (TRUE/FALSE), เวลาที่เช็คล่าสุด, และเวลาที่
    // "เช็คเจอว่าบล็อกครั้งแรก" (ประมาณ ไม่ใช่เวลาที่กดบล็อกจริง เพราะ LINE ไม่มี webhook แจ้งตอนนี้ รู้ได้แค่
    // ช่วงระหว่างเช็คสองรอบล่าสุดเท่านั้น) อัปเดตโดย syncBlockedMembersStatusM_() (เช็คทุกคนพร้อมกัน จาก
    // followers/ids) หรือ markMemberBlockedStatus_() (อัปเดตทันทีทีละคน ตอน sendLineMessages_ ส่งข้อความ
    // แล้วเจอสัญญาณว่าโดนบล็อก) — ถ้าปลดบล็อกแล้วบล็อกใหม่ภายหลัง จะนับเป็นรอบใหม่ (รีเซ็ตเวลาให้)
    if (sheet.getLastColumn() < 16) sheet.getRange(1, 16).setValue('บล็อก LINE OA แล้ว(TRUE/FALSE)');
    if (sheet.getLastColumn() < 17) sheet.getRange(1, 17).setValue('วันที่เช็ค');
    if (sheet.getLastColumn() < 18) sheet.getRange(1, 18).setValue('บล็อกครั้งแรกเมื่อ(ประมาณ)');
    // ⚡ เพิ่ม (19/9/69) — คอลัมน์ 19-20: บล็อกการชำระแบบเก็บเงินปลายทางเป็นรายคน (ใช้กรณีเคยส่งของแล้ว
    // ลูกค้าไม่ชำระเงิน/ตีกลับ) พร้อมเหตุผลและเวลาที่บล็อก — แอดมินเปิด/ปิดเองได้ที่หน้าจัดการสมาชิก และ
    // ระบบจะติ๊กให้เองอัตโนมัติเมื่อกด "ตีกลับ/ไม่ชำระ" ที่ออเดอร์เก็บเงินปลายทาง (ดู markCodReturned)
    if (sheet.getMaxColumns() < 20) sheet.insertColumnsAfter(sheet.getMaxColumns(), 20 - sheet.getMaxColumns());
    if (sheet.getLastColumn() < 19) sheet.getRange(1, 19).setValue('บล็อกเก็บเงินปลายทาง(TRUE/FALSE)');
    if (sheet.getLastColumn() < 20) sheet.getRange(1, 20).setValue('เหตุผล/วันที่บล็อกเก็บเงินปลายทาง');
  }
  _sheetCache_.members = sheet;
  return sheet;
}

var TIER_CONFIG_CACHE_KEY_ = 'tier_config_v1';

function ensureTierConfigSheet_() {
  if (_sheetCache_.tierConfig) return _sheetCache_.tierConfig;
  var ss = SpreadsheetApp.openById(MEMBERS_SHEET_ID);
  var sheet = ss.getSheetByName('Tier_Config');
  if (!sheet) {
    sheet = ss.insertSheet('Tier_Config');
    sheet.appendRow(['Key', 'ชื่อระดับ(ไทย)', 'ชื่อระดับ(อังกฤษ)', 'สีบัตร(HEX)', 'สีตัวอักษร(HEX)', 'ยอดซื้อสะสมขั้นต่ำ(บาท)', 'คะแนนสะสมขั้นต่ำ', 'ตัวคูณแต้ม']);
    sheet.appendRow(['start', 'เอมสตาร์ท', 'Members', '#2e7d32', '#ffffff', 0, 0, 1]);
    sheet.appendRow(['silver', 'เอมแฟน', 'Silver', '#9e9e9e', '#2b2b2b', 1000, 200, 1]);
    sheet.appendRow(['gold', 'เอมเลิฟ', 'Gold', '#c9a227', '#3a2a05', 2000, 500, 1.5]);
    sheet.appendRow(['platinum', 'เอม VIP', 'Platinum', '#8c7853', '#fff8e8', 3000, 700, 2]);
  }
  _sheetCache_.tierConfig = sheet;
  return sheet;
}

function getTierConfig_() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get(TIER_CONFIG_CACHE_KEY_);
  if (cached) return JSON.parse(cached);
  var sheet = ensureTierConfigSheet_();
  var lastRow = sheet.getLastRow();
  var data = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
  // ⚡ แก้ — กันแถวว่าง (เช่น มีการจัดฟอร์แมตเซลล์ค้างไว้ทำให้ getLastRow() นับรวมแถวที่ไม่มีข้อมูลจริง)
  // ไม่ให้กลายเป็นระดับสมาชิกผีที่ไม่มีชื่อ (โชว์เป็น "()" ในช่องเลือกระดับของหน้าแอดมิน)
  var tiers = data.filter(function (row) { return String(row[0] || '').trim() !== ''; }).map(function (row) {
    return {
      key: row[0], name: row[1], nameEn: row[2], color: row[3], textColor: row[4],
      minSpend: parseFloat(row[5]) || 0, minPoints: parseInt(row[6]) || 0, pointMultiplier: parseFloat(row[7]) || 1
    };
  });
  try { cache.put(TIER_CONFIG_CACHE_KEY_, JSON.stringify(tiers), 300); } catch (e) {}
  return tiers;
}

function calcEligibleTier_(lifetimeSpend, points) {
  var tierConfig = getTierConfig_().filter(function(t){ return String(t.key || '').trim() !== ''; });  // 👈 บรรทัดใหม่ที่เพิ่มเข้ามา
  if (!tierConfig.length) tierConfig = getTierConfig_();
  var sorted = tierConfig.slice().sort(function (a, b) { return a.minSpend - b.minSpend; });
  var eligible = sorted[0];
  sorted.forEach(function (t) {
    if (lifetimeSpend >= t.minSpend) eligible = t;
  });
  return eligible;
}

function resolveTierNoDowngrade_(currentTierKeyOrName, lifetimeSpend, points) {
  var sorted = getTierConfig_().slice().sort(function (a, b) { return a.minSpend - b.minSpend; });
  var eligible = calcEligibleTier_(lifetimeSpend, points);
  var currentIndex = sorted.findIndex(function (t) { return t.key === currentTierKeyOrName || t.name === currentTierKeyOrName; });
  var eligibleIndex = sorted.findIndex(function (t) { return t.key === eligible.key; });
  if (currentIndex >= 0 && currentIndex > eligibleIndex) return sorted[currentIndex];
  return eligible;
}

function resolveTierByStoredValue_(storedValue, lifetimeSpendForFallback, lineUidForFallback) {
  var tierConfig = getTierConfig_();
  var v = String(storedValue || '').trim();
  if (v) {
    var byKey = tierConfig.find(function (t) { return t.key === v; });
    if (byKey) return byKey;
    var byName = tierConfig.find(function (t) { return t.name === v; });
    if (byName) return byName;
    var byNameEn = tierConfig.find(function (t) { return t.nameEn && t.nameEn.toLowerCase() === v.toLowerCase(); });
    if (byNameEn) return byNameEn;
    // ⚡ เพิ่ม (1/9/69) — ถ้าหา key/name/nameEn เดิมไม่เจอเลยใน Tier_Config ปัจจุบัน (เช่น มีคนไปแก้ไข
    // Tier_Config โดยไม่ผ่าน updateTierConfig หรือแก้ตรงชีตเอง) ให้บันทึกลง Debug_Log ทันที จะได้รู้ตัวเร็ว
    // ไม่ปล่อยให้ลูกค้าเจอ Tier ผิด/ต่ำกว่าที่ควรแบบเงียบๆ ซ้ำอีก (กันปัญหา "Tier หายตอน Login" แบบถาวร)
    try {
      logErrorToSheet_('resolveTierByStoredValue_:noMatch', 'storedValue="' + v + '" ไม่ตรงกับ key/name/nameEn ใดใน Tier_Config เลย จะหาจากประวัติแลกคะแนน/ยอดซื้อสะสมแทนชั่วคราว (ควรตรวจสอบ Tier_Config ว่ามีการเปลี่ยน key โดยไม่ migrate หรือไม่)');
    } catch (logErr) {}
  }
  // ⚡ แก้ (1/9/69) — เมื่อหา Tier จาก storedValue ตรงๆ ไม่เจอ ห้ามคำนวณจาก "ยอดซื้อสะสมอย่างเดียว" เด็ดขาด
  // เพราะสมาชิกบางคนได้ระดับมาจาก "การแลกคะแนน" (ของรางวัลหมวด tier_upgrade ในชีต Rewards_Catalog เช่น
  // "เอมแฟน/เอมเลิฟ/เอม VIP") ไม่ใช่จากยอดซื้อ ไม่งั้นจะดูเหมือน "Tier ถูกลบ" ทั้งที่จริงๆ คือคำนวณผิดฐาน
  // หลักการหา Tier ที่ถูกต้องจริงเมื่อ match ตรงๆ ไม่ได้ (เรียงตามที่ผู้ดูแลระบบยืนยัน):
  // 1) เช็คประวัติแลกคะแนนใน Points_Log ก่อนว่าเคยแลกของรางวัลหมวด tier_upgrade ไว้ระดับสูงสุดเท่าไหร่ (ถ้ามี)
  // 2) เทียบกับ Tier ที่คำนวณจากยอดซื้อสะสม แล้ว "ใช้ระดับที่สูงกว่าเสมอ" ไม่ว่าจะมาจากทางไหน
  var tierFromSpend_ = calcEligibleTier_(parseFloat(lifetimeSpendForFallback) || 0, 0);
  var tierFromRedemption_ = lineUidForFallback ? findHighestTierUpgradeRedeemed_(lineUidForFallback, tierConfig) : null;
  if (tierFromRedemption_ && tierFromRedemption_.minSpend > tierFromSpend_.minSpend) {
    return tierFromRedemption_;
  }
  return tierFromSpend_;
}

function findHighestTierUpgradeRedeemed_(lineUid, tierConfig) {
  try {
    var rewardSheet = ensureRewardsCatalogSheet_();
    var rLastRow = rewardSheet.getLastRow();
    if (rLastRow <= 1) return null;
    var rewardRows = rewardSheet.getRange(2, 1, rLastRow - 1, 10).getValues();
    var tierUpgradeTargetKeyByRewardName_ = {};
    rewardRows.forEach(function (r) {
      if (String(r[1]) === 'tier_upgrade') {
        tierUpgradeTargetKeyByRewardName_[String(r[0]).trim()] = String(r[3] || '').trim();
      }
    });
    if (!Object.keys(tierUpgradeTargetKeyByRewardName_).length) return null;

    var logSheet = ensurePointsLogSheet_();
    var lastRow = logSheet.getLastRow();
    if (lastRow <= 1) return null;
    var logData = logSheet.getRange(2, 1, lastRow - 1, 6).getValues();
    var bestTier_ = null;
    logData.forEach(function (row) {
      if (String(row[1]) !== lineUid) return;
      if (String(row[2]) !== 'redeem') return;
      var desc = String(row[3] || '');
      var m = desc.match(/แลก "([^"]+)"/);
      if (!m) return;
      var targetKey = tierUpgradeTargetKeyByRewardName_[m[1]];
      if (!targetKey) return;
      var t = tierConfig.find(function (tc) { return tc.key === targetKey; });
      if (!t) return;
      if (!bestTier_ || t.minSpend > bestTier_.minSpend) bestTier_ = t;
    });
    return bestTier_;
  } catch (e) {
    Logger.log('findHighestTierUpgradeRedeemed_ error: ' + e.toString());
    return null;
  }
}

var POINTS_REDEEM_DEFAULT_TIERS_ = [
  { min: 100, max: 15 }, { min: 300, max: 45 }, { min: 500, max: 75 }, { min: 1000, max: 150 },
  { min: 2000, max: 300 }, { min: 3000, max: 450 }, { min: 5000, max: 750 }
];

function normalizePointsTiers_(list) {
  return (Array.isArray(list) ? list : []).map(function (t) {
    return { min: Math.max(0, parseFloat(t && t.min) || 0), max: Math.max(0, parseInt(t && t.max, 10) || 0) };
  }).filter(function (t) { return t.min > 0 || t.max > 0; })
    .sort(function (a, b) { return a.min - b.min; }).slice(0, 20);
}

function pointsTierCap_(cfg, amount) {
  var tiers = (cfg && cfg.tiers) || [];
  if (!tiers.length) return null;
  var cap = 0;
  tiers.forEach(function (t) { if ((amount || 0) >= t.min) cap = t.max; });
  return cap;
}

function getPointsRedeemConfig_() {
  var fallback = { enabled: false, pointsPerBaht: 1, minRedeem: 0, maxRedeemPerOrder: 0, tiers: POINTS_REDEEM_DEFAULT_TIERS_.slice() };
  try {
    var raw = PropertiesService.getScriptProperties().getProperty('POINTS_REDEEM_CONFIG');
    if (!raw) return fallback;
    var cfg = JSON.parse(raw);
    var rate = parseFloat(cfg.pointsPerBaht);
    return {
      enabled: !!cfg.enabled,
      pointsPerBaht: rate > 0 ? rate : 1,
      minRedeem: parseInt(cfg.minRedeem) || 0,
      maxRedeemPerOrder: parseInt(cfg.maxRedeemPerOrder) || 0,
      tiers: cfg.tiers === undefined ? POINTS_REDEEM_DEFAULT_TIERS_.slice() : normalizePointsTiers_(cfg.tiers)
    };
  } catch (e) {
    return fallback;
  }
}

function calcPointsRedeemDiscount_(pointsToRedeem, memberPoints, maxPayable, tierBase) {
  var cfg = getPointsRedeemConfig_();
  var requested = parseInt(pointsToRedeem) || 0;
  if (requested <= 0) return { discount: 0, pointsUsed: 0, error: '' };
  if (!cfg.enabled) return { discount: 0, pointsUsed: 0, error: 'ระบบแลกคะแนนเป็นส่วนลดเงินสดยังไม่เปิดใช้งาน' };
  if (cfg.minRedeem > 0 && requested < cfg.minRedeem) return { discount: 0, pointsUsed: 0, error: 'ต้องแลกอย่างน้อย ' + cfg.minRedeem + ' คะแนน' };
  if (requested > memberPoints) return { discount: 0, pointsUsed: 0, error: 'ไม่สามารถใช้คะแนนได้: คุณมีคะแนนคงเหลือ ' + (parseInt(memberPoints) || 0) + ' คะแนน' };
  if (cfg.maxRedeemPerOrder > 0 && requested > cfg.maxRedeemPerOrder) requested = cfg.maxRedeemPerOrder;
  var tierCap = tierBase === undefined ? null : pointsTierCap_(cfg, tierBase);
  if (tierCap === 0) return { discount: 0, pointsUsed: 0, error: 'ยอดซื้อขั้นต่ำ ' + cfg.tiers[0].min.toLocaleString() + ' บาท (ไม่รวมค่าส่ง) ถึงจะใช้คะแนนได้' };
  if (tierCap !== null && requested > tierCap) requested = tierCap;   // ใช้ได้เท่าเพดานของยอดนี้ (หน้าร้านบอกเพดานไว้แล้ว)
  var discount = requested / cfg.pointsPerBaht;
  if (discount > maxPayable) {
    requested = Math.min(memberPoints, Math.ceil(maxPayable * cfg.pointsPerBaht));
    discount = requested / cfg.pointsPerBaht;
    if (discount > maxPayable) discount = maxPayable;
  }
  return { discount: discount, pointsUsed: requested, error: '' };
}

var COD_PAYMENT_LABEL_ = 'เก็บเงินปลายทาง';

var COD_SLIP_PLACEHOLDER_ = 'เก็บเงินปลายทาง (ไม่มีสลิป)';

var COD_STATUS_PENDING_ = 'รอเก็บเงิน';

var COD_STATUS_COL_ = 33;

var COD_PAID_DATE_COL_ = 34;

var REVENUE_TOTAL_COLS_ = 34;

var COD_REMARK_PENDING_ = 'รอเก็บเงินปลายทาง - LINE Shop';

var COD_MEMBER_BLOCK_COL_ = 19;

var COD_MEMBER_BLOCK_REASON_COL_ = 20;

function isCodPaymentLabel_(label) { return String(label || '').indexOf('เก็บเงินปลายทาง') !== -1; }

function isTrueCell_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }

var COD_CONFIG_PROP_ = 'COD_CONFIG_V1';

var COD_CONFIG_CACHE_KEY_ = 'cod_config_v1';

var COD_CONFIG_DEFAULT_NOTE_ = 'ชำระเงินกับพนักงานส่งของตอนได้รับสินค้า';

function normalizeCodConfig_(src) {
  src = src || {};
  return {
    enabled: src.enabled === true || String(src.enabled) === 'true',
    minAmount: Math.max(0, parseFloat(src.minAmount) || 0),
    maxAmount: Math.max(0, parseFloat(src.maxAmount) || 0),   // 0 = ไม่จำกัดเพดาน
    fee: Math.max(0, parseFloat(src.fee) || 0),               // 0 = ไม่เก็บค่าธรรมเนียม
    feeType: src.feeType === 'percent' ? 'percent' : 'fixed',
    note: String(src.note || COD_CONFIG_DEFAULT_NOTE_),
    allowedTierKeys: Array.isArray(src.allowedTierKeys) ? src.allowedTierKeys.filter(Boolean).map(String) : []
  };
}

var BULK_AD_ = 'Bulk Buyers';

var BULK_AUTO_PROP_ = 'BULK_AUTO_CASES';

function getBulkAutoCases_() {
  try {
    var v = PropertiesService.getScriptProperties().getProperty(BULK_AUTO_PROP_);
    if (v === null || v === '') return 5;
    var n = parseFloat(v);
    return isFinite(n) && n >= 0 ? n : 5;
  } catch (e) { return 5; }
}

function shopAdForOrder_(adminExtra, stockCheck) {
  if (adminExtra) return adminExtra.bulk ? BULK_AD_ : 'LINE Shop';
  var min = getBulkAutoCases_(), cases = (stockCheck && stockCheck.cases) || 0;
  return min > 0 && cases >= min - 1e-9 ? BULK_AD_ : 'LINE Shop';
}

function getCodConfig_() {
  try {
    var cache = CacheService.getScriptCache();
    var cached = cache.get(COD_CONFIG_CACHE_KEY_);
    if (cached) return JSON.parse(cached);
    var raw = PropertiesService.getScriptProperties().getProperty(COD_CONFIG_PROP_);
    var cfg = normalizeCodConfig_(raw ? JSON.parse(raw) : {});
    try { cache.put(COD_CONFIG_CACHE_KEY_, JSON.stringify(cfg), 300); } catch (e) {}
    return cfg;
  } catch (e) {
    return normalizeCodConfig_({});
  }
}

function calcCodFee_(amountBeforeFee, cfg) {
  cfg = cfg || getCodConfig_();
  if (!cfg.fee) return 0;
  if (cfg.feeType === 'percent') return Math.round((parseFloat(amountBeforeFee) || 0) * cfg.fee / 100);
  return Math.round(cfg.fee);
}

function evaluateCodEligibility_(lineUid, memberTierKey, amountBeforeFee, cfg) {
  cfg = cfg || getCodConfig_();
  if (!cfg.enabled) return { allowed: false, reason: 'ขณะนี้ร้านปิดรับชำระแบบเก็บเงินปลายทาง' };
  var block = getMemberCodBlock_(lineUid);
  if (block.blocked) return { allowed: false, blocked: true, reason: 'บัญชีของคุณถูกระงับการชำระแบบเก็บเงินปลายทาง กรุณาติดต่อทีมงาน' };
  if (cfg.allowedTierKeys.length && memberTierKey && cfg.allowedTierKeys.indexOf(String(memberTierKey)) === -1) {
    return { allowed: false, reason: 'ระดับสมาชิกของคุณยังใช้ชำระแบบเก็บเงินปลายทางไม่ได้' };
  }
  var amount = parseFloat(amountBeforeFee) || 0;
  if (cfg.minAmount && amount < cfg.minAmount) {
    return { allowed: false, reason: 'ยอดสั่งซื้อขั้นต่ำสำหรับเก็บเงินปลายทางคือ ' + Math.round(cfg.minAmount).toLocaleString('th-TH') + ' บาท' };
  }
  if (cfg.maxAmount && amount > cfg.maxAmount) {
    return { allowed: false, reason: 'ยอดสั่งซื้อเกินเพดานเก็บเงินปลายทาง (รับสูงสุด ' + Math.round(cfg.maxAmount).toLocaleString('th-TH') + ' บาท)' };
  }
  return { allowed: true, reason: '' };
}

var CARD_PAYMENT_LABEL_ = 'บัตรเครดิต/เดบิต (LINE Shop)';

var CARD_CONFIG_PROP_ = 'CARD_CONFIG_V1';

var CARD_CONFIG_CACHE_KEY_ = 'card_config_v1';

var CARD_CONFIG_DEFAULT_NOTE_ = 'รองรับบัตร Visa / Mastercard ทุกธนาคาร';

function normalizeCardConfig_(src) {
  src = src || {};
  return {
    enabled: src.enabled === true || String(src.enabled) === 'true',
    minAmount: Math.max(0, parseFloat(src.minAmount) || 0),
    maxAmount: Math.max(0, parseFloat(src.maxAmount) || 0),   // 0 = ไม่จำกัดเพดาน
    fee: Math.max(0, parseFloat(src.fee) || 0),               // 0 = ร้านรับค่าธรรมเนียมเอง
    feeType: src.feeType === 'fixed' ? 'fixed' : 'percent',
    feeFreeFrom: Math.max(0, parseFloat(src.feeFreeFrom) || 0), // ยอดตั้งแต่เท่านี้ขึ้นไปไม่คิดค่าธรรมเนียม (0 = คิดทุกบิล)
    // ⚡ (9/11/69) บิลเล็ก: ยอดที่รูดต่ำกว่า smallUnder บาท บวกเพิ่ม smallFee บาท (ค่าเริ่มต้น ต่ำกว่า 200 บวก 10)
    smallUnder: src.smallUnder === undefined || src.smallUnder === '' ? 200 : Math.max(0, parseFloat(src.smallUnder) || 0),
    smallFee: src.smallFee === undefined || src.smallFee === '' ? 10 : Math.max(0, parseFloat(src.smallFee) || 0),
    note: String(src.note || CARD_CONFIG_DEFAULT_NOTE_),
    // โหมดทดสอบ (คีย์ทดสอบของผู้ให้บริการ ไม่มีเงินจริง): เห็นปุ่ม/จ่ายได้เฉพาะเบอร์ผู้ทดสอบ — ตั้งให้เองตอนบันทึก
    testOnly: src.testOnly === true || String(src.testOnly) === 'true',
    testerPhones: (Array.isArray(src.testerPhones) ? src.testerPhones : String(src.testerPhones || '').split(/[\s,]+/))
      .map(function (x) { return normalizeThaiPhone_(x); }).filter(Boolean)
  };
}

function isCardTesterPhone_(phone, cfg) {
  cfg = cfg || getCardConfig_();
  var p = normalizeThaiPhone_(phone);
  return !!p && cfg.testerPhones.indexOf(p) !== -1;
}

function getCardConfig_() {
  try {
    var cache = CacheService.getScriptCache();
    var cached = cache.get(CARD_CONFIG_CACHE_KEY_);
    if (cached) return JSON.parse(cached);
    var raw = PropertiesService.getScriptProperties().getProperty(CARD_CONFIG_PROP_);
    var cfg = normalizeCardConfig_(raw ? JSON.parse(raw) : {});
    try { cache.put(CARD_CONFIG_CACHE_KEY_, JSON.stringify(cfg), 300); } catch (e) {}
    return cfg;
  } catch (e) {
    return normalizeCardConfig_({});
  }
}

function calcCardFee_(amountBeforeFee, cfg) {
  cfg = cfg || getCardConfig_();
  var amt = parseFloat(amountBeforeFee) || 0;
  if (cfg.feeFreeFrom > 0 && amt >= cfg.feeFreeFrom) return 0; // ยอดถึงเกณฑ์ ฟรีค่าธรรมเนียม
  var fee = !cfg.fee ? 0 : cfg.feeType === 'percent' ? Math.round(amt * cfg.fee / 100) : Math.round(cfg.fee);
  if (cardSmallApplies_(amt, cfg)) fee += Math.round(cfg.smallFee); // ⚡ (9/11/69) บิลเล็ก บวกเพิ่ม
  return fee;
}

function cardSmallApplies_(amt, cfg) {
  cfg = cfg || getCardConfig_();
  return cfg.smallFee > 0 && cfg.smallUnder > 0 && amt > 0 && amt < cfg.smallUnder && !(cfg.feeFreeFrom > 0 && amt >= cfg.feeFreeFrom);
}

function evaluateCardEligibility_(amountBeforeFee, cfg, phone) {
  cfg = cfg || getCardConfig_();
  if (!cfg.enabled) return { allowed: false, reason: 'ขณะนี้ร้านปิดรับชำระด้วยบัตรเครดิต/เดบิต' };
  if (cfg.testOnly && !isCardTesterPhone_(phone, cfg)) return { allowed: false, reason: 'ระบบชำระด้วยบัตรอยู่ระหว่างทดสอบ ยังไม่เปิดให้ใช้งาน' };
  var amount = parseFloat(amountBeforeFee) || 0;
  if (amount <= 0) return { allowed: true, reason: '' };
  if (cfg.minAmount && amount < cfg.minAmount) {
    return { allowed: false, reason: 'ยอดสั่งซื้อขั้นต่ำสำหรับชำระด้วยบัตรคือ ' + Math.round(cfg.minAmount).toLocaleString('th-TH') + ' บาท' };
  }
  if (cfg.maxAmount && amount > cfg.maxAmount) {
    return { allowed: false, reason: 'ยอดสั่งซื้อเกินเพดานชำระด้วยบัตร (รับสูงสุด ' + Math.round(cfg.maxAmount).toLocaleString('th-TH') + ' บาท)' };
  }
  return { allowed: true, reason: '' };
}

var PURCHASE_PURPOSE_PROP_ = 'PURCHASE_PURPOSE_CONFIG_V1';

var PURCHASE_PURPOSE_CACHE_KEY_ = 'purchase_purpose_v1';

var PURCHASE_PURPOSE_COL_ = 37;

var PURCHASE_PURPOSE_HEADER_ = 'ซื้อครั้งนี้สำหรับ';

var PURCHASE_PURPOSE_DEFAULT_OPTIONS_ = ['ทานเองที่บ้าน', 'ทานกับครอบครัว', 'ทานที่ทำงาน', 'พกไปเที่ยว / เดินทาง', 'เป็นของฝาก / ของขวัญ', 'ซื้อไปขายต่อ', 'อื่นๆ'];

function normalizePurchasePurposeConfig_(src) {
  src = src || {};
  var opts = (Array.isArray(src.options) ? src.options : String(src.options || '').split(/\r?\n/))
    .map(function (x) { return String(x || '').trim().substring(0, 60); })
    .filter(function (x, i, a) { return x && a.indexOf(x) === i; })
    .slice(0, 20);
  return {
    enabled: src.enabled === undefined ? true : (src.enabled === true || String(src.enabled) === 'true'),
    required: src.required === undefined ? true : (src.required === true || String(src.required) === 'true'),
    placeholder: String(src.placeholder || 'กรุณาเลือก ซื้อครั้งนี้สำหรับ...').trim().substring(0, 60),
    options: opts.length ? opts : PURCHASE_PURPOSE_DEFAULT_OPTIONS_.slice()
  };
}

function getPurchasePurposeConfig_() {
  try {
    var cache = CacheService.getScriptCache();
    var hit = cache.get(PURCHASE_PURPOSE_CACHE_KEY_);
    if (hit) return JSON.parse(hit);
    var raw = PropertiesService.getScriptProperties().getProperty(PURCHASE_PURPOSE_PROP_);
    var cfg = normalizePurchasePurposeConfig_(raw ? JSON.parse(raw) : {});
    try { cache.put(PURCHASE_PURPOSE_CACHE_KEY_, JSON.stringify(cfg), 300); } catch (e) {}
    return cfg;
  } catch (e) {
    return normalizePurchasePurposeConfig_({});
  }
}

function resolvePurchasePurpose_(value, cfg) {
  cfg = cfg || getPurchasePurposeConfig_();
  if (!cfg.enabled) return { value: '' };
  var v = String(value || '').trim();
  if (!v) return cfg.required ? { error: 'กรุณาเลือก "ซื้อครั้งนี้สำหรับ" ก่อนยืนยันสั่งซื้อ' } : { value: '' };
  // ⚡ (6/12/69) ตัวเลือก "อื่น ๆ" + ระบุเหตุผล -> บันทึกเป็น "อื่นๆ: <เหตุผล>"
  var oth = purchasePurposeOther_(v, cfg);
  if (oth) {
    if (!oth.text) return { error: 'กรุณาระบุเหตุผล "' + oth.opt + '" ก่อนยืนยันสั่งซื้อ' };
    return { value: oth.opt + ': ' + oth.text };
  }
  if (cfg.options.indexOf(v) === -1) return cfg.required ? { error: 'ตัวเลือก "ซื้อครั้งนี้สำหรับ" ไม่ถูกต้อง กรุณาเลือกใหม่' } : { value: '' };
  return { value: v };
}

function purchasePurposeIsOther_(o) { return /^\s*อื่น/.test(String(o || '')); }

function purchasePurposeOther_(v, cfg) {
  v = String(v || '').trim();
  var opts = (cfg && cfg.options) || [];
  for (var i = 0; i < opts.length; i++) {
    var o = opts[i];
    if (!purchasePurposeIsOther_(o)) continue;
    if (v.indexOf(o + ':') === 0) return { opt: o, text: v.substring(o.length + 1).replace(/\s+/g, ' ').trim().substring(0, 100) };
  }
  return null;
}

function writePurchasePurpose_(sheet, row, value) {
  try {
    if (sheet.getMaxColumns() < PURCHASE_PURPOSE_COL_) sheet.insertColumnsAfter(sheet.getMaxColumns(), PURCHASE_PURPOSE_COL_ - sheet.getMaxColumns());
    var head = String(sheet.getRange(1, PURCHASE_PURPOSE_COL_).getValue() || '').trim();
    if (head && head !== PURCHASE_PURPOSE_HEADER_) {
      logErrorToSheet_('writePurchasePurpose_', 'คอลัมน์ AK ของชีต Revenue ถูกใช้ชื่ออื่นอยู่แล้ว ("' + head + '") — ไม่บันทึก "ซื้อครั้งนี้สำหรับ"');
      return;
    }
    if (!head) sheet.getRange(1, PURCHASE_PURPOSE_COL_).setValue(PURCHASE_PURPOSE_HEADER_);
    sheet.getRange(row, PURCHASE_PURPOSE_COL_).setValue(value || '');
  } catch (e) {
    logErrorToSheet_('writePurchasePurpose_', 'แถว ' + row + ' — ' + e);
  }
}

function getMemberCodBlock_(lineUid) {
  var uid = String(lineUid || '').trim();
  if (!uid) return { blocked: false, reason: '' };
  try {
    var found = getMemberRowByUid_(uid, COD_MEMBER_BLOCK_REASON_COL_);
    if (!found) return { blocked: false, reason: '' };
    return {
      blocked: isTrueCell_(found.values[COD_MEMBER_BLOCK_COL_ - 1]),
      reason: String(found.values[COD_MEMBER_BLOCK_REASON_COL_ - 1] || ''),
      rowIndex: found.rowIndex
    };
  } catch (e) {
    Logger.log('getMemberCodBlock_ error: ' + e.toString());
    return { blocked: false, reason: '' };
  }
}

function parsePurchaseReferrerCodeFromRemark_(remark) {
  var m = String(remark || '').match(/🤝 รหัสแนะนำซื้อ:\s*([^\s|]+)/);
  return m ? m[1].trim() : '';
}

var lastLineVerifyError_ = '';

function decodeItemsB64_(b64) {
  try {
    if (!b64) return '[]';
    var bytes = Utilities.base64Decode(b64);
    return Utilities.newBlob(bytes).getDataAsString('UTF-8');
  } catch (e) {
    return '[]';
  }
}

function tokenDiag_(idToken) {
  var dotCount = idToken ? (String(idToken).match(/\./g) || []).length : 0;
  return 'เซิร์ฟเวอร์เห็น idToken ยาว ' + (idToken ? String(idToken).length : 0) + ' ตัวอักษร, มี ' + dotCount + ' จุด';
}

var REVENUE_SHEET_ID_SHOP   = '1SSUCIrTUVe-dDB4pZF73uCG7d-SoZ-k04fM8pln6ZRY';

var REVENUE_SHEET_NAME_SHOP = 'Revenue';

var MASTER_SHEET_ID_SHOP    = '1aZ3wp-9dU1jNoQ-FVpA9uKNNOYJSSEGmL8IjZXU_40w';

var SLIP_FOLDER_ID_SHOP     = '1aQQYvzFyZ79GDFQO352RdBPzdnCb0MnH';

var BAHT_PER_POINT = 30;

function toDirectImageUrl_(url) {
  if (!url) return '';
  var match = url.match(/drive\.google\.com\/file\/d\/([^\/]+)/);
  if (match) return 'https://drive.google.com/thumbnail?id=' + match[1] + '&sz=w600';
  return url;
}

var SHOP_STOCK_LIMIT_PROP_ = 'SHOP_STOCK_LIMIT_ENABLED';

function shopStockLimitEnabled_() {
  return PropertiesService.getScriptProperties().getProperty(SHOP_STOCK_LIMIT_PROP_) === 'true';
}

var SHOP_STOCK_LIMITED_PROP_ = 'SHOP_STOCK_LIMITED_PRODUCTS';

function shopStockLimitedProducts_() {
  var raw = PropertiesService.getScriptProperties().getProperty(SHOP_STOCK_LIMITED_PROP_);
  if (raw == null) return null;
  try {
    var list = JSON.parse(raw || '[]');
    return Array.isArray(list) ? list.map(String) : [];
  } catch (e) { return []; }
}

function shopStockLimitTester_() {
  if (shopStockLimitEnabled_()) return function () { return true; };
  var list = shopStockLimitedProducts_();
  if (list === null) return function (name) { return /\(เจ\)/.test(String(name || '')); };
  var set = {};
  list.forEach(function (n) { set[n.trim()] = true; });
  return function (name) { return !!set[String(name || '').trim()]; };
}

var SHOP_HIDDEN_PRODUCTS_PROP_ = 'SHOP_HIDDEN_PRODUCTS';

function shopHiddenProducts_() {
  try {
    var list = JSON.parse(PropertiesService.getScriptProperties().getProperty(SHOP_HIDDEN_PRODUCTS_PROP_) || '[]');
    return Array.isArray(list) ? list.map(String) : [];
  } catch (e) { return []; }
}

var BULK_TAB_ = 'SKU Bulk';

var BULK_TIERS_ = [5, 10, 20, 30, 50];

var BULK_CONFIG_PROP_ = 'BULK_SHOP_CONFIG_V1';

var BULK_NAME_TAG_ = '(ขายส่ง)';

function bulkConfig_() {
  var c = {};
  try { c = JSON.parse(PropertiesService.getScriptProperties().getProperty(BULK_CONFIG_PROP_) || '{}') || {}; } catch (e) { c = {}; }
  var pts = parseFloat(c.pointsPerCase);
  return {
    pointsPerCase: isFinite(pts) && pts >= 0 ? Math.min(1000, Math.round(pts)) : 5,
    hidden: Array.isArray(c.hidden) ? c.hidden.map(String) : [],
    stock: Array.isArray(c.stock) ? c.stock.map(String) : [],
    // ⚡ (9/11/69) ขั้นต่ำต่อรายการ (ลัง) เช่น น้ำพริกเจ แต่ละรสต้อง 20 ลังขึ้นไป · ไม่มี = ใช้ขั้นต่ำทั้งบิลอย่างเดียว
    min: (c.min && typeof c.min === 'object' && !Array.isArray(c.min)) ? c.min : {}
  };
}

function bulkTierIndex_(cases) {
  for (var i = BULK_TIERS_.length - 1; i >= 0; i--) if (cases >= BULK_TIERS_[i]) return i;
  return -1;
}

function bulkTierLabel_(i) {
  if (i < 0) return '';
  return BULK_TIERS_[i] + (i + 1 < BULK_TIERS_.length ? '–' + (BULK_TIERS_[i + 1] - 1) : '+') + ' ลัง';
}

function bulkProductsFor_(retailCats) {
  var cfg = bulkConfig_(), hidden = {}, stockSet = {};
  cfg.hidden.forEach(function (k) { hidden[k] = true; });
  cfg.stock.forEach(function (k) { stockSet[k] = true; });
  var sheet = SpreadsheetApp.openById(MASTER_SHEET_ID_SHOP).getSheetByName(BULK_TAB_);
  if (!sheet || sheet.getLastRow() < 2) return null;
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 9).getValues();
  var seen = {};
  rows.forEach(function (r) { var k = String(r[0] || '').trim() + '|' + String(r[1] || '').trim(); seen[k] = (seen[k] || 0) + 1; });
  var items = [];
  rows.forEach(function (r) {
    var name = String(r[0] || '').trim(), pack = String(r[1] || '').trim();
    if (!name || !pack) return;
    var tiers = [2, 3, 4, 5, 6].map(function (c) { return parseFloat(String(r[c]).replace(/,/g, '')) || 0; });
    if (!tiers.some(function (t) { return t > 0; })) return;
    for (var i = 0; i < tiers.length; i++) if (!(tiers[i] > 0)) tiers[i] = tiers[i - 1] || tiers.filter(function (t) { return t > 0; })[0];
    var um = pack.match(/(\d+)\s*(ซอง|ถ้วย|กระปุก|ใบ|แพ็ค|แพค|ชิ้น)/);
    var units = um ? Math.max(1, Number(um[1])) : 1, unitWord = um ? um[2] : 'ชิ้น';
    var weight = parseFloat(String(r[8]).replace(/,/g, '')) || 0;
    // ขนาด (เช่น พริกผัด 120 / 230 กรัม): จากช่องบรรจุ หรือคำนวณจากน้ำหนักต่อลัง ÷ จำนวน เมื่อชื่อ+บรรจุซ้ำกัน
    var gm = pack.match(/(\d+)\s*กรัม/), size = gm ? gm[1] + ' กรัม' : '';
    // ⚡ (9/11/69) ขนาดเขียนท้ายชื่อสินค้า เช่น "พริกผัดน้ำมันรำข้าว 120 กรัม" → ชื่อ "พริกผัดน้ำมันรำข้าว" + ขนาด 120 กรัม
    //   (ใช้หาราคาปลีกของขนาดนั้นมาเทียบ · คีย์รายการยังเหมือนเดิม: ชื่อ + ขนาด + บรรจุ)
    var nm_ = !size && name.match(/^(.*\S)\s+(\d+)\s*กรัม$/);
    if (nm_) { name = nm_[1]; size = nm_[2] + ' กรัม'; }
    if (!size && seen[name + '|' + pack] > 1 && weight > 0) size = Math.round(weight / units) + ' กรัม';
    var packClean = pack.replace(/\s*\(ยกลัง\)\s*/g, ' ').replace(/\s*\d+\s*กรัม/, '').replace(/\s+/g, ' ').trim();
    var key = name + (size ? ' ' + size : '') + ' ' + packClean + ' ' + BULK_NAME_TAG_;
    var retail = 0;
    (retailCats || []).forEach(function (cat) {
      if (retail || String(cat.name).trim() !== name) return;
      cat.variants.forEach(function (v) {
        if (retail) return;
        var vu_ = String(v.label).match(/(\d+)\s*(ซอง|ถ้วย|กระปุก|ใบ|แพ็ค|แพค|ชิ้น)/);
        if (!size && /ยกลัง/.test(v.label) && vu_ && Number(vu_[1]) === units) retail = v.price;
        else if (size && v.label.indexOf(size) !== -1) retail = v.price * units;
      });
    });
    // ⚡ (9/11/69) ขายปลีกไม่มีขนาดยกลัง (เช่น เจบางรสมีแค่ 6 ซอง): เทียบจากแพ็คใหญ่สุดของขายปลีก ราคาต่อซอง × จำนวนในลัง
    if (!retail && !size) (retailCats || []).forEach(function (cat) {
      if (String(cat.name).trim() !== name) return;
      var best = null;
      cat.variants.forEach(function (v) {
        var vu_ = String(v.label).match(/(\d+)\s*(ซอง|ถ้วย|กระปุก|ใบ|แพ็ค|แพค|ชิ้น)/);
        if (vu_ && Number(vu_[1]) > 0 && Number(v.price) > 0 && (!best || Number(vu_[1]) > best.u)) best = { u: Number(vu_[1]), p: Number(v.price) };
      });
      if (best) retail = Math.round(best.p / best.u * units);
    });
    var item = { key: key, name: name, size: size, pack: units + ' ' + unitWord + (size ? ' · ' + size : ''), units: units, unitWord: unitWord,
      tiers: tiers, image: toDirectImageUrl_(String(r[7] || '').trim()), weightG: weight, retail: retail };
    if (hidden[key]) item.hidden = true;
    if (stockSet[key]) item.stock = true;
    var minQ_ = Math.floor(Number(cfg.min[key]) || 0);
    if (minQ_ > 1) item.minQty = minQ_;
    items.push(item);
  });
  // ⚡ (9/11/69) ไม่มีราคาปลีกเลย (เช่น รสที่ขายเฉพาะขายส่ง): ใช้ราคาปลีกต่อซองของสินค้าที่ราคาส่ง/บรรจุเหมือนกันทุกขั้น
  items.forEach(function (it) {
    if (it.retail || it.size) return;
    var twin = items.filter(function (o) {
      return o !== it && o.retail > 0 && !o.size && o.unitWord === it.unitWord && o.units > 0 && o.tiers.join() === it.tiers.join();
    })[0];
    if (twin) it.retail = Math.round(twin.retail / twin.units * it.units);
  });
  return { items: items, tiers: BULK_TIERS_, min: BULK_TIERS_[0], pointsPerCase: cfg.pointsPerCase };
}

function bulkOrderPlan_(itemsJson, bulk, opts) {
  opts = opts || {};
  var input = [];
  try { input = JSON.parse(itemsJson || '[]') || []; } catch (e) { return { error: 'ข้อมูลตะกร้าไม่ถูกต้อง' }; }
  if (!bulk || !bulk.items) return { error: 'ยังไม่เปิดขายส่ง' };
  if (input.some(function (it) { return !it || !it.bulk; })) return { error: 'สินค้าขายส่งกับขายปลีกต้องแยกสั่งคนละออเดอร์' };
  var byKey = {};
  bulk.items.forEach(function (it) { byKey[it.key] = it; });
  var lines = [], cases = 0;
  for (var i = 0; i < input.length; i++) {
    var b = byKey[String(input[i].name)], qty = Math.floor(parseFloat(input[i].qty) || 0);
    if (!b || b.hidden) return { error: 'ไม่พบสินค้าขายส่ง: ' + input[i].name + ' (กรุณาโหลดหน้าใหม่)' };
    if (qty <= 0) continue;
    if (b.minQty && qty < b.minQty && !opts.admin) return { error: b.name + (b.size ? ' ' + b.size : '') + ' สั่งขั้นต่ำ ' + b.minQty + ' ลัง (ตอนนี้ ' + qty + ' ลัง)' };
    lines.push({ b: b, qty: qty });
    cases += qty;
  }
  if (cases < bulk.min && !opts.admin) return { error: 'ขายส่งสั่งขั้นต่ำ ' + bulk.min + ' ลัง (ตอนนี้ ' + cases + ' ลัง)' };
  if (!cases) return { error: 'กรุณาเพิ่มสินค้าขายส่ง' };
  var idx = bulkTierIndex_(cases), subtotal = 0, weight = 0, stockItems = [];
  var items = lines.map(function (l) {
    var price = l.b.tiers[Math.max(0, idx)];
    var op_ = opts.prices && opts.prices.hasOwnProperty(l.b.key) ? parseFloat(opts.prices[l.b.key]) : NaN;
    if (isFinite(op_) && op_ >= 0) price = op_;   // ⚡ (9/11/69) แอดมินแก้ราคาต่อลังเอง
    subtotal += price * l.qty; weight += l.b.weightG * l.qty;
    if (l.b.stock) stockItems.push({ name: l.b.name + (l.b.size ? ' ' + l.b.size : '') + ' (' + l.b.units + ' ' + l.b.unitWord + ')', qty: l.qty });
    return { name: l.b.key, qty: l.qty, price: price };
  });
  var points = Math.round(cases * bulk.pointsPerCase);
  return { items: items, cases: cases, tierIdx: idx, subtotal: subtotal, weight: weight, points: points, stockJson: JSON.stringify(stockItems),
    token: '📦 ขายส่งยกลัง: ' + cases + ' ลัง ราคาขั้น ' + (bulkTierLabel_(idx) || 'ต่ำกว่า ' + BULK_TIERS_[0] + ' ลัง') + (opts.admin && opts.prices && Object.keys(opts.prices).length ? ' (แอดมินกำหนดราคา)' : '') + ' (+' + points + ' คะแนน)' };
}

function promoKeywords_(restriction) {
  return String(restriction || '').split(',').map(function (k) { return k.trim(); }).filter(Boolean);
}

function promoIsBulk_(restriction) { return String(restriction || '').indexOf(BULK_NAME_TAG_) !== -1; }

function promoIsRetail_(restriction) {
  var ks = promoKeywords_(restriction);
  return !ks.length || ks.some(function (k) { return k.indexOf(BULK_NAME_TAG_) === -1; });
}

function cartIsBulk_(items) {
  return (items || []).some(function (it) { return it && (it.bulk || String(it.name || '').indexOf(BULK_NAME_TAG_) !== -1); });
}

function promoFitsCart_(restriction, items) { return cartIsBulk_(items) ? promoIsBulk_(restriction) : promoIsRetail_(restriction); }

function promoRestrictionText_(restriction, sep) {
  return promoKeywords_(restriction).map(function (k) { return k === BULK_NAME_TAG_ ? 'สินค้าขายส่งยกลังทุกรายการ' : k; }).join(sep || ', ');
}

var SHOP_MAX_QTY_HEADER_ = 'จำกัดต่อออเดอร์';

var SHOP_MAX_CASE_DEFAULT_ = 4;

function shopMaxQtyMessage_(max, label) {
  var unit = /ยกลัง/.test(String(label || '')) ? 'ลัง' : 'ชิ้น';
  return 'ขออภัยท่านกดเกินจำนวนที่กำหนด สามารถเพิ่มได้ไม่เกิน ' + max + ' ' + unit;
}

var SHOP_PRODUCTS_CACHE_KEY_ = 'shop_products_v3';

function getShopProducts() {
  try {
    var cache = CacheService.getScriptCache();
    var cached = cache.get(SHOP_PRODUCTS_CACHE_KEY_);
    if (cached) return JSON.parse(cached);

    var ss = SpreadsheetApp.openById(MASTER_SHEET_ID_SHOP);
    var sheet = ss.getSheetByName('SKU');
    if (!sheet) return { success: false, error: 'ไม่พบชีต SKU ใน Master Data' };
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) return { success: true, categories: [] };
    var data = sheet.getRange(2, 1, lastRow - 1, 13).getValues();
    // ⚡ (9/11/69) คอลัมน์ "จำกัดต่อออเดอร์" (หาจากหัวตาราง ไม่มี = ใช้ค่าเริ่มต้น)
    var maxCol_ = [];
    try {
      var hdr_ = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h || '').trim(); });
      var mi_ = hdr_.indexOf(SHOP_MAX_QTY_HEADER_);
      if (mi_ !== -1) maxCol_ = sheet.getRange(2, mi_ + 1, lastRow - 1, 1).getValues();
    } catch (mxErr) { maxCol_ = []; }
    var stockLimited_ = shopStockLimitTester_();
    var hidden_ = {};
    shopHiddenProducts_().forEach(function (n) { hidden_[n] = true; });
    var preCfg_ = getPreorderConfig_(); // ⚡ (5/11/69) สินค้า Pre-order มัดจำ

    var categoryMap = {};
    var order = [];
    data.forEach(function (row, rowIdx_) {
      var category = row[7] ? String(row[7]).trim() : '';
      var variantLabel = row[8] ? String(row[8]).trim() : '';
      if (!category || !variantLabel) return;

      var price = parseFloat(row[9]) || 0;
      var image = toDirectImageUrl_(row[10] ? String(row[10]).trim() : '');
      var weightG = parseFloat(row[11]) || 0;
      var skuName = category + ' ' + variantLabel;

      if (!categoryMap[category]) {
        categoryMap[category] = { name: category, image: image, variants: [] };
        order.push(category);
      }
      if (image && !categoryMap[category].image) categoryMap[category].image = image;
      // คอลัมน์ M เช่น "ขายได้ 20 ชุด (มี 121 ซอง)" / "ขายได้ 39 กระปุก" -> stock { left ชุดที่สั่งได้, units หน่วยย่อยทั้งหมด
      // ของสินค้านั้น (ทุกขนาดใช้ก้อนเดียวกัน), per หน่วยย่อยต่อชุด } · ว่าง/ไม่พบในระบบสต๊อก = ไม่จำกัด (ไม่มี stock)
      var stockText_ = String(row[12] || '');
      var leftM_ = stockText_.match(/ขายได้\s*(\d+)/);
      var variant_ = { skuName: skuName, label: variantLabel, price: price, weightG: weightG };
      var maxQ_ = parseInt(maxCol_[rowIdx_] && maxCol_[rowIdx_][0], 10);
      if (maxQ_ > 0) variant_.maxQty = maxQ_;
      else if (/ยกลัง/.test(variantLabel)) variant_.maxQty = SHOP_MAX_CASE_DEFAULT_;
      if (leftM_ && stockLimited_(category)) {
        var packM_ = variantLabel.match(/(\d+)\s*(ซอง|ถ้วย|กระปุก|ใบ|แพ็ค|แพค|ชิ้น)/);
        var per_ = packM_ ? Math.max(1, Number(packM_[1])) : 1;
        var unitsM_ = stockText_.match(/มี\s*(\d+)/);
        var unitWordM_ = stockText_.match(/ขายได้\s*\d+\s*([^\s(]+)/);
        variant_.stock = { left: Number(leftM_[1]), units: unitsM_ ? Number(unitsM_[1]) : Number(leftM_[1]) * per_, per: per_,
                           unit: unitWordM_ ? unitWordM_[1] : 'ชิ้น' };
      }
      if (hidden_[skuName] || hidden_[category]) variant_.hidden = true;
      if (preorderMatch_(preCfg_, skuName)) variant_.preorder = true;
      categoryMap[category].variants.push(variant_);
    });

    var categories = order.map(function (key) { return categoryMap[key]; });
    categories.forEach(function (c) {
      if (hidden_[c.name] || c.variants.every(function (v) { return v.hidden; })) c.hidden = true;
    });
    var result = { success: true, categories: categories };
    if (preCfg_.enabled) result.preorder = { depositPct: preCfg_.depositPct, shipText: preCfg_.shipText, leadDays: preCfg_.leadDays };
    try { var bulk_ = bulkProductsFor_(categories); if (bulk_) result.bulk = bulk_; } catch (bkErr) { Logger.log('bulkProductsFor_: ' + bkErr); }
    try { cache.put(SHOP_PRODUCTS_CACHE_KEY_, JSON.stringify(result), 180); } catch (e) {}
    return result;
  } catch (e) {
    return { success: false, error: e.toString() };
  }
}

function generateShopRevenueId_(sheet) {
  var today = new Date();
  var buddhist = today.getFullYear() + 543;
  var yy = String(buddhist).slice(-2);
  var mm = String(today.getMonth() + 1); if (mm.length < 2) mm = '0' + mm;
  var prefix = 'REV' + yy + mm;
  // สำคัญ: ต้องอิงจากข้อมูลจริงในชีต Revenue ทุกครั้ง ห้ามใช้ cache เพียงอย่างเดียว
  // เพราะออเดอร์ไม่ได้เข้ามาทางช่องทางนี้ทางเดียว ยังมีระบบอื่น (เช่น Revenue Spunky Online)
  // ที่เขียนแถวใหม่ลงชีตเดียวกันนี้ด้วย (อยู่ภายใต้ ScriptLock ของ createShopOrder อยู่แล้ว)
  // ⚡ แก้ (8/10/69) — อ่านเลขที่ทั้งคอลัมน์ A แล้วหาเลขสูงสุดของเดือนนี้ (แบบเดียวกับ Revenue Spunky Online)
  // เดิมดูแค่ "เลขที่ของแถวล่างสุด" แต่ออเดอร์ที่ลูกค้ากดแก้ไขจะถูกย้ายไปต่อท้ายชีตโดยใช้เลขเดิม
  // ถ้าแถวล่างสุดเป็นออเดอร์เก่าที่เพิ่งแก้ (เช่น REV6910016 ต่อจาก REV6910048) ออเดอร์ใหม่จะได้ REV6910017
  // ซึ่งซ้ำกับบิลที่มีอยู่แล้ว — อ่านคอลัมน์เดียวรอบเดียวยังเร็วอยู่
  var lastRow = sheet.getLastRow();
  var maxNum = 0;
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 1).getValues().forEach(function (r) {
      var id = String(r[0] || '');
      if (id.indexOf(prefix) !== 0) return;
      var n = parseInt(id.slice(prefix.length), 10) || 0;
      if (n > maxNum) maxNum = n;
    });
  }
  var seq = maxNum + 1;
  var seqStr = seq < 10 ? '00' + seq : seq < 100 ? '0' + seq : String(seq);
  return prefix + seqStr;
}

function findOrderRowSpan_(sheet, orderId) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  var start = -1;
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(orderId)) { start = i; break; }
  }
  if (start === -1) return null;
  var count = 1;
  while (start + count < ids.length && !ids[start + count][0]) count++;
  return { start: start + 2, count: count };
}

function getOrderFinalAmount_(sheet, orderId) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 0;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(orderId)) {
      return parseFloat(sheet.getRange(i + 2, 9).getValue()) || 0;
    }
  }
  return 0;
}

function deleteExistingOrderPointsLog_(lineUid, orderId) {
  try {
    var sheet = ensurePointsLogSheet_();
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return 0;
    var data = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
    var tag = '[' + orderId + ']';
    var rowsToDelete = [];
    var totalOldPoints = 0;
    data.forEach(function (row, idx) {
      if (String(row[1]) !== lineUid) return;
      if (String(row[3] || '').indexOf(tag) === -1) return;
      rowsToDelete.push(idx + 2);
      totalOldPoints += parseFloat(row[4]) || 0;
    });
    rowsToDelete.sort(function (a, b) { return b - a; });
    rowsToDelete.forEach(function (r) { sheet.deleteRow(r); });
    return totalOldPoints;
  } catch (e) {
    Logger.log('deleteExistingOrderPointsLog_ error: ' + e.toString());
    return 0;
  }
}

function ensurePointsPromosSheet_() {
  if (_sheetCache_.pointsPromos) return _sheetCache_.pointsPromos;
  var ss = SpreadsheetApp.openById(MEMBERS_SHEET_ID);
  var sheet = ss.getSheetByName('Points_Promos');
  if (!sheet) {
    sheet = ss.insertSheet('Points_Promos');
    sheet.appendRow([
      'ชื่อโปร', 'ประเภท(multiplier/repeat)', 'เปิดใช้งาน(TRUE/FALSE)', 'วันเริ่ม', 'วันหมดอายุ',
      'ตัวคูณแต้ม(เฉพาะ multiplier)', 'ยอดซื้อขั้นต่ำ(เฉพาะ multiplier — เลือกอย่างใดอย่างหนึ่งกับสินค้าเฉพาะ)',
      'เฉพาะสินค้า(ใช้ได้ทั้ง 2 ประเภท)', 'แต้มโบนัส(เฉพาะ repeat)',
      'ประเภทส่วนลดโบนัส(percent/fixed — เฉพาะ repeat)', 'มูลค่าส่วนลดโบนัส(เฉพาะ repeat)', 'วันที่สร้าง',
      'ข้อความหัวการ์ด(กำหนดเอง — เว้นว่าง=ให้ระบบสร้างให้อัตโนมัติ)'
    ]);
  } else if (sheet.getLastColumn() < 13) {
    sheet.getRange(1, 13).setValue('ข้อความหัวการ์ด(กำหนดเอง — เว้นว่าง=ให้ระบบสร้างให้อัตโนมัติ)');
  }
  _sheetCache_.pointsPromos = sheet;
  return sheet;
}

var POINTS_PROMOS_RAW_CACHE_KEY_ = 'points_promos_raw_v1';

function getCachedPointsPromosRawData_() {
  try {
    var cached = CacheService.getScriptCache().get(POINTS_PROMOS_RAW_CACHE_KEY_);
    if (cached) return JSON.parse(cached);
  } catch (e) {}
  var sheet = ensurePointsPromosSheet_();
  var lastRow = sheet.getLastRow();
  var data = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, 13).getValues() : [];
  try {
    CacheService.getScriptCache().put(POINTS_PROMOS_RAW_CACHE_KEY_, JSON.stringify(data), 15);
  } catch (e) {
    // ชีตใหญ่เกิน 100KB ต่อ cache key ก็แค่ข้าม cache ไปเฉยๆ ไม่กระทบความถูกต้องของข้อมูลเลย
  }
  return data;
}

function getActivePointsMultiplier_(items, subtotal, now) {
  try {
    var data = getCachedPointsPromosRawData_();
    if (!data.length) return { multiplier: 1, name: null, productPromos: [] };
    now = now || new Date();
    var best = { multiplier: 1, name: null, productPromos: [] };
    var productRows = [];
    data.forEach(function (row) {
      if (row[1] !== 'multiplier') return;
      var active = row[2] === true || String(row[2]).toUpperCase() === 'TRUE';
      if (!active) return;
      var startDateVal = row[3], expiryDateVal = row[4];
      if (startDateVal && new Date(startDateVal) > now) return;
      if (expiryDateVal && isExpired_(expiryDateVal, now)) return;
      var minPurchase = parseFloat(row[6]) || 0;
      var restriction = String(row[7] || '').trim();
      var mult = parseFloat(row[5]) || 1;
      if (restriction) {
        if (mult > 1) productRows.push({ name: row[0], multiplier: mult, restriction: restriction });
        return;
      } else if (minPurchase > 0) {
        if ((subtotal || 0) < minPurchase) return;
      }
      if (mult > best.multiplier) { best.multiplier = mult; best.name = row[0]; }
    });
    if (productRows.length) {
      var byPromo = {};
      (items || []).forEach(function (it) {
        var amount = (parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0);
        if (amount <= 0) return;
        var top = null;
        productRows.forEach(function (p, i) {
          if (computeEligibleInfo_([it], p.restriction).qty <= 0) return;
          if (!top || p.multiplier > productRows[top.i].multiplier) top = { i: i };
        });
        if (top) byPromo[top.i] = (byPromo[top.i] || 0) + amount;
      });
      Object.keys(byPromo).forEach(function (i) {
        var p = productRows[i];
        best.productPromos.push({ name: p.name, multiplier: p.multiplier, amount: byPromo[i] });
      });
      best.productPromos.sort(function (a, b) { return b.multiplier - a.multiplier; });
    }
    return best;
  } catch (e) {
    return { multiplier: 1, name: null, productPromos: [] };
  }
}

function calcShopOrderPoints_(baseAmount, multiplierInfo, tierMultiplier, repeatConfig) {
  baseAmount = Math.max(0, parseFloat(baseAmount) || 0);
  multiplierInfo = multiplierInfo || {};
  var billMult = multiplierInfo.multiplier || 1;
  var points = Math.floor(baseAmount / BAHT_PER_POINT) * billMult;
  var amountLeft = baseAmount;
  (multiplierInfo.productPromos || []).forEach(function (p) {
    var amount = Math.min(p.amount || 0, amountLeft);
    amountLeft -= amount;
    if (p.multiplier > billMult) points += Math.floor(amount / BAHT_PER_POINT) * (p.multiplier - billMult);
  });
  var repeatMult = repeatConfig ? (repeatConfig.multiplier || 1) : 1;
  return Math.floor(points * (tierMultiplier || 1) * repeatMult) + (repeatConfig ? (repeatConfig.bonusPoints || 0) : 0);
}

function pointsBaseAmount_(billTotal, deliveryAndCodFee) {
  return Math.max(0, (parseFloat(billTotal) || 0) - (parseFloat(deliveryAndCodFee) || 0));
}

function pointsMultiplierNoteParts_(info) {
  var parts = [];
  if (!info) return parts;
  if (info.multiplier > 1) parts.push('คูณแต้ม x' + info.multiplier + ' (' + info.name + ')');
  (info.productPromos || []).forEach(function (p) {
    if (p.multiplier > (info.multiplier || 1)) parts.push('คูณแต้ม x' + p.multiplier + ' เฉพาะสินค้าโปร (' + p.name + ')');
  });
  return parts;
}

function getActiveRepeatBonusConfig_(items, subtotal, now) {
  try {
    var data = getCachedPointsPromosRawData_();
    if (!data.length) return null;
    now = now || new Date();
    for (var i = 0; i < data.length; i++) {
      var row = data[i];
      if (row[1] !== 'repeat') continue;
      var active = row[2] === true || String(row[2]).toUpperCase() === 'TRUE';
      if (!active) continue;
      var startDateVal = row[3], expiryDateVal = row[4];
      if (startDateVal && new Date(startDateVal) > now) continue;
      if (expiryDateVal && isExpired_(expiryDateVal, now)) continue;
      var minPurchase = parseFloat(row[6]) || 0;
      if (minPurchase > 0 && (subtotal || 0) < minPurchase) continue;
      var restriction = String(row[7] || '').trim();
      if (restriction) {
        var eligible = computeEligibleInfo_(items || [], restriction);
        if (eligible.qty <= 0) continue;
      }
      return {
        name: row[0], bonusPoints: parseInt(row[8]) || 0,
        discountType: row[9] || '', discountValue: parseFloat(row[10]) || 0,
        minPurchase: minPurchase, multiplier: parseFloat(row[5]) || 1
      };
    }
    return null;
  } catch (e) {
    return null;
  }
}

var REVENUE_PHONE_COL_ = 15;

var MERGED_READ_MAX_CELLS_ = 60000;

var MERGED_READ_GAP_CELLS_ = 20000;

function readRowsMerged_(sheet, rowNumbers, numCols) {
  var results = [];
  var k = 0;
  while (k < rowNumbers.length) {
    var start = rowNumbers[k], end = start, j = k + 1;
    while (j < rowNumbers.length
        && (rowNumbers[j] - end - 1) * numCols <= MERGED_READ_GAP_CELLS_
        && (rowNumbers[j] - start + 1) * numCols <= MERGED_READ_MAX_CELLS_) {
      end = rowNumbers[j]; j++;
    }
    var wanted = {};
    for (var w = k; w < j; w++) wanted[rowNumbers[w]] = true;
    var chunk = sheet.getRange(start, 1, end - start + 1, numCols).getValues();
    for (var i = 0; i < chunk.length; i++) {
      if (wanted[start + i]) results.push({ rowIndex: start + i, values: chunk[i] });
    }
    k = j;
  }
  return results;
}

function getKeyRowIndexCached_(sheet, keyCol, key, cacheKeyPrefix, ttlSeconds, normalizer) {
  if (!key) return [];
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  var cache = CacheService.getScriptCache();
  var cacheKey = cacheKeyPrefix + String(key).substring(0, 40);
  var cached = null;
  try {
    var raw = cache.get(cacheKey);
    if (raw) cached = JSON.parse(raw);
  } catch (e) {}

  if (cached && cached.upTo >= 1 && cached.upTo <= lastRow) {
    if (cached.upTo === lastRow) return cached.rows;
    var addl = sheet.getRange(cached.upTo + 1, keyCol, lastRow - cached.upTo, 1).getValues();
    var rows = cached.rows.slice();
    for (var i = 0; i < addl.length; i++) {
      if (normalizer(addl[i][0]) === key) rows.push(cached.upTo + 1 + i);
    }
    try { cache.put(cacheKey, JSON.stringify({ upTo: lastRow, rows: rows }), ttlSeconds); } catch (e) {}
    return rows;
  }

  var col = sheet.getRange(2, keyCol, lastRow - 1, 1).getValues();
  var found = [];
  for (var j = 0; j < col.length; j++) {
    if (normalizer(col[j][0]) === key) found.push(j + 2);
  }
  try { cache.put(cacheKey, JSON.stringify({ upTo: lastRow, rows: found }), ttlSeconds); } catch (e) {}
  return found;
}

function normalizeDigits_(v) { return String(v || '').replace(/[^0-9]/g, ''); }

function normalizeAsString_(v) { return String(v || ''); }

function ensureRevenueSheet_() {
  if (_sheetCache_.revenueShop) return _sheetCache_.revenueShop;
  _sheetCache_.revenueShop = SpreadsheetApp.openById(REVENUE_SHEET_ID_SHOP).getSheetByName(REVENUE_SHEET_NAME_SHOP);
  return _sheetCache_.revenueShop;
}

var _revenueCodColsReady_ = false;

function ensureRevenueCodColumns_(sheet) {
  if (_revenueCodColsReady_) return;
  try {
    if (sheet.getMaxColumns() < COD_PAID_DATE_COL_) {
      sheet.insertColumnsAfter(sheet.getMaxColumns(), COD_PAID_DATE_COL_ - sheet.getMaxColumns());
    }
    var headers = sheet.getRange(1, 1, 1, COD_PAID_DATE_COL_).getValues()[0];
    var statusHeader_ = String(headers[COD_STATUS_COL_ - 1] || '').trim();
    var paidHeader_ = String(headers[COD_PAID_DATE_COL_ - 1] || '').trim();
    if (!statusHeader_) sheet.getRange(1, COD_STATUS_COL_).setValue('สถานะเก็บเงินปลายทาง');
    if (!paidHeader_) sheet.getRange(1, COD_PAID_DATE_COL_).setValue('วันที่ได้รับเงินปลายทาง');
    // กันกรณีมีคนไปแทรก/เพิ่มคอลัมน์อื่นมาอยู่ตำแหน่ง AG/AH ทีหลัง — ระบบเก็บเงินปลายทางยึดตำแหน่งคอลัมน์นี้
    // ตายตัว ถ้าชื่อไม่ตรงแปลว่ากำลังจะเขียนทับข้อมูลของระบบอื่น ต้องรู้ทันทีไม่ใช่ปล่อยให้พังเงียบๆ
    if ((statusHeader_ && statusHeader_ !== 'สถานะเก็บเงินปลายทาง') || (paidHeader_ && paidHeader_ !== 'วันที่ได้รับเงินปลายทาง')) {
      logErrorToSheet_('ensureRevenueCodColumns_', 'คอลัมน์ AG/AH ของชีต Revenue ถูกใช้ชื่ออื่นอยู่แล้ว ("' + statusHeader_ + '" / "' + paidHeader_ + '") — ระบบเก็บเงินปลายทางจะเขียนทับคอลัมน์นี้ กรุณาย้ายข้อมูลเดิมไปคอลัมน์อื่นก่อน');
    }
    _revenueCodColsReady_ = true;
  } catch (e) {
    Logger.log('ensureRevenueCodColumns_ error: ' + e.toString());
  }
}

var REVENUE_PHONE_ROWS_CACHE_TTL_ = 600;

function getRevenueRowNumbersForPhone_(phoneClean) {
  return getKeyRowIndexCached_(ensureRevenueSheet_(), REVENUE_PHONE_COL_, phoneClean, 'revrows_', REVENUE_PHONE_ROWS_CACHE_TTL_, normalizeDigits_);
}

var REVENUE_MONTH_START_ROW_PROP_ = 'revenue_month_start_row';

var REVENUE_MONTH_START_KEY_PROP_ = 'revenue_month_start_key';

function getRevenueMonthStartRow_(sheet, lastRow, monthKey) {
  var props = PropertiesService.getScriptProperties();
  var storedKey = props.getProperty(REVENUE_MONTH_START_KEY_PROP_);
  var storedRow = parseInt(props.getProperty(REVENUE_MONTH_START_ROW_PROP_), 10) || 0;

  if (storedKey === monthKey && storedRow >= 2 && storedRow <= lastRow) {
    return storedRow; // เดือนเดียวกับที่เคยหาไว้ — จุดเริ่มต้นไม่มีวันขยับ ใช้ค่าเดิมได้เลยไม่ต้องอ่านชีตซ้ำ
  }

  // เดือนเปลี่ยนไปแล้ว (หรือยังไม่เคยหาเลย) — เริ่มไล่หาต่อจากแถวเริ่มต้นเดือนก่อน (ถ้ามี) แทนที่จะไล่จากบนสุด
  var searchStart = (storedRow >= 2 && storedRow <= lastRow) ? storedRow : 2;
  var dates = sheet.getRange(searchStart, 23, lastRow - searchStart + 1, 1).getValues();
  var foundRow = null;
  for (var i = 0; i < dates.length; i++) {
    var d = dates[i][0];
    if (d && Utilities.formatDate(new Date(d), 'GMT+7', 'yyyy-MM') === monthKey) { foundRow = searchStart + i; break; }
  }
  if (!foundRow) return lastRow + 1; // ยังไม่มีออเดอร์เดือนนี้เลย — ยังไม่บันทึกค่าไว้ถาวร รอมีออเดอร์แรกค่อยหาใหม่

  props.setProperty(REVENUE_MONTH_START_ROW_PROP_, String(foundRow));
  props.setProperty(REVENUE_MONTH_START_KEY_PROP_, monthKey);
  return foundRow;
}

function getRevenueRowsForPhoneRecentWindow_(phone, monthKey) {
  var phoneClean = String(phone || '').replace(/[^0-9]/g, '');
  if (!phoneClean) return [];
  var sheet = ensureRevenueSheet_();
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  var monthStartRow = getRevenueMonthStartRow_(sheet, lastRow, monthKey);
  if (monthStartRow > lastRow) return []; // ยังไม่มีออเดอร์เดือนนี้เลย
  var phoneCol = sheet.getRange(monthStartRow, REVENUE_PHONE_COL_, lastRow - monthStartRow + 1, 1).getValues();
  var rowNumbers = [];
  for (var i = 0; i < phoneCol.length; i++) {
    var clean = String(phoneCol[i][0] || '').replace(/[^0-9]/g, '');
    if (clean && clean === phoneClean) rowNumbers.push(monthStartRow + i);
  }
  if (!rowNumbers.length) return [];
  return readRowsMerged_(sheet, rowNumbers, 24);
}

function countPriorOrdersThisMonth_(phone, excludeOrderId) {
  try {
    var phoneClean = String(phone || '').replace(/[^0-9]/g, '');
    if (!phoneClean) return 0;
    var now = new Date();
    var monthKey = Utilities.formatDate(now, 'GMT+7', 'yyyy-MM');
    var rows = getRevenueRowsForPhoneRecentWindow_(phone, monthKey);
    if (!rows.length) return 0;
    var seenIds = {};
    rows.forEach(function (entry) {
      var row = entry.values;
      if (!row[0]) return;
      var revenueId = String(row[0]);
      if (excludeOrderId && revenueId === String(excludeOrderId)) return;
      var orderDate = row[22] ? new Date(row[22]) : (row[1] ? new Date(row[1]) : null);
      if (!orderDate) return;
      if (Utilities.formatDate(orderDate, 'GMT+7', 'yyyy-MM') !== monthKey) return;
      seenIds[revenueId] = true;
    });
    return Object.keys(seenIds).length;
  } catch (e) {
    return 0;
  }
}

function ensureCouponsSheet_() {
  if (_sheetCache_.coupons) return _sheetCache_.coupons;
  var ss = SpreadsheetApp.openById(MEMBERS_SHEET_ID);
  var sheet = ss.getSheetByName('Coupons');
  if (!sheet) {
    sheet = ss.insertSheet('Coupons');
    sheet.appendRow(['โค้ด', 'ประเภท(percent/fixed/bogo/ship_percent/ship_fixed)', 'มูลค่า', 'ยอดซื้อขั้นต่ำ', 'ใช้ได้สูงสุด(ครั้ง)', 'ใช้ไปแล้ว', 'วันหมดอายุ', 'เปิดใช้งาน(TRUE/FALSE)', 'ใช้อัตโนมัติทุกคน(TRUE/FALSE)', 'เฉพาะสินค้า/สินค้าที่ต้องซื้อ(bogo)', 'วันเริ่มต้น(เว้นว่าง=เริ่มทันที)', 'สินค้าที่แถม(เฉพาะ bogo)', 'จำนวนที่แถมต่อรอบ(เฉพาะ bogo)', 'จำกัดเฉพาะระดับสมาชิก(key คั่นด้วยจุลภาค — เว้นว่าง=ทุกระดับ)', 'ส่วนลดของแถม(%)(เฉพาะ bogo — เว้นว่าง=100% ฟรี)', 'ข้อความหัวการ์ด(กำหนดเอง — เว้นว่าง=ให้ระบบสร้างให้อัตโนมัติ)']);
  } else if (sheet.getLastColumn() < 16) {
    if (sheet.getLastColumn() < 10) {
      sheet.getRange(1, 9, 1, 2).setValues([['ใช้อัตโนมัติทุกคน(TRUE/FALSE)', 'เฉพาะสินค้า/สินค้าที่ต้องซื้อ(bogo)']]);
    }
    if (sheet.getLastColumn() < 11) sheet.getRange(1, 11).setValue('วันเริ่มต้น(เว้นว่าง=เริ่มทันที)');
    if (sheet.getLastColumn() < 13) sheet.getRange(1, 12, 1, 2).setValues([['สินค้าที่แถม(เฉพาะ bogo)', 'จำนวนที่แถมต่อรอบ(เฉพาะ bogo)']]);
    if (sheet.getLastColumn() < 14) sheet.getRange(1, 14).setValue('จำกัดเฉพาะระดับสมาชิก(key คั่นด้วยจุลภาค — เว้นว่าง=ทุกระดับ)');
    if (sheet.getLastColumn() < 15) sheet.getRange(1, 15).setValue('ส่วนลดของแถม(%)(เฉพาะ bogo — เว้นว่าง=100% ฟรี)');
    sheet.getRange(1, 16).setValue('ข้อความหัวการ์ด(กำหนดเอง — เว้นว่าง=ให้ระบบสร้างให้อัตโนมัติ)');
  }
  _sheetCache_.coupons = sheet;
  return sheet;
}

function ensurePrivilegesSheet_() {
  if (_sheetCache_.privileges) return _sheetCache_.privileges;
  var ss = SpreadsheetApp.openById(MEMBERS_SHEET_ID);
  var sheet = ss.getSheetByName('Member_Privileges');
  if (!sheet) {
    sheet = ss.insertSheet('Member_Privileges');
    sheet.appendRow(['LINE UID', 'ชื่อสิทธิ์', 'ประเภท(percent/fixed/bogo/ship_percent/ship_fixed)', 'มูลค่า', 'วันหมดอายุ', 'ให้โดย', 'วันที่ให้', 'เปิดใช้งาน(TRUE/FALSE)', 'แจ้งเตือนแล้ว(TRUE/FALSE)', 'วันที่เริ่มใช้ได้(เว้นว่าง=ใช้ได้ทันที)', 'สินค้าที่ต้องซื้อ(เฉพาะ bogo)', 'สินค้าที่แถม(เฉพาะ bogo)', 'จำนวนที่แถมต่อรอบ(เฉพาะ bogo)', 'ยอดซื้อขั้นต่ำ(เว้นว่าง=ไม่กำหนด)', 'ส่วนลดของแถม(%)(เฉพาะ bogo — เว้นว่าง=100% ฟรี)']);
  } else if (sheet.getLastColumn() < 17) {
    if (sheet.getLastColumn() < 9) sheet.getRange(1, 9).setValue('แจ้งเตือนแล้ว(TRUE/FALSE)');
    if (sheet.getLastColumn() < 10) sheet.getRange(1, 10).setValue('วันที่เริ่มใช้ได้(เว้นว่าง=ใช้ได้ทันที)');
    if (sheet.getLastColumn() < 13) sheet.getRange(1, 11, 1, 3).setValues([['สินค้าที่ต้องซื้อ(เฉพาะ bogo)', 'สินค้าที่แถม(เฉพาะ bogo)', 'จำนวนที่แถมต่อรอบ(เฉพาะ bogo)']]);
    if (sheet.getLastColumn() < 14) sheet.getRange(1, 14).setValue('ยอดซื้อขั้นต่ำ(เว้นว่าง=ไม่กำหนด)');
    if (sheet.getLastColumn() < 15) sheet.getRange(1, 15).setValue('ส่วนลดของแถม(%)(เฉพาะ bogo — เว้นว่าง=100% ฟรี)');
    // คอลัมน์ 16 (P) มีข้อมูลจริงอยู่แล้วในชีต ("ประกาศโปรใหม่แล้ว(TRUE/FALSE)") — ไม่แตะคอลัมน์นี้
    // เด็ดขาด ใช้คอลัมน์ 17 (Q) ซึ่งว่างจริงแทน
    if (sheet.getLastColumn() < 17) sheet.getRange(1, 17).setValue('ใช้สิทธิ์เมื่อ');
  }
  _sheetCache_.privileges = sheet;
  return sheet;
}

function ensurePointRewardsSheet_() {
  if (_sheetCache_.pointRewards) return _sheetCache_.pointRewards;
  var ss = SpreadsheetApp.openById(MEMBERS_SHEET_ID);
  var sheet = ss.getSheetByName('Point_Rewards');
  if (!sheet) {
    sheet = ss.insertSheet('Point_Rewards');
    sheet.appendRow(['คะแนนที่ต้องการ', 'ชื่อสิทธิ์ที่จะได้', 'ประเภท(percent/fixed)', 'มูลค่า', 'สิทธิ์หมดอายุใน(วัน, ว่าง=ไม่หมดอายุ)', 'เปิดใช้งาน(TRUE/FALSE)']);
  }
  _sheetCache_.pointRewards = sheet;
  return sheet;
}

function ensurePointsLogSheet_() {
  if (_sheetCache_.pointsLog) return _sheetCache_.pointsLog;
  var ss = SpreadsheetApp.openById(MEMBERS_SHEET_ID);
  var sheet = ss.getSheetByName('Points_Log');
  if (!sheet) {
    sheet = ss.insertSheet('Points_Log');
    sheet.appendRow(['วันเวลา', 'LINE UID', 'ประเภท(earn/redeem/adjust_add/adjust_sub)', 'รายการ', 'คะแนนเปลี่ยนแปลง(+/-)', 'คะแนนคงเหลือหลังรายการ']);
  }
  _sheetCache_.pointsLog = sheet;
  return sheet;
}

function logPointsTransaction_(lineUid, type, description, delta, balanceAfter) {
  try {
    ensurePointsLogSheet_().appendRow([new Date(), lineUid, type, description, delta, balanceAfter]);
  } catch (e) {
    Logger.log('logPointsTransaction_ error: ' + e.toString());
  }
}

function addPointsAndCheckRewards_(lineUid, pointsToAdd, spendAmount, memberRowIndex, currentPoints, currentLifetimeSpend, currentTierName, orderId, promoNote) {
  try {
    if (!lineUid) return;
    if (!memberRowIndex || memberRowIndex < 2) return;
    var memberSheet = ensureMembersSheet_();
    var newTotalPoints = (parseInt(currentPoints) || 0) + (pointsToAdd > 0 ? pointsToAdd : 0);
    var newLifetimeSpend = (parseFloat(currentLifetimeSpend) || 0) + (parseFloat(spendAmount) || 0);

    memberSheet.getRange(memberRowIndex, 6).setValue(newTotalPoints);
    memberSheet.getRange(memberRowIndex, 12).setValue(newLifetimeSpend);

    if (pointsToAdd > 0) {
      var orderTag = orderId ? ('[' + orderId + '] ') : '';
      logPointsTransaction_(lineUid, 'earn', orderTag + 'ได้รับจากการสั่งซื้อ (ยอด ' + Math.round(spendAmount) + ' บาท)' + (promoNote ? ' ' + promoNote : ''), pointsToAdd, newTotalPoints);
    }

    var newTier = resolveTierNoDowngrade_(currentTierName, newLifetimeSpend, newTotalPoints);
    if (newTier.key !== currentTierName && newTier.name !== currentTierName) {
      memberSheet.getRange(memberRowIndex, 7).setValue(newTier.key);
    }

    if (pointsToAdd <= 0) return;

    var rewardSheet = ensurePointRewardsSheet_();
    var rLastRow = rewardSheet.getLastRow();
    if (rLastRow <= 1) return;
    var rData = rewardSheet.getRange(2, 1, rLastRow - 1, 6).getValues();

    var privilegeSheet = ensurePrivilegesSheet_();
    var pLastRow = privilegeSheet.getLastRow();
    var existingPrivileges = pLastRow > 1 ? privilegeSheet.getRange(2, 1, pLastRow - 1, 2).getValues() : [];

    rData.forEach(function (row) {
      var threshold = parseInt(row[0]) || 0;
      var rewardName = String(row[1] || '').trim();
      if (!threshold || !rewardName) return;
      var active = row[5] === true || String(row[5]).toUpperCase() === 'TRUE';
      if (!active) return;
      if (newTotalPoints < threshold) return;

      var alreadyGranted = existingPrivileges.some(function (p) {
        return String(p[0]) === lineUid && String(p[1]) === rewardName;
      });
      if (alreadyGranted) return;

      var expiryDays = parseInt(row[4]) || 0;
      var expiry = expiryFromDays_(new Date(), expiryDays);
      privilegeSheet.appendRow([lineUid, rewardName, row[2], row[3], expiry, 'ระบบแต้มสะสมอัตโนมัติ', new Date(), true, false]);
    });
  } catch (e) {
    Logger.log('addPointsAndCheckRewards_ error: ' + e.toString());
  }
}

var SHIP_COD_NOTE_ = 'เก็บปลายทาง (ลูกค้าชำระค่าส่งเองตอนรับสินค้า)';

function parsePendingPointsReservation_(remark) {
  var match = String(remark || '').match(/🎯 คะแนนรอหัก:\s*(\d+)\s*คะแนน\s*\(-฿([\d.]+)\)/);
  return match ? { points: parseInt(match[1], 10) || 0, discount: parseFloat(match[2]) || 0 } : { points: 0, discount: 0 };
}

var PENDING_POINTS_RECENT_WINDOW_ = 1500;

var PENDING_POINTS_OLDER_ROWS_MAX_ = 12;

function pendingReservationFromRevenueRow_(row, excludeOrderId) {
  var orderId = String(row[0] || '');
  if (!orderId || (excludeOrderId && orderId === String(excludeOrderId))) return 0;
  if (String(row[2] || '') === CANCELLED_ORDER_MARK_) return 0; // ยกเลิกแล้ว ไม่ได้จองคะแนนไว้
  // ⚡ แก้ (19/9/69) — เดิมถือว่า "คอลัมน์ K (สลิป) มีค่า = ตัดคะแนนไปแล้ว" ซึ่งใช้กับออเดอร์เก็บเงินปลายทาง
  // ไม่ได้ เพราะออเดอร์แบบนั้นใส่ข้อความกำกับไว้ในคอลัมน์ K ตั้งแต่ตอนสั่งซื้อ (ไม่มีสลิปให้แนบ) แต่คะแนนยัง
  // ไม่ถูกตัดจริงจนกว่าแอดมินจะยืนยันว่าเก็บเงินได้ — ถ้านับผิดตรงนี้ ลูกค้าจะเอาคะแนนก้อนเดิมไปใช้ซ้ำกับ
  // ออเดอร์ใหม่ได้ระหว่างรอเก็บเงิน แล้วตอนยืนยันรับเงินจะตัดคะแนนไม่พอ (ตอนเก็บเงินได้จริง ข้อความ
  // "คะแนนรอหัก" จะถูกเปลี่ยนเป็น "หักคะแนนแล้ว" ซึ่งทำให้ฟังก์ชันนี้คืน 0 ได้เองอยู่แล้ว)
  if (row[10] && !isCodPaymentLabel_(row[9])) return 0; // แนบสลิปแล้ว = ตัดคะแนนไปแล้ว
  return parsePendingPointsReservation_(row[19]).points;
}

var PENDING_POINTS_CACHE_TTL_ = 60;

function pendingPointsCacheKey_(phoneClean, excludeOrderId) {
  return 'pendpts_' + phoneClean + '_' + String(excludeOrderId || '');
}

function invalidatePendingPointsCache_(phone) {
  var phoneClean = String(phone || '').replace(/[^0-9]/g, '');
  if (!phoneClean) return;
  try { CacheService.getScriptCache().remove(pendingPointsCacheKey_(phoneClean, '')); } catch (e) {}
}

function getPendingPointsReservedForPhone_(phone, excludeOrderId, allowCache) {
  try {
    var phoneClean = String(phone || '').replace(/[^0-9]/g, '');
    if (!phoneClean) return 0;
    var cacheKey_ = pendingPointsCacheKey_(phoneClean, excludeOrderId);
    if (allowCache) {
      try {
        var hit_ = CacheService.getScriptCache().get(cacheKey_);
        if (hit_ !== null && hit_ !== undefined) return parseInt(hit_, 10) || 0;
      } catch (e) {}
    }
    var sheet = ensureRevenueSheet_();
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return 0;

    var windowStart = Math.max(2, lastRow - PENDING_POINTS_RECENT_WINDOW_ + 1);
    var data = sheet.getRange(windowStart, 1, lastRow - windowStart + 1, 20).getValues();
    var total = 0;
    for (var i = 0; i < data.length; i++) {
      if (String(data[i][REVENUE_PHONE_COL_ - 1] || '').replace(/[^0-9]/g, '') !== phoneClean) continue;
      total += pendingReservationFromRevenueRow_(data[i], excludeOrderId);
    }

    if (windowStart > 2) {
      var olderRows = getRevenueRowNumbersForPhone_(phoneClean).filter(function (r) { return r < windowStart; });
      if (olderRows.length > PENDING_POINTS_OLDER_ROWS_MAX_) {
        olderRows = olderRows.slice(olderRows.length - PENDING_POINTS_OLDER_ROWS_MAX_);
      }
      if (olderRows.length) {
        var olderData = readRowsMerged_(sheet, olderRows, 20);
        for (var j = 0; j < olderData.length; j++) {
          total += pendingReservationFromRevenueRow_(olderData[j].values, excludeOrderId);
        }
      }
    }
    try { CacheService.getScriptCache().put(cacheKey_, String(total), PENDING_POINTS_CACHE_TTL_); } catch (e) {}
    return total;
  } catch (e) {
    Logger.log('getPendingPointsReservedForPhone_ error: ' + e.toString());
    return 0;
  }
}

var PRIVILEGE_ROWS_CACHE_TTL_ = 600;

function getPrivilegeRowsForLineUid_(lineUid) {
  if (!lineUid) return [];
  var sheet = ensurePrivilegesSheet_();
  var rowNumbers = getKeyRowIndexCached_(sheet, 1, String(lineUid), 'privrows_', PRIVILEGE_ROWS_CACHE_TTL_, normalizeAsString_);
  if (!rowNumbers.length) return [];
  // อ่านกว้างพอให้ถึงคอลัมน์ "ใช้ร่วมกับคูปองได้" (ถ้ามี) ด้วย
  return readRowsMerged_(sheet, rowNumbers, Math.max(15, privilegeStackableCol_(), privilegeDetailCol_()));
}

var PRIVILEGE_STACKABLE_HEADER_ = 'ใช้ร่วมกับคูปอง/ส่วนลดอื่นได้(TRUE/FALSE)';

var privilegeStackableColCache_ = null;

function privilegeStackableCol_(create) {
  if (privilegeStackableColCache_ !== null && (privilegeStackableColCache_ > 0 || !create)) return privilegeStackableColCache_;
  var sheet = ensurePrivilegesSheet_();
  var width = Math.max(sheet.getLastColumn(), 15);
  var header = sheet.getRange(1, 1, 1, width).getValues()[0].map(function (h) { return String(h || '').trim(); });
  var c = header.indexOf(PRIVILEGE_STACKABLE_HEADER_) + 1;
  if (!c && create) { c = width + 1; sheet.getRange(1, c).setValue(PRIVILEGE_STACKABLE_HEADER_); }
  privilegeStackableColCache_ = c;
  return c;
}

var PROMO_DETAIL_HEADER_ = 'ข้อความรายละเอียดบนตั๋ว(เว้นว่าง=ระบบสร้างให้)';

var privilegeDetailColCache_ = null;

function privilegeDetailCol_(create) {
  if (privilegeDetailColCache_ !== null && (privilegeDetailColCache_ > 0 || !create)) return privilegeDetailColCache_;
  var sheet = ensurePrivilegesSheet_();
  var width = Math.max(sheet.getLastColumn(), 15);
  var header = sheet.getRange(1, 1, 1, width).getValues()[0].map(function (h) { return String(h || '').trim(); });
  var c = header.indexOf(PROMO_DETAIL_HEADER_) + 1;
  if (!c && create) { c = width + 1; sheet.getRange(1, c).setValue(PROMO_DETAIL_HEADER_); }
  privilegeDetailColCache_ = c;
  return c;
}

var POINTS_REDEEM_GIVER_ = 'แลกด้วยแต้ม';

function isStackablePrivilegeRow_(row) {
  if (String(row[5] || '').trim() === POINTS_REDEEM_GIVER_) return true;
  var c = privilegeStackableCol_();
  if (!c) return false;
  var v = row[c - 1];
  return v === true || String(v).toUpperCase() === 'TRUE';
}

function getAllPrivilegesWithDiscount_(lineUid, subtotal, items, priceMap, shippingCost, usedByOrderRows) {
  try {
    var rows = getPrivilegeRowsForLineUid_(lineUid);
    if (!rows.length) return [];
    var now = new Date();
    var itemsSafe = items || [];
    var results = [];
    // สิทธิ์ที่ออเดอร์ที่กำลังตรวจยอดซ้ำใช้ไปเองตอนสั่งซื้อ (ระบบปิดไว้แล้ว) นับว่ายังใช้ได้กับออเดอร์นั้น
    var usedByOrder_ = {};
    (usedByOrderRows || []).forEach(function (n) { usedByOrder_[String(n)] = true; });
    rows.forEach(function (entry) {
      var row = entry.values;
      var active = row[7] === true || String(row[7]).toUpperCase() === 'TRUE';
      if (!active && !usedByOrder_[String(entry.rowIndex)]) return;
      var startDate = row[9];
      if (startDate && new Date(startDate) > now) return;
      var expiry = row[4];
      if (isExpired_(expiry, now)) return;
      var minPurchase = parseFloat(row[13]) || 0;
      if (minPurchase > 0 && (subtotal || 0) < minPurchase) return;
      if (!promoFitsCart_(row[10], itemsSafe)) return;   // ⚡ (18/12/69) โปรขายส่ง ↔ ตะกร้าขายส่ง
      var type = String(row[2]);
      var value = parseFloat(row[3]) || 0;
      var promo = { type: type, value: value, restriction: row[10], freeProduct: row[11], freeQty: row[12], freeDiscountPercent: row[14],
        giftOnly: isGiftOnlyPrivilegeRow_(row) };
      var calc = calcPromoDiscount_(promo, itemsSafe, priceMap || {}, shippingCost || 0);
      var discount = calc.productDiscount + calc.shippingDiscount;
      results.push({
        rowIndex: entry.rowIndex, name: row[1], type: type, value: value,
        productDiscount: calc.productDiscount, shippingDiscount: calc.shippingDiscount,
        discount: discount, givenBy: row[5],
        freeProduct: row[11] || '', freeQty: row[12] || '', freeQtyGranted: calc.freeQtyGranted,
        physicalFreeQty: calc.physicalFreeQty || 0, minPurchase: minPurchase, freeDiscountPercent: calc.freeDiscountPercent || 100,
        stackable: isStackablePrivilegeRow_(row), restriction: String(row[10] || ''), freeGifts: calc.freeGifts,
        giftOnly: !!promo.giftOnly, shipFreeAmount: calc.shipFreeAmount || 0, shipBaseDiscount: calc.shipBaseDiscount || 0,
        pointsCost: type === 'price' ? pricePointsCost_(row[11]) : 0
      });
    });
    return results;
  } catch (e) {
    return [];
  }
}

function getAppliedPrivileges_(lineUid, subtotal, excludeRowIndexes, items, priceMap, shippingCost, usedByOrderRows) {
  var excludeList = Array.isArray(excludeRowIndexes) ? excludeRowIndexes : (excludeRowIndexes ? [excludeRowIndexes] : []);
  var excludeSet = {};
  excludeList.forEach(function (n) { if (n !== '' && n !== null && n !== undefined) excludeSet[String(n)] = true; });
  var all = getAllPrivilegesWithDiscount_(lineUid, subtotal, items, priceMap, shippingCost, usedByOrderRows);
  return all.filter(function (p) { return !excludeSet[String(p.rowIndex)]; });
}

var CANCELLED_ORDER_MARK_ = 'ยกเลิก';

function cancelShopOrder(idToken, orderId) {
  var profile;
  try {
    profile = verifyLineIdToken_(idToken);
  } catch (e) {
    return { success: false, error: e.toString() };
  }
  if (!profile) return { success: false, error: 'ยืนยันตัวตนกับ LINE ไม่สำเร็จ (' + lastLineVerifyError_ + ')' };

  var lock = LockService.getScriptLock();
  try { lock.waitLock(30000); } catch (e) { return { success: false, error: 'ระบบมีคนทำรายการพร้อมกันหลายคน กรุณาลองใหม่อีกครั้ง' }; }
  try {
    orderId = String(orderId || '').trim();
    if (!orderId) return { success: false, error: 'ไม่พบเลขที่ออเดอร์' };

    var memberRowIndex = findMemberRowIndex_(profile.sub);
    if (memberRowIndex === -1) return { success: false, error: 'ไม่พบบัญชีสมาชิกของคุณ' };
    var myPhone = String(ensureMembersSheet_().getRange(memberRowIndex, 4).getValue() || '');
    if (!myPhone) return { success: false, error: 'ไม่พบบัญชีสมาชิกของคุณ' };

    var ss = SpreadsheetApp.openById(REVENUE_SHEET_ID_SHOP);
    var sheet = ss.getSheetByName(REVENUE_SHEET_NAME_SHOP);
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return { success: false, error: 'ไม่พบคำสั่งซื้อนี้ในระบบ' };

    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    var targetRow = -1;
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === orderId) { targetRow = i + 2; break; }
    }
    if (targetRow === -1) return { success: false, error: 'ไม่พบคำสั่งซื้อนี้ในระบบ (อาจถูกยกเลิกไปแล้ว)' };

    // ⚡ แก้ (19/9/69) — อ่านถึงคอลัมน์ AG เพื่อเช็คสถานะเก็บเงินปลายทางด้วย
    var mainRow = sheet.getRange(targetRow, 1, 1, Math.min(COD_STATUS_COL_, sheet.getMaxColumns())).getValues()[0];
    var rowPhone = String(mainRow[14] || '');
    if (rowPhone !== myPhone) return { success: false, error: 'ไม่สามารถยกเลิกคำสั่งซื้อนี้ได้ (ไม่ใช่ของคุณ)' };
    // ⚡ เพิ่ม (19/9/69) — ออเดอร์เก็บเงินปลายทางไม่มีสลิป (คอลัมน์ K เป็นข้อความกำกับไว้แทน) จึงต้องแยกเงื่อนไข
    // ออกมาต่างหาก: ยกเลิกเองได้ตราบใดที่ยังอยู่สถานะ "รอเก็บเงิน" (ยังไม่ได้รับเงินจากลูกค้าจริง)
    var codStatusNow_ = String(mainRow[COD_STATUS_COL_ - 1] || '');
    var isCodOrderRow_ = isCodPaymentLabel_(mainRow[9]);
    if (isCodOrderRow_) {
      if (codStatusNow_ && codStatusNow_ !== COD_STATUS_PENDING_) {
        return { success: false, error: 'คำสั่งซื้อนี้ปิดรายการเก็บเงินปลายทางไปแล้ว ไม่สามารถยกเลิกเองได้ กรุณาติดต่อทีมงาน' };
      }
    } else if (mainRow[10]) {
      return { success: false, error: 'คำสั่งซื้อนี้แนบสลิปไปแล้ว อยู่ระหว่างตรวจสอบ ไม่สามารถยกเลิกเองได้ กรุณาติดต่อทีมงาน' };
    }
    if (String(mainRow[2]) === CANCELLED_ORDER_MARK_) return { success: false, error: 'คำสั่งซื้อนี้ถูกยกเลิกไปแล้ว' };

    // หาว่าออเดอร์นี้มีกี่แถว (สินค้าหลายรายการจะต่อกันหลายแถว โดยแถวถัดๆ ไปจะมีคอลัมน์ A ว่างไว้)
    var numRows = 1;
    while (targetRow + numRows <= sheet.getLastRow()) {
      var nextId = sheet.getRange(targetRow + numRows, 1).getValue();
      if (nextId) break;
      numRows++;
    }

    // ⚡ เพิ่ม (4/10/69) — หาสิทธิ์/คูปองที่ออเดอร์นี้จองไว้ก่อน Remark ถูกเขียนทับ แล้วคืนให้ลูกค้าหลังยกเลิก
    var reservedByCancel_ = promoReservedByOrder_(profile.sub, String(mainRow[19] || ''), mainRow[1]);
    var cancelledItems_ = sheet.getRange(targetRow, 3, numRows, 3).getValues()
      .filter(function (it) { return it[0]; })
      .map(function (it) { return { name: String(it[0]), qty: parseFloat(it[1]) || 0, price: parseFloat(it[2]) || 0 }; });
    for (var r = 0; r < numRows; r++) {
      var rowNum = targetRow + r;
      sheet.getRange(rowNum, 3).setValue(CANCELLED_ORDER_MARK_); // ชื่อสินค้า (คอลัมน์ C) -> "ยกเลิก"
      sheet.getRange(rowNum, 6).setValue(0); // ส่วนลดต่อรายการ (คอลัมน์ F)
      sheet.getRange(rowNum, 7).setValue(0); // ยอดสุทธิต่อรายการ (คอลัมน์ G) — ค่าที่รายงานยอดขายมักไปรวม
    }
    sheet.getRange(targetRow, 8).setValue(0); // ค่าจัดส่ง (คอลัมน์ H)
    sheet.getRange(targetRow, 9).setValue(0); // ยอดชำระรวม (คอลัมน์ I)

    var cancelNote_ = 'ลูกค้ายกเลิกเอง (' + Utilities.formatDate(new Date(), 'GMT+7', 'dd/MM/yyyy HH:mm') + ')';
    sheet.getRange(targetRow, 20).setValue(cancelNote_); // หมายเหตุ (คอลัมน์ T) -> แทนที่ทั้งหมดด้วยข้อความนี้
    // ⚡ เพิ่ม (19/9/69) — ออเดอร์เก็บเงินปลายทางที่ถูกยกเลิก: ล้างสถานะ COD และวันที่ชำระเงินที่เคยใส่ไว้ตอนสั่ง
    // ออกด้วย เพื่อไม่ให้ค้างอยู่ในรายการ "รอเก็บเงิน" และไม่ถูกนับเป็นยอดขายที่ไหนอีก
    if (isCodOrderRow_) {
      sheet.getRange(targetRow, 31).setValue('');
      sheet.getRange(targetRow, COD_STATUS_COL_).setValue('');
    }

    var cancelDiff_ = diffReservedPromos_(reservedByCancel_, [], []);
    releaseReservedPromos_(cancelDiff_, profile.sub, orderId);
    shopStockRestore_(orderId, 'ลูกค้ายกเลิก'); // ⚡ (16/10/69) คืนสต๊อกที่ออเดอร์นี้ตัดไว้
    var cancelledInfo_ = { lineUid: profile.sub, amount: Number(mainRow[8]) || 0, items: cancelledItems_ };
  } catch (e) {
    return { success: false, error: e.toString() };
  } finally {
    lock.releaseLock();
  }
  shopStockSyncMasterIfDirty_();

  // ⚡ เพิ่ม (3/10/69) — ส่ง LINE ยืนยันการยกเลิกให้ลูกค้า (ไม่แจ้งกลุ่มแอดมิน — กลุ่มได้ข้อความเฉพาะตอนแนบสลิป)
  try {
    notifyBuyerOrderCancelled_(cancelledInfo_.lineUid, orderId, cancelledInfo_.items, cancelledInfo_.amount);
  } catch (cancelNotifyErr) {
    Logger.log('cancelShopOrder: ส่งข้อความยกเลิกให้ลูกค้าไม่สำเร็จ: ' + cancelNotifyErr.toString());
  }
  return { success: true, returned: cancelDiff_.returned };
}

var ACTIVE_COUPONS_CACHE_KEY_ = 'active_coupons_v3';

function ensureShippingConfigSheet_() {
  if (_sheetCache_.shipping) return _sheetCache_.shipping;
  var ss = SpreadsheetApp.openById(MEMBERS_SHEET_ID);
  var sheet = ss.getSheetByName('Shipping_Config');
  if (!sheet) {
    sheet = ss.insertSheet('Shipping_Config');
    sheet.appendRow(['น้ำหนักไม่เกิน(กรัม)', 'ราคา(บาท)']);
    var defaultRates = [
      [20, 32], [100, 37], [250, 42], [500, 52], [1000, 67], [1500, 82], [2000, 97],
      [2500, 100], [3000, 105], [3500, 110], [4000, 120], [4500, 120], [5000, 120], [5500, 130], [6000, 140]
    ];
    sheet.getRange(2, 1, defaultRates.length, 2).setValues(defaultRates);
  }
  _sheetCache_.shipping = sheet;
  return sheet;
}

var SHIPPING_CONFIG_CACHE_KEY_ = 'shipping_config_v2';

function getShippingConfig_() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get(SHIPPING_CONFIG_CACHE_KEY_);
  if (cached) return JSON.parse(cached);
  var sheet = ensureShippingConfigSheet_();
  var lastRow = sheet.getLastRow();
  var data = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  var brackets = data
    .map(function (row) { return { maxWeightG: parseFloat(row[0]) || 0, rate: parseFloat(row[1]) || 0 }; })
    .filter(function (b) { return b.maxWeightG > 0; })
    .sort(function (a, b) { return a.maxWeightG - b.maxWeightG; });
  try { cache.put(SHIPPING_CONFIG_CACHE_KEY_, JSON.stringify(brackets), 300); } catch (e) {}
  return brackets;
}

function calcShippingCost_(totalWeightG) {
  var brackets = getShippingConfig_();
  if (!brackets.length) return 0;
  for (var i = 0; i < brackets.length; i++) {
    if (totalWeightG <= brackets[i].maxWeightG) return brackets[i].rate;
  }
  return brackets[brackets.length - 1].rate;
}

function ensureRewardsCatalogSheet_() {
  if (_sheetCache_.rewards) return _sheetCache_.rewards;
  var ss = SpreadsheetApp.openById(MEMBERS_SHEET_ID);
  var sheet = ss.getSheetByName('Rewards_Catalog');
  if (!sheet) {
    sheet = ss.insertSheet('Rewards_Catalog');
    sheet.appendRow(['ชื่อของรางวัล', 'หมวดหมู่', 'ประเภทส่วนลด(percent/fixed)', 'มูลค่า/ระดับเป้าหมาย', 'รายละเอียดเพิ่มเติม', 'คะแนนที่ต้องใช้แลก', 'อายุสิทธิ์(วัน, เฉพาะ coupon)', 'เปิดใช้งาน(TRUE/FALSE)', 'จำนวนจำกัด(0=ไม่จำกัด)', 'แลกไปแล้ว(ครั้ง)', 'รูปภาพ(URL)', 'วันเริ่มโปร(เว้นว่าง=เริ่มทันที)', 'วันสิ้นสุดโปร(เว้นว่าง=ไม่มีกำหนด)']);
  } else if (sheet.getLastColumn() < 13) {
    if (sheet.getLastColumn() < 11) sheet.getRange(1, 11).setValue('รูปภาพ(URL)');
    if (sheet.getLastColumn() < 12) sheet.getRange(1, 12).setValue('วันเริ่มโปร(เว้นว่าง=เริ่มทันที)');
    if (sheet.getLastColumn() < 13) sheet.getRange(1, 13).setValue('วันสิ้นสุดโปร(เว้นว่าง=ไม่มีกำหนด)');
  }
  _sheetCache_.rewards = sheet;
  return sheet;
}

function getMemberRowByUid_(lineUid, numCols) {
  if (!lineUid) return null;
  numCols = numCols || 15;
  var sheet = ensureMembersSheet_();
  var cache = CacheService.getScriptCache();
  var cacheKey = 'mrow_' + String(lineUid).substring(0, 35);
  var cached = cache.get(cacheKey);
  if (cached) {
    var cachedRow = parseInt(cached, 10);
    if (cachedRow > 1) {
      try {
        var vals = sheet.getRange(cachedRow, 1, 1, numCols).getValues()[0];
        if (vals[0] === lineUid) return { rowIndex: cachedRow, values: vals };
      } catch (e) {}
    }
    try { cache.remove(cacheKey); } catch (e2) {}
  }
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;
  var uidCol = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < uidCol.length; i++) {
    if (uidCol[i][0] === lineUid) {
      var rowIndex = i + 2;
      try { cache.put(cacheKey, String(rowIndex), 600); } catch (e) {}
      return { rowIndex: rowIndex, values: sheet.getRange(rowIndex, 1, 1, numCols).getValues()[0] };
    }
  }
  return null;
}

function findMemberRowIndex_(lineUid) {
  var found = getMemberRowByUid_(lineUid, 1);
  return found ? found.rowIndex : -1;
}

function hasTimeOfDay_(v) {
  if (!v) return false;
  var d = (Object.prototype.toString.call(v) === '[object Date]') ? v : (typeof v === 'string' ? parseDateInputStr_(v) : new Date(v));
  if (!d || isNaN(d.getTime())) return false;
  var h = d.getHours(), m = d.getMinutes();
  return !((h === 0 && m === 0) || (h === 23 && m === 59));
}

function endOfDayUnlessTimed_(d) {
  if (d && !hasTimeOfDay_(d)) d.setHours(23, 59, 59, 999);
  return d;
}

function thaiDateText_(v) {
  if (!v) return '';
  var d = (Object.prototype.toString.call(v) === '[object Date]') ? v : (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? parseDateInputStr_(v) : new Date(v));
  if (!d || isNaN(d.getTime())) return '';
  return d.toLocaleDateString('th-TH') + (hasTimeOfDay_(d) ? ' ' + Utilities.formatDate(d, 'GMT+7', 'HH:mm') + ' น.' : '');
}

function expiryFromDays_(baseDate, days) {
  var n = parseInt(days, 10) || 0;
  if (n <= 0) return '';
  var base = (baseDate instanceof Date) ? new Date(baseDate.getTime()) : new Date();
  base.setDate(base.getDate() + (n - 1));
  base.setHours(23, 59, 59, 999);
  return base;
}

function parseDateInputStr_(s) {
  var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (!m) return null;
  return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10),
    m[4] ? parseInt(m[4], 10) : 0, m[5] ? parseInt(m[5], 10) : 0);
}

function isExpired_(expiryValue, now) {
  if (!expiryValue) return false;
  var d = new Date(expiryValue);
  endOfDayUnlessTimed_(d);
  return d < (now || new Date());
}

function shipFreeRule_(freeQty) {
  var s = String(freeQty === null || freeQty === undefined ? '' : freeQty);
  var q = parseFloat(s) || 0, m = s.match(/฿\s*([\d.]+)/);
  return { qty: q > 0 ? q : 0, amount: m ? (parseFloat(m[1]) || 0) : 0 };
}

function applyShipFreeByNetAmount_(promos, subtotal) {
  var list = (promos || []).filter(Boolean);
  var productDisc = list.reduce(function (sum, p) { return sum + (p.productDiscount || 0); }, 0);
  var net = Math.max(0, (subtotal || 0) - Math.min(subtotal || 0, productDisc));
  list.forEach(function (p) {
    if (!(p.shipFreeAmount > 0) || net >= p.shipFreeAmount) return;
    var base = Math.min(p.shippingDiscount || 0, p.shipBaseDiscount || 0);
    p.discount = Math.max(0, (p.discount || 0) - ((p.shippingDiscount || 0) - base));
    p.shippingDiscount = base;
  });
}

function computeEligibleInfo_(items, restrictionText) {
  var restriction = String(restrictionText || '').trim();
  if (!restriction) {
    var total = 0, totalQty = 0, minPrice = Infinity;
    items.forEach(function (it) {
      total += it.qty * it.price; totalQty += it.qty;
      if (it.qty > 0 && it.price < minPrice) minPrice = it.price;
    });
    return { subtotal: total, qty: totalQty, minPrice: totalQty > 0 ? minPrice : 0 };
  }
  var keywords = restriction.split(',').map(function (k) { return k.trim().toLowerCase(); }).filter(Boolean);
  var eligible = 0, eligibleQty = 0, minPrice = Infinity;
  items.forEach(function (it) {
    var name = String(it.name).toLowerCase();
    if (keywords.some(function (k) { return name.indexOf(k) !== -1; })) {
      eligible += it.qty * it.price; eligibleQty += it.qty;
      if (it.qty > 0 && it.price < minPrice) minPrice = it.price;
    }
  });
  // ⚡ แก้ — เพิ่ม minPrice (ราคาต่อชิ้นที่ถูกที่สุดในบรรดาสินค้าที่เข้าเงื่อนไข) ใช้เป็นฐานคิดส่วนลด bogo
  // (ดู calcPromoDiscount_) แทนราคาเฉลี่ยแบบเดิม ตามที่ตกลงกับแอดมิน — ฟิลด์นี้ไม่กระทบ caller อื่นที่ใช้แค่
  // subtotal/qty เหมือนเดิม
  return { subtotal: eligible, qty: eligibleQty, minPrice: eligibleQty > 0 ? minPrice : 0 };
}

function calcDiscountAmount_(type, value, eligibleInfo, hasRestriction) {
  if (type === 'percent') return eligibleInfo.subtotal * value / 100;
  if (hasRestriction) return Math.min(value * eligibleInfo.qty, eligibleInfo.subtotal);
  return Math.min(value, eligibleInfo.subtotal);
}

function cleanPriceGiftText_(v) {
  // หมายเหตุออเดอร์แยกรายการด้วย , และ | — ตัดตัวคั่นออกจากชื่อของแถม กันรายการแตก
  return String(v === null || v === undefined ? '' : v).replace(/[,|\n\r]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function parsePriceSpec_(raw) {
  var s = String(raw || '').trim();
  if (s.charAt(0) !== '{') return null;
  var o;
  try { o = JSON.parse(s); } catch (e) { return null; }
  if (!o || !Array.isArray(o.items)) return null;
  var items = [];
  o.items.forEach(function (it) {
    if (!it) return;
    var p = String(it.p || '').trim();
    if (!p) return;
    var price = (it.price === '' || it.price === null || it.price === undefined) ? NaN : parseFloat(it.price);
    var gift = cleanPriceGiftText_(it.gift);
    var giftQty = parseFloat(it.giftQty) || 0;
    if (!gift || giftQty <= 0) { gift = ''; giftQty = 0; }
    items.push({ p: p, price: (isNaN(price) || price < 0) ? null : price, gift: gift, giftQty: giftQty, unit: gift ? cleanPriceGiftText_(it.unit) : '' });
  });
  if (!items.length) return null;
  return { mode: o.mode === 'order' ? 'order' : 'item', items: items };
}

function priceMaxQty_(raw) {
  var s = String(raw || '').trim();
  if (s.charAt(0) !== '{') return 0;
  try { return Math.max(0, parseInt(JSON.parse(s).maxQty, 10) || 0); } catch (e) { return 0; }
}

var PREORDER_CONFIG_PROP_ = 'PREORDER_CONFIG_V1';

function preorderDefaultConfig_() {
  return { enabled: false, depositPct: 50, products: [], shipText: '', leadDays: 0, remindDays: 2, maxReminds: 3 };
}

function normalizePreorderConfig_(c) {
  c = c || {};
  var pct = Math.round(parseFloat(c.depositPct));
  if (!isFinite(pct)) pct = 50;
  return {
    enabled: c.enabled === true || c.enabled === 'true',
    depositPct: Math.max(10, Math.min(90, pct)),
    products: (Array.isArray(c.products) ? c.products : String(c.products || '').split(','))
      .map(function (x) { return String(x || '').replace(/,/g, ' ').trim(); }).filter(function (x) { return x; }).slice(0, 100),
    shipText: String(c.shipText || '').trim().substring(0, 60),
    leadDays: Math.max(0, Math.min(90, Math.round(parseFloat(c.leadDays)) || 0)), // ⚡ ระยะเวลา Pre-order (วัน) ขึ้นในหน้าสั่งสินค้า
    remindDays: Math.max(1, Math.min(14, Math.round(parseFloat(c.remindDays)) || 2)),
    maxReminds: Math.max(0, Math.min(10, isFinite(parseInt(c.maxReminds, 10)) ? parseInt(c.maxReminds, 10) : 3))
  };
}

function getPreorderConfig_() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty(PREORDER_CONFIG_PROP_);
    return raw ? normalizePreorderConfig_(JSON.parse(raw)) : preorderDefaultConfig_();
  } catch (e) {
    return preorderDefaultConfig_();
  }
}

function preorderMatch_(cfg, itemName) {
  if (!cfg || !cfg.enabled || !cfg.products.length) return false;
  var n = String(itemName || '').toLowerCase();
  return cfg.products.some(function (k) { return n.indexOf(String(k).toLowerCase()) !== -1; });
}

function preorderCalc_(items, cfg, adminNames, maxBalance, netRatio) {
  var out = { lines: [], subtotal: 0, balance: 0, pct: cfg ? cfg.depositPct : 50 };
  if (!cfg) return out;
  var adminSet = null;
  if (Array.isArray(adminNames)) { adminSet = {}; adminNames.forEach(function (n) { adminSet[String(n)] = true; }); }
  if (!adminSet && !cfg.enabled) return out;
  (items || []).forEach(function (it) {
    var qty = parseFloat(it.qty) || 0;
    if (qty <= 0) return;
    var isPre = adminSet ? !!adminSet[String(it.name)] : preorderMatch_(cfg, it.name);
    if (!isPre) return;
    var amount = qty * (parseFloat(it.price) || 0);
    out.lines.push({ name: String(it.name), qty: qty, amount: amount });
    out.subtotal += amount;
  });
  if (!out.subtotal) return out;
  // ⚡ (5/11/69) netRatio เป็น object = แยกส่วนลดตามสินค้าที่โปรใช้ได้จริง (โปรของสินค้าปกติไม่มาลดสินค้า Pre-order)
  if (netRatio && typeof netRatio === 'object') {
    netRatio = preorderAllocNet_(items, function (it) {
      return adminSet ? !!adminSet[String(it.name)] : preorderMatch_(cfg, it.name);
    }, netRatio) / out.subtotal;
  }
  var ratio = (netRatio === undefined || netRatio === null || !isFinite(netRatio)) ? 1 : Math.max(0, Math.min(1, netRatio));
  // ⚡ (5/11/69) มัดจำ = ครึ่งหนึ่งของยอดหลังหักส่วนลด "ปัดขึ้น" ส่วนที่เหลือปัดลง (เช่น 333 → มัดจำ 167 / เหลือ 166)
  var net_ = Math.round(out.subtotal * ratio);
  out.balance = Math.floor(net_ * (100 - out.pct) / 100 + 1e-9);
  if (maxBalance !== undefined && maxBalance !== null) out.balance = Math.max(0, Math.min(out.balance, Math.floor(maxBalance) - 1));
  return out;
}

function preorderAllocNet_(items, isPre, d) {
  var all = 0, pre = 0;
  var rows = (items || []).map(function (it) {
    var amt = (parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0);
    var p = amt > 0 && isPre(it);
    all += amt; if (p) pre += amt;
    return { name: String(it.name || ''), amt: amt, pre: p };
  });
  if (!(pre > 0)) return 0;
  var preDisc = 0, totDisc = 0;
  ((d && d.entries) || []).forEach(function (e) {
    var pd = parseFloat(e && e.productDiscount) || 0;
    if (pd <= 0) return;
    var r = String(e.restriction || '').trim(), el = 0, elPre = 0;
    rows.forEach(function (x) {
      if (r && !promoMatchesItem_(r, x.name)) return;
      el += x.amt; if (x.pre) elPre += x.amt;
    });
    if (!(el > 0)) { el = all; elPre = pre; }
    preDisc += pd * elPre / el; totDisc += pd;
  });
  var whole = parseFloat(d && d.whole) || 0;
  if (whole > 0 && all > 0) { preDisc += whole * pre / all; totDisc += whole; }
  var preNet = Math.max(0, pre - preDisc);
  var pts = parseFloat(d && d.points) || 0;
  var base = Math.max(0, all - totDisc) + (parseFloat(d && d.ship) || 0);
  if (pts > 0 && base > 0) preNet = Math.max(0, preNet - pts * preNet / base);
  // ปัดส่วนลดแบบเดียวกับที่หน้าชำระเงินแสดง (17.5 → ลด 18) ให้ยอดสุทธิเป็นจำนวนเต็มบาท
  return Math.max(0, pre - Math.round(pre - preNet));
}

function preorderRemarkToken_(info) {
  var names = info.lines.map(function (l) { return cleanPriceGiftText_(l.name).replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim() + ' x' + l.qty; }).join(', ');
  if (info.fullPay) return '🧾 Pre-order: ชำระครบแล้ว ฿0 (มัดจำ 100% จ่ายเต็มตอนสั่ง ของ ฿' + Math.round(info.subtotal) + ' · ' + names + ')';
  return '🧾 Pre-order: ค้างชำระ ฿' + Math.round(info.balance) + ' (มัดจำ ' + info.pct + '% ของ ฿' + Math.round(info.subtotal) + ' · ' + names + ')';
}

function pricePointsCost_(raw) {
  var s = String(raw || '').trim();
  if (s.charAt(0) !== '{') return 0;
  try { return Math.max(0, parseInt(JSON.parse(s).pts, 10) || 0); } catch (e) { return 0; }
}

function privPointsGate_(privileges, availablePoints) {
  var left = Math.max(0, parseInt(availablePoints, 10) || 0), short = [];
  var kept = (privileges || []).filter(function (p) {
    var need = p.pointsCost || 0;
    if (!need || !(p.productDiscount > 0)) return true;
    if (need > left) { short.push(String(p.rowIndex)); return false; }
    left -= need;
    return true;
  });
  return { privileges: kept, short: short };
}

function privPointsTotal_(privileges) {
  return (privileges || []).reduce(function (s, p) { return s + (p.pointsCost && p.productDiscount > 0 ? p.pointsCost : 0); }, 0);
}

function priceSpecMatch_(spec, itemName) {
  var out = { price: null, gift: null };
  if (!spec) return out;
  var name = String(itemName || '').toLowerCase();
  spec.items.filter(function (it) { return name.indexOf(it.p.toLowerCase()) !== -1; })
    .sort(function (a, b) { return b.p.length - a.p.length; })
    .forEach(function (it) {
      if (out.price === null && it.price !== null) out.price = it.price;
      if (!out.gift && it.gift) out.gift = it;
    });
  return out;
}

function priceGiftLabel_(name, qty, unit) {
  var opts = String(name || '').split(' หรือ ').map(function (x) { return x.trim(); }).filter(Boolean);
  var u = unit || 'ชิ้น';
  if (opts.length > 1) return qty + ' ' + u + ' เลือกได้: ' + opts.join(' / ');
  return name + ' ' + qty + ' ' + u;
}

function priceGiftsText_(gifts) {
  return (gifts || []).map(function (g) {
    // ⚡ แก้ (26/10/69) — ยังไม่มีใครเลือกรส: บอกชื่อของแถมเสมอ (เดิมขึ้นแค่ "10 ซอง: ทีมงานเลือกให้ ×10" ไม่รู้ว่าแถมอะไร)
    if (!g.picks || !g.picks.length) {
      var opts_ = String(g.name || '').split(' หรือ ').map(function (x) { return x.trim(); }).filter(Boolean);
      if (g.picks && opts_.length > 1) return g.qty + ' ' + (g.unit || 'ชิ้น') + ' ทีมงานเลือกรสให้: ' + opts_.join(' / ');
      return priceGiftLabel_(g.name, g.qty, g.unit);
    }
    // ลูกค้าเลือกรสเองแล้ว เช่น "4 ชิ้น: น้ำพริกน้ำย้อย บรรจุ 6 ซอง ×2 / น้ำพริกตะไคร้หอม บรรจุ 6 ซอง ×1 / ทีมงานเลือกให้ ×1"
    var picked = 0;
    var parts = g.picks.map(function (x) { picked += x.qty; return x.name + ' ×' + x.qty; });
    if (g.qty - picked > 0) parts.push('ทีมงานเลือกให้ ×' + (g.qty - picked));
    return g.qty + ' ' + (g.unit || 'ชิ้น') + ': ' + parts.join(' / ');
  }).join(' + ');
}

function giftChoiceKey_(p, g) {
  return (p.code ? 'c:' + p.code : 'p:' + p.rowIndex) + '|' + g.name;
}

function applyGiftChoices_(privileges, coupons, giftChoices) {
  var choices = {};
  try { choices = giftChoices ? (typeof giftChoices === 'string' ? JSON.parse(giftChoices) : giftChoices) : {}; } catch (e) { choices = {}; }
  if (!choices || typeof choices !== 'object') return;
  (privileges || []).concat(coupons || []).forEach(function (p) {
    if (!p || (p.type !== 'price' && p.type !== 'bogo') || !p.freeGifts) return; // bogo มี freeGifts เมื่อมีของแถมต้องหยิบเพิ่ม
    p.freeGifts = p.freeGifts.map(function (g) {
      var opts = String(g.name || '').split(' หรือ ').map(function (x) { return x.trim(); }).filter(Boolean);
      var want = choices[giftChoiceKey_(p, g)];
      if (opts.length < 2 || !want || typeof want !== 'object') return g;
      var left = g.qty, picks = [];
      opts.forEach(function (o) {
        var q = Math.max(0, Math.floor(parseFloat(want[o]) || 0));
        q = Math.min(q, left);
        if (q > 0) { picks.push({ name: o, qty: q }); left -= q; }
      });
      var copy = {};
      Object.keys(g).forEach(function (k) { copy[k] = g[k]; });
      copy.picks = picks;
      return copy;
    });
  });
}

function physicalFreebieNotePart_(label, p) {
  if (!p) return '';
  if (p.type === 'bogo' && p.physicalFreeQty > 0 && p.freeGifts && p.freeGifts.length) return label + ' (แถม ' + priceGiftsText_(p.freeGifts) + ' — หยิบใส่ให้ลูกค้าด้วย)';
  if (p.type === 'bogo' && p.physicalFreeQty > 0) return label + ' (แถม ' + p.physicalFreeQty + ' ชิ้น — หยิบใส่ให้ลูกค้าด้วย)';
  if (p.type === 'price' && p.freeGifts && p.freeGifts.length) return label + ' (แถม ' + priceGiftsText_(p.freeGifts) + ' — หยิบใส่ให้ลูกค้าด้วย)';
  return '';
}

var GIFT_ONLY_PRIVILEGE_GIVERS_ = ['วงล้อนำโชค'];

var GIFT_SAME_ITEM_TEXT_ = 'ชิ้นเดียวกับที่ซื้อ';

function isGiftOnlyPrivilegeRow_(row) {
  return String(row[2] || '') === 'bogo' && GIFT_ONLY_PRIVILEGE_GIVERS_.indexOf(String(row[5] || '')) !== -1;
}

function calcPromoDiscount_(promo, items, priceMap, shippingCost) {
  var type = String(promo.type || '');
  var value = parseFloat(promo.value) || 0;
  var restriction = promo.restriction || '';
  var result = { productDiscount: 0, shippingDiscount: 0, freeQtyGranted: 0, physicalFreeQty: 0, freeProductName: '' };

  if (type === 'ship_percent') {
    result.shippingDiscount = Math.max(0, (shippingCost || 0) * value / 100);
    return result;
  }
  if (type === 'ship_fixed') {
    result.shippingDiscount = Math.min(shippingCost || 0, Math.max(0, value));
    return result;
  }
  // ⚡ เพิ่ม (29/9/69) — ค่าส่งราคาพิเศษ: ค่าส่งเหลือ value บาท (ค่าส่งจริงถูกกว่าอยู่แล้ว = ไม่ลด)
  if (type === 'ship_price') {
    // ⚡ เพิ่ม (6/10/69) — "ซื้อครบ N ชิ้นส่งฟรี" (N เก็บในช่องจำนวนที่แถม — ว่าง = ค่าส่ง value บาททุกกรณีเหมือนเดิม)
    var shipPrice_ = Math.max(0, value);
    var shipRule_ = shipFreeRule_(promo.freeQty); // ⚡ (22/10/69) + ส่งฟรีเมื่อยอดซื้อ (ค่าสินค้าทั้งตะกร้า) ครบ A บาท
    if (shipRule_.qty > 0 && computeEligibleInfo_(items || [], restriction).qty >= shipRule_.qty) shipPrice_ = 0;
    // ยอดครบ A บาท: ตรงนี้ดูจากราคาปกติไปก่อน (ให้โปรยังอยู่ในรายการ) — ตัดสินจริงด้วยยอดหลังหักส่วนลดของทุกโปร
    // ที่ applyShipFreeByNetAmount_ (เรียกหลังเลือกโปรแล้ว ใน checkShopDiscounts / createShopOrder)
    if (shipRule_.amount > 0 && shipPrice_ > 0) {
      result.shipFreeAmount = shipRule_.amount;
      result.shipBaseDiscount = Math.max(0, (shippingCost || 0) - shipPrice_);
    }
    if (shipRule_.amount > 0) {
      var cartTotal_ = (items || []).reduce(function (s, it) {
        var pr = priceMap && priceMap.hasOwnProperty(it.name) ? priceMap[it.name] : (parseFloat(it.price) || 0);
        return s + (parseFloat(it.qty) || 0) * (parseFloat(pr) || 0);
      }, 0);
      if (cartTotal_ >= shipRule_.amount) shipPrice_ = 0;
    }
    result.shippingDiscount = Math.max(0, (shippingCost || 0) - shipPrice_);
    return result;
  }
  // ⚡ (9/11/69) แอดมินคีย์ออเดอร์แก้ราคาสินค้าเอง = ราคาสุดท้ายของชิ้นนั้น ไม่คิดโปร/สิทธิ์ลดราคาซ้ำ
  var adminFixed_ = (typeof ADMIN_SHOP_EXTRA_ !== 'undefined' && ADMIN_SHOP_EXTRA_ && ADMIN_SHOP_EXTRA_.prices) || null;
  if (adminFixed_ && Object.keys(adminFixed_).length) items = (items || []).filter(function (it) { return !adminFixed_.hasOwnProperty(it.name); });
  if (type === 'bogo' && promo.giftOnly) {
    var eligibleGift = computeEligibleInfo_(items, restriction);
    var giftQty = parseFloat(promo.freeQty) || 0;
    var giftName = String(promo.freeProduct || '').trim();
    // "ชิ้นเดียวกับที่ซื้อ" = ตัวเลือกของแถมคือสินค้าที่เข้าเงื่อนไขในตะกร้า (มีตัวเดียว = แถมตัวนั้นเลย)
    if (giftName === GIFT_SAME_ITEM_TEXT_) {
      var sameNames = [];
      (items || []).forEach(function (it) {
        if (!(parseFloat(it.qty) > 0)) return;
        if (String(restriction || '').trim() && !promoMatchesItem_(restriction, it.name)) return;
        var nm = cleanPriceGiftText_(it.name);
        if (nm && sameNames.indexOf(nm) === -1) sameNames.push(nm);
      });
      if (sameNames.length) giftName = sameNames.join(' หรือ ');
    }
    result.physicalFreeQty = (giftQty > 0 && eligibleGift.qty >= (value > 0 ? value : 1)) ? giftQty : 0;
    result.freeProductName = giftName;
    result.freeDiscountPercent = 100;
    // รูปเดียวกับของแถมโปรขายราคาพิเศษ: หน้าชำระเงินให้ลูกค้าเลือกรส (ตัวเลือก > 1) ส่งกลับมาทาง giftChoices
    if (result.physicalFreeQty > 0 && giftName) result.freeGifts = [{ name: giftName, qty: result.physicalFreeQty, unit: 'ชิ้น' }];
    return result;
  }
  if (type === 'bogo') {
    var eligibleInfoBogo = computeEligibleInfo_(items, restriction);
    var requiredQty = value > 0 ? value : 1;
    var freeQtyPerBundle = parseFloat(promo.freeQty) || 0;
    var blockSize = requiredQty + freeQtyPerBundle;
    var freeProductName = String(promo.freeProduct || '').trim();
    // ⚡ เพิ่ม — ส่วนลดของแถมเป็น % (ไม่ระบุ = 100% คือแถมฟรีเหมือนเดิม) รองรับโปร "ซื้อครบ N ชิ้นถัดไปลด X%"
    var freeDiscountPercent = (promo.freeDiscountPercent === '' || promo.freeDiscountPercent === null || promo.freeDiscountPercent === undefined)
      ? 100 : parseFloat(promo.freeDiscountPercent);
    if (isNaN(freeDiscountPercent)) freeDiscountPercent = 100;
    freeDiscountPercent = Math.max(0, Math.min(100, freeDiscountPercent));

    var fullBundles = blockSize > 0 ? Math.floor(eligibleInfoBogo.qty / blockSize) : 0;
    var cashFreeQty = fullBundles * freeQtyPerBundle;
    var remainderQty = eligibleInfoBogo.qty - fullBundles * blockSize;
    // "ของแถมที่ต้องหยิบให้ลูกค้า" มีความหมายเฉพาะตอนแถมฟรี 100% เท่านั้น — ถ้าเป็นแค่ส่วนลด %
    // ลูกค้าจ่ายเงินซื้อชิ้นนั้นเองอยู่แล้ว ไม่มีของที่ต้องหยิบเพิ่ม
    var physicalFreeQty = (freeDiscountPercent >= 100 && remainderQty >= requiredQty) ? freeQtyPerBundle : 0;

    // ⚡ แก้ — เดิมคิดจาก "ราคาเฉลี่ย" ของสินค้าที่เข้าเงื่อนไขทั้งหมด เปลี่ยนเป็นคิดจาก "ราคาที่ถูกที่สุด"
    // ในบรรดาสินค้าที่เข้าเงื่อนไขที่ลูกค้าเลือกมาแทน ตามที่ตกลงกับแอดมิน (ราคาต่อหน่วยของแถม/ที่ลด จะอิง
    // สินค้าที่ถูกที่สุดเสมอ ไม่ว่าจะหยิบชิ้นไหนจริงๆ ก็ตาม)
    var cheapestUnitPrice = eligibleInfoBogo.minPrice || 0;
    var bogoDiscount = Math.min(eligibleInfoBogo.subtotal, cashFreeQty * cheapestUnitPrice * freeDiscountPercent / 100);

    result.productDiscount = bogoDiscount;
    result.freeQtyGranted = cashFreeQty;
    result.physicalFreeQty = physicalFreeQty;
    result.freeProductName = freeProductName;
    result.freeDiscountPercent = freeDiscountPercent;
    // ⚡ เพิ่ม (11/10/69) — ของแถมที่ทีมงานต้องหยิบเพิ่ม (ซื้อครบแต่ยังไม่ได้ใส่ชิ้นแถมในตะกร้า): รูปเดียวกับของแถม
    // โปรขายราคาพิเศษ หน้าชำระเงินให้ลูกค้าเลือกรสเอง (สินค้าแถม > 1 ตัว) ส่งกลับมาทาง giftChoices
    // ใส่ครบชุดในตะกร้าเอง = ลดราคาชิ้นที่แถมเหมือนเดิม (ไม่มีของต้องหยิบ)
    if (physicalFreeQty > 0 && freeProductName) result.freeGifts = [{ name: freeProductName, qty: physicalFreeQty, unit: promoIsBulk_(freeProductName) ? 'ลัง' : 'ชิ้น' }];
    return result;
  }

  // ⚡ เพิ่ม (29/9/69) — ขายราคาพิเศษ: สินค้าที่เลือกทุกชิ้นขายราคา value (ส่วนลด = ราคาปกติ - ราคาพิเศษ ต่อชิ้น)
  // สินค้าที่ราคาปกติต่ำกว่าราคาพิเศษอยู่แล้วไม่ลด / ไม่ได้เลือกสินค้า = ไม่ลด (กันลดทั้งร้านโดยไม่ตั้งใจ)
  if (type === 'price') {
    if (!String(restriction || '').trim()) return result;
    var keywordsPrice = String(restriction).split(',').map(function (k) { return k.trim().toLowerCase(); }).filter(Boolean);
    // ⚡ เพิ่ม (1/10/69) — ราคา/ของแถมแยกตามสินค้า (ไม่มี = ราคาเดียว value เหมือนเดิม)
    var priceSpec = parsePriceSpec_(promo.freeProduct);
    var priceDiscount = 0, gifts = [], giftIndex = {}, giftOrderDone = {};
    // ⚡ (4/11/69) จำกัดจำนวนชิ้นที่ได้ราคาพิเศษต่อออเดอร์ (maxQty) — ให้ชิ้นที่ลดได้มากที่สุดก่อน ที่เหลือราคาปกติ
    var maxQtyLeft = priceMaxQty_(promo.freeProduct) || Infinity;
    var priceLines = [];
    (items || []).forEach(function (it) {
      var name = String(it.name).toLowerCase();
      if (!keywordsPrice.some(function (k) { return name.indexOf(k) !== -1; })) return;
      var m = priceSpecMatch_(priceSpec, it.name);
      var unitPrice = m.price !== null ? m.price : value;
      priceLines.push({ it: it, m: m, per: Math.max(0, (parseFloat(it.price) || 0) - unitPrice) });
    });
    priceLines.sort(function (a, b) { return b.per - a.per; });
    priceLines.forEach(function (pl) {
      var it = pl.it, m = pl.m;
      var qty = Math.min(parseFloat(it.qty) || 0, maxQtyLeft);
      if (qty <= 0) return;
      maxQtyLeft -= qty;
      priceDiscount += pl.per * qty;
      if (!m.gift || qty <= 0) return;
      // ต่อออเดอร์ = ของแถมของสินค้ารายการนั้นได้ครั้งเดียว ไม่ว่าจะซื้อกี่ชิ้น / ต่อชิ้น = คูณจำนวนที่ซื้อ
      var giftQty = priceSpec.mode === 'order' ? (giftOrderDone[m.gift.p] ? 0 : m.gift.giftQty) : m.gift.giftQty * qty;
      giftOrderDone[m.gift.p] = true;
      if (giftQty <= 0) return;
      var gKey = m.gift.gift + '|' + m.gift.unit;
      if (giftIndex[gKey] === undefined) { giftIndex[gKey] = gifts.length; gifts.push({ name: m.gift.gift, qty: 0, unit: m.gift.unit }); }
      gifts[giftIndex[gKey]].qty += giftQty;
    });
    result.productDiscount = priceDiscount;
    if (gifts.length) {
      result.freeGifts = gifts;
      result.physicalFreeQty = gifts.reduce(function (s, g) { return s + g.qty; }, 0);
      result.freeProductName = priceGiftsText_(gifts);
    }
    return result;
  }

  // ⚡ (5/11/69) ลด % เฉพาะสินค้า: คิดราคาต่อชิ้นแล้วปัดเป็นบาทตามหลักสากล (.50 ปัดขึ้น — เหมือนป้ายราคาหน้าร้าน)
  // แล้วคูณจำนวน เช่น 350 ลด 5% = 333 · 90 ลด 5% = ชิ้นละ 86 → 2 ชิ้น 172
  if (type === 'percent' && String(restriction || '').trim()) {
    var kwPct = String(restriction).split(',').map(function (k) { return k.trim().toLowerCase(); }).filter(Boolean);
    var pctDiscount = 0;
    (items || []).forEach(function (it) {
      var name = String(it.name).toLowerCase();
      if (!kwPct.some(function (k) { return name.indexOf(k) !== -1; })) return;
      var unit = parseFloat(it.price) || 0, q = parseFloat(it.qty) || 0;
      if (unit <= 0 || q <= 0) return;
      var unitAfter = Math.max(0, Math.round(unit * (100 - value) / 100 + 1e-9));
      pctDiscount += (unit - unitAfter) * q;
    });
    result.productDiscount = pctDiscount;
    return result;
  }
  var eligibleInfo = computeEligibleInfo_(items, restriction);
  result.productDiscount = calcDiscountAmount_(type, value, eligibleInfo, !!restriction);
  return result;
}

var COUPONS_RAW_CACHE_KEY_ = 'coupons_raw_v3';

function getCouponsRawBundle_() {
  try {
    var cached = CacheService.getScriptCache().get(COUPONS_RAW_CACHE_KEY_);
    if (cached) return JSON.parse(cached);
  } catch (e) {}
  var sheet = ensureCouponsSheet_();
  var lastRow = sheet.getLastRow();
  var width = Math.max(sheet.getLastColumn(), 16);
  var header = sheet.getRange(1, 1, 1, width).getValues()[0].map(function (h) { return String(h || '').trim(); });
  var bundle = {
    rows: lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, width).getValues() : [],
    a: header.indexOf(COUPON_AUDIENCE_HEADER_),
    u: header.indexOf(COUPON_USED_BY_HEADER_),
    s: header.indexOf(COUPON_STACKABLE_HEADER_),
    d: header.indexOf(PROMO_DETAIL_HEADER_) // ⚡ เพิ่ม (1/10/69) — ข้อความบนตั๋วที่แอดมินพิมพ์เอง
  };
  try {
    CacheService.getScriptCache().put(COUPONS_RAW_CACHE_KEY_, JSON.stringify(bundle), 15);
  } catch (e) {
    // ชีตใหญ่เกิน 100KB ต่อ cache key ก็แค่ข้าม cache ไปเฉยๆ ไม่กระทบความถูกต้องของข้อมูลเลย
  }
  return bundle;
}

var COUPON_AUDIENCE_HEADER_ = 'เฉพาะผู้รับ(LINE UID คั่นด้วยจุลภาค — ระบบใส่ให้ตอนยิงโปร เว้นว่าง=ทุกคน)';

var COUPON_USED_BY_HEADER_ = 'ใช้แล้วโดย(LINE UID@เลขออเดอร์ — ระบบบันทึกเอง)';

var COUPON_STACKABLE_HEADER_ = 'ใช้ร่วมกับสิทธิพิเศษสมาชิกได้(TRUE/FALSE)';

function couponRowStackable_(bundle, row) {
  if (!bundle || !(bundle.s >= 0)) return false;
  var v = row[bundle.s];
  return v === true || String(v).toUpperCase() === 'TRUE';
}

function parseCouponUidList_(value) {
  return String(value || '').split(/[\s,]+/).map(function (s) { return s.trim(); }).filter(Boolean);
}

function parseCouponUsedBy_(value) {
  return parseCouponUidList_(value).map(function (entry) {
    var at = entry.indexOf('@');
    return at === -1 ? { uid: entry, orderId: '' } : { uid: entry.substring(0, at), orderId: entry.substring(at + 1) };
  });
}

function ensureCouponAudienceColumns_(sheet) {
  var width = Math.max(sheet.getLastColumn(), 16);
  var header = sheet.getRange(1, 1, 1, width).getValues()[0].map(function (h) { return String(h || '').trim(); });
  var a = header.indexOf(COUPON_AUDIENCE_HEADER_) + 1;
  var u = header.indexOf(COUPON_USED_BY_HEADER_) + 1;
  if (!a) { a = width + 1; sheet.getRange(1, a).setValue(COUPON_AUDIENCE_HEADER_); width = a; }
  if (!u) { u = width + 1; sheet.getRange(1, u).setValue(COUPON_USED_BY_HEADER_); }
  return { audienceCol: a, usedByCol: u };
}

function trimCouponShippingDiscounts_(privileges, coupons, shippingCost) {
  var remaining = Math.max(0, (Number(shippingCost) || 0) - (privileges || []).reduce(function (s, p) { return s + (p.shippingDiscount || 0); }, 0));
  return (coupons || []).map(function (c) {
    if (!c || !(c.shippingDiscount > 0)) return c;
    var take = Math.min(c.shippingDiscount, remaining);
    remaining -= take;
    if (take === c.shippingDiscount) return c;
    var copy = {};
    Object.keys(c).forEach(function (k) { copy[k] = c[k]; });
    copy.shippingDiscount = take;
    copy.discount = (copy.productDiscount || 0) + take;
    return copy;
  });
}

function isUsefulAutoCoupon_(c) {
  return !!c && ((c.discount || 0) > 0 || (c.physicalFreeQty || 0) > 0);
}

function withoutSameCoupon_(autoCoupons, manual) {
  return (autoCoupons || []).filter(function (c) { return String(c.rowIndex) !== String(manual.rowIndex); });
}

function recordAudienceCouponUse_(couponResults, lineUid, orderId) {
  var used = (couponResults || []).filter(function (c) { return c.audience && c.rowIndex; });
  if (!used.length) return;
  var sheet = ensureCouponsSheet_();
  var cols = ensureCouponAudienceColumns_(sheet);
  used.forEach(function (c) {
    var cell = sheet.getRange(parseInt(c.rowIndex, 10), cols.usedByCol);
    var entries = parseCouponUidList_(cell.getValue());
    var entry = String(lineUid) + '@' + String(orderId);
    if (entries.indexOf(entry) === -1) {
      entries.push(entry);
      cell.setValue(entries.join(','));
    }
  });
  try { CacheService.getScriptCache().remove(COUPONS_RAW_CACHE_KEY_); } catch (e) {}
}

function findAutoCoupons_(subtotal, items, priceMap, shippingCost, memberTierKey, stackableOnly, countedCodes) {
  try {
    var bundle_ = getCouponsRawBundle_();
    var data = bundle_.rows;
    if (!data.length) return [];
    var now = new Date();

    function isEligibleRow_(row) {
      var autoApply = row[8] === true || String(row[8]).toUpperCase() === 'TRUE';
      if (!autoApply) return false;
      if (bundle_.a >= 0 && parseCouponUidList_(row[bundle_.a]).length) return false; // โค้ดเฉพาะผู้รับ ต้องกรอกเอง
      if (stackableOnly && !couponRowStackable_(bundle_, row)) return false;
      var active = row[7] === true || String(row[7]).toUpperCase() === 'TRUE';
      if (!active) return false;
      var startDate = row[10];
      if (startDate && new Date(startDate) > now) return false;
      var expiry = row[6];
      if (isExpired_(expiry, now)) return false;
      // ⚡ เพิ่ม (25/8/69) — จำกัดเฉพาะระดับสมาชิก (คอลัมน์ 14) ถ้าตั้งไว้ ต้องตรงกับระดับปัจจุบันของลูกค้า
      var tierRestrictionText = String(row[13] || '').trim();
      if (tierRestrictionText) {
        var allowedTierKeys = tierRestrictionText.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        if (allowedTierKeys.indexOf(String(memberTierKey || '')) === -1) return false;
      }
      var minPurchase = parseFloat(row[3]) || 0;
      if (subtotal < minPurchase) return false;
      var maxUses = parseInt(row[4]) || 0;
      var usedCount = parseInt(row[5]) || 0;
      if (codeInList_(row[0], countedCodes)) usedCount = Math.max(0, usedCount - 1);
      if (maxUses > 0 && usedCount >= maxUses) return false;
      return true;
    }

    var shippingMetas = [], specificMetas = [], generalMetas = [];
    data.forEach(function (row, idx) {
      if (!isEligibleRow_(row)) return;
      var type = String(row[1]);
      var restriction = String(row[9] || '').trim();
      if (!promoFitsCart_(restriction, items)) return;   // ⚡ (18/12/69) โปรขายส่ง ↔ ตะกร้าขายส่ง
      var meta = { row: row, idx: idx, type: type, restriction: restriction };
      if (isShippingPromoType_(type)) shippingMetas.push(meta);
      else if (restriction) specificMetas.push(meta);
      else generalMetas.push(meta);
    });

    function calcEntry_(meta, itemsForCalc) {
      var row = meta.row;
      if ((meta.type === 'percent' || meta.type === 'fixed' || meta.type === 'price') && meta.restriction) {
        var eligibleCheck = itemsForCalc ? computeEligibleInfo_(itemsForCalc, meta.restriction) : { subtotal: 0, qty: 0 };
        if (eligibleCheck.subtotal <= 0) return null;
      }
      var promo = { type: meta.type, value: row[2], restriction: meta.restriction, freeProduct: row[11], freeQty: row[12], freeDiscountPercent: row[14] };
      var calc = calcPromoDiscount_(promo, itemsForCalc || [], priceMap || {}, shippingCost || 0);
      var totalDiscount = calc.productDiscount + calc.shippingDiscount;
      if (totalDiscount <= 0 && !(calc.physicalFreeQty > 0)) return null;
      return {
        rowIndex: meta.idx + 2, code: row[0], type: meta.type, value: parseFloat(row[2]) || 0,
        productDiscount: calc.productDiscount, shippingDiscount: calc.shippingDiscount,
        discount: totalDiscount, restriction: meta.restriction,
        freeProduct: row[11] || '', freeQty: row[12] || '', freeQtyGranted: calc.freeQtyGranted,
        physicalFreeQty: calc.physicalFreeQty || 0, freeDiscountPercent: calc.freeDiscountPercent || 100,
        stackable: couponRowStackable_(bundle_, row), freeGifts: calc.freeGifts,
        shipFreeAmount: calc.shipFreeAmount || 0, shipBaseDiscount: calc.shipBaseDiscount || 0
      };
    }

    // ⚡ แก้ (29/9/69) — เดิมเลือกคูปองอัตโนมัติได้แค่ใบที่ลดมากสุดของแต่ละกลุ่ม (เฉพาะสินค้า 1 / ทั้งร้าน 1 / ค่าส่ง 1)
    // เช่น ตะกร้ามีทั้งสินค้าโปร "ซื้อชิ้นที่ 2 ลด 50%" และ "ราคาพิเศษยกลัง" ได้แค่ใบเดียว ทั้งที่แอดมินติ๊กใช้ร่วมได้
    // ตอนนี้ส่งทุกใบที่ลดได้ออกไป แล้ว applyPromoExclusivity_ เลือกให้ตามช่องติ๊กใช้ร่วมได้ (ชนกันได้ใบที่ลดมากกว่า)
    // ส่วนลดค่าส่งเกินค่าส่ง trimCouponShippingDiscounts_ ตัดให้
    var stackableEntries = [], exclusiveEntries = [];
    specificMetas.concat(generalMetas, shippingMetas).forEach(function (meta) {
      var entry = calcEntry_(meta, items);
      if (!entry) return;
      (entry.stackable ? stackableEntries : exclusiveEntries).push(entry);
    });
    exclusiveEntries.sort(function (x, y) { return (y.discount || 0) - (x.discount || 0); });
    return exclusiveEntries.concat(stackableEntries);
  } catch (e) {
    return [];
  }
}

function validateCoupon_(code, subtotal, items, priceMap, shippingCost, memberTierKey, lineUid, opts) {
  if (!code) return null;
  try {
    var bundle_ = getCouponsRawBundle_();
    var data = bundle_.rows;
    if (!data.length) return { error: 'ไม่พบโค้ดนี้' };
    for (var i = 0; i < data.length; i++) {
      var row = data[i];
      if (String(row[0]).trim().toUpperCase() !== String(code).trim().toUpperCase()) continue;
      var active = row[7] === true || String(row[7]).toUpperCase() === 'TRUE';
      if (!active) return { error: 'โค้ดนี้ถูกปิดใช้งานแล้ว' };
      var startDate = row[10];
      if (startDate && new Date(startDate) > new Date()) return { error: 'โค้ดนี้ยังไม่เริ่มใช้งาน (เริ่ม ' + thaiDateText_(startDate) + ')' };
      var expiry = row[6];
      if (isExpired_(expiry)) return { error: 'โค้ดนี้หมดอายุแล้ว' };

      var audience_ = bundle_.a >= 0 ? parseCouponUidList_(row[bundle_.a]) : [];
      if (audience_.length) {
        var uid_ = String(lineUid || '');
        if (!uid_ || audience_.indexOf(uid_) === -1) return { error: 'โค้ดนี้เป็นสิทธิ์พิเศษเฉพาะลูกค้าที่ได้รับข้อความเท่านั้น' };
        var editingOrderId_ = String((opts && opts.orderId) || '');
        var usedElsewhere_ = (bundle_.u >= 0 ? parseCouponUsedBy_(row[bundle_.u]) : []).some(function (e) {
          return e.uid === uid_ && (!editingOrderId_ || e.orderId !== editingOrderId_);
        });
        if (usedElsewhere_) return { error: 'คุณใช้โค้ดนี้ไปแล้ว (ใช้ได้คนละ 1 ครั้ง)' };
      }

      // ⚡ เพิ่ม (25/8/69) — จำกัดเฉพาะระดับสมาชิก (คอลัมน์ 14) ถ้าตั้งไว้ ต้องตรงกับระดับปัจจุบันของลูกค้า
      var tierRestrictionText = String(row[13] || '').trim();
      if (tierRestrictionText) {
        var allowedTierKeys = tierRestrictionText.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        if (allowedTierKeys.indexOf(String(memberTierKey || '')) === -1) {
          var tierConfigForMsg = getTierConfig_();
          var allowedNames = allowedTierKeys.map(function (k) {
            var t = tierConfigForMsg.find(function (tc) { return tc.key === k; });
            return t ? t.name : k;
          }).join(', ');
          return { error: 'โค้ดนี้ใช้ได้เฉพาะสมาชิกระดับ ' + allowedNames + ' เท่านั้น' };
        }
      }

      var minPurchase = parseFloat(row[3]) || 0;
      if (subtotal < minPurchase) return { error: 'ยอดซื้อขั้นต่ำ ฿' + minPurchase.toLocaleString('th-TH') + ' จึงจะใช้โค้ดนี้ได้' };
      var maxUses = parseInt(row[4]) || 0;
      var usedCount = parseInt(row[5]) || 0;
      // ตรวจยอดซ้ำของออเดอร์ที่ใช้โค้ดนี้ไปแล้ว: ครั้งที่นับไปตอนสั่งซื้อคือของออเดอร์นี้เอง ไม่นับว่าเต็ม
      if (opts && opts.countedInOrder) usedCount = Math.max(0, usedCount - 1);
      if (maxUses > 0 && usedCount >= maxUses) return { error: 'โค้ดนี้ถูกใช้ครบจำนวนแล้ว' };
      var type = String(row[1]);
      var restriction = row[9];
      // ⚡ (18/12/69) โค้ดขายส่งยกลัง ↔ ตะกร้าขายส่ง
      if (!promoFitsCart_(restriction, items)) return { error: cartIsBulk_(items) ? 'โค้ดนี้ใช้กับสินค้าขายปลีก ใช้กับออเดอร์ขายส่งยกลังไม่ได้' : 'โค้ดนี้ใช้กับออเดอร์ขายส่งยกลังเท่านั้น (เลือกสินค้าที่แท็บ 📦 ขายส่งยกลัง)' };
      if ((type === 'percent' || type === 'fixed' || type === 'price') && restriction) {
        var eligibleInfo = items ? computeEligibleInfo_(items, restriction) : { subtotal: 0, qty: 0 };
        if (eligibleInfo.subtotal <= 0) {
          var restrictionValueText_ = type === 'percent' ? ('ลด ' + row[2] + '%') : (type === 'price' ? ('ราคาพิเศษ ' + row[2] + ' บาท') : ('ลด ' + row[2] + ' บาท'));
          return { error: 'โค้ดนี้' + restrictionValueText_ + ' เฉพาะสินค้า: ' + promoRestrictionText_(restriction) + ' (ไม่มีสินค้านี้ในตะกร้า)' };
        }
      }
      if (type === 'bogo') {
        var eligibleBogo = items ? computeEligibleInfo_(items, restriction) : { subtotal: 0, qty: 0 };
        var requiredQty = parseFloat(row[2]) || 1;
        if (eligibleBogo.qty < requiredQty) {
          var u_ = promoIsBulk_(restriction) ? 'ลัง' : 'ชิ้น';
          return { error: 'โค้ดนี้ต้องซื้อ' + (restriction ? (promoRestrictionText_(restriction) + ' ') : '') + 'ให้ครบ ' + requiredQty + ' ' + u_ + 'ก่อน (ตอนนี้มี ' + eligibleBogo.qty + ' ' + u_ + ')' };
        }
      }
      var promo = { type: type, value: row[2], restriction: restriction, freeProduct: row[11], freeQty: row[12], freeDiscountPercent: row[14] };
      var calc = calcPromoDiscount_(promo, items || [], priceMap || {}, shippingCost || 0);
      return {
        rowIndex: i + 2, code: row[0], type: type, value: parseFloat(row[2]) || 0,
        productDiscount: calc.productDiscount, shippingDiscount: calc.shippingDiscount,
        discount: calc.productDiscount + calc.shippingDiscount, restriction: restriction || '',
        freeProduct: row[11] || '', freeQty: row[12] || '', freeQtyGranted: calc.freeQtyGranted,
        physicalFreeQty: calc.physicalFreeQty || 0, freeDiscountPercent: calc.freeDiscountPercent || 100,
        audience: audience_.length > 0, stackable: couponRowStackable_(bundle_, row), freeGifts: calc.freeGifts,
        shipFreeAmount: calc.shipFreeAmount || 0, shipBaseDiscount: calc.shipBaseDiscount || 0,
        typedOnly: !(row[8] === true || String(row[8]).toUpperCase() === 'TRUE') // โค้ดที่ลูกค้าต้องพิมพ์เอง (ไม่ใช่คูปองอัตโนมัติ)
      };
    }
    return { error: 'ไม่พบโค้ดนี้' };
  } catch (e) {
    return { error: e.toString() };
  }
}

function isShippingPromoType_(type) { return type === 'ship_percent' || type === 'ship_fixed' || type === 'ship_price'; }

function promoMatchesItem_(restriction, itemName) {
  var keywords = String(restriction || '').split(',').map(function (k) { return k.trim().toLowerCase(); }).filter(Boolean);
  var name = String(itemName || '').toLowerCase();
  return keywords.some(function (k) { return name.indexOf(k) !== -1; });
}

function promoScope_(p, items) {
  var restriction = String(p.restriction || '').trim();
  var ship = isShippingPromoType_(p.type);
  var names;
  if (ship) names = (items || []).map(function (it) { return it.name; }); // ใช้เฉพาะใบที่ไม่ติ๊ก (ใบที่ติ๊กไม่ถูกตรวจชนเลย)
  else if (!restriction) names = (items || []).map(function (it) { return it.name; });
  else names = (items || []).filter(function (it) { return promoMatchesItem_(restriction, it.name); }).map(function (it) { return it.name; });
  return { names: names, ship: ship, exclusive: !p.stackable };
}

function promoScopesConflict_(x, y) {
  if (!x.exclusive && !y.exclusive) return false;
  if (x.ship && y.ship) return true;
  return x.names.some(function (n) { return y.names.indexOf(n) !== -1; });
}

function isOneCouponLimited_(p) { return !!p && (p.productDiscount || 0) > 0 && !p.giftOnly; }

function applyPromoExclusivity_(privileges, coupons, items, opts) {
  var acceptedPriv = [], acceptedAuto = [], dropped = [], exclusivePrivilegeUsed = false;
  // ครั้งละ 1 ใบ: โค้ดที่พิมพ์เอง (ลูกค้าเลือกเอง) มาก่อน ไม่งั้นใช้สิทธิ์ที่ลดมากสุดในใบที่ลูกค้าไม่ได้กด "ไม่ใช้"
  var couponLimitDropped = [], couponLimitByTyped = false;
  var keepRows_ = opts && opts.keepRows ? opts.keepRows.map(String) : null;
  if (keepRows_) {
    privileges = (privileges || []).filter(function (p) {
      if (!isOneCouponLimited_(p) || keepRows_.indexOf(String(p.rowIndex)) !== -1) return true;
      couponLimitDropped.push(p);
      return false;
    });
  } else {
    var typed_ = (coupons || []).filter(function (c) { return c && c.typedOnly && isOneCouponLimited_(c); })[0];
    var cands_ = (privileges || []).filter(isOneCouponLimited_);
    var keep_ = typed_ ? null : cands_.reduce(function (best, p) { return !best || (p.productDiscount || 0) > (best.productDiscount || 0) ? p : best; }, null);
    privileges = (privileges || []).filter(function (p) {
      if (!isOneCouponLimited_(p) || p === keep_) return true;
      couponLimitDropped.push(p);
      return false;
    });
    couponLimitByTyped = !!typed_ && cands_.length > 0;
  }
  // kind: 'priv' = สิทธิ์สมาชิก / 'typed' = โค้ดที่พิมพ์เองที่ติ๊กใช้ร่วมได้ (ตรวจชนแค่กับสิทธิ์) / 'auto' = คูปองอื่นทั้งหมด
  // ⚡ (11/10/69) สิทธิ์จากวงล้อนำโชคใช้ได้ครั้งละ 1 ใบต่อออเดอร์ ไม่ว่าจะติ๊กใช้ร่วมกับโปรอื่นได้หรือไม่
  var spinPrivilegeUsed_ = false;
  function tryAccept(p, kind) {
    var isSpin = !!(p && kind === 'priv' && (p.discount > 0 || p.physicalFreeQty > 0)
      && GIFT_ONLY_PRIVILEGE_GIVERS_.indexOf(String(p.givenBy || '')) !== -1);
    if (isSpin && spinPrivilegeUsed_) return false;
    var ok = tryAcceptScope_(p, kind);
    if (ok && isSpin) spinPrivilegeUsed_ = true;
    return ok;
  }
  function tryAcceptScope_(p, kind) {
    if (!p) return true;
    if (!(p.discount > 0) && !(p.physicalFreeQty > 0)) return true; // ลดไม่ได้อยู่แล้ว ไม่ครอบอะไร ปล่อยตามเดิม
    if (p.stackable && isShippingPromoType_(p.type)) return true;   // ส่วนลดค่าส่งที่ติ๊ก ใช้ได้กับทุกโปรเสมอ
    if (p.stackable && p.giftOnly) return true;                     // ⚡ ของแถมจริงที่ติ๊ก (ไม่ลดราคา) ใช้ได้กับทุกโปรเสมอ
    // ⚡ (14/10/69) คูปองที่ลูกค้าแลกด้วยแต้ม ใช้ได้กับทุกโปรเสมอ — แม้โปรนั้นไม่ได้ติ๊กใช้ร่วมกับสิทธิพิเศษสมาชิก (ลูกค้าเสียแต้มแลกมาแล้ว)
    if (kind === 'priv' && String(p.givenBy || '').trim() === POINTS_REDEEM_GIVER_) return true;
    var sc = promoScope_(p, items);
    var against = kind === 'auto' ? acceptedPriv.concat(acceptedAuto) : acceptedPriv;
    if (against.some(function (a) { return promoScopesConflict_(a, sc); })) return false;
    if (kind === 'priv') acceptedPriv.push(sc);
    else if (kind === 'auto') acceptedAuto.push(sc);
    return true;
  }
  var outPriv = (privileges || []).filter(function (p) {
    var ok = tryAccept(p, 'priv');
    if (!ok) dropped.push(p);
    else if (p && !p.stackable && (p.discount > 0 || p.physicalFreeQty > 0)) exclusivePrivilegeUsed = true;
    return ok;
  });
  // คูปอง: ใบที่ลดมากกว่าได้พิจารณาก่อน (เท่ากัน = ตามลำดับเดิม) แต่คืนผลตามลำดับเดิม
  var list = (coupons || []).map(function (c, i) { return { c: c, i: i }; });
  list.sort(function (x, y) { return ((y.c && y.c.discount) || 0) - ((x.c && x.c.discount) || 0) || x.i - y.i; });
  var keep = {};
  list.forEach(function (e) { if (tryAccept(e.c, e.c && e.c.typedOnly && e.c.stackable ? 'typed' : 'auto')) keep[e.i] = true; else dropped.push(e.c); });
  var outCp = (coupons || []).filter(function (c, i) { return keep[i]; });
  return { privileges: outPriv, coupons: outCp, dropped: dropped, exclusivePrivilegeUsed: exclusivePrivilegeUsed,
    couponLimitDropped: couponLimitDropped, couponLimitByTyped: couponLimitByTyped };
}

function createShopOrder(idToken, itemsJson, paymentMethod, couponCode, shippingAddress, province, excludePrivilegeName, existingOrderId, purchaseReferrerCode, pointsToRedeem, giftChoices, purchasePurpose) {
  var profile;
  try {
    profile = verifyLineIdToken_(idToken);
  } catch (e) {
    return { success: false, error: e.toString() };
  }
  if (!profile) return { success: false, error: 'ยืนยันตัวตนกับ LINE ไม่สำเร็จ (' + lastLineVerifyError_ + ') | ' + tokenDiag_(idToken) };

  var lock = LockService.getScriptLock();
  try { lock.waitLock(30000); } catch (e) { return { success: false, error: 'ระบบมีคนสั่งซื้อพร้อมกันหลายคน กรุณาลองใหม่อีกครั้ง' }; }
  try {
    var excludeRowIndexes = String(excludePrivilegeName || '').split('|').filter(Boolean);
    existingOrderId = String(existingOrderId || '').trim();

    var address = String(shippingAddress || '').trim();
    if (!address) return { success: false, error: 'กรุณากรอกที่อยู่จัดส่ง' };
    var provinceValue = String(province || '').trim();
    if (!provinceValue) return { success: false, error: 'กรุณาเลือกจังหวัด' };
    // ⚡ เพิ่ม (8/10/69) — "ซื้อครั้งนี้สำหรับ..." หน้าร้านรุ่นเก่าที่ยังไม่ส่งค่านี้มา (undefined) ไม่บังคับ กันสั่งซื้อไม่ได้
    var purposeRes_ = purchasePurpose === undefined || purchasePurpose === null ? { value: '' } : resolvePurchasePurpose_(purchasePurpose);
    if (purposeRes_.error) return { success: false, error: purposeRes_.error };
    // ⚡ เพิ่ม (16/10/69) — เช็กสต๊อก (ระบบ Sales & Marketing Stock) ก่อนแตะชีตใด ๆ ไม่พอ = บอกว่าแต่ละรายการสั่งได้เท่าไหร่
    // ⚡ เพิ่ม (21/10/69) — แอดมินคีย์ออเดอร์ (AdminShop.gs): ราคาเอง / ค่าส่งเอง / ส่วนลดท้ายบิล / ของแถมฟรี / เงินสด
    // หน้าร้านไม่มีค่านี้ (null) ทุกอย่างคิดเหมือนเดิม
    var adminExtra_ = (typeof ADMIN_SHOP_EXTRA_ !== 'undefined' && ADMIN_SHOP_EXTRA_) || null;
    // ⚡ (9/11/69) ขายส่งยกลัง: ตะกร้าที่ติด bulk:true ทุกชิ้น — ราคาตามขั้น ไม่ใช้โปร/คูปอง/แลกคะแนน ค่าส่งชำระปลายทาง
    var bulkPlan_ = null;
    // ⚡ (9/11/69) แอดมินคีย์ออเดอร์แบบขายส่ง (adminExtra_.bulkMode): ราคาตามขั้น แก้ราคาได้ ไม่บังคับขั้นต่ำ
    try { if ((!adminExtra_ || adminExtra_.bulkMode) && JSON.parse(itemsJson || '[]').some(function (it) { return it && it.bulk; })) bulkPlan_ = {}; } catch (bkE) {}
    if (bulkPlan_) {
      bulkPlan_ = bulkOrderPlan_(itemsJson, (getShopProducts() || {}).bulk, adminExtra_ ? { admin: true, prices: adminExtra_.prices } : null);
      if (bulkPlan_.error) return { success: false, error: bulkPlan_.error };
      if (String(paymentMethod || '') === 'cod') return { success: false, error: 'ขายส่งชำระค่าสินค้าด้วยโอน/พร้อมเพย์ หรือบัตร (ค่าส่งชำระปลายทาง)' };
      pointsToRedeem = 0;   // ⚡ (18/12/69) โปรขายส่งยกลังใช้ได้แล้ว (เฉพาะโปรที่ตั้งเป็นขายส่ง) · แลกคะแนนยังไม่ได้
    }
    // ⚡ (31/10/69) แอดมินคีย์ออเดอร์ = บันทึกได้แม้สต๊อกไม่พอ (ผู้ใช้ขอ) ตัดเท่าที่มี ส่วนที่ขาดรอตัดเองตอนรับสต๊อกเข้า
    var stockCheck_ = shopStockCheck_(bulkPlan_ ? bulkPlan_.stockJson : (adminExtra_ && adminExtra_.stockItemsJson ? adminExtra_.stockItemsJson : itemsJson), String(existingOrderId || '').trim(), { noLimit: !!adminExtra_ || !!bulkPlan_ });
    if (!stockCheck_.ok) return { success: false, error: stockCheck_.error, stockShort: stockCheck_.shortages };

    var memberSheet = ensureMembersSheet_();
    var customerName = profile.name || '';
    var phone = '';
    // ⚡ แก้ (perf) — หาแถวสมาชิกและอ่านค่าในแถวนั้นให้จบในการยิง Sheets API รอบเดียว (เดิม 3 รอบ)
    var memberFound_ = getMemberRowByUid_(profile.sub, 12);
    var memberRowIndex = memberFound_ ? memberFound_.rowIndex : -1;
    var memberTierName = '';
    var memberPoints = 0;
    var memberLifetimeSpend = 0;
    var editTarget_ = null;
    if (memberRowIndex !== -1) {
      var mRow = memberFound_.values;
      phone = String(mRow[3] || ''); memberTierName = mRow[6];
      memberPoints = mRow[5]; memberLifetimeSpend = mRow[11];
      var fullNameFromProfile = String(mRow[9] || '').trim();
      if (fullNameFromProfile) customerName = fullNameFromProfile;

      // ⚡ เพิ่ม (19/8/69) — ถ้ากำลังแก้ไขออเดอร์เดิม (มี existingOrderId) ต้องคืนคะแนนที่เคย "แลกเป็นส่วนลด
      // เงินสด" ไว้ให้ออเดอร์นี้กลับเข้ายอดคงเหลือก่อน แล้วค่อยคำนวณ/หักคะแนนใหม่ตามจำนวนที่ระบุมาล่าสุด กัน
      // หักคะแนนซ้ำสองรอบถ้าลูกค้าแก้ไขจำนวนคะแนนที่จะแลกหลังจากที่เคยยืนยันสั่งซื้อไปแล้วครั้งหนึ่ง
      if (existingOrderId) {
        // ⚡ เพิ่ม (4/10/69) — แก้ไขได้เฉพาะออเดอร์ของตัวเองที่ยังไม่ยกเลิก/ยังไม่แนบสลิป (เช็คก่อนแตะชีตใดๆ)
        editTarget_ = getEditableShopOrder_(profile.sub, phone, existingOrderId);
        if (editTarget_.error) return { success: false, error: editTarget_.error, editBlocked: true };
        var refundedPoints_ = reverseRedeemedPointsForOrder_(profile.sub, existingOrderId);
        if (refundedPoints_ > 0) memberPoints += refundedPoints_;
      }
    }
    // ⚡ (31/10/69) แอดมินคีย์ออเดอร์แบบ "ไม่สมัครสมาชิก" (เช่น บริษัทสั่งซื้อ) — ใช้ชื่อ/เบอร์ที่แอดมินกรอก ไม่แตะชีตสมาชิก ไม่ให้แต้ม
    if (memberRowIndex === -1 && adminExtra_ && adminExtra_.guest) {
      customerName = String(adminExtra_.guest.name || ''); phone = String(adminExtra_.guest.phone || '');
      // แอดมินแก้ไขออเดอร์ของลูกค้าที่ไม่ได้เป็นสมาชิก (ไม่มีแต้มให้คืน) — เช็กสิทธิ์แก้ไขแบบเดียวกับสมาชิก
      if (existingOrderId) {
        editTarget_ = getEditableShopOrder_(profile.sub, phone, existingOrderId);
        if (editTarget_.error) return { success: false, error: editTarget_.error, editBlocked: true };
      }
    }
    if (!phone) return { success: false, error: 'กรุณาสมัครสมาชิกก่อนค่ะ' };
    if (existingOrderId && !editTarget_) return { success: false, error: 'ไม่มีสิทธิ์แก้ไขออเดอร์นี้', editBlocked: true };
    // สิทธิ์/คูปองที่ออเดอร์เดิมจองไว้ ยังใช้กับออเดอร์ที่แก้ไขได้ (ถ้ายังไม่หมดอายุ)
    var reservedByEdit_ = editTarget_ ? promoReservedByOrder_(profile.sub, editTarget_.remark, editTarget_.bill.orderTime) : null;

    // ⚡ เพิ่ม (25/8/69) — หาระดับสมาชิกปัจจุบัน เพื่อใช้เช็คคูปองที่จำกัดเฉพาะบางระดับ
    var memberTierKeyForCoupon_ = memberRowIndex !== -1 ? resolveTierByStoredValue_(memberTierName, memberLifetimeSpend, profile.sub).key : '';

    var itemsInput;
    try { itemsInput = JSON.parse(itemsJson || '[]'); } catch (e) { return { success: false, error: 'ข้อมูลตะกร้าไม่ถูกต้อง' }; }
    if (!itemsInput.length) return { success: false, error: 'ไม่มีสินค้าในตะกร้า' };

    var productsResult = getShopProducts();
    if (!productsResult.success) return { success: false, error: 'ดึงข้อมูลสินค้าไม่สำเร็จ' };
    var priceMap = {}, weightMap = {};
    productsResult.categories.forEach(function (cat) {
      cat.variants.forEach(function (v) { priceMap[v.skuName] = v.price; weightMap[v.skuName] = v.weightG || 0; });
    });
    if (adminExtra_) adminShopApplyPrices_(priceMap, adminExtra_);
    // ⚡ (9/11/69) จำกัดจำนวนขายปลีกต่อออเดอร์ (แอดมินคีย์ออเดอร์ / ขายส่ง ไม่จำกัด)
    if (!adminExtra_ && !bulkPlan_) {
      var maxBySku_ = {};
      productsResult.categories.forEach(function (cat) { cat.variants.forEach(function (v) { if (v.maxQty > 0) maxBySku_[v.skuName] = v; }); });
      for (var mq_ = 0; mq_ < itemsInput.length; mq_++) {
        var mv_ = maxBySku_[itemsInput[mq_].name];
        if (mv_ && (parseFloat(itemsInput[mq_].qty) || 0) > mv_.maxQty) return { success: false, error: shopMaxQtyMessage_(mv_.maxQty, mv_.label) + ' (' + itemsInput[mq_].name + ')' };
      }
    }

    var subtotal = 0;
    var totalWeightG = 0;
    var items = bulkPlan_ ? bulkPlan_.items : itemsInput.map(function (item) {
      var qty = parseFloat(item.qty) || 0;
      var price = priceMap.hasOwnProperty(item.name) ? priceMap[item.name] : 0;
      subtotal += qty * price;
      totalWeightG += qty * (weightMap.hasOwnProperty(item.name) ? weightMap[item.name] : 0);
      return { name: item.name, qty: qty, price: price };
    });
    if (bulkPlan_) {
      subtotal = bulkPlan_.subtotal; totalWeightG = bulkPlan_.weight;
      items.forEach(function (it) { priceMap[it.name] = it.price; });
    }
    var shippingCost = bulkPlan_ ? 0 : calcShippingCost_(totalWeightG);
    if (adminExtra_ && adminExtra_.shipping !== null && !bulkPlan_) shippingCost = adminExtra_.shipping;

    var appliedPrivileges = getAppliedPrivileges_(profile.sub, subtotal, excludeRowIndexes, items, priceMap, shippingCost, reservedByEdit_ ? reservedByEdit_.privilegeRows : null);
    // ⚡ (4/11/69) สิทธิ์ที่ต้องใช้คะแนน (แลกด้วยคะแนน + ชำระเงิน): คะแนนไม่พอ = ไม่ใช้สิทธิ์นั้น (ห้ามใช้แคช — จุดตัดสินใจจริง)
    var reservedPointsForOrder_ = memberRowIndex !== -1 ? getPendingPointsReservedForPhone_(phone, existingOrderId) : 0;
    appliedPrivileges = privPointsGate_(appliedPrivileges, Math.max(0, memberPoints - reservedPointsForOrder_)).privileges;
    var countedCodes_ = reservedByEdit_ ? reservedByEdit_.couponCodes : null;
    var couponResults = [];
    if (couponCode) {
      var manualResult = validateCoupon_(couponCode, subtotal, items, priceMap, shippingCost, memberTierKeyForCoupon_, profile.sub,
        { orderId: existingOrderId, countedInOrder: codeInList_(couponCode, countedCodes_) });
      if (manualResult && manualResult.error) return { success: false, error: manualResult.error };
      if (manualResult) couponResults = [manualResult];
      // ⚡ แก้ (25/9/69) — โค้ดที่พิมพ์เองลดเพิ่มจากคูปองอัตโนมัติทุกใบ (กติกาเดียวกับ checkShopDiscounts)
      var rawAutoForOrder_ = findAutoCoupons_(subtotal, items, priceMap, shippingCost, memberTierKeyForCoupon_, false, countedCodes_);
      couponResults = couponResults.concat(manualResult ? withoutSameCoupon_(rawAutoForOrder_, manualResult) : rawAutoForOrder_);
    } else {
      couponResults = findAutoCoupons_(subtotal, items, priceMap, shippingCost, memberTierKeyForCoupon_, false, countedCodes_);
    }

    // เพิ่ม — กติกาเดียวกับ checkShopDiscounts: มีสิทธิพิเศษอยู่ = คูปองทุกใบตกหมด
    // ต้องทำซ้ำตรงนี้ด้วย ไม่งั้นยอดที่ตัดจริงจะไม่ตรงกับที่ลูกค้าเห็นตอนกดยืนยัน และคูปองจะโดนนับ usedCount ทิ้งฟรีๆ
    // ⚡ แก้ (29/9/69) — ใช้ช่องติ๊ก "ใช้ร่วมกับโปรอื่นได้" ของแต่ละโปร (กติกาเดียวกับ checkShopDiscounts)
    var privilegeLock_ = { locked: false, pending: false, note: '' };
    var exclOrder_ = applyPromoExclusivity_(appliedPrivileges, couponResults, items);
    appliedPrivileges = exclOrder_.privileges;
    // โค้ดที่พิมพ์เองแต่สินค้าถูกโปรอื่นจองไว้หมด: ตัดโค้ดออกเงียบๆ ไม่นับว่าใช้ (หน้าชำระเงินขึ้นคำเตือนให้เห็นแล้ว
    // เหมือนกติกาเดิมตอนสิทธิพิเศษตัดคูปอง — ไม่ปฏิเสธออเดอร์ ลูกค้าจะได้ไม่ติดกดสั่งไม่ได้)
    couponResults = exclOrder_.coupons;
    if (manualResult && !manualResult.error) manualResult = couponResults.filter(function (c) { return String(c.rowIndex) === String(manualResult.rowIndex); })[0] || null;
    applyShipFreeByNetAmount_(appliedPrivileges.concat(couponResults), subtotal);
    if (adminExtra_ && adminExtra_.shipping !== null) {   // แอดมินกรอกค่าส่งเอง = ไม่มีส่วนลดค่าส่ง (AdminShop.gs)
      appliedPrivileges = adminShopFixedShip_(appliedPrivileges);
      couponResults = adminShopFixedShip_(couponResults, manualResult ? manualResult.rowIndex : null);
    }
    // ส่วนลดค่าส่งรวมกันไม่เกินค่าส่ง (กติกาเดียวกับ checkShopDiscounts) — โค้ดที่พิมพ์เองอยู่ลำดับแรกเสมอ ไม่ถูกตัดทิ้ง
    couponResults = trimCouponShippingDiscounts_(appliedPrivileges, couponResults, shippingCost)
      .filter(function (c) { return (manualResult && String(c.rowIndex) === String(manualResult.rowIndex)) || isUsefulAutoCoupon_(c); });

    var privilegeProductDiscount = appliedPrivileges.reduce(function (sum, p) { return sum + (p.productDiscount || 0); }, 0);
    var privilegeShippingDiscount = appliedPrivileges.reduce(function (sum, p) { return sum + (p.shippingDiscount || 0); }, 0);
    var couponProductDiscount = couponResults.reduce(function (sum, c) { return sum + (c.productDiscount || 0); }, 0);
    var couponShippingDiscount = couponResults.reduce(function (sum, c) { return sum + (c.shippingDiscount || 0); }, 0);

    var nowForPromoCheck_ = new Date();
    // อ่านประวัติออเดอร์เฉพาะเมื่อมีโปรซื้อซ้ำที่ใช้ได้กับตะกร้านี้จริงเท่านั้น
    var repeatCandidate_ = bulkPlan_ ? null : getActiveRepeatBonusConfig_(items, subtotal, nowForPromoCheck_);
    var priorOrdersThisMonth_ = repeatCandidate_ ? countPriorOrdersThisMonth_(phone, existingOrderId) : 0;
    var repeatConfig_ = priorOrdersThisMonth_ > 0 ? repeatCandidate_ : null;
    var repeatBonusDiscount_ = 0;
    // ใช้สิทธิ์สมาชิกที่ไม่ติ๊กใช้ร่วมได้ = ตัดส่วนลดโปรซื้อซ้ำ แต่คะแนนโบนัส/ตัวคูณยังได้ตามเดิม
    if (!exclOrder_.exclusivePrivilegeUsed && repeatConfig_ && repeatConfig_.discountValue > 0) {
      repeatBonusDiscount_ = repeatConfig_.discountType === 'percent'
        ? subtotal * repeatConfig_.discountValue / 100
        : Math.min(subtotal, repeatConfig_.discountValue);
    }
    var pointsMultiplierInfo_ = bulkPlan_ ? { multiplier: 1, productPromos: [] } : getActivePointsMultiplier_(items, subtotal, nowForPromoCheck_);

    var totalDiscount = Math.min(subtotal, privilegeProductDiscount + couponProductDiscount + repeatBonusDiscount_);
    var totalShippingDiscount = Math.min(shippingCost, privilegeShippingDiscount + couponShippingDiscount);
    var finalShippingCost = Math.max(0, shippingCost - totalShippingDiscount);
    var finalAmount = subtotal - totalDiscount + finalShippingCost;
    var adminExtraDiscount_ = adminExtra_ ? Math.min(Math.max(0, subtotal - totalDiscount), adminExtra_.extraDiscount || 0) : 0;
    if (adminExtraDiscount_ > 0) { totalDiscount += adminExtraDiscount_; finalAmount -= adminExtraDiscount_; }

    var cashDiscountOnly_ = 0;
    appliedPrivileges.forEach(function (p) { cashDiscountOnly_ += (p.productDiscount || 0); });
    couponResults.forEach(function (c) { cashDiscountOnly_ += (c.productDiscount || 0); });
    cashDiscountOnly_ += repeatBonusDiscount_ + adminExtraDiscount_;

    // แลกคะแนนเป็นส่วนลด: จองคะแนนไว้กับออเดอร์ระหว่างรอแนบสลิป แต่จะตัดคะแนนจริงตอนแนบสลิปสำเร็จเท่านั้น
    var privPointsCost_ = privPointsTotal_(appliedPrivileges);
    var availablePointsForThisOrder_ = Math.max(0, memberPoints - reservedPointsForOrder_ - privPointsCost_);
    var pointsRedeemResult_ = calcPointsRedeemDiscount_(pointsToRedeem, availablePointsForThisOrder_, Math.max(0, finalAmount), Math.max(0, subtotal - totalDiscount));
    // คะแนนที่จองกับออเดอร์นี้ = แลกเป็นส่วนลด + สิทธิ์ที่ต้องใช้คะแนน (หักจริงตอนแนบสลิป/ยืนยันรับเงิน ตามระบบเดิม)
    var pointsToReserve_ = pointsRedeemResult_.pointsUsed + privPointsCost_;
    finalAmount = Math.max(0, finalAmount - pointsRedeemResult_.discount);
    cashDiscountOnly_ += pointsRedeemResult_.discount;
    // ⚡ แก้ — ปัดเศษสตางค์ทิ้งด้วย Math.floor (ไม่ปัดขึ้น) ก่อนบันทึกลงชีต Revenue และส่งกลับไปแสดงผลที่ลูกค้า
    // เพราะออเดอร์ที่มีส่วนลด % ของแถมแบบ bogo กับสินค้าราคาไม่ลงตัว จะได้ finalAmount เป็นเศษสตางค์ (เช่น
    // 393.833) ทำให้ยอดที่บันทึกไว้กับยอดที่หน้าร้านแสดง (ซึ่งปัดเศษทิ้งฝั่ง client เหมือนกันอยู่แล้ว) ไม่ตรงกัน
    finalAmount = Math.floor(finalAmount);

    // ⚡ เพิ่ม (19/9/69) — เก็บเงินปลายทาง: เช็คสิทธิ์ซ้ำฝั่ง backend เสมอ ไม่เชื่อค่าที่ส่งมาจากหน้าเว็บ
    // (กันคนแก้หน้าเว็บเองแล้วสั่งซื้อทั้งที่ร้านปิดรับ/ถูกบล็อก/ยอดไม่เข้าเงื่อนไข) แล้วค่อยบวกค่าธรรมเนียม
    // ⚡ (5/11/69) Pre-order: สินค้า Pre-order จ่ายมัดจำตอนสั่ง ส่วนที่เหลือ (ค้างชำระ) จ่ายเมื่อพร้อมส่ง — ยอดทั้งบิลไม่เปลี่ยน
    var preorderInfo_ = preorderCalc_(items, bulkPlan_ ? null : getPreorderConfig_(), adminExtra_ && Array.isArray(adminExtra_.preorder) ? adminExtra_.preorder : null, finalAmount,
      { entries: appliedPrivileges.concat(couponResults), whole: repeatBonusDiscount_ + adminExtraDiscount_, points: pointsRedeemResult_.discount, ship: finalShippingCost });
    // ⚡ (9/11/69) Pre-order แต่ลูกค้าเลือก "จ่ายเต็มจำนวน" (สินค้าในตะกร้าติด preFull / แอดมินติ๊ก) = ไม่มียอดค้าง ยังนับเป็น Pre-order
    var preFull_ = false;
    try { preFull_ = !!(adminExtra_ && adminExtra_.preFull) || JSON.parse(itemsJson || '[]').some(function (it) { return it && it.preFull; }); } catch (pfE) {}
    if (preFull_ && preorderInfo_.lines.length) { preorderInfo_.fullPay = true; preorderInfo_.balance = 0; }
    if ((preorderInfo_.balance > 0 || preorderInfo_.fullPay) && String(paymentMethod || '') === 'cod') return { success: false, error: 'ออเดอร์ที่มีสินค้า Pre-order ชำระแบบเก็บเงินปลายทางไม่ได้ กรุณาเลือกโอน/พร้อมเพย์ หรือบัตร' };
    var isCodOrder = String(paymentMethod || '') === 'cod';
    var codFee = 0;
    if (isCodOrder) {
      var codEligibility_ = evaluateCodEligibility_(profile.sub, memberTierKeyForCoupon_, finalAmount);
      if (!codEligibility_.allowed) return { success: false, error: codEligibility_.reason };
      codFee = calcCodFee_(finalAmount);
      finalAmount = finalAmount + codFee;
    }
    // ⚡ เพิ่ม (8/10/69) — ชำระด้วยบัตร: เช็คซ้ำฝั่ง backend เหมือนเก็บเงินปลายทาง แล้วบวกค่าธรรมเนียม (ถ้าตั้งไว้)
    var isCardOrder = String(paymentMethod || '') === 'card';
    var cardFee = 0;
    if (isCardOrder) {
      var cardEligibility_ = evaluateCardEligibility_(finalAmount, null, phone);
      if (!cardEligibility_.allowed) return { success: false, error: cardEligibility_.reason };
      // ⚡ (9/11/69) Pre-order: ค่าธรรมเนียมคิดจากยอดที่รูดบัตรตอนนี้เท่านั้น (ไม่รวมส่วนค้างชำระ — ส่วนนั้นคิดตอนจ่ายจริงใน Preorder.gs)
      cardFee = calcCardFee_(Math.max(0, finalAmount - (preorderInfo_.balance || 0)));
      finalAmount = finalAmount + cardFee;
    }

    var sheet = ensureRevenueSheet_();
    // เรียกทุกออเดอร์ (ไม่ใช่เฉพาะ COD) เพราะแถวที่เขียนลงชีตกว้าง 34 คอลัมน์เท่ากันหมดแล้ว
    // ถ้าชีตยังมีคอลัมน์ไม่ถึง AH การเขียนจะพังทั้งออเดอร์ปกติด้วย
    ensureRevenueCodColumns_(sheet);

    var isEditingExistingOrder = false;
    var oldFinalAmount = 0;
    var revenueId;
    // ⚡ แก้ (8/10/69) — แก้ไขออเดอร์: เขียนทับแถวเดิมของออเดอร์ ณ ตำแหน่งเดิม (ไม่ลบแล้วไปต่อท้ายชีต)
    // เลขบิลเดิมจึงยังเรียงอยู่ในลำดับเดิม ไม่โผล่แทรกท้ายชีตปนกับเลขใหม่ (แบบเดียวกับแก้ไขบิลใน Revenue Spunky Online)
    var editSpan_ = null;
    if (existingOrderId) {
      oldFinalAmount = getOrderFinalAmount_(sheet, existingOrderId);
      editSpan_ = findOrderRowSpan_(sheet, existingOrderId);
      if (editSpan_) {
        revenueId = existingOrderId;
        isEditingExistingOrder = true;
      } else {
        revenueId = generateShopRevenueId_(sheet);
      }
    } else {
      revenueId = generateShopRevenueId_(sheet);
    }
    var timestamp = new Date();
    var startRow = editSpan_ ? editSpan_.start : sheet.getLastRow() + 1;

    applyGiftChoices_(appliedPrivileges, couponResults, giftChoices); // ⚡ เพิ่ม (1/10/69) — รสของแถมที่ลูกค้าเลือก
    var paymentLabel = isCodOrder
      ? COD_PAYMENT_LABEL_
      : isCardOrder ? CARD_PAYMENT_LABEL_
      : (paymentMethod === 'promptpay' ? 'พร้อมเพย์ (LINE Shop)' : 'โอนเงินธนาคาร (LINE Shop)');
    if (adminExtra_ && adminExtra_.paymentLabel) paymentLabel = adminExtra_.paymentLabel;
    var discountNoteParts = [];
    var freebieNoteParts = [];
    var physicalFreebieNoteParts = [];
    appliedPrivileges.forEach(function (p) {
      if (p.discount > 0) discountNoteParts.push('สิทธิ์: ' + p.name + ' (-' + Math.round(p.discount) + ')');
      if (p.type === 'bogo' && p.freeQtyGranted > 0) freebieNoteParts.push(p.name + ' (ลดราคา ' + p.freeQtyGranted + ' ชิ้น)');
      var physicalNote_ = physicalFreebieNotePart_(p.name, p); // ⚡ แก้ (1/10/69) — รวมของแถมโปรขายราคาพิเศษ
      if (physicalNote_) physicalFreebieNoteParts.push(physicalNote_);
    });
    couponResults.forEach(function (c) {
      if (c.discount > 0) discountNoteParts.push('คูปอง: ' + c.code + ' (-' + Math.round(c.discount) + ')');
      if (c.type === 'bogo' && c.freeQtyGranted > 0) freebieNoteParts.push(c.code + ' (ลดราคา ' + c.freeQtyGranted + ' ชิ้น)');
      var physicalNote_ = physicalFreebieNotePart_(c.code, c);
      if (physicalNote_) physicalFreebieNoteParts.push(physicalNote_);
    });
    if (repeatConfig_) {
      if (repeatBonusDiscount_ > 0) discountNoteParts.push('ซื้อซ้ำเดือนนี้: ' + repeatConfig_.name + ' (-' + Math.round(repeatBonusDiscount_) + ')');
      if (repeatConfig_.bonusPoints > 0) discountNoteParts.push('ซื้อซ้ำเดือนนี้: ' + repeatConfig_.name + ' (+' + repeatConfig_.bonusPoints + ' แต้ม)');
    }
    if (pointsMultiplierInfo_.multiplier > 1) discountNoteParts.push('คูณแต้ม: ' + pointsMultiplierInfo_.name + ' (x' + pointsMultiplierInfo_.multiplier + ')');
    pointsMultiplierInfo_.productPromos.forEach(function (p) {
      if (p.multiplier > pointsMultiplierInfo_.multiplier) discountNoteParts.push('คูณแต้ม: ' + p.name + ' (x' + p.multiplier + ' เฉพาะสินค้าโปร)');
    });
    // ของแถมฟรี/ส่วนลดท้ายบิลที่แอดมินให้เอง — รูปแบบเดียวกับคีย์ออเดอร์มือแบบเดิม (การ์ดกลุ่มแอดมิน/รายงานเห็นที่มาของยอดลด)
    var adminFreeRows_ = [];
    if (adminExtra_) {
      adminExtra_.freeItems.forEach(function (f) {
        var fp = priceMap.hasOwnProperty(f.name) ? priceMap[f.name] : 0;
        adminFreeRows_.push({ name: f.name, qty: f.qty, price: fp });
        discountNoteParts.push('แถมฟรี: ' + f.name + ' x' + f.qty + ' (-' + Math.round(f.qty * fp * 100) / 100 + ')');
        freebieNoteParts.push(String(f.name).replace(/,/g, ' ') + ' x' + f.qty + ' (แถมฟรีจากร้าน)');
      });
      if (adminExtraDiscount_ > 0) discountNoteParts.push('ส่วนลดท้ายบิล: ลดพิเศษจากร้าน (-' + Math.round(adminExtraDiscount_ * 100) / 100 + ')');
    }
    if (pointsRedeemResult_.pointsUsed > 0) {
      discountNoteParts.push('แลกคะแนน: ' + pointsRedeemResult_.pointsUsed + ' คะแนน (-' + Math.round(pointsRedeemResult_.discount) + ')');
    }
    appliedPrivileges.forEach(function (p) {
      if (p.pointsCost && p.productDiscount > 0) discountNoteParts.push('ใช้คะแนนแลกสิทธิ์: ' + cleanPriceGiftText_(p.name) + ' ' + p.pointsCost + ' คะแนน');
    });
    var shippingLine = ((adminExtra_ && adminExtra_.shipCod) || bulkPlan_) ? ('ค่าจัดส่ง: ' + SHIP_COD_NOTE_)
      : totalShippingDiscount > 0
      ? ('ค่าจัดส่ง: ' + Math.round(shippingCost) + ' บาท ลด ' + Math.round(totalShippingDiscount) + ' บาท เหลือ ' + Math.round(finalShippingCost) + ' บาท')
      : ('ค่าจัดส่ง: ' + Math.round(finalShippingCost) + ' บาท');
    // ค่าธรรมเนียมเก็บเงินปลายทางบวกรวมไปกับค่าจัดส่งในคอลัมน์ H เพื่อให้ยอดในชีตบวกกันได้ลงตัวเหมือนเดิม
    // (Amount + Delivery = Bill Total) แต่เขียนแยกไว้ในหมายเหตุให้เห็นชัดว่ามาจากค่าธรรมเนียมเท่าไร
    if (codFee > 0) shippingLine += ' + ค่าธรรมเนียมเก็บเงินปลายทาง ' + Math.round(codFee) + ' บาท';
    if (cardFee > 0) shippingLine += ' + ค่าธรรมเนียมชำระด้วยบัตร ' + Math.round(cardFee) + ' บาท';
    var deliveryColValue_ = finalShippingCost + codFee + cardFee;
    var purchaseReferrerCodeClean_ = String(purchaseReferrerCode || '').trim();
    var remark = shippingLine + ' (น้ำหนักรวม ' + totalWeightG + ' กรัม) | ' + (isCodOrder ? COD_REMARK_PENDING_ : 'รอแนบสลิป - LINE Shop')
      + (discountNoteParts.length ? ' | ' + discountNoteParts.join(', ') : '')
      + (pointsToReserve_ > 0 ? ' | 🎯 คะแนนรอหัก: ' + pointsToReserve_ + ' คะแนน (-฿' + Math.round(pointsRedeemResult_.discount) + ')' : '')
      + (preorderInfo_.balance > 0 || preorderInfo_.fullPay ? ' | ' + preorderRemarkToken_(preorderInfo_) : '')
      + (bulkPlan_ ? ' | ' + bulkPlan_.token : '')
      + (freebieNoteParts.length ? ' | 🎁 แถม (ลดราคาแล้ว): ' + freebieNoteParts.join(', ') : '')
      + (physicalFreebieNoteParts.length ? ' | 📦 ต้องหยิบของแถมเพิ่ม: ' + physicalFreebieNoteParts.join(', ') : '')
      + (purchaseReferrerCodeClean_ ? ' | 🤝 รหัสแนะนำซื้อ: ' + purchaseReferrerCodeClean_ : '');

    var campaignNameParts = appliedPrivileges.map(function (p) { return p.name; });
    couponResults.forEach(function (c) { campaignNameParts.push(c.code); });
    var campaignValue = campaignNameParts.join(' + ');

    // ⚡ เพิ่ม (19/9/69) — ค่าเฉพาะของออเดอร์เก็บเงินปลายทาง:
    //   • คอลัมน์ K (Slip1) ใส่ข้อความกำกับไว้แทนลิงก์สลิป (แนวเดียวกับออเดอร์ยอด 0 บาทที่ทำอยู่เดิม) เพื่อให้
    //     หน้า "รอแนบสลิป" ของลูกค้าไม่ไปหยิบออเดอร์นี้มาแสดง และประวัติการสั่งซื้อยังเห็นออเดอร์นี้ตามปกติ
    //   • คอลัมน์ AE (วันที่ชำระเงิน) ใส่เวลาที่สั่งซื้อไปเลย = รับรู้ยอดขายทันทีตั้งแต่วันที่สั่ง (ดูหมายเหตุ
    //     ที่หัวข้อ COD ด้านบน) — เงินเข้าจริงดูที่ AH ซึ่งจะถูกเขียนตอนแอดมินกดยืนยันว่าเก็บเงินได้แล้ว
    var codSlipValue_ = isCodOrder ? COD_SLIP_PLACEHOLDER_ : '';
    var codPaymentDateValue_ = isCodOrder ? timestamp : '';
    var codStatusValue_ = isCodOrder ? COD_STATUS_PENDING_ : '';

    var rows = [];
    items.forEach(function (item, idx) {
      var amt = item.qty * item.price;
      var itemDiscount = subtotal > 0 ? Math.round(totalDiscount * (amt / subtotal) * 100) / 100 : 0;
      if (idx === 0) {
        rows.push([
          revenueId, timestamp, item.name, item.qty, item.price, itemDiscount, amt - itemDiscount,
          deliveryColValue_, finalAmount, paymentLabel, codSlipValue_, '', '',
          customerName, phone, 'LINE Shop (อัตโนมัติ)', bulkPlan_ ? BULK_AD_ : shopAdForOrder_(adminExtra_, stockCheck_), campaignValue,
          'สมาชิก LINE', remark, '', '', timestamp, provinceValue,
          address, '', '', '', '', '', codPaymentDateValue_, profile.sub, // ⚡ แก้ (1/9/69) — ย้าย LINE UID จากคอลัมน์ Z (ชนกับ "วันที่พิมพ์ใบจัดส่ง" ของ Revenue Spunky Online) มาไว้คอลัมน์ AF แทน (ถัดจากวันที่ชำระเงินที่ว่างอยู่)
          codStatusValue_, '' // ⚡ เพิ่ม (19/9/69) — AG สถานะเก็บเงินปลายทาง / AH วันที่ได้รับเงินปลายทาง (ว่างทั้งคู่ถ้าไม่ใช่ออเดอร์ COD)
        ]);
      } else {
        rows.push(['', '', item.name, item.qty, item.price, itemDiscount, amt - itemDiscount, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '']); // ⚡ แก้ (19/9/69) — ขยายจาก 32 เป็น 34 คอลัมน์ (A-AH) ให้ตรงกับ setValues ด้านล่าง กันบั๊ก 'จำนวนคอลัมน์ไม่ตรง' ตอนออเดอร์มีมากกว่า 1 รายการ
      }
    });

    adminFreeRows_.forEach(function (f) {
      var freeRow_ = [];
      for (var ci_ = 0; ci_ < REVENUE_TOTAL_COLS_; ci_++) freeRow_.push('');
      freeRow_[2] = f.name; freeRow_[3] = f.qty; freeRow_[4] = f.price; freeRow_[5] = f.qty * f.price; freeRow_[6] = 0;
      rows.push(freeRow_);
    });

    // แก้ไขออเดอร์: จำนวนรายการเปลี่ยน -> เพิ่ม/ลบเฉพาะแถวส่วนต่างต่อจากแถวของออเดอร์นี้ แล้วเขียนทับ
    if (editSpan_ && rows.length > editSpan_.count) {
      sheet.insertRowsAfter(editSpan_.start + editSpan_.count - 1, rows.length - editSpan_.count);
    } else if (editSpan_ && rows.length < editSpan_.count) {
      sheet.deleteRows(editSpan_.start + rows.length, editSpan_.count - rows.length);
    }
    // ⚡ แก้ (perf) — คอลัมน์ 2 (B) กับ 23 (W) ใช้รูปแบบวันที่เหมือนกัน รวมเป็นการยิงรอบเดียวด้วย getRangeList
    var endRow_ = startRow + rows.length - 1;
    sheet.getRange(startRow, 15, rows.length, 1).setNumberFormat('@STRING@');
    sheet.getRangeList(['B' + startRow + ':B' + endRow_, 'W' + startRow + ':W' + endRow_,
                        'AE' + startRow + ':AE' + endRow_, 'AH' + startRow + ':AH' + endRow_])
         .setNumberFormat('dd/MM/yyyy HH:mm:ss');
    sheet.getRange(startRow, 1, rows.length, REVENUE_TOTAL_COLS_).setValues(rows);
    if (purchasePurpose !== undefined && purchasePurpose !== null && (purposeRes_.value || isEditingExistingOrder)) writePurchasePurpose_(sheet, startRow, purposeRes_.value);
    // ⚡ (16/10/69) ตัดสต๊อกอัตโนมัติ · ⚡ (31/10/69) ยังไม่จ่าย (ไม่ใช่ปลายทาง / ยอด 0) = จดไว้ ตัดตอนแนบสลิป/จ่ายบัตร (ShopStock.gs)
    var stockItems_ = bulkPlan_ ? bulkPlan_.stockJson : (adminExtra_ && adminExtra_.stockItemsJson ? adminExtra_.stockItemsJson : itemsJson);
    var payNow_ = isCodOrder || finalAmount <= 0;
    if (!payNow_ && (!isEditingExistingOrder || shopStockIsDeferred_(revenueId)) && shopStockDefer_(revenueId, stockItems_)) { /* รอชำระ */ }
    else shopStockApply_(revenueId, stockCheck_.plan, isEditingExistingOrder);

    // ⚡ แก้ (perf) — เดิมยิงเขียนชีตแยก 1 รอบต่อสิทธิ์ 1 ใบ (ลูกค้าที่ใช้สิทธิ์หลายใบพร้อมกันยิ่งรอนาน)
    // เปลี่ยนมาใช้ getRangeList().setValue() ซึ่งเซ็ตค่าเดียวกันให้ทุกช่องพร้อมกันในการยิงรอบเดียว
    if (appliedPrivileges.length) {
      var privCells_ = appliedPrivileges.map(function (p) { return 'H' + p.rowIndex; });
      ensurePrivilegesSheet_().getRangeList(privCells_).setValue(false);
      // บันทึกวันที่ใช้สิทธิ์จริงแยกไว้คอลัมน์ Q (17) — ต่างจากคอลัมน์ "เปิดใช้งาน" (H) ที่ถูกปิดได้จาก
      // หลายสาเหตุ (ลูกค้าใช้สิทธิ์จริง, แอดมินปิดเอง, แอดมินปิดทั้งชุดหลังโปรหมดเวลา) คอลัมน์นี้เขียน
      // เฉพาะกรณีลูกค้าใช้สิทธิ์จริงตอนสั่งซื้อเท่านั้น ให้แดชบอร์ดแยก "ใช้แล้ว" ออกจาก "หมดอายุ/ปิดโดย
      // แอดมิน" ได้ตรง ๆ — ใช้คอลัมน์ Q ไม่ใช่ P เพราะคอลัมน์ P มีข้อมูล "ประกาศโปรใหม่แล้ว" อยู่แล้ว
      //
      // ⚠️ เช็คหัวคอลัมน์ Q สด ๆ ก่อนเขียนทุกครั้ง — ถ้าไม่ตรงกับที่ตั้งใจไว้ (เช่น มีคนเอาคอลัมน์นี้ไปใช้
      // เก็บอย่างอื่นในอนาคตโดยที่โค้ดจุดนี้ไม่ได้ถูกแก้ตาม) จะข้ามการเขียนไปเฉย ๆ ไม่เขียนทับข้อมูลเดิม
      // และไม่ทำให้ออเดอร์ล้มเหลว (แลกกับการที่ยอด "ใช้แล้ว" ในแดชบอร์ดจะไม่นับรายการนั้น ซึ่งปลอดภัยกว่า)
      var privSheetForUsage_ = ensurePrivilegesSheet_();
      var qHeader_ = String(privSheetForUsage_.getRange(1, 17).getValue() || '').trim();
      if (qHeader_ === 'ใช้สิทธิ์เมื่อ') {
        var usedAtCells_ = appliedPrivileges.map(function (p) { return 'Q' + p.rowIndex; });
        privSheetForUsage_.getRangeList(usedAtCells_).setValue(new Date());
      }
    }

    if (memberRowIndex > 0) {
      memberSheet.getRange(memberRowIndex, 8, 1, 2).setValues([[address, provinceValue]]);
    }

    // ⚡ แก้ (perf) — เดิมยิงอ่าน 1 รอบ + เขียน 1 รอบ ต่อคูปอง 1 ใบ เปลี่ยนมาอ่านช่วงที่ครอบคลุมทุกใบรวดเดียว
    // แล้วค่อยเขียนทีละใบ (เขียนเฉพาะช่องของคูปองที่ใช้จริง ไม่ไปแตะแถวคูปองอื่นที่คั่นอยู่ระหว่างกลาง)
    // ⚡ แก้ (4/10/69) — แก้ไขออเดอร์: นับเฉพาะคูปองที่เพิ่งใช้ใหม่ (ใบที่ออเดอร์เดิมนับไปแล้วไม่นับซ้ำ)
    var couponsToCount_ = isEditingExistingOrder
      ? couponResults.filter(function (c) { return !codeInList_(c.code, countedCodes_); })
      : couponResults;
    if (couponsToCount_.length) {
      var couponSheet = ensureCouponsSheet_();
      var couponRows_ = couponsToCount_.filter(function (c) { return c.rowIndex; })
                                     .map(function (c) { return parseInt(c.rowIndex, 10); });
      if (couponRows_.length) {
        var minCouponRow_ = Math.min.apply(null, couponRows_);
        var maxCouponRow_ = Math.max.apply(null, couponRows_);
        var usedCounts_ = couponSheet.getRange(minCouponRow_, 6, maxCouponRow_ - minCouponRow_ + 1, 1).getValues();
        couponRows_.forEach(function (r) {
          var idx_ = r - minCouponRow_;
          var next_ = (parseInt(usedCounts_[idx_][0], 10) || 0) + 1;
          usedCounts_[idx_][0] = next_;
          couponSheet.getRange(r, 6).setValue(next_);
        });
      }
    }
    // ⚡ เพิ่ม (25/9/69) — โค้ดเฉพาะผู้รับ: จำว่าลูกค้าคนนี้ใช้กับออเดอร์ไหน (ทำทั้งตอนสั่งใหม่และตอนแก้ไขออเดอร์เดิม)
    recordAudienceCouponUse_(couponResults, profile.sub, revenueId);
    // ⚡ เพิ่ม (4/10/69) — แก้ไขออเดอร์แล้วไม่ได้ใช้สิทธิ์/คูปองที่เคยจองไว้: คืนให้ลูกค้า (เฉพาะที่ยังไม่หมดอายุ)
    var editChanges_ = null;
    if (isEditingExistingOrder && reservedByEdit_) {
      var editDiff_ = diffReservedPromos_(reservedByEdit_, appliedPrivileges, couponResults);
      releaseReservedPromos_(editDiff_, profile.sub, revenueId);
      editChanges_ = { orderId: revenueId, oldAmount: oldFinalAmount, lost: editDiff_.lost, returned: editDiff_.returned };
    }

    var tierBeforeOrder = resolveTierByStoredValue_(memberTierName, memberLifetimeSpend, profile.sub);
    var pointsEarned = bulkPlan_ ? bulkPlan_.points : calcShopOrderPoints_(pointsBaseAmount_(finalAmount, deliveryColValue_), pointsMultiplierInfo_, tierBeforeOrder.pointMultiplier, repeatConfig_);

    var promoNoteParts_ = pointsMultiplierNoteParts_(pointsMultiplierInfo_);
    if (repeatConfig_ && repeatConfig_.multiplier > 1) promoNoteParts_.push('ซื้อซ้ำคูณแต้ม x' + repeatConfig_.multiplier + ' (' + repeatConfig_.name + ')');
    if (repeatConfig_ && repeatConfig_.bonusPoints > 0) promoNoteParts_.push('โบนัสซื้อซ้ำ +' + repeatConfig_.bonusPoints + ' แต้ม (' + repeatConfig_.name + ')');
    var promoNote_ = promoNoteParts_.length ? ('— รวม ' + promoNoteParts_.join(', ')) : '';

    // ยอด 0 บาทไม่มีขั้นตอนแนบสลิป จึงถือว่าสำเร็จทันทีและตัดคะแนนในจุดนี้
    if (finalAmount <= 0 && pointsToReserve_ > 0 && memberRowIndex !== -1) {
      memberPoints = Math.max(0, memberPoints - pointsToReserve_);
      memberSheet.getRange(memberRowIndex, 6).setValue(memberPoints);
      logPointsTransaction_(profile.sub, 'redeem', '[' + revenueId + '] ' + (privPointsCost_ > 0 ? 'ใช้คะแนนแลกสิทธิ์' + (pointsRedeemResult_.pointsUsed > 0 ? '/' : '') : '') + (pointsRedeemResult_.pointsUsed > 0 ? 'แลกคะแนนเป็นส่วนลด ' + Math.round(pointsRedeemResult_.discount) + ' บาท' : ''), -pointsToReserve_, memberPoints);
    }

    if (finalAmount <= 0) {
      if (isEditingExistingOrder) {
        var oldPointsFromLog = deleteExistingOrderPointsLog_(profile.sub, existingOrderId);
        var amountDelta = finalAmount - oldFinalAmount;
        var pointsBalanceAfterReversal = Math.max(0, memberPoints - oldPointsFromLog);
        var newPointsBalance = Math.max(0, pointsBalanceAfterReversal + pointsEarned);
        var newLifetimeSpendAdjusted = Math.max(0, memberLifetimeSpend + amountDelta);

        memberSheet.getRange(memberRowIndex, 6).setValue(newPointsBalance);
        memberSheet.getRange(memberRowIndex, 12).setValue(newLifetimeSpendAdjusted);
        if (pointsEarned > 0) {
          logPointsTransaction_(profile.sub, 'earn', '[' + revenueId + '] ได้รับจากการสั่งซื้อ (ยอด ' + Math.round(finalAmount) + ' บาท)' + (promoNote_ ? ' ' + promoNote_ : ''), pointsEarned, newPointsBalance);
        }

        var newTierAfterEdit = resolveTierNoDowngrade_(memberTierName, newLifetimeSpendAdjusted, newPointsBalance);
        if (newTierAfterEdit.key !== memberTierName && newTierAfterEdit.name !== memberTierName) {
          memberSheet.getRange(memberRowIndex, 7).setValue(newTierAfterEdit.key);
        }

        pointsEarned = pointsEarned - oldPointsFromLog;
      } else {
        addPointsAndCheckRewards_(profile.sub, pointsEarned, finalAmount, memberRowIndex, memberPoints, memberLifetimeSpend, memberTierName, revenueId, promoNote_);
      }
    }

    var immediateNotifyData_ = null;
    var skipSlipUpload = false;
    if (finalAmount <= 0) {
      skipSlipUpload = true;
      try {
        sheet.getRange(startRow, 11).setValue('ไม่มีค่าใช้จ่าย (ยอด 0 บาท)');
        sheet.getRange(startRow, 20).setValue('เสร็จสมบูรณ์ (ยอด 0 บาท) - LINE Shop');
        immediateNotifyData_ = { revenueId: revenueId, paymentLabel: paymentLabel, lineUid: profile.sub };
      } catch (zeroErr) {
        Logger.log('createShopOrder: เตรียมข้อมูลแจ้งเตือนออเดอร์ยอด 0 บาทไม่สำเร็จ: ' + zeroErr.toString());
      }
      // ⚡ เพิ่ม (25/8/69) — ออเดอร์ยอด 0 บาทถือว่า "ซื้อสำเร็จ" ทันที เช็คให้รางวัลแนะนำเพื่อนได้เลย
      // (ถ้าทริกเกอร์ตั้งเป็น "ซื้อครั้งแรก" — ถ้าตั้งเป็น "ตอนสมัคร" ฟังก์ชันนี้จะข้ามให้เองอัตโนมัติ)
      try {
        checkAndGrantReferralOnFirstPurchase_(profile.sub, subtotal, items);
      } catch (refPurchErr) {
        Logger.log('createShopOrder: เช็ครางวัลแนะนำเพื่อนไม่สำเร็จ: ' + refPurchErr.toString());
      }
      // ⚡ เพิ่ม (25/8/69) — เช็ค "แนะนำเพื่อนซื้อสินค้า" ด้วย (คนละระบบกับด้านบน ถ้ามีรหัสส่งมา)
      try {
        checkAndGrantPurchaseReferral_(purchaseReferrerCodeClean_, profile.sub, revenueId, subtotal, items);
      } catch (purchRefErr) {
        Logger.log('createShopOrder: เช็ครางวัลแนะนำซื้อสินค้าไม่สำเร็จ: ' + purchRefErr.toString());
      }
    }

    // ⚡ เพิ่ม (19/9/69) — ออเดอร์เก็บเงินปลายทางไม่มีขั้นตอนแนบสลิป ถือว่าสั่งซื้อเสร็จสมบูรณ์ทันที จึงแจ้ง
    // ลูกค้าและกลุ่มแอดมินได้เลย (แอดมินต้องเห็นตั้งแต่ตอนแพ็คว่าบิลนี้ต้องเก็บเงินปลายทางกี่บาท) — แต่ยัง
    // ไม่ให้แต้ม/ยอดซื้อสะสม/รางวัลแนะนำเพื่อน และยังไม่ตัดคะแนนที่ลูกค้าเลือกแลก (คะแนนถูก "กันไว้" กับ
    // ออเดอร์นี้เหมือนออเดอร์ที่รอแนบสลิป) จนกว่าจะเก็บเงินได้จริง — ดู confirmCodPayment
    if (isCodOrder && finalAmount > 0) {
      skipSlipUpload = true;
      immediateNotifyData_ = { revenueId: revenueId, paymentLabel: paymentLabel, lineUid: profile.sub };
    }

    invalidatePendingPointsCache_(phone); // เพิ่งจองคะแนนก้อนใหม่ลงชีต ตัวเลขที่แคชไว้ใช้ไม่ได้แล้ว
    var finalReturnPayload_ = { success: true, orderId: revenueId, subtotal: subtotal, discount: totalDiscount, cashDiscount: cashDiscountOnly_, shippingCost: deliveryColValue_, codFee: codFee, isCod: isCodOrder, cardFee: cardFee, isCard: isCardOrder, totalAmount: finalAmount, pointsEarned: pointsEarned, skipSlipUpload: skipSlipUpload, freebieItems: freebieNoteParts, physicalFreebieItems: physicalFreebieNoteParts, discountDetail: discountNoteParts, pointsRedeemed: pointsRedeemResult_.pointsUsed, pointsRedeemDiscount: pointsRedeemResult_.discount, isEdit: isEditingExistingOrder, editChanges: editChanges_,
      preorderBalance: preorderInfo_.balance, payNow: Math.max(0, finalAmount - preorderInfo_.balance) };
  } catch (e) {
    return { success: false, error: e.toString() };
  } finally {
    lock.releaseLock();
  }
  shopStockSyncMasterIfDirty_();

  if (immediateNotifyData_) {
    try {
      var billInfoNow_ = getBillDataForNotify_(sheet, startRow);
      notifyBuyerOrderConfirmation_(immediateNotifyData_.lineUid, immediateNotifyData_.revenueId, billInfoNow_.items, immediateNotifyData_.paymentLabel, billInfoNow_.subtotal, billInfoNow_.discountTotal, billInfoNow_.shippingCost, billInfoNow_.billTotal, billInfoNow_.freebieItems, billInfoNow_.physicalFreebieItems, billInfoNow_.shipCod, billInfoNow_.remark);
      notifyAdminNewOrder_(immediateNotifyData_.revenueId, billInfoNow_.customerName, billInfoNow_.phone, billInfoNow_.items, immediateNotifyData_.paymentLabel, billInfoNow_.billTotal, billInfoNow_.address, billInfoNow_.province, billInfoNow_.freebieItems, billInfoNow_.slipImageUrl, billInfoNow_.physicalFreebieItems, billInfoNow_);
    } catch (immediateNotifyErr) {
      Logger.log('createShopOrder: แจ้งเตือนออเดอร์ที่ไม่ต้องแนบสลิปไม่สำเร็จ: ' + immediateNotifyErr.toString());
    }
  } else if (finalReturnPayload_ && finalReturnPayload_.success) {
    // ⚡ เพิ่ม (3/10/69) — ออเดอร์โอน/พร้อมเพย์: ส่ง LINE หาลูกค้าทันที ให้แนบสลิป (ปุ่มพาไปหน้าแนบสลิปของ
    // ออเดอร์นี้) หรือยกเลิก — กันลูกค้าโอนแล้วส่งสลิปในแชทแทนการแนบในระบบ (กลุ่มแอดมินได้การ์ดตอนแนบสลิปตามเดิม)
    try {
      notifyBuyerPendingSlip_(profile.sub, finalReturnPayload_.orderId, items, paymentLabel, finalReturnPayload_.subtotal,
        finalReturnPayload_.discount, finalReturnPayload_.shippingCost, finalReturnPayload_.totalAmount, isEditingExistingOrder);
    } catch (pendingNotifyErr) {
      Logger.log('createShopOrder: ส่งข้อความรอแนบสลิปให้ลูกค้าไม่สำเร็จ: ' + pendingNotifyErr.toString());
    }
  }

  return finalReturnPayload_;
}

function privilegeRowsUsedByOrder_(lineUid, remark, orderTime) {
  try {
    var want = {};
    var re = /สิทธิ์:\s*([^\(]+?)\s*\(-\d/g, m;
    while ((m = re.exec(remark || '')) !== null) want[m[1].trim()] = (want[m[1].trim()] || 0) + 1;
    if (!Object.keys(want).length) return [];
    var t0 = orderTime ? new Date(orderTime).getTime() : NaN;
    if (isNaN(t0)) return [];
    var sheet = ensurePrivilegesSheet_();
    if (String(sheet.getRange(1, 17).getValue() || '').trim() !== 'ใช้สิทธิ์เมื่อ') return [];
    var rowNumbers = getKeyRowIndexCached_(sheet, 1, String(lineUid), 'privrows_', PRIVILEGE_ROWS_CACHE_TTL_, normalizeAsString_);
    if (!rowNumbers.length) return [];
    var byName = {};
    readRowsMerged_(sheet, rowNumbers, 17).forEach(function (entry) {
      var row = entry.values;
      if (row[7] === true || String(row[7]).toUpperCase() === 'TRUE') return;
      var name = String(row[1] || '').trim();
      if (!want[name] || !row[16]) return;
      var gap = Math.abs(new Date(row[16]).getTime() - t0);
      if (isNaN(gap) || gap > 24 * 3600 * 1000) return;
      (byName[name] = byName[name] || []).push({ rowIndex: entry.rowIndex, gap: gap });
    });
    var out = [];
    Object.keys(byName).forEach(function (name) {
      byName[name].sort(function (a, b) { return a.gap - b.gap; }).slice(0, want[name]).forEach(function (x) { out.push(x.rowIndex); });
    });
    return out;
  } catch (e) {
    return [];
  }
}

function getEditableShopOrder_(lineUid, phone, orderId) {
  orderId = String(orderId || '').trim();
  if (!orderId) return { error: 'ไม่พบเลขที่ออเดอร์' };
  var sheet = SpreadsheetApp.openById(REVENUE_SHEET_ID_SHOP).getSheetByName(REVENUE_SHEET_NAME_SHOP);
  var lastRow = sheet.getLastRow();
  var targetRow = -1;
  if (lastRow > 1) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === orderId) { targetRow = i + 2; break; }
    }
  }
  if (targetRow === -1) return { error: 'ไม่พบออเดอร์นี้ในระบบ' };
  if (String(sheet.getRange(targetRow, 3).getValue()) === CANCELLED_ORDER_MARK_) return { error: 'คำสั่งซื้อนี้ถูกยกเลิกไปแล้ว' };
  var bill = getBillDataForNotify_(sheet, targetRow);
  var isOwner_ = bill.lineUid ? bill.lineUid === String(lineUid) : (!!phone && bill.phone === String(phone));
  if (!isOwner_) return { error: 'ไม่มีสิทธิ์แก้ไขออเดอร์นี้' };
  if (bill.slipImageUrl) return { error: 'ออเดอร์นี้แนบสลิปแล้ว แก้ไขรายการไม่ได้ กรุณาติดต่อทีมงาน' };
  return { row: targetRow, orderId: orderId, bill: bill, remark: String(sheet.getRange(targetRow, 20).getValue() || '') };
}

function promoReservedByOrder_(lineUid, remark, orderTime) {
  var codes = [];
  var re = /คูปอง:\s*([^\(]+?)\s*\(-\d/g, m;
  while ((m = re.exec(remark || '')) !== null) codes.push(m[1].trim());
  return { privilegeRows: privilegeRowsUsedByOrder_(lineUid, remark, orderTime), couponCodes: codes };
}

function codeInList_(code, list) {
  var c = String(code || '').trim().toUpperCase();
  return !!c && (list || []).some(function (x) { return String(x).trim().toUpperCase() === c; });
}

function promoUntilText_(value) {
  if (!value) return '';
  var d = new Date(value);
  return isNaN(d.getTime()) ? '' : d.toISOString();
}

function diffReservedPromos_(reserved, appliedPrivileges, appliedCoupons) {
  var out = { lost: [], returned: [], privilegeRows: [], couponRows: [] };
  if (!reserved) return out;
  var now = new Date();
  var usedPriv_ = {};
  (appliedPrivileges || []).forEach(function (p) { usedPriv_[String(p.rowIndex)] = true; });
  if (reserved.privilegeRows.length) {
    readRowsMerged_(ensurePrivilegesSheet_(), reserved.privilegeRows, 10).forEach(function (entry) {
      if (usedPriv_[String(entry.rowIndex)]) return;
      var row = entry.values;
      var name = String(row[1] || '').trim();
      if (isExpired_(row[4], now)) {
        out.lost.push({ kind: 'privilege', name: name, reason: 'expired' });
      } else {
        out.returned.push({ kind: 'privilege', name: name, until: promoUntilText_(row[4]) });
        out.privilegeRows.push(entry.rowIndex);
      }
    });
  }
  if (reserved.couponCodes.length) {
    var usedCodes_ = (appliedCoupons || []).map(function (c) { return c.code; });
    var bundle_ = getCouponsRawBundle_();
    reserved.couponCodes.forEach(function (code) {
      if (codeInList_(code, usedCodes_)) return;
      var idx = -1;
      for (var i = 0; i < bundle_.rows.length; i++) {
        if (codeInList_(bundle_.rows[i][0], [code])) { idx = i; break; }
      }
      if (idx === -1) { out.lost.push({ kind: 'coupon', name: code, reason: 'inactive' }); return; }
      var row = bundle_.rows[idx];
      var expired_ = isExpired_(row[6], now);
      var active_ = row[7] === true || String(row[7]).toUpperCase() === 'TRUE';
      if (!expired_) out.couponRows.push(idx + 2); // ยังไม่หมดอายุ = คืนจำนวนครั้งที่ใช้
      if (expired_ || !active_) out.lost.push({ kind: 'coupon', name: code, reason: expired_ ? 'expired' : 'inactive' });
      else out.returned.push({ kind: 'coupon', name: code, until: promoUntilText_(row[6]) });
    });
  }
  return out;
}

function releaseReservedPromos_(diff, lineUid, orderId) {
  if (diff.privilegeRows.length) {
    var privSheet = ensurePrivilegesSheet_();
    privSheet.getRangeList(diff.privilegeRows.map(function (r) { return 'H' + r; })).setValue(true);
    if (String(privSheet.getRange(1, 17).getValue() || '').trim() === 'ใช้สิทธิ์เมื่อ') {
      privSheet.getRangeList(diff.privilegeRows.map(function (r) { return 'Q' + r; })).setValue('');
    }
  }
  if (diff.couponRows.length) {
    var couponSheet = ensureCouponsSheet_();
    var usedByCol_ = getCouponsRawBundle_().u + 1;
    var entry_ = String(lineUid) + '@' + String(orderId);
    diff.couponRows.forEach(function (r) {
      var countCell = couponSheet.getRange(r, 6);
      var n = parseInt(countCell.getValue(), 10) || 0;
      if (n > 0) countCell.setValue(n - 1);
      if (usedByCol_ > 0) {
        var usedCell = couponSheet.getRange(r, usedByCol_);
        var entries = parseCouponUidList_(usedCell.getValue());
        if (entries.indexOf(entry_) !== -1) usedCell.setValue(entries.filter(function (x) { return x !== entry_; }).join(','));
      }
    });
    try { CacheService.getScriptCache().removeAll([COUPONS_RAW_CACHE_KEY_, ACTIVE_COUPONS_CACHE_KEY_]); } catch (e) {}
  }
}

var DISCOUNT_NOTE_LABEL_RE_ = /^(สิทธิ์|คูปอง|ซื้อซ้ำเดือนนี้|คูณแต้ม|แลกคะแนน|แถมฟรี|ส่วนลดท้ายบิล):/;

var DISCOUNT_NOTE_SPLIT_RE_ = /,\s*(?=(?:สิทธิ์|คูปอง|ซื้อซ้ำเดือนนี้|คูณแต้ม|แลกคะแนน|แถมฟรี|ส่วนลดท้ายบิล):)/;

function parseDiscountNotesFromRemark_(remark) {
  var notes = [];
  String(remark || '').split('|').forEach(function (chunk) {
    chunk = chunk.trim();
    if (!DISCOUNT_NOTE_LABEL_RE_.test(chunk)) return;
    chunk.split(DISCOUNT_NOTE_SPLIT_RE_).forEach(function (part) {
      part = String(part).trim();
      if (part) notes.push(part);
    });
  });
  return notes;
}

function parseFreebieItemsFromRemark_(remark) {
  var m = String(remark || '').match(/🎁 แถม \(ลดราคาแล้ว\):\s*([^|]+)/);
  if (!m) return [];
  return m[1].trim().split(',').map(function (s) { return s.trim(); }).filter(Boolean);
}

function parsePhysicalFreebieItemsFromRemark_(remark) {
  var m = String(remark || '').match(/📦 ต้องหยิบของแถมเพิ่ม:\s*([^|]+)/);
  if (!m) return [];
  return m[1].trim().split(',').map(function (s) { return s.trim(); }).filter(Boolean);
}

function getBillDataForNotify_(sheet, targetRow) {
  var lastRow = sheet.getLastRow();
  var mainRow = sheet.getRange(targetRow, 1, 1, 32).getValues()[0];
  var items = [];
  if (mainRow[2]) items.push({ name: String(mainRow[2]), qty: parseFloat(mainRow[3]) || 0, price: parseFloat(mainRow[4]) || 0 });
  var discountTotal = parseFloat(mainRow[5]) || 0;

  for (var i = targetRow + 1; i <= lastRow; i++) {
    var nextId = sheet.getRange(i, 1).getValue();
    if (nextId !== '' && nextId !== null && nextId !== undefined) break;
    var row = sheet.getRange(i, 3, 1, 4).getValues()[0];
    if (row[0]) items.push({ name: String(row[0]), qty: parseFloat(row[1]) || 0, price: parseFloat(row[2]) || 0 });
    discountTotal += parseFloat(row[3]) || 0;
  }

  var subtotal = items.reduce(function (s, it) { return s + it.qty * it.price; }, 0);
  // จ่ายด้วยบัตรแล้ว: วิธีชำระที่ cardConfirmOrder_ บันทึกไว้คอลัมน์ AI (SupabaseCard.gs)
  var cardMethod = '';
  if (String(mainRow[10] || '').indexOf('ชำระด้วยบัตรแล้ว') === 0 && typeof CARD_METHOD_COL_ !== 'undefined') {
    try { if (sheet.getMaxColumns() >= CARD_METHOD_COL_) cardMethod = String(sheet.getRange(targetRow, CARD_METHOD_COL_).getValue() || ''); } catch (e) {}
  }
  return {
    items: items,
    cardMethod: cardMethod,
    customerName: String(mainRow[13] || ''),
    phone: String(mainRow[14] || ''),
    paymentLabel: String(mainRow[9] || ''),
    shippingCost: parseFloat(mainRow[7]) || 0,
    billTotal: parseFloat(mainRow[8]) || 0,
    province: String(mainRow[23] || ''),
    address: String(mainRow[24] || ''),
    discountTotal: discountTotal,
    subtotal: subtotal,
    discountNotes: parseDiscountNotesFromRemark_(mainRow[19]),
    freebieItems: parseFreebieItemsFromRemark_(mainRow[19]),
    physicalFreebieItems: parsePhysicalFreebieItemsFromRemark_(mainRow[19]),
    shipCod: String(mainRow[19] || '').indexOf('ค่าจัดส่ง: ' + SHIP_COD_NOTE_) !== -1,
    purchaseReferrerCode: parsePurchaseReferrerCodeFromRemark_(mainRow[19]),
    slipImageUrl: String(mainRow[10] || ''),
    remark: String(mainRow[19] || ''), // ⚡ (5/11/69) Pre-order: ยอดที่ต้องจ่ายตอนสั่ง = preorderPayNow_(billTotal, remark)
    orderTime: mainRow[1] || '', // คอลัมน์ B: เวลาสั่งซื้อ
    lineUid: String(mainRow[31] || '') // ⚡ คอลัมน์ AF: LINE UID ที่บันทึกไว้ตอนสั่งซื้อ (ย้ายมาจากคอลัมน์ Z เดิมเมื่อ 1/9/69 กันชนกับ Revenue Spunky Online — ออเดอร์เก่าก่อนแก้จะว่าง ให้ fallback ไปหาเบอร์โทรแทน)
  };
}

function findMemberLineUidByPhone_(phone) {
  var phoneClean = String(phone || '').replace(/[^0-9]/g, '');
  if (!phoneClean) return null;
  var sheet = ensureMembersSheet_();
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;
  var data = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
  for (var i = 0; i < data.length; i++) {
    var rowPhone = String(data[i][3] || '').replace(/[^0-9]/g, '');
    if (rowPhone && rowPhone === phoneClean) return data[i][0];
  }
  return null;
}

function uploadShopSlip(orderId, base64Data, fileName, mimeType, presetSlipValue) {
  var slipUrl;
  if (presetSlipValue) slipUrl = String(presetSlipValue);
  else try {
    Logger.log('uploadShopSlip: เริ่มทำงาน orderId="' + orderId + '"');
    var folder = DriveApp.getFolderById(SLIP_FOLDER_ID_SHOP);
    var decoded = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(decoded, mimeType, fileName);
    var file = folder.createFile(blob);
    // ⚡ แก้ (perf) — ย้าย setSharing() ไปทำตอนส่งแจ้งเตือน (finalizeSlipNotifications_) แทน
    // การเปิดสิทธิ์ให้ไฟล์ใน Drive เป็นคำสั่งที่ช้ามาก (มักกินเวลา 1-2 วินาที) และคนที่ต้องใช้ลิงก์นี้จริงๆ คือ
    // ข้อความแจ้งเตือนในไลน์กับแอดมิน ซึ่งทำงานทีหลังอยู่แล้ว ไม่มีใครต้องเปิดลิงก์ ณ วินาทีที่ลูกค้ากดยืนยัน
    // ลูกค้าจึงไม่ต้องยืนรอคำสั่งนี้เปล่าๆ (ตัว URL ไม่ต้องรอ setSharing ก็ประกอบขึ้นจาก id ได้เลย)
    slipUrl = 'https://drive.google.com/file/d/' + file.getId() + '/view';
    Logger.log('uploadShopSlip: อัปโหลดไฟล์สำเร็จ ' + slipUrl);
  } catch (uploadErr) {
    return { success: false, error: 'อัปโหลดไฟล์ไม่สำเร็จ: ' + uploadErr.toString() };
  }

  var lock = LockService.getScriptLock();
  try { lock.waitLock(30000); } catch (e) { return { success: false, error: 'ระบบมีคนอัปโหลดพร้อมกันหลายคน กรุณาลองใหม่อีกครั้ง' }; }
  var targetRow = -1;
  try {
    var sheet = ensureRevenueSheet_();
    if (sheet.getLastRow() <= 1) return { success: false, error: 'ไม่พบเลขที่ออเดอร์นี้ในระบบ' };

    targetRow = findRevenueRowByOrderId_(sheet, orderId);
    if (targetRow === -1) return { success: false, error: 'ไม่พบเลขที่ออเดอร์ "' + orderId + '" ในระบบ' };

    // ⚡ แก้ (perf) — อ่านคอลัมน์ 11-31 ของแถวนี้รวดเดียว เดิมยิงอ่านแยกกัน 3 รอบสำหรับข้อมูลแถวเดียวกัน
    // (หมายเหตุ คอลัมน์ 20, เบอร์โทร คอลัมน์ 15, วันชำระเงิน คอลัมน์ 31)
    var rowData_ = sheet.getRange(targetRow, 11, 1, 21).getValues()[0]; // index 0 = คอลัมน์ 11
    var existingRemark_ = String(rowData_[9] || '');   // คอลัมน์ 20
    var pendingPoints_ = parsePendingPointsReservation_(existingRemark_);
    // ตัดคะแนนจริง ณ เวลาที่แนบสลิปสำเร็จเท่านั้น
    if (pendingPoints_.points > 0) {
      var pendingPhone_ = String(rowData_[4] || '');   // คอลัมน์ 15
      var pendingBuyerUid_ = findMemberLineUidByPhone_(pendingPhone_);
      var pendingBuyerFound_ = pendingBuyerUid_ ? getMemberRowByUid_(pendingBuyerUid_, 6) : null;
      var pendingBuyerRow_ = pendingBuyerFound_ ? pendingBuyerFound_.rowIndex : -1;
      if (pendingBuyerRow_ === -1) return { success: false, error: 'ไม่พบข้อมูลสมาชิกสำหรับตัดคะแนนของออเดอร์นี้' };
      var pointsBeforeDeduct_ = parseInt(pendingBuyerFound_.values[5]) || 0;
      if (pointsBeforeDeduct_ < pendingPoints_.points) {
        return { success: false, error: 'คะแนนคงเหลือไม่เพียงพอสำหรับออเดอร์นี้ (ต้องใช้ ' + pendingPoints_.points + ' คะแนน, คงเหลือ ' + pointsBeforeDeduct_ + ' คะแนน)' };
      }
      var pointsAfterDeduct_ = pointsBeforeDeduct_ - pendingPoints_.points;
      invalidatePendingPointsCache_(pendingPhone_); // ตัดคะแนนจริงแล้ว คะแนนที่ "รอหัก" ของเบอร์นี้เปลี่ยนไป
      ensureMembersSheet_().getRange(pendingBuyerRow_, 6).setValue(pointsAfterDeduct_);
      logPointsTransaction_(pendingBuyerUid_, 'redeem', '[' + orderId + '] ' + (pendingPoints_.discount > 0 ? 'แลกคะแนนเป็นส่วนลด ' + Math.round(pendingPoints_.discount) + ' บาท' : 'ใช้คะแนนแลกสิทธิ์'), -pendingPoints_.points, pointsAfterDeduct_);
      existingRemark_ = existingRemark_.replace(/🎯 คะแนนรอหัก:\s*\d+\s*คะแนน\s*\(-฿[\d.]+\)/, '🎯 หักคะแนนแล้ว: ' + pendingPoints_.points + ' คะแนน (-฿' + Math.round(pendingPoints_.discount) + ')');
    }

    sheet.getRange(targetRow, 11).setValue(slipUrl);
    // บันทึกวันชำระเงินจริงครั้งแรกเมื่อแนบสลิปสำเร็จ เพื่อใช้กับรายงานชำระเงินรายวัน
    // ไม่เขียนทับวันที่เดิม หากลูกค้าอัปโหลดสลิปซ้ำภายหลัง
    // ⚡ แก้ (perf) — รู้ค่าคอลัมน์ 31 อยู่แล้วจาก rowData_ ที่อ่านรวดเดียวด้านบน ไม่ต้องยิงอ่านซ้ำอีกรอบ
    if (!rowData_[20]) {
      var payDateCell_ = sheet.getRange(targetRow, 31);
      payDateCell_.setNumberFormat('dd/MM/yyyy HH:mm:ss');
      payDateCell_.setValue(new Date());
    }
    var updatedRemark_ = existingRemark_.indexOf('รอแนบสลิป - LINE Shop') !== -1
      ? existingRemark_.replace('รอแนบสลิป - LINE Shop', 'รอตรวจสอบสลิป - LINE Shop')
      : (existingRemark_ ? (existingRemark_ + ' | รอตรวจสอบสลิป - LINE Shop') : 'รอตรวจสอบสลิป - LINE Shop');
    sheet.getRange(targetRow, 20).setValue(updatedRemark_);
  } catch (e) {
    return { success: false, error: e.toString() };
  } finally {
    lock.releaseLock();
  }

  // ⚡ แก้ (perf) — เดิมส่งไลน์แจ้งเตือนลูกค้า+แอดมิน คำนวณ/ให้คะแนน และเช็ครางวัลแนะนำเพื่อน แบบ synchronous
  // ตรงนี้เลยก่อน return ทำให้ลูกค้าต้องรอจนกว่าทุกอย่างเสร็จ (รวม LINE push API เรียก 2 รอบ) ทั้งที่ข้อมูลจริง
  // (สลิป/สถานะออเดอร์/ตัดคะแนนที่รอหัก) บันทึกเสร็จสมบูรณ์ตั้งแต่ปล่อย lock ด้านบนไปแล้ว ทำให้ลูกค้าเห็นว่า
  // "ยังบันทึกไม่เสร็จ" อยู่นานทั้งที่จริงๆ บันทึกเสร็จไปแล้ว — ย้ายส่วนแจ้งเตือน/ให้คะแนน/เช็ครางวัลไปทำผ่าน
  // trigger แยกแทน (ดู scheduleSlipFinalize_/finalizeSlipNotifications_ ด้านล่าง) ตอบกลับลูกค้าได้ทันทีที่
  // บันทึกเสร็จจริง ส่วนแจ้งเตือนจะตามมาไม่กี่วินาทีถัดไปแบบไม่ต้องรอ
  try {
    scheduleSlipFinalize_(orderId);
  } catch (scheduleErr) {
    Logger.log('uploadShopSlip: ตั้งเวลาส่งแจ้งเตือนไม่สำเร็จ: ' + scheduleErr.toString());
    logErrorToSheet_('uploadShopSlip:schedule', 'orderId="' + orderId + '" — ' + scheduleErr.toString());
  }

  return { success: true, slipUrl: slipUrl, rowIndex: targetRow };
}

var REVENUE_ORDER_PROBE_ROWS_ = 3000;

function findRevenueRowByOrderId_(sheet, orderId) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  var target = String(orderId);
  var probeStart = Math.max(2, lastRow - REVENUE_ORDER_PROBE_ROWS_ + 1);
  var probe = sheet.getRange(probeStart, 1, lastRow - probeStart + 1, 1).getValues();
  for (var i = 0; i < probe.length; i++) {
    if (String(probe[i][0]) === target) return probeStart + i;
  }
  if (probeStart === 2) return -1; // ส่องครบทั้งชีตไปแล้ว ไม่ต้องอ่านซ้ำ
  var ids = sheet.getRange(2, 1, probeStart - 2, 1).getValues();
  for (var j = 0; j < ids.length; j++) {
    if (String(ids[j][0]) === target) return j + 2;
  }
  return -1;
}

function normalizeThaiPhone_(raw) {
  var d = String(raw || '').replace(/[^0-9]/g, '');
  if (!d) return '';
  if (d.length > 10 && d.indexOf('66') === 0) d = '0' + d.substring(2);   // +66xxxxxxxxx
  if (d.length === 9 && d.charAt(0) !== '0') d = '0' + d;                 // Sheets กินเลข 0 หน้าไป
  return d;
}

  return { createShopOrder, decodeItemsB64_, uploadShopSlip, cancelShopOrder };
}
