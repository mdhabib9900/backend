const express = require('express');
const router = express.Router();
const Tesseract = require('tesseract.js');

router.post('/image-to-text', async (req, res) => {
  try {
    const { imageUrl } = req.body; // or base64 data
    const { data: { text } } = await Tesseract.recognize(
      imageUrl,
      'eng',
      { logger: m => console.log(m) }
    );
    res.json({ success: true, text });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;