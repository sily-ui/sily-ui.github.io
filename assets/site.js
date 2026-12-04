'use strict';

const $ = (id) => document.getElementById(id);
const profile = 'https://github.com/sily-ui';
const repoPage = 12;
const logPage = 5;
const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const nameOrder = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const state = { repos: [], commits: [], count: repoPage, fullLog: false, picked: '', lastPick: '' };

function make(tag, text, className) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function icon(name, className) {
  const ns = 'http://www.w3.org/2000/svg';
  const el = document.createElementNS(ns, 'svg');
  const use = document.createElementNS(ns, 'use');
  el.setAttribute('class', className ? `icon ${className}` : 'icon');
  el.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', `#i-${name}`);
  el.append(use);
  return el;
}
function safeGitHubURL(value, fallback = profile) {
  try {
    const url = new URL(value);
    if (url.origin === 'https://github.com' && !url.username && !url.password) return url.href;
  } catch { /* Old snapshots may not include a URL. */ }
  return fallback;
}
function time(value, short = false) {
  const date = timestamp(value);
  if (!date) return make('span', '—');
  const el = make('time', (short ? shortDate : dateFormat).format(date));
  el.dateTime = new Date(date).toISOString();
  if (short) el.title = dateFormat.format(date);
  return el;
}
function timestamp(value) { return typeof value === 'string' ? Date.parse(value) || 0 : 0; }
function hintLanguage(el, text) {
  if (/\p{Script=Han}/u.test(text)) el.lang = 'zh-CN';
}
function projectID(repo) { return repo.name.toLocaleLowerCase('en'); }
function topics(repo) { return Array.isArray(repo.topics) ? repo.topics : []; }
function isFeatured(repo) { return topics(repo).includes('homepage-featured'); }
function headline(message) { return String(message ?? '').trim().split(/\r?\n/, 1)[0]; }

function matchingProjects() {
  const query = $('search').value.trim().toLocaleLowerCase('en');
  const language = $('language').value;
  const featuredOnly = $('collection').value === 'featured';
  const sort = $('sort').value;
  return state.repos.filter((repo) => {
    if (language && language !== repo.language) return false;
    if (featuredOnly && !isFeatured(repo)) return false;
    return !query || [repo.name, repo.description, repo.language, ...topics(repo)]
      .some((text) => String(text ?? '').toLocaleLowerCase('en').includes(query));
  }).sort((a, b) => {
    const title = () => nameOrder.compare(a.name, b.name);
    const recent = () => timestamp(b.pushed_at) - timestamp(a.pushed_at);
    if (sort === 'az') return title();
    if (sort === 'stars') return (Number(b.stargazers_count) || 0) - (Number(a.stargazers_count) || 0) || recent() || title();
    return recent() || title();
  });
}
function projectRow(repo, index) {
  const li = make('li');
  const a = make('a', null, 'project-row');
  a.href = safeGitHubURL(repo.html_url);
  a.dataset.repo = projectID(repo);
  a.classList.toggle('is-picked', a.dataset.repo === state.picked);
  const ordinal = make('span', String(index + 1).padStart(2, '0'), 'project-index');
  ordinal.setAttribute('aria-hidden', 'true');
  const copy = make('div');
  const nameLine = make('div', null, 'project-name-line');
  nameLine.append(make('h3', repo.name, 'project-name'));
  if (isFeatured(repo)) nameLine.append(make('span', 'Featured', 'project-tag'));
  if (repo.archived) nameLine.append(make('span', 'Archived', 'project-tag'));
  copy.append(nameLine);
  if (repo.description) {
    const description = make('p', repo.description, 'project-description');
    hintLanguage(description, repo.description);
    copy.append(description);
  }
  const meta = make('div', null, 'project-meta');
  meta.append(make('span', repo.language || 'No language'), time(repo.pushed_at));
  a.append(ordinal, copy, meta, icon('out', 'project-out'));
  li.append(a);
  return li;
}
function renderProjects(matches = matchingProjects()) {
  const visible = matches.slice(0, state.count);
  const remaining = matches.length - visible.length;
  $('project-list').replaceChildren(...visible.map(projectRow));
  $('project-list').hidden = !visible.length;
  $('result-count').textContent = matches.length;
  $('project-message').hidden = Boolean(visible.length);
  $('project-message').textContent = state.repos.length ? 'No matching projects. Try another search or filter.' : 'No public repositories in this snapshot.';
  $('project-status').textContent = `${matches.length} ${matches.length === 1 ? 'project' : 'projects'} found. Showing ${visible.length}.`;
  $('more-projects').hidden = !remaining;
  $('more-projects').textContent = remaining ? `Show ${Math.min(repoPage, remaining)} more` : '';
  $('surprise').disabled = !matches.length;
}
function projectChanged() {
  state.count = repoPage;
  state.picked = '';
  renderProjects();
}
function spotProject() {
  const matches = matchingProjects();
  if (!matches.length) return;
  const options = matches.length === 1 ? matches : matches.filter((repo) => projectID(repo) !== state.lastPick);
  const picked = options[Math.floor(Math.random() * options.length)];
  const index = matches.indexOf(picked);
  state.picked = state.lastPick = projectID(picked);
  state.count = Math.max(state.count, Math.ceil((index + 1) / repoPage) * repoPage);
  renderProjects(matches);
  $('project-status').textContent = `Picked ${picked.name}.`;
  $('project-list').querySelector('.is-picked')?.focus();
}
function logEntry(commit) {
  const li = make('li', null, 'log-item');
  const a = make('a', null, 'log-link');
  a.href = safeGitHubURL(commit.url);
  const meta = make('span', null, 'log-meta');
  meta.append(make('span', commit.repo), time(commit.date, true));
  const title = make('strong', headline(commit.message) || 'View commit', 'log-title');
  hintLanguage(title, title.textContent);
  a.append(meta, title);
  li.append(a);
  return li;
}
function renderLog() {
  const seen = new Set();
  const latestByRepo = state.commits.filter((commit) => {
    if (seen.has(commit.repo)) return false;
    seen.add(commit.repo);
    return true;
  }).slice(0, logPage);
  const visible = state.fullLog ? state.commits : latestByRepo;
  const previewed = new Set(latestByRepo);
  const firstAdditional = state.commits.findIndex((commit) => !previewed.has(commit));
  $('more-log').dataset.nextIndex = firstAdditional;
  $('log-list').replaceChildren(...visible.map(logEntry));
  $('log-list').hidden = !visible.length;
  $('log-caption').hidden = !visible.length;
  $('log-caption').textContent = state.fullLog ? 'Recent commits across repositories' : 'Latest commit per active repository';
  $('log-message').textContent = 'No commits in this snapshot.';
  $('log-message').hidden = Boolean(visible.length);
  $('more-log').hidden = firstAdditional < 0;
  $('more-log').textContent = state.fullLog ? 'Show less' : 'More commits';
  $('more-log').setAttribute('aria-expanded', String(state.fullLog));
}
function hydrate(data, isPreview = false) {
  if (!Array.isArray(data?.repos)) throw new Error('Invalid repository snapshot');
  state.repos = data.repos.filter((repo) => typeof repo?.name === 'string' && repo.name.trim() && !repo.private);
  state.commits = (Array.isArray(data.commits) ? data.commits : []).filter((commit) => {
    if (typeof commit?.repo !== 'string') return false;
    return !(commit.repo === 'sily-ui.github.io' && headline(commit.message).startsWith('chore: refresh data.json'));
  }).sort((a, b) => timestamp(b.date) - timestamp(a.date));
  const languages = [...new Set(state.repos.map((repo) => repo.language).filter((lang) => typeof lang === 'string' && lang))].sort(nameOrder.compare);
  if (typeof data.user?.name === 'string' && data.user.name.trim()) $('profile-name').textContent = data.user.name;
  $('repo-total').textContent = state.repos.length;
  $('language-total').textContent = languages.length;
  $('intro-meta').hidden = false;
  $('collection-control').hidden = !state.repos.some(isFeatured);
  $('language').replaceChildren(new Option('All languages', ''), ...languages.map((language) => new Option(language, language)));
  $('toolbar').hidden = !state.repos.length;
  $('surprise').hidden = !state.repos.length;
  $('sync-info').hidden = !timestamp(data.updatedAt);
  if (!$('sync-info').hidden) $('sync-info').replaceChildren(isPreview ? 'Preview snapshot · ' : 'Synced ', time(data.updatedAt));
  renderProjects();
  renderLog();
}
function showFailure(localFile) {
  $('project-message').replaceChildren(localFile ? 'This file needs a local server to read data.json. ' : 'Could not load projects. ', githubFallback('Browse on GitHub ↗', `${profile}?tab=repositories`));
  $('log-message').replaceChildren('See ', githubFallback('activity on GitHub ↗', profile));
  if (!localFile) {
    const retry = make('button', 'Retry', 'button');
    retry.type = 'button';
    retry.addEventListener('click', loadSnapshot);
    $('project-message').append(retry);
  }
}
function githubFallback(text, url) {
  const a = make('a', text);
  a.href = url;
  return a;
}
async function loadSnapshot() {
  $('project-message').hidden = false;
  $('log-message').hidden = false;
  $('project-message').textContent = 'Loading repositories…';
  $('log-message').textContent = 'Loading commits…';
  const embedded = $('embedded-snapshot');
  try {
    if (embedded) { hydrate(JSON.parse(embedded.textContent), true); return; }
    if (location.protocol === 'file:') { showFailure(true); return; }
    const response = await fetch('./data.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Snapshot: ${response.status}`);
    hydrate(await response.json());
  } catch { showFailure(location.protocol === 'file:'); }
}

$('search').addEventListener('input', projectChanged);
['collection', 'language', 'sort'].forEach((id) => $(id).addEventListener('change', projectChanged));
$('surprise').addEventListener('click', spotProject);
$('more-projects').addEventListener('click', () => {
  const previous = state.count;
  state.count += repoPage;
  renderProjects();
  $('project-list').querySelectorAll('a')[previous]?.focus();
});
$('more-log').addEventListener('click', () => {
  state.fullLog = !state.fullLog;
  renderLog();
  if (state.fullLog) $('log-list').querySelectorAll('a')[Number($('more-log').dataset.nextIndex)]?.focus();
});
loadSnapshot();
