const XLSX = require('xlsx');
const fs = require('fs');

// Read CSV
const csvText = fs.readFileSync('/sessions/beautiful-sweet-feynman/mnt/uploads/report_detail_of_absences_leaves_and_tardiness2026-01-01_2026-04-24.csv', 'utf8');
const wb = XLSX.read(csvText, { type: 'string', cellDates: false, raw: true });
const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "", raw: false });
console.log('Total rows:', rows.length);
console.log('Columns count:', Object.keys(rows[0]).length);

// Check format detection
const cols = Object.keys(rows[0]);
const isDetail = cols.some(k => {
  var t = k.trim();
  return t === 'ขาดงาน (วัน)' || t === 'Absent' || t === 'ลา' || t === 'ออกก่อน (นาที)';
});
console.log('Is Detail Report?', isDetail);

// Group by emp
const byEmp = {};
rows.forEach(r => {
  const ec = String(r['รหัสพนักงาน'] || '').trim();
  if (!ec) return;
  if (!byEmp[ec]) byEmp[ec] = { name: r['ชื่อพนักงาน'], days: 0, late: 0, absent: 0, leave: 0, ot: 0 };
  byEmp[ec].days++;
  if (parseFloat(String(r['สาย (นาที)']).replace('-','0')) > 0) byEmp[ec].late++;
  if (parseFloat(String(r['ขาดงาน (วัน)']).replace('-','0')) > 0) byEmp[ec].absent++;
  if (r['ลา'] && r['ลา'] !== '-') byEmp[ec].leave++;
});

console.log('\nUnique employees with records:', Object.keys(byEmp).length);
console.log('\nTop 5 stats:');
Object.entries(byEmp).slice(0, 10).forEach(([ec, s]) => {
  console.log(`  ${ec} ${s.name.substring(0,15).padEnd(15)} | days=${s.days} late=${s.late} absent=${s.absent} leave=${s.leave}`);
});
