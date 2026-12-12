import { questions as originalQuestions } from './questions.js';
import { questions as newQuestions } from './questions-v2.js';
import { activities } from './activities.js';
import { paintMotif } from './decorations.js';
import { customMachinesKey, isCustomId, machineRecordsKey, machineUrl, readCustomMachines, setupMachineEditor } from './custom-machines.js?v=editor-2';

const themes = [
  { id: 'rabbit', label: '兔子扭蛋机' },
  { id: 'mouse', label: '老鼠扭蛋机' },
  { id: 'cat', label: '猫咪扭蛋机' },
  { id: 'dog', label: '小狗扭蛋机' },
  { id: 'christmas', label: '圣诞树扭蛋机' },
];
const validThemes = new Set(themes.map(({ id }) => id));
const editions = {
  '1': { title: '无意义100问', items: originalQuestions, storeKey: 'question-gacha:capsules:v1' },
  '2': { title: '无意义100问2.0', items: newQuestions, storeKey: 'question-gacha:capsules:v2' },
  activities: { title: '无聊时可以做的事', items: activities, storeKey: 'question-gacha:activities:v1' },
};
const params = new URLSearchParams(location.search);
const requestedEdition = params.get('edition');
const editionId = Object.hasOwn(editions, requestedEdition) ? requestedEdition : '1';
const requestedMachine = params.get('machine');
let customMachines = [];
let unreadableMachines = false;
try {
  customMachines = readCustomMachines();
} catch {
  unreadableMachines = true;
}
const customMachine = customMachines.find(machine => machine.id === requestedMachine);
const { title, items, storeKey } = customMachine
  ? { ...customMachine, storeKey: machineRecordsKey(customMachine.id) }
  : editions[editionId];
const isActivityMode = !customMachine && editionId === 'activities';
const canAnswer = customMachine?.canAnswer ?? !isActivityMode;
const putBack = customMachine?.putBack ?? isActivityMode;
const historyTime = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23' });
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = id => document.getElementById(id);
const stage = byId('stage');
const motifs = stage.querySelectorAll('.motif');
const modeSwitch = byId('mode-switch');
const modeMenu = byId('game-modes');
const customLinks = byId('custom-mode-links');
const canvas = byId('scene');
const poster = byId('model-poster');
const fallbackDraw = byId('fallback-draw');
const drawButton = byId('draw');
const drawLabel = drawButton.querySelector('span');
const swapButton = byId('swap');
const editMachineButton = byId('edit-machine');
const empty = byId('empty');
const list = byId('capsules');
const dialog = byId('question-dialog');
const machineEditor = byId('machine-editor');
const exportButton = byId('export-answers');
const exportDialog = byId('export-dialog');
const copyButton = byId('copy-answers');
const exportText = byId('export-text');
const dialogCard = dialog.querySelector('.dialog-card');
const questionContent = byId('question-content');
const toast = byId('toast');

let themeIndex = 0;
let records = [];
let scene;
let activeId;
let busy = false;
let dialogBusy = false;
let opener;
let toastTimer;
let leavingMachine = false;
const drafts = new Map();

document.title = title;
byId('edition-name').textContent = title;
exportButton.hidden = !canAnswer;
if (!customMachine) modeMenu.querySelector(`[data-edition="${editionId}"]`).setAttribute('aria-current', 'page');
if (putBack) {
  fallbackDraw.dataset.putBack = '';
  byId('stock-prefix').textContent = '机内有';
  byId('stock-unit').textContent = isActivityMode ? '件事 · 可重复抽' : '颗 · 可重复抽';
}
if (!canAnswer) {
  list.closest('.collection').dataset.drawOnly = '';
  byId('privacy-message').textContent = '记录仅保存在当前浏览器';
  byId('collection-title').textContent = '抽取记录';
  byId('empty-title').textContent = '还没有抽取记录';
  byId('empty-copy').textContent = '每次抽取都会记在这里';
  byId('answer-progress').hidden = true;
  list.setAttribute('aria-label', '抽取记录');
}
if (customMachine) {
  editMachineButton.hidden = false;
  byId('privacy-message').textContent = '仅保存在当前浏览器';
  byId('answered-total').hidden = true;
  byId('answered-progress').hidden = true;
}

function urlWithoutMachine() {
  const url = new URL(location.href);
  url.searchParams.delete('machine');
  return url;
}

function leaveMachine() {
  if (leavingMachine) return;
  leavingMachine = true;
  location.replace(urlWithoutMachine());
}

const openEditor = setupMachineEditor(machineEditor, {
  onSave(machine) {
    const url = machineUrl(machine.id);
    if (location.search === url) location.reload();
    else location.assign(url);
  },
  onDelete: leaveMachine,
});

function renderMachineLinks() {
  customLinks.replaceChildren();
  for (const machine of customMachines) {
    const link = document.createElement('a');
    link.href = machineUrl(machine.id);
    link.className = 'mode-option';
    const label = document.createElement('span');
    label.textContent = machine.title;
    link.title = machine.title;
    link.append(label);
    if (machine.id === customMachine?.id) link.setAttribute('aria-current', 'page');
    customLinks.append(link);
  }
  customLinks.hidden = !customMachines.length;
}

renderMachineLinks();

function refreshMachineLibrary() {
  try {
    customMachines = readCustomMachines();
  } catch {
    return;
  }
  renderMachineLinks();
  leaveIfDeleted();
}

function currentMachineWasDeleted() {
  return customMachine && !customMachines.some(machine => machine.id === customMachine.id);
}

function leaveIfDeleted() {
  if (currentMachineWasDeleted() && !machineEditor.open && !dialog.open) leaveMachine();
}

function toggleModeMenu(open, restoreFocus = false) {
  modeMenu.hidden = !open;
  modeSwitch.setAttribute('aria-expanded', String(open));
  if (open) modeMenu.querySelector('[aria-current="page"]')?.focus();
  else if (restoreFocus) modeSwitch.focus();
}

modeSwitch.addEventListener('click', () => toggleModeMenu(modeMenu.hidden));
byId('create-machine').addEventListener('click', () => {
  toggleModeMenu(false, true);
  openEditor();
});
editMachineButton.addEventListener('click', () => openEditor(customMachine));
modeMenu.addEventListener('click', event => {
  if (event.target.closest('[aria-current="page"]')) {
    event.preventDefault();
    toggleModeMenu(false, true);
  }
});
modeSwitch.closest('.brand').addEventListener('focusout', event => {
  if (!modeMenu.hidden && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) toggleModeMenu(false);
});
document.addEventListener('pointerdown', event => {
  if (!modeMenu.hidden && !modeMenu.contains(event.target) && !modeSwitch.contains(event.target)) toggleModeMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !modeMenu.hidden) {
    event.preventDefault();
    toggleModeMenu(false, true);
  }
});

function readRecords() {
  const data = JSON.parse(localStorage.getItem(storeKey) || '[]');
  if (!Array.isArray(data)) throw new Error('Invalid capsule storage');
  const ids = new Set();
  return data.filter(record => {
    if (!record || !Number.isSafeInteger(record.id) || record.id < 0 ||
        !validThemes.has(record.theme) || ids.has(record.id)) return false;
    const validAnswer = record.answer === null || typeof record.answer === 'string';
    const dated = Number.isSafeInteger(record.drawnAt) && record.drawnAt >= 0 && Number.isFinite(new Date(record.drawnAt).getTime());
    let valid;
    if (customMachine) {
      valid = isCustomId(record.item) && typeof record.text === 'string' && typeof record.held === 'boolean' && validAnswer && dated;
    } else if (isActivityMode) {
      valid = Number.isInteger(record.item) && record.item >= 0 && record.item < items.length && dated;
    } else {
      valid = record.id < items.length && validAnswer;
    }
    if (!valid) return false;
    ids.add(record.id);
    return true;
  });
}

function transact(change) {
  const apply = () => {
    const next = readRecords();
    const result = change(next);
    if (result !== undefined) localStorage.setItem(storeKey, JSON.stringify(next));
    records = next;
    return result;
  };
  return navigator.locks ? navigator.locks.request(storeKey, apply) : Promise.resolve().then(apply);
}

function notify(message, inDialog = false) {
  if (inDialog) {
    const status = questionContent.querySelector('.dialog-status');
    status.hidden = false;
    status.textContent = message;
    return;
  }
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2400);
}

function play(element, frames, options) {
  if (!element || reduced()) return Promise.resolve();
  const animation = element.animate(frames, options);
  return animation.finished.catch(() => {});
}

function updateControls() {
  const full = stockCount() === 0;
  drawButton.disabled = busy || full;
  drawLabel.textContent = busy === 'drawing' ? '扭蛋滚动中…' : full ? '扭蛋已抽完' : '扭一颗';
  swapButton.disabled = Boolean(busy);
  editMachineButton.disabled = Boolean(busy);
  exportButton.disabled = !canAnswer || Boolean(busy) || !records.some(hasAnswer);
  for (const button of byId('themes').children) button.disabled = Boolean(busy);
}

function availableIndexes(collection) {
  const used = new Set();
  if (!putBack) {
    for (const record of collection) {
      if (!customMachine || record.held) used.add(customMachine ? record.item : record.id);
    }
  }
  return items.map((entry, index) => used.has(customMachine ? entry.id : index) ? -1 : index).filter(index => index >= 0);
}

function stockCount() {
  if (putBack) return items.length;
  return customMachine ? availableIndexes(records).length : items.length - records.length;
}

function updateSceneStock() {
  scene?.setStock(stockCount() * 100 / items.length);
}

function itemText(record) {
  if (customMachine) return record.text;
  return items[isActivityMode ? record.item : record.id];
}

function hasAnswer(record) {
  return Boolean(record.answer?.trim());
}

function markdownText(text) {
  return text.replace(/[\\`*_[\]<>~|&]/g, '\\$&')
    .replace(/^([ \t]*)([#+=-])/gm, '$1\\$2')
    .replace(/^([ \t]*\d+)([.)])(?=\s)/gm, '$1\\$2')
    .replace(/([^\n])\n(?=[^\n])/g, '$1  \n');
}

function formatAnswers(markdown) {
  // 收藏盒按最新抽取在前排列，导出时只反转筛选后的副本。
  const saved = records.filter(hasAnswer).reverse();
  const count = customMachine ? `${saved.length} 条` : `${saved.length} / ${items.length}`;
  const heading = markdown ? `# ${markdownText(title)}\n` : title;
  const entries = saved.map((record, index) => {
    const question = itemText(record);
    return markdown
      ? `## ${index + 1}. ${markdownText(question)}\n\n${markdownText(record.answer)}`
      : `${index + 1}. ${question}\n${record.answer}`;
  });
  return [`${heading}\n已回答：${count}`, ...entries].join('\n\n');
}

function exportFilename() {
  const today = new Date();
  const date = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  const safeName = title.replace(/[\\/:*?"<>|\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '_');
  return `${[...safeName].slice(0, 60).join('')}-${date}.md`;
}

exportButton.addEventListener('click', () => {
  byId('export-name').textContent = title;
  byId('export-filename').textContent = exportFilename();
  byId('manual-copy').hidden = true;
  exportDialog.showModal();
});
byId('close-export').addEventListener('click', () => exportDialog.close());
exportDialog.addEventListener('click', event => {
  if (event.target === exportDialog) exportDialog.close();
});
exportDialog.addEventListener('close', () => { exportText.value = ''; });

copyButton.addEventListener('click', async () => {
  const text = formatAnswers(false);
  copyButton.disabled = true;
  try {
    await navigator.clipboard.writeText(text);
    exportDialog.close();
    notify('回答已复制到剪贴板');
  } catch {
    if (!exportDialog.open) return;
    byId('manual-copy').hidden = false;
    exportText.value = text;
    exportText.focus();
    exportText.select();
  } finally {
    copyButton.disabled = false;
  }
});

byId('download-answers').addEventListener('click', () => {
  const file = new Blob([formatAnswers(true), '\n'], { type: 'text/markdown;charset=utf-8' });
  const link = document.createElement('a');
  link.download = byId('export-filename').textContent;
  link.href = URL.createObjectURL(file);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  exportDialog.close();
  notify('已发起 Markdown 文件下载');
});

function render(newId) {
  const count = records.length;
  byId('stock').querySelector('strong').textContent = stockCount();
  byId('collected-count').textContent = count;
  byId('collected-count').setAttribute('aria-label', `已抽取 ${count} ${putBack ? '次' : '颗'}`);
  if (canAnswer) {
    const answered = records.filter(hasAnswer).length;
    byId('answered-count').textContent = answered;
    byId('answered-progress').value = answered;
    byId('export-count').textContent = `${answered} 条回答`;
  }
  empty.hidden = count > 0;
  list.hidden = count === 0;
  const hadFocus = list.contains(document.activeElement) ? document.activeElement.dataset.id : undefined;
  const scrollTop = list.scrollTop;
  list.replaceChildren();
  for (const record of records) {
    const fragment = byId('capsule-row').content.cloneNode(true);
    const button = fragment.querySelector('button');
    button.dataset.id = record.id;
    button.querySelector('.capsule-token').dataset.theme = record.theme;
    button.querySelector('strong').textContent = itemText(record);
    const meta = button.querySelector('.row-meta');
    if (!canAnswer) {
      meta.textContent = historyTime.format(record.drawnAt);
    } else {
      const answered = hasAnswer(record);
      button.dataset.answered = answered;
      meta.textContent = answered ? '已回答' : '待回答';
    }
    list.append(fragment);
  }
  list.scrollTop = newId === undefined ? scrollTop : 0;
  if (hadFocus !== undefined) rowFor(hadFocus)?.focus({ preventScroll: true });
  if (newId !== undefined) {
    play(rowFor(newId), [{ opacity: 0, transform: 'translateY(-12px) scale(.96)' }, { opacity: 1, transform: 'none' }],
      { duration: 350, easing: 'cubic-bezier(.18,.8,.25,1)' });
  }
  updateSceneStock();
  updateControls();
}

function rowFor(id) {
  return list.querySelector(`button[data-id="${id}"]`);
}

function showPoster() {
  canvas.hidden = true;
  poster.src = `./posters/${themes[themeIndex].id}.png`;
  poster.hidden = false;
}

function updateTheme(index) {
  themeIndex = index;
  const theme = themes[index];
  stage.dataset.theme = theme.id;
  byId('theme-name').textContent = theme.label;
  motifs.forEach((canvas, index) => paintMotif(canvas, theme.id, index));
  for (const [i, button] of [...byId('themes').children].entries()) button.setAttribute('aria-pressed', String(i === index));
  if (!poster.hidden) showPoster();
}

async function selectTheme(index) {
  if (busy || index === themeIndex) return;
  busy = 'switching';
  updateControls();
  updateTheme(index);
  const turn = play(swapButton.querySelector('span'), [{ transform: 'rotate(-120deg)' }, { transform: 'rotate(0)' }], { duration: 340 });
  try {
    await (scene?.setTheme(themes[index].id) ?? play(poster, [{ opacity: .3, transform: 'scale(.94)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 350 }));
    await turn;
  } finally {
    busy = false;
    updateControls();
  }
}

for (const [index, theme] of themes.entries()) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'theme-choice';
  button.dataset.theme = theme.id;
  button.title = theme.label;
  button.setAttribute('aria-label', theme.label);
  button.setAttribute('aria-pressed', String(index === themeIndex));
  button.addEventListener('click', () => selectTheme(index));
  byId('themes').append(button);
}

function drawPoster() {
  if (reduced()) return Promise.resolve();
  fallbackDraw.hidden = false;
  return new Promise(resolve => setTimeout(() => { fallbackDraw.hidden = true; resolve(); }, putBack ? 1520 : 920));
}

async function drawCapsule() {
  if (busy || dialog.open || stockCount() === 0) return;
  busy = 'drawing';
  updateControls();
  let record;
  try {
    const theme = themes[themeIndex].id;
    record = await transact(next => {
      if (customMachine && readCustomMachines().find(machine => machine.id === customMachine.id)?.revision !== customMachine.revision) {
        throw new Error('machine-changed');
      }
      const available = availableIndexes(next);
      if (!available.length) return;
      const chosen = available[Math.floor(Math.random() * available.length)];
      if (customMachine) {
        const entry = items[chosen];
        const capsule = {
          id: Math.max(Date.now(), (next[0]?.id ?? 0) + 1),
          item: entry.id, text: entry.text, theme, held: !putBack, answer: null, drawnAt: Date.now(),
        };
        next.unshift(capsule);
        return capsule;
      }
      if (isActivityMode) {
        const activity = { id: (next[0]?.id ?? -1) + 1, item: chosen, theme, drawnAt: Date.now() };
        next.unshift(activity);
        return activity;
      }
      const capsule = { id: chosen, theme, answer: null };
      next.unshift(capsule);
      return capsule;
    });
    if (record) await (scene?.draw(putBack) ?? drawPoster());
  } catch (failure) {
    notify(failure.message === 'machine-changed'
      ? '这台扭蛋机已更新，请刷新后再抽。'
      : '当前浏览器无法写入本地存储，请允许网站保存数据后再试。');
  } finally {
    busy = false;
    render(record?.id);
  }
  if (record) openCapsule(record.id, drawButton, 'revealed');
}

function canManuallyReturn(record) {
  return !putBack && (!customMachine || (record.held && items.some(item => item.id === record.item)));
}

function panelMarkup(mode, previousMode, record) {
  const returned = mode === 'revealed' && putBack;
  if (!canAnswer) return `
    ${returned ? '<p class="return-copy">扭蛋已放回</p>' : ''}
    ${typeof record.answer === 'string' ? '<p class="answer-label">之前的回答</p><div class="answer-text" tabindex="0" aria-label="之前的回答"></div>' : ''}
    <div class="dialog-actions activity-actions">
      <button type="button" class="button primary" data-action="close-activity">关闭</button>
    </div>`;
  if (mode === 'save-before-close') return `
    <p class="return-copy"></p>
    <div class="dialog-actions close-actions">
      <button type="button" class="button quiet" data-action="discard">不保存</button>
      <button type="button" class="button secondary" data-action="continue-writing" data-next="${previousMode}">继续填写</button>
      <button type="button" class="button primary" data-action="save-and-close">保存并关闭</button>
    </div>`;
  if (mode === 'return') return `
    <p class="return-copy">放回后，这颗扭蛋会重新加入题库，填写过的内容会清空。</p>
    <div class="dialog-actions">
      <button type="button" class="button secondary" data-action="cancel" data-next="${previousMode}">取消</button>
      <button type="button" class="button primary" data-action="return">确认放回</button>
    </div>`;
  if (mode === 'view') return `
    <p class="answer-label">我的回答</p>
    <div class="answer-text" tabindex="0" aria-label="我的回答"></div>
    <div class="dialog-actions">
      ${canManuallyReturn(record) ? '<button type="button" class="button quiet" data-action="ask-return">清空并放回</button>' : ''}
      <button type="button" class="button primary" data-action="edit">编辑回答</button>
    </div>`;
  return `
    <form class="answer-form">
      <label class="answer-label" for="answer-input">我的回答</label>
      <textarea class="answer-input" id="answer-input" rows="4" placeholder="写下你的答案…" required></textarea>
      ${returned ? '<p class="returned-note">扭蛋已放回</p>' : ''}
      <div class="dialog-actions">
        ${canManuallyReturn(record) ? '<button type="button" class="button quiet" data-action="ask-return">放回扭蛋机</button>' : ''}
        <button type="submit" class="button primary">保存回答</button>
      </div>
    </form>`;
}

function showQuestion(record, mode, previousMode = 'view') {
  dialogCard.dataset.theme = record.theme;
  questionContent.innerHTML = `
    <div class="question-visual" ${mode === 'revealed' ? 'data-opening' : ''} aria-hidden="true"><i class="egg"></i><i class="twinkle"></i></div>
    <p class="question-kicker"></p>
    <h2 id="question-title" tabindex="-1"></h2>
    <div class="question-panel" data-mode="${mode}">${panelMarkup(mode, previousMode, record)}</div>
    <p class="dialog-status" role="status" hidden></p>`;
  const heading = byId('question-title');
  questionContent.querySelector('.question-kicker').textContent = customMachine
    ? historyTime.format(record.drawnAt) : `第 ${record.id + 1} ${isActivityMode ? '次抽取' : '题'}`;
  heading.textContent = mode === 'return' ? '放回这颗扭蛋？' : itemText(record);
  if (mode === 'save-before-close') {
    const hasAnswer = Boolean(drafts.get(record.id)?.trim());
    heading.textContent = '要保存这次回答吗？';
    questionContent.querySelector('.return-copy').textContent = hasAnswer
      ? '选择不保存，这次填写的内容会被丢弃。'
      : '回答目前是空白，可以继续填写，或保留上次保存的回答。';
    questionContent.querySelector('[data-action="save-and-close"]').disabled = !hasAnswer;
  }
  const answerText = questionContent.querySelector('.answer-text');
  if (answerText) answerText.textContent = record.answer;
  const input = byId('answer-input');
  if (input) {
    input.value = drafts.get(record.id) ?? record.answer ?? '';
    const save = questionContent.querySelector('button[type="submit"]');
    save.disabled = !input.value.trim();
    input.addEventListener('input', () => {
      drafts.set(record.id, input.value);
      save.disabled = !input.value.trim();
      if (input.value.trim() && !save.dataset.pulsed) {
        save.dataset.pulsed = 'true';
        play(save, [{ transform: 'scale(.95)' }, { transform: 'scale(1.05)' }, { transform: 'none' }], { duration: 260 });
      }
    });
  }
}

function openCapsule(id, trigger, mode) {
  const record = records.find(item => item.id === id);
  if (!record) return;
  activeId = id;
  opener = trigger;
  const defaultMode = canAnswer ? (hasAnswer(record) ? 'view' : 'write') : 'activity';
  showQuestion(record, mode ?? defaultMode);
  if (!dialog.open) {
    dialog.returnValue = '';
    dialog.showModal();
  }
  byId('question-title').focus();
}

function resumeWriting(record, mode) {
  showQuestion(record, mode);
  byId('answer-input').focus();
}

function requestClose() {
  if (dialogBusy) return;
  const record = records.find(item => item.id === activeId);
  if (!record) return handleMissing();
  const panel = questionContent.querySelector('.question-panel');
  const mode = panel.dataset.mode;
  const resume = panel.querySelector('[data-next]');
  if (mode === 'save-before-close') {
    resumeWriting(record, resume.dataset.next);
    return;
  }
  const draft = drafts.get(record.id);
  if (draft !== undefined && draft.trim() !== (record.answer ?? '')) {
    const editingMode = resume?.dataset.next ?? (mode === 'revealed' ? 'write' : mode);
    showQuestion(record, 'save-before-close', editingMode);
    questionContent.querySelector('[data-action="continue-writing"]').focus();
    return;
  }
  drafts.delete(record.id);
  dialog.close();
}

async function saveAnswer(value, save) {
  const answer = value.trim();
  if (!answer || dialogBusy) return;
  dialogBusy = true;
  busy = 'saving';
  updateControls();
  const id = activeId;
  const from = questionContent.querySelector('.question-visual .egg').getBoundingClientRect();
  save.disabled = true;
  try {
    const record = await transact(next => {
      const item = next.find(record => record.id === id);
      if (!item) return;
      item.answer = answer;
      return item;
    });
    if (!record) return handleMissing();
    drafts.delete(id);
    dialog.close('saved');
    try {
      await collectionFlight(record, from);
    } finally {
      render();
    }
    const row = rowFor(id);
    if (row) {
      row.focus({ preventScroll: true });
      notify('回答已保存到收藏盒');
      await play(row, [
        { transform: 'scale(.97)', backgroundColor: '#f5dfeb' },
        { transform: 'scale(1.015)', offset: .45 },
        { transform: 'none', backgroundColor: '#fdf8fa' },
      ], { duration: 280, easing: 'ease-out' });
    }
  } catch {
    if (dialog.open) notify('保存失败，请检查浏览器的本地存储空间。', true);
    save.disabled = false;
  } finally {
    busy = false;
    dialogBusy = false;
    updateControls();
  }
}

function handleMissing() {
  drafts.delete(activeId);
  if (dialog.open) dialog.close();
  render();
  notify(putBack ? '这条抽取记录已经清除。' : '这颗扭蛋已放回机器。');
}

function flyingEgg(theme, from, destination) {
  const egg = document.createElement('div');
  egg.className = 'flying-egg';
  egg.dataset.destination = destination;
  egg.dataset.theme = theme;
  egg.setAttribute('aria-hidden', 'true');
  egg.innerHTML = '<i class="egg"></i>';
  egg.style.left = `${from.left + from.width / 2}px`;
  egg.style.top = `${from.top + from.height / 2}px`;
  document.body.append(egg);
  return egg;
}

async function collectionFlight(record, from) {
  const row = rowFor(record.id);
  if (!row) return;
  const rowRect = row.getBoundingClientRect();
  const outsideWindow = rowRect.top < 12 || rowRect.bottom > window.innerHeight - 12;
  row.scrollIntoView({ block: outsideWindow ? 'center' : 'nearest', behavior: 'instant' });
  if (reduced()) return;
  const token = row.querySelector('.capsule-token');
  const target = token.getBoundingClientRect();
  const dx = target.left + target.width / 2 - from.left - from.width / 2;
  const dy = target.top + target.height / 2 - from.top - from.height / 2;
  const egg = flyingEgg(record.theme, from, 'collection');
  token.classList.add('receiving');
  const arc = Math.min(82, Math.max(32, from.top - 24));
  try {
    await play(egg, [
      { transform: 'scale(1.32) rotate(-20deg)' },
      { transform: `translate(${dx * .56}px, ${dy * .56 - arc}px) scale(1.02) rotate(134deg)`, offset: .54 },
      { transform: `translate(${dx}px, ${dy}px) scale(.73) rotate(336deg)` },
    ], { duration: 590, easing: 'cubic-bezier(.34,.13,.32,1)' });
  } finally {
    egg.remove();
    token.classList.remove('receiving');
  }
}

async function returnFlight(record, from) {
  if (!from || reduced()) return scene?.receive();
  const target = byId('machine').getBoundingClientRect();
  const egg = flyingEgg(record.theme, from, 'machine');
  const dx = target.left + target.width * .50 - from.left - from.width / 2;
  const dy = target.top + target.height * .49 - from.top - from.height / 2;
  const visible = target.bottom > 0 && target.top < window.innerHeight;
  const path = visible
    ? [{ transform: 'none' }, { transform: `translate(${dx * .52}px, ${dy * .52 - 51}px) rotate(-145deg)`, opacity: 1, offset: .56 },
      { transform: `translate(${dx}px, ${dy}px) rotate(-340deg) scale(.30)`, opacity: 0 }]
    : [{ transform: 'none' }, { transform: 'translateY(-28px) rotate(-100deg) scale(.35)', opacity: 0 }];
  await play(egg, path, { duration: 520, easing: 'ease-in-out' });
  egg.remove();
  if (visible) await scene?.receive();
}

async function returnCapsule(record) {
  if (dialogBusy) return;
  dialogBusy = true;
  busy = 'returning';
  updateControls();
  const from = rowFor(record.id)?.querySelector('.egg').getBoundingClientRect();
  try {
    const returned = await transact(next => {
      const index = next.findIndex(item => item.id === record.id);
      if (index < 0) return;
      next.splice(index, 1);
      return true;
    });
    if (!returned) return handleMissing();
    drafts.delete(record.id);
    dialog.close();
    render();
    await returnFlight(record, from);
    notify('扭蛋已放回机器');
  } catch {
    if (dialog.open) notify('放回失败，请检查浏览器的本地存储空间。', true);
  } finally {
    busy = false;
    dialogBusy = false;
    updateControls();
    if (!dialog.open && document.activeElement === document.body) drawButton.focus({ preventScroll: true });
  }
}

drawButton.addEventListener('click', drawCapsule);
swapButton.addEventListener('click', () => selectTheme((themeIndex + 1) % themes.length));
list.addEventListener('click', event => {
  const button = event.target.closest('button[data-id]');
  if (button && !busy) openCapsule(Number(button.dataset.id), button);
});
questionContent.addEventListener('submit', event => {
  event.preventDefault();
  saveAnswer(event.target.querySelector('textarea').value, event.target.querySelector('button[type="submit"]'));
});
questionContent.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button || dialogBusy) return;
  const record = records.find(item => item.id === activeId);
  if (!record) return handleMissing();
  const mode = questionContent.querySelector('.question-panel').dataset.mode;
  switch (button.dataset.action) {
    case 'close-activity':
      requestClose();
      break;
    case 'edit':
      resumeWriting(record, 'edit');
      break;
    case 'continue-writing':
      resumeWriting(record, button.dataset.next);
      break;
    case 'discard':
      drafts.delete(record.id);
      dialog.close();
      break;
    case 'save-and-close':
      saveAnswer(drafts.get(record.id) ?? '', button);
      break;
    case 'ask-return':
      if (record.answer === null && !drafts.get(record.id)?.trim()) returnCapsule(record);
      else {
        showQuestion(record, 'return', mode === 'revealed' ? 'write' : mode);
        questionContent.querySelector('[data-action="cancel"]').focus();
      }
      break;
    case 'cancel':
      showQuestion(record, button.dataset.next);
      byId('question-title').focus();
      break;
    case 'return':
      returnCapsule(record);
      break;
  }
});
byId('close-dialog').addEventListener('click', requestClose);
dialog.addEventListener('click', event => { if (event.target === dialog) requestClose(); });
dialog.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || event.isComposing) return;
  event.preventDefault();
  requestClose();
});
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  requestClose();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  if (dialog.returnValue !== 'saved') {
    const row = rowFor(activeId);
    const trigger = opener === drawButton && !drawButton.disabled ? drawButton : row;
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  }
  activeId = undefined;
  leaveIfDeleted();
});
machineEditor.addEventListener('close', leaveIfDeleted);
window.addEventListener('pageshow', event => {
  if (event.persisted) refreshMachineLibrary();
});
window.addEventListener('storage', event => {
  if (event.key === customMachinesKey || event.key === null) refreshMachineLibrary();
  if (currentMachineWasDeleted() || (event.key !== storeKey && event.key !== null)) return;
  try { records = readRecords(); } catch { return; }
  if (exportDialog.open) {
    exportDialog.close();
    notify('回答已更新，请重新导出。');
  }
  render();
  if (dialog.open && !records.some(record => record.id === activeId)) handleMissing();
});

try {
  records = readRecords();
} catch {
  notify('当前浏览器无法读取扭蛋收藏。');
}
if (unreadableMachines) notify('当前浏览器无法读取自建扭蛋机。');
else if (requestedMachine && !customMachine) {
  history.replaceState(history.state, '', urlWithoutMachine());
  notify('当前浏览器里没有这台扭蛋机。');
}
updateTheme(themeIndex);
render();
try {
  const { createMachineScene } = await import('./models.js');
  scene = createMachineScene(canvas, {
    onKnob: drawCapsule,
    onLost: () => { scene = undefined; showPoster(); },
    hoverArea: stage,
  });
  await scene.setTheme(themes[themeIndex].id, false);
  updateSceneStock();
} catch {
  scene = undefined;
  showPoster();
}
