const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const arService = require('../services/arService');

const router = express.Router();

router.use(authenticateToken);

/**
 * Get QR code for a tool
 * GET /api/ar/qr-code/:toolId?location=gym_location
 */
router.get('/qr-code/:toolId', async (req, res) => {
  try {
    const { toolId } = req.params;
    const { location } = req.query;

    const qrCode = await arService.generateQRCode(toolId, location || 'main_gym');

    res.json(qrCode);
  } catch (error) {
    console.error('Generate QR code error:', error);
    res.status(500).json({ error: 'Failed to generate QR code' });
  }
});

/**
 * Get AR preview data
 * GET /api/ar/preview/:toolId
 */
router.get('/preview/:toolId', async (req, res) => {
  try {
    const { toolId } = req.params;
    const previewData = await arService.getARPreviewData(toolId);

    res.json(previewData);
  } catch (error) {
    console.error('Get AR preview error:', error);
    res.status(500).json({ error: 'Failed to get AR preview' });
  }
});

/**
 * Scan QR code
 * POST /api/ar/scan
 */
router.post('/scan', async (req, res) => {
  try {
    const { qr_data } = req.body;

    if (!qr_data) {
      return res.status(400).json({ error: 'Missing required field: qr_data' });
    }

    const result = await arService.scanQRCode(qr_data);

    res.json(result);
  } catch (error) {
    console.error('Scan QR code error:', error);
    res.status(500).json({ error: 'Failed to scan QR code' });
  }
});

module.exports = router;

