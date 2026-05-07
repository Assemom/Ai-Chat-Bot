# AI Chatbot (Vanilla JS)

A fast, lightweight, single-page chatbot interacting with the OpenAI API. Built exclusively using **HTML, CSS, and vanilla JavaScript**.

## Features

- **Text Chat:** Converse with the main model (`gpt-4o-mini`).
- **Vision & Text Analysis:** Upload images or `.txt` files to include in your prompt.
- **Image Generation:** Toggle to image mode and generate images using `gpt-image-1-mini`.
- **Voice Output (TTS):** Play assistant messages aloud via `tts-1`.
- **Chat History:** Create, rename, delete, and seamlessly switch between conversations saved safely to your local browser storage.
- **Customizable Models:** Easily pick the models you want to use from the settings.

## Setup Instructions

1. **Obtain an API Key:** Get an API key from [OpenAI](https://platform.openai.com/api-keys).
2. **Launch the App:** Open `index.html` directly in your browser. (Alternatively, use a highly basic static server like `npx http-server` or VS Code Live Server).
3. **Configure Settings:** 
   - Click the "⚙️ Settings" button in the bottom left sidebar.
   - Paste your OpenAI API Key into the input field.
   - Configure the required models (Dropdown lists come pre-populated with optimal defaults like `gpt-4o-mini`).
   - Click "Save".

## A Note on Security

**Warning:** This application stores your OpenAI API key in the browser's `localStorage`. This is perfectly fine for personal, local use on your own machine. However, **do not** host this application publicly or enter your real API key on a public/untrusted device, as anyone with access to the browser tools could retrieve it.

## Limitations

- Vanilla JS natively cannot read full PDF structures easily without an external library (like `pdf.js`). If a PDF is uploaded, the app will acknowledge the file upload but parsing text via purely native APIs is limited.
