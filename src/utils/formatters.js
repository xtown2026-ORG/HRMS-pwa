/**
 * Formats a string to Title Case (Capitalizes the first letter of each word)
 * Handles multiple spaces and trims the input.
 * @param {string} value 
 * @returns {string} 
 */
export const toTitleCase = (value) => {
  if (!value) return "";
  
  return value
    .toLowerCase()
    .split(/\s+/) // Split by one or more spaces
    .filter(word => word.length > 0)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

/**
 * Normalizes input by trimming leading/trailing spaces
 * @param {string} value 
 * @returns {string}
 */
export const normalizeInput = (value) => {
  return value ? value.trim() : "";
};
