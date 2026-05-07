const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const OPENAI_IMAGE_URL = 'https://api.openai.com/v1/images/generations';
const OPENAI_TTS_URL = 'https://api.openai.com/v1/audio/speech';

// App State
let chats = JSON.parse(localStorage.getItem('chats')) || [];
let currentChatId = null;
let isImageMode = false;
let uploadedFile = null;
let fileContent = null;
let fileType = null;

// Settings
const defaultSettings = {
    apiKey: '',
    models: {
        chat: 'gpt-4o-mini',
        vision: 'gpt-4o-mini',
        tts: 'tts-1',
        stt: 'whisper-1',
        image: 'gpt-image-1-mini',
        embeddings: 'text-embedding-3-small'
    }
};

let settings = JSON.parse(localStorage.getItem('settings')) || defaultSettings;

// DOM Elements
const elements = {
    chatList: document.getElementById('chat-list'),
    newChatBtn: document.getElementById('new-chat-btn'),
    chatMessages: document.getElementById('chat-messages'),
    messageInput: document.getElementById('message-input'),
    sendBtn: document.getElementById('send-btn'),
    settingsBtn: document.getElementById('settings-btn'),
    settingsModal: document.getElementById('settings-modal'),
    closeSettingsBtn: document.getElementById('close-settings-btn'),
    saveSettingsBtn: document.getElementById('save-settings-btn'),
    apiKeyInput: document.getElementById('api-key'),
    toggleApiKeyBtn: document.getElementById('toggle-api-key'),
    currentChatTitle: document.getElementById('current-chat-title'),
    fileInput: document.getElementById('file-upload'),
    uploadBtn: document.getElementById('upload-btn'),
    uploadPreview: document.getElementById('upload-preview'),
    uploadFilename: document.getElementById('upload-filename'),
    clearUploadBtn: document.getElementById('clear-upload-btn'),
    imageGenModeBtn: document.getElementById('image-gen-mode-btn'),
    currentModeIndicator: document.getElementById('current-mode-indicator'),
    mobileMenuBtn: document.getElementById('mobile-menu-btn'),
    sidebar: document.querySelector('.sidebar')
};

// Initialize
function init() {
    loadSettingsIntoUI();
    renderChatList();
    if (chats.length > 0) {
        selectChat(chats[0].id);
    } else {
        createNewChat();
    }
    setupEventListeners();
}

// Event Listeners
function setupEventListeners() {
    elements.newChatBtn.addEventListener('click', createNewChat);
    elements.sendBtn.addEventListener('click', handleSend);
    elements.messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });

    // Settings
    elements.settingsBtn.addEventListener('click', () => elements.settingsModal.classList.remove('hidden'));
    elements.closeSettingsBtn.addEventListener('click', () => elements.settingsModal.classList.add('hidden'));
    elements.saveSettingsBtn.addEventListener('click', saveSettings);
    elements.toggleApiKeyBtn.addEventListener('click', () => {
        const type = elements.apiKeyInput.type === 'password' ? 'text' : 'password';
        elements.apiKeyInput.type = type;
    });

    // File Upload
    elements.uploadBtn.addEventListener('click', () => elements.fileInput.click());
    elements.fileInput.addEventListener('change', handleFileUpload);
    elements.clearUploadBtn.addEventListener('click', clearUpload);

    // Image Gen Mode
    elements.imageGenModeBtn.addEventListener('click', toggleImageMode);

    // Mobile menu
    elements.mobileMenuBtn.addEventListener('click', () => {
        elements.sidebar.classList.toggle('open');
    });
}

// Settings Logic
function loadSettingsIntoUI() {
    elements.apiKeyInput.value = settings.apiKey;
    for (const key in settings.models) {
        const select = document.getElementById(`model-${key}`);
        if (select) select.value = settings.models[key];
    }
}

function saveSettings() {
    settings.apiKey = elements.apiKeyInput.value.trim();
    for (const key in settings.models) {
        const select = document.getElementById(`model-${key}`);
        if (select) settings.models[key] = select.value;
    }
    localStorage.setItem('settings', JSON.stringify(settings));
    elements.settingsModal.classList.add('hidden');
    addSystemMessage('Settings saved.');
}

// Chat Management
function createNewChat() {
    const newChat = {
        id: Date.now().toString(),
        title: 'New Chat',
        created: new Date().toISOString(),
        messages: []
    };
    chats.unshift(newChat);
    saveChats();
    renderChatList();
    selectChat(newChat.id);
    if (window.innerWidth <= 768) elements.sidebar.classList.remove('open');
}

function selectChat(id) {
    currentChatId = id;
    renderChatList();
    renderMessages();
    const chat = chats.find(c => c.id === id);
    elements.currentChatTitle.textContent = chat ? chat.title : 'Chat';
    clearUpload();
}

function saveChats() {
    localStorage.setItem('chats', JSON.stringify(chats));
}

function deleteChat(id) {
    chats = chats.filter(c => c.id !== id);
    saveChats();
    if (chats.length === 0) createNewChat();
    else selectChat(chats[0].id);
}

function renameChat(id) {
    const chat = chats.find(c => c.id === id);
    if (!chat) return;
    const newTitle = prompt('Enter new chat name:', chat.title);
    if (newTitle !== null && newTitle.trim() !== '') {
        chat.title = newTitle.trim();
        saveChats();
        renderChatList();
        if (currentChatId === id) elements.currentChatTitle.textContent = chat.title;
    }
}

// UI Rendering
function renderChatList() {
    elements.chatList.innerHTML = '';
    chats.forEach(chat => {
        const li = document.createElement('li');
        if (chat.id === currentChatId) li.classList.add('active');

        const titleSpan = document.createElement('span');
        titleSpan.textContent = chat.title;
        titleSpan.style.flex = 1;
        titleSpan.style.overflow = 'hidden';
        titleSpan.style.textOverflow = 'ellipsis';
        titleSpan.style.whiteSpace = 'nowrap';
        titleSpan.onclick = () => selectChat(chat.id);

        const actions = document.createElement('div');
        actions.className = 'chat-actions';

        const renBtn = document.createElement('button');
        renBtn.textContent = '✏️';
        renBtn.onclick = (e) => { e.stopPropagation(); renameChat(chat.id); };

        const delBtn = document.createElement('button');
        delBtn.textContent = '🗑️';
        delBtn.onclick = (e) => { e.stopPropagation(); deleteChat(chat.id); };

        actions.appendChild(renBtn);
        actions.appendChild(delBtn);

        li.appendChild(titleSpan);
        li.appendChild(actions);
        elements.chatList.appendChild(li);
    });
}

function renderMessages() {
    elements.chatMessages.innerHTML = '';
    const chat = chats.find(c => c.id === currentChatId);
    if (!chat || chat.messages.length === 0) {
        addSystemMessage('No messages yet. Send a message to start.');
        return;
    }
    chat.messages.forEach(msg => {
        appendMessageToUI(msg);
    });
    scrollToBottom();
}

function appendMessageToUI(msg) {
    const wrapper = document.createElement('div');
    wrapper.className = `message ${msg.role}`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';

    // Auto-linkify or format output simply
    contentDiv.textContent = msg.content || '';

    if (msg.imageUrl) {
        const img = document.createElement('img');
        img.src = msg.imageUrl;
        img.className = 'message-image';
        contentDiv.appendChild(img);

        if (msg.role === 'assistant') {
            const dl = document.createElement('a');
            dl.href = msg.imageUrl;
            dl.download = 'generated-image.jpg';
            dl.textContent = ' ⬇️ Download';
            dl.style.display = 'block';
            dl.style.marginTop = '10px';
            contentDiv.appendChild(dl);
        }
    }

    wrapper.appendChild(contentDiv);

    if (msg.role === 'assistant' && msg.content) {
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'message-actions';
        const playBtn = document.createElement('button');
        playBtn.className = 'icon-btn';
        playBtn.textContent = '🔊';
        playBtn.title = 'Play Audio';
        playBtn.onclick = () => playAudio(msg.content, playBtn);
        actionsDiv.appendChild(playBtn);
        wrapper.appendChild(actionsDiv);
    }

    elements.chatMessages.appendChild(wrapper);
}

function addSystemMessage(text) {
    const wrapper = document.createElement('div');
    wrapper.className = 'message system';
    const content = document.createElement('div');
    content.className = 'message-content';
    content.textContent = text;
    wrapper.appendChild(content);
    elements.chatMessages.appendChild(wrapper);
    scrollToBottom();
}

function scrollToBottom() {
    elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

// File Handling
function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    uploadedFile = file;
    elements.uploadFilename.textContent = file.name;
    elements.uploadPreview.classList.remove('hidden');

    if (file.type.startsWith('image/')) {
        fileType = 'image';
        const reader = new FileReader();
        reader.onload = (re) => { fileContent = re.target.result; };
        reader.readAsDataURL(file);
    } else if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
        fileType = 'text';
        const reader = new FileReader();
        reader.onload = (re) => { fileContent = re.target.result; };
        reader.readAsText(file);
    } else if (file.type === 'application/pdf') {
        fileType = 'pdf';
        // Fallback for PDF since vanilla JS can't parse it easily without pdf.js
        fileContent = `[User uploaded a PDF named ${file.name}, but vanilla JS cannot parse its contents directly here. Please acknowledge.]`;
        addSystemMessage(`Note: PDF content parsing is fully limited in this vanilla JS setup.`);
    } else {
        alert('Unsupported file type');
        clearUpload();
    }
}

function clearUpload() {
    uploadedFile = null;
    fileContent = null;
    fileType = null;
    elements.fileInput.value = '';
    elements.uploadPreview.classList.add('hidden');
}

function toggleImageMode() {
    isImageMode = !isImageMode;
    elements.currentModeIndicator.textContent = isImageMode ? 'Mode: Image Generation' : 'Mode: Text Chat';
    elements.imageGenModeBtn.style.color = isImageMode ? 'var(--primary-color)' : 'var(--text-light)';
}

// API Interactions
async function handleSend() {
    const text = elements.messageInput.value.trim();
    if (!text && !fileContent) return;
    if (!settings.apiKey) {
        addSystemMessage('Please set your OpenAI API key in Settings.');
        elements.settingsModal.classList.remove('hidden');
        return;
    }

    elements.messageInput.value = '';

    const chat = chats.find(c => c.id === currentChatId);

    // Auto title naming
    if (chat.messages.length === 0 && text) {
        chat.title = text.slice(0, 30) + (text.length > 30 ? '...' : '');
        renderChatList();
    }

    // Prepare User Message
    const userMsg = { role: 'user', content: text };

    let apiMessages = chat.messages.map(m => ({ role: m.role, content: m.content })).filter(m => m.content);

    if (isImageMode) {
        userMsg.role = 'user';
        userMsg.content = `[Image Generation Request: ${text}]`;
        chat.messages.push(userMsg);
        appendMessageToUI(userMsg);
        saveChats();
        await generateImage(text);
        return;
    }

    // File attached logic
    if (fileType === 'image' && fileContent) {
        userMsg.imageUrl = fileContent; // For UI
        chat.messages.push(userMsg);
        appendMessageToUI(userMsg);

        apiMessages.push({
            role: 'user',
            content: [
                { type: "text", text: text || "What's in this image?" },
                { type: "image_url", image_url: { url: fileContent } }
            ]
        });
        clearUpload();
    } else if (fileType === 'text' || fileType === 'pdf') {
        userMsg.content = `${text}\n\n[File Content Attached: ${uploadedFile.name}]\n${fileContent}`;
        chat.messages.push(userMsg);
        appendMessageToUI(userMsg);
        apiMessages.push({ role: 'user', content: userMsg.content });
        clearUpload();
    } else {
        chat.messages.push(userMsg);
        appendMessageToUI(userMsg);
        apiMessages.push({ role: 'user', content: text });
    }

    saveChats();

    // Loading indicator
    const loadingId = Date.now();
    appendMessageToUI({ role: 'assistant', content: '...', id: loadingId });

    try {
        const response = await fetch(OPENAI_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${settings.apiKey}`
            },
            body: JSON.stringify({
                model: (userMsg.imageUrl) ? settings.models.vision : settings.models.chat,
                messages: apiMessages
            })
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error?.message || 'API Error');
        }

        const data = await response.json();
        const reply = data.choices[0].message.content;

        // Remove loading
        elements.chatMessages.lastChild.remove();

        const astMsg = { role: 'assistant', content: reply };
        chat.messages.push(astMsg);
        saveChats();
        appendMessageToUI(astMsg);

    } catch (e) {
        elements.chatMessages.lastChild.remove();
        addSystemMessage(`Error: ${e.message}`);
    }
}

async function generateImage(promptText) {
    const loadingId = Date.now();
    appendMessageToUI({ role: 'assistant', content: 'Generating image...' });

    try {
        const response = await fetch(OPENAI_IMAGE_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${settings.apiKey}`
            },
            body: JSON.stringify({
                model: settings.models.image,
                prompt: promptText,
                n: 1,
                size: "1024x1024"
            })
        });

        if (!response.ok) throw new Error('Image generation failed.');

        const data = await response.json();
        const imageUrl = data.data[0].url;

        elements.chatMessages.lastChild.remove();

        const chat = chats.find(c => c.id === currentChatId);
        const astMsg = { role: 'assistant', content: '', imageUrl: imageUrl };
        chat.messages.push(astMsg);
        saveChats();
        appendMessageToUI(astMsg);

    } catch (e) {
        elements.chatMessages.lastChild.remove();
        addSystemMessage(`Error: ${e.message}`);
    }
}

// Text to Speech
async function playAudio(text, btnElement) {
    const originalText = btnElement.textContent;
    btnElement.textContent = '⏳';
    try {
        const response = await fetch(OPENAI_TTS_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${settings.apiKey}`
            },
            body: JSON.stringify({
                model: settings.models.tts,
                input: text,
                voice: "alloy"
            })
        });

        if (!response.ok) throw new Error('Failed to generate audio');

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);

        btnElement.textContent = '⏸️';
        audio.play();

        audio.onended = () => {
            btnElement.textContent = originalText;
        };
    } catch (e) {
        addSystemMessage(`Audio Error: ${e.message}`);
        btnElement.textContent = originalText;
    }
}

// Start
init();