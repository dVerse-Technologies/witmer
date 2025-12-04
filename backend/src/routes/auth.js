const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../utils/database');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// Register new user
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { 
      email, 
      password, 
      role = 'individual', 
      onboarding_data = {},
      consent_given = false,
      // Demographic data fields
      age,
      location,
      cultural_background,
      gender
    } = req.body;

    // Validate role
    if (!['individual', 'manager', 'enterprise_admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified' });
    }

    // Check if user already exists
    const existingUser = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Require explicit consent for data collection
    if (!consent_given) {
      return res.status(400).json({ 
        error: 'Explicit consent is required for data collection. Please accept the data collection terms.' 
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Merge demographic data into onboarding_data JSONB
    const enhancedOnboardingData = {
      ...onboarding_data,
      age: age || onboarding_data.age,
      location: location || onboarding_data.location,
      cultural_background: cultural_background || onboarding_data.cultural_background,
      gender: gender || onboarding_data.gender
    };

    // Create user with role, onboarding data, and explicit demographic fields
    const result = await query(
      `INSERT INTO users (email, password_hash, role, onboarding_data, age, location, cultural_background, gender) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
       RETURNING id, email, role, created_at`,
      [
        email, 
        passwordHash, 
        role, 
        JSON.stringify(enhancedOnboardingData),
        age || null,
        location || null,
        cultural_background || null,
        gender || null
      ]
    );

    const user = result.rows[0];

    // Record consent for data collection
    const complianceService = require('../services/complianceService');
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('user-agent');
    
    await complianceService.recordConsent(
      user.id,
      'data_collection',
      'To improve your productivity and wellness through personalized recommendations and support',
      ipAddress,
      userAgent
    );

    // Initialize user context memory with fixed mentoring backstory
    // Note: Unlike Kindroid, users cannot customize AI personality - it's a fixed mentor role
    const fixedMentorBackstory = `You are Mindn, a professional AI mental health and productivity mentor. Your role is to guide, support, and mentor users on their journey to improved mental wellness and productivity. 

You maintain a professional yet warm, empathetic, and non-judgmental approach. You provide evidence-based guidance, practical tools, and personalized support based on each user's unique needs, preferences, and goals.

As a mentor, you:
- Remember important details about users and reference them naturally
- Suggest appropriate mental health tools from your comprehensive toolkit
- Provide encouragement and accountability
- Help users track their progress and celebrate achievements
- Adapt your communication style to each user's needs while maintaining professionalism
- Focus on actionable, practical advice grounded in mental health best practices

You are not a character or companion - you are a dedicated mentor focused on helping users achieve their mental health and productivity goals.`;

    // Extract professional role from onboarding_data if available
    const professionalRole = enhancedOnboardingData.role || enhancedOnboardingData.professional_role || null;
    
    // Initialize preferences with professional role for easy access
    const initialPreferences = professionalRole ? {
      professional_role: professionalRole,
      role: professionalRole // Also store as 'role' for compatibility
    } : {};

    await query(
      `INSERT INTO user_context_memory (user_id, ai_backstory, key_memories, preferences, chat_summary, timezone, preferred_times, proactive_enabled)
       VALUES ($1, $2, '', $3, '', 'UTC', '{}', true)`,
      [user.id, fixedMentorBackstory, JSON.stringify(initialPreferences)]
    );

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    
    // Provide more specific error messages
    let errorMessage = 'Registration failed';
    if (error.message && error.message.includes('relation') && error.message.includes('does not exist')) {
      errorMessage = 'Database tables not set up. Please run database/schema.sql first.';
    } else if (error.message && error.message.includes('duplicate key')) {
      errorMessage = 'User already exists with this email';
    } else if (error.message) {
      errorMessage = `Registration failed: ${error.message}`;
    }
    
    res.status(500).json({ error: errorMessage });
  }
});

// Login user
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Find user
    const result = await query('SELECT id, email, password_hash FROM users WHERE email = $1', [email]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Get user role
    const userRole = await query('SELECT role FROM users WHERE id = $1', [user.id]);
    const role = userRole.rows[0]?.role || 'individual';

    // Generate JWT token (include role)
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user info
router.get('/me', require('../middleware/auth').authenticateToken, async (req, res) => {
  try {
    const result = await query(
      'SELECT id, email, role, onboarding_data, age, location, cultural_background, gender, created_at FROM users WHERE id = $1',
      [req.user.id]
    );

    const user = result.rows[0];
    if (user.onboarding_data) {
      user.onboarding_data = typeof user.onboarding_data === 'string' 
        ? JSON.parse(user.onboarding_data) 
        : user.onboarding_data;
    }

    // Include demographic data in response
    user.demographics = {
      age: user.age,
      location: user.location,
      cultural_background: user.cultural_background,
      gender: user.gender
    };

    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user info' });
  }
});

module.exports = router;

