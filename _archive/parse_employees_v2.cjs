const XLSX = require('xlsx');
const fs = require('fs');

const employees = [
  { no: 1,  title: "Mr.",   first: "Niti",         last: "Mekmok",           customEmail: "Niti.Mekmok@Syntechnology.com" },
  { no: 2,  title: "Ms.",   first: "Rassamee",     last: "Suebchompoo",      customEmail: "Emmy@syntechnology.com", nick: "Emmy" },
  { no: 3,  title: "Mr.",   first: "Pornchai",     last: "Phutonglong",      customEmail: "tom@syntechnology.com", nick: "Tom" },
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

const roleMap = {
  1:  { role: "ceo",      availableRoles: ["ceo"] },                                      // Niti Mekmok
  2:  { role: "ceo",      availableRoles: ["ceo"] },                                      // Rassamee (Emmy)
  5:  { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "PD-PC & QA" },
  12: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "PD-PC & QA" },
  14: { role: "admin",    availableRoles: ["admin","hrMgr"] },                             // Yuthana
  18: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "R&D" },
  19: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "SC" },
  23: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "PM" },
  25: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "R&D" },
  34: { role: "admin",    availableRoles: ["admin","hrStaff"] },                           // Benjawan
  40: { role: "ceo",      availableRoles: ["ceo"] },                                      // Kritayot
  41: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "R&D" },
  42: { role: "faMgr",    availableRoles: ["faMgr","deptMgr"], dept: "FA" },
  43: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "MKT" },
};

function genEmail(e) {
  if (e.customEmail) return e.customEmail; // preserve case for custom emails
  return (e.first + "." + e.last.charAt(0) + "@syntechnology.com").toLowerCase();
}
function genUsername(e, email) {
  // username = part before @
  return email.split("@")[0];
}

const rows = employees.map(e => {
  const email = genEmail(e);
  const assigned = roleMap[e.no] || { role: "employee", availableRoles: ["employee"], dept: "" };
  return {
    "No": e.no,
    "คำนำหน้า": e.title,
    "ชื่อ (EN)": e.first,
    "นามสกุล (EN)": e.last,
    "ชื่อเล่น": e.nick || "",
    "Email": email,
    "Role": assigned.role,
    "Available Roles": assigned.availableRoles.join(","),
    "Dept": assigned.dept || "",
    "Emp Code (EzyHR)": "",
    "ชื่อ-สกุล (ไทย)": "",
  };
});

const wb = XLSX.utils.book_new();
const ws = XLSX.utils.json_to_sheet(rows);
ws['!cols'] = [{wch:5},{wch:10},{wch:15},{wch:25},{wch:12},{wch:38},{wch:12},{wch:18},{wch:14},{wch:15},{wch:25}];
XLSX.utils.book_append_sheet(wb, ws, "Employees");
XLSX.writeFile(wb, "/sessions/beautiful-sweet-feynman/mnt/HRIS/Synergy-Employees-54.xlsx");
console.log("✓ Excel: 54 employees");

// SQL
const lines = [
  "-- Synergy HR — 54 Employees Setup v2 (with custom emails)",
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
  "-- Upsert 54 profiles",
  "insert into public.profiles (id, username, display_name, role, available_roles, dept) values"
];

const rowsSql = [];
employees.forEach(e => {
  const email = genEmail(e);
  const username = genUsername(e, email);
  const assigned = roleMap[e.no] || { role: "employee", availableRoles: ["employee"] };
  const dept = assigned.dept || "";
  const displayName = (e.nick ? `${e.title} ${e.first} "${e.nick}" ${e.last}` : `${e.title} ${e.first} ${e.last}`);
  rowsSql.push(
    `  ((select id from auth.users where lower(email) = lower('${email}')),` +
    ` '${username}',` +
    ` '${displayName.replace(/'/g, "''")}',` +
    ` '${assigned.role}',` +
    ` array[${assigned.availableRoles.map(r => `'${r}'`).join(",")}],` +
    ` ${dept ? `'${dept}'` : "null"})`
  );
});
lines.push(rowsSql.join(",\n") + "\non conflict (id) do update set");
lines.push("  role = excluded.role,");
lines.push("  username = excluded.username,");
lines.push("  display_name = excluded.display_name,");
lines.push("  available_roles = excluded.available_roles,");
lines.push("  dept = excluded.dept;");
lines.push("");
lines.push("-- Verify:");
lines.push("select username, role, available_roles, dept from public.profiles order by role;");

fs.writeFileSync("/sessions/beautiful-sweet-feynman/mnt/HRIS/synergy-app/supabase/setup-54-employees.sql", lines.join("\n"));
console.log("✓ SQL file updated");

// Print full email list
console.log("\n=== Email list ===");
employees.forEach(e => {
  const email = genEmail(e);
  const r = roleMap[e.no];
  const roleTag = r ? (" [" + r.availableRoles.join("+") + (r.dept ? " " + r.dept : "") + "]") : "";
  console.log(`  ${String(e.no).padStart(2)}. ${email.padEnd(40)} ${e.first} ${e.last}${roleTag}`);
});
