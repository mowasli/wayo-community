'use strict';

const screen = document.querySelector('#screen');
const tabs = document.querySelector('#tabs');
const dialog = document.querySelector('#dialog');
const modal = document.querySelector('#modal');
const notice = document.querySelector('#notice');
const sections = [
  ['chats', 'Chats', '▤'], ['calls', 'Calls', '♧'],
  ['connects', 'Connects', '↗'], ['updates', 'Updates', '⟳']
];
const initialThreads = [
  ['engineering', 'Engineering - 3 -2026-Study', true, 33, '#23588b'],
  ['internship', 'Engineering - Internship - Company', true, 7, '#0a3182'],
  ['mohamed', 'MOHAMED', false, 1, '#74503e'],
  ['ieee', 'IEEE -Solid work', true, 45, '#bf111e'],
  ['bianat', 'Bianat - frontend - 4', true, 8, '#445a04'],
  ['tst', 'TST', true, 8, '#202027'],
  ['afnan', 'AFNAN', false, 5, '#825421']
].map(([id, name, group, unread, color]) => ({
  id, name, group, unread, color,
  messages: [{ author: group ? 'FNANCO' : name, text: id === 'engineering' ? 'HELLO I AM AFNAN' : 'Welcome to Wayo!' }]
}));
const people = [
  ['mohamed', 'MOHAMED', 'UI / UX', '#74503e'],
  ['deven', 'Deven', 'Graphic design', '#294b6a'],
  ['anne', 'anne', 'Engineering', '#75394d'],
  ['afnan', 'AFNAN', 'Marketing', '#825421']
];
const defaults = {
  threads: initialThreads, connected: [], dismissed: [], profile: null,
  calls: [['afnan', 'Incoming'], ['afnan', 'Missed'], ['mohamed', 'Missed']],
  stories: [['mohamed', 'Exploring a new design project.'], ['deven', 'Working on my portfolio.'], ['anne', 'Learning something new today.']]
};
let data = structuredClone(defaults);
try {
  const saved = localStorage.getItem('wayo-v1');
  if (saved) data = { ...data, ...JSON.parse(saved) };
} catch (error) {
  console.warn('Could not load Wayo data.', error);
}
let filter = '';
let query = '';
let noticeTimer;

function save() {
  try {
    localStorage.setItem('wayo-v1', JSON.stringify(data));
    return true;
  } catch {
    notify('Storage is unavailable. Changes will last for this session.');
    return false;
  }
}

function notify(message) {
  notice.textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 4200);
}

function escape(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function avatar(name, color) {
  const initials = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean).slice(0, 2).map(word => word[0]).join('');
  return '<span class="avatar" aria-hidden="true" style="--avatar:' + color + '">' + escape(initials.toUpperCase()) + '</span>';
}

function header(title) {
  return '<header><h1>' + title + '</h1><button class="icon" data-action="menu" aria-label="Options">⋮</button></header>';
}

function go(route) {
  if (location.hash === '#' + route) render();
  else location.hash = route;
}

function fillChats() {
  const matching = data.threads.filter(thread =>
    (!filter || thread.group === (filter === 'groups')) &&
    thread.name.toLowerCase().includes(query.toLowerCase()));
  screen.querySelector('.list').innerHTML = matching.map(thread => {
    const message = thread.messages.at(-1);
    return '<button class="row" data-action="open" data-id="' + thread.id + '">' +
      avatar(thread.name, thread.color) + '<span class="row-text"><strong>' + escape(thread.name) +
      '</strong><small>' + (message ? escape(message.author + ': ' + message.text) : 'Start a conversation') +
      '</small></span><span class="meta">' +
      (thread.unread ? '<span>Yesterday</span><span class="badge">' + thread.unread + ' unread</span>' : '') +
      '</span></button>';
  }).join('') || '<p class="empty">No conversations found.</p>';
}

function showChats() {
  screen.innerHTML = header('wayo') +
    '<label class="search"><span aria-hidden="true">⌕</span><input id="search" type="search" aria-label="Search conversations" placeholder="Search..." value="' + escape(query) + '"></label>' +
    '<div class="filters"><button class="pill" data-action="filter" data-id="groups">Group</button><button class="pill" data-action="filter" data-id="direct">Chat</button></div><div class="list"></div>';
  screen.querySelectorAll('.pill').forEach(button => button.setAttribute('aria-pressed', button.dataset.id === filter));
  fillChats();
}

function showThread(thread) {
  screen.innerHTML = '<section class="chat"><header><button class="icon" data-action="chats" aria-label="Back to chats">←</button>' +
    avatar(thread.name, thread.color) + '<div class="row-text"><strong>' + escape(thread.name) + '</strong><small>' + (thread.group ? 'Group' : 'Direct chat') +
    '</small></div><button class="icon" data-action="menu" aria-label="Options">⋮</button></header><div class="messages" role="log" aria-label="Messages">' +
    thread.messages.map(message => '<div class="bubble' + (message.mine ? ' mine' : '') + '"><strong>' + escape(message.author) + '</strong>' +
      escape(message.text) + '</div>').join('') +
    '</div><form class="composer" data-thread="' + thread.id + '"><input name="message" maxlength="1000" placeholder="Message" aria-label="Message" required autocomplete="off"><button class="primary">Send</button></form></section>';
  const messages = screen.querySelector('.messages');
  messages.scrollTop = messages.scrollHeight;
}

function contact(id) {
  return people.find(person => person[0] === id) || ['me', data.profile?.name || 'You', '', '#2e3192'];
}

function showCalls() {
  screen.innerHTML = header('calls') + '<section class="list"><h2>Recent</h2>' +
    data.calls.map(([id, type, date]) => {
      const [, name, , color] = contact(id);
      return '<button class="row" data-action="call" data-id="' + id + '">' + avatar(name, color) +
        '<span class="row-text"><strong>' + escape(name) + '</strong><small>' + type + ' · ' + escape(date || '28 August, 5:42pm') +
        '</small></span><span aria-hidden="true">☎</span></button>';
    }).join('') + '</section><button class="float" data-action="call-picker" aria-label="Log a call">☎+</button>';
}

function showConnects() {
  screen.innerHTML = header('Connects') + '<div class="grid">' +
    people.filter(([id]) => !data.dismissed.includes(id)).map(([id, name, field, color]) => {
      const active = data.connected.includes(id);
      return '<article class="person"><button class="dismiss" data-action="dismiss" data-id="' + id + '" aria-label="Dismiss ' + name + '">×</button>' +
        avatar(name, color) + '<strong>' + name + '</strong><small>' + field + '</small><button class="action" data-action="connect" data-id="' +
        id + '" aria-pressed="' + active + '">' + (active ? 'Connected' : 'connect') + '</button></article>';
    }).join('') + '</div>';
  if (data.dismissed.length) screen.insertAdjacentHTML('beforeend', '<button class="float" data-action="restore" aria-label="Restore suggestions">↶</button>');
}

function showUpdates() {
  screen.innerHTML = header('Update') + '<h2 style="margin:0 18px 12px">status</h2><div class="stories">' +
    data.stories.map(([id], index) => {
      const [, name, , color] = contact(id);
      return '<button class="story" style="--avatar:' + color + '" data-action="story" data-id="' + index + '">' +
        avatar(name, color) + '<strong>' + escape(name) + '</strong></button>';
    }).join('') + '</div><button class="float" data-action="new-status" aria-label="Post a status">＋</button>';
}

function showOnboarding() {
  const profile = data.profile || {};
  screen.innerHTML = '<section class="onboard"><button class="icon" data-action="chats" aria-label="Back to chats">←</button>' +
    '<h1 class="wordmark">wayo</h1><div class="intro"><strong>Not sure what comes next?</strong><p>Explore your options and discover communities that fit you.</p></div>' +
    '<form id="profile"><h2>Your profile</h2><label>Full name<input name="name" value="' + escape(profile.name || '') + '" required maxlength="60" autocomplete="name"></label>' +
    '<label>What best describes you?<select name="role" required><option value="">Choose one</option>' +
    ['High school student', 'University student', 'Professional / Company'].map(role => '<option' + (profile.role === role ? ' selected' : '') + '>' + role + '</option>').join('') +
    '</select></label><label>Interest<input name="interest" required maxlength="60" value="' + escape(profile.interest || '') + '"></label><button class="primary">Save profile</button></form></section>';
}

const views = { chats: showChats, calls: showCalls, connects: showConnects, updates: showUpdates, profile: showOnboarding };

function render() {
  const route = location.hash.slice(1) || 'chats';
  const thread = route.startsWith('chat/') && data.threads.find(item => item.id === route.slice(5));
  const active = Object.hasOwn(views, route) ? route : 'chats';
  tabs.hidden = Boolean(thread) || active === 'profile';
  tabs.innerHTML = sections.map(([id, label, icon]) =>
    '<button class="tab" data-action="' + id + '"' + (active === id ? ' aria-current="page"' : '') + '><span aria-hidden="true">' +
    icon + '</span>' + label + '</button>').join('');
  if (thread) {
    if (thread.unread) {
      thread.unread = 0;
      save();
    }
    showThread(thread);
  } else views[active]();
  screen.scrollTop = 0;
}

function openDialog(title, body, button, submit) {
  modal.innerHTML = '<h2 id="dialog-title">' + escape(title) + '</h2>' + body +
    '<div class="dialog-actions"><button type="button" data-action="close">' + (submit ? 'Cancel' : 'Close') + '</button>' +
    (submit ? '<button class="primary">' + escape(button) + '</button>' : '') + '</div>';
  modal.onsubmit = event => {
    event.preventDefault();
    if (!submit) return;
    const fields = new FormData(modal);
    if (submit(fields) !== false) dialog.close();
  };
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  if (!dialog.open) dialog.showModal();
}

function callPicker(id) {
  openDialog('Log a call',
    '<p class="muted">Add a call to your local history.</p><label>Contact<select name="person">' +
    people.map(([key, name]) => '<option value="' + key + '"' + (key === id ? ' selected' : '') + '>' + name + '</option>').join('') +
    '</select></label><label>Type<select name="type"><option>Outgoing</option><option>Incoming</option><option>Missed</option></select></label>',
    'Save', fields => {
      const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date());
      data.calls.unshift([fields.get('person'), fields.get('type'), date]);
      save();
      render();
    });
}

const actions = {
  open: id => go('chat/' + id),
  filter: id => {
    filter = filter === id ? '' : id;
    screen.querySelectorAll('.pill').forEach(button => button.setAttribute('aria-pressed', button.dataset.id === filter));
    fillChats();
  },
  menu: () => openDialog('Options', '<button type="button" class="action" data-action="profile">Your profile</button><button type="button" class="action" data-action="new-group">New group</button><p class="muted">This demo saves activity in this browser.</p>'),
  close: () => dialog.close(),
  call: callPicker,
  'call-picker': () => callPicker(),
  connect: id => {
    const isConnected = data.connected.includes(id);
    data.connected = isConnected ? data.connected.filter(person => person !== id) : [...data.connected, id];
    const persisted = save();
    render();
    screen.querySelector('[data-action="connect"][data-id="' + id + '"]')?.focus();
    if (persisted) notify(isConnected ? 'Connection removed.' : 'Connection saved.');
  },
  dismiss: id => {
    data.dismissed.push(id);
    save();
    render();
  },
  restore: () => {
    data.dismissed = [];
    save();
    render();
  },
  story: index => {
    const [id, message] = data.stories[index];
    openDialog(contact(id)[1], '<p>' + escape(message) + '</p>');
  },
  'new-status': () => openDialog('New status', '<label>Status<input name="text" maxlength="160" required></label>', 'Post', fields => {
    const message = fields.get('text').trim();
    if (!message) return false;
    data.stories.unshift(['me', message]);
    save();
    render();
  }),
  'new-group': () => openDialog('New group', '<label>Group name<input name="name" maxlength="60" required></label>', 'Create', fields => {
    const name = fields.get('name').trim();
    if (!name) return false;
    const id = crypto.randomUUID();
    data.threads.unshift({ id, name, group: true, color: '#2e3192', unread: 0, messages: [] });
    save();
    filter = '';
    query = '';
    go('chat/' + id);
  })
};

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action, id } = button.dataset;
  if (Object.hasOwn(views, action)) {
    if (dialog.open) dialog.close();
    go(action);
  } else if (Object.hasOwn(actions, action)) actions[action](id);
});

screen.addEventListener('input', event => {
  if (event.target.id !== 'search') return;
  query = event.target.value;
  fillChats();
});

screen.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(event.target);
  if (event.target.id === 'profile') {
    const profile = Object.fromEntries(fields.entries().map(([key, value]) => [key, value.trim()]));
    if (!profile.name || !profile.interest) return;
    data.profile = profile;
    if (save()) notify('Profile saved.');
    go('chats');
    return;
  }
  const thread = data.threads.find(item => item.id === event.target.dataset.thread);
  const message = fields.get('message')?.trim();
  if (!thread || !message) return;
  thread.messages.push({ text: message, author: data.profile?.name || 'You', mine: true });
  thread.unread = 0;
  save();
  showThread(thread);
  screen.querySelector('.composer input').focus();
});

window.addEventListener('hashchange', render);
render();
