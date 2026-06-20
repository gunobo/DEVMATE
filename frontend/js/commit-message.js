const diffInput    = document.getElementById('diffInput');
const guideBtn     = document.getElementById('guideBtn');
const guideModal   = document.getElementById('guideModal');
const guideClose   = document.getElementById('guideClose');

guideBtn.addEventListener('click', () => guideModal.classList.remove('hidden'));
guideClose.addEventListener('click', () => guideModal.classList.add('hidden'));
guideModal.addEventListener('click', e => { if (e.target === guideModal) guideModal.classList.add('hidden'); });
const generateBtn  = document.getElementById('generateBtn');
const commitTitle  = document.getElementById('commitTitle');
const commitBodyList = document.getElementById('commitBodyList');
const copyTitleBtn = document.getElementById('copyTitleBtn');
const copyBodyBtn  = document.getElementById('copyBodyBtn');
const copyAllBtn   = document.getElementById('copyAllBtn');
const regenerateBtn = document.getElementById('regenerateBtn');
const refineInput  = document.getElementById('refineInput');
const refineBtn    = document.getElementById('refineBtn');
const typeChips    = document.querySelectorAll('.chip');

let selectedType = 'auto';

// 타입 칩 선택
typeChips.forEach(chip => {
  chip.addEventListener('click', () => {
    typeChips.forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    selectedType = chip.dataset.type;
  });
});

async function generate(refine = null) {
  const diff = diffInput.value.trim();
  if (!diff) {
    alert('git diff를 먼저 입력해주세요.');
    return;
  }

  setLoading(true);

  try {
    const res = await fetch('/api/commit/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ diff, type: selectedType, refine }),
    });
    if (!res.ok) throw new Error();
    const data = await res.json();
    renderResult(data);
  } catch {
    alert('커밋 메시지 생성에 실패했습니다.');
  } finally {
    setLoading(false);
  }
}

function renderResult(data) {
  // 타입 칩 동기화
  typeChips.forEach(c => {
    c.classList.toggle('active', c.dataset.type === data.type);
  });
  selectedType = data.type;

  commitTitle.textContent = data.title;

  commitBodyList.innerHTML = '';
  (data.body || []).forEach(line => {
    const li = document.createElement('li');
    li.textContent = line;
    commitBodyList.appendChild(li);
  });
}

function setLoading(on) {
  generateBtn.disabled = on;
  regenerateBtn.disabled = on;
  generateBtn.textContent = on ? '생성 중...' : '✦ 메시지 생성';
  regenerateBtn.textContent = on ? '생성 중...' : '↻ 재생성';

  if (on) {
    commitTitle.innerHTML = '<span class="skeleton" style="display:block;height:1rem;width:80%;border-radius:4px;"></span>';
    commitBodyList.innerHTML = ['70%','55%','65%'].map(w =>
      `<li><span class="skeleton" style="display:block;height:0.8rem;width:${w};border-radius:4px;margin:4px 0;"></span></li>`
    ).join('');
  }
}

generateBtn.addEventListener('click', () => generate());
regenerateBtn.addEventListener('click', () => generate());

refineBtn.addEventListener('click', () => {
  const val = refineInput.value.trim();
  if (!val) return;
  refineInput.value = '';
  generate(val);
});
refineInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') refineBtn.click();
});

// 복사
copyTitleBtn.addEventListener('click', () => {
  navigator.clipboard.writeText(commitTitle.textContent.trim());
  flash(copyTitleBtn);
});

copyBodyBtn.addEventListener('click', () => {
  const body = [...commitBodyList.querySelectorAll('li')].map(li => `- ${li.textContent}`).join('\n');
  navigator.clipboard.writeText(body);
  flash(copyBodyBtn);
});

copyAllBtn.addEventListener('click', () => {
  const title = commitTitle.textContent.trim();
  const body = [...commitBodyList.querySelectorAll('li')].map(li => `- ${li.textContent}`).join('\n');
  navigator.clipboard.writeText(body ? `${title}\n\n${body}` : title);
  flash(copyAllBtn);
});

function flash(btn) {
  const orig = btn.textContent;
  btn.textContent = '✓';
  setTimeout(() => { btn.textContent = orig; }, 1200);
}
