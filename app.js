// Upgraded offline recruitment exam system
(function(){
  const $ = sel => document.querySelector(sel);
  const show = id => {
    document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
    const el = document.getElementById(id);
    if(el) el.classList.add('active');
    // update timer visibility only on exam page
  };

  // Navigation buttons on home mapped to pages
  document.querySelectorAll('#btn-register, #btn-login, #btn-admin-login').forEach(btn=>{
    btn.addEventListener('click', e=>{
      if(e.target.id==='btn-register') show('register');
      if(e.target.id==='btn-login') show('login');
      if(e.target.id==='btn-admin-login') show('admin-login');
    });
  });

  // Back buttons
  document.querySelectorAll('.btn-back').forEach(b=>b.addEventListener('click', ()=> show('home')));

  const LS = {
    APPLICANTS: 'recruit_applicants_v2',
    QUESTIONS: 'recruit_questions_v2',
    RESULTS: 'recruit_results_v2',
    CURRENT_USER: 'recruit_current_user_v2'
  };
  const OFFICER = { email: 'admin@kano.edu', pass: 'admin123' };

  const read = (k)=> JSON.parse(localStorage.getItem(k) || '[]');
  const write = (k,v)=> localStorage.setItem(k, JSON.stringify(v));

  // Registration
  $('#register-form').addEventListener('submit', e=>{
    e.preventDefault();
    const name = $('#reg-name').value.trim();
    const email = $('#reg-email').value.trim().toLowerCase();
    const pass = $('#reg-pass').value;
    const quali = $('#reg-quali').value.trim();
    const applicants = read(LS.APPLICANTS);
    if(applicants.find(s=>s.email===email)){
      $('#register-msg').textContent = 'An applicant with that email already exists.';
      return;
    }
    applicants.push({name,email,pass,quali,role:'applicant',id:Date.now()});
    write(LS.APPLICANTS, applicants);
    $('#register-msg').textContent = 'Registration successful. You can now login as applicant.';
    $('#register-form').reset();
  });

  # Applicant Login
  $('#login-form').addEventListener('submit', e=>{
    e.preventDefault();
    const email = $('#login-email').value.trim().toLowerCase();
    const pass = $('#login-pass').value;
    const applicants = read(LS.APPLICANTS);
    const user = applicants.find(s=>s.email===email && s.pass===pass);
    if(!user){ $('#login-msg').textContent = 'Invalid credentials.'; return; }
    localStorage.setItem(LS.CURRENT_USER, JSON.stringify(user));
    loadApplicantDashboard(user);
    show('applicant-dashboard');
    $('#login-form').reset();
    $('#login-msg').textContent = '';
  });

  # Recruitment Officer Login
  $('#admin-form').addEventListener('submit', e=>{
    e.preventDefault();
    const email = $('#admin-email').value.trim().toLowerCase();
    const pass = $('#admin-pass').value;
    if(email===OFFICER.email && pass===OFFICER.pass){
      localStorage.setItem(LS.CURRENT_USER, JSON.stringify({email,role:'officer'}));
      loadOfficerDashboard();
      show('admin-dashboard');
      $('#admin-form').reset();
      $('#admin-msg').textContent = '';
    } else {
      $('#admin-msg').textContent = 'Invalid recruitment officer credentials.';
    }
  });

  const loadApplicantDashboard = (user)=>{
    $('#applicant-welcome').textContent = `Hello, ${user.name || user.email}`;
    $('#exam-area').classList.add('hidden');
    $('#applicant-results').classList.add('hidden');
  };

  $('#applicant-logout').addEventListener('click', ()=>{
    localStorage.removeItem(LS.CURRENT_USER);
    show('home');
  });

  // Timer & Exam logic
  const TIMER_SECONDS = 15 * 60; // 15 minutes
  let timerInterval = null;
  let timeLeft = TIMER_SECONDS;
  let examActive = false;
  let currentQuestionOrder = [];

  const formatTime = (s)=>{
    const mm = String(Math.floor(s/60)).padStart(2,'0');
    const ss = String(s%60).padStart(2,'0');
    return `${mm}:${ss}`;
  };

  const updateTimerDisplay = ()=>{
    const t = $('#timer');
    if(!t) return;
    t.textContent = formatTime(timeLeft);
  };

  const startTimer = ()=>{
    // reset if already running
    clearInterval(timerInterval);
    timeLeft = TIMER_SECONDS;
    updateTimerDisplay();
    timerInterval = setInterval(()=>{
      timeLeft--;
      updateTimerDisplay();
      if(timeLeft<=0){
        clearInterval(timerInterval);
        autoSubmitExam(true);
      }
    },1000);
    examActive = true;
  };

  const stopTimer = ()=>{
    clearInterval(timerInterval);
    examActive = false;
  };

  // Randomize array helper (Fisher-Yates)
  const shuffle = (arr)=>{
    const a = arr.slice();
    for(let i=a.length-1;i>0;i--){
      const j = Math.floor(Math.random()*(i+1));
      [a[i],a[j]] = [a[j],a[i]];
    }
    return a;
  };

  // Render questions (with random order)
  const renderQuestionsForExam = ()=>{
    const qs = read(LS.QUESTIONS);
    const container = $('#questions-container');
    container.innerHTML = '';
    if(qs.length===0){ container.innerHTML = '<p>No questions yet. Contact recruitment officer.</p>'; return; }
    // create randomized order
    currentQuestionOrder = shuffle(qs.map((q,idx)=>idx));
    currentQuestionOrder.forEach((qIdx, displayIdx)=>{
      const q = qs[qIdx];
   

