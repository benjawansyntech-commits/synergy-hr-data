const XLSX = require('xlsx');
const fs = require('fs');

// 1. Read user's uploaded file (source of truth for Emp Codes)
const srcWb = XLSX.readFile('/sessions/beautiful-sweet-feynman/mnt/uploads/Synergy_Employees_Full_2026-04-23 (2).xlsx');
const srcRows = XLSX.utils.sheet_to_json(srcWb.Sheets['1.ข้อมูลหลัก'], { defval: "" });
console.log('Source file:', srcRows.length, 'employees');

// 2. Build lookup: normalize EN name → { ec, data }
function normalizeName(s) {
  return String(s || "").replace(/^(Mr\.|Ms\.|Mrs\.|Miss)\s*/i, "").replace(/\s+/g, " ").trim().toLowerCase();
}
const byEnName = {};
srcRows.forEach(r => {
  const enName = r['Name (EN)'] || '';
  const key = normalizeName(enName);
  if (key && !byEnName[key]) byEnName[key] = r;
});

// 3. 54 English name list (with custom emails + roles)
const engList = [
  { no: 1,  title: "Mr.",   first: "Niti",         last: "Mekmok",           customEmail: "Niti.Mekmok@Syntechnology.com", role: "ceo",     avail: ["ceo"] },
  { no: 2,  title: "Ms.",   first: "Rassamee",     last: "Suebchompoo",      customEmail: "Emmy@syntechnology.com",        role: "ceo",     avail: ["ceo"], nick: "Emmy" },
  { no: 3,  title: "Mr.",   first: "Pornchai",     last: "Phutonglong",      customEmail: "tom@syntechnology.com",         role: "employee", avail: ["employee"], nick: "Tom" },
  { no: 4,  title: "Ms.",   first: "Wanwisa",      last: "Pasanam" },
  { no: 5,  title: "Mr.",   first: "Chirawat",     last: "Kongsab",          role: "deptMgr", avail: ["deptMgr"], dept: "PD-PC & QA" },
  { no: 6,  title: "Mr.",   first: "Thanakit",     last: "Prachumpob" },
  { no: 7,  title: "Ms.",   first: "Wilaiwan",     last: "Kitiphong" },
  { no: 8,  title: "Mr.",   first: "Wiroj",        last: "Markmoon" },
  { no: 9,  title: "Mr.",   first: "Panudet",      last: "Weawnin" },
  { no: 10, title: "Ms.",   first: "Sripraprai",   last: "Wannarot" },
  { no: 11, title: "Mr.",   first: "Todsapon",     last: "Puntuwattana" },
  { no: 12, title: "Mr.",   first: "Weradech",     last: "Kumtong",          role: "deptMgr", avail: ["deptMgr"], dept: "PD-PC & QA" },
  { no: 13, title: "Mr.",   first: "Arnon",        last: "Yodphikul" },
  { no: 14, title: "Mr.",   first: "Yuthana",      last: "Peerayut",         role: "admin", avail: ["admin","hrMgr"] },
  { no: 15, title: "Mr.",   first: "Yanyong",      last: "Aengsuk" },
  { no: 16, title: "Miss",  first: "Patcharaporn", last: "Praditsuwan" },
  { no: 17, title: "Miss",  first: "Chatthip",     last: "Somsri" },
  { no: 18, title: "Mr.",   first: "Arnon",        last: "Thongtem",         role: "deptMgr", avail: ["deptMgr"], dept: "R&D" },
  { no: 19, title: "Miss",  first: "Jirapa",       last: "Prompakdee",       role: "deptMgr", avail: ["deptMgr"], dept: "SC" },
  { no: 20, title: "Miss",  first: "Navapat",      last: "Maneewong" },
  { no: 21, title: "Mr.",   first: "Adisak",       last: "Ramphakdee" },
  { no: 22, title: "Mr.",   first: "Satapon",      last: "Nasa" },
  { no: 23, title: "Mr.",   first: "Norachon",     last: "Piyanuntavong",    role: "deptMgr", avail: ["deptMgr"], dept: "PM" },
  { no: 24, title: "Mr.",   first: "Kotchapat",    last: "Jampartes" },
  { no: 25, title: "Mr.",   first: "Narongrat",    last: "Srimee",           role: "deptMgr", avail: ["deptMgr"], dept: "R&D" },
  { no: 26, title: "Miss",  first: "Natchamol",    last: "Tempachana" },
  { no: 27, title: "Miss",  first: "Wasana",       last: "Srisopa" },
  { no: 28, title: "Miss",  first: "Siraporn",     last: "Suksawaeng" },
  { no: 29, title: "Mr.",   first: "Weerapol",     last: "Sretim" },
  { no: 30, title: "Miss",  first: "Thantika",     last: "Phomtam" },
  { no: 31, title: "Mr.",   first: "Pisitsirichot",last: "Ruampukdee" },
  { no: 32, title: "Miss",  first: "Nawaporn",     last: "Janya" },
  { no: 33, title: "Mrs.",  first: "Matsaya",      last: "Laosuwan" },
  { no: 34, title: "Miss",  first: "Benjawan",     last: "Chokkamjun",       role: "admin", avail: ["admin","hrStaff"] },
  { no: 35, title: "Miss",  first: "Thippakorn",   last: "Khongto" },
  { no: 36, title: "Miss",  first: "Prelada",      last: "Prommanoch" },
  { no: 37, title: "Miss",  first: "Natkrita",     last: "Buaphuean" },
  { no: 38, title: "Mr.",   first: "Teerakarn",    last: "Petchann" },
  { no: 39, title: "Miss",  first: "Sukumaporn",   last: "Muaunwongtum" },
  { no: 40, title: "Mr.",   first: "Kritayot",     last: "Kitsongsernthon",  role: "ceo", avail: ["ceo"] },
  { no: 41, title: "Mr.",   first: "Settakan",     last: "Suwannawat",       role: "deptMgr", avail: ["deptMgr"], dept: "R&D" },
  { no: 42, title: "Miss",  first: "Kanisanan",    last: "Boonkhien",        role: "faMgr", avail: ["faMgr","deptMgr"], dept: "FA" },
  { no: 43, title: "Miss",  first: "Usanee",       last: "Rachataphornpak",  role: "deptMgr", avail: ["deptMgr"], dept: "MKT" },
  { no: 44, title: "Mr.",   first: "Panuwat",      last: "Kiatdechawit" },
  { no: 45, title: "Ms.",   first: "Tanpitcha",    last: "Tarasee",          customEmail: "SYNHUBinfo@Syntechnology.com" },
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

function genEmail(e) {
  if (e.customEmail) return e.customEmail;
  return (e.first + "." + e.last.charAt(0) + "@syntechnology.com").toLowerCase();
}

// 4. Match each English name to source row → get Emp Code + existing data
const matched = [];
const unmatched = [];
engList.forEach(e => {
  const key = normalizeName(e.first + " " + e.last);
  const src = byEnName[key];
  const email = genEmail(e);
  if (src) {
    matched.push({ eng: e, src, email });
  } else {
    unmatched.push({ eng: e, email });
  }
});

console.log('\nMatched:', matched.length, '/ Unmatched:', unmatched.length);

// 5. Build final Import rows — preserve existing data + add email/role
const outputRows = matched.map(m => {
  const src = m.src;
  const e = m.eng;
  return Object.assign({}, src, {
    "Email": m.email,
    "Nickname": e.nick || src["Nickname"] || "",
  });
});
// Add unmatched as new records
unmatched.forEach(m => {
  const e = m.eng;
  outputRows.push({
    "Emp Code": "NEW-" + String(e.no).padStart(3, "0"),
    "บริษัท": "SYNTECH",
    "คำนำหน้า": e.title.replace(".", ""),
    "ชื่อ (ไทย)": "",
    "นามสกุล (ไทย)": "",
    "Name&Surname": "",
    "Name (EN)": e.title + " " + e.first + " " + e.last,
    "Nickname": e.nick || "",
    "Department": (e.dept || ""),
    "Email": m.email,
  });
});

console.log('Total output rows:', outputRows.length);
console.log('\n=== Matched with Emp Codes ===');
matched.forEach(m => {
  console.log('  ' + m.src['Emp Code'] + ' | ' + m.eng.first + ' ' + m.eng.last + ' | ' + m.email);
});
console.log('\n=== Unmatched (new records) ===');
unmatched.forEach(m => {
  console.log('  NEW- | ' + m.eng.first + ' ' + m.eng.last + ' | ' + m.email);
});

// 6. Write to Excel (same sheet structure as source)
const outWb = XLSX.utils.book_new();
const outWs = XLSX.utils.json_to_sheet(outputRows);
XLSX.utils.book_append_sheet(outWb, outWs, "1.ข้อมูลหลัก");
XLSX.writeFile(outWb, "/sessions/beautiful-sweet-feynman/mnt/HRIS/Synergy-Employees-FINAL-Import.xlsx");
console.log('\n✓ Wrote: Synergy-Employees-FINAL-Import.xlsx (' + outputRows.length + ' rows)');

// 7. Update SQL with correct Emp Codes for emp_code field
const sqlLines = [
  "-- Synergy HR — 54 Employees Setup v3 (with real Emp Codes)",
  "-- สร้าง Auth users ใน Dashboard ก่อน แล้วรัน SQL นี้",
  "",
  "create extension if not exists pgcrypto;",
  "",
  "-- Reset passwords ตาม role",
  "update auth.users set",
  "  encrypted_password = crypt(",
  "    case",
  "      when lower(email) in ('niti.mekmok@syntechnology.com','emmy@syntechnology.com','kritayot.k@syntechnology.com') then 'Clevel@SYNGRUOP123'",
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
  "insert into public.profiles (id, username, display_name, role, available_roles, dept, emp_code) values"
];

const profileRows = [];
engList.forEach(e => {
  const email = genEmail(e);
  const username = email.split("@")[0];
  const key = normalizeName(e.first + " " + e.last);
  const src = byEnName[key];
  const ec = src ? src['Emp Code'] : "";
  const role = e.role || "employee";
  const avail = e.avail || ["employee"];
  const dept = e.dept || (src ? src['Department'] : "") || "";
  const displayName = (e.nick ? `${e.title} ${e.first} "${e.nick}" ${e.last}` : `${e.title} ${e.first} ${e.last}`);
  profileRows.push(
    `  ((select id from auth.users where lower(email) = lower('${email}')),` +
    ` '${username}',` +
    ` '${displayName.replace(/'/g, "''")}',` +
    ` '${role}',` +
    ` array[${avail.map(r => `'${r}'`).join(",")}],` +
    ` ${dept ? `'${dept.replace(/'/g, "''")}'` : "null"},` +
    ` ${ec ? `'${ec}'` : "null"})`
  );
});
sqlLines.push(profileRows.join(",\n") + "\non conflict (id) do update set");
sqlLines.push("  role = excluded.role,");
sqlLines.push("  username = excluded.username,");
sqlLines.push("  display_name = excluded.display_name,");
sqlLines.push("  available_roles = excluded.available_roles,");
sqlLines.push("  dept = excluded.dept,");
sqlLines.push("  emp_code = excluded.emp_code;");
sqlLines.push("");
sqlLines.push("select username, role, available_roles, dept, emp_code from public.profiles order by role, username;");
fs.writeFileSync("/sessions/beautiful-sweet-feynman/mnt/HRIS/synergy-app/supabase/setup-54-employees.sql", sqlLines.join("\n"));
console.log('✓ Updated SQL with real Emp Codes');
