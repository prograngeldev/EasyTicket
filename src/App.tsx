import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Classifier } from './classifier';
import { clarifyReport, type Clarification, type Question } from './clarification';
import type { ClassificationPhase } from './protocol';
import { categories, isCategory, ticketText, titles, type Category, type Ticket } from './ticket';

function Icon({ name, size = 20 }: { name: 'ticket' | 'arrow' | 'copy' | 'check' | 'shield' | 'file' | 'printer' | 'network' | 'software' | 'other' | 'computer' | 'keyboard' | 'key' | 'mail' | 'lock'; size?: number }) {
  const paths: Record<typeof name, ReactNode> = {
    ticket: <><path d="M4 5h16v5a2 2 0 0 0 0 4v5H4v-5a2 2 0 0 0 0-4V5Z"/><path d="M15 5v3m0 3v2m0 3v3"/></>,
    arrow: <path d="M5 12h14m-5-5 5 5-5 5"/>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    shield: <><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/></>,
    file: <><path d="M14 3H5v18h14V8l-5-5Z"/><path d="M14 3v6h5M8 13h8m-8 4h6"/></>,
    printer: <><path d="M7 8V3h10v5M7 17H4V9h16v8h-3"/><path d="M7 14h10v7H7zM16 11h1"/></>,
    network: <><path d="M3 8a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 4a4 4 0 0 1 6 0"/><circle cx="12" cy="20" r=".5"/></>,
    software: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18m-12 4-2 2 2 2m6-4 2 2-2 2"/></>,
    other: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    computer: <><rect x="3" y="3" width="18" height="13" rx="2"/><path d="M8 21h8m-4-5v5"/></>,
    keyboard: <><rect x="2" y="6" width="20" height="13" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 13h.01M10 13h.01M14 13h.01M18 13h.01M7 16h10"/></>,
    key: <><circle cx="8" cy="8" r="5"/><path d="m12 12 9 9m-3-3 3-3m-6 0 3-3"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
type Phase = 'idle' | 'clarifying' | ClassificationPhase | 'success' | 'error';

export default function App() {
  const [report, setReport] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [error, setError] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [copying, setCopying] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [clarifications, setClarifications] = useState<Clarification[]>([]);
  const [question, setQuestion] = useState<Question | null>(null);
  const [answer, setAnswer] = useState('');
  const [contextReady, setContextReady] = useState(false);
  const answerField = useRef<HTMLTextAreaElement>(null);
  const client = useRef<Classifier | null>(null);
  const requestActive = useRef(false);
  const ticketRevision = useRef(0);
  const copyActive = useRef(false);
  const busy = phase !== 'idle' && phase !== 'success' && phase !== 'error';
  const canCopy = ticket !== null && Boolean(ticket.title.trim() && ticket.report.trim());
  useEffect(() => () => { client.current?.dispose(); }, []);

  useEffect(() => { if (question && !busy) answerField.current?.focus(); }, [question, busy]);

  function editTicket(changes: Partial<Ticket>) {
    ticketRevision.current += 1;
    setTicket(current => current ? { ...current, ...changes } : current);
    setCopyStatus('');
  }

  function answered(value: string | null): Clarification[] {
    return question ? [...clarifications, { id: question.id, question: question.prompt, answer: value }] : clarifications;
  }

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (question && !answer.trim()) return;
    await run(question ? answered(answer.trim()) : clarifications);
  }

  async function run(nextClarifications: Clarification[], skipQuestions = false) {
    if (!report.trim() || requestActive.current) return;
    requestActive.current = true;
    const original = report;
    ticketRevision.current += 1;
    setError(''); setCopyStatus('');
    try {
      if (!skipQuestions && !contextReady) {
        setPhase('clarifying');
        const assessment = await clarifyReport(original, nextClarifications);
        setClarifications(nextClarifications);
        setAnswer('');
        setQuestion(assessment.question);
        if (!assessment.ready) { setPhase('idle'); return; }
      }
      setContextReady(true);
      setClarifications(nextClarifications);
      setQuestion(null); setAnswer('');
      setPhase(modelReady ? 'classifying' : 'loading-model');
      client.current ??= new Classifier();
      const { category, description } = await client.current.classify(original, (nextPhase) => {
        setPhase(nextPhase);
        if (nextPhase === 'classifying') setModelReady(true);
      }, nextClarifications);
      ticketRevision.current += 1;
      setTicket({ title: titles[category], category, report: description, originalReport: original, clarifications: nextClarifications });
      setCopyStatus('');
      setPhase('success');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No pudimos generar el ticket. Vuelve a intentarlo.');
      setPhase('error');
    } finally { requestActive.current = false; }
  }
  async function copy() {
    if (!ticket || !canCopy || busy || copyActive.current) return;
    copyActive.current = true;
    const revision = ticketRevision.current;
    setCopying(true); setCopyStatus('');
    try {
      await navigator.clipboard.writeText(ticketText(ticket));
      if (ticketRevision.current === revision) setCopyStatus('Ticket copiado');
    } catch {
      if (ticketRevision.current === revision) {
        setCopyStatus('No pudimos copiar el ticket. Reintenta o selecciona el texto del ticket para copiarlo manualmente.');
      }
    } finally { copyActive.current = false; setCopying(false); }
  }
  const status = phase === 'clarifying' ? 'Revisando tu reporte…'
    : phase === 'loading-model' ? 'Cargando clasificador…'
    : phase === 'classifying' ? 'Clasificando reporte…'
    : phase === 'writing-description' ? 'Redactando descripción…' : '';
  return <>
    <header className="topbar"><div className="topbar-inner">
      <a className="brand" href="/" aria-label="EasyTicket, inicio"><span className="brand-mark"><Icon name="ticket" size={23}/></span>Easy<span>Ticket</span></a>
      <span className="local-badge"><span className="status-dot"/> Redacción con Groq</span>
    </div></header>
    <main className="workspace">
      <section className="intro" aria-labelledby="page-title">
        <span className="eyebrow">MENOS FORMATO. MÁS SOLUCIONES.</span>
        <h1 id="page-title">Del reporte al ticket,<br/><span>en un solo paso.</span></h1>
        <p>Cuéntanos qué pasó. Si falta contexto, te haremos unas preguntas sencillas. Después, revisa y copia tu ticket.</p>
      </section>
      <div className="editor-grid">
        <section className="panel input-panel" aria-labelledby="input-heading">
          <div className="panel-heading"><span className="step">01</span><h2 id="input-heading">Tu reporte</h2><span className="panel-note">EL PUNTO DE PARTIDA</span></div>
          <form onSubmit={generate}>
            <label htmlFor="report">¿Qué está pasando?</label>
            <p className="field-help" id="report-help">Describe la incidencia con tus propias palabras (máximo 6.000 caracteres).</p>
            <div className="textarea-wrap"><textarea id="report" value={report} maxLength={6000} disabled={busy} aria-describedby="report-help model-help"
              onChange={(event) => {
                setReport(event.target.value); setClarifications([]); setQuestion(null); setAnswer(''); setContextReady(false); setError('');
              }} placeholder="Por ejemplo: La laptop no encuentra la impresora de la oficina…" spellCheck="true"/>
              <span className="character-count">{report.length.toLocaleString('es')} caracteres</span>
            </div>
            <div className="categories" aria-label="Categorías disponibles">{(Object.keys(titles) as Category[]).map(category => <span key={category}><Icon name={categories[category].icon} size={14}/>{category}</span>)}</div>
            {clarifications.length > 0 && <details className="answer-history"><summary>Tus respuestas ({clarifications.length})</summary><dl>{clarifications.map(item => <div key={item.id}><dt>{item.question}</dt><dd>{item.answer ?? 'Pregunta omitida'}</dd></div>)}</dl></details>}
            {question && <section className="question-card" aria-labelledby="question-heading">
              <h3 id="question-heading">Completemos el reporte</h3>
              <p id="question-help">Pregunta {clarifications.length + 1} de hasta 6. No necesitas saber de informática. Puedes omitirla si no lo sabes.</p>
              <label htmlFor="clarification-answer">{question.prompt}</label>
              <textarea ref={answerField} id="clarification-answer" value={answer} maxLength={1000} disabled={busy} aria-describedby="question-help" onChange={event => setAnswer(event.target.value)} placeholder="Cuéntanos con tus propias palabras…" />
            </section>}
            <button className="primary-button" type="submit" disabled={!report.trim() || busy || Boolean(question && !answer.trim())}>
              {busy ? <span className="spinner"/> : <Icon name="ticket" size={18}/>}{status || (question ? 'Continuar' : 'Generar ticket')}{!busy && <Icon name="arrow" size={18}/>}
            </button>
            {question && <button className="question-link" type="button" disabled={busy} onClick={() => void run(answered(null))}>Omitir esta pregunta</button>}
            {report.trim() && !contextReady && <button className="question-link" type="button" disabled={busy} onClick={() => void run(question ? answered(answer.trim() || null) : clarifications, true)}>Generar con lo que tengo</button>}
            <div className="model-help" id="model-help"><span className={modelReady ? 'model-dot ready' : 'model-dot'}/><span>El clasificador se descarga al primer uso (unos 42 MB). Groq prepara las preguntas y redacta la descripción en línea.</span></div>
            <div className="request-status" role="status" aria-live="polite">{status && <p>{status}{phase === 'loading-model' && <small>La primera descarga puede tardar varios minutos. Mantén esta pestaña abierta.</small>}</p>}</div>
            {error && <p className="error-message" role="alert">{error}</p>}
          </form>
        </section>
        <section className={`panel output-panel ${ticket ? 'has-ticket' : ''}`} aria-labelledby="output-heading" aria-busy={busy}>
          <div className="panel-heading"><span className="step">02</span><h2 id="output-heading">Tu ticket</h2><span className="panel-note">LISTO PARA COMPARTIR</span></div>
          {ticket ? <div className="ticket-content">
            <div className="ticket-meta"><span className={`category-badge category-${categories[ticket.category].style}`}><Icon name={categories[ticket.category].icon} size={15}/>{ticket.category}</span><span className="generated-label"><Icon name="check" size={14}/> Generado</span></div>
            <label className="ticket-field-label" htmlFor="ticket-title">Título</label>
            <input className="ticket-input" id="ticket-title" value={ticket.title} onChange={event => editTicket({ title: event.target.value })} />
            <label className="ticket-field-label ticket-next-field" htmlFor="ticket-category">Categoría</label>
            <select className="ticket-input" id="ticket-category" value={ticket.category} onChange={event => {
              if (isCategory(event.target.value)) editTicket({ category: event.target.value });
            }}>{(Object.keys(titles) as Category[]).map(category => <option key={category} value={category}>{category}</option>)}</select>
            <label className="ticket-field-label ticket-next-field" htmlFor="ticket-description">Descripción</label>
            <textarea className="ticket-description" id="ticket-description" value={ticket.report} onChange={event => editTicket({ report: event.target.value })} />
            <p className="draft-note">Redactada con IA. Revisa que refleje lo ocurrido antes de copiar.</p>
            <details className="original-details"><summary>Ver reporte original y respuestas</summary><p>{ticket.originalReport}</p>{ticket.clarifications.length > 0 && <dl className="answer-list">{ticket.clarifications.map(item => <div key={item.id}><dt>{item.question}</dt><dd>{item.answer ?? 'Pregunta omitida'}</dd></div>)}</dl>}</details>
            <div className="copy-area"><button className="copy-button" onClick={copy} disabled={!canCopy || copying || busy} type="button"><Icon name={copyStatus === 'Ticket copiado' ? 'check' : 'copy'} size={17}/>{copying ? 'Copiando…' : copyStatus === 'Ticket copiado' ? 'Ticket copiado' : 'Copiar ticket'}</button><span>Texto plano, sin complicaciones.</span></div>
          </div> : <div className="empty-state"><div className="empty-illustration"><span className="illustration-line one"/><span className="illustration-line two"/><div className="paper-icon"><Icon name="file" size={35}/><span className="paper-check"><Icon name="check" size={13}/></span></div></div><h3>Tu próximo ticket empieza aquí</h3><p>Escribe un reporte y genera tu ticket.<br/>Nosotros ponemos el orden.</p><div className="empty-format"><span/><span/><span/></div></div>}
          <div className={`copy-feedback ${copyStatus && copyStatus !== 'Ticket copiado' ? 'copy-error' : ''}`} role="status" aria-live="polite">{copyStatus}</div>
          <div className="output-footnote"><Icon name="file" size={14}/> Puedes corregir los campos antes de copiar tu ticket.</div>
        </section>
      </div>
      <aside className="privacy-note"><span className="privacy-icon"><Icon name="shield" size={21}/></span><div><strong>Tu reporte y tus respuestas se envían a Groq.</strong><p>La categoría se clasifica en tu navegador. Nuestro backend envía el reporte y tus respuestas a Groq para preparar las preguntas y la descripción; la app no guarda los tickets.</p></div><span className="privacy-tag">Sin base de datos</span></aside>
      <footer><span>EasyTicket <span className="footer-divider">/</span> Soporte con menos pasos.</span><span>Hecho simple. Clasificado con IA.</span></footer>
    </main>
  </>;
}
