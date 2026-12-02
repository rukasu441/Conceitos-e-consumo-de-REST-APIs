const API = 'https://jsonplaceholder.typicode.com';
const app = document.getElementById('app');
let navToken = 0;

function h(tag, attrs, ...kids) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (key === 'class') node.className = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  node.append(...kids);
  return node;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

async function getJSON(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error('Erro ' + response.status);
  return response.json();
}

function show(...nodes) {
  app.replaceChildren(...nodes);
}

function commentItem(comment) {
  return h('li', { class: 'comment' },
    h('strong', {}, comment.name),
    h('small', {}, comment.email),
    h('p', {}, comment.body)
  );
}

async function loadList() {
  const posts = await getJSON(API + '/posts?_limit=15');
  document.title = 'Blog';
  const list = h('ul', { class: 'posts' });
  for (const post of posts) {
    list.append(h('li', {},
      h('a', { class: 'post', href: '#/post/' + post.id },
        h('h2', {}, capitalize(post.title)),
        h('p', {}, post.body.slice(0, 110).replace(/\n/g, ' ') + '…')
      )
    ));
  }
  return h('div', {}, h('h1', {}, 'Últimos posts'), list);
}

async function loadPost(id) {
  const [post, comments] = await Promise.all([
    getJSON(API + '/posts/' + id),
    getJSON(API + '/posts/' + id + '/comments')
  ]);
  document.title = capitalize(post.title) + ' | Blog';

  const list = h('ul', { class: 'comments' }, ...comments.map(commentItem));
  const counter = h('span', {}, String(comments.length));

  const status = h('p', { class: 'status', role: 'status' });
  const button = h('button', { type: 'submit' }, 'Publicar comentário');
  const form = h('form', {},
    h('h3', {}, 'Deixe seu comentário'),
    h('label', {}, 'Nome', h('input', { name: 'name', type: 'text', required: '', maxlength: '80' })),
    h('label', {}, 'E-mail', h('input', { name: 'email', type: 'email', required: '', maxlength: '120' })),
    h('label', {}, 'Comentário', h('textarea', { name: 'body', rows: '4', required: '', maxlength: '500' })),
    button,
    status
  );

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    for (const key of Object.keys(data)) data[key] = data[key].trim();

    button.disabled = true;
    status.className = 'status';
    status.textContent = 'Enviando…';

    try {
      const saved = await getJSON(API + '/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ postId: Number(id), ...data })
      });
      list.append(commentItem({ ...data, ...saved }));
      counter.textContent = String(list.children.length);
      form.reset();
      status.textContent = 'Comentário publicado.';
    } catch (error) {
      status.className = 'status error';
      status.textContent = 'Não foi possível enviar o comentário. Verifique a conexão e tente de novo.';
    } finally {
      button.disabled = false;
    }
  });

  return h('div', {},
    h('a', { class: 'back', href: '#/' }, 'Voltar aos posts'),
    h('article', {},
      h('h1', {}, capitalize(post.title)),
      h('p', { class: 'article-body' }, post.body.replace(/\n/g, ' '))
    ),
    h('h2', { class: 'comments-title' }, 'Comentários (', counter, ')'),
    list,
    form
  );
}

function errorView() {
  return h('div', { class: 'state', role: 'alert' },
    h('p', { class: 'error' }, 'Não foi possível carregar o conteúdo. Verifique a conexão e tente de novo.'),
    h('button', { type: 'button', onclick: render }, 'Tentar de novo')
  );
}

async function render() {
  const token = ++navToken;
  const match = location.hash.match(/^#\/post\/(\d+)$/);
  show(h('p', { class: 'state', role: 'status' }, match ? 'Carregando post…' : 'Carregando posts…'));
  try {
    const view = match ? await loadPost(match[1]) : await loadList();
    if (token !== navToken) return;
    show(view);
    window.scrollTo(0, 0);
  } catch (error) {
    if (token !== navToken) return;
    show(errorView());
  }
}

window.addEventListener('hashchange', render);
render();
