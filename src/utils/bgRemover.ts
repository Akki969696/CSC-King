import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';

let segmenterPromise: Promise<ImageSegmenter> | null = null;

async function getSegmenter(): Promise<ImageSegmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      return ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/mediapipe/selfie_segmenter.tflite',
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
    })().catch((err) => {
      segmenterPromise = null;
      throw err;
    });
  }
  return segmenterPromise;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Runs 100% client-side AI portrait segmentation via bundled MediaPipe Selfie Segmenter
 * and returns a transparent PNG cutout HTMLImageElement + raw alpha mask data for fast edge tuning.
 */
export interface CutoutResult {
  width: number;
  height: number;
  /** Foreground person probability [0..1] per pixel at mask dimensions */
  maskData: Float32Array;
  maskWidth: number;
  maskHeight: number;
  sourceCanvas: HTMLCanvasElement;
}

export async function runAiPortraitSegmentation(
  img: HTMLImageElement
): Promise<CutoutResult> {
  const segmenter = await getSegmenter();

  // Cap max working dimension to 1200px for crisp passport quality + fast processing
  const maxDim = 1200;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = w;
  sourceCanvas.height = h;
  const sCtx = sourceCanvas.getContext('2d');
  if (!sCtx) throw new Error('Canvas context unavailable');
  sCtx.drawImage(img, 0, 0, w, h);

  const result = segmenter.segment(sourceCanvas);
  const masks = result.confidenceMasks;
  if (!masks || masks.length === 0) {
    result.close();
    throw new Error('AI segmentation produced no mask.');
  }

  // Selfie segmenter may output 1 mask (foreground or background) or 2 masks ([background, person]).
  const chosenMask = masks.length >= 2 ? masks[1] : masks[0];
  const maskWidth = chosenMask.width;
  const maskHeight = chosenMask.height;
  const raw = chosenMask.getAsFloat32Array();
  const maskData = new Float32Array(raw.length);
  maskData.set(raw);
  result.close();

  // Verify polarity: in a portrait, center pixels should have higher person confidence than outer corners.
  let centerSum = 0;
  let centerCount = 0;
  const cx0 = Math.floor(maskWidth * 0.35);
  const cx1 = Math.ceil(maskWidth * 0.65);
  const cy0 = Math.floor(maskHeight * 0.3);
  const cy1 = Math.ceil(maskHeight * 0.7);
  for (let y = cy0; y < cy1; y++) {
    for (let x = cx0; x < cx1; x++) {
      centerSum += maskData[y * maskWidth + x];
      centerCount++;
    }
  }

  const cornerPadX = Math.max(1, Math.floor(maskWidth * 0.08));
  const cornerPadY = Math.max(1, Math.floor(maskHeight * 0.08));
  let cornerSum = 0;
  let cornerCount = 0;
  const sampleCorner = (xStart: number, yStart: number) => {
    for (let y = yStart; y < Math.min(maskHeight, yStart + cornerPadY); y++) {
      for (let x = xStart; x < Math.min(maskWidth, xStart + cornerPadX); x++) {
        cornerSum += maskData[y * maskWidth + x];
        cornerCount++;
      }
    }
  };
  sampleCorner(0, 0);
  sampleCorner(maskWidth - cornerPadX, 0);
  sampleCorner(0, maskHeight - cornerPadY);
  sampleCorner(maskWidth - cornerPadX, maskHeight - cornerPadY);

  const avgCenter = centerSum / Math.max(1, centerCount);
  const avgCorner = cornerSum / Math.max(1, cornerCount);

  if (avgCorner > avgCenter) {
    for (let i = 0; i < maskData.length; i++) {
      maskData[i] = 1 - maskData[i];
    }
  }

  return {
    width: w,
    height: h,
    maskData,
    maskWidth,
    maskHeight,
    sourceCanvas,
  };
}

/**
 * Renders the segmented portrait onto a solid studio background color (or transparent if bgColor === 'transparent')
 * with smooth anti-aliased edge feathering.
 */
export function compositeCutoutToCanvas(
  cutout: CutoutResult,
  bgColor: string,
  edgeThreshold = 0.5,
  edgeSoftness = 0.22
): HTMLCanvasElement {
  const { width, height, maskData, maskWidth, maskHeight, sourceCanvas } = cutout;

  // Build soft alpha mask at mask resolution
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = maskWidth;
  maskCanvas.height = maskHeight;
  const mCtx = maskCanvas.getContext('2d')!;
  const mImgData = mCtx.createImageData(maskWidth, maskHeight);

  const lo = clamp01(edgeThreshold - edgeSoftness);
  const hi = clamp01(edgeThreshold + edgeSoftness);

  for (let i = 0; i < maskData.length; i++) {
    const alpha = Math.round(smoothstep(lo, hi, maskData[i]) * 255);
    const p = i * 4;
    mImgData.data[p] = 255;
    mImgData.data[p + 1] = 255;
    mImgData.data[p + 2] = 255;
    mImgData.data[p + 3] = alpha;
  }
  mCtx.putImageData(mImgData, 0, 0);

  // Foreground cutout canvas at full source resolution with gentle edge smoothing
  const fgCanvas = document.createElement('canvas');
  fgCanvas.width = width;
  fgCanvas.height = height;
  const fgCtx = fgCanvas.getContext('2d')!;
  fgCtx.drawImage(sourceCanvas, 0, 0, width, height);
  fgCtx.globalCompositeOperation = 'destination-in';
  fgCtx.filter = 'blur(0.7px)';
  fgCtx.drawImage(maskCanvas, 0, 0, width, height);
  fgCtx.filter = 'none';
  fgCtx.globalCompositeOperation = 'source-over';

  // Composite onto chosen background color
  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext('2d')!;

  if (bgColor !== 'transparent') {
    outCtx.fillStyle = bgColor;
    outCtx.fillRect(0, 0, width, height);
  }
  outCtx.drawImage(fgCanvas, 0, 0, width, height);

  return outCanvas;
}
