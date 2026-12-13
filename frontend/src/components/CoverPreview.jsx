// Renders the A4 cover sheet exactly as it will be exported, following the
// real Premier University cover format (from a student's actual lab report
// and assignment covers), in the layout approved by the project owner on
// 6 Dec 2026: a large crest beside the serif "Premier University" header
// with the "Center of Excellence for Quality Learning" tagline, the
// DEPARTMENT OF line CENTRED and underlined, a big underlined centred
// document title, the course block on FULL-WIDTH lines (labels in a fixed
// column, values running the whole page width — never squeezed into a
// half-page column), the Performance / Due / Submission dates in one clean
// three-column row, a SUBMITTED TO block (added, as the original format has
// none) on the left ABOVE the remarks box, and a bordered SUBMITTED BY
// table on the right. The whole bottom section follows the university's
// own template exactly: Times New Roman throughout (every fixed heading
// and label bold, the student's own entries regular), slightly larger
// text, and a
// REMARKS box in the official proportions (tall header cell with REMARKS
// centred at the top, the four divided marks cells, then a divided empty
// row with room for the teacher's marks/signature) at its natural height
// beside the taller SUBMITTED BY table. The content keeps an extra-wide
// left margin because covers are stapled on that side, and a large faint
// crest watermark sits behind everything, inside the navy double frame.
// Lab Index and Group Project follow the same Premier styling with the
// structure used by the USTC/IIUC generators.
import { useLayoutEffect, useRef, useState } from 'react';

export function formatDateBD(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

const NAVY = '#0d1b3e';
const BLUE = '#1e3a8a';
const MAROON = '#7b2d26';

// "Department Of Electrical And Electronic Engineering" — the first
// character of every word capitalised, the rest small, as requested.
const titleCase = (str) =>
  (str || '').replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
const TINT = '#eef4fb';

const TITLES = {
  assignment: 'ASSIGNMENT',
  'lab-report': 'LAB REPORT',
  'lab-index': 'LAB INDEX',
  'group-project': 'GROUP PROJECT',
};

// One full-width "LABEL : value" line, as typed on the real covers. The
// label column is fixed; the value takes the rest of the page width.
function Line({ label, value, width }) {
  return (
    <p style={{ margin: '0 0 4.4mm', display: 'flex', alignItems: 'baseline', lineHeight: 1.35 }}>
      <span style={{ fontWeight: 'bold', fontSize: '13pt', letterSpacing: '0.4px', width: width || '49mm', flexShrink: 0 }}>{label}</span>
      <span style={{ fontWeight: 'bold', width: '5mm', flexShrink: 0 }}>:</span>
      <span>{value || ''}</span>
    </p>
  );
}

// Performance / Due / Submission dates in one organised row (approved
// layout): small bold label above each value, hairline rules above and
// below, thin dividers between. With a single item (group projects) it
// renders one centred cell.
function DatesRow({ items }) {
  const visible = items.filter((it) => it);
  if (!visible.length) return null;
  return (
    <div
      style={{
        display: 'flex',
        marginTop: '9mm',
        borderTop: '0.8pt solid #999',
        borderBottom: '0.8pt solid #999',
        padding: '3.4mm 0',
      }}
    >
      {visible.map((it, i) => (
        <div
          key={it.label}
          style={{
            flex: 1,
            textAlign: 'center',
            borderLeft: i > 0 ? '0.8pt solid #bbb' : 'none',
          }}
        >
          <div style={{ fontSize: '10.5pt', fontWeight: 'bold', letterSpacing: '0.8pt', color: '#333' }}>{it.label}</div>
          <div style={{ fontSize: '14pt', marginTop: '1.2mm' }}>{it.value || ''}</div>
        </div>
      ))}
    </div>
  );
}

// The REMARKS box in the exact official structure and proportions (from
// the university's own cover template): a tall header cell with "REMARKS"
// centred at the top, the four marks criteria in divided cells, then a
// divided empty row with room for marks and the teacher's signature. It
// keeps its natural height — it does not stretch to match the SUBMITTED
// BY table, exactly as on the official covers. It is built as a real
// <table> with fixed layout on purpose: the site's PDF export renders
// the page with html2canvas, which cannot lay out CSS grid — a grid
// version of this box exported with its cells collapsed and the text
// spilling outside them, while tables export exactly as they look.
function RemarksBox() {
  const crit = {
    border: '1pt solid #111',
    textAlign: 'center',
    fontSize: '9pt',
    fontWeight: 'bold',
    padding: '2.4mm 0.5mm',
    lineHeight: 1.3,
  };
  const empty = { border: '1pt solid #111' };
  return (
    <table style={{ borderCollapse: 'collapse', width: '100%', tableLayout: 'fixed', marginTop: '5mm', border: '1.5pt solid #111' }}>
      <colgroup>
        <col style={{ width: '23%' }} />
        <col style={{ width: '26%' }} />
        <col style={{ width: '28%' }} />
        <col style={{ width: '23%' }} />
      </colgroup>
      <tbody>
        <tr>
          <td colSpan={4} style={{ borderBottom: '1pt solid #111', textAlign: 'center', padding: '1.8mm 0 2.8mm' }}>
            <span
              style={{
                fontWeight: 'bold',
                fontSize: '13pt',
                letterSpacing: '1pt',
                textDecoration: 'underline',
                textUnderlineOffset: '3pt',
              }}
            >
              REMARKS
            </span>
            {/* Two further "Remarks" lines in white, as requested — present
                in the document but invisible against the white page. They
                sit outside the underlined span so no underline shows. */}
            <div style={{ color: '#ffffff', fontSize: '11pt', lineHeight: 1.2, marginTop: '0.5mm' }}>
              Remarks
              <br />
              Remarks
            </div>
          </td>
        </tr>
        <tr>
          <td style={crit}>
            Writing
            <br />
            Skills (5)
          </td>
          <td style={crit}>
            Result
            <br />
            Analysis (5)
          </td>
          <td style={crit}>
            Content &amp;
            <br />
            Quality (5)
          </td>
          <td style={{ ...crit, whiteSpace: 'nowrap', fontSize: '9.5pt' }}>
            <u>Total-15</u>
          </td>
        </tr>
        <tr style={{ height: '10mm' }}>
          <td style={empty} />
          <td style={empty} />
          <td style={empty} />
          <td style={empty} />
        </tr>
      </tbody>
    </table>
  );
}

// The bordered SUBMITTED BY table from the real covers. The whole cover —
// this table included — is set in Times New Roman, with every fixed
// heading/label in bold and only the student's own entries in regular.
function SubmittedByTable({ data }) {
  const lab = { border: '1px solid #333', padding: '2.3mm 3mm', fontWeight: 'bold', whiteSpace: 'nowrap', fontSize: '13pt' };
  const val = { border: '1px solid #333', padding: '2.3mm 3mm', fontSize: '13pt' };
  const ctr = { ...val, textAlign: 'center' };
  const session = data.sessionTerm && data.sessionYear ? `${data.sessionTerm}-${data.sessionYear}` : '';
  return (
    <table style={{ borderCollapse: 'collapse', width: '94mm', fontSize: '13pt' }}>
      <tbody>
        <tr>
          <td colSpan={4} style={{ border: '1px solid #333', padding: '2.3mm 3mm' }}>
            <span style={{ fontWeight: 'bold', textDecoration: 'underline', textUnderlineOffset: '3pt', letterSpacing: '0.5px' }}>SUBMITTED BY</span>
            <div style={{ marginTop: '1.5mm', lineHeight: 1.5 }}>
              NAME : <span style={{ fontWeight: 'bold' }}>{data.studentName || ''}</span>
              <br />
              ID : {data.studentId || ''}
            </div>
          </td>
        </tr>
        <tr>
          <td colSpan={4} style={{ ...val, lineHeight: 1.5 }}>
            Contact No : <span style={{ textDecoration: 'none', color: 'inherit' }}>{data.contactNo || ''}</span>
            <br />
            Email : <span style={{ textDecoration: 'none', color: 'inherit' }}>{data.email || ''}</span>
          </td>
        </tr>
        <tr>
          <td style={lab}>SEMESTER</td>
          <td style={ctr}>{data.semesterOrd || ''}</td>
          <td style={lab}>BATCH</td>
          <td style={ctr}>{data.batch || ''}</td>
        </tr>
        <tr>
          <td style={lab}>SESSION</td>
          <td style={ctr} colSpan={3}>{session}</td>
        </tr>
        <tr>
          <td style={lab}>SECTION</td>
          <td style={ctr}>{data.section || ''}</td>
          <td style={lab}>GROUP</td>
          <td style={ctr}>{data.group || ''}</td>
        </tr>
        <tr>
          <td style={lab}>TOTAL PAGE</td>
          <td style={val} colSpan={3}>{data.totalPage || ''}</td>
        </tr>
      </tbody>
    </table>
  );
}

export default function CoverPreview({ data, deptName, deptShort, showWatermark = true }) {
  // Fit-to-one-page: the sheet is exactly A4. Tall content (many lab-index
  // rows or group members) is measured after every render and, only when too
  // tall, scaled down just enough to fit — frame, crest and page size never
  // change, and ordinary covers render at 100%.
  const fitRef = useRef(null);
  const [fit, setFit] = useState({ scale: 1, height: null });
  useLayoutEffect(() => {
    const el = fitRef.current;
    if (!el) return;
    const AVAILABLE = 1005; // 297mm minus .cover-body padding, px @96dpi
    const measure = () => {
      // Iterate to a fixed point: applying a scale widens the content
      // (width compensation), which can change its height, so measure,
      // apply, and re-measure until the scale settles — otherwise tall
      // covers end up either overflowing or shrunk more than needed.
      let scale = 1;
      let h = el.scrollHeight;
      for (let i = 0; i < 5; i++) {
        const next = h > AVAILABLE ? Math.max(0.5, AVAILABLE / h) : 1;
        if (Math.abs(next - scale) < 0.005) {
          scale = Math.min(scale, next);
          break;
        }
        scale = next;
        el.style.transform = scale < 1 ? `scale(${scale})` : 'none';
        el.style.width = scale < 1 ? `${100 / scale}%` : '100%';
        h = el.scrollHeight;
      }
      const height = Math.round(h * scale);
      setFit((prev) => (prev.scale === scale && prev.height === height ? prev : { scale, height }));
    };
    measure();
    // Re-measure once everything (including the crest image) has loaded,
    // so tall covers can never spill past the frame.
    window.addEventListener('load', measure);
    return () => window.removeEventListener('load', measure);
  }, [data]);

  const isProposal = data.type === 'proposal';
  const title = isProposal ? (data.heading || 'Project Proposal').toUpperCase() : TITLES[data.type] || 'ASSIGNMENT';
  const isReport = data.type === 'lab-report';
  const isStd = data.type === 'assignment' || data.type === 'lab-report';
  const deptOf = deptName ? `Dept. of ${deptName}` : '';

  const isIndex = data.type === 'lab-index';
  const rowCount = (data.experiments || []).length;
  const cellPad = rowCount > 20 ? '0.7mm 1.4mm' : rowCount > 12 ? '0.9mm 1.6mm' : '1.3mm 1.8mm';
  const tableFont = rowCount > 20 ? '9.5pt' : rowCount > 12 ? '10.5pt' : '11.5pt';
  const memberCount = (data.members || []).length;

  const courseLines = (
    <>
      <Line label="COURSE CODE" value={data.courseCode} />
      <Line label="COURSE TITLE" value={data.courseTitle} />
      {data.type === 'assignment' && (
        <>
          <div style={{ height: '3mm' }} />
          <Line label="ASSIGNMENT NO." value={data.number} />
          <Line label="ASSIGNMENT TITLE" value={data.title} />
        </>
      )}
      {isReport && (
        <>
          <div style={{ height: '3mm' }} />
          <Line label="REPORT NO." value={data.number} />
          <Line label="REPORT TITLE" value={data.title} />
        </>
      )}
      {data.type === 'group-project' && (
        <>
          <div style={{ height: '3mm' }} />
          <Line label="PROJECT TITLE" value={data.title} />
        </>
      )}
      {data.type === 'lab-index' && data.title && <Line label="TOPIC" value={data.title} />}
    </>
  );

  const submittedTo = (
    <div>
      <p style={{ fontWeight: 'bold', textDecoration: 'underline', textUnderlineOffset: '3pt', margin: '0 0 3.4mm', letterSpacing: '1.5pt', fontSize: '14pt' }}>SUBMITTED TO</p>
      <p style={{ margin: 0, fontSize: '14pt', lineHeight: 1.4, fontWeight: 'bold' }}>{data.teacherName || ''}</p>
      {data.teacherDesignation && <p style={{ margin: '0.8mm 0 0', fontSize: '13pt', lineHeight: 1 }}>{data.teacherDesignation}</p>}
      <p style={{ margin: '1.2mm 0 0', fontSize: '13pt', lineHeight: 1.4 }}>{deptOf ? `${deptOf}, Premier University` : 'Premier University'}</p>
    </div>
  );

  // Credit line shows the site the student is actually on (Vercel or
  // Netlify copy), so it is never the wrong domain.
  const siteHost =
    typeof window !== 'undefined' && !/localhost|127\.0\.0\.1/.test(window.location.hostname)
      ? window.location.hostname
      : 'puc-cover.vercel.app';

  return (
    <div className="cover-sheet" id="cover-sheet">
      <div className="cover-frame-outer" />
      <div className="cover-frame-inner" />
      {showWatermark && <img className="cover-watermark" src="/puc-logo.png" alt="" />}
      {/* Faint credit line in the page footer, below the frame — printed
          covers carry the site's name without disturbing the format. It is
          a real link; the PDF export adds a clickable annotation over it
          (see lib/export.js), so clicking it in the PDF opens the site. */}
      <a
        href={`https://${siteHost}`}
        target="_blank"
        rel="noreferrer"
        style={{
          position: 'absolute',
          bottom: '3mm',
          left: 0,
          right: 0,
          textAlign: 'center',
          fontSize: '7.5pt',
          letterSpacing: '0.4px',
          color: NAVY,
          opacity: 0.55,
          textDecoration: 'none',
        }}
      >
        generated by: {siteHost}
      </a>

      <div className="cover-body">
        <div style={{ height: fit.height ?? undefined }}>
          <div
            ref={fitRef}
            style={{
              transform: fit.scale < 1 ? `scale(${fit.scale})` : 'none',
              transformOrigin: 'top left',
              width: fit.scale < 1 ? `${100 / fit.scale}%` : '100%',
              position: 'relative',
              minHeight: '1005px',
            }}
          >
            {/* Header — large crest left, name + tagline beside it, as on the real covers */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '7mm' }}>
              <img src="/puc-logo.png" alt="Premier University logo" style={{ width: isIndex ? '30mm' : '34mm', height: isIndex ? '24.1mm' : '27.3mm' }} />
              <div>
                <h1 style={{ fontSize: '31pt', fontWeight: 'bold', lineHeight: 1.05, margin: 0, color: NAVY, fontFamily: 'Georgia, "Times New Roman", serif' }}>
                  Premier University
                </h1>
                <p style={{ fontStyle: 'italic', fontSize: '12.5pt', margin: '1.6mm 0 0', color: MAROON }}>
                  Center of Excellence for Quality Learning
                </p>
              </div>
            </div>
            <div style={{ borderTop: `2.2pt solid ${BLUE}`, marginTop: '4mm' }} />

            {/* Department line — centred, as required. Hidden entirely when
                no department name is known, so an empty cover never shows a
                bare "Department of" with nothing after it. */}
            {deptName ? (
              <p style={{ textAlign: 'center', fontWeight: 'bold', textDecoration: 'underline', textUnderlineOffset: '3pt', fontSize: '16pt', letterSpacing: '0.3pt', margin: isIndex ? '5mm 0 0' : '6mm 0 0' }}>
                {titleCase(`Department of ${deptName}`)}
              </p>
            ) : null}

            {/* Document title */}
            <h2 style={{ textAlign: 'center', fontSize: isIndex ? '24pt' : '27pt', fontWeight: 'bold', textDecoration: 'underline', textUnderlineOffset: '5pt', margin: isIndex ? '6mm 0 6mm' : '8mm 0 7mm', letterSpacing: '0.5pt' }}>
              {title}
            </h2>

            {isProposal ? (
              <>
                {data.proposalTitle && (
                  <p style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '16pt', lineHeight: 1.45, margin: '2mm 8mm 0' }}>
                    {data.proposalTitle}
                  </p>
                )}
                {(data.courseCode || data.courseTitle) && (
                  <div style={{ fontSize: '14pt', marginTop: '8mm' }}>{courseLines}</div>
                )}
              </>
            ) : data.type === 'lab-index' ? (
              <>
                <div style={{ fontSize: '13pt' }}>{courseLines}</div>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '6mm', fontSize: tableFont }}>
                  <thead>
                    <tr>
                      {['SL', 'Date', 'Exp. No', 'Experiment Name', 'Page No', 'Signature'].map((h) => (
                        <th key={h} style={{ border: '1px solid #333', padding: cellPad, textAlign: 'left', background: TINT }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(data.experiments || []).map((ex, i) => (
                      <tr key={i}>
                        <td style={{ border: '1px solid #333', padding: cellPad }}>{i + 1}</td>
                        <td style={{ border: '1px solid #333', padding: cellPad }}>{formatDateBD(ex.date)}</td>
                        <td style={{ border: '1px solid #333', padding: cellPad }}>{ex.no || ''}</td>
                        <td style={{ border: '1px solid #333', padding: cellPad }}>{ex.name}</td>
                        <td style={{ border: '1px solid #333', padding: cellPad }}>{ex.page || ''}</td>
                        <td style={{ border: '1px solid #333', padding: cellPad }} />
                      </tr>
                    ))}
                    {(data.experiments || []).length === 0 && (
                      <tr>
                        <td colSpan={6} style={{ border: '1px solid #333', padding: cellPad }}>
                          {' '}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </>
            ) : data.type === 'group-project' ? (
              <>
                <div style={{ fontSize: '14pt' }}>{courseLines}</div>
                <DatesRow items={[{ label: 'SUBMISSION DATE', value: formatDateBD(data.submissionDate) }]} />
                <p style={{ fontWeight: 'bold', textDecoration: 'underline', margin: '9mm 0 3mm', fontSize: '13pt', letterSpacing: '0.5px' }}>
                  GROUP MEMBERS
                </p>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12pt' }}>
                  <thead>
                    <tr>
                      {['SL', 'Name', 'ID', 'Section'].map((h) => (
                        <th key={h} style={{ border: '1px solid #333', padding: '1.6mm 2mm', textAlign: 'left', background: TINT }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(data.members || []).map((m, i) => (
                      <tr key={i}>
                        <td style={{ border: '1px solid #333', padding: memberCount > 8 ? '1mm 2mm' : '1.6mm 2mm' }}>{i + 1}</td>
                        <td style={{ border: '1px solid #333', padding: memberCount > 8 ? '1mm 2mm' : '1.6mm 2mm' }}>{m.name}</td>
                        <td style={{ border: '1px solid #333', padding: memberCount > 8 ? '1mm 2mm' : '1.6mm 2mm' }}>{m.id}</td>
                        <td style={{ border: '1px solid #333', padding: memberCount > 8 ? '1mm 2mm' : '1.6mm 2mm' }}>{m.section || data.section || ''}</td>
                      </tr>
                    ))}
                    {(data.members || []).length === 0 && (
                      <tr>
                        <td colSpan={4} style={{ border: '1px solid #333', padding: '1.6mm 2mm' }}>
                          {' '}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </>
            ) : (
              <>
                {/* Assignment / Lab Report: full-width course lines, then the
                    dates row. Assignments carry only the submission date;
                    lab reports keep performance / due / submission. */}
                <div style={{ fontSize: '14pt' }}>{courseLines}</div>
                <DatesRow
                  items={
                    data.type === 'assignment'
                      ? [{ label: 'SUBMISSION DATE', value: formatDateBD(data.submissionDate) }]
                      : [
                          { label: 'PERFORMANCE DATE', value: formatDateBD(data.performanceDate) },
                          { label: 'DUE DATE', value: formatDateBD(data.dueDate) },
                          { label: 'SUBMISSION DATE', value: formatDateBD(data.submissionDate) },
                        ]
                  }
                />
              </>
            )}

            {/* Bottom section: Submitted To + Remarks (left) and Submitted
                By (right). On Assignment / Lab Report covers it is pinned
                to the bottom of the page with absolute positioning — the
                earlier flex column + margin-top:auto version looked right
                in the browser but the PDF export (html2canvas) laid the
                auto margin out differently and pushed the remarks box
                through the frame. Absolute positioning renders the same
                in both. On Lab Index / Group Project covers the section
                simply follows the table in the normal flow. */}
            {isProposal ? (
              <div style={{ marginTop: '13mm' }}>
                <p style={{ fontWeight: 'bold', textDecoration: 'underline', textUnderlineOffset: '3pt', margin: '0 0 3.4mm', letterSpacing: '1.5pt', fontSize: '14pt' }}>SUBMITTED BY</p>
                {(data.team || []).map((m, i) => (
                  <p key={i} style={{ margin: '0 0 1.6mm', fontSize: '13.5pt', lineHeight: 1.45 }}>
                    <span style={{ fontWeight: 'bold' }}>{m.name || ''}</span>
                    {m.id ? ` — ${m.id}` : ''}
                  </p>
                ))}
                <div style={{ marginTop: '10mm' }}>{submittedTo}</div>
                {data.submissionDate && (
                  <DatesRow items={[{ label: 'SUBMISSION DATE', value: formatDateBD(data.submissionDate) }]} />
                )}
              </div>
            ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10mm',
                ...(isStd
                  ? { position: 'absolute', left: 0, right: 0, bottom: 0 }
                  : { marginTop: isIndex ? '8mm' : '13mm' }),
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                {submittedTo}
                {isStd && <RemarksBox />}
              </div>
              <div style={{ flexShrink: 0 }}>
                <SubmittedByTable data={data} />
              </div>
            </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
