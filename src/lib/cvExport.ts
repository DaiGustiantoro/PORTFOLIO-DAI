import { resolveFormalCvData } from '../components/cv/FormalCvSheet';
import {
  computeCvPrintFitScale,
  CV_SHEET_HEIGHT_PX,
  SAFE_PRINT_BOTTOM_BUFFER_PX,
} from './cvSettings';
import type { PortfolioBundle } from './types';

function esc(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const PRINT_ROOT_ID = 'cv-print-root';

function removePrintRoot(): void {
  const existing = document.getElementById(PRINT_ROOT_ID);
  if (existing) existing.remove();
}

function waitTwoFrames(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}

export function triggerPrintFormalCv(): void {
  const source = document.getElementById('cv-print-sheet');
  removePrintRoot();

  let cleanupTimer = 0;
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (cleanupTimer) window.clearTimeout(cleanupTimer);
    document.body.classList.remove('printing-cv');
    removePrintRoot();
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup);

  const runPrint = async () => {
    if (source) {
      const printRoot = document.createElement('div');
      printRoot.id = PRINT_ROOT_ID;
      printRoot.className = 'is-measuring';

      const clone = source.cloneNode(true) as HTMLElement;
      clone.removeAttribute('id');
      clone.classList.add('cv-print-clone-sheet');
      clone.style.setProperty('--cv-print-fit', '1');

      printRoot.appendChild(clone);
      document.body.appendChild(printRoot);

      try {
        if (document.fonts?.ready) {
          await document.fonts.ready;
        }
        await waitTwoFrames();

        const styles = window.getComputedStyle(clone);
        const padTop = parseFloat(styles.paddingTop) || 0;
        const padBottom = parseFloat(styles.paddingBottom) || 0;
        const inner = clone.querySelector<HTMLElement>('.cv-sheet-inner');

        if (inner) {
          const prevMinHeight = inner.style.minHeight;
          inner.style.minHeight = '0';
          const naturalInnerHeight = inner.scrollHeight;
          inner.style.minHeight = prevMinHeight;

          const safeAvailInner =
            CV_SHEET_HEIGHT_PX - padTop - padBottom - SAFE_PRINT_BOTTOM_BUFFER_PX;
          const fit = computeCvPrintFitScale(naturalInnerHeight, safeAvailInner, 0.82);
          if (fit < 1) {
            clone.style.setProperty('--cv-print-fit', String(fit));
          }
        }
      } catch {
        // Tetap lanjut cetak dengan skala 1 jika pengukuran gagal
      } finally {
        printRoot.classList.remove('is-measuring');
      }
    }

    document.body.classList.add('printing-cv');
    await waitTwoFrames();
    window.print();
    cleanupTimer = window.setTimeout(cleanup, 15000);
  };

  void runPrint();
}

export function downloadFormalCvDoc(bundle: PortfolioBundle): void {
  const cv = resolveFormalCvData(bundle);
  const contactItems = [cv.email, cv.phone, cv.location, cv.portfolioLink]
    .map((x) => x.trim())
    .filter(Boolean)
    .map(esc)
    .join(' &nbsp;|&nbsp; ');

  const section = (title: string, body: string) =>
    body
      ? `<h2 style="font-size:10.5pt;font-weight:bold;letter-spacing:0.06em;text-transform:uppercase;border-bottom:1px solid #000;padding-bottom:2px;margin:13px 0 6px 0;text-align:left;">${esc(title)}</h2>${body}`
      : '';

  const eduHtml =
    cv.sections.education && cv.education.length
      ? section(
          cv.labels.education,
          cv.education
            .map(
              (ed) =>
                `<div style="margin-bottom:8px;text-align:left;">
                  <table style="width:100%;border-collapse:collapse;"><tr>
                    <td style="font-weight:bold;padding:0;text-align:left;">${esc(ed.institution)}</td>
                    <td style="text-align:right;padding:0;font-size:9.5pt;">${esc(ed.period)}</td>
                  </tr><tr>
                    <td style="font-style:italic;padding:0;text-align:left;font-size:9.5pt;">${esc(ed.degree)}</td>
                    <td style="text-align:right;padding:0;font-size:9pt;">${esc(ed.location)}</td>
                  </tr></table>
                  ${
                    ed.details.length
                      ? `<ul style="margin:3px 0 0 18px;padding:0;">${ed.details.map((d) => `<li style="margin-bottom:2px;">${esc(d)}</li>`).join('')}</ul>`
                      : ''
                  }
                </div>`
            )
            .join('')
        )
      : '';

  const expHtml =
    cv.sections.experience && cv.experiences.length
      ? section(
          cv.labels.experience,
          cv.experiences
            .map(
              (ex) =>
                `<div style="margin-bottom:9px;text-align:left;">
                  <table style="width:100%;border-collapse:collapse;"><tr>
                    <td style="font-weight:bold;padding:0;text-align:left;">${esc(ex.role)}</td>
                    <td style="text-align:right;padding:0;font-size:9.5pt;">${esc(ex.period)}</td>
                  </tr><tr>
                    <td style="font-style:italic;padding:0;text-align:left;font-size:9.5pt;">${esc(ex.organization)}</td>
                    <td style="text-align:right;padding:0;font-size:9pt;">${esc(ex.location)}</td>
                  </tr></table>
                  ${
                    ex.bullets.length
                      ? `<ul style="margin:3px 0 0 18px;padding:0;">${ex.bullets.map((b) => `<li style="margin-bottom:2px;">${esc(b)}</li>`).join('')}</ul>`
                      : ''
                  }
                </div>`
            )
            .join('')
        )
      : '';

  const projHtml =
    cv.sections.projects && cv.projects.length
      ? section(
          cv.labels.projects,
          cv.projects
            .map(
              (pr) =>
                `<div style="margin-bottom:7px;text-align:left;">
                  <table style="width:100%;border-collapse:collapse;"><tr>
                    <td style="font-weight:bold;padding:0;text-align:left;">${esc(pr.title)}${pr.role ? ` <span style="font-weight:normal;font-style:italic;">— ${esc(pr.role)}</span>` : ''}</td>
                    <td style="text-align:right;padding:0;font-size:9.5pt;">${esc(pr.year)}</td>
                  </tr></table>
                  <p style="margin:2px 0 0 0;font-size:9.5pt;">${esc(pr.summary)}</p>
                  ${pr.tools ? `<p style="margin:1px 0 0 0;font-size:9pt;"><strong>${esc(cv.labels.toolsLabel)}:</strong> ${esc(pr.tools)}</p>` : ''}
                </div>`
            )
            .join('')
        )
      : '';

  const skillHtml =
    cv.sections.skills && cv.skills.length
      ? section(
          cv.labels.skills,
          cv.skills
            .map(
              (sk) =>
                `<p style="margin:0 0 3px 0;font-size:9.5pt;text-align:left;"><strong>${esc(sk.label)}:</strong> ${esc(sk.items)}</p>`
            )
            .join('')
        )
      : '';

  const achHtml =
    cv.sections.achievements && cv.achievements.length
      ? section(
          cv.labels.achievements,
          `<ul style="margin:3px 0 0 18px;padding:0;">${cv.achievements
            .map(
              (ac) =>
                `<li style="margin-bottom:3px;"><strong>${esc(ac.title)}</strong>${ac.issuer ? ` — ${esc(ac.issuer)}` : ''}${ac.year ? ` (${esc(ac.year)})` : ''}${ac.description ? `. ${esc(ac.description)}` : ''}</li>`
            )
            .join('')}</ul>`
        )
      : '';

  const docHtml = `<!doctype html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="${cv.lang}">
<head>
  <meta charset="utf-8" />
  <title>CV - ${esc(cv.fullName)}</title>
  <style>
    @page { size: A4; margin: 12mm 14mm; }
    body { font-family: ${cv.fontFamily}; font-size: 9.5pt; color: #0f172a; background: #fff; line-height: 1.38; text-align: left; }
  </style>
</head>
<body>
  <div style="border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:10px;text-align:left;">
    <h1 style="font-size:18pt;margin:0;color:#0f172a;text-align:left;">${esc(cv.fullName)}</h1>
    ${cv.rolePill ? `<p style="margin:3px 0 4px 0;font-size:10pt;color:#0050d8;font-weight:bold;text-align:left;">${esc(cv.rolePill)}</p>` : ''}
    ${contactItems ? `<p style="margin:0;font-size:8.5pt;color:#334155;text-align:left;">${contactItems}</p>` : ''}
    ${cv.academicLine ? `<p style="margin:2px 0 0 0;font-size:8.5pt;color:#64748b;text-align:left;">${esc(cv.academicLine)}</p>` : ''}
  </div>
  ${cv.sections.summary && cv.summary ? section(cv.labels.summary, `<p style="margin:0;text-align:left;">${esc(cv.summary)}</p>`) : ''}
  ${eduHtml}${expHtml}${projHtml}${skillHtml}${achHtml}
  ${
    cv.sections.activities && cv.activitiesSummary
      ? section(cv.labels.activities, `<p style="margin:0;text-align:left;">${esc(cv.activitiesSummary)}</p>`)
      : ''
  }
</body>
</html>`;

  const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = cv.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cv';
  a.href = url;
  a.download = `CV-${slug}.doc`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
