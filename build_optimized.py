"""
Synergy HRIS Build Script — Optimized (CDN externals)
========================================================
This script builds the standalone Synergy-Employee-DB.html with:
- External React/ReactDOM/XLSX/Supabase loaded from CDN (saves ~1.5 MB)
- Mobile-responsive CSS via @media queries
- Print-friendly styles
- Auto-mounting React app from src/main.jsx

Usage:
    cd C:\\synergy-app
    npx esbuild src/main.jsx \\
      --bundle --format=iife --global-name=SynergyModule \\
      --loader:.jsx=jsx --jsx=transform \\
      --jsx-factory=React.createElement --jsx-fragment=React.Fragment \\
      --external:react --external:react-dom --external:xlsx \\
      --external:@supabase/supabase-js \\
      --minify --outfile=app.appbundle.js
    python3 build_optimized.py

Output: Synergy-Employee-DB.html (~1.4 MB) — ready to open in browser
"""
from pathlib import Path
import sys
from datetime import datetime

# Adjust paths for your environment
SCRIPT_DIR = Path(__file__).resolve().parent
BUNDLE_PATH = SCRIPT_DIR / "app.appbundle.js"
HTML_PATH = SCRIPT_DIR / "Synergy-Employee-DB.html"

if not BUNDLE_PATH.exists():
    print(f"ERROR: {BUNDLE_PATH} not found. Run esbuild first (see usage above).")
    sys.exit(1)

bundle_js = BUNDLE_PATH.read_text(encoding="utf-8").rstrip()

# Shim: map require() → window.* globals (so esbuild externals work)
SHIM = """
window.require = window.require || function(mod) {
  var modMap = {
    "react": window.React,
    "react-dom": window.ReactDOM,
    "react-dom/client": window.ReactDOM,
    "xlsx": window.XLSX,
    "@supabase/supabase-js": window.supabase
  };
  if (modMap[mod]) return modMap[mod];
  throw new Error("Module not found: " + mod);
};
"""

HTML_TEMPLATE = """<!doctype html>
<html lang="th">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate" />
<meta http-equiv="Pragma" content="no-cache" />
<meta http-equiv="Expires" content="0" />
<title>Synergy Employee DB __BUILD_INFO__</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@300;400;500;600;700&family=Kanit:wght@300;400;500;600;700&family=Sarabun:wght@300;400;500;600;700;800&family=Noto+Sans+Thai:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
<style>
  html, body, #root { height: 100%; margin: 0; padding: 0; }
  body { font-family: 'IBM Plex Sans Thai','Sarabun','Noto Sans Thai',sans-serif; background: #f7f6f1; }
  #loader { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: #f5f6f0; color: #1D6B35; font-weight: 700; font-size: 16px; flex-direction: column; gap: 12px; }
  #loader .spin { width: 36px; height: 36px; border: 3px solid #e0e0e0; border-top-color: #1D6B35; border-radius: 50%; animation: spin 0.8s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  #err-box { position: fixed; inset: 0; display: none; align-items: center; justify-content: center; padding: 20px; background: #f5f6f0; }
  #err-box.show { display: flex; }
  /* Mobile responsive (≤ 768px) */
  @media (max-width: 768px) {
    div[style*="grid-template-columns: repeat(4, 1fr)"],
    div[style*="grid-template-columns:repeat(4,1fr)"] { grid-template-columns: repeat(2, 1fr) !important; }
    div[style*="grid-template-columns: repeat(3, 1fr)"],
    div[style*="grid-template-columns:repeat(3,1fr)"] { grid-template-columns: 1fr !important; }
    div[style*="grid-template-columns: repeat(5, 1fr)"] { grid-template-columns: repeat(2, 1fr) !important; }
    div[style*="grid-template-columns: 1fr 1fr"] { grid-template-columns: 1fr !important; }
    table { font-size: 11px !important; }
    table th, table td { padding: 4px 6px !important; }
    div[style*="maxWidth: 800px"], div[style*="maxWidth: 1200px"] { max-width: 100% !important; }
  }
  @media print {
    button, .no-print { display: none !important; }
    body { background: white !important; }
  }
</style>
</head>
<body>
<div id="root"></div>
<div id="loader"><div class="spin"></div><div>กำลังโหลด Synergy Employee DB...</div></div>
<div id="err-box"><div style="max-width:600px;color:#C0392B;background:#fff;padding:20px;border-radius:12px;border:1.5px solid #C0392B30;"><b style="font-size:16px;">โหลดไม่สำเร็จ / Failed to load</b><div id="err-msg" style="margin-top:10px;font-size:13px;color:#4a5e4a;white-space:pre-wrap;"></div><div style="margin-top:12px;font-size:12px;color:#6b7280;">ลองรีเฟรชแบบล้างแคช: กด Ctrl+Shift+R · หรือเปิดในหน้าต่างไม่ระบุตัวตน (Incognito)</div></div></div>

<script>
// Safety net: turn silent blank screens into a readable message
(function(){
  var shown = false;
  function showErr(msg){
    if (shown) return; shown = true;
    var ld = document.getElementById('loader'); if (ld) ld.remove();
    var eb = document.getElementById('err-box'); if (!eb) return;
    eb.classList.add('show');
    var m = document.getElementById('err-msg'); if (m) m.innerText = msg || 'เกิดข้อผิดพลาดในการแสดงผล';
  }
  window.__showErr = showErr;
  window.addEventListener('error', function(e){ showErr((e && e.message) ? e.message : 'เกิดข้อผิดพลาดในการแสดงผล'); });
  setTimeout(function(){
    var r = document.getElementById('root');
    if (r && r.children.length > 0) return;
    var miss = [];
    if (typeof window.React === 'undefined') miss.push('React');
    if (typeof window.ReactDOM === 'undefined') miss.push('ReactDOM');
    if (typeof window.supabase === 'undefined') miss.push('Supabase');
    if (typeof window.XLSX === 'undefined') miss.push('XLSX');
    if (miss.length) showErr('โหลดไลบรารีจากอินเทอร์เน็ตไม่สำเร็จ: ' + miss.join(', ') + ' — ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต/ไฟร์วอลล์ แล้วรีเฟรช');
    else showErr('แอปยังแสดงผลไม่ขึ้น — กรุณารีเฟรชแบบล้างแคช (Ctrl+Shift+R)');
  }, 5000);
})();
</script>

<script>
// Supabase config (replace with your project values if different)
window.APP_BUILD         = "__BUILD_INFO__";
window.SUPABASE_URL      = "https://iuygxnbdkzcsfvbpvgqy.supabase.co";
window.SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1eWd4bmJka3pjc2Z2YnB2Z3F5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4MDQwNDEsImV4cCI6MjA5MjM4MDA0MX0.RtIGcJRaFFAkbEiVNnALcJDLp4Jj_dwAutz_8_ouNUU";
</script>

<!-- External libraries from CDN -->
<script crossorigin src="https://unpkg.com/react@18.3.1/umd/react.production.min.js"></script>
<script crossorigin src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>

<script>
__SHIM__
</script>

<script>
try {
__BUNDLE__
  // main.jsx auto-mounts to #root, just remove loader
  var l = document.getElementById('loader'); if (l) l.remove();
} catch (err) {
  console.error(err);
  if (window.__showErr) window.__showErr(err && err.message ? err.message : String(err));
  else {
    var ld = document.getElementById('loader'); if (ld) ld.remove();
    var eb = document.getElementById('err-box'); eb.classList.add('show');
    document.getElementById('err-msg').innerText = (err && err.message ? err.message : String(err));
  }
}
</script>
</body>
</html>
"""

build_info = "v28 · build " + datetime.now().strftime("%Y-%m-%d %H:%M")
html = HTML_TEMPLATE.replace("__SHIM__", SHIM).replace("__BUNDLE__", bundle_js).replace("__BUILD_INFO__", build_info)
HTML_PATH.write_text(html, encoding="utf-8")
size_kb = HTML_PATH.stat().st_size / 1024
print(f"Wrote {HTML_PATH} ({size_kb:.0f} KB) | {build_info}")
