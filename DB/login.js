'use strict';

const password = document.getElementById('password');
const toggle = document.getElementById('toggle-password');
toggle.addEventListener('click', () => {
  const reveal = password.type === 'password';
  password.type = reveal ? 'text' : 'password';
  toggle.setAttribute('aria-label', reveal ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
  toggle.setAttribute('aria-pressed', String(reveal));
  document.getElementById('eye-slash').setAttribute('visibility', reveal ? 'visible' : 'hidden');
});
