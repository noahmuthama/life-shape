(function () {
  if (LS.session.get()) { location.replace('studio.html'); return; }
  const $ = id => document.getElementById(id);
  let mode = new URLSearchParams(location.search).get('mode') === 'signup' ? 'signup' : 'login';
  function setMode(m) {
    mode = m;
    $('tab-login').setAttribute('aria-selected', m === 'login');
    $('tab-signup').setAttribute('aria-selected', m === 'signup');
    $('nameRow').classList.toggle('hidden', m !== 'signup');
    $('submitBtn').textContent = m === 'signup' ? 'Create account' : 'Log in';
    $('password').autocomplete = m === 'signup' ? 'new-password' : 'current-password';
    $('msg').textContent = '';
  }
  const say = (t, err) => { $('msg').textContent = t; $('msg').className = 'msg' + (err ? ' err' : ''); };
  $('tab-login').onclick = () => setMode('login');
  $('tab-signup').onclick = () => setMode('signup');
  setMode(mode);

  $('authForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('name').value.trim(), email = $('email').value.trim().toLowerCase(), password = $('password').value;
    if (mode === 'signup' && !name) return say('Enter your name.', true);
    if (!LS.utils.isEmail(email)) return say('Enter a valid email address.', true);
    if (password.length < 6) return say('Use a password of at least 6 characters.', true);
    if (LS.config.SCRIPT_URL.startsWith('PASTE')) return say('Add your Google Script URL in js/core/config.js first.', true);
    if (!navigator.onLine) return say('You are offline. Connect to the internet to continue.', true);
    $('submitBtn').disabled = true; say(mode === 'signup' ? 'Creating your account...' : 'Logging in...');
    try {
      // text/plain avoids a CORS preflight, which Apps Script does not support.
      const res = await fetch(LS.config.SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: mode, name, email, password }) });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Something went wrong.');
      LS.session.set({ name: data.name, email: data.email });
      location.href = 'studio.html';
    } catch (err) { say(err.message || 'Could not reach the server. Try again.', true); }
    $('submitBtn').disabled = false;
  });
})();
