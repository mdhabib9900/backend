// ============================================================
// FILE: routes/ai.js
// ============================================================
// সম্পূর্ণ আপডেট করা AI রাউটার ফাইল – সব টুলের জন্য প্রস্তুত
// বিশেষত: হিউম্যানাইজার ও ইনস্টাগ্রাম ক্যাপশন টুলের জন্য উন্নত প্রম্পট ও রিজেনারেশন সাপোর্ট
//=============================================================

const express = require('express');
const router = express.Router();
const cors = require('cors');
const { getCompletion } = require('../utils/openaiHelper');

// CORS মিডলওয়্যার – সব অরিজিন থেকে অনুরোধ অনুমোদন
router.use(cors({
  origin: '*', // প্রোডাকশনে নির্দিষ্ট ডোমেইন দিতে পারেন
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// JSON পার্সিং – বড় পে-লোডের জন্য limit বাড়ানো হয়েছে
router.use(express.json({ limit: '10mb' }));

// ============================================================
// হেল্পার ফাংশন – প্রম্পট বিল্ডার
// ============================================================
function buildPrompt(type, data) {
  // ইনপুট ভ্যালিডেশন
  if (!type || !data) {
    throw new Error('Missing required parameters: type and data');
  }

  switch (type) {
    case 'email':
      return buildEmailPrompt(data);
    case 'paraphrase':
      return buildParaphrasePrompt(data);
    case 'humanize':
      return buildHumanizePrompt(data);
    case 'youtube-title':
      return buildYoutubePrompt(data);
    case 'instagram-caption':
      return buildInstagramPrompt(data);
    default:
      throw new Error(`Unknown AI type: ${type}`);
  }
}

// ============================================================
// ইমেইল প্রম্পট বিল্ডার
// ============================================================
function buildEmailPrompt(data) {
  const { tone, purpose, sender, recipient, company, industry, length, urgency, cta, lang, points } = data;
  
  if (!purpose) throw new Error('Email purpose is required');
  if (!sender) throw new Error('Sender is required');
  if (!recipient) throw new Error('Recipient is required');

  return `Write a professional email with the following details:

TONE: ${tone || 'professional'}
PURPOSE: ${purpose}
SENDER: ${sender}
RECIPIENT: ${recipient}
COMPANY: ${company || 'N/A'}
INDUSTRY: ${industry || 'general'}
LENGTH: ${length || 'medium'}
URGENCY: ${urgency || 'normal'}
CTA STYLE: ${cta || 'standard'}
LANGUAGE: ${lang || 'English'}

KEY POINTS: ${(points || []).join(', ')}

Generate only the email with subject line in the format:
Subject: <subject>

<email body>

NO extra text, NO explanations, NO greetings at the end.`;
}

// ============================================================
// প্যারাফ্রেজ প্রম্পট বিল্ডার
// ============================================================
function buildParaphrasePrompt(data) {
  const { text, tone, lang, regenerate } = data;
  
  if (!text || text.trim().length < 3) {
    throw new Error('Text to paraphrase is required (minimum 3 characters)');
  }

  let prompt = `You are a professional human writer. Rewrite the following text completely in your own words.

TONE: ${tone || 'natural'}
LANGUAGE: ${lang || 'English'}

CRITICAL RULES TO AVOID AI DETECTION:
- Do NOT use typical AI phrases like "in conclusion", "furthermore", "moreover", "it is important to note", "in today's world".
- Vary sentence lengths: mix short, medium, and long sentences.
- Use contractions where natural (e.g., "it's", "don't", "we're").
- Sometimes start sentences with "And" or "But" or "Because" – like humans do.
- Occasionally use idioms, colloquial expressions, or rhetorical questions.
- Avoid overusing complex vocabulary; use simple words where appropriate.
- Write as if you're explaining to a friend, not writing an academic paper.
- The output should feel like it was written by a native human speaker trying to be helpful, not a machine.`;

  if (regenerate) {
    prompt += `\n\nIMPORTANT: This is a regeneration request. Please produce a completely new and unique paraphrase that differs significantly from any previous version.`;
  }

  prompt += `\n\n[Unique Request ID: ${Math.random().toString(36).substr(2, 9)}]`;

  prompt += `\n\nOriginal text to paraphrase:\n${text}\n\nOutput ONLY the paraphrased text, nothing else.`;

  return prompt;
}

// ============================================================
// 🔥 হিউম্যানাইজ প্রম্পট বিল্ডার – রিজেনারেশন সাপোর্ট সহ
// (AI ডিটেক্টর এড়ানোর জন্য উন্নত নির্দেশনা)
// ============================================================
function buildHumanizePrompt(data) {
  const { text, tone, lang, regenerate } = data;
  
  if (!text || text.trim().length < 3) {
    throw new Error('Text to humanize is required (minimum 3 characters)');
  }

  // র‍্যান্ডম সিড – প্রতিটি রিকোয়েস্টকে আলাদা করতে
  const randomSeed = Math.random().toString(36).substring(2, 10);
  const timestamp = Date.now().toString(36);

  let prompt = `You are a human content writer with 20 years of experience. 
Rewrite the following AI-generated text to make it sound perfectly human-written. 
This is a real human writing, not an AI.

LANGUAGE: ${lang || 'English'}
TONE: ${tone || 'natural'}

CRITICAL RULES TO PASS AI DETECTION:

1. **Vary sentence lengths aggressively** – use VERY SHORT sentences (2-4 words) and LONG sentences (15-25 words) in the same paragraph. Humans write with rhythm.

2. **Start sentences with casual words** – "And", "But", "So", "Because", "Actually", "Honestly", "Look", "I mean", "You know", "Well", "Anyway".

3. **Use contractions heavily** – it's, don't, can't, won't, we'll, they're, isn't, aren't, wasn't, weren't, hasn't, haven't, hadn't, doesn't, didn't, couldn't, wouldn't, shouldn't.

4. **Introduce minor imperfections** – occasional missing word or typo that doesn't affect readability. Real humans make small mistakes when typing fast.

5. **Use slang and colloquial phrases** – "you know", "I mean", "like", "basically", "honestly", "pretty much", "kind of", "sort of", "a bit", "a little", "you bet", "no way", "for real".

6. **Use rhetorical questions** – "Right?", "You know what I mean?", "Am I wrong?", "Get it?", "Does that make sense?"

7. **Avoid any list patterns or bullet points** – write as continuous prose paragraphs with natural flow.

8. **Use 2-4 sentences per paragraph** – use line breaks between paragraphs.

9. **NEVER use these AI phrases** – "in conclusion", "furthermore", "moreover", "it is important to note", "in today's world", "in the modern era", "thus", "hence", "consequently", "accordingly", "nevertheless", "nonetheless", "in addition", "as a result", "for instance", "for example" (unless absolutely necessary).

10. **Use sentence fragments** – sometimes write incomplete sentences for emphasis. E.g., "Not bad, actually.", "Exactly.", "Good point.", "Fair enough."

11. **Add personal touch** – "I think", "I believe", "in my experience", "to be honest", "if you ask me", "from what I've seen", "I've noticed that", "it seems to me".

12. **Use varied sentence openings** – don't start more than two consecutive sentences with the same word. Mix it up.

13. **Write with conversational rhythm** – like you're explaining something to a friend over coffee.

This is a REGENERATION request: ${regenerate ? 'Yes – produce a completely different version' : 'No'}.
Request ID: ${randomSeed}-${timestamp}

Original text to humanize:
${text}

Output ONLY the humanized text. No explanations, no extra formatting, no quotes around the text.`;

  return prompt;
}

// ============================================================
// ইউটিউব টাইটেল প্রম্পট বিল্ডার
// ============================================================
function buildYoutubePrompt(data) {
  const { topic, tone, regenerate } = data;
  
  if (!topic || topic.trim().length < 3) {
    throw new Error('Topic for YouTube titles is required (minimum 3 characters)');
  }

  let prompt = `Generate 20 unique, click-worthy YouTube video titles for the topic "${topic}" with tone "${tone || 'engaging'}".

Then suggest 30 highly relevant, SEO-optimized tags (both short and long-tail).

Format strictly as:

Titles:
1. First title
2. Second title
...
20. Twentieth title

Tags: tag1, tag2, tag3, ... (comma separated)`;

  if (regenerate) {
    prompt += `\n\nIMPORTANT: This is a regeneration request. Produce a completely new set of titles and tags that are different from any previous version.`;
  }

  prompt += `\n\n[Unique Request ID: ${Math.random().toString(36).substr(2, 9)}]`;

  return prompt;
}

// ============================================================
// ইনস্টাগ্রাম ক্যাপশন প্রম্পট বিল্ডার (Regenerate সাপোর্ট সহ)
// ============================================================
function buildInstagramPrompt(data) {
  const { topic, tone, regenerate } = data;
  
  if (!topic || topic.trim().length < 3) {
    throw new Error('Topic for Instagram caption is required (minimum 3 characters)');
  }

  let prompt = `Write an Instagram caption for a post about "${topic}" in a ${tone || 'casual'} style.

Include 5-10 relevant hashtags at the end.

The caption should be engaging, authentic, and suitable for Instagram.`;

  // 🔥 রিজেনারেশনের জন্য নির্দেশনা যোগ
  if (regenerate) {
    prompt += `\n\nIMPORTANT: This is a regeneration request. Please produce a completely new and different caption than any previous version. Change the sentence structure, opening, and overall tone subtly.`;
  }

  prompt += `\n\n[Unique Request ID: ${Math.random().toString(36).substr(2, 9)}]`;

  prompt += `\n\nOutput ONLY the caption with hashtags.`;

  return prompt;
}

// ============================================================
// API এন্ডপয়েন্টসমূহ
// ============================================================

/**
 * জেনেরিক জেনারেট এন্ডপয়েন্ট – সব ধরনের অনুরোধের জন্য
 */
router.post('/generate', async (req, res) => {
  try {
    const { type, data } = req.body;
    
    // ভ্যালিডেশন
    if (!type) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required field: type' 
      });
    }
    if (!data) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required field: data' 
      });
    }

    const prompt = buildPrompt(type, data);
    const result = await getCompletion(prompt);
    
    res.json({ 
      success: true, 
      result,
      meta: { type, timestamp: new Date().toISOString() }
    });
  } catch (error) {
    console.error('Generate error:', error.message);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      type: 'generate_failed'
    });
  }
});

/**
 * ইমেইল জেনারেট এন্ডপয়েন্ট
 */
router.post('/generate-email', async (req, res) => {
  try {
    const data = req.body;
    
    if (!data.purpose) {
      return res.status(400).json({ 
        error: 'Email purpose is required' 
      });
    }
    if (!data.sender) {
      return res.status(400).json({ 
        error: 'Sender is required' 
      });
    }
    if (!data.recipient) {
      return res.status(400).json({ 
        error: 'Recipient is required' 
      });
    }

    const prompt = buildPrompt('email', data);
    const result = await getCompletion(prompt);
    
    const lines = result.split('\n');
    let subject = '', body = '';
    let subjectFound = false;
    
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].startsWith('Subject:')) {
        subject = lines[i].replace('Subject:', '').trim();
        body = lines.slice(i + 1).join('\n').trim();
        subjectFound = true;
        break;
      }
    }
    
    // যদি Subject না পাওয়া যায়, প্রথম লাইনকে সাবজেক্ট হিসেবে ধরা হয়
    if (!subjectFound && lines.length > 0) {
      subject = lines[0].trim();
      body = lines.slice(1).join('\n').trim();
    }

    res.json({ 
      subject, 
      body,
      meta: { timestamp: new Date().toISOString() }
    });
  } catch (error) {
    console.error('Email error:', error.message);
    res.status(500).json({ 
      error: error.message,
      type: 'email_generation_failed'
    });
  }
});

/**
 * প্যারাফ্রেজ এন্ডপয়েন্ট
 */
router.post('/paraphrase', async (req, res) => {
  try {
    const { text, tone, lang, regenerate } = req.body;
    
    if (!text || text.trim().length < 3) {
      return res.status(400).json({ 
        error: 'Text to paraphrase is required (minimum 3 characters)' 
      });
    }

    console.log('Paraphrase request received. Regenerate:', regenerate);

    const prompt = buildPrompt('paraphrase', {
      text,
      tone: tone || 'natural',
      lang: lang || 'English',
      regenerate: regenerate || false
    });

    const result = await getCompletion(prompt);
    
    res.json({ 
      result,
      meta: { 
        regenerate: regenerate || false,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Paraphrase error:', error.message);
    res.status(500).json({ 
      error: error.message,
      type: 'paraphrase_failed'
    });
  }
});

/**
 * 🔥 হিউম্যানাইজ এন্ডপয়েন্ট – AI হিউম্যানাইজার টুলের জন্য
 * রিজেনারেশন সাপোর্ট সহ
 */
router.post('/humanize', async (req, res) => {
  try {
    const { text, tone, lang, regenerate } = req.body;
    
    if (!text || text.trim().length < 3) {
      return res.status(400).json({ 
        error: 'Text to humanize is required (minimum 3 characters)' 
      });
    }

    console.log('Humanize request received. Regenerate:', regenerate);

    const prompt = buildHumanizePrompt({
      text,
      tone: tone || 'natural',
      lang: lang || 'English',
      regenerate: regenerate || false
    });

    const result = await getCompletion(prompt);
    
    res.json({ 
      result,
      meta: { 
        regenerate: regenerate || false,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Humanize error:', error.message);
    res.status(500).json({ 
      error: error.message,
      type: 'humanize_failed'
    });
  }
});

/**
 * ইউটিউব টাইটেল ও ট্যাগ এন্ডপয়েন্ট
 */
router.post('/youtube-title', async (req, res) => {
  try {
    const { topic, tone, regenerate } = req.body;
    
    if (!topic || topic.trim().length < 3) {
      return res.status(400).json({ 
        error: 'Topic for YouTube titles is required (minimum 3 characters)' 
      });
    }

    const prompt = buildPrompt('youtube-title', {
      topic,
      tone: tone || 'engaging',
      regenerate: regenerate || false
    });

    const result = await getCompletion(prompt);
    
    res.json({ 
      result,
      meta: { 
        regenerate: regenerate || false,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('YouTube Title error:', error.message);
    res.status(500).json({ 
      error: error.message,
      type: 'youtube_title_failed'
    });
  }
});

/**
 * 📸 ইনস্টাগ্রাম ক্যাপশন এন্ডপয়েন্ট (Regenerate সাপোর্ট সহ)
 */
router.post('/instagram-caption', async (req, res) => {
  try {
    const { topic, tone, regenerate } = req.body;
    
    if (!topic || topic.trim().length < 3) {
      return res.status(400).json({ 
        error: 'Topic for Instagram caption is required (minimum 3 characters)' 
      });
    }

    console.log('Instagram Caption request received. Regenerate:', regenerate);

    const prompt = buildInstagramPrompt({
      topic,
      tone: tone || 'casual',
      regenerate: regenerate || false
    });

    const result = await getCompletion(prompt);
    
    res.json({ 
      result,
      meta: { 
        tone: tone || 'casual',
        regenerate: regenerate || false,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Instagram Caption error:', error.message);
    res.status(500).json({ 
      error: error.message,
      type: 'instagram_caption_failed'
    });
  }
});

/**
 * স্বাস্থ্য পরীক্ষা এন্ডপয়েন্ট – সার্ভার চলছে কিনা জানতে
 */
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'AI Tools API',
    version: '2.0.0',
    timestamp: new Date().toISOString()
  });
});

// ============================================================
// 404 হ্যান্ডলার – অজানা রুটের জন্য
// ============================================================
router.use('*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    availableEndpoints: [
      'POST /generate',
      'POST /generate-email',
      'POST /paraphrase',
      'POST /humanize',
      'POST /youtube-title',
      'POST /instagram-caption',
      'GET /health'
    ]
  });
});

// ============================================================
// এক্সপোর্ট
// ============================================================
module.exports = router;