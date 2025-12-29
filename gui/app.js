// Configuration
const API_BASE_URL = 'http://localhost:7005';
let currentUserId = 'default';

// DOM Elements
const chatMessages = document.getElementById('chatMessages');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const clearBtn = document.getElementById('clearBtn');
const profileBtn = document.getElementById('profileBtn');
const infoBtn = document.getElementById('infoBtn');
const statusText = document.getElementById('statusText');
const userIdDisplay = document.getElementById('userIdDisplay');
const sidebar = document.getElementById('sidebar');
const closeSidebar = document.getElementById('closeSidebar');
const profileModal = document.getElementById('profileModal');
const closeModal = document.getElementById('closeModal');
const updateUserIdBtn = document.getElementById('updateUserId');
const profileUserIdInput = document.getElementById('profileUserId');

// Zone and mood display elements
const zoneDisplay = document.getElementById('zoneDisplay');
const moodDisplay = document.getElementById('moodDisplay');
const stageDisplay = document.getElementById('stageDisplay');
const linkSection = document.getElementById('linkSection');
const resourceLink = document.getElementById('resourceLink');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadConversationHistory();
    setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
    // Send message
    sendBtn.addEventListener('click', sendMessage);
    // Auto-resize textarea
    messageInput.addEventListener('input', () => {
        messageInput.style.height = 'auto';
        messageInput.style.height = messageInput.scrollHeight + 'px';
    });

    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Clear chat
    clearBtn.addEventListener('click', clearChat);

    // Profile modal
    profileBtn.addEventListener('click', () => {
        profileModal.classList.add('show');
        profileUserIdInput.value = currentUserId;
        loadUserProfile();
    });
    closeModal.addEventListener('click', () => {
        profileModal.classList.remove('show');
    });
    updateUserIdBtn.addEventListener('click', updateUserId);

    // Sidebar toggle
    infoBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });
    closeSidebar.addEventListener('click', () => {
        sidebar.classList.remove('open');
    });

    // Close modal on outside click
    profileModal.addEventListener('click', (e) => {
        if (e.target === profileModal) {
            profileModal.classList.remove('show');
        }
    });
}

// Send Message
async function sendMessage() {
    const message = messageInput.value.trim();
    if (!message) return;

    // Disable input
    messageInput.disabled = true;
    sendBtn.disabled = true;
    statusText.textContent = 'Sending...';

    // Add user message to chat
    addMessageToChat('user', message);

    // Clear input
    messageInput.value = '';

    try {
        const response = await fetch(`${API_BASE_URL}/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                message: message,
                user_id: currentUserId
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        // Add bot response to chat
        addMessageToChat('bot', data.response, data);

        // Update sidebar info
        updateSidebarInfo(data);

        // Show link if available
        if (data.link_url) {
            showResourceLink(data.link_url, data.link_type);
        }

        statusText.textContent = 'Message sent';
        setTimeout(() => {
            statusText.textContent = 'Ready';
        }, 2000);

    } catch (error) {
        console.error('Error sending message:', error);
        addMessageToChat('bot', `Sorry, I encountered an error: ${error.message}`, null);
        statusText.textContent = 'Error occurred';
    } finally {
        messageInput.disabled = false;
        sendBtn.disabled = false;
        messageInput.focus();
    }
}

// Add Message to Chat
function addMessageToChat(role, content, metadata = null) {
    // Remove welcome message if exists
    const welcomeMsg = chatMessages.querySelector('.welcome-screen');
    if (welcomeMsg) {
        welcomeMsg.remove();
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = content;

    const metaDiv = document.createElement('div');
    metaDiv.className = 'message-meta';

    if (metadata) {
        if (metadata.zone) {
            const zoneBadge = document.createElement('span');
            zoneBadge.className = 'meta-badge';
            zoneBadge.textContent = `Zone: ${metadata.zone}`;
            metaDiv.appendChild(zoneBadge);
        }

        if (metadata.mood) {
            const moodBadge = document.createElement('span');
            moodBadge.className = 'meta-badge';
            moodBadge.textContent = `Mood: ${metadata.mood}`;
            metaDiv.appendChild(moodBadge);
        }

        if (metadata.conversation_stage) {
            const stageBadge = document.createElement('span');
            stageBadge.className = 'meta-badge';
            stageBadge.textContent = `Stage: ${metadata.conversation_stage}`;
            metaDiv.appendChild(stageBadge);
        }

        // Add resource link if available
        if (metadata.link_url) {
            const link = document.createElement('a');
            link.href = metadata.link_url;
            link.target = '_blank';
            link.className = 'resource-link';
            link.textContent = metadata.link_type === 'mind_gym' ? 'Open Mind Gym' : 'Open Mind-N App';
            contentDiv.appendChild(link);
        }
    }

    messageDiv.appendChild(contentDiv);
    if (metaDiv.children.length > 0) {
        messageDiv.appendChild(metaDiv);
    }

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Update Sidebar Info
function updateSidebarInfo(data) {
    if (data.zone) {
        zoneDisplay.textContent = data.zone;
        sidebar.classList.add('open');
    }

    if (data.mood) {
        moodDisplay.textContent = data.mood;
    }

    if (data.conversation_stage) {
        stageDisplay.textContent = data.conversation_stage;
    }
}

// Show Resource Link
function showResourceLink(url, type) {
    resourceLink.href = url;
    resourceLink.textContent = type === 'mind_gym' ? 'Open Mind Gym Resource' : 'Open Mind-N App Resource';
    linkSection.style.display = 'block';
}

// Load Conversation History
async function loadConversationHistory() {
    try {
        const response = await fetch(`${API_BASE_URL}/history/${currentUserId}`);
        if (!response.ok) return;

        const data = await response.json();
        
        if (data.messages && data.messages.length > 0) {
            // Remove welcome message
            const welcomeMsg = chatMessages.querySelector('.welcome-message');
            if (welcomeMsg) {
                welcomeMsg.remove();
            }

            // Load messages
            data.messages.forEach(msg => {
                const role = msg.role || 'bot';
                const content = msg.content || '';
                addMessageToChat(role, content);
            });
        }
    } catch (error) {
        console.error('Error loading history:', error);
    }
}

// Clear Chat
async function clearChat() {
    if (!confirm('Are you sure you want to clear the chat history?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/history/${currentUserId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            chatMessages.innerHTML = `
                <div class="welcome-screen">
                    <div class="welcome-icon">✨</div>
                    <h2>Welcome to Mind Zone</h2>
                    <p class="welcome-subtitle">Your AI-powered mental wellness assistant</p>
                    <div class="welcome-features">
                        <div class="feature-card">
                            <div class="feature-icon">💪</div>
                            <h3>Resilience</h3>
                            <p>Build strength and bounce back</p>
                        </div>
                        <div class="feature-card">
                            <div class="feature-icon">🎨</div>
                            <h3>Creativity</h3>
                            <p>Unlock your creative potential</p>
                        </div>
                        <div class="feature-card">
                            <div class="feature-icon">🎯</div>
                            <h3>Focus</h3>
                            <p>Enhance concentration and clarity</p>
                        </div>
                        <div class="feature-card">
                            <div class="feature-icon">🤝</div>
                            <h3>Synergy</h3>
                            <p>Foster collaboration and harmony</p>
                        </div>
                    </div>
                    <p class="welcome-cta">How can I assist you today?</p>
                </div>
            `;
            statusText.textContent = 'Chat cleared';
            
            // Reset sidebar
            zoneDisplay.textContent = '-';
            moodDisplay.textContent = '-';
            stageDisplay.textContent = '-';
            linkSection.style.display = 'none';
        }
    } catch (error) {
        console.error('Error clearing chat:', error);
        alert('Failed to clear chat history');
    }
}

// Update User ID
async function updateUserId() {
    const newUserId = profileUserIdInput.value.trim();
    if (!newUserId) {
        alert('User ID cannot be empty');
        return;
    }

    currentUserId = newUserId;
    userIdDisplay.textContent = currentUserId;
    
    // Reload conversation history
    chatMessages.innerHTML = `
        <div class="welcome-screen">
            <div class="welcome-icon">✨</div>
            <h2>Welcome to Mind Zone</h2>
            <p class="welcome-subtitle">Your AI-powered mental wellness assistant</p>
            <div class="welcome-features">
                <div class="feature-card">
                    <div class="feature-icon">💪</div>
                    <h3>Resilience</h3>
                    <p>Build strength and bounce back</p>
                </div>
                <div class="feature-card">
                    <div class="feature-icon">🎨</div>
                    <h3>Creativity</h3>
                    <p>Unlock your creative potential</p>
                </div>
                <div class="feature-card">
                    <div class="feature-icon">🎯</div>
                    <h3>Focus</h3>
                    <p>Enhance concentration and clarity</p>
                </div>
                <div class="feature-card">
                    <div class="feature-icon">🤝</div>
                    <h3>Synergy</h3>
                    <p>Foster collaboration and harmony</p>
                </div>
            </div>
            <p class="welcome-cta">How can I assist you today?</p>
        </div>
    `;
    
    await loadConversationHistory();
    await loadUserProfile();
    
    profileModal.classList.remove('show');
    statusText.textContent = 'User ID updated';
}

// Load User Profile
async function loadUserProfile() {
    try {
        const response = await fetch(`${API_BASE_URL}/profile/${currentUserId}`);
        if (!response.ok) return;

        const data = await response.json();
        
        // Display zone preferences
        const zonePrefsDiv = document.getElementById('zonePreferences');
        if (data.zone_preferences && Object.keys(data.zone_preferences).length > 0) {
            zonePrefsDiv.innerHTML = '';
            for (const [zone, count] of Object.entries(data.zone_preferences)) {
                const prefCard = document.createElement('div');
                prefCard.className = 'insight-card';
                prefCard.innerHTML = `
                    <div class="insight-label">${zone.charAt(0).toUpperCase() + zone.slice(1)}</div>
                    <div class="insight-value">${count} interaction${count !== 1 ? 's' : ''}</div>
                `;
                zonePrefsDiv.appendChild(prefCard);
            }
        } else {
            zonePrefsDiv.innerHTML = '<p class="empty-state">No zone preferences yet. Start chatting to see your preferences!</p>';
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

