import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createPrintHubRouter } from './src/server/printHubRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 8_000_000; // ~6MB raw image

const SUPPORTED_DOC_TYPES = [
  'Aadhaar Card',
  'PAN Card',
  'Voter ID Card',
  'Driving Licence',
  'Passport',
  'Ration Card',
  'Bank Passbook',
  'Caste Certificate',
  'Income Certificate',
  'Domicile Certificate',
  'Birth Certificate',
  'Death Certificate',
  'School / College Document',
  'Marksheet',
  'Leaving Certificate',
  'Other Government Document',
  'Custom Document',
];

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));

  app.use('/api/print-hub', createPrintHubRouter(__dirname));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(getGeminiClient()),
    });
  });

  const rateWindow = new Map<string, number[]>();
  const RATE_LIMIT_MAX = 30;
  const RATE_WINDOW_MS = 60_000;

  app.post('/api/document/analyze', async (req, res) => {
    try {
      const clientKey = req.ip || 'unknown';
      const now = Date.now();
      const recent = (rateWindow.get(clientKey) || []).filter((t) => now - t < RATE_WINDOW_MS);
      if (recent.length >= RATE_LIMIT_MAX) {
        return res.status(429).json({
          error: 'Too many AI requests. Please wait a minute or continue with local CV auto-crop.',
        });
      }
      recent.push(now);
      rateWindow.set(clientKey, recent);

      const body = req.body as {
        imageBase64?: unknown;
        mimeType?: unknown;
        consentGiven?: unknown;
        expectedSide?: unknown;
      };

      if (body.consentGiven !== true) {
        return res.status(400).json({
          error: 'User consent is required before sending documents for AI analysis.',
        });
      }

      if (typeof body.mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(body.mimeType)) {
        return res.status(400).json({
          error: 'Unsupported image format. Use JPG, PNG, or WEBP.',
        });
      }

      if (typeof body.imageBase64 !== 'string' || body.imageBase64.length < 64) {
        return res.status(400).json({
          error: 'Invalid or empty image payload.',
        });
      }

      const cleanBase64 = body.imageBase64.includes(',')
        ? body.imageBase64.split(',')[1]
        : body.imageBase64;

      if (!cleanBase64 || cleanBase64.length > MAX_BASE64_LENGTH) {
        return res.status(413).json({
          error: 'Image is too large for AI analysis. Maximum allowed size is 6 MB.',
        });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Local computer-vision auto-crop will be used instead.',
          code: 'AI_NOT_CONFIGURED',
        });
      }

      const expectedSide =
        body.expectedSide === 'front' || body.expectedSide === 'back' ? body.expectedSide : 'auto';

      const prompt = [
        'Analyze this uploaded Indian citizen/government or custom document image.',
        `The user uploaded it in the "${expectedSide}" slot.`,
        `Classify documentType strictly as one of: ${SUPPORTED_DOC_TYPES.join(', ')}.`,
        'Determine:',
        '1. side: "front" (primary photo/identity side), "back" (address/QR/barcode/terms side), "single" (single-page certificate/marksheet), or "unknown".',
        '2. rotationDegrees: clockwise rotation (0, 90, 180, or 270) needed to make the document text upright and readable.',
        '3. corners: approximate 4 corner coordinates of the main document boundary in normalized 0..1000 image coordinates (topLeft, topRight, bottomRight, bottomLeft).',
        '4. isBlurry: true if text appears significantly blurry or out of focus.',
        '5. isIncomplete: true if any corner or important edge of the document is cut off outside the frame.',
        '6. hasMultipleDocuments: true if 2 or more separate documents/cards appear in the same photo.',
        '7. confidence: integer 0-100 reflecting your certainty about document classification and boundaries.',
        '8. qualityHintEn and qualityHintMr: a very short non-PII visual quality note in English and Marathi.',
        'PRIVACY RULE: NEVER transcribe, extract, or include any Aadhaar number, PAN number, name, DOB, address, or personal identifier in any field.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: body.mimeType,
                data: cleanBase64,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              documentType: { type: Type.STRING },
              side: {
                type: Type.STRING,
                enum: ['front', 'back', 'single', 'unknown'],
              },
              confidence: { type: Type.INTEGER },
              rotationDegrees: {
                type: Type.INTEGER,
                description: 'Clockwise rotation degrees needed to make document upright: 0, 90, 180, or 270',
              },
              corners: {
                type: Type.OBJECT,
                properties: {
                  topLeft: {
                    type: Type.OBJECT,
                    properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
                    required: ['x', 'y'],
                  },
                  topRight: {
                    type: Type.OBJECT,
                    properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
                    required: ['x', 'y'],
                  },
                  bottomRight: {
                    type: Type.OBJECT,
                    properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
                    required: ['x', 'y'],
                  },
                  bottomLeft: {
                    type: Type.OBJECT,
                    properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
                    required: ['x', 'y'],
                  },
                },
                required: ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'],
              },
              isBlurry: { type: Type.BOOLEAN },
              isIncomplete: { type: Type.BOOLEAN },
              hasMultipleDocuments: { type: Type.BOOLEAN },
              qualityHintEn: { type: Type.STRING },
              qualityHintMr: { type: Type.STRING },
            },
            required: [
              'documentType',
              'side',
              'confidence',
              'rotationDegrees',
              'corners',
              'isBlurry',
              'isIncomplete',
              'hasMultipleDocuments',
              'qualityHintEn',
              'qualityHintMr',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Empty response from Gemini Vision API.' });
      }

      const parsed = JSON.parse(rawText);
      const validRotations = [0, 90, 180, 270];
      const snappedRot = validRotations.reduce((prev, curr) =>
        Math.abs(curr - (Number(parsed.rotationDegrees) || 0)) <
        Math.abs(prev - (Number(parsed.rotationDegrees) || 0))
          ? curr
          : prev
      );
      parsed.rotationDegrees = snappedRot;
      parsed.confidence = Math.max(0, Math.min(100, Math.round(Number(parsed.confidence) || 0)));
      return res.json({ analysis: parsed });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Document analysis failed.';
      const status =
        msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')
            ? 403
            : 500;
      return res.status(status).json({
        error:
          status === 403
            ? 'Gemini API key rejected. Please verify GEMINI_API_KEY in Settings > Secrets.'
            : status === 429
              ? 'Gemini API quota temporarily reached. Local computer-vision auto-crop remains active.'
              : 'AI document analysis failed. Local computer-vision auto-crop can still be used.',
      });
    }
  });

  // Serve media assets directly with HTTP 206 byte-range streaming & caching for smooth video playback
  const mediaAssetsDir = path.resolve(__dirname, 'public', 'assets');
  app.use(
    '/assets',
    express.static(mediaAssetsDir, {
      acceptRanges: true,
      maxAge: '7d',
      etag: true,
      lastModified: true,
    })
  );

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        acceptRanges: true,
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use(
      express.static(distDir, {
        acceptRanges: true,
        maxAge: '1d',
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Seva Kendra server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
