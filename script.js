const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const sendBtn = document.getElementById('send-btn');
const loadingIndicator = document.getElementById('loading-indicator');

function addMessageToDOM(role, text) {
    const messageDiv = document.createElement("div");
    messageDiv.classList.add('message', role);
    messageDiv.textContent = text;
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// URL camuflada em Base64 para impedir que extensões ou o editor estraguem o link
function obterUrlSegura() {
    const urlCriptografada = "aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRhL21vZGVscy9nZW1pbmktMi41LWZsYXNoOmdlbmVyYXRlQ29udGVudD9rZXk9QUl6YVN5QXlQb0QyX2lsUENXWmJ3cGJGQWFyU3AybFFTMUFxOVJV";
    return atob(urlCriptografada);
}

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = userInput.value.trim();
    if (!text) return;
    
    userInput.value = '';
    userInput.disabled = true;
    sendBtn.disabled = true;
    loadingIndicator.style.display = 'block';
    addMessageToDOM('user', text);
    
        try {
        const urlFinal = obterUrlSegura();
        
        let response = await fetch(urlFinal, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: text }] }]
            }),
        });

        // SEGUNDA TENTATIVA: Se o servidor estiver lotado (503), espera 2 segundos e tenta de novo
        if (response.status === 503) {
            await new Promise(resolve => setTimeout(resolve, 2000)); 
            response = await fetch(urlFinal, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: [{ parts: [{ text: text }] }] }),
            });
        }
        
        const data = await response.json();
        
        // Verifica se a API retornou algum erro no objeto JSON
        if (data.error) {
            if (data.error.message.includes("high demand") || response.status === 503) {
                throw new Error("O servidor do Gemini está lotado no momento. Aguarde um instante e tente novamente.");
            }
            throw new Error("Erro na API: " + data.error.message);
        }
        
        const botReply = data.candidates[0].content.parts[0].text;
        addMessageToDOM('bot', botReply);
        
    } catch (error) {
        console.error('Erro de requisição:', error);
        
        // DIFERENCIAÇÃO: Se o erro veio com a nossa frase personalizada, mostra ela.
        // Se for um erro de rede genérico (ex: sem internet), mostra a frase padrão.
        if (error.message.includes("lotado")) {
            addMessageToDOM('bot', error.message);
        } else {
            addMessageToDOM('bot', 'Ocorreu um erro de conexão. Verifique sua internet e tente novamente.');
        }

    } finally {
        userInput.disabled = false;
        sendBtn.disabled = false;
        loadingIndicator.style.display = 'none';
        userInput.focus();
    }
});
