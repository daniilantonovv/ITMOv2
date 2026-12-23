# Практики 7.1 и 7.2 · установка

[Исходный сценарий курса](https://gist.github.com/abramov-ks/04bcedd21dc1b29487e716482cef0a3d) использует GitHub Trigger и модель через OpenAI API. Экспорты ниже собраны заново с тем же принципом подключения. Сервер курса указан на страницах 6–7 [презентации](../practice_07.1/presentation.pdf).

## Воспроизведение

Готовые JSON можно импортировать по отдельности. Для пересборки нужен Node.js 22+ без npm-зависимостей. Из корня репозитория запустить

```sh
node practices/n8n/build.mjs
node --test practices/n8n/test.mjs
```

Переменные сборки REPO (по умолчанию daniilantonovv/ITMOv2), CLASSIFIER_ID и REPORT_TO подставляются прямо в JSON. Не коммитить персонализированные файлы. Все сценарии при импорте выключены. [Локальные результаты](tests.txt) проверяют граф и логику узлов, реальные вызовы проверяются отдельно.

1. В личном проекте n8n создать три Data Table. Все пользовательские поля имеют тип String. В reviews нужны lookup и model, в issues поля lookup, issue_id, author, created_at, complexity, в weeks поля lookup и snapshot. Проверить выбор таблиц и маппинг в узлах после импорта.
2. В GitHub включить Issues. Нужны метки bug, task, feature, needs-triage и first-time-contributor. В n8n выбрать GitHub API credential с доступом к тестовому репозиторию, чтением кода, записью Issues и PR, управлением webhooks для GitHub Trigger. Выбрать его и в HTTP Request. Не вставлять токены в JSON.
3. Привязать к Model OpenAI-совместимый credential курса. Проверить доступность openai/gpt-5.2 и openai/gpt-4.1-mini. Для другого провайдера изменить названия моделей в logic.mjs и build.mjs и пересобрать.
4. Импортировать [classifier](../practice_07.2/classifier.json), сохранить. Импортировать [issues](../practice_07.2/issues.json) и выбрать сохранённый сценарий в Classifier вместо SELECT_CLASSIFIER. Проверить передачу title и body. Для двух GitHub Trigger нужны разные webhooks. Активировать issues и [review](../practice_07.1/review.json) перед созданием событий. Не оставлять тестовые триггеры активными после демонстрации.
5. Импортировать [weekly](../practice_07.2/weekly.json), подключить Gmail OAuth2, заменить change-me@example.invalid на свой адрес. Для разовой проверки выбрать Manual, расписание публиковать только для регулярной отправки.

## Проверка 7.1

В тестовой ветке добавить [пример](fixture.py) и открыть черновой PR. Для двух отдельных блоков diff удобнее разбить функции на два файла. Дождаться комментариев к строкам и записи reviews. Отправить отдельный комментарий `/make_ai_review` и проверить остановку на Only new PR. Затем отправить `/make_other_ai_review` и сопоставить замечания двух моделей об обработке пустого списка и количестве товаров. Для команд нужны права OWNER, MEMBER или COLLABORATOR. Сохранить ссылку, скриншоты трёх Executions и таблицы после публикации.

## Проверка 7.2

Открывать по одному Issue. Примеры и ожидаемые результаты приведены ниже.

| Заголовок | Описание | Ожидание |
|---|---|---|
| Поиск падает с 500 | Ввести «ужин» и нажать Enter. Вместо списка сервер возвращает 500. | bug |
| Обновить документацию запуска | Обновить команды в README после смены версии Python. | task |
| Добавить избранное | Нужна новая возможность сохранять подборки в личный список. | feature |
| Что-то странное | Посмотрите, пожалуйста. | needs-triage без комментария |

Сохранить ссылки, результаты Classifier и ветки Switch. Для ручной проверки Δ в weeks можно добавить синтетическую строку с lookup вида daniilantonovv/ITMOv2#YYYY-MM-DD (понедельник за две недели до текущего понедельника) и snapshot

```json
{"types":{"bug":2,"task":1,"feature":0,"needs-triage":0},"authors":{"demo":3},"total":3}
```

Проверить четыре ответа, Stats, Delta, две строки weeks и полученное письмо. Созданные сегодня Issues попадут в отчёт только после окончания текущей недели. Снимки экрана должны скрывать личные адреса и секреты.

## Дополнительный эксперимент на 10 баллов

[optional-fix](../practice_07.2/optional-fix.json) оставлен выключенным. Включение даёт возможность автоматического squash merge. Использовать только в отдельном учебном репозитории с разрешённым squash, защищённой основной веткой и без обхода проверок. Пересобрать с REPO=owner/sandbox. Не подключать к рабочей ветке проекта.

Поддерживается один воспроизводимый дефект. В main должен существовать файл demo/average.py ровно с таким содержимым и завершающим LF

```python
def average(prices):
    return sum(prices) / len(prices)
```

Владелец открывает Issue с заголовком `[autofix] average([]) must return 0`. Сценарий перечитывает Issue через API, сверяет автора, проверяет содержимое файла, создаёт отдельную ветку, коммит и PR. Модель рецензирует пару версий. После публикации рецензии только точное APPROVE и совпадение SHA допускают запрос merge с привязкой к SHA. При отказе PR остаётся открытым. A real merge was verified in the isolated private lab in execution 20. Произвольные баг-репорты не поддерживаются.

## Live integration results

See the [English report](../../HOMEWORK_7_8.md), [loopback test instructions](local/README.md), [execution data](evidence/executions.json) and [weekly HTML](evidence/weekly.html). The course templates require credentials before activation. In a fork where CONTRIBUTING.md is outside main, update the welcome link to point to its published branch.
