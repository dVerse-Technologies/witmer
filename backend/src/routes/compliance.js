const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const complianceService = require('../services/complianceService');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * Request data deletion (GDPR Right to Erasure)
 * POST /api/compliance/delete-request
 */
router.post('/delete-request', async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await complianceService.requestDataDeletion(userId);

    res.json(result);
  } catch (error) {
    console.error('Data deletion request error:', error);
    res.status(500).json({ error: 'Failed to process deletion request' });
  }
});

/**
 * Get user's consent history
 * GET /api/compliance/consent-history
 */
router.get('/consent-history', async (req, res) => {
  try {
    const userId = req.user.id;

    const history = await complianceService.getUserConsentHistory(userId);

    res.json({ consentHistory: history });
  } catch (error) {
    console.error('Get consent history error:', error);
    res.status(500).json({ error: 'Failed to get consent history' });
  }
});

/**
 * Revoke consent
 * POST /api/compliance/revoke-consent
 */
router.post('/revoke-consent', async (req, res) => {
  try {
    const { consent_type } = req.body;
    const userId = req.user.id;

    if (!consent_type) {
      return res.status(400).json({ error: 'consent_type is required' });
    }

    const result = await complianceService.revokeConsent(userId, consent_type);

    res.json(result);
  } catch (error) {
    console.error('Revoke consent error:', error);
    res.status(500).json({ error: 'Failed to revoke consent' });
  }
});

/**
 * Check consent status
 * GET /api/compliance/consent/:consent_type
 */
router.get('/consent/:consent_type', async (req, res) => {
  try {
    const { consent_type } = req.params;
    const userId = req.user.id;

    const hasGivenConsent = await complianceService.hasConsent(userId, consent_type);

    res.json({ 
      consent_type,
      has_consent: hasGivenConsent 
    });
  } catch (error) {
    console.error('Check consent error:', error);
    res.status(500).json({ error: 'Failed to check consent' });
  }
});

module.exports = router;

