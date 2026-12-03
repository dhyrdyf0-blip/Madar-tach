'use strict';

const password = document.getElementById('password');
const toggle = document.getElementById('toggle-password');
const openEye = document.getElementById('eye-open');
const closedEye = document.getElementById('eye-closed');

toggle.addEventListener('click', () => {
  const reveal = password.type === 'password';
  password.type = reveal ? 'text' : 'password';
  toggle.setAttribute('aria-label', reveal ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
  openEye.toggleAttribute('hidden', reveal);
  closedEye.toggleAttribute('hidden', !reveal);
});
