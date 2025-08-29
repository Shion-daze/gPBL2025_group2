import { Router } from 'express';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { getGeminiResponse } from '../../services/gemini.js';

export const chatRouter = Router();

const chatSchema = z.object({
    messages: z
        .array(z.object({
        role: z.enum(['user', 'assistant', 'system']).default('user'),
        content: z.string().min(1).max(8000),
    }))
        .min(1),
    temperature: z.number().min(0).max(2).optional(),
});

chatRouter.post('/', async (req: Request, res: Response) => {
    const parse = chatSchema.safeParse(req.body);

    if (!parse.success) {
        console.log('Validation failed:', parse.error.flatten());
        return res.status(400).json({ error: 'Invalid request', details: parse.error.flatten() });
    }

    const { messages, temperature } = parse.data;

    try {
        const reply = await getGeminiResponse({ messages, temperature });
        return res.json({ reply });
    }
    catch (err: any) {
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