import { PDFDocument } from 'pdf-lib';
import {
  getResumeLabels,
  type JobResumeData,
  type ResumeTemplate,
} from '../data/resumeTemplates';

const A4_W = 1860;
const A4_H = 2630;
const FONT_FAMILY = "'Noto Sans Devanagari', 'DM Sans', 'Plus Jakarta Sans', sans-serif";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const paragraphs = text.split(/\r?\n/);
  const out: string[] = [];
  for (const para of paragraphs) {
    const clean = para.trim();
    if (!clean) continue;
    const words = clean.split(/\s+/);
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width <= maxW) {
        line = test;
      } else {
        if (line) out.push(line);
        line = w;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

async function drawCandidatePhoto(
  ctx: CanvasRenderingContext2D,
  src: string,
  x: number,
  y: number,
  size: number,
  shape: 'square' | 'circle',
  borderColor: string
) {
  try {
    const img = await loadImage(src);
    ctx.save();
    if (shape === 'circle') {
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    } else {
      drawRoundedRect(ctx, x, y, size, size, 16);
    }
    ctx.clip();

    const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    let sx = 0;
    let sy = 0;
    if (ratio > 1) {
      sw = img.naturalHeight;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth;
      sy = (img.naturalHeight - sh) * 0.18;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, size, size);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 5;
    if (shape === 'circle') {
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    } else {
      drawRoundedRect(ctx, x, y, size, size, 16);
    }
    ctx.stroke();
    ctx.restore();
  } catch {
    // Skip photo on decode error
  }
}

export async function renderJobResumeCanvas(
  data: JobResumeData,
  template: ResumeTemplate
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font load errors
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = A4_W;
  canvas.height = A4_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');

  const labels = getResumeLabels(data.docLang);
  const scale = data.fontSize === 'compact' ? 0.9 : data.fontSize === 'large' ? 1.08 : 1.0;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, A4_W, A4_H);

  const contactItems = [
    data.phone.trim(),
    data.email.trim(),
    data.location.trim(),
    data.linkedin.trim(),
  ].filter(Boolean);

  const validExperience = data.showExperience
    ? data.experience.filter((e) => e.role.trim() || e.company.trim() || e.highlights.trim())
    : [];
  const validEducation = data.showEducation
    ? data.education.filter((e) => e.degree.trim() || e.institute.trim())
    : [];
  const validProjects = data.showProjects
    ? data.projects.filter((p) => p.title.trim() || p.description.trim())
    : [];
  const validSkills = data.showSkills ? data.skills.filter((s) => s.trim()) : [];
  const personalRows = data.showPersonal
    ? [
        { label: labels.dob, value: data.dob.trim() },
        { label: labels.maritalStatus, value: data.maritalStatus.trim() },
        { label: labels.nationality, value: data.nationality.trim() },
        { label: labels.hobbies, value: data.hobbies.trim() },
      ].filter((r) => r.value)
    : [];

  const bodySize = Math.round(28 * scale);
  const lineH = Math.round(41 * scale);
  const sectionSize = Math.round(30 * scale);

  const drawHeading = (x: number, y: number, w: number, title: string): number => {
    ctx.save();
    if (template.layout === 'govt-box') {
      ctx.fillStyle = template.tintBg;
      ctx.fillRect(x, y, w, 50);
      ctx.fillStyle = template.primary;
      ctx.font = `700 ${sectionSize - 2}px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(title.toUpperCase(), x + 16, y + 26);
      ctx.strokeStyle = template.primary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y + 50);
      ctx.lineTo(x + w, y + 50);
      ctx.stroke();
      ctx.restore();
      return y + 66;
    }

    ctx.fillStyle = template.layout === 'minimal' ? template.accent : template.primary;
    ctx.font = `800 ${sectionSize}px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title.toUpperCase(), x, y);

    if (template.layout !== 'minimal') {
      ctx.strokeStyle = template.accent;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x, y + 40);
      ctx.lineTo(x + w, y + 40);
      ctx.stroke();
      ctx.restore();
      return y + 56;
    }

    ctx.restore();
    return y + 46;
  };

  // --- LAYOUT: TWO-COLUMN SIDEBAR ---
  if (template.layout === 'sidebar-left') {
    const sideW = 590;
    ctx.fillStyle = template.sidebarBg;
    ctx.fillRect(0, 0, sideW, A4_H);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sideW, 0);
    ctx.lineTo(sideW, A4_H);
    ctx.stroke();

    // Sidebar content
    let sy = 90;
    const sx = 64;
    const sw = sideW - 128;

    if (data.showPhoto && data.photoDataUrl) {
      await drawCandidatePhoto(ctx, data.photoDataUrl, sx, sy, 220, data.photoShape, template.accent);
      sy += 250;
    }

    ctx.fillStyle = template.primary;
    ctx.font = `800 ${Math.round(44 * scale)}px ${FONT_FAMILY}`;
    ctx.textBaseline = 'top';
    for (const ln of wrapLines(ctx, data.fullName || 'Your Name', sw)) {
      ctx.fillText(ln, sx, sy);
      sy += Math.round(54 * scale);
    }

    if (data.jobTitle.trim()) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 ${Math.round(28 * scale)}px ${FONT_FAMILY}`;
      sy += 6;
      for (const ln of wrapLines(ctx, data.jobTitle, sw)) {
        ctx.fillText(ln, sx, sy);
        sy += Math.round(38 * scale);
      }
    }
    sy += 36;

    if (contactItems.length > 0) {
      sy = drawHeading(sx, sy, sw, data.docLang === 'mr' ? 'संपर्क' : 'Contact');
      ctx.fillStyle = '#334155';
      ctx.font = `500 ${bodySize - 2}px ${FONT_FAMILY}`;
      for (const item of contactItems) {
        for (const ln of wrapLines(ctx, item, sw)) {
          ctx.fillText(ln, sx, sy);
          sy += lineH - 4;
        }
      }
      sy += 28;
    }

    if (validSkills.length > 0) {
      sy = drawHeading(sx, sy, sw, labels.skills);
      ctx.font = `500 ${bodySize - 2}px ${FONT_FAMILY}`;
      for (const sk of validSkills) {
        ctx.fillStyle = template.accent;
        ctx.beginPath();
        ctx.arc(sx + 8, sy + 14, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1E293B';
        for (const ln of wrapLines(ctx, sk, sw - 26)) {
          ctx.fillText(ln, sx + 24, sy);
          sy += lineH - 4;
        }
      }
      sy += 28;
    }

    if (data.showLanguages && data.languagesKnown.trim()) {
      sy = drawHeading(sx, sy, sw, labels.languages);
      ctx.fillStyle = '#334155';
      ctx.font = `500 ${bodySize - 2}px ${FONT_FAMILY}`;
      for (const ln of wrapLines(ctx, data.languagesKnown, sw)) {
        ctx.fillText(ln, sx, sy);
        sy += lineH - 4;
      }
      sy += 28;
    }

    if (personalRows.length > 0) {
      sy = drawHeading(sx, sy, sw, labels.personal);
      ctx.font = `500 ${bodySize - 2}px ${FONT_FAMILY}`;
      for (const r of personalRows) {
        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${bodySize - 3}px ${FONT_FAMILY}`;
        ctx.fillText(`${r.label}:`, sx, sy);
        sy += lineH - 8;
        ctx.fillStyle = '#334155';
        ctx.font = `500 ${bodySize - 3}px ${FONT_FAMILY}`;
        for (const ln of wrapLines(ctx, r.value, sw)) {
          ctx.fillText(ln, sx, sy);
          sy += lineH - 4;
        }
        sy += 8;
      }
    }

    // Main column
    const mx = sideW + 76;
    const mw = A4_W - mx - 76;
    let my = 96;

    if (data.showObjective && data.careerObjective.trim()) {
      my = drawHeading(mx, my, mw, labels.objective);
      ctx.fillStyle = '#334155';
      ctx.font = `500 ${bodySize}px ${FONT_FAMILY}`;
      for (const ln of wrapLines(ctx, data.careerObjective, mw)) {
        ctx.fillText(ln, mx, my);
        my += lineH;
      }
      my += 30;
    }

    if (validExperience.length > 0) {
      my = drawHeading(mx, my, mw, labels.experience);
      for (const exp of validExperience) {
        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${bodySize + 2}px ${FONT_FAMILY}`;
        const titleStr = exp.company ? `${exp.role} · ${exp.company}` : exp.role;
        ctx.fillText(titleStr, mx, my, mw - 240);
        if (exp.duration) {
          ctx.fillStyle = template.accent;
          ctx.font = `700 ${bodySize - 3}px ${FONT_FAMILY}`;
          ctx.textAlign = 'right';
          ctx.fillText(exp.duration, mx + mw, my + 2);
          ctx.textAlign = 'left';
        }
        my += lineH;
        if (exp.highlights.trim()) {
          ctx.fillStyle = '#334155';
          ctx.font = `500 ${bodySize}px ${FONT_FAMILY}`;
          for (const ln of wrapLines(ctx, exp.highlights, mw)) {
            ctx.fillText(ln, mx, my);
            my += lineH;
          }
        }
        my += 18;
      }
      my += 16;
    }

    if (validEducation.length > 0) {
      my = drawHeading(mx, my, mw, labels.education);
      for (const edu of validEducation) {
        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${bodySize + 1}px ${FONT_FAMILY}`;
        ctx.fillText(edu.degree, mx, my, mw - 220);
        ctx.fillStyle = template.accent;
        ctx.font = `700 ${bodySize - 2}px ${FONT_FAMILY}`;
        ctx.textAlign = 'right';
        ctx.fillText([edu.year, edu.score].filter(Boolean).join(' · '), mx + mw, my);
        ctx.textAlign = 'left';
        my += lineH - 4;
        if (edu.institute.trim()) {
          ctx.fillStyle = '#475569';
          ctx.font = `500 ${bodySize - 2}px ${FONT_FAMILY}`;
          ctx.fillText(edu.institute, mx, my);
          my += lineH;
        }
        my += 10;
      }
      my += 18;
    }

    if (validProjects.length > 0) {
      my = drawHeading(mx, my, mw, labels.projects);
      for (const proj of validProjects) {
        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${bodySize + 1}px ${FONT_FAMILY}`;
        ctx.fillText(proj.title, mx, my, mw - 240);
        if (proj.subtitle) {
          ctx.fillStyle = '#64748B';
          ctx.font = `600 ${bodySize - 4}px ${FONT_FAMILY}`;
          ctx.textAlign = 'right';
          ctx.fillText(proj.subtitle, mx + mw, my + 2);
          ctx.textAlign = 'left';
        }
        my += lineH - 2;
        if (proj.description.trim()) {
          ctx.fillStyle = '#334155';
          ctx.font = `500 ${bodySize - 1}px ${FONT_FAMILY}`;
          for (const ln of wrapLines(ctx, proj.description, mw)) {
            ctx.fillText(ln, mx, my);
            my += lineH - 2;
          }
        }
        my += 14;
      }
    }

    if (data.showDeclaration && data.declarationText.trim()) {
      const decY = Math.max(my + 30, A4_H - 270);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx, decY);
      ctx.lineTo(mx + mw, decY);
      ctx.stroke();

      let dy = decY + 22;
      ctx.fillStyle = template.primary;
      ctx.font = `800 ${bodySize - 2}px ${FONT_FAMILY}`;
      ctx.fillText(labels.declaration.toUpperCase(), mx, dy);
      dy += 36;
      ctx.fillStyle = '#334155';
      ctx.font = `500 ${bodySize - 3}px ${FONT_FAMILY}`;
      for (const ln of wrapLines(ctx, data.declarationText, mw)) {
        ctx.fillText(ln, mx, dy);
        dy += lineH - 6;
      }
      dy += 28;
      ctx.fillStyle = '#334155';
      ctx.fillText(`${labels.place}: ${data.place || '—'}   |   ${labels.date}: ${data.date || '—'}`, mx, dy);
      ctx.fillStyle = '#0F172A';
      ctx.font = `700 ${bodySize - 2}px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      ctx.fillText(data.fullName || labels.signature, mx + mw, dy);
      ctx.textAlign = 'left';
    }

    return canvas;
  }

  // --- SINGLE-COLUMN LAYOUTS (Classic, Header Band, Minimal, Govt Formal) ---
  const isHeaderBand = template.layout === 'header-band';
  const isGovtBox = template.layout === 'govt-box';

  if (isGovtBox) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5;
    ctx.strokeRect(56, 56, A4_W - 112, A4_H - 112);
  }

  const leftX = isGovtBox ? 112 : 108;
  const contentW = A4_W - leftX * 2;
  let y = isHeaderBand ? 0 : isGovtBox ? 104 : 96;

  // Header
  if (isHeaderBand) {
    const bandH = 310;
    ctx.fillStyle = template.primary;
    ctx.fillRect(0, 0, A4_W, bandH);

    const textW = data.showPhoto && data.photoDataUrl ? contentW - 230 : contentW;
    let hy = 68;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(56 * scale)}px ${FONT_FAMILY}`;
    ctx.textBaseline = 'top';
    ctx.fillText(data.fullName || 'Your Full Name', leftX, hy, textW);
    hy += 72;

    if (data.jobTitle.trim()) {
      ctx.fillStyle = '#BAE6FD';
      ctx.font = `700 ${Math.round(32 * scale)}px ${FONT_FAMILY}`;
      ctx.fillText(data.jobTitle, leftX, hy, textW);
      hy += 50;
    }

    if (contactItems.length > 0) {
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `500 ${Math.round(25 * scale)}px ${FONT_FAMILY}`;
      ctx.fillText(contactItems.join('   ·   '), leftX, hy, textW);
    }

    if (data.showPhoto && data.photoDataUrl) {
      await drawCandidatePhoto(
        ctx,
        data.photoDataUrl,
        leftX + contentW - 196,
        56,
        196,
        data.photoShape,
        '#BAE6FD'
      );
    }
    y = bandH + 46;
  } else {
    const textW = data.showPhoto && data.photoDataUrl ? contentW - 230 : contentW;
    const headerStartY = y;

    if (isGovtBox) {
      ctx.fillStyle = template.accent;
      ctx.font = `800 24px ${FONT_FAMILY}`;
      ctx.textBaseline = 'top';
      ctx.fillText(data.docLang === 'mr' ? 'नोकरीसाठी रेझ्युमे / बायोडाटा' : 'CURRICULUM VITAE', leftX, y);
      y += 38;
    }

    ctx.fillStyle = template.primary;
    ctx.font = `800 ${Math.round(54 * scale)}px ${FONT_FAMILY}`;
    ctx.textBaseline = 'top';
    ctx.fillText(data.fullName || 'Your Full Name', leftX, y, textW);
    y += 68;

    if (data.jobTitle.trim()) {
      ctx.fillStyle = template.accent;
      ctx.font = `700 ${Math.round(31 * scale)}px ${FONT_FAMILY}`;
      ctx.fillText(data.jobTitle, leftX, y, textW);
      y += 46;
    }

    if (contactItems.length > 0) {
      ctx.fillStyle = '#475569';
      ctx.font = `500 ${Math.round(25 * scale)}px ${FONT_FAMILY}`;
      for (const ln of wrapLines(ctx, contactItems.join('   ·   '), textW)) {
        ctx.fillText(ln, leftX, y);
        y += 34;
      }
    }

    if (data.showPhoto && data.photoDataUrl) {
      await drawCandidatePhoto(
        ctx,
        data.photoDataUrl,
        leftX + contentW - 190,
        headerStartY,
        190,
        data.photoShape,
        template.accent
      );
      y = Math.max(y, headerStartY + 206);
    }

    y += 18;
    ctx.strokeStyle = isGovtBox ? template.primary : '#CBD5E1';
    ctx.lineWidth = isGovtBox ? 4 : 2.5;
    ctx.beginPath();
    ctx.moveTo(leftX, y);
    ctx.lineTo(leftX + contentW, y);
    ctx.stroke();
    y += 36;
  }

  // Career Objective
  if (data.showObjective && data.careerObjective.trim()) {
    y = drawHeading(leftX, y, contentW, labels.objective);
    ctx.fillStyle = '#334155';
    ctx.font = `500 ${bodySize}px ${FONT_FAMILY}`;
    for (const ln of wrapLines(ctx, data.careerObjective, contentW)) {
      ctx.fillText(ln, leftX, y);
      y += lineH;
    }
    y += 26;
  }

  // Experience
  if (validExperience.length > 0) {
    y = drawHeading(leftX, y, contentW, labels.experience);
    for (const exp of validExperience) {
      ctx.fillStyle = '#0F172A';
      ctx.font = `700 ${bodySize + 2}px ${FONT_FAMILY}`;
      const titleStr = exp.company ? `${exp.role}  ·  ${exp.company}` : exp.role;
      ctx.fillText(titleStr, leftX, y, contentW - 280);
      if (exp.duration) {
        ctx.fillStyle = template.accent;
        ctx.font = `700 ${bodySize - 2}px ${FONT_FAMILY}`;
        ctx.textAlign = 'right';
        ctx.fillText(exp.duration, leftX + contentW, y + 2);
        ctx.textAlign = 'left';
      }
      y += lineH;
      if (exp.highlights.trim()) {
        ctx.fillStyle = '#334155';
        ctx.font = `500 ${bodySize}px ${FONT_FAMILY}`;
        for (const ln of wrapLines(ctx, exp.highlights, contentW)) {
          ctx.fillText(ln, leftX, y);
          y += lineH;
        }
      }
      y += 16;
    }
    y += 16;
  }

  // Education
  if (validEducation.length > 0) {
    y = drawHeading(leftX, y, contentW, labels.education);
    if (isGovtBox) {
      const cols = [0.32, 0.42, 0.12, 0.14].map((p) => Math.round(contentW * p));
      const rowH = 54;
      const drawTableRow = (cells: string[], isHead: boolean) => {
        let cx = leftX;
        cells.forEach((cell, idx) => {
          const cw = cols[idx];
          if (isHead) {
            ctx.fillStyle = template.tintBg;
            ctx.fillRect(cx, y, cw, rowH);
          }
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 2;
          ctx.strokeRect(cx, y, cw, rowH);

          ctx.fillStyle = isHead ? template.primary : '#1E293B';
          ctx.font = `${isHead || idx === 0 ? '700' : '500'} ${bodySize - 4}px ${FONT_FAMILY}`;
          ctx.textBaseline = 'middle';
          ctx.textAlign = idx >= 2 ? 'center' : 'left';
          ctx.fillText(cell || '—', idx >= 2 ? cx + cw / 2 : cx + 14, y + rowH / 2, cw - 24);
          cx += cw;
        });
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        y += rowH;
      };
      drawTableRow([labels.degreeCol, labels.instituteCol, labels.yearCol, labels.scoreCol], true);
      for (const edu of validEducation) {
        drawTableRow([edu.degree, edu.institute, edu.year, edu.score], false);
      }
      y += 28;
    } else {
      for (const edu of validEducation) {
        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${bodySize + 1}px ${FONT_FAMILY}`;
        ctx.fillText(edu.degree, leftX, y, contentW - 260);
        ctx.fillStyle = template.accent;
        ctx.font = `700 ${bodySize - 2}px ${FONT_FAMILY}`;
        ctx.textAlign = 'right';
        ctx.fillText([edu.year, edu.score].filter(Boolean).join(' · '), leftX + contentW, y);
        ctx.textAlign = 'left';
        y += lineH - 4;
        if (edu.institute.trim()) {
          ctx.fillStyle = '#475569';
          ctx.font = `500 ${bodySize - 2}px ${FONT_FAMILY}`;
          ctx.fillText(edu.institute, leftX, y);
          y += lineH;
        }
        y += 8;
      }
      y += 18;
    }
  }

  // Skills
  if (validSkills.length > 0) {
    y = drawHeading(leftX, y, contentW, labels.skills);
    let sx = leftX;
    let sy = y;
    const chipH = 44;
    const gap = 14;
    ctx.font = `600 ${bodySize - 3}px ${FONT_FAMILY}`;
    for (const sk of validSkills) {
      const tw = ctx.measureText(sk).width + 36;
      if (sx + tw > leftX + contentW) {
        sx = leftX;
        sy += chipH + gap;
      }
      drawRoundedRect(ctx, sx, sy, tw, chipH, 10);
      ctx.fillStyle = template.tintBg;
      ctx.fill();
      ctx.fillStyle = template.primary;
      ctx.textBaseline = 'middle';
      ctx.fillText(sk, sx + 18, sy + chipH / 2 + 1);
      sx += tw + gap;
    }
    ctx.textBaseline = 'top';
    y = sy + chipH + 30;
  }

  // Projects & Certifications
  if (validProjects.length > 0) {
    y = drawHeading(leftX, y, contentW, labels.projects);
    for (const proj of validProjects) {
      ctx.fillStyle = '#0F172A';
      ctx.font = `700 ${bodySize + 1}px ${FONT_FAMILY}`;
      ctx.fillText(proj.title, leftX, y, contentW - 300);
      if (proj.subtitle) {
        ctx.fillStyle = '#64748B';
        ctx.font = `600 ${bodySize - 4}px ${FONT_FAMILY}`;
        ctx.textAlign = 'right';
        ctx.fillText(proj.subtitle, leftX + contentW, y + 2);
        ctx.textAlign = 'left';
      }
      y += lineH - 2;
      if (proj.description.trim()) {
        ctx.fillStyle = '#334155';
        ctx.font = `500 ${bodySize - 1}px ${FONT_FAMILY}`;
        for (const ln of wrapLines(ctx, proj.description, contentW)) {
          ctx.fillText(ln, leftX, y);
          y += lineH - 2;
        }
      }
      y += 14;
    }
    y += 14;
  }

  // Languages
  if (data.showLanguages && data.languagesKnown.trim()) {
    y = drawHeading(leftX, y, contentW, labels.languages);
    ctx.fillStyle = '#334155';
    ctx.font = `500 ${bodySize}px ${FONT_FAMILY}`;
    ctx.fillText(data.languagesKnown, leftX, y);
    y += lineH + 20;
  }

  // Personal Details
  if (personalRows.length > 0) {
    y = drawHeading(leftX, y, contentW, labels.personal);
    const colW = contentW / 2;
    for (let i = 0; i < personalRows.length; i += 2) {
      const left = personalRows[i];
      const right = personalRows[i + 1];
      ctx.fillStyle = '#0F172A';
      ctx.font = `700 ${bodySize - 2}px ${FONT_FAMILY}`;
      ctx.fillText(`${left.label}:`, leftX, y);
      const lw = ctx.measureText(`${left.label}: `).width;
      ctx.fillStyle = '#334155';
      ctx.font = `500 ${bodySize - 2}px ${FONT_FAMILY}`;
      ctx.fillText(left.value, leftX + lw, y, colW - lw - 20);

      if (right) {
        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${bodySize - 2}px ${FONT_FAMILY}`;
        ctx.fillText(`${right.label}:`, leftX + colW, y);
        const rw = ctx.measureText(`${right.label}: `).width;
        ctx.fillStyle = '#334155';
        ctx.font = `500 ${bodySize - 2}px ${FONT_FAMILY}`;
        ctx.fillText(right.value, leftX + colW + rw, y, colW - rw - 10);
      }
      y += lineH;
    }
    y += 18;
  }

  // Declaration
  if (data.showDeclaration && data.declarationText.trim()) {
    const decY = Math.min(Math.max(y + 14, A4_H - 290), A4_H - 220);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftX, decY);
    ctx.lineTo(leftX + contentW, decY);
    ctx.stroke();

    let dy = decY + 20;
    ctx.fillStyle = template.primary;
    ctx.font = `800 ${bodySize - 2}px ${FONT_FAMILY}`;
    ctx.fillText(labels.declaration.toUpperCase(), leftX, dy);
    dy += 34;

    ctx.fillStyle = '#334155';
    ctx.font = `500 ${bodySize - 3}px ${FONT_FAMILY}`;
    for (const ln of wrapLines(ctx, data.declarationText, contentW)) {
      ctx.fillText(ln, leftX, dy);
      dy += lineH - 6;
    }
    dy += 26;
    ctx.fillText(
      `${labels.place}: ${data.place || '—'}    |    ${labels.date}: ${data.date || '—'}`,
      leftX,
      dy
    );
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 ${bodySize - 1}px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.fillText(data.fullName || labels.signature, leftX + contentW, dy);
    ctx.textAlign = 'left';
  }

  return canvas;
}

export async function exportJobResumeJpg(
  data: JobResumeData,
  template: ResumeTemplate
): Promise<string> {
  const canvas = await renderJobResumeCanvas(data, template);
  return canvas.toDataURL('image/jpeg', 0.96);
}

export async function exportJobResumePng(
  data: JobResumeData,
  template: ResumeTemplate
): Promise<string> {
  const canvas = await renderJobResumeCanvas(data, template);
  return canvas.toDataURL('image/png');
}

export async function exportJobResumePdfBytes(
  data: JobResumeData,
  template: ResumeTemplate
): Promise<Uint8Array> {
  const canvas = await renderJobResumeCanvas(data, template);
  const jpgUrl = canvas.toDataURL('image/jpeg', 0.95);
  const res = await fetch(jpgUrl);
  const jpgBytes = new Uint8Array(await res.arrayBuffer());

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // Exact ISO A4
  const embedded = await pdfDoc.embedJpg(jpgBytes);
  page.drawImage(embedded, {
    x: 0,
    y: 0,
    width: 595.28,
    height: 841.89,
  });
  return pdfDoc.save();
}
