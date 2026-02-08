// Constants
const STORAGE_KEY_USER = 'user';
const STORAGE_KEY_MESSAGES = 'messages';
const STORAGE_KEY_THEME = 'theme';
const STORAGE_KEY_GROUPS = 'groups';
const STORAGE_KEY_PERSONAL_CHATS = 'personal_chats';
const STORAGE_KEY_USERS = 'users'; // Registry of all users
const STORAGE_KEY_TYPING = 'typing';
const AVATAR_COLORS = [
  'bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-green-500', 
  'bg-emerald-500', 'bg-teal-500', 'bg-cyan-500', 'bg-blue-500', 
  'bg-indigo-500', 'bg-violet-500', 'bg-purple-500', 'bg-fuchsia-500', 'bg-pink-500', 'bg-rose-500'
];

const THEMES = {
  light: { name: 'Light', bg: '#ffffff', header: '#008069', text: '#000000' },
  dark: { name: 'Dark', bg: '#1f2937', header: '#005a47', text: '#ffffff' },
  blue: { name: 'Blue', bg: '#e0f2fe', header: '#0369a1', text: '#001f3f' },
  purple: { name: 'Purple', bg: '#f3e8ff', header: '#7c3aed', text: '#3f0f5c' }
};

// State
let currentUser = null;
let messages = {};
let groups = [];
let selectedColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
let selectedProfilePhoto = null;
let currentTheme = 'light';
let chatType = 'personal'; // 'personal' or 'group'
let currentChatId = null; // ID of selected personal chat or group
let isGroupSelectionMode = false; // Track if user is selecting people for a group
let selectedUsersForGroup = new Set(); // Store selected user IDs
let userOnlineStatus = {}; // Track online status
let readMessages = {}; // Track read status: { chatId: [messageIds] }
// Basic emoji set for picker
const EMOJIS = ['😀','😃','😂','😊','😍','😎','😁','😉','🤔','😅','😭','😡','👍','🙏','🎉','🔥','❤️','😴','🤖','🙌','🤝','😇','😜','🤩','🤗','😬','😐','😶','😏','😌'];

// DOM Elements
const loginScreen = document.getElementById('login-screen');
const chatScreen = document.getElementById('chat-screen');
const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username-input');
const profilePhotoInput = document.getElementById('profile-photo-input');
const profilePreview = document.getElementById('profile-preview');
const colorContainer = document.getElementById('color-container');
const chatHeaderAvatar = document.getElementById('chat-header-avatar');
const chatHeaderName = document.getElementById('chat-header-name');
const typingIndicator = document.getElementById('typing-indicator');
const chatContainer = document.getElementById('chat-container');
const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');
const logoutBtn = document.getElementById('logout-btn');
const clearBtn = document.getElementById('clear-btn');
const shareBtn = document.getElementById('share-btn');
const menuBtn = document.getElementById('menu-btn');
const menuDropdown = document.getElementById('menu-dropdown');
const attachBtn = document.getElementById('attach-btn');
const fileInput = document.getElementById('file-input');
const emojiBtn = document.getElementById('emoji-btn');
const emojiPicker = document.getElementById('emoji-picker');
const themeBtn = document.getElementById('theme-btn');
const personalTab = document.getElementById('personal-tab');
const groupTab = document.getElementById('group-tab');
const personalList = document.getElementById('personal-list');
const groupList = document.getElementById('group-list');
const createGroupBtn = document.getElementById('create-group-btn');
const createGroupBtnContainer = document.getElementById('create-group-btn-container');
const groupModal = document.getElementById('group-modal');
const groupNameInput = document.getElementById('group-name-input');
const createGroupConfirmBtn = document.getElementById('create-group-confirm-btn');
const cancelGroupBtn = document.getElementById('cancel-group-btn');
const chatHeaderTitle = document.getElementById('chat-header-title');
const userModal = document.getElementById('user-modal');
const userListModal = document.getElementById('user-list-modal');
const cancelUserBtn = document.getElementById('cancel-user-btn');
const groupCreationContainer = document.getElementById('group-creation-container');
const createGroupFromSelectionBtn = document.getElementById('create-group-from-selection-btn');
const cancelSelectionBtn = document.getElementById('cancel-selection-btn');
const selectForGroupBtn = document.getElementById('select-for-group-btn');
let selectedFile = null;

// Initialization
function init() {
  renderColorOptions();
  loadUser();
  loadTheme();
  
  if (currentUser) {
    showChat();
  } else {
    showLogin();
  }

  // Event Listeners
  loginForm.addEventListener('submit', handleLogin);
  profilePhotoInput.addEventListener('change', handleProfilePhotoSelect);
  messageForm.addEventListener('submit', handleSendMessage);
  messageInput.addEventListener('input', autoResizeMessageInput);
  messageInput.addEventListener('keydown', handleMessageInputKeydown);
  messageInput.addEventListener('input', () => {
    autoResizeMessageInput();
    broadcastTyping();
  });
  attachBtn.addEventListener('click', handleAttachClick);
  fileInput.addEventListener('change', handleFileSelect);
  if (emojiBtn && emojiPicker) {
    emojiBtn.addEventListener('click', toggleEmojiPicker);
    populateEmojiPicker();
    document.addEventListener('click', (ev) => {
      if (!emojiPicker.contains(ev.target) && !emojiBtn.contains(ev.target)) {
        emojiPicker.classList.add('hidden');
      }
    });
  }
  
  logoutBtn.addEventListener('click', handleLogout);
  clearBtn.addEventListener('click', handleClearChat);
  shareBtn.addEventListener('click', handleShareApp);
  menuBtn.addEventListener('click', toggleMenu);
  themeBtn.addEventListener('click', showThemeSelector);
  personalTab.addEventListener('click', switchToChatType);
  groupTab.addEventListener('click', switchToChatType);
  createGroupBtn.addEventListener('click', toggleGroupSelectionMode);
  cancelGroupBtn.addEventListener('click', () => groupModal.classList.add('hidden'));
  createGroupConfirmBtn.addEventListener('click', handleCreateGroupWithName);
  createGroupFromSelectionBtn.addEventListener('click', handleCreateGroupFromSelection);
  cancelSelectionBtn.addEventListener('click', toggleGroupSelectionMode);
  selectForGroupBtn.addEventListener('click', toggleGroupSelectionMode);

  // Close menu when clicking outside
  document.addEventListener('click', (e) => {
    if (!menuBtn.contains(e.target) && !menuDropdown.contains(e.target)) {
      menuDropdown.classList.add('hidden');
    }
  });

  // Update user online status every 30 seconds
  if (currentUser) {
    setInterval(() => {
      registerUser(currentUser);
    }, 30000);
  }
  
  // Check typing status periodically
  setInterval(checkTypingStatus, 1000);

  // Storage Event for Cross-Tab Sync
  window.addEventListener('storage', (e) => {
    console.log('Storage event received:', e.key);
    if (e.key === STORAGE_KEY_MESSAGES) {
      loadMessages();
      if (currentChatId) {
        renderMessages();
      }
      renderChatList();
    } else if (e.key === STORAGE_KEY_USERS) {
      loadUsers(); // Ensure users are reloaded
      renderChatList();
    } else if (e.key === STORAGE_KEY_GROUPS) {
      loadGroups();
      renderChatList();
    } else if (e.key === STORAGE_KEY_USER && e.newValue) {
      // Another user logged in
      renderChatList();
    } else if (e.key === STORAGE_KEY_TYPING) {
      checkTypingStatus();
    }
  });
}

// User Management
function loadUser() {
  const stored = localStorage.getItem(STORAGE_KEY_USER);
  if (stored) {
    try {
      currentUser = JSON.parse(stored);
      selectedProfilePhoto = currentUser.profilePhoto || null;
    } catch (e) {
      console.error('Failed to parse user', e);
    }
  }
}

function handleProfilePhotoSelect(e) {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (event) => {
      selectedProfilePhoto = event.target.result;
      profilePreview.src = selectedProfilePhoto;
      profilePreview.style.display = 'block';
    };
    reader.readAsDataURL(file);
  }
}

function saveUser(user) {
  localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
  currentUser = user;
  
  // Register user in user registry
  registerUser(user);
}

function handleLogin(e) {
  e.preventDefault();
  const name = usernameInput.value.trim();
  if (!name) return;

  const user = {
    id: crypto.randomUUID(),
    name: name,
    avatar: name.charAt(0).toUpperCase(),
    color: selectedColor,
    profilePhoto: selectedProfilePhoto || null
  };

  saveUser(user);
  showChat();
}

function handleLogout() {
  localStorage.removeItem(STORAGE_KEY_USER);
  currentUser = null;
  showLogin();
  menuDropdown.classList.add('hidden');
}

// UI Switching
function showLogin() {
  loginScreen.classList.remove('hidden');
  chatScreen.classList.add('hidden');
  usernameInput.value = '';
}

function showChat() {
  loginScreen.classList.add('hidden');
  chatScreen.classList.remove('hidden');
  
  // Setup Header
  if (currentUser.profilePhoto) {
    const img = document.createElement('img');
    img.src = currentUser.profilePhoto;
    img.style.width = '40px';
    img.style.height = '40px';
    img.style.borderRadius = '50%';
    img.style.objectFit = 'cover';
    chatHeaderAvatar.innerHTML = '';
    chatHeaderAvatar.appendChild(img);
  } else {
    chatHeaderAvatar.textContent = currentUser.avatar;
    chatHeaderAvatar.className = `avatar ${currentUser.color}`;
  }
  chatHeaderName.textContent = `${currentUser.name} (You)`;

  loadMessages();
  loadGroups();
  renderChatList();
}

// User Registry Management
function registerUser(user) {
  let users = {};
  const stored = localStorage.getItem(STORAGE_KEY_USERS);
  if (stored) {
    try {
      users = JSON.parse(stored);
    } catch (e) {
      users = {};
    }
  }
  
  users[user.id] = {
    id: user.id,
    name: user.name,
    avatar: user.avatar,
    color: user.color,
    profilePhoto: user.profilePhoto || null,
    lastOnline: Date.now()
  };
  
  localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
}

function loadUsers() {
  const stored = localStorage.getItem(STORAGE_KEY_USERS);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      return {};
    }
  }
  return {};
}

// Message Management
function loadMessages() {
  const stored = localStorage.getItem(STORAGE_KEY_MESSAGES);
  if (stored) {
    try {
      messages = JSON.parse(stored);
    } catch (e) {
      messages = {};
    }
  } else {
    messages = {};
  }
}

function loadGroups() {
  const stored = localStorage.getItem(STORAGE_KEY_GROUPS);
  if (stored) {
    try {
      groups = JSON.parse(stored);
    } catch (e) {
      groups = [];
    }
  } else {
    groups = [];
  }
}

function handleAttachClick() {
  fileInput.click();
}

function handleFileSelect(e) {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (event) => {
      selectedFile = {
        name: file.name,
        type: file.type,
        size: file.size,
        data: event.target.result
      };
      messageInput.placeholder = `📎 ${file.name}`;
    };
    reader.readAsDataURL(file);
  }
  fileInput.value = '';
}

function autoResizeMessageInput() {
  messageInput.style.height = 'auto';
  messageInput.style.height = messageInput.scrollHeight + 'px';
}

function handleMessageInputKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    // Trigger the submit event on the form
    messageForm.dispatchEvent(new Event('submit', { cancelable: true }));
  }
}

function handleSendMessage(e) {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text && !selectedFile) return;

  if (!currentChatId) {
    alert('Please select a chat first');
    return;
  }

  // Initialize chat messages if not exists
  if (!messages[currentChatId]) {
    messages[currentChatId] = [];
  }

  const newMessage = {
    id: crypto.randomUUID(),
    text: text,
    senderId: currentUser.id,
    senderName: currentUser.name,
    timestamp: Date.now(),
    file: selectedFile || null
  };

  messages[currentChatId].push(newMessage);
  localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
  
  messageInput.value = '';
  messageInput.placeholder = 'Type a message';
  clearTyping(); // Stop typing status immediately
  messageInput.style.height = '24px'; // Reset height
  selectedFile = null;
  
  // Update UI immediately in this tab
  renderMessages();
}

function handleClearChat() {
  if (!currentChatId) {
    alert('Please select a chat first');
    return;
  }
  
  if (confirm('Are you sure you want to clear this chat?')) {
    if (messages[currentChatId]) {
      messages[currentChatId] = [];
    }
    localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
    renderMessages();
    menuDropdown.classList.add('hidden');
  }
}

function handleShareApp() {
  const url = window.location.href;
  if (navigator.share) {
    navigator.share({
      title: 'Real-time Chat',
      text: 'Connect with me on this chat app!',
      url: url
    }).catch(console.error);
  } else {
    navigator.clipboard.writeText(url).then(() => alert('Link copied to clipboard!'));
  }
  menuDropdown.classList.add('hidden');
}

function broadcastTyping() {
  if (!currentChatId) return;
  
  const typingData = JSON.parse(localStorage.getItem(STORAGE_KEY_TYPING) || '{}');
  if (!typingData[currentChatId]) typingData[currentChatId] = {};
  
  typingData[currentChatId][currentUser.id] = Date.now();
  localStorage.setItem(STORAGE_KEY_TYPING, JSON.stringify(typingData));
}

function clearTyping() {
  if (!currentChatId) return;
  const typingData = JSON.parse(localStorage.getItem(STORAGE_KEY_TYPING) || '{}');
  if (typingData[currentChatId] && typingData[currentChatId][currentUser.id]) {
    delete typingData[currentChatId][currentUser.id];
    localStorage.setItem(STORAGE_KEY_TYPING, JSON.stringify(typingData));
  }
}

function checkTypingStatus() {
  if (!currentChatId) return;
  
  const typingData = JSON.parse(localStorage.getItem(STORAGE_KEY_TYPING) || '{}');
  const chatTyping = typingData[currentChatId];
  
  if (!chatTyping) {
    typingIndicator.classList.add('hidden');
    chatHeaderName.classList.remove('hidden');
    return;
  }
  
  let typers = [];
  const now = Date.now();
  const users = loadUsers();
  
  Object.entries(chatTyping).forEach(([userId, timestamp]) => {
    // Consider typing if updated within last 3 seconds
    if (userId !== currentUser.id && (now - timestamp) < 3000) {
      if (users[userId]) {
        typers.push(users[userId].name);
      }
    }
  });
  
  if (typers.length > 0) {
    typingIndicator.textContent = typers.length > 1 ? 'Several people are typing...' : `${typers[0]} is typing...`;
    typingIndicator.classList.remove('hidden');
    chatHeaderName.classList.add('hidden'); // Hide subtitle to avoid clutter
  } else {
    typingIndicator.classList.add('hidden');
    chatHeaderName.classList.remove('hidden');
  }
}

// Rendering
function renderColorOptions() {
  colorContainer.innerHTML = '';
  AVATAR_COLORS.forEach(color => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `color-btn ${color} ${selectedColor === color ? 'selected' : ''}`;
    btn.onclick = () => {
      selectedColor = color;
      // Update selection UI
      document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    };
    colorContainer.appendChild(btn);
  });
}

function renderMessages() {
  chatContainer.innerHTML = '';
  
  const chatMessages = messages[currentChatId] || [];
  const grouped = groupMessagesByDate(chatMessages);
  
  // Show welcome message if empty
  if (chatMessages.length === 0) {
    const infoDiv = document.createElement('div');
    infoDiv.className = 'date-separator';
    infoDiv.style.backgroundColor = '#fffbeb';
    infoDiv.style.color = '#92400e';
    infoDiv.textContent = 'Start a conversation!';
    chatContainer.appendChild(infoDiv);
  }

  Object.entries(grouped).forEach(([date, msgs]) => {
    // Date Separator
    const dateDiv = document.createElement('div');
    dateDiv.className = 'date-separator';
    dateDiv.textContent = date;
    chatContainer.appendChild(dateDiv);

    // Messages
    msgs.forEach((msg, index) => {
      const isOwn = msg.senderId === currentUser.id;
      const showName = index === 0 || msgs[index - 1].senderId !== msg.senderId;
      const isRead = readMessages[currentChatId] && readMessages[currentChatId].includes(msg.id);
      
      const row = document.createElement('div');
      row.className = `message-row ${isOwn ? 'outgoing' : 'incoming'}`;
      row.style.position = 'relative';
      
      const bubble = document.createElement('div');
      bubble.className = 'message-bubble';
      bubble.style.position = 'relative';
      
      if (!isOwn && showName) {
        const nameEl = document.createElement('div');
        nameEl.className = 'sender-name';
        nameEl.textContent = msg.senderName;
        bubble.appendChild(nameEl);
      }
      
      if (msg.text) {
        const textEl = document.createElement('div');
        textEl.className = 'message-text';
        textEl.textContent = msg.text;
        bubble.appendChild(textEl);
      }
      
      // Render file attachment if present
      if (msg.file) {
        const fileDiv = document.createElement('div');
        fileDiv.style.marginTop = '8px';
        
        if (msg.file.type.startsWith('image/')) {
          const img = document.createElement('img');
          img.src = msg.file.data;
          img.style.maxWidth = '200px';
          img.style.borderRadius = '8px';
          fileDiv.appendChild(img);
        } else if (msg.file.type.startsWith('video/')) {
          const video = document.createElement('video');
          video.src = msg.file.data;
          video.style.maxWidth = '200px';
          video.controls = true;
          video.style.borderRadius = '8px';
          fileDiv.appendChild(video);
        } else {
          const link = document.createElement('a');
          link.href = msg.file.data;
          link.download = msg.file.name;
          link.style.color = '#0084ff';
          link.style.textDecoration = 'underline';
          link.textContent = `📎 ${msg.file.name}`;
          fileDiv.appendChild(link);
        }
        
        bubble.appendChild(fileDiv);
      }
      
      // Message footer with time and receipts
      const footerDiv = document.createElement('div');
      footerDiv.style.cssText = `
        display: flex;
        align-items: center;
        gap: 0.25rem;
        margin-top: 0.25rem;
        font-size: 0.75rem;
      `;
      
      const timeEl = document.createElement('span');
      timeEl.textContent = formatTime(msg.timestamp);
      footerDiv.appendChild(timeEl);
      
      // Read receipt for own messages
      if (isOwn) {
        const receiptEl = document.createElement('span');
        receiptEl.style.fontSize = '0.8rem';
        receiptEl.textContent = isRead ? '✓✓' : '✓';
        footerDiv.appendChild(receiptEl);
      }
      
      bubble.appendChild(footerDiv);
      row.appendChild(bubble);
      
      // Delete button on hover for own messages
      if (isOwn) {
        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = '✕';
        deleteBtn.style.cssText = `
          position: absolute;
          right: -30px;
          top: 5px;
          background: #ff4444;
          color: white;
          border: none;
          border-radius: 50%;
          width: 24px;
          height: 24px;
          cursor: pointer;
          display: none;
          font-size: 16px;
          padding: 0;
          align-items: center;
          justify-content: center;
        `;
        deleteBtn.onclick = () => deleteMessage(currentChatId, msg.id);
        
        row.onmouseover = () => {
          deleteBtn.style.display = 'flex';
        };
        row.onmouseout = () => {
          deleteBtn.style.display = 'none';
        };
        
        row.appendChild(deleteBtn);
      }
      
      chatContainer.appendChild(row);
    });
  });

  scrollToBottom();
}

// Helper Functions for WhatsApp-like Features
function formatMessageTime(timestamp) {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  } else if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  } else {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
}

function getLastMessage(chatId) {
  const chatMessages = messages[chatId] || [];
  if (chatMessages.length === 0) return null;
  return chatMessages[chatMessages.length - 1];
}

function getUnreadCount(chatId) {
  const chatMessages = messages[chatId] || [];
  const read = readMessages[chatId] || [];
  return chatMessages.length - read.length;
}

function markMessagesAsRead(chatId) {
  if (!readMessages[chatId]) {
    readMessages[chatId] = [];
  }
  const chatMessages = messages[chatId] || [];
  chatMessages.forEach(msg => {
    if (!readMessages[chatId].includes(msg.id)) {
      readMessages[chatId].push(msg.id);
    }
  });
}

function getOnlineStatus(userId) {
  const users = loadUsers();
  const user = users[userId];
  if (!user) return false;
  
  const lastOnline = user.lastOnline || 0;
  const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
  return lastOnline > fiveMinutesAgo;
}

function scrollToBottom() {
  setTimeout(() => {
    chatContainer.scrollTop = chatContainer.scrollHeight;
  }, 0);
}

// Emoji picker helpers
function populateEmojiPicker() {
  if (!emojiPicker) return;
  emojiPicker.innerHTML = '';
  EMOJIS.forEach(e => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = e;
    btn.title = e;
    btn.onclick = (ev) => {
      ev.stopPropagation();
      insertEmoji(e);
      emojiPicker.classList.add('hidden');
    };
    emojiPicker.appendChild(btn);
  });
}

function toggleEmojiPicker(e) {
  if (e) e.stopPropagation();
  if (!emojiPicker) return;
  emojiPicker.classList.toggle('hidden');
}

function insertEmoji(emoji) {
  if (!messageInput) return;
  const start = messageInput.selectionStart || 0;
  const end = messageInput.selectionEnd || 0;
  const before = messageInput.value.slice(0, start);
  const after = messageInput.value.slice(end);
  messageInput.value = before + emoji + after;
  const pos = start + emoji.length;
  messageInput.focus();
  messageInput.setSelectionRange(pos, pos);
  autoResizeMessageInput();
}

function toggleMenu() {
  menuDropdown.classList.toggle('hidden');
}

// Chat Management
function switchToChatType(e) {
  const isPersonal = e.target.id === 'personal-tab';
  chatType = isPersonal ? 'personal' : 'group';
  
  // Update button styles
  if (isPersonal) {
    personalTab.style.background = 'var(--primary-color)';
    personalTab.style.color = 'white';
    groupTab.style.background = '#ccc';
    groupTab.style.color = '#333';
    personalList.style.display = 'block';
    groupList.style.display = 'none';
    groupCreationContainer.style.display = isGroupSelectionMode ? 'block' : 'none';
    createGroupBtnContainer.style.display = 'none';
  } else {
    groupTab.style.background = 'var(--primary-color)';
    groupTab.style.color = 'white';
    personalTab.style.background = '#ccc';
    personalTab.style.color = '#333';
    personalList.style.display = 'none';
    groupList.style.display = 'block';
    groupCreationContainer.style.display = 'none';
    createGroupBtnContainer.style.display = 'block';
  }
  
  renderChatList();
}

function renderChatList() {
  if (chatType === 'personal') {
    renderPersonalChats();
  } else {
    renderGroupChats();
  }
}

function renderPersonalChats() {
  personalList.innerHTML = '';
  
  // Get all registered users except current user
  const users = loadUsers();
  const otherUsers = Object.values(users).filter(u => u.id !== currentUser.id);

  if (otherUsers.length === 0) {
    personalList.innerHTML = '<div style="padding: 1rem; text-align: center; color: var(--gray-500); font-size: 0.9rem;">No other users online</div>';
    return;
  }

  otherUsers.forEach(user => {
    const chatId = `personal_${[currentUser.id, user.id].sort().join('_')}`; // Consistent chat ID
    const isSelected = selectedUsersForGroup.has(user.id);
    const lastMsg = getLastMessage(chatId);
    const unreadCount = getUnreadCount(chatId);
    const isOnline = getOnlineStatus(user.id);
    
    const btn = document.createElement('button');
    btn.style.cssText = `
      width: 100%;
      padding: 0.75rem;
      margin-bottom: 0.5rem;
      background: ${isSelected ? '#e0f2fe' : currentChatId === chatId ? 'var(--primary-color)' : 'transparent'};
      color: ${currentChatId === chatId && !isSelected ? 'white' : 'var(--text-color)'};
      border: ${isSelected ? '2px solid #0369a1' : '1px solid #e5e7eb'};
      border-radius: 4px;
      cursor: pointer;
      text-align: left;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      gap: 0.75rem;
    `;
    
    if (isGroupSelectionMode) {
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = isSelected;
      checkbox.style.cursor = 'pointer';
      btn.appendChild(checkbox);
    }
    
    // User avatar with online indicator
    const avatarDiv = document.createElement('div');
    avatarDiv.style.cssText = `
      position: relative;
      width: 40px;
      min-width: 40px;
      height: 40px;
      border-radius: 50%;
      background: ${user.color ? user.color : 'var(--primary-color)'};
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      font-size: 14px;
    `;
    avatarDiv.textContent = user.avatar || user.name.charAt(0).toUpperCase();
    
    // Online indicator
    if (isOnline) {
      const onlineIndicator = document.createElement('div');
      onlineIndicator.style.cssText = `
        position: absolute;
        bottom: 0;
        right: 0;
        width: 10px;
        height: 10px;
        background: #31a24c;
        border-radius: 50%;
        border: 2px solid white;
      `;
      avatarDiv.appendChild(onlineIndicator);
    }
    
    btn.appendChild(avatarDiv);
    
    // Chat info (name and last message)
    const infoDiv = document.createElement('div');
    infoDiv.style.cssText = `
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      overflow: hidden;
    `;
    
    const nameDiv = document.createElement('div');
    nameDiv.style.cssText = `
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    `;
    nameDiv.textContent = user.name;
    infoDiv.appendChild(nameDiv);
    
    const lastMessageDiv = document.createElement('div');
    lastMessageDiv.style.cssText = `
      font-size: 0.85rem;
      color: ${currentChatId === chatId && !isSelected ? 'rgba(255,255,255,0.7)' : '#888'};
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    `;
    if (lastMsg) {
      const msgPreview = lastMsg.text ? lastMsg.text.substring(0, 30) : '📎 File';
      lastMessageDiv.textContent = msgPreview + (lastMsg.text && lastMsg.text.length > 30 ? '...' : '');
    } else {
      lastMessageDiv.textContent = 'No messages yet';
    }
    infoDiv.appendChild(lastMessageDiv);
    
    btn.appendChild(infoDiv);
    
    // Unread badge
    if (unreadCount > 0) {
      const badge = document.createElement('div');
      badge.style.cssText = `
        background: #31a24c;
        color: white;
        border-radius: 50%;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.75rem;
        font-weight: bold;
        margin-left: auto;
      `;
      badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
      btn.appendChild(badge);
    }
    
    btn.onmouseover = () => {
      if (!isSelected && currentChatId !== chatId) btn.style.background = '#f0f0f0';
    };
    btn.onmouseout = () => {
      if (currentChatId !== chatId && !isSelected) btn.style.background = 'transparent';
    };
    
    btn.onclick = (e) => {
      if (isGroupSelectionMode) {
        e.preventDefault();
        if (isSelected) {
          selectedUsersForGroup.delete(user.id);
        } else {
          selectedUsersForGroup.add(user.id);
        }
        renderPersonalChats();
      } else {
        markMessagesAsRead(chatId);
        selectChat(chatId, user.name);
      }
    };
    
    personalList.appendChild(btn);
  });
}

function renderGroupChats() {
  groupList.innerHTML = '';
  
  if (groups.length === 0) {
    groupList.innerHTML = '<div style="padding: 1rem; text-align: center; color: var(--gray-500); font-size: 0.9rem;">No groups yet</div>';
    return;
  }

  groups.forEach(group => {
    const lastMsg = getLastMessage(group.id);
    const unreadCount = getUnreadCount(group.id);
    
    const btn = document.createElement('button');
    btn.style.cssText = `
      width: 100%;
      padding: 0.75rem;
      margin-bottom: 0.5rem;
      background: ${currentChatId === group.id ? 'var(--primary-color)' : 'transparent'};
      color: ${currentChatId === group.id ? 'white' : 'var(--text-color)'};
      border: 1px solid #e5e7eb;
      border-radius: 4px;
      cursor: pointer;
      text-align: left;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      gap: 0.75rem;
    `;
    
    // Group avatar
    const avatarDiv = document.createElement('div');
    avatarDiv.style.cssText = `
      width: 40px;
      min-width: 40px;
      height: 40px;
      border-radius: 50%;
      background: #0369a1;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      font-size: 18px;
    `;
    avatarDiv.textContent = '👥';
    btn.appendChild(avatarDiv);
    
    // Group info
    const infoDiv = document.createElement('div');
    infoDiv.style.cssText = `
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      overflow: hidden;
    `;
    
    const nameDiv = document.createElement('div');
    nameDiv.style.cssText = `
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    `;
    nameDiv.textContent = group.name;
    infoDiv.appendChild(nameDiv);
    
    const membersDiv = document.createElement('div');
    membersDiv.style.cssText = `
      font-size: 0.8rem;
      color: ${currentChatId === group.id ? 'rgba(255,255,255,0.7)' : '#888'};
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    `;
    membersDiv.textContent = `${group.members.length} members`;
    infoDiv.appendChild(membersDiv);
    
    btn.appendChild(infoDiv);
    
    // Unread badge
    if (unreadCount > 0) {
      const badge = document.createElement('div');
      badge.style.cssText = `
        background: #31a24c;
        color: white;
        border-radius: 50%;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.75rem;
        font-weight: bold;
      `;
      badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
      btn.appendChild(badge);
    }
    
    btn.onmouseover = () => {
      if (currentChatId !== group.id) btn.style.background = '#f0f0f0';
    };
    btn.onmouseout = () => {
      if (currentChatId !== group.id) btn.style.background = 'transparent';
    };
    
    btn.onclick = () => {
      markMessagesAsRead(group.id);
      selectChat(group.id, group.name);
    };
    
    groupList.appendChild(btn);
  });
}

function selectChat(chatId, chatName) {
  currentChatId = chatId;
  chatHeaderTitle.textContent = chatName;
  renderChatList();
  renderMessages();
}

function toggleGroupSelectionMode() {
  isGroupSelectionMode = !isGroupSelectionMode;
  selectedUsersForGroup.clear();
  groupCreationContainer.style.display = isGroupSelectionMode ? 'block' : 'none';
  renderChatList();
}

function handleCreateGroupWithName() {
  const name = groupNameInput.value.trim();
  if (!name) {
    alert('Please enter a group name');
    return;
  }

  const newGroup = {
    id: `group_${crypto.randomUUID()}`,
    name: name,
    members: [{ id: currentUser.id, name: currentUser.name }],
    createdAt: Date.now()
  };

  groups.push(newGroup);
  localStorage.setItem(STORAGE_KEY_GROUPS, JSON.stringify(groups));
  messages[newGroup.id] = [];
  localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
  
  groupNameInput.value = '';
  groupModal.classList.add('hidden');
  selectChat(newGroup.id, newGroup.name);
  renderGroupChats();
}

function handleCreateGroupFromSelection() {
  if (selectedUsersForGroup.size === 0) {
    alert('Please select at least one person');
    return;
  }

  const users = loadUsers();
  const groupName = prompt('Enter group name:');
  if (!groupName || !groupName.trim()) {
    return;
  }

  const newGroup = {
    id: `group_${crypto.randomUUID()}`,
    name: groupName.trim(),
    members: [
      { id: currentUser.id, name: currentUser.name },
      ...Array.from(selectedUsersForGroup).map(userId => {
        const user = users[userId];
        return { id: user.id, name: user.name };
      })
    ],
    createdAt: Date.now()
  };

  groups.push(newGroup);
  localStorage.setItem(STORAGE_KEY_GROUPS, JSON.stringify(groups));
  messages[newGroup.id] = [];
  localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
  
  // Switch to group tab and select new group
  isGroupSelectionMode = false;
  selectedUsersForGroup.clear();
  groupCreationContainer.style.display = 'none';
  switchToChatType({ target: { id: 'group-tab' } });
  selectChat(newGroup.id, newGroup.name);
}

function handleCreateGroup() {
  const name = groupNameInput.value.trim();
  if (!name) {
    alert('Please enter a group name');
    return;
  }

  const newGroup = {
    id: `group_${crypto.randomUUID()}`,
    name: name,
    members: [{ id: currentUser.id, name: currentUser.name }],
    createdAt: Date.now()
  };

  groups.push(newGroup);
  localStorage.setItem(STORAGE_KEY_GROUPS, JSON.stringify(groups));
  messages[newGroup.id] = [];
  localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
  
  groupNameInput.value = '';
  groupModal.classList.add('hidden');
  selectChat(newGroup.id, newGroup.name);
  renderGroupChats();
}

// Personal Chat Selection
function showUserSelectionModal() {
  userListModal.innerHTML = '';
  const users = loadUsers();
  const otherUsers = Object.values(users).filter(u => u.id !== currentUser.id);
  
  if (otherUsers.length === 0) {
    userListModal.innerHTML = '<div style="padding: 1rem; text-align: center; color: #999;">No other users available</div>';
  } else {
    otherUsers.forEach(user => {
      const btn = document.createElement('button');
      btn.style.cssText = `
        width: 100%;
        padding: 0.75rem;
        border: none;
        background: transparent;
        border-bottom: 1px solid #eee;
        cursor: pointer;
        text-align: left;
        font-size: 0.95rem;
        transition: background 0.2s;
      `;
      btn.textContent = user.name;
      btn.onmouseover = () => btn.style.background = '#f0f2f5';
      btn.onmouseout = () => btn.style.background = 'transparent';
      btn.onclick = () => {
        const chatId = `personal_${[currentUser.id, user.id].sort().join('_')}`;
        selectChat(chatId, user.name);
        userModal.classList.add('hidden');
        renderChatList();
      };
      userListModal.appendChild(btn);
    });
  }
  
  userModal.classList.remove('hidden');
}

// Utilities
function groupMessagesByDate(msgs) {
  const groups = {};
  msgs.forEach(msg => {
    const date = formatDate(msg.timestamp);
    if (!groups[date]) groups[date] = [];
    groups[date].push(msg);
  });
  return groups;
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  
  return date.toLocaleDateString();
}

function formatTime(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function deleteMessage(chatId, messageId) {
  if (confirm('Delete this message?')) {
    const chatMessages = messages[chatId] || [];
    messages[chatId] = chatMessages.filter(msg => msg.id !== messageId);
    localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
    renderMessages();
  }
}

// Theme Management
function loadTheme() {
  const saved = localStorage.getItem(STORAGE_KEY_THEME);
  currentTheme = saved || 'light';
  applyTheme(currentTheme);
}

function applyTheme(theme) {
  document.documentElement.classList.remove('theme-dark', 'theme-blue', 'theme-purple');
  if (theme !== 'light') {
    document.documentElement.classList.add(`theme-${theme}`);
  }
  currentTheme = theme;
  localStorage.setItem(STORAGE_KEY_THEME, theme);
}

function showThemeSelector() {
  const themes = ['light', 'dark', 'blue', 'purple'];
  const names = { light: '☀️ Light', dark: '🌙 Dark', blue: '🔵 Blue', purple: '🟣 Purple' };
  
  let menu = document.getElementById('theme-dropdown');
  if (menu) {
    menu.remove();
    return;
  }
  
  menu = document.createElement('div');
  menu.id = 'theme-dropdown';
  menu.style.cssText = `
    position: absolute;
    right: 50px;
    top: 0;
    background: var(--white);
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 1000;
    overflow: hidden;
    border: 1px solid #e5e7eb;
  `;
  
  themes.forEach(theme => {
    const btn = document.createElement('button');
    btn.style.cssText = `
      width: 100%;
      padding: 12px 16px;
      border: none;
      background: ${currentTheme === theme ? '#f0f2f5' : 'transparent'};
      color: var(--text-color);
      cursor: pointer;
      text-align: left;
      font-size: 14px;
      transition: background 0.2s;
      border-bottom: ${themes.indexOf(theme) !== themes.length - 1 ? '1px solid #e5e7eb' : 'none'};
    `;
    btn.textContent = names[theme];
    btn.onmouseover = () => btn.style.background = '#f0f2f5';
    btn.onmouseout = () => btn.style.background = currentTheme === theme ? '#f0f2f5' : 'transparent';
    btn.onclick = () => {
      applyTheme(theme);
      menu.remove();
    };
    menu.appendChild(btn);
  });
  
  themeBtn.parentElement.appendChild(menu);
  
  // Close when clicking outside
  setTimeout(() => {
    document.addEventListener('click', function closeMenu(e) {
      if (!menu.contains(e.target) && !themeBtn.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    });
  }, 0);
}

// Start
document.addEventListener('DOMContentLoaded', init);
