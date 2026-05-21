const XLSX = require('xlsx');
const fs = require('fs');

// 54 employees (with custom emails)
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
  1:  { role: "ceo",      availableRoles: ["ceo"] },
  2:  { role: "ceo",      availableRoles: ["ceo"] },
  5:  { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "PD-PC & QA" },
  12: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "PD-PC & QA" },
  14: { role: "admin",    availableRoles: ["admin","hrMgr"] },
  18: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "R&D" },
  19: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "SC" },
  23: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "PM" },
  25: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "R&D" },
  34: { role: "admin",    availableRoles: ["admin","hrStaff"] },
  40: { role: "ceo",      availableRoles: ["ceo"] },
  41: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "R&D" },
  42: { role: "faMgr",    availableRoles: ["faMgr","deptMgr"], dept: "FA" },
  43: { role: "deptMgr",  availableRoles: ["deptMgr"], dept: "MKT" },
};

// Manual phonetic matches (English name ↔ EzyHR emp code + Thai name)
// I carefully mapped these based on phonetic similarity
const matches = {
  3:  { ec: "2013040", nameTh: "พรชัย  ภูต้องหลง",      dept: "Supply Chain",      pos: "Sr.Store Officer" },
  4:  { ec: "2015068", nameTh: "วันวิสา  ปาสะนัม",       dept: "Quality Assurance", pos: "QA Leader" },
  6:  { ec: "2017024", nameTh: "ธนกฤต  ประจำพบ",       dept: "Production",         pos: "PD Leader" },
  7:  { ec: "2017027", nameTh: "วิไลวรรณ  กิติผง",       dept: "Human Resorce",     pos: "House Keeper" },
  8:  { ec: "2018015", nameTh: "วิโรจน์  มากมูล",         dept: "Human Resorce",     pos: "Driver" },
  9:  { ec: "2020003", nameTh: "ภาณุเดช  แววนิล",       dept: "Human Resorce",     pos: "Driver" },
  10: { ec: "2021007", nameTh: "ศรีประไพร  วรรณรส",    dept: "Project Management", pos: "BD Officer" },
  11: { ec: "2021019", nameTh: "ทศพล  พันธุวัฒนา",       dept: "Engineer",           pos: "Sr. MIS" },
  12: { ec: "2022004", nameTh: "วีระเดช  ขุมทอง",         dept: "Production",         pos: "Innovation & Engineering Mgr." },
  13: { ec: "2022007", nameTh: "อานนท์  ยอดพิกุล",       dept: "Marketing MK",       pos: "Graphic Designer" },
  14: { ec: "2022010", nameTh: "ยุทธนา",                  dept: "Project Management", pos: "Manager" },
  15: { ec: "2022011", nameTh: "ยรรยง  แอ่งสุข",          dept: "Production",         pos: "Technician" },
  16: { ec: "2022016", nameTh: "พัชราภรณ์  ประดิษฐสุวรรณ", dept: "Human Resorce",     pos: "Housekeeper" },
  17: { ec: "2022019", nameTh: "ฉัตรทิพย์  สมศรี",         dept: "Quality Assurance", pos: "QA Operator" },
  19: { ec: "2023003", nameTh: "จิรภา พรมภักดี",          dept: "Supply Chain",      pos: "Sr.RFQ Officer" },
  20: { ec: "2023006", nameTh: "นวพรรษ  มณีวงศ์",        dept: "Project Management", pos: "PM Officer" },
  21: { ec: "2023009", nameTh: "อดิศักดิ์  รามภักดี",       dept: "Engineer",           pos: "Project Engineer" },
  22: { ec: "2023010", nameTh: "ศตพล  นาซา",           dept: "Project Management", pos: "BD Officer" },
  23: { ec: "2024005", nameTh: "นรชน  ปิยานันทวงษ์",     dept: "Project Management", pos: "Senior Program Management Engineer" },
  24: { ec: "2024009", nameTh: "กชภัฎธ จำปาเทศ",       dept: "Production",         pos: "Process & Production Engineer" },
  25: { ec: "2024010", nameTh: "ณรงค์รัตน ศรีมี",          dept: "Engineer",           pos: "IoT Manager" },
  26: { ec: "2024012", nameTh: "ณัฐชมล เต็มภาชนะ",     dept: "Finance & Account",  pos: "Finance & Accounting Officer" },
  27: { ec: "2024013", nameTh: "วาสนา ศรีโสภา",         dept: "Project Management", pos: "Material Planner" },
  28: { ec: "2024015", nameTh: "ศิราภรณ์ สุขแสวง",        dept: "Finance & Account",  pos: "Costing Account Officer" },
  29: { ec: "2024020", nameTh: "วีรพล ศรีทิม",             dept: "Human Resorce",     pos: "Facility Technician" },
  30: { ec: "2024021", nameTh: "ทัณฑิกา ผมทำ",         dept: "Quality Assurance", pos: "Senior QS" },
  31: { ec: "2024025", nameTh: "พิสิฐศิริโชติ รวมภักดี",      dept: "Engineer",           pos: "Firmware Engineer" },
  32: { ec: "2024026", nameTh: "นวพร จรรยา",            dept: "Supply Chain",      pos: "Junior Buyer" },
  37: { ec: "2024027", nameTh: "ณัฐกฤตา บัวเผื่อน",        dept: "Supply Chain",      pos: "Admin Purchasing Officer" },
  33: { ec: "2025001", nameTh: "มัสยา เหล่าสุวรรณ",       dept: "Supply Chain",      pos: "Senior Sourcing Engineer" },
};

function genEmail(e) {
  if (e.customEmail) return e.customEmail;
  return (e.first + "." + e.last.charAt(0) + "@syntechnology.com").toLowerCase();
}

// Build import rows — compatible with existing COL_MAP in App.jsx
const rows = employees.map(e => {
  const email = genEmail(e);
  const assigned = roleMap[e.no] || { role: "employee", availableRoles: ["employee"], dept: "" };
  const m = matches[e.no];
  const ec = (m && m.ec) || ("NEW-" + String(e.no).padStart(3, "0"));
  const nameTh = m ? m.nameTh.replace(/\s+/g, " ").trim() : "";
  const dept = (m && m.dept) || assigned.dept || "";
  const pos = (m && m.pos) || "";
  return {
    "Emp Code": ec,
    "คำนำหน้า": e.title,
    "ชื่อ (ไทย)": "",  // will be filled from nameTh split
    "นามสกุล (ไทย)": "",
    "ชื่อ-นามสกุล": nameTh,
    "Name (EN)": e.title + " " + e.first + " " + e.last,
    "Nickname": e.nick || "",
    "Email": email,  // → em field
    "Department": dept,
    "Position": pos,
    "Level": "",
    "Company": "SYNTECH",  // default; user can change for SYNHUB/KUSTO later
  };
});

const wb = XLSX.utils.book_new();
const ws = XLSX.utils.json_to_sheet(rows);
ws['!cols'] = [{wch:12},{wch:10},{wch:15},{wch:20},{wch:25},{wch:30},{wch:10},{wch:35},{wch:20},{wch:30},{wch:10},{wch:10}];
XLSX.utils.book_append_sheet(wb, ws, "1.ข้อมูลหลัก");
XLSX.writeFile(wb, "/sessions/beautiful-sweet-feynman/mnt/HRIS/Synergy-Employees-Import.xlsx");

console.log("✓ Generated Import file: Synergy-Employees-Import.xlsx");
console.log("Total rows:", rows.length);
console.log("Matched with EzyHR:", Object.keys(matches).length);
console.log("New employees (no EzyHR match):", 54 - Object.keys(matches).length);
console.log("\n=== Matched pairs ===");
Object.keys(matches).forEach(no => {
  const e = employees[parseInt(no) - 1];
  const m = matches[no];
  console.log("  #" + no + " " + e.first + " " + e.last + " ↔ " + m.ec + " " + m.nameTh);
});
console.log("\n=== Not matched (no EzyHR data) ===");
employees.forEach(e => {
  if (!matches[e.no]) {
    console.log("  #" + e.no + " " + e.title + " " + e.first + " " + e.last);
  }
});
