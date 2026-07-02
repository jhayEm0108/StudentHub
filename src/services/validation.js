/**
 * Input validation and sanitization utilities
 */

export const validateInput = {
  // Sanitize text by removing special characters and limiting length
  text: (input, maxLength = 100) => {
    if (!input) return '';
    return String(input)
      .trim()
      .slice(0, maxLength)
      .replace(/[<>]/g, ''); // Remove angle brackets to prevent injection
  },

  // Validate text is not empty and meets length requirements
  required: (input, minLength = 1, maxLength = 100) => {
    const sanitized = validateInput.text(input, maxLength);
    if (sanitized.length < minLength) {
      return { valid: false, message: `Must be at least ${minLength} character(s)` };
    }
    return { valid: true, value: sanitized };
  },

  // Validate email format
  email: (email) => {
    const sanitized = validateInput.text(email, 255);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(sanitized)) {
      return { valid: false, message: 'Invalid email format' };
    }
    return { valid: true, value: sanitized };
  },

  // Validate phone number (basic)
  phone: (phone) => {
    const sanitized = String(phone).replace(/\D/g, '');
    if (sanitized.length < 7 || sanitized.length > 15) {
      return { valid: false, message: 'Phone number should be 7-15 digits' };
    }
    return { valid: true, value: sanitized };
  },

  // Validate number within range
  number: (input, min = 0, max = 999) => {
    const num = Number(input);
    if (isNaN(num) || num < min || num > max) {
      return { valid: false, message: `Must be a number between ${min} and ${max}` };
    }
    return { valid: true, value: num };
  },

  // Validate grade (GPA letter grade)
  grade: (grade) => {
    const validGrades = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F'];
    const sanitized = String(grade).trim().toUpperCase();
    if (!validGrades.includes(sanitized)) {
      return { valid: false, message: `Must be one of: ${validGrades.join(', ')}` };
    }
    return { valid: true, value: sanitized };
  },

  // Validate date format (YYYY-MM-DD)
  date: (date) => {
    const sanitized = validateInput.text(date, 50);
    const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!sanitized) {
      return { valid: false, message: 'Date cannot be empty' };
    }
    if (!isoDateRegex.test(sanitized)) {
      return { valid: false, message: 'Date must be in YYYY-MM-DD format' };
    }
    const parsed = new Date(sanitized);
    if (Number.isNaN(parsed.getTime())) {
      return { valid: false, message: 'Invalid date' };
    }
    return { valid: true, value: sanitized };
  },
};

/**
 * Batch validate multiple fields
 * @param {Object} fields - Object with fieldName: value pairs
 * @param {Object} rules - Object with fieldName: { validator, args } pairs
 * @returns {Object} { valid: boolean, errors: Object }
 */
export const validateBatch = (fields, rules) => {
  const errors = {};
  let valid = true;

  for (const [fieldName, rule] of Object.entries(rules)) {
    const value = fields[fieldName];
    const validator = validateInput[rule.validator];

    if (!validator) {
      console.warn(`Unknown validator: ${rule.validator}`);
      continue;
    }

    const result = rule.args ? validator(value, ...rule.args) : validator(value);

    if (!result.valid) {
      errors[fieldName] = result.message;
      valid = false;
    }
  }

  return { valid, errors };
};
