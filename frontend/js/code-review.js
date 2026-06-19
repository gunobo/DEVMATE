const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const fileTree = document.getElementById('fileTree');
const fileTabs = document.getElementById('fileTabs');
const reviewList = document.getElementById('reviewList');
const dangerCount = document.getElementById('dangerCount');
const warningCount = document.getElementById('warningCount');
const suggestCount = document.getElementById('suggestCount');
const reviewAllBtn = document.getElementById('reviewAllBtn');
const chatInput = document.getElementById('chatInput');

let currentFile = null;
let uploadedFiles = [];

uploadZone.addEventListener('click', () => fileInput.click());
uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.style.borderColor = 'var(--accent-dim)'; });
uploadZone.addEventListener('dragleave', () => { uploadZone.style.borderColor = ''; });
uploadZone.addEventListener('drop', e => {
  e.preventDefault();
  uploadZone.style.borderColor = '';
  const file = e.dataTransfer.files[0];
  if (file) handleUpload(file);
});
fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) handleUpload(fileInput.files[0]);
});

async function handleUpload(file) {
  uploadZone.querySelector('.upload-text').textContent = file.name;

  const formData = new FormData();
  formData.append('file', file);

  try {
    const res = await fetch('/api/review/upload', { method: 'POST', body: formData });
    const data = await res.json();
    uploadedFiles = data.files || [];
    renderFileTree(uploadedFiles);
  } catch {
    uploadZone.querySelector('.upload-text').textContent = '업로드 실패. 다시 시도해주세요.';
  }
}

function renderFileTree(files) {
  fileTree.innerHTML = '';

  const grouped = {};
  files.forEach(f => {
    const parts = f.path.split('/');
    const dir = parts.length > 1 ? parts[0] : '';
    if (!grouped[dir]) grouped[dir] = [];
    grouped[dir].push(f);
  });

  Object.entries(grouped).forEach(([dir, items]) => {
    if (dir) {
      const folder = document.createElement('div');
      folder.className = 'tree-item folder';
      folder.textContent = `📁 ${dir}/`;
      fileTree.appendChild(folder);
    }
    items.forEach(f => {
      const item = document.createElement('div');
      item.className = `tree-item ${dir ? 'indent' : ''}`;
      item.innerHTML = `<span>🐍 ${f.name}</span>`;
      if (f.issues > 0) {
        const badge = document.createElement('span');
        badge.className = `tree-badge ${f.severity || 'warning'}`;
        badge.textContent = f.issues;
        item.appendChild(badge);
      }
      item.addEventListener('click', () => selectFile(f, item));
      fileTree.appendChild(item);
    });
  });
}

function selectFile(file, el) {
  document.querySelectorAll('.tree-item').forEach(i => i.classList.remove('active'));
  el.classList.add('active');
  currentFile = file;
  addTab(file);
  loadReview(file.path);
}

function addTab(file) {
  if (document.querySelector(`.file-tab[data-path="${file.path}"]`)) {
    document.querySelectorAll('.file-tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`.file-tab[data-path="${file.path}"]`).classList.add('active');
    return;
  }
  const tab = document.createElement('div');
  tab.className = 'file-tab active';
  tab.dataset.path = file.path;
  tab.innerHTML = `<span class="file-tab-dot ${file.severity || 'warning'}"></span>${file.name}`;
  document.querySelectorAll('.file-tab').forEach(t => t.classList.remove('active'));
  tab.addEventListener('click', () => {
    document.querySelectorAll('.file-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    loadReview(file.path);
  });
  fileTabs.appendChild(tab);
}

function renderSkeleton() {
  reviewList.innerHTML = Array.from({ length: 3 }, () => `
    <div class="skeleton-item">
      <div class="skeleton skeleton-tag"></div>
      <div class="skeleton skeleton-title"></div>
      <div class="skeleton skeleton-desc1"></div>
      <div class="skeleton skeleton-desc2"></div>
    </div>
  `).join('');
}

async function loadReview(path) {
  renderSkeleton();

  try {
    const res = await fetch(`/api/review/file?path=${encodeURIComponent(path)}`);
    const data = await res.json();
    renderReview(data.issues || []);
  } catch {
    reviewList.innerHTML = '<div style="padding:1rem; color:var(--danger); font-size:0.83rem;">리뷰 로드 실패</div>';
  }
}

function renderReview(issues) {
  let d = 0, w = 0, s = 0;
  issues.forEach(i => {
    if (i.level === 'danger') d++;
    else if (i.level === 'warning') w++;
    else s++;
  });
  dangerCount.textContent = d;
  warningCount.textContent = w;
  suggestCount.textContent = s;

  if (issues.length === 0) {
    reviewList.innerHTML = '<div style="padding:1rem; color:var(--success); font-size:0.83rem;">✓ 발견된 문제가 없습니다.</div>';
    return;
  }

  reviewList.innerHTML = '';
  issues.forEach(issue => {
    const el = document.createElement('div');
    el.className = `review-item ${issue.level}`;
    el.innerHTML = `
      <span class="review-tag ${issue.level}">${issue.level === 'danger' ? '심각' : issue.level === 'warning' ? '경고' : '제안'}</span>
      <div class="review-title">${issue.title}</div>
      <div class="review-desc">${issue.description}</div>
    `;
    reviewList.appendChild(el);
  });
}

reviewAllBtn.addEventListener('click', async () => {
  if (uploadedFiles.length === 0) return;

  reviewAllBtn.textContent = '분석 중...';
  reviewAllBtn.disabled = true;

  try {
    const res = await fetch('/api/review/all', { method: 'POST' });
    const data = await res.json();
    uploadedFiles = data.files || uploadedFiles;
    renderFileTree(uploadedFiles);
    const firstItem = fileTree.querySelector('.tree-item:not(.folder)');
    if (uploadedFiles[0] && firstItem) selectFile(uploadedFiles[0], firstItem);
  } catch {
    alert('전체 리뷰 실패');
  } finally {
    reviewAllBtn.textContent = '▶ 전체 리뷰';
    reviewAllBtn.disabled = false;
  }
});

chatInput.addEventListener('keydown', async e => {
  if (e.key !== 'Enter' || !chatInput.value.trim()) return;
  const question = chatInput.value.trim();
  chatInput.value = '';

  try {
    const res = await fetch('/api/review/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, file: currentFile?.path }),
    });
    const data = await res.json();
    const el = document.createElement('div');
    el.className = 'review-item suggest';
    el.innerHTML = `<div class="review-title">💬 ${question}</div><div class="review-desc">${data.answer}</div>`;
    reviewList.appendChild(el);
    el.scrollIntoView({ behavior: 'smooth' });
  } catch {
    alert('질문 전송 실패');
  }
});
