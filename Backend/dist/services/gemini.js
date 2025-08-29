"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getGeminiResponse = getGeminiResponse;
const generative_ai_1 = require("@google/generative-ai");
// .envファイルからAPIキーを読み込む
const genAI = new generative_ai_1.GoogleGenerativeAI(process.env.GEMINI_API_KEY);
async function getGeminiResponse({ messages, temperature = 0.7 }) {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    // --- START OF FIX ---
    // 履歴の中から、最初の 'user' のメッセージを探す
    const firstUserIndex = messages.findIndex(m => m.role === 'user');
    // もしユーザーのメッセージがなければエラー
    if (firstUserIndex === -1) {
        throw new Error("No user messages found in history.");
    }
    // 最初のユーザーメッセージ以降の履歴のみを対象にする
    const validMessages = messages.slice(firstUserIndex);
    // --- END OF FIX ---
    // Geminiは 'assistant' を 'model' と呼ぶため、変換する
    const history = validMessages.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
    }));
    // 最後のメッセージがユーザーのプロンプト
    const userPrompt = history.pop();
    if (!userPrompt || userPrompt.role !== 'user') {
        throw new Error("Last message must be from the user.");
    }
    const chat = model.startChat({
        history: history,
        generationConfig: {
            maxOutputTokens: 2048,
            temperature: temperature,
        },
    });
    const result = await chat.sendMessage(userPrompt.parts);
    const response = result.response;
    return response.text();
}
