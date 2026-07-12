/* ============================================================
   CashPilot — CSV Bank Statement Importer Utility
   ============================================================ */

import { CATEGORIES } from './constants.js';

// Keyword matching dictionary for auto-categorization
const KEYWORD_MAP = {
  groceries: ['lidl', 'aldi', 'tesco', 'spar', 'carrefour', 'rewe', 'edeka', 'sainsbury', 'walmart', 'supermarket', 'grocery', 'food', 'market'],
  utilities: ['electricity', 'water', 'gas', 'power', 'telekom', 'vodafone', 'internet', 'phone', 'utility', 'heating', 'bill'],
  housing: ['rent', 'landlord', 'mortgage', 'lease', 'apartment', 'housing'],
  transport: ['uber', 'bolt', 'lyft', 'taxi', 'shell', 'bp', 'gasoline', 'petrol', 'fuel', 'train', 'metro', 'subway', 'bus', 'transit', 'railway'],
  contributions: ['tithe', 'church', 'donation', 'charity', 'contribute', 'gift', 'gofundme'],
  personal: ['gym', 'fitness', 'spa', 'barber', 'haircut', 'salon', 'beauty'],
  entertainment: ['netflix', 'spotify', 'disney', 'hulu', 'cinema', 'movie', 'theatre', 'playstation', 'xbox', 'nintendo', 'game', 'steam'],
  shopping: ['zara', 'h&m', 'amazon', 'ebay', 'aliexpress', 'shopping', 'mall', 'store', 'clothes', 'shoes', 'boutique'],
  dining: ['restaurant', 'cafe', 'pub', 'bar', 'starbucks', 'mcdonald', 'burger', 'pizza', 'dining', 'sushi', 'deli']
};

/**
 * Auto-detect delimiter from a CSV header line.
 * @param {string} headerLine
 * @returns {string} - ',' or ';' or '\t'
 */
export function detectDelimiter(headerLine) {
  const delimiters = [',', ';', '\t'];
  let maxCount = 0;
  let detected = ',';

  delimiters.forEach(d => {
    const count = (headerLine.match(new RegExp(d, 'g')) || []).length;
    if (count > maxCount) {
      maxCount = count;
      detected = d;
    }
  });

  return detected;
}

/**
 * Simple CSV line parser that handles quotes and escaped quotes.
 * @param {string} line
 * @param {string} delimiter
 * @returns {string[]}
 */
export function parseCSVLine(line, delimiter = ',') {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Split raw CSV file contents into lines and parse them.
 * @param {string} text
 * @returns {string[][]} - Array of row arrays
 */
export function parseCSVText(text) {
  const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length === 0) return [];

  const delimiter = detectDelimiter(lines[0]);
  return lines.map(line => parseCSVLine(line, delimiter));
}

/**
 * Normalize a date string into YYYY-MM-DD.
 * @param {string} dateStr
 * @returns {string} - YYYY-MM-DD format, or empty if invalid
 */
export function normalizeDate(dateStr) {
  if (!dateStr) return '';
  const clean = dateStr.replace(/["']/g, '').trim();

  // Try parsing directly
  let d = new Date(clean);
  if (!isNaN(d.getTime())) {
    return d.toISOString().split('T')[0];
  }

  // Handle DD/MM/YYYY or DD.MM.YYYY
  const parts = clean.split(/[-./]/);
  if (parts.length === 3) {
    let day = parseInt(parts[0]);
    let month = parseInt(parts[1]) - 1;
    let year = parseInt(parts[2]);

    // Handle DD/MM/YY vs DD/MM/YYYY
    if (year < 100) year += 2000;

    // Check if parts[2] is day and parts[0] is year (YYYY-MM-DD)
    if (parts[0].length === 4) {
      year = parseInt(parts[0]);
      month = parseInt(parts[1]) - 1;
      day = parseInt(parts[2]);
    }

    d = new Date(year, month, day);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
  }

  return '';
}

/**
 * Analyze description to suggest a category.
 * @param {string} desc
 * @returns {string} - Suggested category key (defaults to 'other')
 */
export function suggestCategory(desc) {
  if (!desc) return 'other';
  const cleanDesc = desc.toLowerCase();

  for (const [cat, keywords] of Object.entries(KEYWORD_MAP)) {
    if (keywords.some(k => cleanDesc.includes(k))) {
      return cat;
    }
  }

  return 'other';
}
