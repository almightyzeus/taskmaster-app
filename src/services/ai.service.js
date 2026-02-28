const { OpenAI } = require('openai');

let openaiClient;

/**
 * Initialize OpenAI client
 */
const initializeAIService = () => {
  if (!process.env.OPENAI_API_KEY) {
    console.warn('OpenAI API key not configured. AI features will be disabled.');
    return false;
  }

  openaiClient = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });

  return true;
};

/**
 * Generate task description from title
 */
const generateTaskDescription = async (taskTitle) => {
  if (!openaiClient) {
    console.log(`[AI] Description generation skipped for: ${taskTitle}`);
    return null;
  }

  try {
    const response = await openaiClient.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that generates concise and professional task descriptions. Generate a brief, actionable description (2-3 sentences) for the given task title. Include what needs to be done and why it matters.'
        },
        {
          role: 'user',
          content: `Generate a task description for: "${taskTitle}"`
        }
      ],
      max_tokens: 150,
      temperature: 0.7
    });

    return response.choices[0]?.message?.content || null;
  } catch (err) {
    console.error('Error generating task description:', err.message);
    return null;
  }
};

/**
 * Summarize a long task description
 */
const summarizeDescription = async (description) => {
  if (!openaiClient) {
    console.log('[AI] Summary generation skipped');
    return null;
  }

  try {
    const response = await openaiClient.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that creates concise summaries. Summarize the following task description in 1-2 sentences, keeping the key points.'
        },
        {
          role: 'user',
          content: description
        }
      ],
      max_tokens: 100,
      temperature: 0.7
    });

    return response.choices[0]?.message?.content || null;
  } catch (err) {
    console.error('Error summarizing description:', err.message);
    return null;
  }
};

/**
 * Classify task priority based on description
 */
const classifyTaskPriority = async (taskTitle, taskDescription) => {
  if (!openaiClient) {
    console.log('[AI] Priority classification skipped');
    return null;
  }

  try {
    const response = await openaiClient.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a task prioritization expert. Based on the task title and description, classify the priority as one of: "low", "medium", or "high". Respond with only the priority word.'
        },
        {
          role: 'user',
          content: `Title: "${taskTitle}"\nDescription: "${taskDescription}"`
        }
      ],
      max_tokens: 10,
      temperature: 0.5
    });

    const priority = response.choices[0]?.message?.content?.toLowerCase().trim();
    if (['low', 'medium', 'high'].includes(priority)) {
      return priority;
    }
    return null;
  } catch (err) {
    console.error('Error classifying task priority:', err.message);
    return null;
  }
};

module.exports = {
  initializeAIService,
  generateTaskDescription,
  summarizeDescription,
  classifyTaskPriority
};
