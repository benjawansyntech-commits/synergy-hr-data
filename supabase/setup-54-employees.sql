-- Synergy HR — 54 Employees Setup v3 (with real Emp Codes)
-- สร้าง Auth users ใน Dashboard ก่อน แล้วรัน SQL นี้

create extension if not exists pgcrypto;

-- Reset passwords ตาม role
update auth.users set
  encrypted_password = crypt(
    case
      when lower(email) in ('niti.mekmok@syntechnology.com','emmy@syntechnology.com','kritayot.k@syntechnology.com') then 'Clevel@SYNGRUOP123'
      when lower(email) in ('yuthana.p@syntechnology.com','benjawan.c@syntechnology.com') then 'Admin@SYNGRUOP123'
      when lower(email) = 'kanisanan.b@syntechnology.com' then 'Hrmgr@SYNGRUOP123'
      when lower(email) in ('chirawat.k@syntechnology.com','weradech.k@syntechnology.com','arnon.t@syntechnology.com','jirapa.p@syntechnology.com','norachon.p@syntechnology.com','narongrat.s@syntechnology.com','settakan.s@syntechnology.com','usanee.r@syntechnology.com') then 'Mgr@SYNGRUOP123'
      else 'Employee@SYN2026'
    end,
    gen_salt('bf')
  ),
  email_confirmed_at = coalesce(email_confirmed_at, now())
where lower(email) like '%@syntechnology.com';

insert into public.profiles (id, username, display_name, role, available_roles, dept, emp_code) values
  ((select id from auth.users where lower(email) = lower('Niti.Mekmok@Syntechnology.com')), 'Niti.Mekmok', 'Mr. Niti Mekmok', 'ceo', array['ceo'], 'Management', '2008001'),
  ((select id from auth.users where lower(email) = lower('Emmy@syntechnology.com')), 'Emmy', 'Ms. Rassamee "Emmy" Suebchompoo', 'ceo', array['ceo'], 'Management', '2008002'),
  ((select id from auth.users where lower(email) = lower('tom@syntechnology.com')), 'tom', 'Mr. Pornchai "Tom" Phutonglong', 'employee', array['employee'], 'SC', '2013040'),
  ((select id from auth.users where lower(email) = lower('wanwisa.p@syntechnology.com')), 'wanwisa.p', 'Ms. Wanwisa Pasanam', 'employee', array['employee'], 'QA', '2015068'),
  ((select id from auth.users where lower(email) = lower('chirawat.k@syntechnology.com')), 'chirawat.k', 'Mr. Chirawat Kongsab', 'deptMgr', array['deptMgr'], 'PD-PC & QA', '2017014'),
  ((select id from auth.users where lower(email) = lower('thanakit.p@syntechnology.com')), 'thanakit.p', 'Mr. Thanakit Prachumpob', 'employee', array['employee'], 'PD', '2017024'),
  ((select id from auth.users where lower(email) = lower('wilaiwan.k@syntechnology.com')), 'wilaiwan.k', 'Ms. Wilaiwan Kitiphong', 'employee', array['employee'], 'HR & Admin', '2017027'),
  ((select id from auth.users where lower(email) = lower('wiroj.m@syntechnology.com')), 'wiroj.m', 'Mr. Wiroj Markmoon', 'employee', array['employee'], 'HR & Admin', '2018015'),
  ((select id from auth.users where lower(email) = lower('panudet.w@syntechnology.com')), 'panudet.w', 'Mr. Panudet Weawnin', 'employee', array['employee'], 'HR & Admin', '2020003'),
  ((select id from auth.users where lower(email) = lower('sripraprai.w@syntechnology.com')), 'sripraprai.w', 'Ms. Sripraprai Wannarot', 'employee', array['employee'], 'PMO', '2021007'),
  ((select id from auth.users where lower(email) = lower('todsapon.p@syntechnology.com')), 'todsapon.p', 'Mr. Todsapon Puntuwattana', 'employee', array['employee'], 'R&D & Engineering', '2021019'),
  ((select id from auth.users where lower(email) = lower('weradech.k@syntechnology.com')), 'weradech.k', 'Mr. Weradech Kumtong', 'deptMgr', array['deptMgr'], 'PD-PC & QA', '2022004'),
  ((select id from auth.users where lower(email) = lower('arnon.y@syntechnology.com')), 'arnon.y', 'Mr. Arnon Yodphikul', 'employee', array['employee'], 'MKT', '2022007'),
  ((select id from auth.users where lower(email) = lower('yuthana.p@syntechnology.com')), 'yuthana.p', 'Mr. Yuthana Peerayut', 'admin', array['admin','hrMgr'], 'HR & Admin', '2022010'),
  ((select id from auth.users where lower(email) = lower('yanyong.a@syntechnology.com')), 'yanyong.a', 'Mr. Yanyong Aengsuk', 'employee', array['employee'], 'PD', '2022011'),
  ((select id from auth.users where lower(email) = lower('patcharaporn.p@syntechnology.com')), 'patcharaporn.p', 'Miss Patcharaporn Praditsuwan', 'employee', array['employee'], 'HR & Admin', '2022016'),
  ((select id from auth.users where lower(email) = lower('chatthip.s@syntechnology.com')), 'chatthip.s', 'Miss Chatthip Somsri', 'employee', array['employee'], 'QA', '2022019'),
  ((select id from auth.users where lower(email) = lower('arnon.t@syntechnology.com')), 'arnon.t', 'Mr. Arnon Thongtem', 'deptMgr', array['deptMgr'], 'R&D', '2022023'),
  ((select id from auth.users where lower(email) = lower('jirapa.p@syntechnology.com')), 'jirapa.p', 'Miss Jirapa Prompakdee', 'deptMgr', array['deptMgr'], 'SC', '2023003'),
  ((select id from auth.users where lower(email) = lower('navapat.m@syntechnology.com')), 'navapat.m', 'Miss Navapat Maneewong', 'employee', array['employee'], 'PMO', '2023006'),
  ((select id from auth.users where lower(email) = lower('adisak.r@syntechnology.com')), 'adisak.r', 'Mr. Adisak Ramphakdee', 'employee', array['employee'], 'R&D & Engineering', '2023009'),
  ((select id from auth.users where lower(email) = lower('satapon.n@syntechnology.com')), 'satapon.n', 'Mr. Satapon Nasa', 'employee', array['employee'], 'PMO', '2023010'),
  ((select id from auth.users where lower(email) = lower('norachon.p@syntechnology.com')), 'norachon.p', 'Mr. Norachon Piyanuntavong', 'deptMgr', array['deptMgr'], 'PM', '2024005'),
  ((select id from auth.users where lower(email) = lower('kotchapat.j@syntechnology.com')), 'kotchapat.j', 'Mr. Kotchapat Jampartes', 'employee', array['employee'], 'PD', '2024009'),
  ((select id from auth.users where lower(email) = lower('narongrat.s@syntechnology.com')), 'narongrat.s', 'Mr. Narongrat Srimee', 'deptMgr', array['deptMgr'], 'R&D', '2024010'),
  ((select id from auth.users where lower(email) = lower('natchamol.t@syntechnology.com')), 'natchamol.t', 'Miss Natchamol Tempachana', 'employee', array['employee'], 'F&A', '2024012'),
  ((select id from auth.users where lower(email) = lower('wasana.s@syntechnology.com')), 'wasana.s', 'Miss Wasana Srisopa', 'employee', array['employee'], 'PMO', '2024013'),
  ((select id from auth.users where lower(email) = lower('siraporn.s@syntechnology.com')), 'siraporn.s', 'Miss Siraporn Suksawaeng', 'employee', array['employee'], 'F&A', '2024015'),
  ((select id from auth.users where lower(email) = lower('weerapol.s@syntechnology.com')), 'weerapol.s', 'Mr. Weerapol Sretim', 'employee', array['employee'], 'HR & Admin', '2024020'),
  ((select id from auth.users where lower(email) = lower('thantika.p@syntechnology.com')), 'thantika.p', 'Miss Thantika Phomtam', 'employee', array['employee'], 'QA', '2024021'),
  ((select id from auth.users where lower(email) = lower('pisitsirichot.r@syntechnology.com')), 'pisitsirichot.r', 'Mr. Pisitsirichot Ruampukdee', 'employee', array['employee'], 'R&D & Engineering', '2024025'),
  ((select id from auth.users where lower(email) = lower('nawaporn.j@syntechnology.com')), 'nawaporn.j', 'Miss Nawaporn Janya', 'employee', array['employee'], 'SC', '2024026'),
  ((select id from auth.users where lower(email) = lower('matsaya.l@syntechnology.com')), 'matsaya.l', 'Mrs. Matsaya Laosuwan', 'employee', array['employee'], 'SC', '2025001'),
  ((select id from auth.users where lower(email) = lower('benjawan.c@syntechnology.com')), 'benjawan.c', 'Miss Benjawan Chokkamjun', 'admin', array['admin','hrStaff'], 'HR & Admin', '2025002'),
  ((select id from auth.users where lower(email) = lower('thippakorn.k@syntechnology.com')), 'thippakorn.k', 'Miss Thippakorn Khongto', 'employee', array['employee'], 'F&A', '2025004'),
  ((select id from auth.users where lower(email) = lower('prelada.p@syntechnology.com')), 'prelada.p', 'Miss Prelada Prommanoch', 'employee', array['employee'], 'PMO', '2025005'),
  ((select id from auth.users where lower(email) = lower('natkrita.b@syntechnology.com')), 'natkrita.b', 'Miss Natkrita Buaphuean', 'employee', array['employee'], null, null),
  ((select id from auth.users where lower(email) = lower('teerakarn.p@syntechnology.com')), 'teerakarn.p', 'Mr. Teerakarn Petchann', 'employee', array['employee'], 'R&D & Engineering', '2025008'),
  ((select id from auth.users where lower(email) = lower('sukumaporn.m@syntechnology.com')), 'sukumaporn.m', 'Miss Sukumaporn Muaunwongtum', 'employee', array['employee'], 'R&D & Engineering', '2025009'),
  ((select id from auth.users where lower(email) = lower('kritayot.k@syntechnology.com')), 'kritayot.k', 'Mr. Kritayot Kitsongsernthon', 'ceo', array['ceo'], 'Marketing', '2025010'),
  ((select id from auth.users where lower(email) = lower('settakan.s@syntechnology.com')), 'settakan.s', 'Mr. Settakan Suwannawat', 'deptMgr', array['deptMgr'], 'R&D', '2025011'),
  ((select id from auth.users where lower(email) = lower('kanisanan.b@syntechnology.com')), 'kanisanan.b', 'Miss Kanisanan Boonkhien', 'faMgr', array['faMgr','deptMgr'], 'FA', '2025012'),
  ((select id from auth.users where lower(email) = lower('usanee.r@syntechnology.com')), 'usanee.r', 'Miss Usanee Rachataphornpak', 'deptMgr', array['deptMgr'], 'MKT', '2026001'),
  ((select id from auth.users where lower(email) = lower('panuwat.k@syntechnology.com')), 'panuwat.k', 'Mr. Panuwat Kiatdechawit', 'employee', array['employee'], 'R&D & Engineering', '2026003'),
  ((select id from auth.users where lower(email) = lower('SYNHUBinfo@Syntechnology.com')), 'SYNHUBinfo', 'Ms. Tanpitcha Tarasee', 'employee', array['employee'], 'Incubation', '2012013'),
  ((select id from auth.users where lower(email) = lower('jariyaporn.k@syntechnology.com')), 'jariyaporn.k', 'Miss Jariyaporn Kornkasamphiphat', 'employee', array['employee'], 'Marketing', '2566007'),
  ((select id from auth.users where lower(email) = lower('tanapon.c@syntechnology.com')), 'tanapon.c', 'Mr. Tanapon Chantasasawat', 'employee', array['employee'], 'Incubation', '2567017'),
  ((select id from auth.users where lower(email) = lower('warinya.p@syntechnology.com')), 'warinya.p', 'Miss Warinya Pattharangkul', 'employee', array['employee'], 'Incubation', '2569003'),
  ((select id from auth.users where lower(email) = lower('tanwarat.w@syntechnology.com')), 'tanwarat.w', 'Miss Tanwarat Wongchompoo', 'employee', array['employee'], null, null),
  ((select id from auth.users where lower(email) = lower('yaowarat.s@syntechnology.com')), 'yaowarat.s', 'Miss Yaowarat Suwannet', 'employee', array['employee'], null, null),
  ((select id from auth.users where lower(email) = lower('sasithorn.i@syntechnology.com')), 'sasithorn.i', 'Miss Sasithorn Itsarangkul Na Ayutaya', 'employee', array['employee'], null, null),
  ((select id from auth.users where lower(email) = lower('attapol.r@syntechnology.com')), 'attapol.r', 'Mr. Attapol Rimmai', 'employee', array['employee'], null, null),
  ((select id from auth.users where lower(email) = lower('malai.b@syntechnology.com')), 'malai.b', 'Miss Malai Bunmak', 'employee', array['employee'], null, null),
  ((select id from auth.users where lower(email) = lower('pakin.p@syntechnology.com')), 'pakin.p', 'Mr. Pakin Prangpet', 'employee', array['employee'], null, null)
on conflict (id) do update set
  role = excluded.role,
  username = excluded.username,
  display_name = excluded.display_name,
  available_roles = excluded.available_roles,
  dept = excluded.dept,
  emp_code = excluded.emp_code;

select username, role, available_roles, dept, emp_code from public.profiles order by role, username;