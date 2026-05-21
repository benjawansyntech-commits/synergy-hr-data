const XLSX = require('xlsx');
const wb = XLSX.readFile('/sessions/beautiful-sweet-feynman/mnt/HRIS/Synergy-Employees-FINAL-Import.xlsx');
const rows = XLSX.utils.sheet_to_json(wb.Sheets['1.ข้อมูลหลัก'], { defval: "" });
console.log('Total:', rows.length);
console.log('Columns:', Object.keys(rows[0]).length);
console.log('First row Email value:', JSON.stringify(rows[0]['Email']));
console.log('All Email values:');
rows.forEach((r, i) => console.log('  ', i+1, r['Emp Code'], '→', r['Email']));
