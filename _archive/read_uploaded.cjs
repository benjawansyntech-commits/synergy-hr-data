const XLSX = require('xlsx');
const wb = XLSX.readFile('/sessions/beautiful-sweet-feynman/mnt/uploads/Synergy_Employees_Full_2026-04-23 (2).xlsx');
console.log('Sheets:', wb.SheetNames);
const ws = wb.Sheets[wb.SheetNames[0]];
const rows = XLSX.utils.sheet_to_json(ws, { defval: "" });
console.log('Total rows:', rows.length);
if (rows.length > 0) {
  console.log('Columns:', Object.keys(rows[0]));
  console.log('\n=== First 3 rows ===');
  rows.slice(0, 3).forEach(r => console.log(JSON.stringify(r, null, 2)));
  console.log('\n=== Emp Code + Name list ===');
  rows.forEach(r => {
    const ec = r['Emp Code'] || r['รหัสพนักงาน'] || r['ec'] || '';
    const name = r['Name&Surname'] || r['ชื่อ-สกุล (ไทย)'] || r['ชื่อ'] || '';
    const nameEn = r['Name (EN)'] || r['ชื่อ-สกุล (EN)'] || '';
    console.log('  ', ec, '|', name, '|', nameEn);
  });
}
