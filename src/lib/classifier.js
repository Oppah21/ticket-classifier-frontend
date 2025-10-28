const keywords = {
  'Technical Issue': [
    'error', 'bug', 'crash', 'broken', 'not working', 'issue', 'problem',
    'fails', 'failure', 'loading', 'slow', 'performance', 'timeout',
    'connection', 'server', 'database', 'api', 'integration', 'malfunction'
  ],
  'Billing & Payments': [
    'payment', 'billing', 'invoice', 'charge', 'refund', 'subscription',
    'credit card', 'price', 'cost', 'pay', 'money', 'transaction',
    'receipt', 'upgrade', 'downgrade', 'plan', 'renewal', 'cancel subscription'
  ],
  'Feature Request': [
    'feature', 'request', 'suggestion', 'improve', 'enhancement', 'add',
    'would like', 'wish', 'could you', 'please add', 'need', 'want',
    'missing', 'should have', 'propose', 'idea', 'recommend'
  ],
  'Account Management': [
    'account', 'login', 'password', 'reset', 'forgot', 'username',
    'email', 'profile', 'settings', 'authentication', 'access',
    'permissions', 'verification', 'sign in', 'sign up', 'register'
  ],
  'Bug Report': [
    'bug', 'defect', 'reproduce', 'steps to reproduce', 'expected',
    'actual', 'screenshot', 'console', 'stack trace', 'version',
    'browser', 'device', 'operating system', 'consistently', 'always happens'
  ],
  'General Inquiry': [
    'question', 'how to', 'help', 'information', 'what is', 'where',
    'when', 'who', 'why', 'explain', 'clarify', 'understand', 'guide'
  ]
};

const priorityKeywords = {
  urgent: [
    'urgent', 'emergency', 'critical', 'asap', 'immediately', 'production down',
    'cannot access', 'losing money', 'security breach', 'data loss'
  ],
  high: [
    'important', 'priority', 'soon', 'blocker', 'major', 'significant',
    'affecting multiple', 'customers complaining', 'revenue impact'
  ],
  medium: [
    'moderate', 'normal', 'regular', 'standard', 'typical'
  ],
  low: [
    'minor', 'low priority', 'when possible', 'future', 'nice to have',
    'enhancement', 'cosmetic', 'trivial'
  ]
};

export function classifyTicket(subject, description) {
  const text = `${subject} ${description}`.toLowerCase();
  const scores = {};

  for (const [category, words] of Object.entries(keywords)) {
    let score = 0;
    words.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
      const matches = text.match(regex);
      if (matches) {
        score += matches.length;
      }
    });
    scores[category] = score;
  }

  const totalScore = Object.values(scores).reduce((sum, score) => sum + score, 0);

  if (totalScore === 0) {
    return {
      category: 'General Inquiry',
      confidence: 50,
      priority: 'medium',
      scores: scores
    };
  }

  const topCategory = Object.entries(scores).reduce((a, b) =>
    a[1] > b[1] ? a : b
  )[0];

  const confidence = Math.min(95, (scores[topCategory] / totalScore) * 100);

  let priority = 'medium';
  for (const [level, words] of Object.entries(priorityKeywords)) {
    for (const keyword of words) {
      if (text.includes(keyword)) {
        priority = level;
        break;
      }
    }
    if (priority !== 'medium') break;
  }

  return {
    category: topCategory,
    confidence: Math.round(confidence * 10) / 10,
    priority: priority,
    scores: scores
  };
}

export function extractTags(subject, description) {
  const text = `${subject} ${description}`.toLowerCase();
  const tags = [];

  const tagPatterns = {
    'mobile': /\b(mobile|ios|android|phone|tablet)\b/gi,
    'web': /\b(web|browser|chrome|firefox|safari|website)\b/gi,
    'api': /\b(api|integration|webhook|endpoint)\b/gi,
    'security': /\b(security|breach|vulnerability|hack|password)\b/gi,
    'performance': /\b(slow|performance|speed|timeout|lag)\b/gi,
    'ui': /\b(ui|ux|design|interface|button|form)\b/gi,
    'data': /\b(data|database|export|import|migration)\b/gi
  };

  for (const [tag, pattern] of Object.entries(tagPatterns)) {
    if (pattern.test(text)) {
      tags.push(tag);
    }
  }

  return tags;
}
