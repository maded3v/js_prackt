const STORAGE_KEY = 'contact-list-contacts';

// Единственный источник истины: интерфейс всегда отрисовывается из state.
const state = {
  contacts: loadContacts(),
  selectedLetter: 'Все',
  query: '',
};

const elements = {
  alphabet: document.querySelector('#alphabet'), contactList: document.querySelector('#contactList'),
  total: document.querySelector('#contactTotal'), contactModal: document.querySelector('#contactModal'),
  searchModal: document.querySelector('#searchModal'), contactForm: document.querySelector('#contactForm'),
  searchInput: document.querySelector('#searchInput'), searchResults: document.querySelector('#searchResults'),
};

const letters = ['Все', ...'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЭЮЯ'];
const validators = {
  name: (value) => /^[А-ЯЁA-Z][А-ЯЁA-Zа-яёa-z\s-]{1,49}$/u.test(value.trim()),
  position: (value) => /^[А-ЯЁA-Z][А-ЯЁA-Zа-яёa-z\s.-]{1,59}$/u.test(value.trim()),
  phone: (value) => /^\+?[0-9\s()-.]{10,20}$/.test(value.trim()) && value.replace(/\D/g, '').length >= 10,
};

function loadContacts() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveContacts() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.contacts)); }
function firstLetter(contact) { return contact.name.trim().charAt(0).toUpperCase(); }
function sortedContacts(contacts) { return [...contacts].sort((a, b) => a.name.localeCompare(b.name, 'ru')); }

function render() {
  renderAlphabet();
  const contacts = state.selectedLetter === 'Все' ? state.contacts : state.contacts.filter((item) => firstLetter(item) === state.selectedLetter);
  elements.total.textContent = `Всего контактов: ${state.contacts.length}`;
  elements.contactList.replaceChildren();
  if (!contacts.length) {
    elements.contactList.append(document.querySelector('#emptyStateTemplate').content.cloneNode(true));
    return;
  }
  sortedContacts(contacts).forEach((contact) => elements.contactList.append(createContactCard(contact)));
}

function renderAlphabet() {
  elements.alphabet.replaceChildren();
  letters.forEach((letter) => {
    const count = letter === 'Все' ? state.contacts.length : state.contacts.filter((item) => firstLetter(item) === letter).length;
    if (letter !== 'Все' && !count) return;
    const button = document.createElement('button');
    button.type = 'button'; button.className = `letter-button ${state.selectedLetter === letter ? 'is-active' : ''}`;
    button.textContent = letter; button.dataset.letter = letter;
    const badge = document.createElement('small'); badge.textContent = count; button.append(badge);
    elements.alphabet.append(button);
  });
}

function createContactCard(contact, compact = false) {
  const card = document.createElement('article'); card.className = compact ? 'contact-card compact' : 'contact-card';
  const initial = document.createElement('div'); initial.className = 'avatar'; initial.textContent = firstLetter(contact);
  const info = document.createElement('div'); info.className = 'contact-info';
  info.innerHTML = `<h2></h2><p></p><a></a>`;
  info.querySelector('h2').textContent = contact.name; info.querySelector('p').textContent = contact.position;
  const link = info.querySelector('a'); link.textContent = contact.phone; link.href = `tel:${contact.phone.replace(/[^+\d]/g, '')}`;
  const actions = document.createElement('div'); actions.className = 'card-actions';
  actions.innerHTML = `<button class="icon-button" type="button" data-action="edit" data-id="${contact.id}" aria-label="Изменить ${contact.name}">✎</button><button class="icon-button delete" type="button" data-action="delete" data-id="${contact.id}" aria-label="Удалить ${contact.name}">×</button>`;
  card.append(initial, info, actions); return card;
}

function openContactModal(contact) {
  clearErrors(); elements.contactForm.reset();
  document.querySelector('#contactId').value = contact?.id ?? '';
  document.querySelector('#nameInput').value = contact?.name ?? '';
  document.querySelector('#positionInput').value = contact?.position ?? '';
  document.querySelector('#phoneInput').value = contact?.phone ?? '';
  document.querySelector('#formMode').textContent = contact ? 'Редактирование' : 'Новый контакт';
  document.querySelector('#contactModalTitle').textContent = contact ? 'Обновим данные' : 'Добавим человека';
  elements.contactModal.showModal(); document.querySelector('#nameInput').focus();
}

function clearErrors() { ['name', 'position', 'phone'].forEach((field) => document.querySelector(`#${field}Error`).textContent = ''); }
function validateForm(data) {
  clearErrors(); let valid = true;
  const messages = { name: 'Укажи имя: минимум 2 буквы.', position: 'Укажи должность: минимум 2 буквы.', phone: 'Введи телефон: не меньше 10 цифр.' };
  Object.entries(data).forEach(([field, value]) => { if (!validators[field](value)) { document.querySelector(`#${field}Error`).textContent = messages[field]; valid = false; } });
  return valid;
}

function updateSearch() {
  const query = state.query.trim().toLowerCase();
  const found = query ? state.contacts.filter((item) => [item.name, item.position, item.phone].some((value) => value.toLowerCase().includes(query))) : state.contacts;
  elements.searchResults.replaceChildren();
  if (!found.length) { elements.searchResults.textContent = 'Ничего не найдено.'; return; }
  sortedContacts(found).forEach((contact) => elements.searchResults.append(createContactCard(contact, true)));
}

function deleteContact(id) {
  const contact = state.contacts.find((item) => item.id === id);
  if (contact && confirm(`Удалить контакт «${contact.name}»?`)) {
    state.contacts = state.contacts.filter((item) => item.id !== id); saveContacts(); render(); updateSearch();
  }
}

document.querySelector('#openAddButton').addEventListener('click', () => openContactModal());
document.querySelector('#openSearchButton').addEventListener('click', () => { elements.searchModal.showModal(); elements.searchInput.focus(); updateSearch(); });
document.querySelector('#clearAllButton').addEventListener('click', () => {
  if (state.contacts.length && confirm('Удалить все контакты без возможности восстановления?')) { state.contacts = []; saveContacts(); render(); }
});
elements.alphabet.addEventListener('click', (event) => { const button = event.target.closest('[data-letter]'); if (button) { state.selectedLetter = button.dataset.letter; render(); } });
elements.contactForm.addEventListener('submit', (event) => {
  event.preventDefault(); const form = new FormData(elements.contactForm);
  const data = { name: form.get('name').trim(), position: form.get('position').trim(), phone: form.get('phone').trim() };
  if (!validateForm(data)) return;
  const id = document.querySelector('#contactId').value;
  if (id) state.contacts = state.contacts.map((item) => item.id === id ? { ...item, ...data } : item);
  else state.contacts.push({ id: crypto.randomUUID(), ...data });
  saveContacts(); render(); updateSearch(); elements.contactModal.close();
});
elements.searchInput.addEventListener('input', (event) => { state.query = event.target.value; updateSearch(); });
document.addEventListener('click', (event) => {
  const close = event.target.closest('[data-close]'); if (close) document.querySelector(`#${close.dataset.close}`).close();
  const action = event.target.closest('[data-action]'); if (!action) return;
  const contact = state.contacts.find((item) => item.id === action.dataset.id);
  if (action.dataset.action === 'edit') { if (elements.searchModal.open) elements.searchModal.close(); openContactModal(contact); }
  if (action.dataset.action === 'delete') deleteContact(action.dataset.id);
});
render();
