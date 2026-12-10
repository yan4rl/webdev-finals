import { useState, useEffect, useRef } from 'react'
import * as D from './data.js'

const Chips = ({ list, sm }) => <ul className={'chips' + (sm ? ' sm' : '')}>{list.map(t => <li key={t}>{t}</li>)}</ul>
const Ext = ({ href, cls = 'btn', children }) => <a className={cls} href={href} target="_blank" rel="noopener noreferrer">{children}<span aria-hidden> ↗</span></a>
const Sec = ({ id, kicker, title, cls = '', children }) => <section id={id} className={'sec ' + cls}><div className="wrap"><p className="kick">{kicker}</p><h2>{title}</h2>{children}</div></section>
const Logo = ({ src, name, dark }) => <img className={'lg' + (dark ? ' dark' : '')} src={src} alt={name + ' logo'} loading="lazy" />

function Header() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('home')
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-40% 0px -55% 0px' })
    D.nav.forEach(([id]) => { const el = document.getElementById(id); el && io.observe(el) })
    return () => io.disconnect()
  }, [])
  return (
    <header className="hdr"><div className="wrap in">
      <a className="logo" href="#home">diane</a>
      <button className="mbtn" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(o => !o)}>{open ? 'Close' : 'Menu'}</button>
      <nav id="nav" className={open ? 'open' : ''} aria-label="Primary">
        {D.nav.map(([id, l]) => <a key={id} href={'#' + id} aria-current={active === id ? 'true' : undefined} className={active === id ? 'on' : ''} onClick={() => setOpen(false)}>{l}</a>)}
      </nav>
    </div></header>
  )
}

function CopyEmail({ email }) {
  const [state, setState] = useState('idle')
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async () => {
    let ok = false
    try { await navigator.clipboard.writeText(email); ok = true }
    catch {
      const t = document.createElement('textarea') // old browser fallback
      t.value = email; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0'
      document.body.appendChild(t); t.select()
      try { ok = document.execCommand('copy') } catch { ok = false }
      t.remove()
    }
    setState(ok ? 'copied' : 'failed')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState('idle'), 2200)
  }
  return (
    <>
      <button type="button" className="btn ghost sm" onClick={copy}>{state === 'copied' ? 'Copied!' : state === 'failed' ? 'Copy failed' : 'Copy email'}</button>
      <span className="sr" role="status">{state === 'copied' ? 'Email copied to clipboard' : ''}</span>
    </>
  )
}

function BackToTop() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const on = () => setShow(window.scrollY > 600)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return show ? <a className="top" href="#home" aria-label="Back to top">↑</a> : null
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const EMPTY = { name: '', email: '', message: '' }

function validate(v) {
  const e = {}
  if (!v.name.trim()) e.name = 'Please enter your name.'
  if (!v.email.trim()) e.email = 'Please enter your email address.'
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Please enter a valid email address, like name@example.com.'
  if (!v.message.trim()) e.message = 'Please enter a message.'
  return e
}

async function sendToSheet(v) {
  // urlencoded POST = no CORS preflight
  const res = await fetch(D.sheetsUrl, { method: 'POST', body: new URLSearchParams({ name: v.name.trim(), email: v.email.trim(), message: v.message.trim() }) })
  const data = await res.json()
  if (!data.ok) throw new Error(data.error || 'failed')
}

function ContactForm() {
  const [vals, setVals] = useState(EMPTY)
  const [errs, setErrs] = useState({})
  const [trap, setTrap] = useState('') // honeypot, only bots fill this
  const [busy, setBusy] = useState(false)
  const [sendErr, setSendErr] = useState('')
  const [sent, setSent] = useState(false)
  const ref = useRef(null)
  const change = k => e => {
    setVals(v => ({ ...v, [k]: e.target.value }))
    setSent(false)
    if (errs[k]) setErrs(x => ({ ...x, [k]: undefined }))
  }
  const reset = () => { setVals(EMPTY); setErrs({}); setSendErr('') }
  const submit = async e => {
    e.preventDefault()
    if (busy) return
    setSent(false)
    const found = validate(vals)
    setErrs(found)
    const first = ['name', 'email', 'message'].find(k => found[k])
    if (first) { ref.current.elements[first].focus(); return }
    if (trap) { reset(); return }
    setSendErr('')
    if (D.sheetsUrl) {
      setBusy(true)
      try { await sendToSheet(vals) }
      catch { setSendErr('Sorry, your message could not be sent. Please try again, or email me directly.'); setBusy(false); return }
      setBusy(false)
    }
    window.alert('Thanks for reaching out! I’ve received your message and will get back to you soon.')
    reset()
    setSent(true)
  }
  const field = (k, label, el, extra) => (
    <div className="fld">
      <label htmlFor={'f-' + k}>{label}</label>
      {el}
      {errs[k] && <p className="err" id={'e-' + k} role="alert">{errs[k]}</p>}
      {extra}
    </div>
  )
  const a = (k, max) => ({ id: 'f-' + k, name: k, value: vals[k], onChange: change(k), required: true, maxLength: max, 'aria-invalid': errs[k] ? 'true' : undefined, 'aria-describedby': errs[k] ? 'e-' + k : undefined })
  return (
    <form className="cform" ref={ref} onSubmit={submit} noValidate>
      {field('name', 'Name', <input type="text" autoComplete="name" {...a('name', 100)} />)}
      {field('email', 'Email address', <input type="email" autoComplete="email" {...a('email', 150)} />)}
      {field('message', 'Message', <textarea rows="5" {...a('message', 2000)} />, <p className={'count' + (vals.message.length > 1900 ? ' warn' : '')} aria-hidden="true">{vals.message.length} / 2000</p>)}
      <div className="trap" aria-hidden="true"><label>Leave this empty<input type="text" name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={e => setTrap(e.target.value)} /></label></div>
      {sendErr && <p className="err" role="alert">{sendErr}</p>}
      {sent && <p className="sent" role="status">{D.sheetsUrl ? 'Your message was sent. Thank you for reaching out!' : 'The form worked, but your message was not sent anywhere.'}</p>}
      <div className="btns"><button className="btn" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Submit'}</button></div>
      {D.sheetsUrl && <p className="hint">Your message is saved to my Google Sheet. You can also email me using the details beside this form.</p>}
    </form>
  )
}

export default function App() {
  const c = D.contact
  return (
    <>
      <Header />
      <main>
        <section id="home" className="hero"><div className="wrap hero-g">
          <div>
            <p className="welcome">Welcome to My Portfolio!</p>
            <h1>Hi, I’m Diane.</h1>
            <p className="lede">My full name is Diane Edge Buna, and I’m a junior Information Technology student at the Polytechnic University of the Philippines. I’m interested in technology, web development, and creative digital projects.</p>
            <div className="btns"><a className="btn" href="#projects">See my projects</a><a className="btn ghost" href="#contact">Get in touch</a></div>
          </div>
          <figure className="win"><div className="bar"><i /><i /><i /><span>open tabs, open mind.</span></div>
            <img src={D.portrait} alt="Diane Edge Buna smiling with her chin resting on her hand" /></figure>
        </div></section>

        <Sec id="about" kicker="About Me" title="Who’s that girl?">
          <div className="two">
            <div className="win">
              <div className="bar"><i /><i /><i /><span>background</span></div>
              <div className="body">
                <h3>Personal Background</h3>
                <p className="bio">{D.about.background}</p>
                <h3>Educational Background</h3>
                <ul className="rows">{D.education.map(e => <li className="row" key={e.name}><Logo src={e.logo} name={e.name} /><div><h4>{e.name}</h4><p className="acc">{e.deg}</p><p className="muted">{e.meta}</p></div></li>)}</ul>
              </div>
            </div>
            <div className="win">
              <div className="bar"><i /><i /><i /><span>experience + goals</span></div>
              <div className="body">
                <h3>Organizations and Experience</h3>
                <ul className="rows">{D.orgs.map(o => <li className="row" key={o.name}><Logo src={o.logo} name={o.name} dark={o.dark} /><div><h4>{o.name}</h4><p className="muted">{o.roles.join(' · ')}</p></div></li>)}</ul>
                <h3>Goals and Ambitions</h3>
                <p className="bio">{D.about.goals}</p>
              </div>
            </div>
          </div>
          <div className="sub">
            <h3 className="subt">Hobbies and Interests</h3>
            <p className="muted">Things that make my brain sparkle.</p>
            <div className="igrid">{D.interests.map(([n, t], i) => (
              <article className="ic" key={n}><span className="num">{String(i + 1).padStart(2, '0')}</span><h4>{n}</h4><Chips sm list={t} /></article>))}</div>
          </div>
        </Sec>

        <Sec id="skills" kicker="Skills" title="Skills and certifications.">
          <div className="win">
            <div className="bar"><i /><i /><i /><span>skills</span></div>
            <div className="body flush">
              <table className="tbl" aria-label="Skills by category">
                <thead><tr><th scope="col">Category</th><th scope="col">Skills</th></tr></thead>
                <tbody>{D.skills.map(([g, l]) => <tr key={g}><th scope="row">{g}</th><td><Chips list={l} /></td></tr>)}</tbody>
              </table>
            </div>
          </div>
          <div className="win certs-win">
            <div className="bar"><i /><i /><i /><span>certifications</span></div>
            <div className="body">
              <h3>Certifications</h3>
              <ul className="rows cgrid">{D.certs.map(k => (
                <li className="row cert" key={k.title}><h4>{k.title}</h4><p className="muted">{k.issuer} · {k.date}</p>
                  <span className="links"><Ext cls="lnk" href={k.file}>View certificate</Ext>{k.verify && <Ext cls="lnk" href={k.verify}>Verify online</Ext>}</span></li>))}</ul>
            </div>
          </div>
        </Sec>

        <Sec id="projects" kicker="Projects / Gallery" title="Things I’ve worked on.">
          {D.projects.map(p => (
            <article className="pj" key={p.title}>
              <figure className={'pfig' + (p.fit ? ' fit' : '')}>
                <img src={p.img} alt={p.alt} loading="lazy" />
                {D.showCaptions && <figcaption>{p.cap}</figcaption>}
              </figure>
              <div><p className="mono">{p.kind}</p><h3>{p.title}</h3><p>{p.desc}</p><p className="muted">{p.stack}</p>
                <div className="btns"><Ext href={p.url}>{p.label}</Ext>{p.note && <span className="muted">{p.note}</span>}</div></div>
            </article>))}
        </Sec>

        <Sec id="contact" kicker="Contact" title="Let’s make something cool." cls="dark">
          <div className="ct">
            <div>
              <p className="lede">Try the contact form below, or reach me directly through the details beside it.</p>
              <ContactForm />
            </div>
            <div className="cinfo">
              <h3>Reach Me Directly</h3>
              <div className="emailrow"><a className="email" href={'mailto:' + c.email}>{c.email}</a><CopyEmail email={c.email} /></div>
              <ul className="clinks"><li><span>Phone</span><a className="lnk" href={'tel:' + c.phone.replace(/\s/g, '')}>{c.phone}</a></li>{c.links.map(([l, t, h]) => <li key={l}><span>{l}</span><Ext cls="lnk" href={h}>{t}</Ext></li>)}</ul>
            </div>
          </div>
        </Sec>
      </main>
      <BackToTop />
      <footer className="ftr"><div className="wrap"><span>© Diane Edge Buna. All rights reserved.</span></div></footer>
    </>
  )
}
