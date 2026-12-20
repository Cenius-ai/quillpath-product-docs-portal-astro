/**
 * Private notes panel: create, edit and delete on the current guide.
 *
 * Rules the UI enforces (and the server enforces again):
 * - the composer is re-entrancy guarded, so a double submit creates one note;
 * - a failed save keeps the typed text and shows the message at the field;
 * - user text is written with textContent, never innerHTML.
 */

const panel = document.querySelector<HTMLElement>('[data-notes]');

if (panel) {
  const version = panel.dataset.version ?? '';
  const slug = panel.dataset.slug ?? '';
  const form = panel.querySelector<HTMLFormElement>('[data-note-form]');
  const input = panel.querySelector<HTMLTextAreaElement>('[data-note-input]');
  const submit = panel.querySelector<HTMLButtonElement>('[data-note-submit]');
  const counter = panel.querySelector<HTMLElement>('[data-note-counter]');
  const formError = panel.querySelector<HTMLElement>('[data-notes-error]');
  const fieldError = panel.querySelector<HTMLElement>('[data-note-field-error]');
  const list = panel.querySelector<HTMLUListElement>('[data-note-list]');
  const empty = panel.querySelector<HTMLElement>('[data-notes-empty]');
  const count = panel.querySelector<HTMLElement>('[data-notes-count]');
  const maxLength = 2000;

  let submitting = false;

  const refreshCount = (): void => {
    const total = list ? list.querySelectorAll('[data-note-id]').length : 0;
    if (count) count.textContent = String(total);
    if (empty) empty.hidden = total !== 0;
  };

  const showError = (element: HTMLElement | null, message: string): void => {
    if (!element) return;
    element.textContent = message;
    element.hidden = message === '';
  };

  const updateCounter = (): void => {
    if (!counter || !input) return;
    const length = input.value.trim().length;
    counter.textContent = `${length} / ${maxLength}`;
    counter.dataset.over = String(length > maxLength);
  };

  input?.addEventListener('input', updateCounter);
  updateCounter();
  refreshCount();

  const buildNote = (note: { id: string; body: string; updatedAt: string }): HTMLLIElement => {
    const item = document.createElement('li');
    item.className = 'note';
    item.dataset.noteId = note.id;

    const body = document.createElement('p');
    body.className = 'note__body';
    body.dataset.noteText = '';
    body.textContent = note.body;

    const editor = document.createElement('div');
    editor.className = 'note__edit';
    editor.dataset.noteEditor = '';
    editor.hidden = true;

    const editorLabel = document.createElement('label');
    editorLabel.className = 'visually-hidden';
    editorLabel.setAttribute('for', `note-edit-${note.id}`);
    editorLabel.textContent = 'Edit this note';

    const textarea = document.createElement('textarea');
    textarea.id = `note-edit-${note.id}`;
    textarea.value = note.body;
    textarea.dataset.noteEditInput = '';

    const editorError = document.createElement('p');
    editorError.className = 'field__error';
    editorError.dataset.noteEditError = '';
    editorError.hidden = true;

    const editorActions = document.createElement('div');
    editorActions.className = 'note__actions';

    const saveEdit = document.createElement('button');
    saveEdit.type = 'button';
    saveEdit.className = 'btn btn--accent btn--sm';
    saveEdit.dataset.noteSave = '';
    saveEdit.textContent = 'Save changes';

    const cancelEdit = document.createElement('button');
    cancelEdit.type = 'button';
    cancelEdit.className = 'btn btn--ghost btn--sm';
    cancelEdit.dataset.noteCancel = '';
    cancelEdit.textContent = 'Cancel';

    editorActions.append(saveEdit, cancelEdit);
    editor.append(editorLabel, textarea, editorError, editorActions);

    const meta = document.createElement('div');
    meta.className = 'note__meta';

    const timestamp = document.createElement('span');
    timestamp.dataset.noteTime = '';
    timestamp.textContent = 'Just now';

    const actions = document.createElement('div');
    actions.className = 'note__actions';

    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'btn btn--ghost btn--sm';
    edit.dataset.noteEdit = '';
    edit.textContent = 'Edit';

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn btn--danger btn--sm';
    remove.dataset.noteDelete = '';
    remove.textContent = 'Delete';

    actions.append(edit, remove);
    meta.append(timestamp, actions);

    item.append(body, editor, meta);
    return item;
  };

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting || !input) return;

    const body = input.value.trim();
    if (body.length === 0) {
      showError(fieldError, 'Write something before saving.');
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    if (body.length > maxLength) {
      showError(fieldError, `Notes are limited to ${maxLength} characters.`);
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }

    submitting = true;
    showError(fieldError, '');
    showError(formError, '');
    input.removeAttribute('aria-invalid');
    if (submit) {
      submit.disabled = true;
      submit.textContent = 'Saving…';
    }

    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ docVersion: version, docSlug: slug, body }),
      });
      const payload: {
        note?: { id: string; body: string; updatedAt: string };
        error?: string;
        fields?: Record<string, string>;
      } = await response.json().catch(() => ({}));

      if (!response.ok || !payload.note) {
        const message = payload.fields?.body ?? payload.error ?? 'Could not save that note.';
        showError(fieldError, message);
        input.setAttribute('aria-invalid', 'true');
        return;
      }

      list?.append(buildNote(payload.note));
      input.value = '';
      updateCounter();
      refreshCount();
      input.focus();
    } catch {
      showError(formError, 'Could not reach the server. Your text is still here — try saving again.');
    } finally {
      submitting = false;
      if (submit) {
        submit.disabled = false;
        submit.textContent = 'Save note';
      }
    }
  });

  panel.addEventListener('click', async (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const item = target.closest<HTMLElement>('[data-note-id]');
    if (!item) return;
    const id = item.dataset.noteId ?? '';

    if (target.matches('[data-note-edit]')) {
      const editor = item.querySelector<HTMLElement>('[data-note-editor]');
      if (editor) editor.hidden = false;
      item.querySelector<HTMLTextAreaElement>('[data-note-edit-input]')?.focus();
      return;
    }

    if (target.matches('[data-note-cancel]')) {
      const editor = item.querySelector<HTMLElement>('[data-note-editor]');
      if (editor) editor.hidden = true;
      return;
    }

    if (target.matches('[data-note-save]')) {
      const editor = item.querySelector<HTMLElement>('[data-note-editor]');
      const textarea = item.querySelector<HTMLTextAreaElement>('[data-note-edit-input]');
      const error = item.querySelector<HTMLElement>('[data-note-edit-error]');
      if (!textarea) return;
      const body = textarea.value.trim();

      if (body.length === 0) {
        showError(error, 'Write something before saving.');
        return;
      }
      if (body.length > maxLength) {
        showError(error, `Notes are limited to ${maxLength} characters.`);
        return;
      }

      target.setAttribute('aria-disabled', 'true');
      showError(error, '');
      try {
        const response = await fetch(`/api/notes/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ body }),
        });
        const payload: { note?: { body: string }; error?: string; fields?: Record<string, string> } =
          await response.json().catch(() => ({}));
        if (!response.ok || !payload.note) {
          showError(error, payload.fields?.body ?? payload.error ?? 'Could not save that change.');
          return;
        }
        const text = item.querySelector<HTMLElement>('[data-note-text]');
        if (text) text.textContent = payload.note.body;
        if (editor) editor.hidden = true;
      } catch {
        showError(error, 'Could not reach the server. Try again.');
      } finally {
        target.removeAttribute('aria-disabled');
      }
      return;
    }

    if (target.matches('[data-note-delete]')) {
      if (!window.confirm('Delete this note? This cannot be undone.')) return;
      target.setAttribute('aria-disabled', 'true');
      try {
        const response = await fetch(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (!response.ok) throw new Error('delete failed');
        item.remove();
        refreshCount();
      } catch {
        showError(formError, 'Could not delete that note. Try again.');
        target.removeAttribute('aria-disabled');
      }
    }
  });
}
