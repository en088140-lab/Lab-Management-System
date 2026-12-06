(() => {
  'use strict';

  const STORAGE_KEY = 'labsync-demo-v1';
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
  const TIMES = ['8:00 - 10:00', '10:00 - 12:00', '12:00 - 2:00', '2:00 - 4:00'];
  const ROLES = ['Student', 'Faculty Staff', 'Administrator', 'Technician'];
  const ROLE_INFO = {
    'Student': { title: 'Student', subtitle: 'FCI · Computers & Info', email: 'student1@university.edu' },
    'Faculty Staff': { title: 'Faculty Staff', subtitle: 'FCI · Computers & Info', email: 'staff1@university.edu' },
    'Administrator': { title: 'Administrator', subtitle: 'Lab manager', email: 'admin1@university.edu' },
    'Technician': { title: 'Technician', subtitle: 'Equipment and faults', email: 'tech1@university.edu' }
  };

  // البريد الجامعي → الدور. في النظام الحقيقي يحدد الباك-إند الدور، هنا في الفرونت فقط.
  const EMAIL_ROLE_MAP = {
    'student1@university.edu': 'Student',
    'student2@university.edu': 'Student',
    'staff1@university.edu': 'Faculty Staff',
    'staff2@university.edu': 'Faculty Staff',
    'admin1@university.edu': 'Administrator',
    'tech1@university.edu': 'Technician'
  };

  // ===== مصفوفة الصلاحيات: كل دور وما يسمح به من صفحات وإجراءات =====
  const PERMISSIONS = {
    pages: {
      'Student':         ['schedule'],
      'Faculty Staff':   ['schedule', 'myBookings', 'reportIssue', 'notifications'],
      'Administrator':   ['requests', 'clashes', 'spaces', 'users', 'reports'],
      'Technician':      ['faults']
    },
    actions: {
      'Student':         ['navigate', 'select-slot:view'],
      'Faculty Staff':   ['navigate', 'select-slot', 'submit-booking', 'edit-booking', 'cancel-booking', 'submit-issue', 'mark-read'],
      'Administrator':   ['navigate', 'approve-request', 'reject-request', 'select-clash', 'move-clash', 'cancel-clash', 'add-space', 'edit-space', 'add-user', 'edit-user', 'toggle-user', 'export-csv', 'export-pdf', 'show-report', 'apply-space-filters', 'view-space'],
      'Technician':      ['navigate', 'toggle-equipment', 'save-faults']
    }
  };

  const roleInfo = () => ROLE_INFO[state.role] || ROLE_INFO['Faculty Staff'];
  // فحص صلاحية إجراء معيّن للدور الحالي
  const can = action => (PERMISSIONS.actions[state.role] || []).includes(action);
  // فحص صلاحية الوصول لصفحة معيّنة للدور الحالي
  const canPage = page => (PERMISSIONS.pages[state.role] || []).includes(page);
  const roleForEmail = email => EMAIL_ROLE_MAP[String(email || '').trim().toLowerCase()] || null;

  const freshState = () => ({
    role: 'Faculty Staff',
    currentPage: 'schedule',
    selectedSpaceId: 'lab3',
    selectedSlot: 'Tue|10:00 - 12:00',
    requestPurpose: 'Extra session',
    reportType: 'clash',
    requestFilter: 'Pending',
    selectedRequestId: 'r1',
    selectedBookingId: 'b1',
    selectedClashId: 'c1',
    selectedReportId: null,
    userFilter: 'All',
    spaceFilters: { type: 'All types', building: 'All buildings', seats: 'Any seats', equipment: 'All equipment' },
    reportFilters: { type: 'Space usage', space: 'All spaces', period: 'November 2026' },
    bookings: [
      { id: 'b1', spaceId: 'lab3', day: 'Tue', date: '3 Nov', time: '10:00 - 12:00', purpose: 'Extra session', status: 'Pending', reason: '', notes: 'CS practical catch-up' },
      { id: 'b2', spaceId: 'lab1', day: 'Wed', date: '4 Nov', time: '2:00 - 4:00', purpose: 'Make-up', status: 'Approved', reason: '', notes: '' },
      { id: 'b3', spaceId: 'hall1', day: 'Thu', date: '5 Nov', time: '12:00 - 2:00', purpose: 'Extra session', status: 'Rejected', reason: 'Space unavailable', notes: '' },
      { id: 'b4', spaceId: 'lab2', day: 'Sun', date: '25 Oct', time: '8:00 - 10:00', purpose: 'Extra session', status: 'Started', reason: '', notes: '' }
    ],
    requests: [
      { id: 'r1', bookingId: 'b1', requester: 'Faculty Staff', spaceId: 'lab3', day: 'Tue', date: '3 Nov', time: '10:00 - 12:00', purpose: 'Extra session', status: 'Pending', reason: 'No clash with the timetable' },
      { id: 'r2', bookingId: null, requester: 'Faculty Staff', spaceId: 'lab1', day: 'Wed', date: '4 Nov', time: '2:00 - 4:00', purpose: 'Make-up', status: 'Pending', reason: 'Replacement practical session' },
      { id: 'r3', bookingId: null, requester: 'Faculty Staff', spaceId: 'hall1', day: 'Thu', date: '5 Nov', time: '12:00 - 2:00', purpose: 'Extra session', status: 'Pending', reason: 'Department seminar' },
      { id: 'r4', bookingId: null, requester: 'Faculty Staff', spaceId: 'lab3', day: 'Mon', date: '2 Nov', time: '12:00 - 2:00', purpose: 'Extra session', status: 'Approved', reason: '' },
      { id: 'r5', bookingId: null, requester: 'Faculty Staff', spaceId: 'hall2', day: 'Sun', date: '1 Nov', time: '8:00 - 10:00', purpose: 'Extra session', status: 'Rejected', reason: 'Hall reserved for maintenance' }
    ],
    reports: [
      { id: 'rep1', type: 'Timetable clash', title: 'Two classes in Laboratory 1, Wed', spaceId: 'lab1', equipment: '', description: 'Two classes appear in the official schedule at the same time.', date: '2 Nov', status: 'Reported', by: 'Faculty Staff' },
      { id: 'rep2', type: 'Faulty equipment', title: 'Projector, Laboratory 3', spaceId: 'lab3', equipment: 'Projector', description: 'No signal.', date: '30 Oct', status: 'In progress', by: 'Faculty Staff' },
      { id: 'rep3', type: 'Faulty equipment', title: 'PC 7, Laboratory 2', spaceId: 'lab2', equipment: 'PC 7', description: 'Does not start.', date: '27 Oct', status: 'Resolved', by: 'Student' }
    ],
    clashes: [
      { id: 'c1', title: 'Two classes in Laboratory 1, Wed 2:00 - 4:00', reportedBy: 'Faculty Staff', status: 'Open', suggested: 'Laboratory 1 · Thu 2:00 - 4:00' },
      { id: 'c2', title: 'Extra booking overlaps a timetable slot, Laboratory 3', reportedBy: 'Student', status: 'Open', suggested: 'Laboratory 3 · Wed 2:00 - 4:00' }
    ],
    equipment: [
      { id: 'eq1', name: 'Projector', spaceId: 'lab3', reportedBy: 'Faculty Staff', problem: 'No signal', status: 'In progress', availability: 'Unavailable' },
      { id: 'eq2', name: 'PC 7', spaceId: 'lab2', reportedBy: 'Student', problem: 'Does not start', status: 'Reported', availability: 'Unavailable' },
      { id: 'eq3', name: 'PC 14', spaceId: 'lab1', reportedBy: 'Faculty Staff', problem: 'Keyboard keys stuck', status: 'Resolved', availability: 'Available' }
    ],
    spaces: [
      { id: 'lab3', name: 'Laboratory 3', type: 'Lab', building: 'Building B', seats: 30, description: 'Computer lab for practical sessions.', equipment: ['PC 30', 'Projector 1'], freeSlots: 8, status: 'Active' },
      { id: 'hall1', name: 'Lecture Hall 1', type: 'Lecture hall', building: 'Building A', seats: 250, description: 'Tiered hall for large classes.', equipment: ['Projector 2', 'Sound system 1'], freeSlots: 12, status: 'Active' },
      { id: 'hall2', name: 'Hall 2', type: 'Hall', building: 'Building C', seats: 60, description: 'Hall for classes and meetings.', equipment: ['Projector 1', 'Whiteboard 2'], freeSlots: 9, status: 'Active' },
      { id: 'lab1', name: 'Laboratory 1', type: 'Lab', building: 'Building A', seats: 40, description: 'Computer lab for practical sessions.', equipment: ['PC 40', 'Projector 1'], freeSlots: 6, status: 'Active' },
      { id: 'hall3', name: 'Lecture Hall 3', type: 'Lecture hall', building: 'Building B', seats: 180, description: 'Tiered hall for large classes.', equipment: ['Projector 2', 'Microphone 2'], freeSlots: 5, status: 'Active' },
      { id: 'hall5', name: 'Hall 5', type: 'Hall', building: 'Building C', seats: 45, description: 'Hall for classes and meetings.', equipment: ['Projector 1'], freeSlots: 7, status: 'Active' },
      { id: 'lab2', name: 'Laboratory 2', type: 'Lab', building: 'Building A', seats: 32, description: 'Computer lab for practical sessions.', equipment: ['PC 32', 'Projector 1'], freeSlots: 10, status: 'Active' }
    ],
    users: [
      { id: 'u1', email: 'student1@university.edu', role: 'Student', status: 'Active' },
      { id: 'u2', email: 'staff1@university.edu', role: 'Faculty Staff', status: 'Active' },
      { id: 'u3', email: 'tech1@university.edu', role: 'Technician', status: 'Active' },
      { id: 'u4', email: 'admin1@university.edu', role: 'Administrator', status: 'Active' },
      { id: 'u5', email: 'student2@university.edu', role: 'Student', status: 'Deactivated' }
    ],
    notifications: [
      { id: 'n1', type: 'Decision', title: 'Booking approved', message: 'Your request for Laboratory 3, Tue 10:00 - 12:00 was approved.', time: 'Today, 9:15', read: false },
      { id: 'n2', type: 'Reminder', title: 'Upcoming session', message: 'Reminder: Laboratory 1, Wed 2:00 - 4:00 starts in 24 hours.', time: 'Today, 8:00', read: false },
      { id: 'n3', type: 'Clash', title: 'Clash resolved', message: 'Your clash report for Laboratory 1 was resolved. The session moved to Thu 2:00 - 4:00.', time: 'Yesterday, 4:30', read: true },
      { id: 'n4', type: 'Decision', title: 'Booking update', message: 'Your request for Laboratory 5, Thu 12:00 - 2:00 was rejected. Reason: lab closed for maintenance.', time: '2 Nov, 11:10', read: true }
    ]
  });

  // ===== التاريخ والوقت الحقيقيين (بتوقيت الجهاز) =====
  const weekLabel = () => { const d = new Date(); d.setDate(d.getDate() - d.getDay()); return 'Week of ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const clockText = () => { const n = new Date(); return n.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + n.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
  setInterval(() => { const el = document.getElementById('clock'); if (el) el.textContent = clockText(); }, 15000);
  // ===== عرض الأوقات والتواريخ بشكل موحّد مع الساعة اللي فوق =====
  const SLOT_LABEL = { '8:00 - 10:00': '8:00 AM – 10:00 AM', '10:00 - 12:00': '10:00 AM – 12:00 PM', '12:00 - 2:00': '12:00 PM – 2:00 PM', '2:00 - 4:00': '2:00 PM – 4:00 PM' };
  const fmtSlot = t => SLOT_LABEL[t] || t;
  const fmtTimesIn = s => String(s ?? '').replace(/(?<![\d:])(8:00 - 10:00|10:00 - 12:00|12:00 - 2:00|2:00 - 4:00)(?!\d)/g, m => SLOT_LABEL[m]);
  const DAY_IDX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4 };
  const dateForDay = day => { const d = new Date(); d.setDate(d.getDate() - d.getDay() + (DAY_IDX[day] ?? 0)); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
  const utcDate = v => new Date(String(v).replace(' ', 'T') + 'Z');
  const localDate = v => utcDate(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const localStamp = v => localDate(v) + ', ' + utcDate(v).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const THEME_KEY = 'labsync-theme';
  const applyTheme = t => { document.documentElement.dataset.theme = t; try { localStorage.setItem(THEME_KEY, t); } catch (e) {} };
  applyTheme((() => { try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; } })() || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'));
  const toggleTheme = () => { applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); renderApp(); };
  let state = loadState();
  let isLoggedIn = false;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const getSpace = id => state.spaces.find(space => space.id === id) || state.spaces[0];
  const initials = value => String(value).split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase();
  const fmtTime = value => value || '—';
  const save = () => {};
  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return { ...freshState(), ...JSON.parse(saved) };
    } catch (err) { console.warn('Could not load local demo data', err); }
    return freshState();
  }
  const icon = (name, cls = '') => {
    const paths = {
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
      booking: '<path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8l-5-5h-2"/><path d="M15 3v5h5M8 13h8M8 17h5"/>',
      alert: '<path d="M10.3 4.3 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>',
      bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
      inbox: '<path d="M4 4h16v16H4z"/><path d="M4 13h4l2 3h4l2-3h4"/>',
      warning: '<path d="M10.3 4.3 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>',
      building: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 21V9h6v12M7 7h.01M17 7h.01M7 11h.01M17 11h.01M7 15h.01M17 15h.01"/>',
      users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
      chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-5 5"/>',
      wrench: '<path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L14 13l-3-3z"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
      menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
      close: '<path d="m18 6-12 12M6 6l12 12"/>',
      check: '<path d="m5 12 4 4L19 6"/>',
      download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      filter: '<path d="M4 7h16M7 12h10m-7 5h4"/>',
      chevron: '<path d="m9 18 6-6-6-6"/>',
      arrow: '<path d="M5 12h14m-7-7 7 7-7 7"/>',
      door: '<path d="M4 21h16M6 21V4l12-2v19M10 12h.01"/>',
      shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
      laptop: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M2 21h20m-13-4 1 4m4-4-1 4"/>',
      spark: '<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z"/>',
      logout: '<path d="M10 17l5-5-5-5m5 5H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>',
      refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2"/>',
      mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
      moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
      eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
      edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
      trash: '<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/>'
    };
    return `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.spark}</svg>`;
  };

  const NAV = {
    'Faculty Staff': [
      { id: 'schedule', label: 'Spaces & Schedule', icon: 'calendar' },
      { id: 'myBookings', label: 'My Bookings', icon: 'booking' },
      { id: 'reportIssue', label: 'Report an Issue', icon: 'alert' },
      { id: 'notifications', label: 'Notifications', icon: 'bell', count: true }
    ],
    'Student': [
      { id: 'schedule', label: 'Spaces & Schedule', icon: 'calendar' },
    ],
    'Administrator': [
      { id: 'requests', label: 'Booking Requests', icon: 'inbox', count: true },
      { id: 'clashes', label: 'Clashes & Faults', icon: 'warning' },
      { id: 'spaces', label: 'Spaces & Equipment', icon: 'building' },
      { id: 'users', label: 'Users', icon: 'users' },
      { id: 'reports', label: 'Reports', icon: 'chart' }
    ],
    'Technician': [
      { id: 'faults', label: 'Faults', icon: 'wrench' }
    ]
  };
  const PAGE_TITLES = {
    schedule: ['Spaces & Schedule', 'The official timetable stays the base. Find a free slot without disturbing scheduled classes.'],
    myBookings: ['My bookings', 'You can change or cancel a booking until the session starts.'],
    reportIssue: ['Report an issue', 'Tell us about a timetable clash or a faulty device.'],
    notifications: ['Notifications', 'Decisions, reminders, and clash updates, also sent to your university email.'],
    requests: ['Booking requests', 'Oldest first. Every request is checked against the official timetable.'],
    clashes: ['Clashes and faults', 'The official timetable always wins.'],
    faults: ['Faults', 'Equipment stays unavailable until its fault is resolved.'],
    spaces: ['Spaces and equipment', 'Add and edit labs, lecture halls, halls, and what they contain.'],
    users: ['Users', 'Add, edit, and deactivate accounts. The role decides what each user can see.'],
    reports: ['Reports', 'Space usage for November 2026. Sample figures.']
  };

  const DEMO_PASSWORD = 'labsync123';
  // التحقق من الحساب: البريد معروف، الحساب غير معطّل، وكلمة المرور صحيحة
  const authError = (email, password) => {
    if (!roleForEmail(email)) return 'Unknown account. Use one of the demo emails.';
    const u = state.users.find(x => x.email === email);
    if (u && u.status === 'Deactivated') return 'This account is deactivated. Contact the administrator.';
    if (password !== DEMO_PASSWORD) return 'Incorrect password.';
    return null;
  };
  const ROLE_DESC = { 'Student': 'View the schedule and report issues', 'Faculty Staff': 'Request and manage bookings', 'Administrator': 'Approve requests, manage spaces and users', 'Technician': 'Handle equipment faults' };
  const ROLE_ICON = { 'Student': 'eye', 'Faculty Staff': 'calendar', 'Administrator': 'shield', 'Technician': 'wrench' };
  const roleCard = (r, on, action) => `<button type="button" class="role-card ${on ? 'on' : ''}" data-action="${action}" data-email="${ROLE_INFO[r].email}" data-role="${r}"><span class="rc-ico">${icon(ROLE_ICON[r])}</span><span><strong>${r}</strong><small>${ROLE_DESC[r]}</small></span></button>`;
  function renderLogin() {
    $('#loginView').innerHTML = `
      <section class="login-brand">
        <span class="brand-word">Lab<span>Sync</span></span>
        <div class="login-copy">
          <h1>Book labs.<br>Zero clashes.</h1>
          <p>The official timetable stays the base. LabSync handles free slots, clashes and faults.</p>
          <ul class="feat"><li>${icon('check')}<span>Request a free slot in two clicks</span></li><li>${icon('check')}<span>Instant clash checking</span></li><li>${icon('check')}<span>Faults tracked until resolved</span></li></ul>
          <div class="login-art" aria-hidden="true"><div class="la-head"><span>Laboratory 3</span><b>Week of 1 Nov</b></div><div class="la-grid">${'fpfffbfffflfpfffbfffpfflf'.slice(0,20).split('').map(c => `<i class="${c === 'f' ? '' : c}"></i>`).join('')}</div></div>
        </div>
        <div class="login-foot">Faculty of Computers &amp; Information (FCI) · Secure role-based access</div>
      </section>
      <section class="login-panel">
        <button class="btn-icon login-theme-toggle" type="button" data-action="toggle-theme" aria-label="Toggle dark mode" title="Switch theme">${icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button>
        <form id="loginForm" class="login-form">
          <h2>Sign in</h2><p class="sub">Use your university email and password.</p>
          <div class="field"><label for="demoEmail">University email</label><input id="demoEmail" name="email" type="email" placeholder="name@university.edu" value="staff1@university.edu" required autocomplete="username"></div>
          <div class="field"><label for="demoPassword">Password</label><div class="pw-wrap"><input id="demoPassword" name="password" type="password" placeholder="Enter your password" required autocomplete="current-password"><button type="button" class="btn-icon pw-toggle" data-action="toggle-pw" aria-label="Show or hide password">${icon('eye')}</button></div></div>
          <button class="button primary full" type="submit">Sign in ${icon('arrow')}</button>
          <button class="button text" type="button" data-action="forgot-password">Forgot your password?</button>
          <div class="demo-box"><div class="demo-title">Demo accounts <span>password: <b>labsync123</b></span></div><div class="demo-row">${ROLES.map(r => `<button type="button" class="demo-pill ${r === 'Faculty Staff' ? 'on' : ''}" data-action="pick-demo" data-email="${ROLE_INFO[r].email}" data-role="${r}">${r}</button>`).join('')}</div></div>
        </form>
      </section>`;
  }
  function openRoleSwitcher() {
    openModal('Switch account', `You are signed in as ${roleInfo().title}. To switch, sign in to the other account.`, `<div class="field"><label for="swEmail">University email</label><input id="swEmail" name="email" type="email" required placeholder="name@university.edu" autocomplete="username"></div><div class="field"><label for="swPw">Password</label><input id="swPw" name="password" type="password" required autocomplete="current-password"></div><p class="hint">Demo password for all accounts: <strong>labsync123</strong></p>`, 'Verify and switch', 'switch-account');
  }

  function renderSidebar() {
    const info = roleInfo();
    const nav = NAV[state.role] || NAV['Faculty Staff'];
    const unread = state.notifications.filter(item => !item.read).length;
    const pendingRequests = state.requests.filter(item => item.status === 'Pending').length;
    const navHTML = nav.map(item => {
      const count = item.id === 'requests' ? pendingRequests : item.id === 'notifications' ? unread : 0;
      return `<li><button class="nav-link ${state.currentPage === item.id ? 'active' : ''}" type="button" data-action="navigate" data-page="${item.id}">${icon(item.icon)}<span>${item.label}</span>${item.count && count ? `<span class="nav-count">${count}</span>` : ''}</button></li>`;
    }).join('');
    return `<aside class="sidebar" id="sidebar">
      <span class="brand-word">Lab<span>Sync</span></span>
      <div class="nav-section-label">Workspace</div>
      <nav aria-label="Main navigation"><ul class="nav-list">${navHTML}</ul></nav>
      <div class="sidebar-spacer"></div>
      <div class="user-card"><div class="avatar">${initials(state.role)}</div><div><div class="profile-name">${escapeHTML(info.title)}</div><div class="profile-meta">${escapeHTML(info.subtitle)}</div></div></div>
      <button class="logout-btn" type="button" data-action="logout">${icon('logout')}<span>Log out</span></button>
    </aside><div class="mobile-overlay" id="mobileOverlay" data-action="close-menu"></div>`;
  }

  function renderTopbar() {
    const info = roleInfo();
    const unread = state.notifications.some(item => !item.read);
    const [title] = PAGE_TITLES[state.currentPage] || PAGE_TITLES.schedule;
    return `<header class="topbar">
      <div class="topbar-left"><button class="btn-icon menu-toggle" type="button" data-action="toggle-menu" aria-label="Open navigation">${icon('menu')}</button><div class="crumb">LabSync <span class="crumb-sep">/</span><strong>${escapeHTML(title)}</strong></div></div>
      <div class="topbar-right"><button class="btn-icon" type="button" data-action="open-palette" aria-label="Quick search (Ctrl+K)" title="Quick search (Ctrl+K)">${icon('search')}</button><button class="btn-icon" type="button" data-action="toggle-theme" aria-label="Toggle dark mode" title="Dark / light">${icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button><span class="today-label" id="clock">${clockText()}</span><button class="btn-icon notification-button" type="button" data-action="navigate" data-page="${state.role === 'Administrator' ? 'requests' : 'notifications'}" aria-label="Notifications">${icon('bell')}${unread ? '<span class="dot"></span>' : ''}</button><div class="top-user"><div class="avatar">${initials(state.role)}</div><span>${escapeHTML(info.title)}</span></div></div>
    </header>`;
  }

  function pageHeading(title, subtitle, actions = '') {
    return `<div class="page-heading"><div><div class="eyebrow">${escapeHTML(roleInfo().title)} WORKSPACE</div><h1>${escapeHTML(title)}</h1><p>${escapeHTML(subtitle)}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ''}</div>`;
  }
  function badge(status) { return `<span class="badge ${escapeHTML(String(status).toLowerCase().replace(/\s+/g, '-'))}">${escapeHTML(status)}</span>`; }
  function selectedSpace() { return getSpace(state.selectedSpaceId); }

  const scheduleCache = {};
  function scheduleMap() { return scheduleCache[state.selectedSpaceId] || {}; }

  const sf = { building: 'All buildings', seats: 'Any seats', equipment: 'All equipment' };
  const sfSelect = (key, label, opts) => `<div class="toolbar-control"><select aria-label="${label}" data-sfilter="${key}">${opts.map(o => `<option ${sf[key] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>`;
  const spaceMatches = x => sf.building === 'All buildings' || x.building === sf.building;
  function renderSchedule() {
    const space = selectedSpace();
    const canRequest = state.role !== 'Student';
    const map = scheduleMap();
    state.bookings.filter(b => b.spaceId === space.id && ['Pending', 'Approved', 'Started'].includes(b.status)).forEach(b => {
      const k = `${b.day}|${b.time}`;
      if (!map[k] || map[k].status === 'free') map[k] = { status: b.status === 'Pending' ? 'pending' : 'booked', title: b.status === 'Pending' ? 'Pending' : 'Booked', sub: b.status === 'Pending' ? 'Your request' : 'Faculty Staff' };
    });
    const keyFree = k => !map[k] || map[k].status === 'free';
    const allKeys = DAYS.flatMap(d => TIMES.map(t => `${d}|${t}`));
    const slotFree = keyFree(state.selectedSlot);
    const si = allKeys.indexOf(state.selectedSlot);
    const nearest = allKeys.filter(keyFree).sort((a, b) => Math.abs(allKeys.indexOf(a) - si) - Math.abs(allKeys.indexOf(b) - si))[0];
    const [nd, nt] = (nearest || '|').split('|');
    const selectedBits = (state.selectedSlot || '').split('|');
    const selectedDay = selectedBits[0] || 'Tue';
    const selectedTime = selectedBits[1] || TIMES[1];
    const grid = `<div class="schedule-grid"><div></div>${DAYS.map(day => `<div class="day-head">${day}</div>`).join('')}${TIMES.map(time => `<div class="time-head">${fmtSlot(time)}</div>${DAYS.map(day => {
      const key = `${day}|${time}`;
      const slot = map[key] || { status: 'free', title: 'Free' };
      const chosen = state.selectedSlot === key && slot.status === 'free';
      const statusClass = chosen ? 'selected' : slot.status;
      const canClick = slot.status === 'free' && canRequest;
      return `<button type="button" class="slot ${statusClass}" ${canClick ? `data-action="select-slot" data-day="${day}" data-time="${escapeHTML(time)}"` : ''} ${canClick ? '' : 'disabled'} aria-label="${day}, ${time}: ${escapeHTML(slot.title)}${slot.sub ? ', ' + escapeHTML(slot.sub) : ''}"><span class="slot-label">${chosen ? 'Selected' : escapeHTML(slot.title)}</span>${slot.sub ? `<span class="slot-sub">${escapeHTML(slot.sub)}</span>` : ''}</button>`;
    }).join('')}`).join('')}</div>`;
    const requestCard = canRequest ? `<form id="requestSlotForm" class="panel request-card">
      <h2>About ${escapeHTML(space.name)}</h2>${spaceInfoHTML(space)}<div class="divider"></div><h2>Request a slot</h2><div class="request-time">${selectedDay}, ${fmtSlot(selectedTime)}</div>
      <div class="field"><label for="requestPurpose">Purpose</label><select id="requestPurpose" name="purpose"><option ${state.requestPurpose === 'Extra session' ? 'selected' : ''}>Extra session</option><option ${state.requestPurpose === 'Make-up' ? 'selected' : ''}>Make-up</option><option ${state.requestPurpose === 'Department meeting' ? 'selected' : ''}>Department meeting</option><option ${state.requestPurpose === 'Other' ? 'selected' : ''}>Other</option></select></div>
      <div class="field"><label for="requestNotes">Notes</label><textarea id="requestNotes" name="notes" placeholder="Course and group"></textarea></div>
      ${slotFree ? `<div class="checked-line">${icon('check')}<span>Checked: no clash with the timetable</span></div><p class="hint">You'll be notified as soon as the administrator decides.</p>` : `<div class="checked-line bad">${icon('warning')}<span>This slot is already taken.</span></div>${nearest ? `<button type="button" class="button outline full" data-action="select-slot" data-day="${nd}" data-time="${escapeHTML(nt)}">Use nearest free slot: ${nd}, ${fmtSlot(nt)}</button>` : ''}`}
      <button class="button primary full" type="submit" ${slotFree ? '' : 'disabled'}>Send request ${icon('arrow')}</button>
    </form>` : `<aside class="panel request-card"><h2>About ${escapeHTML(space.name)}</h2>${spaceInfoHTML(space)}<p class="hint" style="margin-top:16px">View only. Choose a building and a space to see its schedule.</p></aside>`;
    return `${pageHeading(space.name, `${space.building} · ${floorLabel(space.floor)} · ${space.seats} seats · ${weekLabel()}${canRequest ? '' : ' · View only'}`, `<span class="local-pill">${icon('shield')} Official timetable locked</span>`)}
      <div class="schedule-layout"><section class="panel schedule-card"><div class="filter-row">
        ${sfSelect('building', 'Building', ['All buildings', ...[...new Set(state.spaces.map(x => x.building))].sort()])}
        <div class="toolbar-control"><select id="scheduleSpaceSelect" aria-label="Choose space">${state.spaces.filter(item => item.id === space.id || spaceMatches(item)).map(item => `<option value="${item.id}" ${item.id === space.id ? 'selected' : ''}>${escapeHTML(item.name)}</option>`).join('')}</select></div>
      </div><div class="schedule-grid-wrap">${grid}</div><div class="legend"><span class="legend-item"><i class="legend-dot locked"></i>Timetable: locked</span><span class="legend-item"><i class="legend-dot"></i>${canRequest ? 'Free: can be requested' : 'Free'}</span><span class="legend-item"><i class="legend-dot pending"></i>Pending</span><span class="legend-item"><i class="legend-dot booked"></i>Booked</span></div></section>${requestCard}</div>
      <div class="footer-note">Demo data · Saved only in this browser</div>`;
  }

  function renderMyBookings() {
    const bookings = state.bookings;
    const selected = bookings.find(item => item.id === state.selectedBookingId) || bookings[0];
    const rows = bookings.map(item => `<tr><td class="table-primary">${escapeHTML(getSpace(item.spaceId).name)}</td><td>${escapeHTML(item.day)} ${escapeHTML(item.date)}, ${escapeHTML(fmtSlot(item.time))}</td><td>${escapeHTML(item.purpose)}</td><td>${badge(item.status)}${item.status === 'Rejected' && item.reason ? `<div class="small-note rejection-reason">Reason: ${escapeHTML(item.reason)}</div>` : ''}</td><td><div class="table-actions">${['Pending', 'Approved'].includes(item.status) ? `<button class="button outline small" type="button" data-action="edit-booking" data-id="${item.id}">Edit</button><button class="button text small" type="button" data-action="cancel-booking" data-id="${item.id}">Cancel</button>` : '—'}</div></td></tr>`).join('');
    const dayOptions = DAYS.map(day => `<option value="${day}" ${day === selected?.day ? 'selected' : ''}>${({Sun:'Sunday',Mon:'Monday',Tue:'Tuesday',Wed:'Wednesday',Thu:'Thursday'})[day]}</option>`).join('');
    const spaceOptions = state.spaces.filter(space => space.status === 'Active').map(space => `<option value="${escapeHTML(space.id)}" ${space.id === selected?.spaceId ? 'selected' : ''}>${escapeHTML(space.name)}</option>`).join('');
    const panel = selected ? `<form id="editBookingForm" class="panel detail-card"><h2>Edit booking</h2><div class="detail-sub">Update the details of your reservation. Changes are saved for the administrator too.</div><div class="divider"></div><input type="hidden" name="id" value="${selected.id}"><div class="field"><label for="editBookingSpace">Laboratory / room</label><select id="editBookingSpace" name="spaceId" required>${spaceOptions}</select></div><div class="field"><label for="editBookingDay">Day</label><select id="editBookingDay" name="day" required>${dayOptions}</select></div><div class="field"><label for="editBookingTime">Time slot</label><select id="editBookingTime" name="time" required>${TIMES.map(time => `<option value="${time}" ${time === selected.time ? 'selected' : ''}>${fmtSlot(time)}</option>`).join('')}</select></div><div class="field"><label for="editBookingPurpose">Purpose</label><input id="editBookingPurpose" name="purpose" maxlength="120" required value="${escapeHTML(selected.purpose || '')}" placeholder="e.g. Practical session"></div><div class="field"><label for="editBookingNotes">Additional notes</label><textarea id="editBookingNotes" name="notes" maxlength="300" placeholder="Add any details staff should know">${escapeHTML(selected.notes || '')}</textarea></div><div class="field"><label for="editBookingReason">Reason for editing</label><textarea id="editBookingReason" name="reason" maxlength="300" placeholder="Why are you changing this booking?">${escapeHTML(selected.reason || '')}</textarea></div><div class="checked-line">${icon('check')}<span>Availability and timetable clashes are checked before saving.</span></div><p class="hint">If the booking was already approved, the administrator will see the updated details.</p><div class="detail-actions"><button class="button primary" type="submit">Save changes</button><button class="button danger" type="button" data-action="cancel-booking" data-id="${selected.id}">Cancel booking</button></div></form>` : '<div class="panel empty-state">No bookings to display.</div>';
    return `${pageHeading('My bookings', PAGE_TITLES.myBookings[1])}<div class="two-col"><section class="panel panel-pad"><div class="table-wrap"><table class="data-table"><thead><tr><th>Lab</th><th>Date and time</th><th>Purpose</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No bookings yet.</td></tr>'}</tbody></table></div></section>${panel}</div>`;
  }

  function renderReportIssue() {
    const list = state.reports.slice().reverse().map(report => `<div class="report-item"><strong>${escapeHTML(report.title)}</strong><div class="report-item-meta">Reported ${escapeHTML(report.date)} · ${badge(report.status)}</div></div>`).join('');
    const isFault = state.reportType === 'fault';
    return `${pageHeading('Report an issue', PAGE_TITLES.reportIssue[1])}<div class="two-col"><section class="panel panel-pad"><div class="issue-tabs"><button class="issue-tab ${!isFault ? 'active' : ''}" type="button" data-action="report-type" data-type="clash">Timetable clash</button><button class="issue-tab ${isFault ? 'active' : ''}" type="button" data-action="report-type" data-type="fault">Faulty equipment</button></div><form id="issueForm">
      <div class="field"><label for="issueSpace">Space</label><select id="issueSpace" name="spaceId">${state.spaces.map(item => `<option value="${item.id}" ${item.id === state.selectedSpaceId ? 'selected' : ''}>${escapeHTML(item.name)}</option>`).join('')}</select></div>
      ${isFault ? `<div class="field"><label for="issueEquipment">Equipment (for a fault)</label><select id="issueEquipment" name="equipment"><option>Projector</option><option>PC 7</option><option>PC 14</option><option>Whiteboard</option><option>Sound system</option></select></div>` : ''}
      <div class="field"><label for="issueDescription">Short description</label><textarea id="issueDescription" name="description" placeholder="What happened?" required minlength="6"></textarea></div><button class="button" type="submit">Submit report ${icon('arrow')}</button>
    </form></section><aside class="panel panel-pad"><div class="panel-head"><h2>My reports</h2><span class="badge">${state.reports.length} total</span></div><div class="report-list">${list}</div></aside></div>`;
  }

  function renderRequests() {
    const filters = ['Pending', 'Approved', 'Rejected'];
    const items = state.requests.filter(item => item.status === state.requestFilter);
    const selected = state.requests.find(item => item.id === state.selectedRequestId) || items[0] || state.requests[0];
    const rows = items.map(item => `<tr><td class="table-primary">${escapeHTML(item.requester)}</td><td>${escapeHTML(getSpace(item.spaceId).name)}</td><td>${escapeHTML(item.day)} ${escapeHTML(item.date)}, ${escapeHTML(fmtSlot(item.time))}</td><td>${badge(item.status)}</td><td>${item.status === 'Pending' ? `<div class="table-actions"><button class="button primary small" type="button" data-action="approve-request" data-id="${item.id}">Approve</button><button class="button danger small" type="button" data-action="reject-request" data-id="${item.id}">Reject</button></div>` : '—'}</td></tr>`).join('');
    const detail = selected ? `<aside class="panel detail-card"><h2>Request details</h2><div class="detail-sub">${escapeHTML(selected.requester)} · ${escapeHTML(getSpace(selected.spaceId).name)} · ${escapeHTML(selected.purpose)}</div><div class="checked-line" style="margin-top:15px">${icon('check')}<span>${escapeHTML(selected.reason || 'No clash with the timetable')}</span></div>${selected.status === 'Rejected' ? `<div class="divider"></div><div class="field"><label>Reason</label><div class="detail-sub">${escapeHTML(selected.reason || 'Not provided')}</div></div>` : selected.status === 'Pending' ? `<div class="divider"></div><div class="field"><label for="rejectReasonInline">Reason (required if rejected)</label><textarea id="rejectReasonInline" placeholder="Add a reason before rejecting"></textarea></div><div class="detail-actions"><button class="button primary" type="button" data-action="approve-request" data-id="${selected.id}">Approve</button><button class="button danger" type="button" data-action="reject-request" data-id="${selected.id}">Reject</button></div>` : `<div class="divider"></div><span class="badge ${selected.status.toLowerCase()}">${escapeHTML(selected.status)}</span>`}</aside>` : '<aside class="panel empty-state">Select a request to see its details.</aside>';
    return `${pageHeading('Booking requests', PAGE_TITLES.requests[1])}<div class="two-col"><section class="panel panel-pad"><div class="table-tabs">${filters.map(f => `<button class="table-tab ${state.requestFilter === f ? 'active' : ''}" type="button" data-action="request-filter" data-filter="${f}">${f}${f === 'Pending' ? ` ${state.requests.filter(item => item.status === f).length}` : ''}</button>`).join('')}</div><div class="table-wrap"><table class="data-table"><thead><tr><th>Requester</th><th>Lab</th><th>Date and time</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows || '<tr><td colspan="5"><div class="empty-state">No requests in this view.</div></td></tr>'}</tbody></table></div></section>${detail}</div>`;
  }

  function renderClashes() {
    const activeClashes = state.clashes.filter(item => item.status === 'Open');
    const selected = state.clashes.find(item => item.id === state.selectedClashId) || activeClashes[0];
    const items = activeClashes.map(item => `<button type="button" class="clash-item ${selected && selected.id === item.id ? 'selected' : ''}" data-action="select-clash" data-id="${item.id}"><i class="clash-marker"></i><span><strong>${escapeHTML(item.title)}</strong><span>Reported by ${escapeHTML(item.reportedBy)} · Reported</span></span></button>`).join('');
    const panel = selected ? `<aside class="panel detail-card"><h2>Resolve clash</h2><div class="detail-sub">Extra session · ${escapeHTML(selected.title.replace(/^.*?,\s*/, ''))}</div><div class="divider"></div><div class="field-label">Free slots</div><div class="selector-list">${[selected.suggested, 'Laboratory 2 · Wed 2:00 - 4:00', 'Laboratory 3 · Wed 2:00 - 4:00'].map((item, idx) => `<button type="button" class="selector-option ${idx === 0 ? 'selected' : ''}" data-action="select-alternative">${escapeHTML(item)}</button>`).join('')}</div><div class="detail-actions" style="display:grid"><button class="button primary" type="button" data-action="move-clash" data-id="${selected.id}">Move session and notify</button><button class="button danger" type="button" data-action="cancel-clash" data-id="${selected.id}">Cancel the extra booking</button></div></aside>` : '<aside class="panel empty-state">All reported clashes are resolved.</aside>';
    return `${pageHeading('Clashes and faults', PAGE_TITLES.clashes[1])}<div class="stats-grid" style="margin-top:0"><div class="panel stat-card"><div class="stat-value">${activeClashes.length}</div><div class="stat-label">Open clashes</div></div><div class="panel stat-card"><div class="stat-value">${state.equipment.filter(eq => eq.status !== 'Resolved').length}</div><div class="stat-label">Open equipment faults</div></div><div class="panel stat-card"><div class="stat-value">${state.equipment.filter(eq => eq.availability === 'Unavailable').length}</div><div class="stat-label">Unavailable equipment</div></div><div class="panel stat-card"><div class="stat-value">${state.reports.length}</div><div class="stat-label">Issue reports</div></div></div><div class="two-col"><section class="panel panel-pad"><div class="panel-head"><h2>Reported clashes</h2><span class="badge pending">${activeClashes.length} open</span></div><div class="clash-list">${items || '<div class="empty-state">No open clashes.</div>'}</div></section>${panel}</div>`;
  }

  function renderFaults() {
    const rows = state.equipment.map(item => `<tr><td class="table-primary">${escapeHTML(item.name)}</td><td>${escapeHTML(getSpace(item.spaceId).name)}</td><td>${escapeHTML(item.reportedBy)}</td><td>${escapeHTML(item.problem)}</td><td>${badge(item.status)}</td><td><select class="status-select" data-fault="${item.id}" aria-label="Fault status">${['Reported', 'In progress', 'Resolved'].map(o => `<option ${o === item.status ? 'selected' : ''}>${o}</option>`).join('')}</select></td><td>${badge(item.availability)}</td></tr>`).join('');
    return `${pageHeading('Faults', PAGE_TITLES.faults[1])}<section class="panel panel-pad"><div class="table-wrap"><table class="data-table"><thead><tr><th>Equipment</th><th>Space</th><th>Reported by</th><th>Problem</th><th>Status</th><th>Update status</th><th>Availability</th></tr></thead><tbody>${rows}</tbody></table></div><p class="hint" style="margin:15px 0 0">Equipment stays unavailable until its fault is resolved. Changing the status saves immediately and everyone sees it.</p></section>`;
  }

  function renderSpaces() {
    const f = state.spaceFilters;
    const filtered = state.spaces.filter(space => (f.type === 'All types' || space.type === f.type) && (f.building === 'All buildings' || space.building === f.building) && (f.seats === 'Any seats' || (f.seats === '30+ seats' ? space.seats >= 30 : f.seats === '100+ seats' ? space.seats >= 100 : space.seats >= 200)) && (f.equipment === 'All equipment' || space.equipment.join(' ').toLowerCase().includes(f.equipment.toLowerCase())));
    const canEditSpace = can('edit-space');
    const canViewSchedule = canPage('schedule');
    const spaceActions = (space) => {
      const btns = [];
      if (canEditSpace) btns.push(`<button class="button outline small" type="button" data-action="edit-space" data-id="${space.id}">Edit</button>`);
      if (canViewSchedule) btns.push(`<button class="button small" type="button" data-action="view-space" data-id="${space.id}">View schedule</button>`);
      return btns.length ? `<div class="table-actions">${btns.join('')}</div>` : '';
    };
    const cards = filtered.map(space => `<article class="panel space-card"><div class="space-icon">${icon(space.type === 'Lab' ? 'laptop' : 'building')}</div><h3>${escapeHTML(space.name)} <span class="badge ${space.status.toLowerCase()}">${escapeHTML(space.status)}</span></h3><div class="space-meta">${escapeHTML(space.type)} · ${escapeHTML(space.building)} · ${floorLabel(space.floor)} · ${space.seats} seats</div><p class="space-desc">${escapeHTML(space.description)}</p><div class="equipment-chips">${space.equipment.map(eq => `<span class="chip">${escapeHTML(eq)}</span>`).join('')}</div><div class="space-card-foot"><span class="free-slots">${space.freeSlots} free slots this week</span>${spaceActions(space)}</div></article>`).join('');
    const actions = can('add-space') ? `<button class="button" type="button" data-action="add-space">${icon('plus')} Add space</button>` : '';
    return `${pageHeading('Spaces and equipment', PAGE_TITLES.spaces[1], actions)}<section class="panel filter-panel"><div class="field"><label for="filterType">Type</label><select id="filterType" data-filter-key="type"><option ${f.type === 'All types' ? 'selected' : ''}>All types</option><option ${f.type === 'Lab' ? 'selected' : ''}>Lab</option><option ${f.type === 'Lecture hall' ? 'selected' : ''}>Lecture hall</option><option ${f.type === 'Hall' ? 'selected' : ''}>Hall</option></select></div><div class="field"><label for="filterBuilding">Building</label><select id="filterBuilding" data-filter-key="building">${['All buildings', 'Building A', 'Building B', 'Building C'].map(value => `<option ${f.building === value ? 'selected' : ''}>${value}</option>`).join('')}</select></div><div class="field"><label for="filterSeats">Seats</label><select id="filterSeats" data-filter-key="seats">${['Any seats', '30+ seats', '100+ seats', '200+ seats'].map(value => `<option ${f.seats === value ? 'selected' : ''}>${value}</option>`).join('')}</select></div><div class="field"><label for="filterEquipment">Equipment</label><select id="filterEquipment" data-filter-key="equipment">${['All equipment', 'Projector', 'PC', 'Whiteboard', 'Microphone'].map(value => `<option ${f.equipment === value ? 'selected' : ''}>${value}</option>`).join('')}</select></div><button class="button primary" type="button" data-action="apply-space-filters">${icon('filter')} Apply</button></section><section class="card-grid">${cards || '<div class="panel empty-state">No spaces match these filters.</div>'}</section>`;
  }

  function renderUsers() {
    const rows = state.users.map(user => `<tr><td class="table-primary">${escapeHTML(user.email)}</td><td>${escapeHTML(user.role)}</td><td>${badge(user.status)}</td><td><div class="table-actions"><button class="button outline small" type="button" data-action="edit-user" data-id="${user.id}">Edit</button><button class="button ${user.status === 'Active' ? 'danger' : 'primary'} small" type="button" data-action="toggle-user" data-id="${user.id}">${user.status === 'Active' ? 'Deactivate' : 'Activate'}</button></div></td></tr>`).join('');
    return `${pageHeading('Users', PAGE_TITLES.users[1], `<button class="button" type="button" data-action="add-user">${icon('plus')} Add user</button>`)}<section class="panel panel-pad"><div class="table-wrap"><table class="data-table"><thead><tr><th>University email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }

  function renderReports() {
    const utilization = [['Laboratory 1', 72], ['Laboratory 2', 58], ['Laboratory 3', 81], ['Lecture Hall 1', 44], ['Hall 2', 66]];
    const actions = `<button class="button outline" type="button" data-action="export-csv">${icon('download')} Export Excel</button><button class="button" type="button" data-action="export-pdf">Export PDF</button>`;
    return `${pageHeading('Reports', PAGE_TITLES.reports[1], actions)}<section class="panel panel-pad"><div class="report-filters"><div class="field"><label for="reportTypeFilter">Report type</label><select id="reportTypeFilter"><option>Space usage</option><option>Booking activity</option><option>Equipment faults</option></select></div><div class="field"><label for="reportSpaceFilter">Space</label><select id="reportSpaceFilter"><option>All spaces</option>${state.spaces.map(space => `<option>${escapeHTML(space.name)}</option>`).join('')}</select></div><div class="field"><label for="reportPeriodFilter">Period</label><select id="reportPeriodFilter"><option>November 2026</option><option>October 2026</option><option>September 2026</option></select></div><button class="button primary" type="button" data-action="show-report">Show report</button></div></section><div class="stats-grid"><article class="panel stat-card"><div class="stat-value">412</div><div class="stat-label">Booked hours</div><div class="stat-change">↑ 8% vs last month</div></article><article class="panel stat-card"><div class="stat-value">64%</div><div class="stat-label">Average utilization</div><div class="stat-change">Across ${state.spaces.length} spaces</div></article><article class="panel stat-card"><div class="stat-value">${state.requests.filter(item => item.status === 'Pending').length}</div><div class="stat-label">Pending requests</div><div class="stat-change">Needs review</div></article><article class="panel stat-card"><div class="stat-value">${state.equipment.filter(item => item.status !== 'Resolved').length}</div><div class="stat-label">Open faults</div><div class="stat-change">Equipment reported</div></article></div><section class="panel panel-pad"><div class="progress-head"><h2 class="section-title">Utilization by space</h2><span class="small-note">${escapeHTML(state.reportFilters.period)}</span></div><div class="bar-list">${utilization.map(([label, value]) => `<div class="bar-item"><span>${label}</span><div class="bar-track"><div class="bar-fill" style="width:${value}%"></div></div><span class="bar-value">${value}%</span></div>`).join('')}</div><div class="metric-strip">${icon('spark')} Sample figures for demonstration purposes.</div></section>`;
  }

  function renderNotifications() {
    const list = state.notifications.map(item => `<article class="notification-item ${item.read ? '' : 'unread'}" ${item.read ? '' : `data-action="mark-one" data-id="${item.id}" tabindex="0" role="button"`}><div class="notification-icon ${item.type === 'Reminder' ? 'warn' : item.type === 'Clash' ? 'blue' : ''}">${icon(item.type === 'Reminder' ? 'clock' : item.type === 'Clash' ? 'warning' : 'booking')}</div><div class="notification-copy"><strong>${escapeHTML(item.title)} ${!item.read ? '<span class="badge pending">New</span>' : ''}</strong><p>${escapeHTML(fmtTimesIn(item.message))}</p></div><span class="notification-time">${escapeHTML(item.time)}</span></article>`).join('');
    return `${pageHeading('Notifications', PAGE_TITLES.notifications[1], `<button class="button outline" type="button" data-action="mark-read">Mark all as read</button>`)}<section class="panel panel-pad"><div class="notification-list">${list}</div></section>`;
  }

  function renderPage() {
    // فحص صلاحية الصفحة قبل عرضها
    if (!canPage(state.currentPage)) {
      const fallback = (NAV[state.role] || NAV['Faculty Staff'])[0].id;
      state.currentPage = fallback;
    }
    switch (state.currentPage) {
      case 'schedule': return renderSchedule();
      case 'myBookings': return renderMyBookings();
      case 'reportIssue': return renderReportIssue();
      case 'notifications': return renderNotifications();
      case 'requests': return renderRequests();
      case 'clashes': return renderClashes();
      case 'faults': return renderFaults();
      case 'spaces': return renderSpaces();
      case 'users': return renderUsers();
      case 'reports': return renderReports();
      default: state.currentPage = (NAV[state.role] || NAV['Faculty Staff'])[0].id; return renderPage();
    }
  }

  function renderApp() {
    if (!isLoggedIn) return;
    const app = $('#appRoot');
    app.hidden = false;
    $('#loginView').hidden = true;
    app.innerHTML = `<div class="shell">${renderSidebar()}<main class="main">${renderTopbar()}<div class="content">${renderPage()}</div></main></div>`;
    save();
  }

  let token = null; try { token = sessionStorage.getItem('labsync-token'); } catch (e) {}
  let lastSig = '', pollTimer = null;
  const floorLabel = f => Number(f) === 0 ? 'Ground floor' : `Floor ${f}`;
  const spaceInfoHTML = sp => `<p class="detail-sub">${floorLabel(sp.floor)} · ${escapeHTML(sp.building)} · ${sp.seats} seats</p><p class="space-desc">${escapeHTML(sp.description || 'No description yet.')}</p><div class="equipment-chips">${sp.equipment.map(e => `<span class="chip">${escapeHTML(e)}</span>`).join('') || '<span class="chip">No equipment listed</span>'}</div>`;
  async function api(method, url, body) {
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401 && token && url !== '/api/login') { doLogout(); throw new Error(d.error || 'Session expired.'); }
    if (!r.ok) throw new Error(d.error || 'Request failed.');
    return d;
  }
  function applyServer(d) {
    state.spaces = d.spaces; const bk = d.bookings.map(b => ({ ...b, date: dateForDay(b.day) })); state.bookings = bk; state.requests = bk.map(b => ({ ...b, bookingId: b.id })); state.notifications = (d.notifications || []).map(n => n.created ? { ...n, time: localStamp(n.created) } : n);
    const nm = id => getSpace(id).name;
    state.reports = d.reports.map(r => ({ ...r, date: r.created ? localDate(r.created) : r.date, title: r.kind === 'fault' ? `${r.equipment}, ${nm(r.spaceId)}` : `${r.description.slice(0, 60)}, ${nm(r.spaceId)}` }));
    state.equipment = d.reports.filter(r => r.kind === 'fault').map(r => ({ id: r.id, name: r.equipment, spaceId: r.spaceId, reportedBy: r.by, problem: r.description, status: r.status, availability: r.status === 'Resolved' ? 'Available' : 'Unavailable' }));
    state.clashes = d.reports.filter(r => r.kind === 'clash').map(r => ({ id: r.id, title: r.description, reportedBy: r.by, status: ['Resolved', 'Cancelled'].includes(r.status) ? r.status : 'Open', suggested: `${nm(r.spaceId)} · Thu 2:00 - 4:00` }));
    state.users = d.users;
    if (!state.spaces.some(x => x.id === state.selectedSpaceId) && state.spaces[0]) state.selectedSpaceId = state.spaces[0].id;
  }
  async function refresh() {
    const d = await api('GET', '/api/bootstrap'); applyServer(d);
    const sch = await api('GET', `/api/spaces/${state.selectedSpaceId}/schedule`); scheduleCache[state.selectedSpaceId] = sch;
    const sig = JSON.stringify(d) + JSON.stringify(sch) + state.selectedSpaceId; const changed = sig !== lastSig; lastSig = sig; return changed;
  }
  async function mutate(fn, okMsg, undo) { try { await fn(); await refresh(); renderApp(); if (okMsg) toast(okMsg, 'success', undo); return true; } catch (e) { toast(e.message, 'error'); return false; } }
  async function pickSpace(id) { state.selectedSpaceId = id; try { await refresh(); } catch (e) {} renderApp(); }
  function startPolling() {
    clearInterval(pollTimer);
    pollTimer = setInterval(async () => { if (!isLoggedIn || document.hidden) return; try { const changed = await refresh(); const busy = $('#modalRoot').firstChild || document.activeElement?.matches('input,textarea,select'); if (changed && !busy) renderApp(); } catch (e) {} }, 4000);
  }
  async function signIn(email, password) {
    const d = await api('POST', '/api/login', { email, password });
    token = d.token; try { sessionStorage.setItem('labsync-token', token); } catch (e) {}
    state.role = d.user.role; state.currentPage = NAV[state.role][0].id; lastSig = '';
    await refresh(); isLoggedIn = true; renderApp(); startPolling(); toast(`Signed in as ${state.role}.`);
  }
  function doLogout() { clearInterval(pollTimer); token = null; try { sessionStorage.removeItem('labsync-token'); } catch (e) {} isLoggedIn = false; $('#appRoot').hidden = true; $('#loginView').hidden = false; renderLogin(); }
  function toast(message, kind = 'success', undo = null) {
    const node = document.createElement('div');
    node.className = `toast ${kind}`;
    node.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    node.innerHTML = `${icon(kind === 'error' ? 'warning' : 'check')}<span>${escapeHTML(message)}</span>${undo ? '<button type="button" class="toast-undo">Undo</button>' : ''}<button type="button" class="toast-x" aria-label="Dismiss">${icon('close')}</button>`;
    const kill = () => node.remove();
    node.querySelector('.toast-x').onclick = kill;
    const u = node.querySelector('.toast-undo'); if (u) u.onclick = () => { kill(); undo(); };
    $('#toastRegion').appendChild(node);
    window.setTimeout(kill, undo ? 6500 : 3300);
  }
  function openModal(title, description, body, submitLabel = 'Save changes', onSubmit = '') {
    $('#modalRoot').innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><div class="modal-head"><div><h2 id="modalTitle">${escapeHTML(title)}</h2><p>${escapeHTML(description || '')}</p></div><button type="button" class="btn-icon" data-action="close-modal" aria-label="Close">${icon('close')}</button></div><form id="modalForm" data-submit="${escapeHTML(onSubmit)}">${body}<div class="modal-actions"><button class="button outline" type="button" data-action="close-modal">Cancel</button><button class="button primary" type="submit">${escapeHTML(submitLabel)}</button></div></form></section></div>`;
    const focus = $('input,select,textarea', $('#modalRoot'));
    if (focus) window.setTimeout(() => focus.focus(), 20);
  }
  function closeModal() { $('#modalRoot').innerHTML = ''; }
  function addNotification(type, title, message) {
    state.notifications.unshift({ id: `n${Date.now()}`, type, title, message, time: 'Just now', read: false });
  }

  function navigate(page) {
    state.currentPage = page;
    const sidebar = $('#sidebar');
    if (sidebar) sidebar.classList.remove('open');
    const overlay = $('#mobileOverlay');
    if (overlay) overlay.classList.remove('show');
    renderApp(); $('.content')?.classList.add('enter'); window.scrollTo(0, 0);
  }

  function submitBooking(form) {
    const data = new FormData(form); const [day, time] = (state.selectedSlot || '').split('|');
    if (!day || !time) { toast('Select a free slot first.', 'error'); return; }
    state.requestPurpose = String(data.get('purpose') || 'Extra session');
    mutate(() => api('POST', '/api/bookings', { spaceId: state.selectedSpaceId, day, time, purpose: state.requestPurpose, notes: String(data.get('notes') || '') }), 'Booking request sent.');
  }
  async function changeRequestStatus(id, status, reason = '') {
    try {
      await api('POST', `/api/bookings/${id}/decision`, { status, reason });
      state.requestFilter = status;
      state.selectedRequestId = id;
      await refresh();
      renderApp();
      toast(`Booking ${status.toLowerCase()} successfully. You can find it under the ${status} tab.`, 'success');
    } catch (e) { toast(e.message, 'error'); }
  }

  function openRejectModal(id) {
    const req = state.requests.find(item => item.id === id);
    if (!req) return;
    openModal('Reject booking request', `${getSpace(req.spaceId).name} · ${req.day} ${req.date}, ${fmtSlot(req.time)}`, `<div class="field"><label for="rejectReason">Reason (required)</label><textarea id="rejectReason" name="reason" required minlength="3" placeholder="Explain why this request is rejected"></textarea></div>`, 'Reject request', 'reject-request');
    $('#modalForm').dataset.requestId = id;
  }

  function openBookingEdit(id) {
    state.selectedBookingId = id;
    renderApp();
    const panel = $('.detail-card');
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function cancelBooking(id) {
    const b = state.bookings.find(x => x.id === id); if (!b) return; const prev = b.status;
    mutate(() => api('PATCH', `/api/bookings/${id}`, { cancel: true }), 'Booking cancelled.', () => mutate(() => api('POST', `/api/bookings/${id}/restore`, { status: prev }), 'Booking restored.'));
  }

  function submitIssue(form) {
    const data = new FormData(form); const isFault = state.reportType === 'fault';
    mutate(() => api('POST', '/api/reports', { kind: isFault ? 'fault' : 'clash', spaceId: String(data.get('spaceId')), equipment: isFault ? String(data.get('equipment') || '') : '', description: String(data.get('description') || '') }), 'Your issue report was submitted.');
  }

  function openSpaceModal(id = '') {
    const space = id ? state.spaces.find(item => item.id === id) : { id: '', name: '', type: 'Lab', building: 'Building A', floor: 0, seats: 30, description: '', equipment: [], freeSlots: 8, status: 'Active' };
    const isNew = !id;
    openModal(isNew ? 'Add a space' : 'Edit space', 'Update the space details and equipment available.', `<div class="modal-grid"><div class="field"><label for="spaceName">Name</label><input id="spaceName" name="name" value="${escapeHTML(space.name)}" required></div><div class="field"><label for="spaceType">Type</label><select id="spaceType" name="type">${['Lab', 'Lecture hall', 'Hall'].map(type => `<option ${space.type === type ? 'selected' : ''}>${type}</option>`).join('')}</select></div><div class="field"><label for="spaceBuilding">Building</label><input id="spaceBuilding" name="building" list="buildingList" value="${escapeHTML(space.building)}" required><datalist id="buildingList">${[...new Set(state.spaces.map(x => x.building))].map(b => `<option value="${escapeHTML(b)}">`).join('')}</datalist></div><div class="field"><label for="spaceSeats">Seats</label><input id="spaceSeats" name="seats" type="number" min="1" value="${space.seats}" required></div><div class="field"><label for="spaceFloor">Floor (0 = ground)</label><input id="spaceFloor" name="floor" type="number" min="0" value="${space.floor ?? 0}" required></div></div><div class="field"><label for="spaceDescription">Description (shown to everyone who books)</label><textarea id="spaceDescription" name="description" placeholder="What is in this room and what it is used for">${escapeHTML(space.description)}</textarea></div><div class="field"><label for="spaceEquipment">Equipment (comma separated, e.g. PC x30, Projector x1)</label><input id="spaceEquipment" name="equipment" value="${escapeHTML(space.equipment.join(', '))}"></div>`, isNew ? 'Add space' : 'Save space', 'space-save');
    $('#modalForm').dataset.spaceId = id;
  }

  function openUserModal(id = '') {
    const user = id ? state.users.find(item => item.id === id) : { email: '', role: 'Student', status: 'Active' };
    const isNew = !id;
    openModal(isNew ? 'Add user' : 'Edit user', 'Create a local demo account or update this user.', `<div class="field"><label for="userEmail">University email</label><input id="userEmail" name="email" type="email" value="${escapeHTML(user.email)}" required placeholder="name@university.edu"></div><div class="field"><label for="userRole">Role</label><select id="userRole" name="role">${ROLES.map(role => `<option ${user.role === role ? 'selected' : ''}>${role}</option>`).join('')}</select></div>`, isNew ? 'Save user' : 'Update user', 'user-save');
    $('#modalForm').dataset.userId = id;
  }

  function handleModalSubmit(form) {
    const data = new FormData(form);
    const action = form.dataset.submit;
    if (action === 'reject-request') {
      const reason = String(data.get('reason') || '').trim();
      if (!reason) { toast('A reason is required when rejecting.', 'error'); return; }
      closeModal(); changeRequestStatus(form.dataset.requestId, 'Rejected', reason);
    } else if (action === 'space-save') {
      const body = { name: String(data.get('name')).trim(), type: String(data.get('type')), building: String(data.get('building')).trim(), floor: data.get('floor'), seats: data.get('seats'), description: String(data.get('description') || ''), equipment: String(data.get('equipment') || '').split(',').map(x => x.trim()).filter(Boolean) };
      const id = form.dataset.spaceId;
      mutate(() => api(id ? 'PUT' : 'POST', id ? `/api/spaces/${id}` : '/api/spaces', body), id ? 'Space updated for everyone.' : 'Space added for everyone.').then(ok => ok && closeModal());
    } else if (action === 'user-save') {
      const email = String(data.get('email')).trim().toLowerCase(), role = String(data.get('role')), uid = form.dataset.userId;
      mutate(() => uid ? api('PATCH', `/api/users/${uid}`, { role }) : api('POST', '/api/users', { email, role }), 'User saved.').then(ok => ok && closeModal());
    } else if (action === 'switch-account') {
      signIn(String(data.get('email')).trim().toLowerCase(), String(data.get('password') || '')).then(closeModal).catch(e => toast(e.message, 'error'));
    }
  }

  function exportCSV() {
    const lines = [['Space', 'Building', 'Seats', 'Utilization'], ['Laboratory 1', 'Building A', '40', '72%'], ['Laboratory 2', 'Building A', '32', '58%'], ['Laboratory 3', 'Building B', '30', '81%'], ['Lecture Hall 1', 'Building A', '250', '44%'], ['Hall 2', 'Building C', '60', '66%']];
    const csv = '\ufeff' + lines.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'labsync-space-usage-november-2026.csv'; link.click(); URL.revokeObjectURL(url);
    toast('Sample report exported as CSV.');
  }

  function openPalette() {
    const items = [...(NAV[state.role] || []).map(n => ({ label: n.label, hint: 'Go to page', icon: n.icon, run: () => navigate(n.id) })),
            { label: 'Toggle dark mode', hint: 'Appearance', icon: 'moon', run: toggleTheme },
      { label: 'Log out', hint: 'Account', icon: 'logout', run: () => $('[data-action="logout"]')?.click() }];
    let idx = 0, shown = items;
    $('#modalRoot').innerHTML = `<div class="modal-backdrop top" data-action="backdrop-close"><section class="modal palette" role="dialog" aria-modal="true" aria-label="Quick search"><input id="paletteInput" type="text" placeholder="Search pages and actions…" autocomplete="off"><ul id="paletteList"></ul><div class="palette-foot">↑↓ navigate · Enter select · Esc close</div></section></div>`;
    const input = $('#paletteInput'), list = $('#paletteList');
    const draw = () => { list.innerHTML = shown.map((it, i) => `<li><button type="button" class="palette-item ${i === idx ? 'on' : ''}" data-i="${i}">${icon(it.icon)}<span>${escapeHTML(it.label)}</span><em>${it.hint}</em></button></li>`).join('') || '<li class="palette-empty">No matches</li>'; };
    const run = i => { const it = shown[i]; if (!it) return; closeModal(); it.run(); };
    input.addEventListener('input', () => { const q = input.value.toLowerCase(); shown = items.filter(i => i.label.toLowerCase().includes(q)); idx = 0; draw(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); idx = Math.min(idx + 1, shown.length - 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); idx = Math.max(idx - 1, 0); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(idx); }
    });
    list.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) run(+b.dataset.i); });
    draw(); input.focus();
  }
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && isLoggedIn) { e.preventDefault(); openPalette(); }
    else if (e.key === 'Escape' && $('#modalRoot').firstChild) closeModal();
  });
  // إجراءات عامة مسموح بها لكل الأدوار (لا تحتاج لفحص صلاحية)
  const ALWAYS_ALLOWED = ['navigate', 'toggle-menu', 'close-menu', 'logout', 'forgot-password', 'reset-demo', 'report-type', 'request-filter', 'select-alternative', 'close-modal', 'backdrop-close', 'toggle-theme', 'open-palette', 'pick-demo', 'mark-one', 'switch-role', 'toggle-pw'];
  // رسالة الرفض عند محاولة إجراء غير مسموح
  const deny = (action) => toast(`"${action}" is not allowed for ${state.role}.`, 'error');

  function handleClick(event) {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const { action, page, id, day, time, filter, type } = target.dataset;
    if (action === 'backdrop-close') { if (event.target === target) closeModal(); return; }
    // فحص الصلاحية: إذا لم يكن الإجراء عاماً ولا مسموحاً للدور الحالي، ارفضه
    if (!ALWAYS_ALLOWED.includes(action) && !can(action)) {
      deny(action);
      return;
    }
    switch (action) {
      case 'navigate':
        // منع التنقل لصفحة لا يملك الدور صلاحية رؤيتها
        if (!canPage(page)) { deny(`view ${page}`); return; }
        navigate(page); break;
      case 'toggle-menu': $('#sidebar')?.classList.toggle('open'); $('#mobileOverlay')?.classList.toggle('show'); break;
      case 'close-menu': $('#sidebar')?.classList.remove('open'); target.classList.remove('show'); break;
      case 'logout': doLogout(); break;
      case 'forgot-password': toast('Password reset is not connected in this local demo.'); break;
      case 'reset-demo':
        if (window.confirm('Reset all local sample data to its original state?')) { localStorage.removeItem(STORAGE_KEY); state = freshState(); save(); renderApp(); toast('Demo data reset to defaults.'); }
        break;
      case 'select-slot': state.selectedSlot = `${day}|${time}`; renderApp(); break;
      case 'report-type': state.reportType = type; renderApp(); break;
      case 'request-filter': state.requestFilter = filter; state.selectedRequestId = state.requests.find(item => item.status === filter)?.id || null; renderApp(); break;
      case 'approve-request': changeRequestStatus(id, 'Approved'); break;
      case 'reject-request': {
        const inlineReason = $('#rejectReasonInline')?.value.trim();
        if (inlineReason) changeRequestStatus(id, 'Rejected', inlineReason); else openRejectModal(id);
        break;
      }
      case 'edit-booking': openBookingEdit(id); break;
      case 'cancel-booking': cancelBooking(id); break;
      case 'select-clash': state.selectedClashId = id; renderApp(); break;
      case 'select-alternative': $$('.selector-option').forEach(item => item.classList.toggle('selected', item === target)); break;
            case 'move-clash': mutate(() => api('PATCH', `/api/reports/${id}`, { status: 'Resolved' }), 'Clash resolved.'); break;
      case 'cancel-clash': mutate(() => api('PATCH', `/api/reports/${id}`, { status: 'Cancelled' }), 'Extra booking cancelled.'); break;
      case 'add-space': openSpaceModal(); break;
      case 'edit-space': openSpaceModal(id); break;
      case 'view-space': state.currentPage = 'schedule'; state.selectedSlot = 'Tue|10:00 - 12:00'; pickSpace(id); break;
      case 'apply-space-filters': renderApp(); toast('Space filters applied.'); break;
      case 'add-user': openUserModal(); break;
      case 'edit-user': openUserModal(id); break;
            case 'toggle-user': { const u = state.users.find(x => x.id === id); if (u) mutate(() => api('PATCH', `/api/users/${id}`, { status: u.status === 'Active' ? 'Deactivated' : 'Active' }), 'Account updated.'); break; }
      case 'mark-read': mutate(() => api('PATCH', '/api/notifications/read-all'), 'All notifications marked as read.'); break;
      case 'export-csv': exportCSV(); break;
      case 'export-pdf': window.print(); break;
      case 'show-report': {
        state.reportFilters.type = $('#reportTypeFilter')?.value || 'Space usage';
        state.reportFilters.space = $('#reportSpaceFilter')?.value || 'All spaces';
        state.reportFilters.period = $('#reportPeriodFilter')?.value || 'November 2026';
        save(); renderApp(); toast(`${state.reportFilters.type} report shown.`); break;
      }
      case 'toggle-theme': toggleTheme(); break;
      case 'open-palette': openPalette(); break;
      case 'pick-demo': $('#demoEmail').value = target.dataset.email; $$('.demo-pill').forEach(c => c.classList.toggle('on', c === target)); break;
      case 'mark-one': mutate(() => api('PATCH', `/api/notifications/${id}/read`), null); break;
      case 'switch-role': openRoleSwitcher(); break;
      case 'toggle-pw': { const i = $('#demoPassword'); i.type = i.type === 'password' ? 'text' : 'password'; break; }
      case 'close-modal': closeModal(); break;
      default: break;
    }
  }

  document.addEventListener('click', handleClick);
  document.addEventListener('submit', event => {
    const form = event.target;
    if (form.id === 'loginForm') {
      event.preventDefault();
      signIn($('#demoEmail').value.trim().toLowerCase(), $('#demoPassword').value).catch(e => toast(e.message, 'error'));
    } else if (form.id === 'requestSlotForm') {
      event.preventDefault();
      if (!can('submit-booking')) { deny('submit-booking'); return; }
      state.requestPurpose = $('#requestPurpose').value; submitBooking(form);
    } else if (form.id === 'issueForm') {
      event.preventDefault();
      if (!can('submit-issue')) { deny('submit-issue'); return; }
      submitIssue(form);
    } else if (form.id === 'editBookingForm') {
      event.preventDefault();
      if (!can('edit-booking')) { deny('edit-booking'); return; }
      const data = new FormData(form); mutate(() => api('PATCH', `/api/bookings/${data.get('id')}`, { spaceId: String(data.get('spaceId')), day: String(data.get('day')), time: String(data.get('time')), purpose: String(data.get('purpose') || '').trim(), notes: String(data.get('notes') || '').trim(), reason: String(data.get('reason') || '').trim() }), 'Booking details updated successfully.');
    } else if (form.id === 'modalForm') {
      event.preventDefault();
      // فحص صلاحية الإجراء داخل المودال قبل التنفيذ
      const submitAction = form.dataset.submit;
      const actionMap = { 'reject-request': 'reject-request', 'space-save': form.dataset.spaceId ? 'edit-space' : 'add-space', 'user-save': form.dataset.userId ? 'edit-user' : 'add-user' };
      const required = actionMap[submitAction];
      if (required && !can(required)) { deny(required); closeModal(); return; }
      handleModalSubmit(form);
    }
  });

  document.addEventListener('change', event => {
    const target = event.target;
    if (target.id === 'scheduleSpaceSelect') {
      pickSpace(target.value);
    } else if (target.dataset.fault) {
      mutate(() => api('PATCH', `/api/reports/${target.dataset.fault}`, { status: target.value }), `Marked ${target.value.toLowerCase()}.`);
    } else if (target.dataset.sfilter) {
      sf[target.dataset.sfilter] = target.value; const first = state.spaces.find(spaceMatches);
      if (first && !spaceMatches(selectedSpace())) pickSpace(first.id); else renderApp();
    } else if (target.dataset.filterKey) {
      state.spaceFilters[target.dataset.filterKey] = target.value; renderApp();
    }
  });

  (async () => {
    if (token) { try { const me = await api('GET', '/api/me'); state.role = me.role; state.currentPage = NAV[me.role][0].id; await refresh(); isLoggedIn = true; renderApp(); startPolling(); return; } catch (e) {} }
    renderLogin();
  })();
})();
