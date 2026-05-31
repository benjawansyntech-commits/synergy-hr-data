const XLSX = require('xlsx');
const wb = XLSX.readFile('/sessions/beautiful-sweet-feynman/mnt/uploads/leave-types-mG8Nx3vvKS20260424.xlsx');
console.log('Sheets:', wb.SheetNames);
const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
console.log('Rows:', rows.length);
console.log('Columns:', Object.keys(rows[0] || {}));
console.log('First 3 rows:');
rows.slice(0,3).forEach(r => console.log(JSON.stringify(r)));

// Count valid leaves (with emp code)
const valid = rows.filter(r => r['รหัสพนักงาน']);
console.log('\nValid (non-summary) rows:', valid.length);
console.log('\nSample emp codes:', [...new Set(valid.map(r => r['รหัสพนักงาน']))].slice(0,15).join(', '));
