// Page guard: studio needs a logged-in user.
if (!LS.session.get()) location.replace('auth.html?mode=login');
