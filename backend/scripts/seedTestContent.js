/**
 * Seed Test Content
 * Creates sample content for testing Phase 3 features
 */

require('dotenv').config();
const { query } = require('../src/utils/database');

async function seedTestContent() {
  console.log('🌱 Seeding test content...\n');

  const testContent = [
    {
      content_type: 'program',
      title: 'Stress Management Program',
      description: 'A comprehensive 4-week program to help you manage stress and build resilience. Learn practical techniques for handling daily stressors.',
      category: 'wellness',
      difficulty_level: 'beginner',
      duration_minutes: 120,
      tags: ['stress', 'anxiety', 'wellness', 'resilience'],
      content_data: {
        sections: [
          { title: 'Week 1: Understanding Stress', description: 'Learn about stress and its effects', duration: 30 },
          { title: 'Week 2: Coping Strategies', description: 'Develop practical coping mechanisms', duration: 30 },
          { title: 'Week 3: Building Resilience', description: 'Strengthen your ability to bounce back', duration: 30 },
          { title: 'Week 4: Long-term Maintenance', description: 'Maintain your progress', duration: 30 }
        ]
      }
    },
    {
      content_type: 'masterclass',
      title: 'Mindfulness for Beginners',
      description: 'Learn the fundamentals of mindfulness meditation and how to incorporate it into your daily life.',
      category: 'wellness',
      difficulty_level: 'beginner',
      duration_minutes: 60,
      tags: ['mindfulness', 'meditation', 'wellness', 'beginner'],
      content_data: {
        sections: [
          { title: 'Introduction to Mindfulness', description: 'What is mindfulness?', duration: 15 },
          { title: 'Basic Techniques', description: 'Learn basic meditation techniques', duration: 20 },
          { title: 'Daily Practice', description: 'How to practice daily', duration: 15 },
          { title: 'Q&A Session', description: 'Answer common questions', duration: 10 }
        ]
      }
    },
    {
      content_type: 'tool',
      title: '4-7-8 Breathing Exercise',
      description: 'A simple breathing technique to help reduce anxiety and promote relaxation. Perfect for quick stress relief.',
      category: 'anxiety',
      difficulty_level: 'beginner',
      duration_minutes: 5,
      tags: ['breathing', 'anxiety', 'relaxation', 'quick'],
      content_data: {
        instructions: [
          'Exhale completely through your mouth',
          'Inhale through your nose for 4 counts',
          'Hold your breath for 7 counts',
          'Exhale through your mouth for 8 counts',
          'Repeat 4 times'
        ]
      }
    },
    {
      content_type: 'program',
      title: 'Sleep Improvement Program',
      description: 'A 3-week program designed to help you establish healthy sleep patterns and improve sleep quality.',
      category: 'sleep',
      difficulty_level: 'intermediate',
      duration_minutes: 90,
      tags: ['sleep', 'insomnia', 'wellness', 'health'],
      content_data: {
        sections: [
          { title: 'Week 1: Sleep Hygiene', description: 'Establish healthy sleep habits', duration: 30 },
          { title: 'Week 2: Relaxation Techniques', description: 'Learn techniques to fall asleep faster', duration: 30 },
          { title: 'Week 3: Maintenance', description: 'Maintain your improved sleep', duration: 30 }
        ]
      }
    },
    {
      content_type: 'masterclass',
      title: 'Building Self-Confidence',
      description: 'Learn strategies to build and maintain self-confidence in both personal and professional settings.',
      category: 'personal-growth',
      difficulty_level: 'intermediate',
      duration_minutes: 75,
      tags: ['confidence', 'self-esteem', 'personal-growth', 'motivation'],
      content_data: {
        sections: [
          { title: 'Understanding Confidence', description: 'What is self-confidence?', duration: 20 },
          { title: 'Building Blocks', description: 'Key components of confidence', duration: 25 },
          { title: 'Practical Exercises', description: 'Hands-on confidence building', duration: 30 }
        ]
      }
    },
    {
      content_type: 'tool',
      title: 'Progressive Muscle Relaxation',
      description: 'A relaxation technique that involves tensing and releasing different muscle groups to reduce physical tension.',
      category: 'relaxation',
      difficulty_level: 'beginner',
      duration_minutes: 10,
      tags: ['relaxation', 'tension', 'stress', 'physical'],
      content_data: {
        instructions: [
          'Start with your toes - tense for 5 seconds, then relax',
          'Move to your calves - tense and relax',
          'Continue up your body, tensing and relaxing each muscle group',
          'Finish with your face and head',
          'Take deep breaths throughout'
        ]
      }
    },
    {
      content_type: 'micro_habit',
      title: 'Morning Gratitude',
      description: 'Start your day by writing down 3 things you\'re grateful for. Takes just 1 minute but sets a positive tone for the day.',
      category: 'gratitude',
      difficulty_level: 'beginner',
      duration_minutes: 1,
      tags: ['gratitude', 'positivity', 'morning', 'quick'],
      content_data: {
        instructions: [
          'Each morning, write down 3 things you\'re grateful for',
          'They can be big or small',
          'Be specific and genuine',
          'Reflect on why you\'re grateful for each'
        ]
      }
    },
    {
      content_type: 'program',
      title: 'Anxiety Management Program',
      description: 'A comprehensive program to understand and manage anxiety. Learn evidence-based techniques for reducing anxiety.',
      category: 'anxiety',
      difficulty_level: 'intermediate',
      duration_minutes: 150,
      tags: ['anxiety', 'mental-health', 'coping', 'wellness'],
      content_data: {
        sections: [
          { title: 'Understanding Anxiety', description: 'Learn about anxiety and its causes', duration: 40 },
          { title: 'Cognitive Techniques', description: 'Challenge anxious thoughts', duration: 40 },
          { title: 'Behavioral Strategies', description: 'Change anxious behaviors', duration: 40 },
          { title: 'Maintenance Plan', description: 'Long-term management', duration: 30 }
        ]
      }
    }
  ];

  try {
    let inserted = 0;
    let skipped = 0;

    for (const content of testContent) {
      try {
        // Check if content already exists
        const existing = await query(
          'SELECT id FROM content WHERE title = $1',
          [content.title]
        );

        if (existing.rows.length > 0) {
          console.log(`⏭️  Skipped: "${content.title}" (already exists)`);
          skipped++;
          continue;
        }

        const result = await query(
          `INSERT INTO content 
           (content_type, title, description, category, difficulty_level, duration_minutes, tags, content_data)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING id, title`,
          [
            content.content_type,
            content.title,
            content.description,
            content.category,
            content.difficulty_level,
            content.duration_minutes,
            content.tags,
            JSON.stringify(content.content_data)
          ]
        );

        console.log(`✅ Created: "${content.title}" (ID: ${result.rows[0].id})`);
        inserted++;
      } catch (error) {
        console.error(`❌ Error creating "${content.title}":`, error.message);
      }
    }

    console.log(`\n📊 Summary:`);
    console.log(`   ✅ Inserted: ${inserted} items`);
    console.log(`   ⏭️  Skipped: ${skipped} items`);
    console.log(`   📦 Total: ${testContent.length} items`);

    if (inserted > 0) {
      console.log('\n✅ Test content seeded successfully!');
    } else if (skipped === testContent.length) {
      console.log('\n✅ All test content already exists!');
    }
  } catch (error) {
    console.error('❌ Error seeding content:', error);
    process.exit(1);
  }

  process.exit(0);
}

seedTestContent().catch(error => {
  console.error('❌ Seeding failed:', error);
  process.exit(1);
});

