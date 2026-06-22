/* ===========================================================
   Coding Project 01 - User Feedback Form
   cp_1.js
   Demonstrates: DOM events, event delegation/bubbling,
   mouseover/mouseout tooltips, keyboard/input character
   counting, form validation with preventDefault, and
   dynamic DOM insertion of feedback entries.
=========================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // ---------- Element references ----------
  const form = document.getElementById('feedback-form');
  const nameInput = document.getElementById('name');
  const emailInput = document.getElementById('email');
  const commentsInput = document.getElementById('comments');
  const charCountEl = document.getElementById('char-count');
  const tooltipBox = document.getElementById('tooltip-box');
  const feedbackDisplay = document.getElementById('feedback-display');
  const pageBackground = document.getElementById('page-background');

  const MAX_CHARS = 300;

  // ===========================================================
  // STEP 3a: Real-time character count (textarea) using 'input'
  // Also demonstrates a 'keydown' listener for extra responsiveness
  // ===========================================================
  commentsInput.addEventListener('input', updateCharCount);

  // keydown fires before the character is added, so we update on
  // the next tick to keep the count accurate after the keystroke.
  commentsInput.addEventListener('keydown', () => {
    setTimeout(updateCharCount, 0);
  });

  function updateCharCount() {
    const length = commentsInput.value.length;
    charCountEl.textContent = length;

    charCountEl.classList.remove('limit-near', 'limit-reached');
    if (length >= MAX_CHARS) {
      charCountEl.classList.add('limit-reached');
    } else if (length >= MAX_CHARS * 0.85) {
      charCountEl.classList.add('limit-near');
    }
  }

  // ===========================================================
  // STEP 3b + STEP 4: Tooltips on mouseover/mouseout using
  // EVENT DELEGATION. Instead of attaching a listener to every
  // .form-group, we attach ONE listener to the form and use
  // event.target / closest() to figure out which field triggered it.
  // mouseover/mouseout bubble, which is what makes this possible.
  // ===========================================================
  form.addEventListener('mouseover', (event) => {
    const group = event.target.closest('.form-group');
    if (!group) return;

    const tipText = group.getAttribute('data-tooltip');
    if (!tipText) return;

    tooltipBox.textContent = tipText;
    tooltipBox.classList.remove('hidden');
    positionTooltip(group);
  });

  form.addEventListener('mouseout', (event) => {
    const group = event.target.closest('.form-group');
    if (!group) return;
    tooltipBox.classList.add('hidden');
  });

  function positionTooltip(group) {
    const rect = group.getBoundingClientRect();
    const formRect = form.getBoundingClientRect();
    tooltipBox.style.left = (rect.left - formRect.left + rect.width / 2) + 'px';
    tooltipBox.style.top = (rect.top - formRect.top) + 'px';
  }

  // ===========================================================
  // STEP 4 (continued): Event delegation for input validation
  // styling. One 'input' listener on the form clears error
  // states as the user types, rather than one listener per field.
  // ===========================================================
  form.addEventListener('input', (event) => {
    const field = event.target;
    if (field.matches('input, textarea')) {
      const group = field.closest('.form-group');
      if (group && group.classList.contains('invalid') && field.value.trim() !== '') {
        group.classList.remove('invalid');
        const errorSpan = group.querySelector('.error-message');
        if (errorSpan) errorSpan.textContent = '';
      }
    }
  });

  // ===========================================================
  // STEP 3c: Validation + preventDefault on submission
  // ===========================================================
  form.addEventListener('submit', (event) => {
    event.preventDefault(); // stop default page reload/navigation

    const fields = [
      { el: nameInput, errorId: 'name-error', message: 'Name is required.' },
      { el: emailInput, errorId: 'email-error', message: 'A valid email is required.' },
      { el: commentsInput, errorId: 'comments-error', message: 'Comments cannot be empty.' }
    ];

    let isValid = true;

    fields.forEach(({ el, errorId, message }) => {
      const group = el.closest('.form-group');
      const errorSpan = document.getElementById(errorId);
      const value = el.value.trim();

      let fieldValid = value !== '';

      // extra check for email format
      if (el === emailInput && fieldValid) {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        fieldValid = emailPattern.test(value);
      }

      if (!fieldValid) {
        isValid = false;
        group.classList.add('invalid');
        errorSpan.textContent = message;
      } else {
        group.classList.remove('invalid');
        errorSpan.textContent = '';
      }
    });

    if (!isValid) {
      return; // block submission if any field failed validation
    }

    addFeedbackEntry({
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      comments: commentsInput.value.trim()
    });

    form.reset();
    updateCharCount();
  });

  // ===========================================================
  // STEP 3d: Dynamically append valid feedback entries
  // ===========================================================
  function addFeedbackEntry({ name, email, comments }) {
    // remove "no feedback yet" placeholder if present
    const emptyState = feedbackDisplay.querySelector('.empty-state');
    if (emptyState) emptyState.remove();

    const entry = document.createElement('div');
    entry.className = 'feedback-entry';

    const timestamp = new Date().toLocaleString();

    entry.innerHTML = `
      <button class="delete-entry-btn" title="Remove entry">&times;</button>
      <div class="entry-name">${escapeHTML(name)}</div>
      <div class="entry-email">${escapeHTML(email)}</div>
      <div class="entry-comments">${escapeHTML(comments)}</div>
      <div class="entry-time">Submitted: ${timestamp}</div>
    `;

    // Newest feedback appears at the top
    feedbackDisplay.prepend(entry);
  }

  // Basic escaping to avoid injecting raw HTML from user input
  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ===========================================================
  // STEP 4 (continued): Delegated click handler for deleting
  // feedback entries. One listener on the container handles
  // clicks on any current OR future .delete-entry-btn.
  // ===========================================================
  feedbackDisplay.addEventListener('click', (event) => {
    if (event.target.matches('.delete-entry-btn')) {
      const entry = event.target.closest('.feedback-entry');
      entry.remove();

      if (!feedbackDisplay.querySelector('.feedback-entry')) {
        const placeholder = document.createElement('p');
        placeholder.className = 'empty-state';
        placeholder.textContent = 'No feedback submitted yet.';
        feedbackDisplay.appendChild(placeholder);
      }
    }
  });

  // Show initial empty state
  const initialEmptyState = document.createElement('p');
  initialEmptyState.className = 'empty-state';
  initialEmptyState.textContent = 'No feedback submitted yet.';
  feedbackDisplay.appendChild(initialEmptyState);

  // ===========================================================
  // STEP 5: Prevent background clicks from triggering
  // form-related events using stopPropagation().
  // Any click that originates INSIDE the form-card is stopped
  // from bubbling up to the page background, so a background
  // click listener (e.g. for closing menus/tooltips) never
  // mistakenly fires because of a click inside the form.
  // ===========================================================
  const formCard = document.querySelector('.form-card');

  formCard.addEventListener('click', (event) => {
    event.stopPropagation();
  });

  pageBackground.addEventListener('click', () => {
    // This only runs for clicks on the background itself,
    // never for clicks inside the form, because those are
    // stopped via stopPropagation() above.
    tooltipBox.classList.add('hidden');
    console.log('Background clicked - no form interaction triggered.');
  });

});