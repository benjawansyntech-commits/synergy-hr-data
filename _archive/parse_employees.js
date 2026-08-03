const XLSX = require('xlsx');
const fs = require('fs');

// Parsed from user's list — 54 employees
const employees = [
  { no: 1,  title: "Mr.",   first: "Niti",         last: "Mekmok" },
  { no: 2,  title: "Ms.",   first: "Rassamee",     last: "Suebchompoo" },
  { no: 3,  title: "Mr.",   first: "Pornchai",     last: "Phutonglong" },
  { no: 4,  title: "Ms.",   first: "Wanwisa",      last: "Pasanam" },
  { no: 5,  title: "Mr.",   first: "Chirawat",     last: "Kongsab" },
  { no: 6,  title: "Mr.",   first: "Thanakit",     last: "Prachumpob" },
  { no: 7,  title: "Ms.",   first: "Wilaiwan",     last: "Kitiphong" },
  { no: 8,  title: "Mr.",   first: "Wiroj",        last: "Markmoon" },
  { no: 9,  title: "Mr.",   first: "Panudet",      last: "Weawnin" },
  { no: 10, title: "Ms.",   first: "Sripraprai",   last: "Wannarot" },
  { no: 11, title: "Mr.",   first: "Todsapon",     last: "Puntuwattana" },
  { no: 12, title: "Mr.",   first: "Weradech",     last: "Kumtong" },
  { no: 13, title: "Mr.",   first: "Arnon",        last: "Yodphikul" },
  { no: 14, title: "Mr.",   first: "Yuthana",      last: "Peerayut" },
  { no: 15, title: "Mr.",   first: "Yanyong",      last: "Aengsuk" },
  { no: 16, title: "Miss",  first: "Patcharaporn", last: "Praditsuwan" },
  { no: 17, title: "Miss",  first: "Chatthip",     last: "Somsri" },
  { no: 18, title: "Mr.",   first: "Arnon",        last: "Thongtem" },
  { no: 19, title: "Miss",  first: "Jirapa",       last: "Prompakdee" },
  { no: 20, title: "Miss",  first: "Navapat",      last: "Maneewong" },
  { no: 21, title: "Mr.",   first: "Adisak",       last: "Ramphakdee" },
  { no: 22, title: "Mr.",   first: "Satapon",      last: "Nasa" },
  { no: 23, title: "Mr.",   first: "Norachon",     last: "Piyanuntavong" },
  { no: 24, title: "Mr.",   first: "Kotchapat",    last: "Jampartes" },
  { no: 25, title: "Mr.",   first: "Narongrat",    last: "Srimee" },
  { no: 26, title: "Miss",  first: "Natchamol",    last: "Tempachana" },
  { no: 27, title: "Miss",  first: "Wasana",       last: "Srisopa" },
  { no: 28, title: "Miss",  first: "Siraporn",     last: "Suksawaeng" },
  { no: 29, title: "Mr.",   first: "Weerapol",     last: "Sretim" },
  { no: 30, title: "Miss",  first: "Thantika",     last: "Phomtam" },
  { no: 31, title: "Mr.",   first: "Pisitsirichot",last: "Ruampukdee" },
  { no: 32, title: "Miss",  first: "Nawaporn",     last: "Janya" },
  { no: 33, title: "Mrs.",  first: "Matsaya",      last: "Laosuwan" },
  { no: 34, title: "Miss",  first: "Benjawan",     last: "Chokkamjun" },
  { no: 35, title: "Miss",  first: "Thippakorn",   last: "Khongto" },
  { no: 36, title: "Miss",  first: "Prelada",      last: "Prommanoch" },
  { no: 37, title: "Miss",  first: "Natkrita",     last: "Buaphuean" },
  { no: 38, title: "Mr.",   first: "Teerakarn",    last: "Petchann" },
  { no: 39, title: "Miss",  first: "Sukumaporn",   last: "Muaunwongtum" },
  { no: 40, title: "Mr.",   first: "Kritayot",     last: "Kitsongsernthon" },
  { no: 41, title: "Mr.",   first: "Settakan",     last: "Suwannawat" },
  { no: 42, title: "Miss",  first: "Kanisanan",    last: "Boonkhien" },
  { no: 43, title: "Miss",  first: "Usanee",       last: "Rachataphornpak" },
  { no: 44, title: "Mr.",   first: "Panuwat",      last: "Kiatdechawit" },
  { no: 45, title: "Ms.",   first: "Tanpitcha",    last: "Tarasee" },
  { no: 46, title: "Miss",  first: "Jariyaporn",   last: "Kornkasamphiphat" },
  { no: 47, title: "Mr.",   first: "Tanapon",      last: "Chantasasawat" },
  { no: 48, title: "Miss",  first: "Warinya",      last: "Pattharangkul" },
  { no: 49, title: "Miss",  first: "Tanwarat",     last: "Wongchompoo" },
  { no: 50, title: "Miss",  first: "Yaowarat",     last: "Suwannet" },
  { no: 51, title: "Miss",  first: "Sasithorn",    last: "Itsarangkul Na Ayutaya" },
  { no: 52, title: "Mr.",   first: "Attapol",      last: "Rimmai" },
  { no: 53, title: "Miss",  first: "Malai",        last: "Bunmak" },
  { no: 54, title: "Mr.",   first: "Pakin",        last: "Prangpet" },
];

// Special role assignments (ตามที่ user ระบุไว้ก่อนหน้า)
const roleMap = {
  1:  { role: "ceo",      availableRoles: ["ceo"] },                  // Niti Mekmok → CEO
  5:  { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "PD-PC & QA" }, // Chirawat Kongsab
  12: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "PD-PC & QA" }, // Weradech Kumtong
  14: { role: "admin",    availableRoles: ["admin","hrMgr"] },        // Yuthana Peerayut
  18: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "R&D" },  // Arnon Thongtem
  19: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "SC" },   // Jirapa Prompakdee
  23: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "PM" },   // Norachon Piyanuntavong
  25: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "R&D" },  // Narongrat Srimee
  34: { role: "admin",    availableRoles: ["admin","hrStaff"] },       // Benjawan Chokkamjun
  40: { role: "ceo",      availableRoles: ["ceo"] },                  // Kritayot Kitsongsernthon
  41: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "R&D" },  // Settakan Suwannawat
  42: { role: "faMgr",    availableRoles: ["faMgr","deptMgr"], dept: "FA" }, // Kanisanan Boonkhien
  43: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "MKT" },  // Usanee Rachataphornpak
};

// Generate rows
const rows = employees.map(e => {
  const email = (e.first + "." + e.last.charAt(0) + "@syntechnology.com").toLowerCase();
  const assigned = roleMap[e.no] || { role: "employee", availableRoles: ["employee"], dept: "" };
  return {
    "No": e.no,
    "คำนำหน้า": e.title,
    "ชื่อ (EN)": e.first,
    "นามสกุล (EN)": e.last,
    "Email": email,
    "Role": assigned.role,
    "Available Roles": assigned.availableRoles.join(","),
    "Dept": assigned.dept || "",
    "Emp Code (EzyHR)": "",  // user fills in
    "ชื่อ-สกุล (ไทย)": "",    // user fills in
  };
});

// Write Excel file
const wb = XLSX.utils.book_new();
const ws = XLSX.utils.json_to_sheet(rows);
XLSX.utils.book_append_sheet(wb, ws, "Employees");
// Set column widths
ws['!cols'] = [
  { wch: 5 }, { wch: 10 }, { wch: 15 }, { wch: 25 }, { wch: 35 }, { wch: 12 }, { wch: 18 }, { wch: 14 }, { wch: 15 }, { wch: 25 }
];
XLSX.writeFile(wb, "/sessions/beautiful-sweet-feynman/mnt/HRIS/Synergy-Employees-54.xlsx");

console.log("✓ Wrote Excel file with", rows.length, "employees");
console.log("Special roles assigned:", Object.keys(roleMap).length);
console.log("Regular employees:", rows.filter(r => r.Role === 'employee').length);

// Write SQL for bulk Auth user creation (instructions + one-shot profile upsert)
const sqlLines = [
  "-- ═══════════════════════════════════════════════════════════",
  "-- Synergy HR — 54 Employees Auth + Profile Setup",
  "-- ═══════════════════════════════════════════════════════════",
  "-- STEP A: สร้าง auth.users 54 คนใน Dashboard (หรือรัน block นี้)",
  "-- NOTE: การสร้าง auth.users ผ่าน SQL ต้องระวัง — แนะนำใช้ Dashboard",
  "-- แต่ถ้าจะทำผ่าน SQL อยู่แล้วก็ได้ (ใช้กับ postgres role)",
  "",
  "create extension if not exists pgcrypto;",
  "",
  "-- Reset passwords (Password เริ่มต้นตาม role)",
  "update auth.users set",
  "  encrypted_password = crypt(",
  "    case",
  "      when lower(email) in ('niti.m@syntechnology.com','kritayot.k@syntechnology.com') then 'Clevel@SYNGRUOP123'",
  "      when lower(email) in ('yuthana.p@syntechnology.com','benjawan.c@syntechnology.com') then 'Admin@SYNGRUOP123'",
  "      when lower(email) = 'kanisanan.b@syntechnology.com' then 'Hrmgr@SYNGRUOP123'",
  "      when lower(email) in ('chirawat.k@syntechnology.com','weradech.k@syntechnology.com','arnon.t@syntechnology.com','jirapa.p@syntechnology.com','norachon.p@syntechnology.com','narongrat.s@syntechnology.com','settakan.s@syntechnology.com','usanee.r@syntechnology.com') then 'Mgr@SYNGRUOP123'",
  "      else 'Employee@SYN2026'",
  "    end,",
  "    gen_salt('bf')",
  "  ),",
  "  email_confirmed_at = coalesce(email_confirmed_at, now())",
  "where lower(email) like '%@syntechnology.com';",
  "",
  "-- Upsert profiles",
  "insert into public.profiles (id, username, display_name, role, available_roles, dept) values"
];

const profileRows = [];
employees.forEach(e => {
  const email = (e.first + "." + e.last.charAt(0) + "@syntechnology.com").toLowerCase();
  const assigned = roleMap[e.no] || { role: "employee", availableRoles: ["employee"] };
  const dept = assigned.dept || "";
  const fullName = `${e.title} ${e.first} ${e.last}`;
  profileRows.push(
    `  ((select id from auth.users where lower(email) = '${email}'),` +
    ` '${e.first.toLowerCase() + "." + e.last.charAt(0).toLowerCase()}',` +
    ` '${fullName.replace(/'/g, "''")}',` +
    ` '${assigned.role}',` +
    ` array[${assigned.availableRoles.map(r => `'${r}'`).join(",")}],` +
    ` ${dept ? `'${dept}'` : "null"})`
  );
});
sqlLines.push(profileRows.join(",\n") + "\non conflict (id) do update set");
sqlLines.push("  role = excluded.role,");
sqlLines.push("  username = excluded.username,");
sqlLines.push("  display_name = excluded.display_name,");
sqlLines.push("  available_roles = excluded.available_roles,");
sqlLines.push("  dept = excluded.dept;");
sqlLines.push("");

fs.writeFileSync("/sessions/beautiful-sweet-feynman/mnt/HRIS/synergy-app/supabase/setup-54-employees.sql", sqlLines.join("\n"));
console.log("✓ Wrote SQL file");
