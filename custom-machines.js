export const customMachinesKey = 'question-gacha:custom-machines:v1';

export function machineRecordsKey(id) {
  return `question-gacha:custom-records:${id}:v1`;
}

function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function isCustomId(value) {
  return typeof value === 'string' && /^[a-f0-9]{24}$/.test(value);
}

export function readCustomMachines() {
  const machines = JSON.parse(localStorage.getItem(customMachinesKey) || '[]');
  if (!Array.isArray(machines) || !machines.every(machine =>
    machine && isCustomId(machine.id) && Number.isSafeInteger(machine.revision) &&
    typeof machine.title === 'string' && typeof machine.canAnswer === 'boolean' && typeof machine.putBack === 'boolean' &&
    Array.isArray(machine.items) && machine.items.length > 0 &&
    machine.items.every(item => item && isCustomId(item.id) && typeof item.text === 'string'))) {
    throw new Error('Invalid machine storage');
  }
  return machines;
}

function withLocalLock(key, change) {
  return navigator.locks ? navigator.locks.request(key, change) : Promise.resolve().then(change);
}

function currentMachineIndex(machines, original) {
  const index = machines.findIndex(machine => machine.id === original.id);
  if (index < 0 || machines[index].revision !== original.revision) throw new Error('machine-changed');
  return index;
}

function saveCustomMachine(original, draft) {
  return withLocalLock(customMachinesKey, () => {
    const machines = readCustomMachines();
    const machine = { id: original?.id ?? newId(), revision: (original?.revision ?? 0) + 1, ...draft };
    if (original) machines[currentMachineIndex(machines, original)] = machine;
    else machines.push(machine);
    localStorage.setItem(customMachinesKey, JSON.stringify(machines));
    return machine;
  });
}

function deleteCustomMachine(confirmed) {
  const recordsKey = machineRecordsKey(confirmed.id);
  return withLocalLock(recordsKey, () => withLocalLock(customMachinesKey, () => {
    const machines = readCustomMachines();
    const index = machines.findIndex(machine => machine.id === confirmed.id);
    if (index === -1) return;
    const current = machines[index];
    if (current.revision !== confirmed.revision) return current;
    const previousLibrary = JSON.stringify(machines);
    machines.splice(index, 1);
    localStorage.setItem(customMachinesKey, JSON.stringify(machines));
    try {
      localStorage.removeItem(recordsKey);
    } catch (failure) {
      localStorage.setItem(customMachinesKey, previousLibrary);
      throw failure;
    }
  }));
}

export function machineUrl(id) {
  return `?machine=${encodeURIComponent(id)}`;
}

export function setupMachineEditor(dialog, { onSave, onDelete }) {
  const heading = dialog.querySelector('#machine-editor-title');
  const form = dialog.querySelector('#machine-form');
  const name = form.querySelector('#editor-name');
  const answer = form.elements.namedItem('can-answer');
  const putBack = form.elements.namedItem('put-back');
  const list = form.querySelector('#editor-items');
  const count = form.querySelector('#editor-count');
  const error = form.querySelector('#editor-error');
  const confirm = dialog.querySelector('#editor-confirm');
  const deleteConfirm = dialog.querySelector('#editor-delete-confirm');
  const deleteName = deleteConfirm.querySelector('#editor-delete-name');
  const deleteStatus = deleteConfirm.querySelector('#editor-delete-status');
  const saveButton = form.querySelector('#editor-save');
  const saveCloseButton = confirm.querySelector('#editor-save-close');
  const deleteButton = form.querySelector('#editor-delete');
  const confirmDeleteButton = deleteConfirm.querySelector('#editor-confirm-delete');
  const template = document.getElementById('editor-item');
  let original;
  let startingDraft;
  let lastInput;
  let pending = false;
  let deleteTarget;

  function addItem(item = { id: newId(), text: '' }, after) {
    const row = template.content.firstElementChild.cloneNode(true);
    row.dataset.id = item.id;
    const input = row.querySelector('input');
    input.value = item.text;
    if (after) after.after(row);
    else list.append(row);
    return input;
  }

  function readDraft() {
    const items = [...list.children].map(row => ({ id: row.dataset.id, text: row.querySelector('input').value.trim() }));
    return { title: name.value.trim(), canAnswer: answer.value === 'yes', putBack: putBack.value === 'yes', items: items.filter(item => item.text) };
  }

  function updateCount() {
    count.textContent = `${readDraft().items.length} 条`;
  }

  function renumberItems() {
    for (const [index, row] of [...list.children].entries()) {
      const number = index + 1;
      row.querySelector('.editor-number').textContent = number;
      row.querySelector('input').setAttribute('aria-label', `第 ${number} 条扭蛋内容`);
      row.querySelector('button').setAttribute('aria-label', `移除第 ${number} 条`);
    }
    updateCount();
  }

  function showForm() {
    heading.textContent = original ? '编辑扭蛋机' : '创造自己的扭蛋机';
    confirm.hidden = true;
    deleteConfirm.hidden = true;
    form.hidden = false;
    deleteTarget = undefined;
  }

  function resume() {
    showForm();
    (lastInput?.isConnected ? lastInput : name).focus();
  }

  function requestClose() {
    if (pending) return;
    if (!confirm.hidden || !deleteConfirm.hidden) {
      resume();
      return;
    }
    if (JSON.stringify(readDraft()) === startingDraft) {
      dialog.close();
      return;
    }
    heading.textContent = '要保存这次修改吗？';
    form.hidden = true;
    confirm.hidden = false;
    confirm.querySelector('[data-editor-action="continue"]').focus();
  }

  function showError(message, field) {
    showForm();
    error.hidden = false;
    error.textContent = message;
    field?.focus();
  }

  async function save() {
    if (pending) return;
    const draft = readDraft();
    if (!draft.title) {
      showError('请输入扭蛋机名称。', name);
      return;
    }
    if (!draft.items.length) {
      showError('请至少输入一条扭蛋内容。', list.querySelector('input'));
      return;
    }
    pending = true;
    saveButton.disabled = saveCloseButton.disabled = true;
    try {
      const machine = await saveCustomMachine(original, draft);
      dialog.close();
      onSave(machine);
    } catch (failure) {
      showError(failure.message === 'machine-changed'
        ? '这台扭蛋机已在另一个标签页更新。请先复制这次修改，再刷新页面。'
        : '保存失败，请检查浏览器的本地存储空间。', saveButton);
    } finally {
      pending = false;
      saveButton.disabled = saveCloseButton.disabled = false;
    }
  }

  function showDeleteStatus(message) {
    deleteStatus.textContent = message;
    deleteStatus.hidden = !message;
  }

  function showDeleteConfirmation(machine, message = '') {
    deleteTarget = machine;
    heading.textContent = '删除这台扭蛋机？';
    deleteName.textContent = machine.title;
    showDeleteStatus(message);
    form.hidden = true;
    deleteConfirm.hidden = false;
    deleteConfirm.querySelector('[data-editor-action="continue"]').focus();
  }

  function requestDelete() {
    if (!original || form.hidden) return;
    lastInput = deleteButton;
    try {
      const current = readCustomMachines().find(machine => machine.id === original.id);
      if (!current) {
        dialog.close();
        onDelete();
        return;
      }
      showDeleteConfirmation(current);
    } catch {
      showError('暂时无法读取这台扭蛋机，请重试。', deleteButton);
    }
  }

  async function confirmDelete() {
    if (pending || !deleteTarget || deleteConfirm.hidden) return;
    pending = true;
    confirmDeleteButton.disabled = true;
    showDeleteStatus('');
    try {
      const current = await deleteCustomMachine(deleteTarget);
      if (current) {
        showDeleteConfirmation(current, '这台扭蛋机刚被修改，请重新确认是否删除。');
        return;
      }
      dialog.close();
      onDelete();
    } catch {
      showDeleteStatus('删除失败，请稍后重试。');
    } finally {
      pending = false;
      confirmDeleteButton.disabled = false;
    }
  }

  form.addEventListener('focusin', event => {
    if (event.target.matches('input')) lastInput = event.target;
  });
  form.addEventListener('input', () => {
    error.hidden = true;
    updateCount();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    save();
  });
  list.addEventListener('keydown', event => {
    const input = event.target;
    if (event.key !== 'Enter' || event.isComposing || !input.matches('input')) return;
    event.preventDefault();
    const next = input.closest('li').nextElementSibling;
    if (next) next.querySelector('input').focus();
    else if (input.value.trim()) {
      addItem().focus();
      renumberItems();
    }
  });
  list.addEventListener('paste', event => {
    if (!event.target.matches('input')) return;
    const lines = event.clipboardData.getData('text').split(/\r\n|\r|\n/).map(line => line.trim()).filter(Boolean);
    if (lines.length < 2) return;
    event.preventDefault();
    const input = event.target;
    const tail = input.value.slice(input.selectionEnd);
    input.value = input.value.slice(0, input.selectionStart) + lines.shift();
    let last = input;
    for (const line of lines) last = addItem({ id: newId(), text: line }, last.closest('li'));
    last.value += tail;
    error.hidden = true;
    renumberItems();
    last.focus();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) requestClose();
    const action = event.target.closest('[data-editor-action]');
    if (!action || pending) return;
    switch (action.dataset.editorAction) {
      case 'add':
        addItem().focus();
        renumberItems();
        break;
      case 'remove': {
        const row = action.closest('li');
        const next = row.nextElementSibling ?? row.previousElementSibling;
        row.remove();
        (next?.querySelector('input') ?? addItem()).focus();
        renumberItems();
        break;
      }
      case 'close':
        requestClose();
        break;
      case 'continue':
        resume();
        break;
      case 'discard':
        dialog.close();
        break;
      case 'save':
        save();
        break;
      case 'request-delete':
        requestDelete();
        break;
      case 'confirm-delete':
        confirmDelete();
        break;
    }
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing) return;
    event.preventDefault();
    requestClose();
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    requestClose();
  });

  return machine => {
    original = machine;
    deleteButton.hidden = !machine;
    name.value = machine?.title ?? '';
    answer.value = (machine?.canAnswer ?? true) ? 'yes' : 'no';
    putBack.value = machine?.putBack ? 'yes' : 'no';
    list.replaceChildren();
    if (machine) machine.items.forEach(item => addItem(item));
    else addItem();
    renumberItems();
    error.hidden = true;
    startingDraft = JSON.stringify(readDraft());
    showForm();
    dialog.showModal();
    name.focus();
  };
}
