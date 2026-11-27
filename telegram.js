export async function sendTelegramMessage({ token, chatId, text }) {
    if (!token || !chatId || !text) {
        throw new Error("Telegram requiere un token, un chat ID y un mensaje.");
    }

    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text })
    });
    const result = await response.json();

    if (!response.ok || !result.ok) {
        throw new Error(`Telegram no pudo enviar el mensaje: ${result.description || response.statusText}`);
    }

    return result;
}
