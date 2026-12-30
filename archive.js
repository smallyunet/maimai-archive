const posts = window.maimaiArchive;
const form = document.querySelector('#filters');
const { q, allYears } = form.elements;
const rows = document.querySelector('#posts');
const template = document.querySelector('#post');
const statusText = document.querySelector('#results-status');
const tabs = document.querySelector('#years');
const years = [...new Set((posts || []).map(post => post.date.slice(0, 4)))];
let year = years[0];

function makePost(post) {
  const item = template.content.firstElementChild.cloneNode(true);
  item.id = post.id;
  item.dataset.month = post.date.slice(5, 7);
  const time = item.querySelector('time');
  time.dateTime = post.date;
  const prefix = document.createElement('span');
  prefix.className = 'date-year';
  prefix.textContent = post.date.slice(0, 4) + '.';
  time.append(prefix, post.date.slice(5).replace('-', '.'));
  const permalink = item.querySelector('.permalink');
  permalink.href = '#' + post.id;
  permalink.setAttribute('aria-label', post.date + ' 的帖子链接');
  const body = item.querySelector('.post-body');
  for (const topic of post.topic || []) {
    const tag = document.createElement('div');
    tag.className = 'topic';
    tag.textContent = topic;
    body.append(tag);
  }
  const paragraph = document.createElement('p');
  if (!post.text) {
    paragraph.className = 'missing';
    paragraph.textContent = '此帖未收录文字正文';
  }
  for (const part of post.text.split(/(https?:\/\/[a-zA-Z0-9._~:/?#@!$&'()*+,;=%-]+)/g)) {
    if (!/^https?:\/\//.test(part)) {
      paragraph.append(part);
      continue;
    }
    const a = document.createElement('a');
    a.href = part;
    a.textContent = part;
    a.rel = 'noreferrer nofollow';
    paragraph.append(a);
  }
  body.append(paragraph);
  if (post.poll) {
    const poll = document.createElement('div');
    poll.className = 'poll';
    poll.textContent = post.poll.join('\n').replace(/\n(\d+)\n/g, ' · $1 票\n');
    body.append(poll);
  }
  const stats = item.querySelector('.stats');
  for (const [key, label] of [['reads','阅读'],['comments','评论'],['likes','赞'],['shares','分享']]) {
    if (post[key] == null) continue;
    const span = document.createElement('span');
    span.textContent = post[key] + ' ' + label;
    stats.append(span);
  }
  return item;
}

// Group the visible posts so a month jump always lands on a matching entry.
function showMonths(nav, entries) {
  nav.querySelector('.months')?.remove();
  const selected = nav.querySelector('a[aria-current]');
  if (!selected || !entries.length) return;
  const months = new Map();
  for (const entry of entries) {
    const month = entry.dataset.month;
    if (!months.has(month)) months.set(month, { first: entry, count: 0 });
    months.get(month).count++;
  }
  const group = document.createElement('div');
  group.className = 'months';
  for (const [month, { first, count }] of months) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = Number(month) + ' 月';
    const badge = document.createElement('small');
    badge.textContent = count;
    button.append(badge);
    button.setAttribute('aria-label', Number(month) + ' 月，' + count + ' 条');
    button.onclick = () => first.scrollIntoView({ block: 'start' });
    group.append(button);
  }
  selected.after(group);
}

function render() {
  const terms = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const cross = terms.length > 0 && allYears.checked;
  const matches = posts.filter(post => {
    if (!cross && !post.date.startsWith(year)) return false;
    if (!terms.length) return true;
    const text = [post.date, post.text, ...(post.topic || []), ...(post.poll || [])].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
  rows.classList.toggle('cross-year', cross);
  rows.replaceChildren(...matches.map(makePost));
  for (const tab of tabs.querySelectorAll('a')) {
    if (!cross && tab.hash === '#' + year) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  showMonths(tabs, rows.children);
  form.querySelector('button').hidden = !q.value && !allYears.checked;
  statusText.textContent = matches.length ? matches.length + ' 条' : '无匹配结果';
}

function navigate() {
  const id = location.hash.slice(1);
  const target = posts.find(post => post.id === id);
  if (target && document.getElementById(id)) {
    document.getElementById(id).scrollIntoView();
    return;
  }
  if (target) q.value = '';
  allYears.checked = false;
  year = target ? target.date.slice(0, 4) : years.includes(id) ? id : years[0];
  render();
  tabs.querySelector('a[aria-current]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  if (target) document.getElementById(id).scrollIntoView();
  else window.scrollTo(0, 0);
}

if (!Array.isArray(posts)) {
  rows.textContent = '归档加载失败，请刷新页面。';
} else {
  for (const value of years) {
    const tab = document.createElement('a');
    tab.href = '#' + value;
    tab.textContent = value;
    const count = document.createElement('small');
    count.textContent = posts.filter(post => post.date.startsWith(value)).length;
    tab.append(count);
    tab.onclick = () => { if (location.hash === tab.hash) navigate(); };
    tabs.append(tab);
  }
  form.hidden = false;
  form.onsubmit = event => event.preventDefault();
  form.onreset = event => {
    event.preventDefault();
    q.value = '';
    allYears.checked = false;
    render();
  };
  q.oninput = event => { if (!event.isComposing) render(); };
  q.oncompositionend = render;
  allYears.onchange = render;
  window.addEventListener('hashchange', navigate);
  document.querySelector('#top').onclick = () => window.scrollTo(0, 0);
  navigate();
}
