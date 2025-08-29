"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const gemini_js_1 = require("../../services/gemini.js");
exports.chatRouter = (0, express_1.Router)();
const chatSchema = zod_1.z.object({
    messages: zod_1.z
        .array(zod_1.z.object({
        role: zod_1.z.enum(['user', 'assistant', 'system']).default('user'),
        content: zod_1.z.string().min(1).max(8000),
    }))
        .min(1),
    temperature: zod_1.z.number().min(0).max(2).optional(),
});
exports.chatRouter.post('/', async (req, res) => {
    const parse = chatSchema.safeParse(req.body);
    if (!parse.success) {
        console.log('Validation failed:', parse.error.flatten());
        return res.status(400).json({ error: 'Invalid request', details: parse.error.flatten() });
    }
    const { messages, temperature } = parse.data;
    try {
        const reply = await (0, gemini_js_1.getGeminiResponse)({ messages, temperature });
        return res.json({ reply });
    }
    catch (err) {
        console.error('Error in chat endpoint:', err);
        const status = err?.status || 500;
        const devDetails = process.env.NODE_ENV === 'production' ? undefined : (err?.message || String(err));
        let errorMessage = 'Failed to generate response';
        if (status === 400) {
            errorMessage = 'Invalid request format from AI service.';
        }
        return res.status(status).json({ error: errorMessage, details: devDetails });
    }
});
