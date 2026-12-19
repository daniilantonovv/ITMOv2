const $ = selector => document.querySelector(selector);
const input = $('#query'), submit = $('form button'), statusLine = $('h2');
const themes = {
  Завтрак: ['☀', '#fff1c8'], Ужин: ['☾', '#e7e5ff'],
  Обед: ['✳', '#dbf3dd'], Перекус: ['✿', '#ffe4d7']
};
const number = new Intl.NumberFormat('ru-RU');
function card(item) {
  const node = $('template').content.firstElementChild.cloneNode(true);
  const [symbol, tint] = Object.hasOwn(themes, item.category) ? themes[item.category] : ['◇', '#eff4de'];
  node.style.setProperty('--tint', tint);
  node.querySelector('.symbol').textContent = symbol;
  node.querySelector('.badge').textContent = item.category;
  node.querySelector('h3').textContent = item.title;
  node.querySelector('strong').textContent = number.format(item.totals.price) + ' ₽';
  node.querySelector('.energy').textContent = number.format(item.totals.kcal) + ' ккал';
  return node;
}

let busy = false;
async function search(query) {
  if (busy) return;
  busy = true;
  $('#hint').textContent = '';
  input.removeAttribute('aria-invalid');
  input.disabled = submit.disabled = true;
  $('#retry').hidden = $('#all').hidden = true;
  $('#items').replaceChildren();
  statusLine.classList.remove('error');
  statusLine.innerHTML = '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Ищем подборки…';
  try {
    const params = new URLSearchParams({q:query, limit:100});
    const response = await fetch('/api/collections?' + params, {signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw Error();
    const rows = await response.json();
    $('#items').replaceChildren(...rows.map(card));
    statusLine.textContent = rows.length
      ? (query ? 'Найдено' : 'Все подборки') + ' · ' + rows.length
      : query ? 'Нет совпадений. Попробуйте другое название.' : 'Подборок пока нет.';
  } catch {
    statusLine.classList.add('error');
    statusLine.textContent = 'Не удалось загрузить подборки. Попробуйте ещё раз.';
    $('#retry').hidden = false;
    $('#retry').onclick = () => { input.value = query; search(query); };
  } finally {
    $('#all').hidden = !query;
    busy = input.disabled = submit.disabled = false;
  }
}
$('form').onsubmit = event => {
  event.preventDefault();
  const q = input.value.trim();
  if (q && [...q].length <= 120) return search(q);
  input.setAttribute('aria-invalid', 'true');
  $('#hint').textContent = q ? 'Максимум 120 символов.' : 'Введите название подборки.';
  input.focus();
};
$('#all').onclick = () => { input.value = ''; search(''); };
search('');
