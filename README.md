# txt2vcf

[![test](https://github.com/Navruzbek05/txt2vcf/actions/workflows/test.yml/badge.svg)](https://github.com/Navruzbek05/txt2vcf/actions/workflows/test.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Turn a plain-text list of contacts into a `.vcf` (vCard) file you can import into your phone's address book — entirely in your browser. No server, no account, no build step, no data ever leaves your machine.

Paste lines like:

```
Ivan Petrov, +1 415 555 0132
Anna Lee, 4155550199, anna@mail.com
+1 415 555 0177 John Smith
```

...and get a ready-to-import `.vcf` file with an editable preview step in between.

## Features

- **Runs 100% locally** — open the HTML file, nothing is uploaded anywhere.
- **English / Russian UI** — a language switcher in the top-right corner; auto-detects your browser language on first visit and remembers your choice.
- **Any field order** — name, phone(s), email can appear in any order on a line.
- **Flexible separators** — comma, semicolon, or just spaces all work.
- **Up to 2 phone numbers per line** — e.g. `Ivanov Petr 901234567 902345678`.
- **Editable preview table** — fix any field or delete a row before exporting.
- **Configurable country code** — optionally auto-prefix bare national numbers (e.g. 9-digit local numbers → `+998...`); off by default, remembered locally between visits.
- **Unusual-length warnings** — numbers that don't look like a valid length are highlighted for a manual check.

## Quick start — for everyone (no terminal needed)

1. Click the green **`<> Code`** button at the top of this repo → **Download ZIP**.
2. Extract the ZIP anywhere on your computer.
3. Double-click **`index.html`**. It opens in your default browser and is ready to use.

That's it — no installation, no dependencies, nothing to run.

## Quick start — advanced

```bash
git clone https://github.com/Navruzbek05/txt2vcf.git
cd txt2vcf
```

Open `index.html` directly, or serve it locally (needed if your browser blocks `file://` script loading):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Run the test suite (Node.js ≥ 18, no dependencies):

```bash
npm test
```

## How it works

Each line of input is treated as one contact:

- An **email** is matched anywhere in the line and pulled out first.
- If the line contains **commas or semicolons**, each token is classified as either a phone number (digits/spaces/dashes only, 7–15 digits) or part of the name.
- Without separators, the tool looks for the first run of digits (≥ 7 digits) — everything else becomes the name. `+1 415 555 0132 John Smith` → one phone + a name; `Ivanov Petr 901234567 902345678` → a name + two phones, split by a length heuristic.
- If **"add country code"** is enabled and a code + expected national length are set, bare numbers matching that length get the code prepended (e.g. `901234567` + code `998`, length `9` → `+998901234567`). Leave the code field empty to disable this and keep numbers as-is.
- Numbers whose digit count isn't 9, 12, or 13 are flagged in the preview table so you can double-check them by hand.

All of this logic lives in [`parser.js`](parser.js), independent of the page/UI, and is covered by [`test/parser.test.js`](test/parser.test.js).

## Importing the result

**iOS / iPhone** — send the `.vcf` to your phone (AirDrop, Telegram "Saved Messages", iCloud Drive), open it, tap **Add All Contacts**.

**Android** — transfer the `.vcf` to your phone, open it with the **Contacts** app, confirm the import and pick an account to save to.

## Contributing

Issues and pull requests are welcome. Run `npm test` before submitting — CI runs the same suite on every push and PR.

## License

[MIT](LICENSE)

---

## Русский

Инструмент превращает текстовый список контактов в файл `.vcf` для импорта в Контакты — полностью в браузере, без сервера и без интернета.

**Для всех (без терминала):** зелёная кнопка **`<> Code`** → **Download ZIP** → распаковать → дважды кликнуть `index.html`.

**Для продвинутых:**

```bash
git clone https://github.com/Navruzbek05/txt2vcf.git
cd txt2vcf
python3 -m http.server 8000   # затем открыть http://localhost:8000
npm test                       # прогнать тесты парсера
```

Каждая строка — один контакт, поля (ФИО/телефон/email) в любом порядке, через запятую/точку с запятой или просто пробелом; поддерживаются 2 телефона на строку. Код страны для коротких номеров — настраивается в интерфейсе (по умолчанию выключен, ничего не добавляется без явной настройки). Результат можно отредактировать прямо в таблице перед сборкой `.vcf`.
