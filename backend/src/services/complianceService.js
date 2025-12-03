const { query } = require('../utils/database');

/**
 * GDPR Compliance Service
 * Handles data deletion requests, consent management, and compliance workflows
 */

/**
 * Request data deletion (Right to Erasure - GDPR Article 17)
 * Schedules deletion within 48 hours
 */
async function requestDataDeletion(userId, requestedByUserId = null) {
  try {
    // Check if there's already a pending request
    const existingRequest = await query(
      `SELECT id, status FROM data_deletion_requests 
       WHERE user_id = $1 AND status IN ('pending', 'processing')`,
      [userId]
    );

    if (existingRequest.rows.length > 0) {
      return {
        success: false,
        message: 'A deletion request is already pending or processing',
        requestId: existingRequest.rows[0].id
      };
    }

    // Create deletion request - schedule for 48 hours from now
    const scheduledDeletionAt = new Date();
    scheduledDeletionAt.setHours(scheduledDeletionAt.getHours() + 48);

    const result = await query(
      `INSERT INTO data_deletion_requests 
       (user_id, requested_at, status, scheduled_deletion_at, requested_by_user_id)
       VALUES ($1, NOW(), 'pending', $2, $3)
       RETURNING id, scheduled_deletion_at`,
      [userId, scheduledDeletionAt, requestedByUserId || userId]
    );

    return {
      success: true,
      message: 'Data deletion request submitted. Your data will be deleted within 48 hours.',
      requestId: result.rows[0].id,
      scheduledDeletionAt: result.rows[0].scheduled_deletion_at
    };
  } catch (error) {
    console.error('Error requesting data deletion:', error);
    throw error;
  }
}

/**
 * Process pending deletion requests (should be run by a scheduled job)
 * Deletes all user data from the system
 */
async function processDeletionRequest(requestId) {
  try {
    // Get the request
    const requestResult = await query(
      'SELECT * FROM data_deletion_requests WHERE id = $1',
      [requestId]
    );

    if (requestResult.rows.length === 0) {
      throw new Error('Deletion request not found');
    }

    const request = requestResult.rows[0];

    if (request.status !== 'pending' && request.status !== 'processing') {
      return { success: false, message: 'Request is not in a processable state' };
    }

    // Check if it's time to process (48 hours have passed)
    if (new Date() < new Date(request.scheduled_deletion_at)) {
      return { success: false, message: '48-hour waiting period has not elapsed' };
    }

    // Update status to processing
    await query(
      'UPDATE data_deletion_requests SET status = $1 WHERE id = $2',
      ['processing', requestId]
    );

    const userId = request.user_id;

    // Delete all user data (CASCADE will handle related records)
    // Note: This is a comprehensive deletion - all related data will be removed
    // due to CASCADE constraints in the database schema
    
    // Delete user (this will cascade to all related tables)
    await query('DELETE FROM users WHERE id = $1', [userId]);

    // Update request status to completed
    await query(
      `UPDATE data_deletion_requests 
       SET status = 'completed', completed_at = NOW() 
       WHERE id = $1`,
      [requestId]
    );

    return {
      success: true,
      message: 'User data deleted successfully'
    };
  } catch (error) {
    console.error('Error processing deletion request:', error);
    
    // Update request status to failed
    await query(
      `UPDATE data_deletion_requests 
       SET status = 'failed', error_message = $1 
       WHERE id = $2`,
      [error.message, requestId]
    );

    throw error;
  }
}

/**
 * Get all pending deletion requests (for admin/scheduled job)
 */
async function getPendingDeletionRequests() {
  try {
    const result = await query(
      `SELECT dr.*, u.email 
       FROM data_deletion_requests dr
       LEFT JOIN users u ON dr.user_id = u.id
       WHERE dr.status = 'pending' 
       AND dr.scheduled_deletion_at <= NOW()
       ORDER BY dr.scheduled_deletion_at ASC`
    );

    return result.rows;
  } catch (error) {
    console.error('Error getting pending deletion requests:', error);
    throw error;
  }
}

/**
 * Record user consent
 */
async function recordConsent(userId, consentType, consentPurpose, ipAddress = null, userAgent = null) {
  try {
    await query(
      `INSERT INTO consent_tracking 
       (user_id, consent_type, consent_given, consent_purpose, ip_address, user_agent, consented_at)
       VALUES ($1, $2, true, $3, $4, $5, NOW())
       ON CONFLICT (user_id, consent_type) 
       DO UPDATE SET 
         consent_given = true,
         consent_purpose = EXCLUDED.consent_purpose,
         ip_address = EXCLUDED.ip_address,
         user_agent = EXCLUDED.user_agent,
         consented_at = NOW(),
         revoked_at = NULL`,
      [userId, consentType, consentPurpose, ipAddress, userAgent]
    );

    return { success: true, message: 'Consent recorded' };
  } catch (error) {
    console.error('Error recording consent:', error);
    throw error;
  }
}

/**
 * Revoke user consent
 */
async function revokeConsent(userId, consentType) {
  try {
    await query(
      `UPDATE consent_tracking 
       SET consent_given = false, revoked_at = NOW()
       WHERE user_id = $1 AND consent_type = $2`,
      [userId, consentType]
    );

    return { success: true, message: 'Consent revoked' };
  } catch (error) {
    console.error('Error revoking consent:', error);
    throw error;
  }
}

/**
 * Check if user has given consent for a specific type
 */
async function hasConsent(userId, consentType) {
  try {
    const result = await query(
      `SELECT consent_given, revoked_at 
       FROM consent_tracking 
       WHERE user_id = $1 AND consent_type = $2`,
      [userId, consentType]
    );

    if (result.rows.length === 0) {
      return false;
    }

    const consent = result.rows[0];
    return consent.consent_given && !consent.revoked_at;
  } catch (error) {
    console.error('Error checking consent:', error);
    return false; // Default to no consent if error
  }
}

/**
 * Get user's consent history
 */
async function getUserConsentHistory(userId) {
  try {
    const result = await query(
      `SELECT consent_type, consent_given, consent_purpose, 
              consented_at, revoked_at
       FROM consent_tracking 
       WHERE user_id = $1
       ORDER BY consented_at DESC`,
      [userId]
    );

    return result.rows;
  } catch (error) {
    console.error('Error getting consent history:', error);
    throw error;
  }
}

module.exports = {
  requestDataDeletion,
  processDeletionRequest,
  getPendingDeletionRequests,
  recordConsent,
  revokeConsent,
  hasConsent,
  getUserConsentHistory
};

