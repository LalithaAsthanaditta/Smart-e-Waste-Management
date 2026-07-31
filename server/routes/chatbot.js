const express = require('express');
const { auth } = require('../middleware/auth');
const knowledgeBase = require('../config/chatbotKnowledgeBase');

const router = express.Router();

// Fallback rule-based matching function
function getRuleBasedResponse(message) {
  const msgLower = message.toLowerCase();
  
  // Find FAQ matching keywords
  for (const faq of knowledgeBase.faqs) {
    const matched = faq.keywords.some(keyword => msgLower.includes(keyword));
    if (matched) {
      return faq.answer;
    }
  }
  
  return knowledgeBase.defaultResponse;
}

// POST /api/chatbot - Chatbot messaging endpoint
router.post('/', auth, async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message) {
      return res.status(400).json({ message: 'Message content is required' });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

    if (!apiKey) {
      // No API key - immediately use rule-based matching
      const reply = getRuleBasedResponse(message);
      return res.json({
        reply,
        suggestedQuestions: knowledgeBase.suggestedQuestions,
        source: 'local-kb'
      });
    }

    // Call Gemini API (using node-fetch / global fetch)
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const systemPrompt = `You are a Smart E-Waste Disposal Assistant chatbot. 
    Your goal is to guide users on how to safely dispose of and recycle e-waste.
    Here is a knowledge base you should refer to:
    1. Safe Battery Disposal: ${knowledgeBase.faqs[0].answer}
    2. Laptop Recycling Process: ${knowledgeBase.faqs[1].answer}
    3. Hazardous Waste Handling: ${knowledgeBase.faqs[2].answer}
    4. Pickup Process: ${knowledgeBase.faqs[3].answer}
    5. Collection Centers: ${knowledgeBase.faqs[4].answer}
    
    If the user asks questions that are outside of e-waste, environment, recycling, or this platform's services, politely remind them that your scope is limited to environmental sustainability and e-waste management.`;

    // Map history to Gemini's format: { role: 'user' | 'model', parts: [{ text: String }] }
    const contents = [];
    
    // Add system instruction as part of history/context
    contents.push({
      role: 'user',
      parts: [{ text: systemPrompt }]
    });
    contents.push({
      role: 'model',
      parts: [{ text: "Understood. I will act as a Smart E-Waste Disposal Assistant and restrict my answers to environmental sustainability and e-waste recycling." }]
    });

    history.forEach(item => {
      // Map 'bot' to 'model', 'user' to 'user'
      const role = item.sender === 'user' ? 'user' : 'model';
      contents.push({
        role: role,
        parts: [{ text: item.text }]
      });
    });

    // Add current user message
    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    try {
      const response = await fetch(geminiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ contents })
      });

      const data = await response.json();

      if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts[0]) {
        const reply = data.candidates[0].content.parts[0].text;
        return res.json({
          reply,
          suggestedQuestions: knowledgeBase.suggestedQuestions,
          source: 'gemini'
        });
      } else {
        console.warn('Invalid Gemini API response structure, falling back to local KB:', data);
        const reply = getRuleBasedResponse(message);
        return res.json({
          reply,
          suggestedQuestions: knowledgeBase.suggestedQuestions,
          source: 'local-kb-fallback'
        });
      }
    } catch (apiError) {
      console.error('Gemini API call failed, using local KB fallback:', apiError);
      const reply = getRuleBasedResponse(message);
      return res.json({
        reply,
        suggestedQuestions: knowledgeBase.suggestedQuestions,
        source: 'local-kb-fallback'
      });
    }
  } catch (error) {
    console.error('Chatbot endpoint error:', error);
    res.status(500).json({ message: 'Server error in chatbot processing' });
  }
});

// GET /api/chatbot/suggested - Get suggested questions
router.get('/suggested', auth, (req, res) => {
  res.json({ suggestedQuestions: knowledgeBase.suggestedQuestions });
});

module.exports = router;
