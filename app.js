// ---------- Elements: payout verification modal ----------
const modalOverlay = document.getElementById('modalOverlay');
const modalClose   = document.getElementById('modalClose');
const handStage    = document.getElementById('handStage');
const stepLabel    = document.getElementById('stepLabel');
const msg          = document.getElementById('msg');
const msgSub       = document.getElementById('msgSub');
const amountBlock  = document.getElementById('amountBlock');
const replayBtn    = document.getElementById('replayBtn');
const rTask        = document.getElementById('rTask');
const rAmount      = document.getElementById('rAmount');

// ---------- Elements: submit-proof modal ----------
const submitOverlay  = document.getElementById('submitOverlay');
const submitClose    = document.getElementById('submitClose');
const submitForm     = document.getElementById('submitForm');
const proofLinkInput = document.getElementById('proofLink');
const submitTitleEl  = document.getElementById('submitTitle');
const submitRewardEl = document.getElementById('submitReward');

// ---------- Elements: post-a-bounty modal ----------
const postOverlay    = document.getElementById('postOverlay');
const postClose      = document.getElementById('postClose');
const postForm       = document.getElementById('postForm');
const bountyTitleInput  = document.getElementById('bountyTitle');
const bountyAmountInput = document.getElementById('bountyAmount');
const demoInner      = document.getElementById('demoInner');

const checkingSteps = [
  "Checking proof is live...",
  "Checking task requirements...",
  "Checking amount owed..."
];

let currentTimers = [];
let currentTask = { title: "Mod shift — Tues 6–10pm", amount: "40.00" };
// Tracks whichever row is currently going through the submit-proof flow,
// so its status can be updated in place once verification completes.
let activeSubmitRow = null;

function clearTimers(){
  currentTimers.forEach(t => clearTimeout(t) || clearInterval(t));
  currentTimers = [];
}

// ---------- Payout verification sequence ----------
// onComplete (optional) fires once, the instant the confirmed state lands
function runSequence(onComplete){
  clearTimers();

  handStage.classList.remove('confirmed');
  handStage.classList.add('checking');
  amountBlock.classList.remove('show');
  replayBtn.style.display = 'none';
  stepLabel.textContent = 'Verifying proof';
  msgSub.textContent = 'This usually takes a few seconds.';
  rTask.textContent = currentTask.title;
  rAmount.textContent = `$${currentTask.amount} USDC`;

  let i = 0;
  msg.textContent = checkingSteps[0];
  const stepTimer = setInterval(() => {
    i++;
    if (i < checkingSteps.length){
      msg.textContent = checkingSteps[i];
    }
  }, 700);
  currentTimers.push(stepTimer);

  const confirmTimer = setTimeout(() => {
    clearInterval(stepTimer);
    handStage.classList.remove('checking');
    handStage.classList.add('confirmed');
    stepLabel.textContent = 'Verified';
    msg.innerHTML = `Paid <span class="amount-highlight">$${currentTask.amount}</span>`;
    msgSub.textContent = 'Landed in the wallet, gasless.';
    amountBlock.classList.add('show');
    replayBtn.style.display = 'inline-block';
    if (typeof onComplete === 'function') onComplete();
  }, 2400);
  currentTimers.push(confirmTimer);
}

function openModal(task, onComplete){
  currentTask = task;
  modalOverlay.classList.add('open');
  runSequence(onComplete);
  // replay re-runs the animation only; it shouldn't re-fire the one-time onComplete
  replayBtn.onclick = () => runSequence();
}

function closeModal(){
  modalOverlay.classList.remove('open');
  clearTimers();
}

// ---------- Submit-proof modal ----------
// Works off whichever row triggered it — reads that row's own title/amount
function openSubmitModal(row){
  activeSubmitRow = row;
  submitTitleEl.textContent = row.dataset.title;
  submitRewardEl.textContent = `$${row.dataset.amount} USDC`;
  proofLinkInput.value = '';
  submitOverlay.classList.add('open');
  setTimeout(() => proofLinkInput.focus(), 50);
}

function closeSubmitModal(){
  submitOverlay.classList.remove('open');
}

submitForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const link = proofLinkInput.value.trim();
  if (!link || !activeSubmitRow) return;

  const row = activeSubmitRow;
  closeSubmitModal();

  openModal(
    { title: row.dataset.title, amount: row.dataset.amount },
    () => {
      // onComplete: reflect the verified result back on the row that submitted it
      const sub = row.querySelector('.task-sub');
      const status = row.querySelector('.status');
      sub.textContent = `Proof: ${link}`;
      status.className = 'status verified';
      status.innerHTML = '<span class="status-dot"></span>Verified';
      row.classList.remove('is-submittable', 'is-clickable');
      row.removeEventListener('click', handleSubmittableClick);
    }
  );
});

// ---------- Post-a-bounty modal ----------
function openPostModal(){
  bountyTitleInput.value = '';
  bountyAmountInput.value = '';
  postOverlay.classList.add('open');
  setTimeout(() => bountyTitleInput.focus(), 50);
}

function closePostModal(){
  postOverlay.classList.remove('open');
}

postForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = bountyTitleInput.value.trim();
  const amountNum = parseFloat(bountyAmountInput.value);
  if (!title || !amountNum || amountNum <= 0) return;

  const amount = amountNum.toFixed(2);

  // Build a new demo row, in the same shape as the ones already in the markup,
  // waiting for a contributor to submit proof against it.
  const row = document.createElement('div');
  row.className = 'demo-row is-submittable';
  row.dataset.title = title;
  row.dataset.amount = amount;
  row.innerHTML = `
    <div class="demo-task">
      <div class="task-title">${escapeHtml(title)}</div>
      <div class="task-sub">No proof submitted yet — click to submit</div>
    </div>
    <div class="demo-row-right">
      <span class="amount">$${amount}</span>
      <span class="status waiting"><span class="status-dot"></span>Awaiting proof</span>
    </div>
  `;
  row.addEventListener('click', handleSubmittableClick);
  demoInner.prepend(row);

  closePostModal();
  row.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Wire up existing demo rows ----------
function handleSubmittableClick(e){
  openSubmitModal(e.currentTarget);
}

document.querySelectorAll('.demo-row.is-submittable').forEach(row => {
  row.addEventListener('click', handleSubmittableClick);
});

document.querySelectorAll('.demo-row.is-clickable').forEach(row => {
  row.addEventListener('click', () => {
    openModal({
      title: row.dataset.title,
      amount: row.dataset.amount
    });
  });
});

// ---------- Wire up "Post a bounty" CTAs (nav, hero, footer) ----------
['postBountyNav', 'postBountyHero', 'postBountyFooter'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', (e) => {
    e.preventDefault();
    openPostModal();
  });
});

// ---------- Modal chrome: close buttons, backdrop clicks, escape key ----------
modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

submitClose.addEventListener('click', closeSubmitModal);
submitOverlay.addEventListener('click', (e) => {
  if (e.target === submitOverlay) closeSubmitModal();
});

postClose.addEventListener('click', closePostModal);
postOverlay.addEventListener('click', (e) => {
  if (e.target === postOverlay) closePostModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape'){
    closeModal();
    closeSubmitModal();
    closePostModal();
  }
});