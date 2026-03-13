const express = require('express');
const router = express.Router();
const Groq = require('groq-sdk');
const verifyToken = require('../middleware/auth');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// POST enhance bio using Groq
router.post('/enhance-bio', verifyToken, async (req, res) => {
  const { bio } = req.body;
  if (!bio || !bio.trim()) {
    return res.status(400).json({ error: 'Bio text is required' });
  }
  try {
    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content: `You are a professional LinkedIn bio writer. Rewrite the given bio to be more professional, engaging, and impactful. Keep it concise (2-4 sentences), use first person, and highlight skills and ambitions. Return ONLY the improved bio text, no explanations or formatting.`,
        },
        {
          role: 'user',
          content: `Improve this LinkedIn bio: "${bio}"`,
        },
      ],
      max_tokens: 300,
      temperature: 0.7,
    });
    const enhanced = completion.choices[0]?.message?.content?.trim() || bio;
    res.json({ enhanced });
  } catch (err) {
    console.error('Groq bio error:', err.message);
    res.status(500).json({ error: 'AI enhancement failed. Please try again.' });
  }
});

// POST enhance post caption using Groq
router.post('/enhance-caption', verifyToken, async (req, res) => {
  const { caption } = req.body;
  if (!caption || !caption.trim()) {
    return res.status(400).json({ error: 'Caption text is required' });
  }
  try {
    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        {
          role: 'system',
          content: `You are a LinkedIn content expert. Rewrite the given post caption to be more engaging, professional, and impactful. Add relevant hashtags at the end. Keep it authentic and under 200 words. Return ONLY the improved caption text with hashtags, no explanations.`,
        },
        {
          role: 'user',
          content: `Improve this LinkedIn post caption: "${caption}"`,
        },
      ],
      max_tokens: 400,
      temperature: 0.8,
    });
    const enhanced = completion.choices[0]?.message?.content?.trim() || caption;
    res.json({ enhanced });
  } catch (err) {
    console.error('Groq caption error:', err.message);
    res.status(500).json({ error: 'AI enhancement failed. Please try again.' });
  }
});

module.exports = router;
