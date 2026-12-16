const socket = io();
const maxMessageLength = 500;
let audioContext;
let soundEnabled = true;

const unlockAudio = () => {
    if (!window.AudioContext) return false;

    audioContext = audioContext || new window.AudioContext();
    if (audioContext.state === "suspended") audioContext.resume();
    return true;
};

const playMessageSound = () => {
    if (!soundEnabled || !audioContext || audioContext.state !== "running") return;

    const notes = [
        { frequency: 880, start: 0, duration: 0.1 },
        { frequency: 1174.66, start: 0.12, duration: 0.14 }
    ];

    notes.forEach(({ frequency, start, duration }) => {
        const oscillator = audioContext.createOscillator();
        const volume = audioContext.createGain();
        const noteStart = audioContext.currentTime + start;

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, noteStart);
        volume.gain.setValueAtTime(0.0001, noteStart);
        volume.gain.exponentialRampToValueAtTime(0.12, noteStart + 0.015);
        volume.gain.exponentialRampToValueAtTime(0.0001, noteStart + duration);
        oscillator.connect(volume);
        volume.connect(audioContext.destination);
        oscillator.start(noteStart);
        oscillator.stop(noteStart + duration + 0.02);
    });
};

const getUsername = async () => {
    const data = await Swal.fire({
        title: "¡Te damos la bienvenida!",
        input: "text",
        inputLabel: "¿Cómo quieres aparecer en el chat?",
        inputPlaceholder: "Tu nombre",
        inputAttributes: {
            maxlength: "24",
            autocomplete: "nickname"
        },
        preConfirm: (username) => {
            unlockAudio();
            return username.trim();
        },
        confirmButtonText: "Entrar al chat",
        allowOutsideClick: false,
        allowEscapeKey: false,
        inputValidator: (username) => {
            if (!username || !username.trim()) return "Escribe un nombre para continuar";
        }
    });

    return data.value.trim();
};

const getInitials = (username) => {
    const parts = username.trim().split(/\s+/).filter(Boolean);

    if (parts.length > 1) {
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toLocaleUpperCase();
    }

    return (parts[0] || "?").slice(0, 2).toLocaleUpperCase();
};

const getAvatarColor = (username) => {
    let hash = 0;

    for (const character of username) {
        hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
    }

    return `hsl(${hash % 360} 58% 40%)`;
};

const createAvatar = (username, className) => {
    const avatar = document.createElement("div");
    avatar.className = `avatar ${className}`;
    avatar.textContent = getInitials(username);
    avatar.style.backgroundColor = getAvatarColor(username);
    avatar.setAttribute("aria-hidden", "true");
    return avatar;
};

const showNewUserConnected = (username) => {
    Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Nuevo usuario conectado",
        text: `${username} se unió al chat`,
        showConfirmButton: false,
        timer: 2200,
        timerProgressBar: true
    });
};

const appendMessage = ({ username, message }, currentUsername) => {
    const chatBox = document.getElementById("chatBox");
    const emptyState = document.getElementById("emptyState");
    const isOwnMessage = username === currentUsername;
    const messageElement = document.createElement("article");
    const messageContent = document.createElement("div");
    const messageMeta = document.createElement("div");
    const messageUsername = document.createElement("span");
    const messageBubble = document.createElement("div");

    emptyState?.remove();

    messageElement.className = `message ${isOwnMessage ? "message--own" : "message--other"}`;
    messageContent.className = "message-content";
    messageMeta.className = "message-meta";
    messageUsername.className = "message-username";
    messageUsername.textContent = username;
    messageBubble.className = "message-bubble";
    messageBubble.textContent = message;

    if (isOwnMessage) {
        const youLabel = document.createElement("span");
        youLabel.className = "you-label";
        youLabel.textContent = "Tú";
        messageMeta.append(messageUsername, youLabel);
    } else {
        messageMeta.append(messageUsername);
    }

    messageContent.append(messageMeta, messageBubble);
    messageElement.append(createAvatar(username, "message-avatar"), messageContent);
    chatBox.append(messageElement);
    chatBox.scrollTop = chatBox.scrollHeight;
};

const main = async () => {
    const chatBox = document.getElementById("chatBox");
    const formChat = document.getElementById("formChat");
    const inputChat = document.getElementById("inputChat");
    const sendButton = document.getElementById("sendButton");
    const charCount = document.getElementById("charCount");
    const currentUsernameElement = document.getElementById("currentUsername");
    const userAvatar = document.getElementById("userAvatar");
    const connectionDot = document.getElementById("connectionDot");
    const connectionLabel = document.getElementById("connectionLabel");
    const soundToggle = document.getElementById("soundToggle");
    const soundLabel = document.getElementById("soundLabel");
    const audioAvailable = Boolean(window.AudioContext);

    const updateSendButton = () => {
        sendButton.disabled = !inputChat.value.trim() || !socket.connected;
        charCount.textContent = `${inputChat.value.length}/${maxMessageLength}`;
    };

    const setConnectionStatus = (connected) => {
        connectionLabel.textContent = connected ? "En línea" : "Reconectando...";
        connectionDot.classList.toggle("is-connected", connected);
        connectionDot.classList.toggle("is-disconnected", !connected);
        updateSendButton();
    };

    const updateSoundToggle = () => {
        soundToggle.setAttribute("aria-pressed", String(soundEnabled));
        soundToggle.classList.toggle("is-muted", !soundEnabled);
        soundLabel.textContent = audioAvailable ? (soundEnabled ? "Sonido activo" : "Sonido apagado") : "Audio no disponible";
        soundToggle.setAttribute("aria-label", audioAvailable ? (soundEnabled ? "Silenciar sonidos" : "Activar sonidos") : "Audio no disponible");
    };

    socket.on("connect", () => setConnectionStatus(true));
    socket.on("disconnect", () => setConnectionStatus(false));
    setConnectionStatus(socket.connected);
    if (!audioAvailable) {
        soundEnabled = false;
        soundToggle.disabled = true;
    }
    updateSoundToggle();

    soundToggle.addEventListener("click", () => {
        soundEnabled = !soundEnabled;
        if (soundEnabled && !unlockAudio()) soundEnabled = false;
        updateSoundToggle();
    });

    const username = await getUsername();
    currentUsernameElement.textContent = username;
    userAvatar.textContent = getInitials(username);
    userAvatar.style.backgroundColor = getAvatarColor(username);

    socket.on("message history", (messages) => {
        messages.forEach((message) => appendMessage(message, username));
    });

    socket.on("show notification new user", showNewUserConnected);

    socket.on("broadcast new message", (dataMessage) => {
        appendMessage(dataMessage, username);
        if (dataMessage.username !== username) playMessageSound();
    });

    socket.emit("new user connected", username);

    inputChat.addEventListener("input", updateSendButton);

    formChat.addEventListener("submit", (event) => {
        event.preventDefault();

        const message = inputChat.value.trim();
        if (!message) return;

        socket.emit("chat message", { username, message });
        inputChat.value = "";
        updateSendButton();
        inputChat.focus();
    });

    updateSendButton();
    inputChat.focus();
};

main();
