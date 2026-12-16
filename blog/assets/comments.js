/* Anonymous discussion. Only the visitor key is local, counts and comments are shared. */
(function () {
  'use strict';
  const byId = id => document.getElementById(id);
  const section = byId('comments');
  if (!section || !section.dataset.endpoint) return;

  const like = byId('post-like');
  const form = byId('comment-form');
  const submit = byId('comment-submit');
  const body = byId('comment-body');
  const name = byId('comment-name');
  const list = byId('comment-list');
  const more = byId('comments-more');
  const githubMore = byId('github-more');
  function randomKey() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }
  let visitor;
  try {
    visitor = localStorage.getItem('blog-visitor');
    if (!/^[a-f0-9]{32}$/.test(visitor)) {
      visitor = randomKey();
      localStorage.setItem('blog-visitor', visitor);
    }
  } catch {
    // With storage disabled, ownership lasts until this page is closed.
    visitor = randomKey();
  }

  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }
  function translate(el, zh, en) {
    el.replaceChildren(element('span', zh, 'i18n-zh'), element('span', en, 'i18n-en'));
  }
  function status(id, zh, en, error = false) {
    const el = byId(id);
    el.classList.toggle('is-error', error);
    if (zh) translate(el, zh, en);
    else el.replaceChildren();
  }
  function length() { byId('comment-length').textContent = body.value.length + ' / ' + body.maxLength; }
  body.addEventListener('input', length);
  length();

  async function request(data) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(section.dataset.endpoint, {
        method: 'POST', credentials: 'omit', referrerPolicy: 'strict-origin',
        body: JSON.stringify({ visitor, ...data }), signal: controller.signal
      });
      if (!response.ok) throw new Error(String(response.status));
      const result = await response.json();
      if (!Array.isArray(result.comments)) throw new Error('invalid response');
      return result;
    } finally { clearTimeout(timer); }
  }

  function renderComment(row) {
    const item = element('li');
    const meta = element('div', '', 'comment-meta');
    const author = element('strong', row.name);
    if (!row.name) translate(author, '匿名', 'Anonymous');
    const date = new Date(row.created);
    const time = element('time', date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }));
    time.dateTime = date.toISOString();
    meta.append(author, time);
    if (row.url) {
      const link = element('a', 'GitHub');
      link.href = row.url;
      link.target = '_blank';
      link.rel = 'noopener';
      meta.append(link);
    } else if (row.mine) {
      const remove = element('button', '', 'comment-remove');
      remove.type = 'button';
      translate(remove, '删除', 'Delete');
      remove.addEventListener('click', () => {
        const english = document.documentElement.lang === 'en';
        if (confirm(english ? 'Delete your comment?' : '确定删除这条评论吗？')) {
          update({ action: 'delete', id: row.id }, 'comment-status');
        }
      });
      meta.append(remove);
    }
    item.append(meta, element('p', row.body));
    if (row.replies?.length) {
      const replies = element('ul', '', 'github-replies');
      replies.append(...row.replies.map(renderComment));
      item.append(replies);
    }
    if (row.moreReplies || (row.url && !row.body)) {
      const link = element('a');
      link.href = row.url;
      link.target = '_blank';
      link.rel = 'noopener';
      translate(link, '在 GitHub 查看完整内容', 'View on GitHub');
      item.append(link);
    }
    return item;
  }

  let localRows = [];
  let localCount;
  let github;
  let syncing = false;
  let githubPaged = false;
  let lastId;
  let busy = false;
  let loaded = false;
  let pending;
  let liked = false;
  let likes;
  function renderLike(active, count) {
    like.setAttribute('aria-pressed', String(active));
    translate(like.querySelector('span'), active ? '已点赞' : '点赞', active ? 'Liked' : 'Like');
    byId('like-count').textContent = count == null ? '' : count + (github?.likes ?? 0);
    if (github && count != null) {
      status('like-sources', '本站 ' + count + ' 赞 · GitHub ' + github.likes + ' 赞',
        'Blog ' + count + ' · GitHub ' + github.likes);
    }
  }
  function renderDiscussion() {
    const count = (localCount ?? 0) + (github?.count ?? 0);
    byId('comment-count').textContent = count;
    const rows = localRows.concat(github?.comments ?? []).sort((a, b) => b.created - a.created);
    list.replaceChildren(...rows.map(renderComment));
    if (loaded) {
      if (!count && !syncing) status('comments-status', '暂无评论，欢迎留言。', 'Be the first to comment.');
      else status('comments-status');
    }
  }

  // GitHub is read-only here. A slow GitHub request never blocks the local form.
  async function syncGitHub(before) {
    if (syncing || !githubMore) return;
    syncing = githubMore.disabled = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const url = new URL(section.dataset.endpoint + '/github', location.href);
      // Rotate the CDN key once per minute, even if an edge extends max-age.
      url.searchParams.set('minute', Math.floor(Date.now() / 60000));
      if (before) url.searchParams.set('before', before);
      const result = await fetch(url, { credentials: 'omit', signal: controller.signal });
      if (!result.ok) throw new Error('GitHub unavailable');
      const page = await result.json();
      if (before) {
        githubPaged = true;
        const ids = new Set(github.comments.map(row => row.id));
        github.comments.push(...page.comments.filter(row => !ids.has(row.id)));
        github.before = page.before;
      } else github = page;
      githubMore.hidden = !github.before;
      status('github-status');
    } catch {
      status('github-status', 'GitHub 同步暂时不可用，本站互动不受影响。',
        'GitHub sync is unavailable. You can still like and comment here.', true);
    } finally {
      clearTimeout(timer);
      syncing = githubMore.disabled = false;
      if (!busy) {
        renderLike(liked, likes);
        renderDiscussion();
      }
    }
  }

  function setBusy(value) {
    busy = value;
    like.disabled = submit.disabled = more.disabled = value;
    list.querySelectorAll('button').forEach(button => { button.disabled = value; });
  }
  async function update(data, message) {
    if (busy) return;
    setBusy(true);
    status(message);
    const action = data.action;
    if (action === 'like') renderLike(data.liked, likes == null ? null : likes + (data.liked ? 1 : -1));
    if (action === 'read') status(message, '正在加载评论…', 'Loading comments…');
    if (action === 'comment') {
      body.readOnly = name.readOnly = true;
      status(message, '正在发布…', 'Posting…');
    }
    try {
      const result = await request(data);
      liked = result.liked;
      likes = result.likes;
      renderLike(liked, likes);
      localCount = result.count;
      if (action !== 'like' || !loaded) {
        localRows = data.before ? localRows.concat(result.comments) : result.comments;
        lastId = result.comments.at(-1)?.id;
        more.hidden = !result.more;
        translate(more, '加载更多评论', 'Load more comments');
        status('comments-status');
        loaded = true;
      }
      renderDiscussion();
      if (action === 'comment') {
        pending = null;
        body.value = '';
        length();
        status(message, '评论已发布。', 'Comment posted.');
      }
      if (action === 'delete') status(message, '评论已删除。', 'Comment deleted.');
    } catch (err) {
      renderLike(liked, likes);
      renderDiscussion();
      if (action === 'read') {
        status(message, '暂时无法加载评论。', 'Comments are unavailable right now.', true);
        more.hidden = false;
        translate(more, '重试', 'Retry');
      } else if (err.message === '429') {
        status(message, '操作太频繁，请稍后重试。', 'Please wait a minute before trying again.', true);
      } else {
        status(message, '未能确认操作结果，请重试。', 'Could not confirm the change. Please try again.', true);
      }
    } finally {
      body.readOnly = name.readOnly = false;
      setBusy(false);
    }
  }

  more.addEventListener('click', () => update({ action: 'read', before: lastId }, 'comments-status'));
  like.addEventListener('click', () => update({ action: 'like', liked: !liked }, 'like-status'));
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (busy) return;
    const text = body.value.trim();
    if (!text) {
      status('comment-status', '请先填写评论。', 'Write a comment first.', true);
      body.focus();
      return;
    }
    // Reuse the request ID when retrying after a dropped response.
    if (pending?.body !== text || pending.name !== name.value.trim()) {
      pending = { action: 'comment', body: text, name: name.value.trim(),
        requestId: randomKey(), website: byId('comment-website').value };
    }
    update(pending, 'comment-status');
  });

  function load() {
    update({ action: 'read' }, 'comments-status');
    syncGitHub();
    githubMore?.addEventListener('click', () => syncGitHub(github?.before));
    // Avoid resetting a paged discussion while a reader browses older comments.
    setInterval(() => {
      const rect = section.getBoundingClientRect();
      if (!document.hidden && !busy && !githubPaged && rect.top < innerHeight && rect.bottom > 0) {
        syncGitHub();
      }
    }, 60000);
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: '800px 0px' });
    observer.observe(section);
  } else load();
})();
