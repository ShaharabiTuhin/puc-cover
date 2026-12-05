// Renders the A4 cover sheet exactly as it will be exported, following the
// real Premier University cover format (from a student's actual lab report
// and assignment covers): crest at the left of a serif "Premier University"
// header with the "Center of Excellence for Quality Learning" tagline, an
// underlined DEPARTMENT OF line, a big underlined centred document title,
// course block on the left and Performance / Due / Submission dates on the
// right, a SUBMITTED TO block (added on the left under the course block, as
// the original format has none), a REMARKS marks table at bottom-left and a
// bordered SUBMITTED BY table at bottom-right, all inside a navy double
// frame. Lab Index and Group Project follow the same Premier styling with
// the structure used by the USTC/IIUC generators.
import { useLayoutEffect, useRef, useState } from 'react';

export function formatDateBD(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

const NAVY = '#0d1b3e';
const BLUE = '#1e3a8a';
const TINT = '#eef4fb';

const TITLES = {
  assignment: 'ASSIGNMENT',
  'lab-report': 'LAB REPORT',
  'lab-index': 'LAB INDEX',
  'group-project': 'GROUP PROJECT',
};

// One "LABEL : value" line, as typed on the real covers.
function Line({ label, value, width }) {
  return (
    <p style={{ margin: '2.2mm 0', display: 'flex', alignItems: 'baseline' }}>
      <span style={{ fontWeight: 'bold', letterSpacing: '0.4px', width: width || '47mm', flexShrink: 0 }}>{label}</span>
      <span style={{ fontWeight: 'bold', width: '5mm', flexShrink: 0 }}>:</span>
      <span>{value || ''}</span>
    </p>
  );
}

function MarksTable({ width }) {
  const th = { border: '1px solid #333', padding: '1.6mm 1mm', textAlign: 'center', fontSize: '9.5pt', lineHeight: 1.3 };
  return (
    <table style={{ borderCollapse: 'collapse', width: width || '82mm' }}>
      <tbody>
        <tr>
          <td colSpan={4} style={{ border: '1px solid #333', padding: '1.8mm', textAlign: 'center', fontWeight: 'bold', letterSpacing: '1.5px', fontSize: '11pt' }}>
            REMARKS
          </td>
        </tr>
        <tr>
          <td style={th}>Writing Skills (5)</td>
          <td style={th}>Result Analysis (5)</td>
          <td style={th}>Content &amp; Quality (5)</td>
          <td style={{ ...th, fontWeight: 'bold' }}>Total-15</td>
        </tr>
        <tr>
          <td style={{ border: '1px solid #333', height: '9mm' }} />
          <td style={{ border: '1px solid #333' }} />
          <td style={{ border: '1px solid #333' }} />
          <td style={{ border: '1px solid #333' }} />
        </tr>
      </tbody>
    </table>
  );
}

// The bordered SUBMITTED BY table from the real covers.
function SubmittedByTable({ data, deptShort }) {
  const lab = { border: '1px solid #333', padding: '1.7mm 2.5mm', fontWeight: 'bold', background: TINT, whiteSpace: 'nowrap', fontSize: '11pt' };
  const val = { border: '1px solid #333', padding: '1.7mm 2.5mm', fontSize: '11.5pt' };
  const session = data.sessionTerm && data.sessionYear ? `${data.sessionTerm}-${data.sessionYear}` : '';
  return (
    <table style={{ borderCollapse: 'collapse', width: '94mm' }}>
      <tbody>
        <tr>
          <td colSpan={4} style={{ border: '1px solid #333', padding: '1.8mm 2.5mm' }}>
            <span style={{ fontWeight: 'bold', textDecoration: 'underline', letterSpacing: '0.5px' }}>SUBMITTED BY</span>
            <div style={{ marginTop: '1.5mm', lineHeight: 1.5 }}>
              NAME : <span style={{ fontWeight: 'bold' }}>{data.studentName || ''}</span>
              <br />
              ID : {data.studentId || ''}
            </div>
          </td>
        </tr>
        <tr>
          <td colSpan={4} style={{ ...val, lineHeight: 1.5 }}>
            CONTACT NO : {data.contactNo || ''}
            <br />
            Email : {data.email || ''}
          </td>
        </tr>
        <tr>
          <td style={lab}>SEMESTER</td>
          <td style={val}>{data.semesterOrd || ''}</td>
          <td style={lab}>BATCH</td>
          <td style={val}>{data.batch || ''}</td>
        </tr>
        <tr>
          <td style={lab}>SESSION</td>
          <td style={val} colSpan={3}>{session}</td>
        </tr>
        <tr>
          <td style={lab}>SECTION</td>
          <td style={val}>{data.section || ''}</td>
          <td style={lab}>GROUP</td>
          <td style={val}>{data.group || ''}</td>
        </tr>
        <tr>
          <td style={lab}>TOTAL PAGE</td>
          <td style={val} colSpan={3}>{data.totalPage || ''}</td>
        </tr>
      </tbody>
    </table>
  );
}

export default function CoverPreview({ data, deptName, deptShort }) {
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
    const h = el.scrollHeight;
    const scale = h > AVAILABLE ? Math.max(0.5, AVAILABLE / h) : 1;
    const height = Math.round(h * scale);
    setFit((prev) => (prev.scale === scale && prev.height === height ? prev : { scale, height }));
  });

  const title = TITLES[data.type] || 'ASSIGNMENT';
  const isReport = data.type === 'lab-report';
  const deptOf = deptName ? `Dept. of ${deptName}` : '';

  const rowCount = (data.experiments || []).length;
  const cellPad = rowCount > 20 ? '0.8mm 1.6mm' : rowCount > 12 ? '1.1mm 1.8mm' : '1.6mm 2mm';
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
    <div style={{ fontSize: '12.5pt' }}>
      <p style={{ fontWeight: 'bold', textDecoration: 'underline', margin: '0 0 2.5mm', letterSpacing: '0.5px' }}>SUBMITTED TO</p>
      <p style={{ fontWeight: 'bold', margin: 0, fontSize: '13pt' }}>{data.teacherName || ''}</p>
      {data.teacherDesignation && <p style={{ margin: 0 }}>{data.teacherDesignation}</p>}
      <p style={{ margin: 0 }}>{deptOf ? `${deptOf}, Premier University` : 'Premier University'}</p>
    </div>
  );

  return (
    <div className="cover-sheet" id="cover-sheet">
      <div className="cover-frame-outer" />
      <div className="cover-frame-inner" />
      <img className="cover-watermark" src="/puc-logo.png" alt="" />

      <div className="cover-body">
        <div style={{ height: fit.height ?? undefined }}>
          <div
            ref={fitRef}
            style={{
              transform: fit.scale < 1 ? `scale(${fit.scale})` : 'none',
              transformOrigin: 'top left',
              width: fit.scale < 1 ? `${100 / fit.scale}%` : '100%',
            }}
          >
            {/* Header — crest left, name + tagline beside it, as on the real covers */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6mm' }}>
              <img src="/puc-logo.png" alt="Premier University logo" style={{ height: '24mm', width: 'auto' }} />
              <div>
                <h1 style={{ fontSize: '27pt', fontWeight: 'bold', lineHeight: 1.1, margin: 0, color: NAVY, fontFamily: 'Georgia, "Times New Roman", serif' }}>
                  Premier University
                </h1>
                <p style={{ fontStyle: 'italic', fontSize: '10.5pt', margin: '1mm 0 0', color: '#444' }}>
                  Center of Excellence for Quality Learning
                </p>
              </div>
            </div>
            <div style={{ borderTop: `2.5px solid ${BLUE}`, marginTop: '4mm' }} />

            {/* Department line */}
            <p style={{ fontWeight: 'bold', textDecoration: 'underline', fontSize: '13.5pt', letterSpacing: '0.5px', margin: '5mm 0 0', textTransform: 'uppercase' }}>
              Department of {deptName || ''}
            </p>

            {/* Document title */}
            <h2 style={{ textAlign: 'center', fontSize: '25pt', fontWeight: 'bold', textDecoration: 'underline', margin: '7mm 0 8mm', letterSpacing: '1px' }}>
              {title}
            </h2>

            {data.type === 'lab-index' ? (
              <>
                <div style={{ fontSize: '12.5pt' }}>{courseLines}</div>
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
                        <td colSpan={6} style={{ border: '1px solid #333', padding: cellPad, color: '#777' }}>
                          Add experiments from the form…
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
                <div style={{ marginTop: '8mm' }}>{submittedTo}</div>
              </>
            ) : data.type === 'group-project' ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8mm' }}>
                  <div style={{ fontSize: '12.5pt', flex: 1 }}>{courseLines}</div>
                  <div style={{ fontSize: '12pt', width: '62mm', flexShrink: 0 }}>
                    <Line label="SUBMISSION DATE" value={formatDateBD(data.submissionDate)} width="44mm" />
                  </div>
                </div>
                <div style={{ marginTop: '7mm' }}>{submittedTo}</div>
                <p style={{ fontWeight: 'bold', textDecoration: 'underline', margin: '8mm 0 3mm', fontSize: '12.5pt', letterSpacing: '0.5px' }}>
                  GROUP MEMBERS
                </p>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5pt' }}>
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
                        <td colSpan={4} style={{ border: '1px solid #333', padding: '1.6mm 2mm', color: '#777' }}>
                          Add group members from the form…
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </>
            ) : (
              <>
                {/* Assignment / Lab Report: course block left, dates right */}
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8mm' }}>
                  <div style={{ fontSize: '12.5pt', flex: 1 }}>{courseLines}</div>
                  <div style={{ fontSize: '11.5pt', width: '72mm', flexShrink: 0 }}>
                    <Line label="PERFORMANCE DATE" value={formatDateBD(data.performanceDate)} width="44mm" />
                    <Line label="DUE DATE" value={formatDateBD(data.dueDate)} width="44mm" />
                    <Line label="SUBMISSION DATE" value={formatDateBD(data.submissionDate)} width="44mm" />
                  </div>
                </div>
                <div style={{ marginTop: '10mm' }}>{submittedTo}</div>
              </>
            )}

            {/* Bottom row: remarks marks table left, submitted-by table right */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '6mm', marginTop: '13mm' }}>
              <MarksTable />
              <SubmittedByTable data={data} deptShort={deptShort} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
