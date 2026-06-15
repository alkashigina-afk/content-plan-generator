---
name: dev-guide
description: Рабочий skill для репозитория Content Plan Generator. Помогает Claude Code понимать структуру проекта, запускать локально, вносить изменения в интерфейс, обновлять README и готовить проект к публикации.
---

# Dev Guide — Content Plan Generator

Ты работаешь внутри репозитория **Content Plan Generator** — Node.js MVP, который генерирует контент-планы через Claude API и отображает результат в браузере с стримингом.

---

## Структура репозитория

```
content-plan-generator/
│
├── src/
│   ├── server/
│   │   ├── index.js        ← Express сервер, роуты, SSE стриминг
│   │   ├── generator.js    ← вызов Claude API (stream)
│   │   └── prompt.js       ← шаблон промпта, функция buildPrompt()
│   └── public/
│       ├── index.html      ← разметка: nav, hero, form, result-panel
│       ├── style.css       ← все стили, CSS-переменные в :root
│       └── app.js          ← fetch, SSE-клиент, mdToHtml(), copy, download
│
├── data/
│   ├── input-example.json  ← пример входных данных для тестирования
│   └── output-example.md   ← пример результата
│
├── docs/
│   ├── how-it-works.md     ← архитектура потока данных
│   └── demo-scenarios.md   ← 3 сценария для демонстрации MVP
│
├── skills/
│   ├── content-plan.md     ← skill для генерации контент-планов
│   └── dev-guide.md        ← этот файл
│
├── screenshots/            ← скриншоты для README (добавить после запуска)
├── output/                 ← сгенерированные .md планы (в .gitignore)
│
├── .env                    ← ANTHROPIC_API_KEY (не коммитить)
├── .env.example            ← шаблон переменных окружения
├── .gitignore
├── package.json
└── README.md
```

---

## Запуск локально

```bash
# 1. Установить зависимости
npm install

# 2. Создать .env и добавить ключ
cp .env.example .env
# ANTHROPIC_API_KEY=sk-ant-...

# 3. Запустить dev-сервер
npm run dev

# Открыть в браузере
open http://localhost:3000
```

**Зависимости:**
- `express` — HTTP сервер
- `@anthropic-ai/sdk` — Claude API
- `dotenv` — переменные окружения
- `nodemon` — hot reload в dev-режиме

**Проверить что сервер запустился:**
```bash
curl http://localhost:3000
```

---

## Основные файлы — что где менять

### Промпт и логика генерации
**Файл:** `src/server/prompt.js`
- Функция `buildPrompt({ niche, audience, product, goal, period })`
- Изменить структуру вывода → менять шаблон здесь
- Добавить новый параметр → добавить в деструктуризацию и в тело промпта

### Вызов Claude API
**Файл:** `src/server/generator.js`
- Модель: `claude-sonnet-4-6` — менять здесь
- `max_tokens: 4096` — увеличить для плана на месяц если нужно
- Стриминг через `client.messages.stream()`

### Серверная логика
**Файл:** `src/server/index.js`
- Роут `/api/generate` — принимает POST, возвращает SSE
- Сохранение файла в `output/` — логика имени файла здесь
- Добавить новый роут → добавить `app.get/post()` до `app.listen()`

### Интерфейс — разметка
**Файл:** `src/public/index.html`
- Форма: `#gen-form`, поля `#niche`, `#audience`, `#product`, `#goal`, `#period`
- Результат: `#result-panel`, `#result-body`, `#result-meta`
- Кнопки: `#btn-generate`, `#btn-copy`, `#btn-download`

### Интерфейс — стили
**Файл:** `src/public/style.css`
- CSS-переменные в `:root` — цвета, радиусы, тени
- `--navy: #1B2B4B` — основной цвет
- `--amber: #F5A623` — акцентный цвет
- Адаптив: breakpoints `900px` и `600px` в конце файла

### Интерфейс — логика
**Файл:** `src/public/app.js`
- `mdToHtml()` — простой Markdown → HTML парсер
- SSE-клиент: `reader.read()` в цикле, парсинг `data:` строк
- Copy: `navigator.clipboard.writeText()`
- Download: `Blob` + `URL.createObjectURL()`

---

## Проверка ошибок

### Сервер не запускается
```bash
# Проверить порт
lsof -i :3000

# Проверить .env
cat .env | grep ANTHROPIC

# Запустить с логами
DEBUG=* npm run dev
```

### Claude API возвращает ошибку
- `401` — неверный ключ в `.env`
- `429` — превышен rate limit, подождать 60 секунд
- `500` — проверить `src/server/generator.js`, залогировать `err`

### Пустой результат в браузере
- Открыть DevTools → Network → найти `/api/generate`
- Проверить что приходит в `EventStream`
- Проверить `mdToHtml()` в `app.js` — возможна проблема с regex

### Файл не сохраняется в output/
```bash
# Создать папку вручную если нет
mkdir -p output

# Проверить права
ls -la output/
```

---

## Изменения в интерфейсе

### Добавить новое поле в форму
1. `index.html` — добавить `<div class="field">` с `<input>`
2. `app.js` — добавить поле в объект `data`
3. `src/server/index.js` — добавить в деструктуризацию `req.body`
4. `src/server/prompt.js` — добавить в `buildPrompt()` и в текст промпта

### Изменить цветовую схему
Все цвета — в `:root` в `style.css`. Достаточно поменять значения переменных.

### Изменить модель Claude
В `src/server/generator.js` строка:
```js
model: 'claude-sonnet-4-6',
```

---

## Обновление README

**Файл:** `README.md`

Что обновлять после изменений:
- Добавить скриншоты → положить в `screenshots/` и вставить в секцию Screenshots
- Изменить стек → секция «Стек»
- Добавить новую функцию → таблица «Ключевые возможности MVP»
- Добавить шаг в установку → секция «Быстрый старт»

---

## Подготовка к публикации

### Перед коммитом
```bash
# Убедиться что .env не попадёт в репозиторий
cat .gitignore | grep .env

# Проверить что output/ в .gitignore
cat .gitignore | grep output

# Убрать console.log из продакшн-кода
grep -r "console.log" src/
```

### Чеклист перед публикацией на GitHub
- [ ] `.env` добавлен в `.gitignore` и не закоммичен
- [ ] `.env.example` заполнен корректно (без реального ключа)
- [ ] `README.md` обновлён: скриншоты, ссылка на профиль
- [ ] `output/` в `.gitignore`
- [ ] `node_modules/` в `.gitignore`
- [ ] Проект запускается с чистого клона (`npm install && npm run dev`)
- [ ] Нет захардкоженных путей или ключей в коде

### Деплой (варианты)
- **Railway** — подключить GitHub репо, добавить `ANTHROPIC_API_KEY` в переменные окружения
- **Render** — аналогично, бесплатный план поддерживает Node.js
- **Fly.io** — требует `Dockerfile`, но гибче

---

## Тестирование перед демо

```bash
# 1. Запустить сервер
npm run dev

# 2. Открыть браузер
open http://localhost:3000

# 3. Запустить сценарий 1 (EdTech)
# Ниша: онлайн-образование для детей
# Аудитория: родители детей 8–14 лет
# Продукт: онлайн-курс по математике
# Цель: привлечь на бесплатную диагностику
# Период: неделя

# 4. Проверить
# - Стриминг работает (план появляется посимвольно)
# - Таблица рубрик рендерится корректно
# - Кнопка «Скачать .md» скачивает файл
# - Кнопка «Копировать» копирует Markdown
```

Подробные сценарии: `docs/demo-scenarios.md`
