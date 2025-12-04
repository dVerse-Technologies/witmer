const { query } = require('../utils/database');

/**
 * Activity Templates Service
 * Saves and reuses successful activity combinations based on role + problem type + outcome
 */

/**
 * Save an activity template when a user successfully resolves a problem
 * @param {number} userId - User ID who created the template
 * @param {string} role - User's role (e.g., 'SALES', 'HR', 'ENGINEERING')
 * @param {string} problemType - Type of problem resolved
 * @param {Object} zoneMapping - Mapping of zones to activities
 * @param {Array} toolSequence - Sequence of tools used
 * @param {Object} outcomeMetrics - Outcome data (e.g., { resolved: true, time_to_resolve: 14 })
 * @returns {Object} Created template
 */
async function saveActivityTemplate(userId, role, problemType, zoneMapping, toolSequence, outcomeMetrics = {}) {
  try {
    // Check if similar template already exists
    const existingResult = await query(
      `SELECT id, usage_count, success_rate FROM activity_templates 
       WHERE role = $1 AND problem_type = $2 
       LIMIT 1`,
      [role, problemType]
    );

    if (existingResult.rows.length > 0) {
      // Update existing template
      const existing = existingResult.rows[0];
      const newUsageCount = existing.usage_count + 1;
      
      // Recalculate success rate (simple average for now)
      const newSuccessRate = outcomeMetrics.resolved 
        ? ((existing.success_rate * existing.usage_count) + 100) / newUsageCount
        : existing.success_rate;

      const result = await query(
        `UPDATE activity_templates 
         SET zone_mapping = $1, 
             tool_sequence = $2, 
             outcome_metrics = $3,
             success_rate = $4,
             usage_count = $5,
             updated_at = NOW()
         WHERE id = $6
         RETURNING *`,
        [
          JSON.stringify(zoneMapping),
          JSON.stringify(toolSequence),
          JSON.stringify(outcomeMetrics),
          newSuccessRate,
          newUsageCount,
          existing.id
        ]
      );

      return result.rows[0];
    } else {
      // Create new template
      const initialSuccessRate = outcomeMetrics.resolved ? 100 : 0;
      
      const result = await query(
        `INSERT INTO activity_templates 
         (role, problem_type, zone_mapping, tool_sequence, outcome_metrics, success_rate, usage_count, created_by_user_id)
         VALUES ($1, $2, $3, $4, $5, $6, 1, $7)
         RETURNING *`,
        [
          role,
          problemType,
          JSON.stringify(zoneMapping),
          JSON.stringify(toolSequence),
          JSON.stringify(outcomeMetrics),
          initialSuccessRate,
          userId
        ]
      );

      return result.rows[0];
    }
  } catch (error) {
    console.error('Save activity template error:', error);
    throw error;
  }
}

/**
 * Find matching templates for a user's problem
 * @param {string} role - User's role
 * @param {string} problemType - Type of problem
 * @param {Object} demographics - User demographics (optional, for better matching)
 * @param {number} limit - Maximum number of templates to return
 * @returns {Array} Matching templates sorted by success rate
 */
async function findMatchingTemplates(role, problemType, demographics = {}, limit = 5) {
  try {
    // First try exact match
    let result = await query(
      `SELECT * FROM activity_templates 
       WHERE role = $1 AND problem_type = $2
       ORDER BY success_rate DESC, usage_count DESC
       LIMIT $3`,
      [role, problemType, limit]
    );

    // If no exact match, try role-only match
    if (result.rows.length === 0) {
      result = await query(
        `SELECT * FROM activity_templates 
         WHERE role = $1
         ORDER BY success_rate DESC, usage_count DESC
         LIMIT $2`,
        [role, limit]
      );
    }

    // Parse JSONB fields
    const templates = result.rows.map(row => ({
      ...row,
      zone_mapping: typeof row.zone_mapping === 'string' 
        ? JSON.parse(row.zone_mapping) 
        : row.zone_mapping,
      tool_sequence: typeof row.tool_sequence === 'string'
        ? JSON.parse(row.tool_sequence)
        : row.tool_sequence,
      outcome_metrics: typeof row.outcome_metrics === 'string'
        ? JSON.parse(row.outcome_metrics)
        : row.outcome_metrics
    }));

    return templates;
  } catch (error) {
    console.error('Find matching templates error:', error);
    throw error;
  }
}

/**
 * Update template success rate based on new outcome
 * @param {number} templateId - Template ID
 * @param {Object} outcome - New outcome data
 */
async function updateTemplateSuccessRate(templateId, outcome) {
  try {
    const templateResult = await query(
      'SELECT success_rate, usage_count FROM activity_templates WHERE id = $1',
      [templateId]
    );

    if (templateResult.rows.length === 0) {
      throw new Error('Template not found');
    }

    const template = templateResult.rows[0];
    const newUsageCount = template.usage_count + 1;
    
    // Recalculate success rate
    const currentSuccessTotal = template.success_rate * template.usage_count;
    const newSuccessValue = outcome.resolved ? 100 : 0;
    const newSuccessRate = (currentSuccessTotal + newSuccessValue) / newUsageCount;

    await query(
      `UPDATE activity_templates 
       SET success_rate = $1, 
           usage_count = $2,
           updated_at = NOW()
       WHERE id = $3`,
      [newSuccessRate, newUsageCount, templateId]
    );

    return { success_rate: newSuccessRate, usage_count: newUsageCount };
  } catch (error) {
    console.error('Update template success rate error:', error);
    throw error;
  }
}

/**
 * Rank templates by success rate and outcome achievement
 * @param {Array} templates - Array of template objects
 * @returns {Array} Sorted templates
 */
function rankTemplatesBySuccess(templates) {
  return templates.sort((a, b) => {
    // Primary sort: success rate
    if (b.success_rate !== a.success_rate) {
      return b.success_rate - a.success_rate;
    }
    // Secondary sort: usage count (more usage = more validated)
    return b.usage_count - a.usage_count;
  });
}

/**
 * Get template by ID
 * @param {number} templateId - Template ID
 * @returns {Object} Template object
 */
async function getTemplateById(templateId) {
  try {
    const result = await query(
      'SELECT * FROM activity_templates WHERE id = $1',
      [templateId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const template = result.rows[0];
    return {
      ...template,
      zone_mapping: typeof template.zone_mapping === 'string'
        ? JSON.parse(template.zone_mapping)
        : template.zone_mapping,
      tool_sequence: typeof template.tool_sequence === 'string'
        ? JSON.parse(template.tool_sequence)
        : template.tool_sequence,
      outcome_metrics: typeof template.outcome_metrics === 'string'
        ? JSON.parse(template.outcome_metrics)
        : template.outcome_metrics
    };
  } catch (error) {
    console.error('Get template by ID error:', error);
    throw error;
  }
}

module.exports = {
  saveActivityTemplate,
  findMatchingTemplates,
  updateTemplateSuccessRate,
  rankTemplatesBySuccess,
  getTemplateById
};

