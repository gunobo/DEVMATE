const googleBtn = document.getElementById('googleBtn');
const alertBox = document.getElementById('alertBox');

googleBtn.addEventListener('click', () => {
  window.location.href = '/api/auth/google';
});