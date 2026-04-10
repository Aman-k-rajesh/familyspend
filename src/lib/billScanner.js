/**
 * Scans a bill image using Claude AI and extracts expense details.
 * @param {File} imageFile - The bill/receipt image file
 * @returns {Object} { title, amount, category, date, note }
 */
export async function scanBillWithAI(imageFile) {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY

  // Convert image to base64
  const base64 = await fileToBase64(imageFile)
  const mediaType = imageFile.type || 'image/jpeg'

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mediaType,
                data: base64,
              },
            },
            {
              type: 'text',
              text: `Analyze this bill/receipt image and extract expense details. 
Return ONLY a JSON object (no markdown, no explanation) with these fields:
{
  "title": "short merchant or expense name",
  "amount": 0.00,
  "category": "one of: Food, Transport, Shopping, Medical, Entertainment, Utilities, Education, Other",
  "date": "YYYY-MM-DD or empty string if not visible",
  "note": "brief description of items purchased"
}
If you cannot determine a value, use sensible defaults. Amount must be a number.`,
            },
          ],
        },
      ],
    }),
  })

  if (!response.ok) {
    throw new Error(`Claude API error: ${response.status}`)
  }

  const data = await response.json()
  const text = data.content.map((b) => b.text || '').join('')

  try {
    const clean = text.replace(/```json|```/g, '').trim()
    return JSON.parse(clean)
  } catch {
    throw new Error('Could not parse bill details from AI response')
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
