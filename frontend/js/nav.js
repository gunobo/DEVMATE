const nav = [
  { href: 'code-review.html',    label: '📋 코드 리뷰' },
  { href: 'commit-message.html', label: '✉️ 커밋 메시지' },
];

const current = location.pathname.split('/').pop();

document.querySelector('.sidebar-nav').innerHTML = nav.map(item => `
  <a href="${item.href}" class="nav-item ${current === item.href ? 'active' : ''}">
    ${item.label}
  </a>
`).join('');
