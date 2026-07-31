const express = require('express');
const { exec } = require('child_process');
const path = require('path');
const upload = require('../config/multer');
const { auth } = require('../middleware/auth');

const router = express.Router();
const aiServicePath = path.join(__dirname, '../services/ai_service.py');

// POST /api/ai/classify - Classify an uploaded e-waste image
router.post('/classify', auth, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image file uploaded' });
    }

    const imagePath = req.file.path;
    // Escape path for windows command line
    const escapedPath = imagePath.replace(/\\/g, '\\\\');

    // Run python classifier
    exec(`python "${aiServicePath}" classify "${escapedPath}"`, (error, stdout, stderr) => {
      if (error) {
        console.error('Python execution error:', error);
        // Fallback response in node if python fails completely
        return res.json({
          predictedCategory: 'Other',
          predictionConfidence: 0.5,
          message: 'Classifier fallback triggered (process error)'
        });
      }

      try {
        const result = JSON.parse(stdout.trim());
        res.json(result);
      } catch (parseError) {
        console.error('Failed to parse Python output:', stdout, parseError);
        res.json({
          predictedCategory: 'Other',
          predictionConfidence: 0.5,
          message: 'Classifier fallback triggered (parse error)'
        });
      }
    });
  } catch (err) {
    console.error('Classify endpoint error:', err);
    res.status(500).json({ message: 'Internal server error during classification' });
  }
});

// POST /api/ai/value-predict - Predict value of e-waste device
router.post('/value-predict', auth, (req, res) => {
  try {
    const { deviceCategory, brand, age, condition } = req.body;

    if (!deviceCategory || !brand || age === undefined || !condition) {
      return res.status(400).json({ message: 'Missing fields for value prediction' });
    }

    // Escape arguments for safety
    const safeCategory = deviceCategory.replace(/[^a-zA-Z]/g, '');
    const safeBrand = brand.replace(/[^a-zA-Z0-9 ]/g, '');
    const safeAge = parseFloat(age) || 1;
    const safeCondition = condition.replace(/[^a-zA-Z]/g, '');

    // Run python regressor
    exec(`python "${aiServicePath}" predict-value "${safeCategory}" "${safeBrand}" "${safeAge}" "${safeCondition}"`, (error, stdout, stderr) => {
      if (error) {
        console.error('Python execution error:', error);
        return res.status(500).json({ message: 'Error running value predictor' });
      }

      try {
        const result = JSON.parse(stdout.trim());
        res.json(result);
      } catch (parseError) {
        console.error('Failed to parse Python output:', stdout, parseError);
        res.status(500).json({ message: 'Error parsing value prediction output' });
      }
    });
  } catch (err) {
    console.error('Value predict endpoint error:', err);
    res.status(500).json({ message: 'Internal server error during value prediction' });
  }
});

module.exports = router;
