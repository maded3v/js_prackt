const STORAGE_KEY = 'contacts';

const store = {
  contacts: JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'),
  letter: 'Все',
  search: ''
};

const list = document.querySelector('#contactList');
const alphabet = document.querySelector('#alphabet');
const total = document.querySelector('#contactTotal');
const form = document.querySelector('#contactForm');
const contactModal = document.querySelector('#contactModal');
const searchModal = document.querySelector('#searchModal');
const searchInput = document.querySelector('#searchInput');
const searchResults = document.querySelector('#searchResults');
const letters = ['Все', ...'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЭЮЯ'];

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store.contacts));
}

function firstLetter(contact) {
  return contact.name[0].toUpperCase();
}

function getContactsByLetter() {
  if (store.letter === 'Все') {
    return store.contacts;
  }

  return store.contacts.filter(function (contact) {
    return firstLetter(contact) === store.letter;
  });
}

function render() {
  renderAlphabet();
  renderContacts();
}

function renderAlphabet() {
  alphabet.innerHTML = '';

  letters.forEach(function (letter) {
    const count = store.contacts.filter(function (contact) {
      return letter === 'Все' || firstLetter(contact) === letter;
    }).length;

    if (letter !== 'Все' && count === 0) {
      return;
    }

    const activeClass = letter === store.letter ? ' is-active' : '';
    alphabet.innerHTML += '<button class="letter-button' + activeClass + '" data-letter="' + letter + '">' + letter + ' (' + count + ')</button>';
  });
}

function renderContacts() {
  const contacts = getContactsByLetter().sort(function (first, second) {
    return first.name.localeCompare(second.name, 'ru');
  });

  total.textContent = 'Всего контактов: ' + store.contacts.length;
  list.innerHTML = '';

  if (contacts.length === 0) {
    list.append(document.querySelector('#emptyStateTemplate').content.cloneNode(true));
    return;
  }

  contacts.forEach(function (contact) {
    list.append(createCard(contact, false));
  });
}

function createCard(contact, compact) {
  const card = document.createElement('article');
  card.className = compact ? 'contact-card compact' : 'contact-card';
  card.innerHTML =
    '<div class="avatar"></div>' +
    '<div class="contact-info"><h2></h2><p></p><a></a></div>' +
    '<div class="card-actions">' +
      '<button class="icon-button" type="button" data-action="edit" data-id="' + contact.id + '">✎</button>' +
      '<button class="icon-button delete" type="button" data-action="delete" data-id="' + contact.id + '">×</button>' +
    '</div>';

  card.querySelector('.avatar').textContent = firstLetter(contact);
  card.querySelector('h2').textContent = contact.name;
  card.querySelector('p').textContent = contact.position;
  card.querySelector('a').textContent = contact.phone;
  card.querySelector('a').href = 'tel:' + contact.phone.replace(/[^+\d]/g, '');

  return card;
}

function clearErrors() {
  document.querySelector('#nameError').textContent = '';
  document.querySelector('#positionError').textContent = '';
  document.querySelector('#phoneError').textContent = '';
}

function openForm(contact) {
  clearErrors();
  form.reset();

  if (contact) {
    document.querySelector('#contactId').value = contact.id;
    document.querySelector('#nameInput').value = contact.name;
    document.querySelector('#positionInput').value = contact.position;
    document.querySelector('#phoneInput').value = contact.phone;
    document.querySelector('#formMode').textContent = 'Редактирование';
    document.querySelector('#contactModalTitle').textContent = 'Изменить контакт';
  } else {
    document.querySelector('#contactId').value = '';
    document.querySelector('#formMode').textContent = 'Новый контакт';
    document.querySelector('#contactModalTitle').textContent = 'Добавить контакт';
  }

  contactModal.showModal();
}

function validate(contact) {
  const nameOk = /^[А-ЯЁA-Z][А-ЯЁA-Zа-яёa-z\s-]{1,49}$/u.test(contact.name);
  const positionOk = /^[А-ЯЁA-Z][А-ЯЁA-Zа-яёa-z\s.-]{1,59}$/u.test(contact.position);
  const phoneOk = /^[+0-9\s()-.]{10,20}$/.test(contact.phone) && contact.phone.replace(/\D/g, '').length >= 10;

  clearErrors();

  if (!nameOk) document.querySelector('#nameError').textContent = 'Введите имя: минимум 2 буквы.';
  if (!positionOk) document.querySelector('#positionError').textContent = 'Введите должность: минимум 2 буквы.';
  if (!phoneOk) document.querySelector('#phoneError').textContent = 'Введите телефон: минимум 10 цифр.';

  return nameOk && positionOk && phoneOk;
}

function deleteContact(id) {
  const contact = store.contacts.find(function (item) {
    return item.id === id;
  });

  if (!contact || !confirm('Удалить контакт «' + contact.name + '»?')) {
    return;
  }

  store.contacts = store.contacts.filter(function (item) {
    return item.id !== id;
  });

  save();
  render();
  renderSearch();
}

function renderSearch() {
  const text = store.search.toLowerCase().trim();
  const contacts = store.contacts.filter(function (contact) {
    return contact.name.toLowerCase().includes(text) ||
      contact.position.toLowerCase().includes(text) ||
      contact.phone.includes(text);
  });

  searchResults.innerHTML = '';

  if (contacts.length === 0) {
    searchResults.textContent = 'Ничего не найдено.';
    return;
  }

  contacts.forEach(function (contact) {
    searchResults.append(createCard(contact, true));
  });
}

document.querySelector('#openAddButton').addEventListener('click', function () {
  openForm();
});

document.querySelector('#openSearchButton').addEventListener('click', function () {
  store.search = '';
  searchInput.value = '';
  searchModal.showModal();
  renderSearch();
  searchInput.focus();
});

document.querySelector('#clearAllButton').addEventListener('click', function () {
  if (store.contacts.length && confirm('Удалить все контакты?')) {
    store.contacts = [];
    save();
    render();
  }
});

alphabet.addEventListener('click', function (event) {
  const button = event.target.closest('[data-letter]');

  if (button) {
    store.letter = button.dataset.letter;
    render();
  }
});

form.addEventListener('submit', function (event) {
  event.preventDefault();

  const id = document.querySelector('#contactId').value;
  const contact = {
    name: document.querySelector('#nameInput').value.trim(),
    position: document.querySelector('#positionInput').value.trim(),
    phone: document.querySelector('#phoneInput').value.trim()
  };

  if (!validate(contact)) {
    return;
  }

  if (id) {
    store.contacts = store.contacts.map(function (item) {
      return item.id === id ? { id: id, ...contact } : item;
    });
  } else {
    contact.id = Date.now().toString();
    store.contacts.push(contact);
  }

  save();
  render();
  renderSearch();
  contactModal.close();
});

searchInput.addEventListener('input', function () {
  store.search = searchInput.value;
  renderSearch();
});

document.addEventListener('click', function (event) {
  const closeButton = event.target.closest('[data-close]');
  const actionButton = event.target.closest('[data-action]');

  if (closeButton) {
    document.querySelector('#' + closeButton.dataset.close).close();
  }

  if (!actionButton) {
    return;
  }

  const contact = store.contacts.find(function (item) {
    return item.id === actionButton.dataset.id;
  });

  if (actionButton.dataset.action === 'edit') {
    searchModal.close();
    openForm(contact);
  }

  if (actionButton.dataset.action === 'delete') {
    deleteContact(actionButton.dataset.id);
  }
});

render();
