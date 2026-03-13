const User = require('../models/User');
const Notification = require('../models/Notification');

// Common tech skills keyword list for detection
const SKILL_KEYWORDS = [
  'javascript', 'python', 'java', 'c++', 'c#', 'typescript', 'react', 'angular',
  'vue', 'node', 'nodejs', 'express', 'mongodb', 'sql', 'mysql', 'postgresql',
  'graphql', 'rest', 'api', 'docker', 'kubernetes', 'aws', 'azure', 'gcp',
  'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'scikit',
  'html', 'css', 'tailwind', 'bootstrap', 'flutter', 'react native', 'swift',
  'kotlin', 'rust', 'go', 'golang', 'php', 'laravel', 'django', 'flask',
  'spring', 'firebase', 'git', 'linux', 'figma', 'ui', 'ux', 'devops',
  'cybersecurity', 'blockchain', 'web3', 'solidity', 'data science',
  'artificial intelligence', 'ai', 'nlp', 'computer vision', 'redis',
  'elasticsearch', 'kafka', 'microservices', 'cloud', 'agile', 'scrum',
];

/**
 * Extracts skill mentions from a text caption.
 */
function extractSkills(text) {
  const lower = text.toLowerCase();
  return SKILL_KEYWORDS.filter(skill => lower.includes(skill));
}

/**
 * Runs skill match and creates notifications for the post author
 * if other users share mentioned skills.
 */
async function runSkillMatch(post) {
  try {
    const mentionedSkills = extractSkills(post.caption);
    if (mentionedSkills.length === 0) return;

    // Get all users except the post author
    const otherUsers = await User.find({ uid: { $ne: post.authorUid } });

    for (const user of otherUsers) {
      const userSkills = (user.skills || []).map(s => s.toLowerCase());

      // Also check their recent post captions – done via skills array for simplicity
      const sharedSkills = mentionedSkills.filter(skill =>
        userSkills.some(us => us.includes(skill) || skill.includes(us))
      );

      if (sharedSkills.length > 0) {
        for (const skill of sharedSkills) {
          // Check if a similar notification already exists (avoid duplicates)
          const existing = await Notification.findOne({
            recipientUid: post.authorUid,
            senderUid: user.uid,
            skill: skill,
            type: 'skill_match',
          });

          if (!existing) {
            await Notification.create({
              recipientUid: post.authorUid,
              senderUid: user.uid,
              senderName: user.displayName || 'A user',
              senderPhoto: user.photoURL || '',
              type: 'skill_match',
              skill: skill,
              postId: post._id,
              message: `You and ${user.displayName || 'another user'} both mentioned ${skill}. Consider connecting since you share similar skills.`,
            });
          }
        }
      }
    }
  } catch (err) {
    console.error('Skill match error:', err.message);
  }
}

module.exports = { extractSkills, runSkillMatch };
