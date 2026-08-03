const XLSX = require('xlsx');
const wb = XLSX.readFile('/sessions/beautiful-sweet-feynman/mnt/uploads/Synergy_Employees_Full_2026-04-23 (2).xlsx');
const rows = XLSX.utils.sheet_to_json(wb.Sheets['1.ข้อมูลหลัก'], { defval: "" });
console.log('Total: ' + rows.length);
rows.forEach(r => {
  console.log(r['Emp Code'] + ' | ' + (r['Name (EN)'] || r['Name&Surname'] || '') + ' | ' + r['Department']);
});
