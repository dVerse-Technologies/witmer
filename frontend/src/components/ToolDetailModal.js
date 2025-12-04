import React from 'react';
import './ToolDetailModal.css';

const ToolDetailModal = ({ tool, isOpen, onClose }) => {
  if (!isOpen || !tool) return null;

  return (
    <div className="tool-modal-overlay" onClick={onClose}>
      <div className="tool-modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="tool-modal-close" onClick={onClose}>×</button>
        
        <div className="tool-modal-header">
          <h2>{tool.name}</h2>
          <div className="tool-modal-badges">
            <span className="tool-modal-category">{tool.category}</span>
            <span className="tool-modal-time">⏱️ {tool.estimated_time} min</span>
            {tool.priority === 'high' && (
              <span className="tool-modal-priority">High Priority</span>
            )}
          </div>
        </div>

        <div className="tool-modal-body">
          <div className="tool-modal-description">
            <h3>Description</h3>
            <p>{tool.description}</p>
          </div>

          <div className="tool-modal-instructions">
            <h3>How to Practice</h3>
            <div className="instructions-content">
              {getToolInstructions(tool)}
            </div>
          </div>

          {tool.tags && tool.tags.length > 0 && (
            <div className="tool-modal-tags">
              <strong>Tags:</strong> {tool.tags.join(', ')}
            </div>
          )}
        </div>

        <div className="tool-modal-footer">
          <button className="tool-modal-thankyou-btn" onClick={onClose}>
            Thank You
          </button>
        </div>
      </div>
    </div>
  );
};

// Helper function to get detailed instructions based on tool
function getToolInstructions(tool) {
  const instructions = {
    'anxiety-001': {
      title: '4-7-8 Breathing Technique',
      steps: [
        'Find a comfortable seated position',
        'Exhale completely through your mouth',
        'Close your mouth and inhale through your nose for 4 counts',
        'Hold your breath for 7 counts',
        'Exhale through your mouth for 8 counts',
        'Repeat this cycle 3-4 times'
      ]
    },
    'anxiety-002': {
      title: 'Progressive Muscle Relaxation',
      steps: [
        'Find a quiet, comfortable place to sit or lie down',
        'Start with your toes - tense them for 5 seconds, then relax',
        'Move to your calves - tense for 5 seconds, then relax',
        'Continue with thighs, stomach, hands, arms, shoulders, and face',
        'Tense each muscle group for 5 seconds, then relax for 10 seconds',
        'Take deep breaths throughout the process',
        'Finish by taking a few deep breaths and notice how relaxed you feel'
      ]
    },
    'anxiety-003': {
      title: 'Anxiety Thought Record',
      steps: [
        'Write down the situation that triggered your anxiety',
        'Identify the automatic thoughts that came to mind',
        'Rate your anxiety level (0-10)',
        'Challenge the thoughts - are they realistic?',
        'Consider alternative perspectives',
        'Rate your anxiety again after challenging the thoughts',
        'Note any changes in how you feel'
      ]
    },
    'anxiety-004': {
      title: 'Grounding 5-4-3-2-1 Technique',
      steps: [
        'Look around and name 5 things you can SEE',
        'Touch and name 4 things you can FEEL',
        'Listen and name 3 things you can HEAR',
        'Smell and name 2 things you can SMELL',
        'Taste and name 1 thing you can TASTE',
        'This helps bring you back to the present moment'
      ]
    },
    'stress-001': {
      title: 'Quick Stress Relief Breathing',
      steps: [
        'Sit or stand comfortably',
        'Take a deep breath in through your nose (4 counts)',
        'Hold for 2 counts',
        'Exhale slowly through your mouth (6 counts)',
        'Repeat 5-10 times until you feel calmer'
      ]
    },
    'stress-002': {
      title: 'Stress Diary',
      steps: [
        'Set aside 10 minutes at the end of your day',
        'Write down situations that caused you stress',
        'Note your physical and emotional reactions',
        'Identify what triggered the stress',
        'Reflect on how you handled it',
        'Consider what you could do differently next time'
      ]
    },
    'stress-003': {
      title: 'Time Management Matrix',
      steps: [
        'Draw a 2x2 grid with "Urgent" and "Not Urgent" on top, "Important" and "Not Important" on the side',
        'List all your tasks',
        'Place each task in the appropriate quadrant',
        'Focus on Important/Urgent tasks first',
        'Schedule time for Important/Not Urgent tasks',
        'Delegate or minimize Not Important tasks'
      ]
    },
    'stress-004': {
      title: 'Body Scan Meditation',
      steps: [
        'Lie down or sit comfortably',
        'Close your eyes and take a few deep breaths',
        'Start by noticing your toes - any sensations?',
        'Slowly move your attention up through your body',
        'Notice each body part without judgment',
        'If your mind wanders, gently bring it back',
        'Finish by taking a few deep breaths and opening your eyes'
      ]
    },
    'mood-001': {
      title: 'Gratitude Journal',
      steps: [
        'Take a moment to reflect on your day',
        'Write down 3 things you are grateful for',
        'Be specific - what exactly made you grateful?',
        'Consider how each item made you feel',
        'Try to do this daily for best results'
      ]
    },
    'mood-002': {
      title: 'Mood Tracking',
      steps: [
        'Check in with yourself 2-3 times throughout the day',
        'Rate your mood on a scale of 1-10',
        'Note what activities you were doing',
        'Identify any patterns or triggers',
        'Use this information to understand your mood better'
      ]
    },
    'mood-003': {
      title: 'Behavioral Activation',
      steps: [
        'Make a list of activities you used to enjoy',
        'Choose one activity to do today',
        'Start small - even 10 minutes is good',
        'Schedule it in your calendar',
        'Afterward, reflect on how it made you feel',
        'Gradually increase activity time'
      ]
    },
    'meditation-001': {
      title: '10-Minute Mindfulness Meditation',
      steps: [
        'Find a quiet, comfortable place',
        'Set a timer for 10 minutes',
        'Sit comfortably with your back straight',
        'Close your eyes and focus on your breath',
        'When thoughts arise, acknowledge them and return to your breath',
        'Continue until the timer goes off',
        'Take a moment to notice how you feel'
      ]
    },
    'productivity-001': {
      title: 'Pomodoro Technique',
      steps: [
        'Choose a task to work on',
        'Set a timer for 25 minutes',
        'Work on the task with full focus',
        'When the timer rings, take a 5-minute break',
        'After 4 pomodoros, take a longer 15-30 minute break',
        'Repeat the cycle'
      ]
    },
    'sleep-001': {
      title: 'Sleep Hygiene Checklist',
      steps: [
        'Go to bed and wake up at the same time every day',
        'Avoid screens 1 hour before bedtime',
        'Create a relaxing bedtime routine',
        'Keep your bedroom cool, dark, and quiet',
        'Avoid caffeine and large meals before bed',
        'Use your bed only for sleep and intimacy'
      ]
    },
    'sleep-002': {
      title: 'Progressive Relaxation for Sleep',
      steps: [
        'Lie down in bed comfortably',
        'Start with your toes - tense for 5 seconds, then relax',
        'Move up through your body, tensing and relaxing each part',
        'Focus on the feeling of relaxation',
        'Take slow, deep breaths',
        'Let your body feel heavy and relaxed',
        'Allow yourself to drift off to sleep'
      ]
    }
  };

  const toolInstructions = instructions[tool.id];
  
  if (toolInstructions) {
    return (
      <ol className="instructions-steps">
        {toolInstructions.steps.map((step, index) => (
          <li key={index}>{step}</li>
        ))}
      </ol>
    );
  }

  // Default instructions for tools without specific instructions
  return (
    <div className="default-instructions">
      <p>Follow these general steps:</p>
      <ol>
        <li>Find a quiet, comfortable space</li>
        <li>Set aside {tool.estimated_time} minutes</li>
        <li>Follow the activity description: {tool.description}</li>
        <li>Take your time and be present</li>
        <li>Reflect on how you feel afterward</li>
      </ol>
    </div>
  );
}

export default ToolDetailModal;

