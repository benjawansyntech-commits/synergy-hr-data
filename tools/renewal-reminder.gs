/**
 * ═══════════════════════════════════════════════════════════════
 * Synergy HR — Renewal Reminder (Google Apps Script)
 * แจ้งเตือนต่ออายุ ล่วงหน้า 60 / 30 / 7 วัน + วันหมดอายุ + เกินกำหนด
 *   → LINE ห้อง HR กลาง (สรุปรวมทุกรายการ)
 *   → LINE ส่วนตัว ถึงผู้รับผิดชอบหลัก+สำรอง (เฉพาะคนที่ลงทะเบียน LINE กับระบบวันลา)
 *   → อีเมล ถึงผู้รับผิดชอบรายคน (ถ้ามีอีเมลในระบบ)
 *
 * วิธีติดตั้ง: อยู่ในโปรเจกต์ Apps Script "Leave" เดียวกับระบบวันลา/HR Help
 * ต้องมี Script Properties: LINE_TOKEN, HR_LINE_TARGET (ของเดิม) +
 *                          SUPABASE_URL, SUPABASE_SERVICE_KEY (เพิ่มใหม่)
 * ตั้ง Trigger: checkRenewals → Time-driven → Day timer → 8-9am
 * ═══════════════════════════════════════════════════════════════
 */

var REMIND_AT = [60, 30, 7, 0];   // เตือนเมื่อเหลือกี่วัน (0 = วันหมดอายุ)
var HR_FALLBACK_EMAIL = "";       // อีเมล HR กลาง (ใส่แล้วได้รับสำเนาทุกฉบับ) — เว้นว่างได้

// ไฟล์ Google Sheet วันลา (มีแท็บ Mapping: uid | empId | timestamp) — ใช้หา LINE ของพนักงาน
var RENEWAL_SHEET_ID = "1YtIUElBKMcDsZP-SMPZATOCjuGhQ-NBIDFfQMzyPw9c";

function checkRenewals() {
  var props = PropertiesService.getScriptProperties();
  var url = props.getProperty("SUPABASE_URL");
  var key = props.getProperty("SUPABASE_SERVICE_KEY");
  if (!url || !key) throw new Error("กรุณาตั้ง SUPABASE_URL และ SUPABASE_SERVICE_KEY ใน Script Properties ก่อน");
  url = url.trim().replace(/\/+$/, "");   // ตัด / ท้ายกัน URL เพี้ยน

  var res = UrlFetchApp.fetch(url + "/rest/v1/renewal_alerts?select=*", {
    headers: { apikey: key, Authorization: "Bearer " + key },
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) throw new Error("Supabase error: " + res.getContentText());
  var items = JSON.parse(res.getContentText());

  // ── 1) LINE ห้อง HR กลาง — สรุปรวม (เกิน/หมดวันนี้/≤7 วันแจ้งทุกวัน · 30/60 แจ้งตรงรอบ) ──
  var lineItems = [];
  items.forEach(function (it) {
    var d = Number(it.days_left);
    if (d < 0) lineItems.push(rrLine("🔴 เกิน " + Math.abs(d) + " วัน", it));
    else if (d === 0) lineItems.push(rrLine("🔴 หมดวันนี้", it));
    else if (d <= 7) lineItems.push(rrLine("🟠 อีก " + d + " วัน", it));
    else if (REMIND_AT.indexOf(d) >= 0) lineItems.push(rrLine("🟡 อีก " + d + " วัน", it));
  });
  if (lineItems.length > 0) {
    var msg = "📋 แจ้งเตือนทะเบียนต่ออายุ (" + lineItems.length + " รายการ)\n" +
      "━━━━━━━━━━━━━━\n" + lineItems.join("\n\n") +
      "\n━━━━━━━━━━━━━━\nต่อแล้วอย่าลืมกด 🔄 บันทึกว่าต่อแล้ว ในแอป Synergy HR เพื่อหยุดแจ้งเตือนนะคะ";
    rrPushLine(props.getProperty("HR_LINE_TARGET"), msg);
  }

  // ── 2) แจ้งเตือนรายคน: LINE ส่วนตัว + อีเมล (ตรงรอบ 60/30/7/0 หรือเกินกำหนด) ──
  var sentLine = 0, sentEmail = 0;
  items.forEach(function (it) {
    var d = Number(it.days_left);
    if (!(d < 0 || REMIND_AT.indexOf(d) >= 0)) return;

    // (2a) LINE ส่วนตัว → ผู้รับผิดชอบหลัก + สำรอง (ไม่ส่งซ้ำถ้าเป็นคนเดียวกัน)
    var text = rrPersonalMsg(it, d);
    var ecs = [it.owner_ec, it.backup_ec].filter(function (e) { return e; });
    ecs = ecs.filter(function (e, i) { return ecs.indexOf(e) === i; });
    ecs.forEach(function (ec) {
      var uid = rrLineUidByEmpCode(ec);
      if (uid && rrPushLine(uid, text)) sentLine++;
    });

    // (2b) อีเมล → ผู้รับผิดชอบหลัก + สำรอง + HR กลาง (ถ้ามีอีเมล)
    var to = [it.owner_email, it.backup_email, HR_FALLBACK_EMAIL]
      .filter(function (e) { return e && String(e).indexOf("@") > 0; });
    to = to.filter(function (e, i) { return to.indexOf(e) === i; });
    if (to.length > 0) {
      var subj = (d < 0 ? "🔴 [เกินกำหนด " + Math.abs(d) + " วัน] " : d === 0 ? "🔴 [หมดอายุวันนี้] " : d <= 7 ? "🟠 [อีก " + d + " วัน] " : "🟡 [อีก " + d + " วัน] ") + "ต่ออายุ: " + it.name;
      try { MailApp.sendEmail({ to: to.join(","), subject: subj, body: rrEmailBody(it, d) }); sentEmail++; }
      catch (e) { Logger.log("email fail: " + e); }
    }
  });
  Logger.log("LINE ห้อง HR: " + lineItems.length + " · LINE ส่วนตัว: " + sentLine + " · Email: " + sentEmail + " · ใกล้หมดทั้งหมด: " + items.length);
}

/* ── หา LINE userId จากรหัสพนักงาน (ec) ผ่านแท็บ Mapping ของระบบวันลา ── */
function rrLineUidByEmpCode(ec) {
  if (!ec) return null;
  try {
    var sh = SpreadsheetApp.openById(RENEWAL_SHEET_ID).getSheetByName("Mapping");
    if (!sh) return null;
    var v = sh.getDataRange().getValues();   // คอลัมน์: uid | empId | timestamp
    var key = ec.toString().trim();
    for (var i = 1; i < v.length; i++) {
      if ((v[i][1] || "").toString().trim() === key) return (v[i][0] || "").toString().trim();
    }
  } catch (e) { Logger.log("mapping lookup fail: " + e); }
  return null;
}

/* ── ส่ง LINE push ไปยัง target (groupId ห้อง HR หรือ userId ส่วนตัว) ── */
function rrPushLine(target, text) {
  var token = PropertiesService.getScriptProperties().getProperty("LINE_TOKEN");
  if (!token || !target) return false;
  try {
    UrlFetchApp.fetch("https://api.line.me/v2/bot/message/push", {
      method: "post", contentType: "application/json",
      headers: { Authorization: "Bearer " + token }, muteHttpExceptions: true,
      payload: JSON.stringify({ to: target, messages: [{ type: "text", text: text.slice(0, 4900) }] }),
    });
    return true;
  } catch (e) { Logger.log("LINE fail: " + e); return false; }
}

/* ── บรรทัดสรุปต่อ 1 รายการ (ห้อง HR) ── */
function rrLine(tag, it) {
  return tag + " · " + it.name +
    (it.member_no ? " (" + it.member_no + ")" : "") +
    "\n   หมด " + it.next_due +
    (it.cost ? " · " + Number(it.cost).toLocaleString() + " บ." : "") +
    "\n   👤 " + (it.owner_name || "ยังไม่ระบุผู้รับผิดชอบ!");
}

/* ── ข้อความ LINE ส่วนตัว (ถึงผู้รับผิดชอบ) ── */
function rrPersonalMsg(it, d) {
  var head = d < 0 ? "🔴 เกินกำหนดแล้ว " + Math.abs(d) + " วัน" : d === 0 ? "🔴 หมดอายุวันนี้" : "🟠 ใกล้หมดอายุ อีก " + d + " วัน";
  return "🔔 แจ้งเตือนต่ออายุ (ถึงผู้รับผิดชอบ)\n" + head + "\n\n" +
    "รายการ: " + it.name + "\n" +
    (it.member_no ? "เลขที่/ทะเบียน: " + it.member_no + "\n" : "") +
    "วันหมดอายุ: " + it.next_due + "\n" +
    (it.cost ? "ค่าต่ออายุ: " + Number(it.cost).toLocaleString() + " บาท\n" : "") +
    "\nเมื่อต่อเรียบร้อยแล้ว เข้าแอป Synergy HR → ทะเบียนต่ออายุ → กด 🔄 บันทึกว่าต่อแล้ว";
}

/* ── เนื้อหาอีเมล ── */
function rrEmailBody(it, d) {
  return "รายการ:        " + it.name + "\n" +
    (it.provider ? "หน่วยงาน:      " + it.provider + "\n" : "") +
    (it.member_no ? "เลขที่/ทะเบียน: " + it.member_no + "\n" : "") +
    "วันหมดอายุ:    " + it.next_due + (d < 0 ? "  (เกินมาแล้ว " + Math.abs(d) + " วัน!)" : "  (เหลือ " + d + " วัน)") + "\n" +
    (it.cost ? "ค่าต่ออายุ:    " + Number(it.cost).toLocaleString() + " บาท\n" : "") +
    "ผู้รับผิดชอบ:  " + (it.owner_name || "-") + (it.backup_name ? " (สำรอง: " + it.backup_name + ")" : "") + "\n\n" +
    "เมื่อต่อเรียบร้อยแล้ว เข้าแอป Synergy HR → ทะเบียนต่ออายุ → กด 🔄 บันทึกว่าต่อแล้ว\n\n" +
    "— ระบบทะเบียนต่ออายุ Synergy HR (อีเมลอัตโนมัติ)";
}

/** ทดสอบ: ดึงข้อมูล + ส่ง LINE ทดสอบเข้าห้อง HR 1 ข้อความ (ไม่ส่งอีเมล/ไม่ส่งส่วนตัว) */
function testRenewalRun() {
  var props = PropertiesService.getScriptProperties();
  var url = (props.getProperty("SUPABASE_URL") || "").trim().replace(/\/+$/, "");
  var key = props.getProperty("SUPABASE_SERVICE_KEY");
  var res = UrlFetchApp.fetch(url + "/rest/v1/renewal_alerts?select=*", {
    headers: { apikey: key, Authorization: "Bearer " + key },
    muteHttpExceptions: true,
  });
  Logger.log("Supabase HTTP " + res.getResponseCode());
  Logger.log(res.getContentText());
  rrPushLine(props.getProperty("HR_LINE_TARGET"), "✅ ทดสอบระบบแจ้งเตือนทะเบียนต่ออายุ — เชื่อม LINE สำเร็จ! (ข้อความนี้ส่งจากปุ่มทดสอบ)");
}
