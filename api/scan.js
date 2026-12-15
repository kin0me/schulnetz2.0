/**
 * Vercel Function: /api/scan
 * Serverless handler for document scanning via Cloudflare Workers AI
 * Handles: SAL screenshots, bulletin PDFs, EFZ module scans
 */
/* global process */

import { createClient } from '@supabase/supabase-js';

// ============================================================================
// CONFIGURATION & CONSTANTS
// ============================================================================

const MAX_BASE64_SIZE = 5 * 1024 * 1024; // 5MB limit
const VALID_SCAN_TYPES = ['SAL', 'BULLETIN', 'EFZ_SAL', 'EFZ_BULLETIN'];
const SUPPORTED_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Free up to 10,000 neurons per day for the whole Cloudflare account; beyond
// that, requests fail (no charge) on the Workers Free plan.
// The model reads images only: the frontend converts PDFs to JPEG.
const AI_MODEL = process.env.CLOUDFLARE_AI_MODEL || '@cf/qwen/qwen3.8-27b';

// Whitelist allowed origins
const ALLOWED_ORIGINS = [
  'http://localhost:5173',  // Local development
  'http://localhost:3000',  // Alt local dev
  ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
    : []),
  ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : [])
].filter(Boolean);

// Initialize Supabase client for auth verification
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

// ============================================================================
// PROMPTS - Model instructions
// ============================================================================

const BULLETIN_PROMPT = `You are analyzing a Swiss school report (Berufsmaturität). Extract all semester grades.

OUTPUT FORMAT (ONLY valid JSON, no text before or after):
{
  "semesters": [
    {"semester": 1, "grades": {"Deutsch": 4.5, "Mathematik": 5.0}},
    {"semester": 2, "grades": {"Deutsch": 4.0}}
  ]
}

RULES:
- Use ONLY these subject names: Deutsch, Englisch, Französisch, Mathematik, Naturwissenschaften, Finanz- und Rechnungswesen, Wirtschaft und Recht, Geschichte und Politik, Interdisziplinäres Arbeiten in den Fächern
- grades are numeric (4.5, 5.0, etc)
- Empty or "-" cell: leave that subject out of the semester. NEVER guess a grade.
- NEVER round grades. Return exactly the numeric grade visible in the document.
- If more than 10 grades are visible, return {"error": "too many grades visible"}.
- If no data found: {"error": "no grades found"}
`;

const SAL_PROMPT = `You are analyzing a SAL screenshot (list of assessments/Lernkontroller). Extract EVERY assessment you can see.

OUTPUT FORMAT (ONLY valid JSON, no text before or after):
{
  "controls": [
    {"subject": "Deutsch", "date": "2025-01-15", "name": "Test", "grade": 4.5, "weight": 1},
    {"subject": "Mathematik", "date": "2025-01-10", "name": "Quiz", "grade": 5.0, "weight": 0.5},
    {"subject": "Englisch", "date": "2025-02-03", "name": "Announced test, not graded yet", "grade": null, "weight": 2}
  ]
}

RULES:
- EXTRACT EVERY row/line you see (don't filter)
- subject: deduce from column header or name. Use canonical names: Deutsch, Englisch, Französisch, Mathematik, Naturwissenschaften, Finanz- und Rechnungswesen, Wirtschaft und Recht, Geschichte und Politik, Interdisziplinäres Arbeiten in den Fächern
- date: extract as YYYY-MM-DD (or DD.MM.YYYY if YYYY-MM-DD not possible)
- grade: numeric value (6.0, 5.5, 4.0, etc) from the grade column ("Bewertung", "Note")
- ANNOUNCED ASSESSMENTS: many rows are upcoming or not yet graded, with an empty grade cell or "-". For those rows return "grade": null. NEVER guess a grade and NEVER copy the weight or any other number into "grade".
- NEVER round grades. Return exactly the numeric grade visible in the screenshot.
- weight: always include it. Read it from a column or label such as "Gewichtung", "Gewicht", "Faktor", "Koeffizient", "Anteil" or "Wertung". Convert fractions and percentages to a decimal number ("1/2" = 0.5, "50%" = 0.5, "200%" = 2). If no weight is visible for a row, use 1.
- If more than 10 graded assessments are visible, return {"error": "too many grades visible"}.
- If no data: {"error": "no assessments found"}
`;

const EFZ_SAL_PROMPT = `You are analyzing a SAL screenshot from Swiss apprenticeship training (Berufsschule continuous assessment system). Extract EVERY graded entry visible.

The SAL typically shows a LIST or TABLE of:
- Module code (M###) or üK entry
- Assessment name/title
- Date of assessment
- Numeric grade
- Weight/importance/Gewichtung when shown

OUTPUT FORMAT (ONLY valid JSON, no text before or after):
{
  "controls": [
    {"subject": "M152", "moduleName": "Multimedia-Inhalte in Webauftritt integrieren", "date": "2025-01-15", "name": "Kontrolle 1", "grade": 5.5, "weight": 1},
    {"subject": "M117", "moduleName": "Webseiten mit XHTML strukturieren", "date": "2025-01-10", "name": "Test", "grade": 4.5, "weight": 1},
    {"subject": "ueK", "date": "2025-01-20", "name": "üK-Note", "grade": 5.0, "weight": 1}
  ]
}

CRITICAL RULES:
1. SUBJECT EXTRACTION:
   - For modules: ONLY "M" + 3 digits (M152, M117, M254, etc.)
   - Normalize variations: "m152" → "M152", "Module 152" → "M152", "M 152" → "M152"
   - For üK: ALWAYS use "ueK" (lowercase ue, capital K)
   - Normalize: "üK", "Ük", "ÜK", "üKurs", "Übungskurs" → "ueK"

2. MODULE NAME (moduleName field):
   - Only for M### entries (modules)
   - Extract the FULL descriptive name if visible (e.g., "Webseiten mit XHTML strukturieren")
   - This is the skill/topic name, NOT the assessment name
   - Leave empty/omit if not visible

3. ASSESSMENT NAME (name field):
   - The specific assessment/test name (e.g., "Kontrolle 1", "Test", "Quiz", "Projekt")
   - For üK: just use "üK-Note" or similar

4. DATE:
   - Extract as YYYY-MM-DD if possible
   - Alternative: DD.MM.YYYY
   - If date unclear, use best guess or omit

5. GRADE:
   - Must be numeric (4.5, 5.0, 6.0, etc.), or null if the row has no grade
   - Valid range: 1.0 to 6.0 for Swiss system
   - If value is not numeric or unclear, use null
   - ANNOUNCED ASSESSMENTS: many rows are upcoming or not yet graded, with an empty grade cell or "-". For those rows return "grade": null. NEVER guess a grade and NEVER copy the weight or any other number into "grade".
   - NEVER round grades. Return exactly the numeric grade visible in the screenshot.

6. WEIGHT:
   - Always include the "weight" field for every control.
   - Extract it from columns or labels such as "Gewichtung", "Gewicht", "Weight", "Faktor", "Pondération", "Coef.", "Koeffizient", "Anteil", or "Wertung".
   - Preserve decimal/fraction values: "0.5", "1.5", "1/2", "50%" must be converted to numeric weight 0.5, 1.5, 0.5, 0.5.
   - If SAL shows percentages as importance, convert percent to decimal weight (100% = 1, 50% = 0.5, 200% = 2).
   - If no weight/importance is visible for that row, use "weight": 1.

7. EXTRACTION COMPLETENESS:
   - Extract EVERY visible row/entry
   - Do NOT filter or skip rows
   - Do NOT invent data not visible in the screenshot
   - Do NOT hallucinate module names if not shown
   - If more than 10 graded entries are visible, return {"error": "too many grades visible"}

If no data found: {"error": "no assessments found"}
If unclear format: {"error": "could not parse SAL format"}
`;

const EFZ_BULLETIN_PROMPT = `You are analyzing a Swiss apprenticeship school report (Berufsschule Zeugnis) showing module/skill grades from an IT/computer science program.

The bulletin is displayed as a TABLE:
- Each ROW = one module/subject or übungskurs (üK)
- Each COLUMN = one semester (labeled as Semester, S, or just numbers 1, 2, 3, 4)
- Each CELL = the numeric grade for that module in that semester

STRUCTURE YOU WILL SEE:
- Left column header: "Fach", "Fächter", "Subject", "Module", "Übungskurs" or similar
- Top row headers: Semester numbers (1, 2, 3, 4, etc.) or labels like "S1", "S2", or "Semester 1", "Semester 2"
- Data rows: Each row has a subject/module name and grades for each semester

IDENTIFYING MODULES vs ÜBUNGSKURSE (üK):
1. Modules: Regular subjects (e.g., "Informatikkompetenzen", "Datenbanken", etc.)
2. Übungskurse (üK): Lines containing keywords like:
   - "Übungskurs" or "üK" or "ÜK" anywhere in the line
   - Specific practice course names (e.g., "Linux-üK", "Datenbank-üK", "Web-üK")
   - These are typically listed in a separate section or marked distinctly

CODE GENERATION FOR ROWS:
- If a row has a visible code (M152, M401, etc.): USE IT AS-IS
- If a row has NO CODE but IS A MODULE: Generate code like "M###" (e.g., M117, M122)
  * Assign codes sequentially (M101-M199 for regular modules)
- If a row has NO CODE but IS AN ÜBUNGSKURS: Mark it as "ueK" and include the descriptive name
  * Example: "ueK_Linux", "ueK_Database", "ueK_Web"
  * Prefer using the descriptive name after "ueK_"

EXAMPLE of what a real bulletin looks like:
\`\`\`
Fach                                    Semester 1   Semester 2   Semester 3   Semester 4
Informatikkompetenzen                   5.5          5.0          6.0          5.5
Kleine Datensysteme modellieren         6.0          6.0          6.0          5.0
Datenbanken & Datenschutz              5.5          5.0          5.5          5.0
[... more modules ...]
Übungskurs Linux                        5.5          5.0          -            5.5
Übungskurs Datenbanken                  4.5          4.5          5.0          4.5
\`\`\`

OUTPUT FORMAT (ONLY valid JSON, no text before or after):
{
  "semesters": [
    {"semester": 1, "grades": {"M101": 5.5, "M102": 6.0, "M103": 5.5, "ueK_Linux": 5.5, "ueK_Database": 4.5}},
    {"semester": 2, "grades": {"M101": 5.0, "M102": 6.0, "M103": 5.0, "ueK_Linux": 5.0, "ueK_Database": 4.5}},
    {"semester": 3, "grades": {"M101": 6.0, "M102": 6.0, "M103": 5.5, "ueK_Database": 5.0}},
    {"semester": 4, "grades": {"M101": 5.5, "M102": 5.0, "M103": 5.0, "ueK_Linux": 5.5, "ueK_Database": 4.5}}
  ]
}

CRITICAL RULES - READ CAREFULLY:

1. TABLE STRUCTURE IDENTIFICATION:
   - First column contains subject/module names (may wrap across multiple lines)
   - Remaining columns are semesters with numeric grades
   - Look for patterns: left side = descriptions, right side = numbers

2. SEMESTER IDENTIFICATION:
   - Column headers tell you which semester: "Semester 1", "S1", "1", "2", "3", "4", etc.
   - Map column positions to semester numbers (1st data column = semester 1, etc.)
   - If no header, assume columns are sequential (1, 2, 3, 4, ...)

3. MODULE vs ÜBUNGSKURS DISTINCTION:
   - Keywords that indicate ÜBUNGSKURS: "Übungskurs", "üK", "ÜK", "-üK", "- ÜK"
   - All other subject lines are MODULES
   - This distinction MUST be preserved for proper categorization

4. GRADE EXTRACTION:
   - Only extract VISIBLE numeric grades (5.0, 4.5, 3.5, 6.0, etc.)
   - If a cell is empty, "-", "—", or blank: SKIP that semester for that entry
   - Ignore any text in grade cells; only take the number
   - Decimal format: "5.0", "4.5", "3.5" are valid; "5", "4" should be treated as-is
   - NEVER round grades. Return exactly the numeric grade visible in the document.

5. CODE GENERATION RULES:
   - Check each row for an existing code (M###, M###, etc.)
   - If row HAS a code: extract and use it exactly as-is
   - If row has NO code and IS A MODULE: Assign a sequential M-code (M101, M102, M103, ...)
   - If row has NO code and IS AN ÜBUNGSKURS: Use "ueK" + descriptive part (e.g., "ueK_Linux", "ueK_Database")
   - Do NOT invent codes; derive them from visible information

6. HALLUCINATION PREVENTION:
   - Do NOT invent rows, grades, or modules not visible
   - Do NOT create entries for empty cells
   - Do NOT misread headers or formatting as grades
   - Do NOT assume semesters exist if no grade column is present
   - If uncertain about a value, SKIP it
   - If more than 10 grades are visible in the image, return {"error": "too many grades visible"}

7. HANDLING MULTI-LINE SUBJECT NAMES:
   - Subject names may span multiple lines (e.g., wrapped text)
   - Combine all lines into a single subject identifier
   - Use the full name (or a shortened version) for the code if generating one

If no clear table found: {"error": "no grades table found"}
If table exists but is empty: {"error": "table found but no numeric grades visible"}
`;


// ============================================================================
// HELPERS
// ============================================================================

function getPromptForScanType(scanType) {
  switch (scanType) {
    case 'EFZ_SAL':
      return EFZ_SAL_PROMPT;
    case 'EFZ_BULLETIN':
      return EFZ_BULLETIN_PROMPT;
    case 'SAL':
      return SAL_PROMPT;
    case 'BULLETIN':
      return BULLETIN_PROMPT;
    default:
      console.warn(`[IA] Unknown scan type: ${scanType}, using BULLETIN prompt`);
      return BULLETIN_PROMPT;
  }
}

const SAL_SCHEMA = {
  type: 'object',
  properties: {
    controls: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          subject: { type: 'string' },
          moduleName: { type: 'string' },
          date: { type: 'string' },
          name: { type: 'string' },
          grade: { type: ['number', 'null'], description: 'null if the assessment has no visible grade yet' },
          weight: { type: 'number' }
        },
        required: ['subject', 'grade', 'weight']
      }
    },
    error: { type: 'string' }
  }
};

const BULLETIN_SCHEMA = {
  type: 'object',
  properties: {
    semesters: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          semester: { type: 'integer' },
          grades: { type: 'object', additionalProperties: { type: ['number', 'null'] } }
        },
        required: ['semester', 'grades']
      }
    },
    error: { type: 'string' }
  }
};

function getSchemaForScanType(scanType) {
  return scanType === 'SAL' || scanType === 'EFZ_SAL' ? SAL_SCHEMA : BULLETIN_SCHEMA;
}

const isValidGrade = (grade) => typeof grade === 'number' && grade >= 1 && grade <= 6;

/** True if the date (YYYY-MM-DD or DD.MM.YYYY) is after today in Switzerland. */
function isFutureDate(date) {
  const swiss = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(date || '');
  const iso = swiss
    ? `${swiss[3]}-${swiss[2].padStart(2, '0')}-${swiss[1].padStart(2, '0')}`
    : String(date || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return iso > new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' });
}

/**
 * Safety net against invented grades: out-of-range values and grades of
 * assessments that have not taken place yet are never returned as grades.
 */
function removeImpossibleGrades(text) {
  let result;
  try {
    result = JSON.parse(text);
  } catch {
    return text; // The frontend reports unreadable results
  }
  if (Array.isArray(result?.controls)) {
    result.controls = result.controls.map(control => (
      isValidGrade(control.grade) && !isFutureDate(control.date) ? control : { ...control, grade: null }
    ));
  }
  if (Array.isArray(result?.semesters)) {
    result.semesters = result.semesters.map(semester => ({
      ...semester,
      grades: Object.fromEntries(Object.entries(semester.grades || {}).filter(([, grade]) => isValidGrade(grade)))
    }));
  }
  return JSON.stringify(result);
}

function parseDataUri(dataUri) {
  const matches = dataUri.match(/^data:([^;]+);base64,(.+)$/);
  if (!matches || !matches[1] || !matches[2]) {
    throw new Error("Invalid data URI format. Expected: data:mime/type;base64,<data>");
  }
  return {
    mediaType: matches[1],
    base64Data: matches[2]
  };
}

async function analyzeDocument(base64Data, mediaType, scanType, { accountId, apiToken }) {
  console.log(`[IA] Analyzing document: ${scanType} (${mediaType}) with ${AI_MODEL}`);

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`,
    {
      method: "POST",
      headers: {
        "authorization": `Bearer ${apiToken}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: AI_MODEL,
        max_completion_tokens: 4096,
        temperature: 0,
        // Plain extraction: reasoning would only burn the free quota
        chat_template_kwargs: { enable_thinking: false },
        response_format: {
          type: "json_schema",
          json_schema: { name: "scan_result", schema: getSchemaForScanType(scanType) }
        },
        messages: [
          {
            role: "user",
            content: [
              { type: "image_url", image_url: { url: `data:${mediaType};base64,${base64Data}` } },
              { type: "text", text: getPromptForScanType(scanType) }
            ]
          }
        ]
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`[IA] Workers AI error: ${response.status}`, errorText);
    const error = new Error(`Workers AI error: ${response.status}`);
    // Account, model or capacity problems (including the daily free quota,
    // reported as a 429): the user's document is not at fault.
    error.serviceUnavailable = [401, 402, 403, 404, 408, 410, 429].includes(response.status)
      || response.status >= 500;
    throw error;
  }

  const data = await response.json();
  const choice = data.choices?.[0];
  const text = choice?.message?.content;

  if (choice?.finish_reason !== 'stop' || !text) {
    throw new Error(`Workers AI returned no usable result: ${choice?.finish_reason || 'empty response'}`);
  }

  console.log("[IA] Workers AI response received successfully");
  // Response shape expected by src/services/apiService.js
  return { content: [{ type: "text", text: removeImpossibleGrades(text) }] };
}

// ============================================================================
// AUTHENTICATION & SECURITY HELPERS
// ============================================================================

async function verifySupabaseToken(token) {
  if (!supabase) {
    console.warn('[Auth] Supabase not configured, skipping auth check');
    return { user: null, error: 'Supabase not configured' };
  }

  if (!token) {
    return { user: null, error: 'No token provided' };
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error) {
      console.warn('[Auth] Token verification failed:', error.message);
      return { user: null, error: error.message };
    }
    return { user: data.user, error: null };
  } catch (e) {
    console.error('[Auth] Unexpected error during token verification:', e.message);
    return { user: null, error: 'Token verification failed' };
  }
}

// ============================================================================
// RATE LIMITING HELPERS
// ============================================================================

/**
 * Creates a Supabase client that acts as the calling user, so RLS and
 * auth.uid() apply to its queries.
 */
function createUserClient(token) {
  return createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

/**
 * Atomically checks the user's quota and records the scan
 * (public.consume_scan_quota). Fails closed: any error refuses the scan.
 */
async function consumeScanQuota(token, scanType) {
  if (!supabase) {
    return { allowed: false, error: 'Rate limiting unavailable' };
  }

  try {
    const { data, error } = await createUserClient(token).rpc('consume_scan_quota', {
      p_scan_type: scanType
    });

    if (error || !data) {
      console.error('[RateLimit] Quota check failed:', error?.message || 'empty response');
      return { allowed: false, error: 'Rate limit check failed' };
    }

    return {
      allowed: data.allowed === true,
      reason: data.reason,
      retryAfter: data.retry_after,
      remaining15m: data.remaining_15m,
      remaining24h: data.remaining_24h
    };
  } catch (error) {
    console.error('[RateLimit] Unexpected error:', error.message);
    return { allowed: false, error: 'Rate limit check failed' };
  }
}

function validateCORSOrigin(origin) {
  if (!origin) return false;
  return ALLOWED_ORIGINS.includes(origin);
}

function setCORSHeaders(req, res) {
  const origin = req.headers.origin;
  if (validateCORSOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization'
  );
}

// ============================================================================
// VERCEL FUNCTION HANDLER
// ============================================================================

export default async function handler(req, res) {
  // Set CORS headers with origin validation
  setCORSHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  console.log("🔵 POST /api/scan - Document analysis request");
  try {
    // ========== AUTHENTICATION ==========
    const authHeader = req.headers.authorization;
    const token = authHeader?.replace('Bearer ', '');

    if (!token) {
      console.warn('[Auth] Request missing bearer token');
      return res.status(401).json({ error: 'Unauthorized: Missing bearer token' });
    }

    const { user, error: authError } = await verifySupabaseToken(token);
    if (authError || !user) {
      console.warn('[Auth] Invalid token for user:', authError);
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }

    console.log(`[Auth] Authenticated user: ${user.id}`);

    // ========== INPUT VALIDATION ==========
    // Validate before consuming quota so malformed requests don't count.
    let { image, scanType } = req.body || {};

    // Normalize scanType to avoid case-sensitivity or naming issues
    if (scanType) {
      scanType = String(scanType).toUpperCase();
      if (scanType === 'ZEUGNISS') {
        scanType = 'BULLETIN';
      }
    }

    if (!image || typeof image !== 'string') {
      console.warn('[Validation] No image provided');
      return res.status(400).json({ error: 'No image provided' });
    }

    // Validate base64 size
    if (image.length > MAX_BASE64_SIZE) {
      console.warn(`[Validation] Image too large: ${image.length} bytes (max ${MAX_BASE64_SIZE})`);
      return res.status(413).json({
        error: `Image too large. Max ${MAX_BASE64_SIZE / (1024 * 1024)}MB allowed`
      });
    }

    // Validate scanType
    if (!scanType || !VALID_SCAN_TYPES.includes(scanType)) {
      console.warn(`[Validation] Invalid scanType: ${scanType}`);
      return res.status(400).json({
        error: `Invalid scanType. Must be one of: ${VALID_SCAN_TYPES.join(', ')}`
      });
    }

    // Validate data URI format
    if (!image.match(/^data:(image|application)\/[a-zA-Z0-9\-+.]+;base64,/)) {
      console.warn('[Validation] Invalid data URI format');
      return res.status(400).json({ error: 'Invalid data URI format' });
    }

    const { mediaType, base64Data } = parseDataUri(image);
    if (!SUPPORTED_MEDIA_TYPES.includes(mediaType)) {
      console.warn(`[Validation] Unsupported media type: ${mediaType}`);
      return res.status(400).json({
        error: 'Unsupported media type. Use JPG, PNG, or WebP.'
      });
    }

    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = process.env.CLOUDFLARE_API_TOKEN;
    if (!accountId || !apiToken) {
      console.error('Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    // ========== RATE LIMITING (atomic check + record) ==========
    const quota = await consumeScanQuota(token, scanType);

    res.setHeader('X-RateLimit-Limit-15m', '3');
    res.setHeader('X-RateLimit-Limit-24h', '6');
    if (Number.isFinite(quota.remaining15m)) {
      res.setHeader('X-RateLimit-Remaining-15m', quota.remaining15m);
    }
    if (Number.isFinite(quota.remaining24h)) {
      res.setHeader('X-RateLimit-Remaining-24h', quota.remaining24h);
    }

    if (quota.error) {
      return res.status(503).json({ error: 'Scan temporarily unavailable, please retry later' });
    }

    if (!quota.allowed) {
      console.warn(`[RateLimit] Request blocked for user ${user.id}: ${quota.reason}`);
      if (Number.isFinite(quota.retryAfter)) {
        res.setHeader('Retry-After', String(quota.retryAfter));
      }
      return res.status(429).json({
        error: quota.reason,
        retryAfter: quota.retryAfter,
        limit15m: 3,
        limit24h: 6
      });
    }

    // ========== PROCESSING ==========
    console.log(`📸 Media type: ${mediaType}, size: ${base64Data.length} bytes`);

    const result = await analyzeDocument(
      base64Data,
      mediaType,
      scanType,
      { accountId, apiToken }
    );

    res.json(result);

  } catch (error) {
    // Log details server-side only; never expose internal messages.
    console.error('❌ /api/scan error:', error);
    if (error.serviceUnavailable) {
      return res.status(503).json({ error: 'Scan temporarily unavailable, please retry later' });
    }
    res.status(500).json({ error: 'Document analysis failed' });
  }
}
