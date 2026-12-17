import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sendMessage, allProductsSync, categoriesSync, catalogueVatRate, DEFAULT_VAT_RATE } from '../api'
import { useTitle } from '../motion'
import { useI18n } from '../i18n'
import { Req } from '../ui'

type Block = Record<string, string>
const COPY: Record<string, { en: Block; ar: Block }> = {
  about: {
    en: {
      title: 'Built for the desk you sit at all day',
      lead: 'BENCH is the whole desk in one store: the keyboard, the mouse, the chair, the lamp, the tray under it and the plant beside it, from a cheap cable to a premium sit/stand desk.',
      p1: 'Most gear shops sell you a part. A desk setup only works when the parts agree: a 60% board leaves room for the mouse, a light bar keeps the screen readable at night, a chair decides whether hour eight hurts.',
      p2: 'Every product here is a real one, priced from Egyptian retailers and photographed the same way, so you can compare a 3,000 EGP board against a 14,000 EGP one without guessing what the box looks like.',
      s1: '{n} products', s1b: 'Brands from Logitech to IKEA, {c} categories',
      s2: 'EGP pricing', s2b: 'VAT included, Cairo delivery priced in',
      s3: '14-day returns', s3b: 'On unused items, in the box',
      who: 'Who builds it',
      whoP: 'BENCH is a portfolio project by Mohamed Khaled, a front-end developer in Egypt working in React, TypeScript and Tailwind. The store is the front end only: the product data sits behind one API file so a real backend can take its place without touching the UI.',
    },
    ar: {
      title: 'اتعمل للديسك اللي هتقعد عليه اليوم كله',
      lead: 'BENCH هو الديسك كله في متجر واحد: الكيبورد والماوس والكرسي واللمبة والصينية اللي تحتهم والزرعة اللي جنبهم، من كابل رخيص لمكتب sit/stand غالي.',
      p1: 'أغلب المحلات بتبيعك قطعة. الديسك بينجح لما القطع تتفق مع بعض: بورد ٦٠٪ بيسيب مساحة للماوس، وشريط إضاءة بيخلي الشاشة مقروءة بالليل، والكرسي هو اللي بيحدد إذا كانت الساعة الثامنة هتوجعك ولا لأ.',
      p2: 'كل منتج هنا حقيقي، بسعر من متاجر مصرية، ومصوّر بنفس الطريقة، عشان تقدر تقارن بورد بـ ٣٬٠٠٠ ج.م بواحد بـ ١٤٬٠٠٠ من غير ما تخمّن شكل الكرتونة.',
      s1: '{n} منتج', s1b: 'من Logitech لـ IKEA، {c} قسم',
      s2: 'أسعار بالجنيه', s2b: 'شاملة الضريبة، والشحن للقاهرة محسوب',
      s3: 'استرجاع ١٤ يوم', s3b: 'على المنتجات غير المستخدمة وبكرتونتها',
      who: 'مين بيعمله',
      whoP: 'BENCH مشروع بورتفوليو من محمد خالد، مطوّر front-end في مصر شغال بـ React و TypeScript و Tailwind. المتجر front-end بس: بيانات المنتجات ورا ملف API واحد، فأي backend حقيقي ياخد مكانه من غير ما الواجهة تتغير.',
    },
  },
  contact: {
    en: {
      title: 'Contact', lead: 'Order questions, returns, or a product you want us to stock.',
      name: 'Your name', email: 'Email', subject: 'Subject', message: 'Message',
      send: 'Send message', sending: 'Sending...',
      okTitle: 'Message sent', okLead: 'Thanks, it is in the inbox.',
      okBody: 'We have your message, {name}.', okNote: 'A reply goes to {email}. This demo keeps messages on this device only, so nothing leaves the browser.',
      back: 'Back to the shop', again: 'Send another',
      eName: 'Tell us your name.', eEmail: 'That email does not look right.', eMsg: 'A little more detail, at least 10 characters.',
    },
    ar: {
      title: 'تواصل معنا', lead: 'أسئلة عن أوردر، استرجاع، أو منتج عايزه نجيبه.',
      name: 'اسمك', email: 'الإيميل', subject: 'الموضوع', message: 'الرسالة',
      send: 'ابعت الرسالة', sending: 'بيبعت...',
      okTitle: 'الرسالة اتبعتت', okLead: 'تمام، وصلتنا.',
      okBody: 'وصلتنا رسالتك يا {name}.', okNote: 'الرد هيروح على {email}. النسخة دي تجريبية وبتخزن الرسايل على الجهاز بس، فمفيش حاجة بتطلع من المتصفح.',
      back: 'رجوع للمتجر', again: 'ابعت رسالة تانية',
      eName: 'اكتب اسمك.', eEmail: 'الإيميل ده مش مظبوط.', eMsg: 'تفاصيل أكتر، ١٠ حروف على الأقل.',
    },
  },
  faq: {
    en: {
      title: 'Questions, answered', lead: 'Delivery, returns, pricing and what this store actually is.',
      q1: 'How long does delivery take?', a1: 'Cairo and Giza next day when the order lands before 4 PM. Every other governorate is 2 to 4 working days.',
      q2: 'What does delivery cost?', a2: 'Free over EGP 3,000. Under that it is EGP 60 inside Cairo and Giza, EGP 95 elsewhere.',
      q3: 'Can I return something?', a3: 'Yes, within 14 days if it is unused and in the box. Opened keyboards and headsets can be exchanged if faulty.',
      q4: 'Do prices include VAT?', a4: 'Every price on the site includes {r}% VAT. There is nothing added at checkout.',
      q5: 'Do you take cash on delivery?', a5: 'The demo checkout takes a card only. Cash on delivery is on the roadmap.',
      q6: 'Is the stock real?', a6: 'The catalogue and prices come from Egyptian retailers, but this is a portfolio store, not a live shop.',
      stuck: 'Still stuck?', send: 'Send a message',
    },
    ar: {
      title: 'أسئلة وأجوبة', lead: 'الشحن والاسترجاع والأسعار، والمتجر ده إيه بالظبط.',
      q1: 'التوصيل بياخد قد إيه؟', a1: 'القاهرة والجيزة في اليوم التالي لو الأوردر قبل ٤ العصر. باقي المحافظات من ٢ لـ ٤ أيام عمل.',
      q2: 'الشحن بكام؟', a2: 'مجاني فوق ٣٬٠٠٠ ج.م. أقل من كده: ٦٠ ج.م جوّه القاهرة والجيزة، و٩٥ ج.م لباقي المحافظات.',
      q3: 'أقدر أرجّع حاجة؟', a3: 'أيوه، خلال ١٤ يوم لو مش مستخدمة وبكرتونتها. الكيبورد والهيدسيت المفتوحين يتغيروا لو فيهم عيب.',
      q4: 'الأسعار شاملة الضريبة؟', a4: 'كل سعر على الموقع شامل ضريبة {r}٪، ومفيش أي حاجة بتتضاف وقت الدفع.',
      q5: 'بتقبلوا دفع عند الاستلام؟', a5: 'الدفع في النسخة دي بالكارت بس. الدفع عند الاستلام في الخطة.',
      q6: 'المخزون حقيقي؟', a6: 'الكتالوج والأسعار من متاجر مصرية، بس ده متجر بورتفوليو، مش متجر شغال بجد.',
      stuck: 'لسه محتاج مساعدة؟', send: 'ابعت رسالة',
    },
  },
  shipping: {
    en: {
      title: 'Shipping and returns', lead: 'What happens after checkout, and what you can send back.',
      windows: 'Delivery windows', where: 'Where', when: 'When', cost: 'Cost',
      r1: 'Cairo and Giza', r1b: 'Next day, order before 4 PM', r1c: 'Free over EGP 3,000, else EGP 60',
      r2: 'Alexandria and Delta', r2b: '2 working days', r2c: 'Free over EGP 3,000, else EGP 95',
      r3: 'Upper Egypt and Red Sea', r3b: '3 to 4 working days', r3c: 'Free over EGP 3,000, else EGP 95',
      returns: 'Returns',
      b1: '14 days from delivery, unused and in the original box.',
      b2: 'Keyboards, mice and headsets can be exchanged if faulty on arrival.',
      b3: 'Refunds go back to the card used, 5 to 7 working days after we receive the item.',
      b4: 'Chairs and desks are collected by courier, so keep the packaging.',
      tracking: 'Tracking',
      trackP: 'Every order gets a BENCH number on the confirmation page. This demo keeps orders in your browser, so the account page shows them again after a reload.',
    },
    ar: {
      title: 'الشحن والاسترجاع', lead: 'بيحصل إيه بعد الدفع، وإيه اللي تقدر ترجّعه.',
      windows: 'مواعيد التوصيل', where: 'فين', when: 'إمتى', cost: 'التكلفة',
      r1: 'القاهرة والجيزة', r1b: 'اليوم التالي، لو الأوردر قبل ٤ العصر', r1c: 'مجاني فوق ٣٬٠٠٠ ج.م، غير كده ٦٠ ج.م',
      r2: 'الإسكندرية والدلتا', r2b: 'يومين عمل', r2c: 'مجاني فوق ٣٬٠٠٠ ج.م، غير كده ٩٥ ج.م',
      r3: 'الصعيد والبحر الأحمر', r3b: '٣ لـ ٤ أيام عمل', r3c: 'مجاني فوق ٣٬٠٠٠ ج.م، غير كده ٩٥ ج.م',
      returns: 'الاسترجاع',
      b1: '١٤ يوم من الاستلام، بشرط عدم الاستخدام وبالكرتونة الأصلية.',
      b2: 'الكيبورد والماوس والهيدسيت يتغيروا لو فيهم عيب من الأول.',
      b3: 'المبلغ بيرجع على نفس الكارت خلال ٥ لـ ٧ أيام عمل بعد ما نستلم المنتج.',
      b4: 'الكراسي والمكاتب بتتسحب بالكوريير، فخلي الكرتونة.',
      tracking: 'تتبع الأوردر',
      trackP: 'كل أوردر بياخد رقم BENCH في صفحة التأكيد. النسخة دي بتخزن الأوردرات في المتصفح، فصفحة الحساب هتوريك الأوردرات تاني بعد أي reload.',
    },
  },
  notfound: {
    en: {
      title: 'That page is not on the desk',
      lead: 'The link is broken or the product moved. Try the shop, or search for what you were after.',
      shop: 'Shop everything', home: 'Home', contact: 'Contact us',
    },
    ar: {
      title: 'الصفحة دي مش على الديسك',
      lead: 'اللينك بايظ أو المنتج اتنقل. جرّب المتجر، أو ابحث عن اللي كنت عايزه.',
      shop: 'اتفرج على كل حاجة', home: 'الرئيسية', contact: 'كلمنا',
    },
  },
}

function useCopy(section: string) {
  const { lang } = useI18n()
  return COPY[section][lang]
}

function Page({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-12 sm:px-6">
      <h1 className="text-4xl font-black tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 text-lg text-mute">{lead}</p>
      <div className="mt-10">{children}</div>
    </div>
  )
}

export function About() {
  useTitle('About')
  const raw = useCopy('about')
  const n = allProductsSync().length.toLocaleString('en-US')
  const cc = String(categoriesSync().length)
  const fill = (v: string) => v.replace('{n}', n).replace('{c}', cc)
  const c: Block = { ...raw, s1: fill(raw.s1 ?? ''), s1b: fill(raw.s1b ?? '') }
  const nav = useCopy('notfound')
  return (
    <Page title={c.title} lead={c.lead}>
      <div className="space-y-5 text-mute">
        <p>{c.p1}</p>
        <p>{c.p2}</p>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[[c.s1, c.s1b], [c.s2, c.s2b], [c.s3, c.s3b]].map(([a, b]) => (
          <div key={a} className="rounded-2xl bg-tile p-5"><p className="text-lg font-bold">{a}</p><p className="mt-1 text-sm text-mute">{b}</p></div>
        ))}
      </div>
      <div className="mt-12 rounded-3xl border border-line bg-card/60 p-6">
        <p className="font-semibold">{c.who}</p>
        <p className="mt-2 text-sm text-mute">{c.whoP}</p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
          <a href="https://github.com/mohamedkhaledcs" className="underline">GitHub</a>
          <a href="https://www.linkedin.com/in/mohamedkhaledcs/" className="underline">LinkedIn</a>
          <Link to="/contact" className="underline">{nav.contact}</Link>
        </div>
      </div>
    </Page>
  )
}

export function Contact() {
  useTitle('Contact')
  const { t } = useI18n()
  const c = useCopy('contact')
  const [f, setF] = useState({ name: '', email: '', subject: 'Order question', message: '' })
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (f.name.trim().length < 2) next.name = c.eName
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) next.email = c.eEmail
    if (f.message.trim().length < 10) next.message = c.eMsg
    setErrs(next)
    if (Object.keys(next).length) return
    setBusy(true)
    await sendMessage(f)
    setBusy(false)
    setSent(true)
  }
  if (sent) return (
    <Page title={c.okTitle} lead={c.okLead}>
      <div className="rounded-3xl border border-line bg-card/60 p-8">
        <p className="text-lg font-semibold">{c.okBody.replace('{name}', f.name.split(' ')[0])}</p>
        <p className="mt-2 text-sm text-mute">{c.okNote.replace('{email}', f.email)}</p>
        <div className="mt-6 flex gap-3"><Link to="/shop" className="btn">{c.back}</Link><button className="btn-ghost" onClick={() => { setSent(false); setF({ ...f, message: '' }) }}>{c.again}</button></div>
      </div>
    </Page>
  )
  return (
    <Page title={c.title} lead={c.lead}>
      <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="cn">{c.name}<Req /></label><input id="cn" className="input" value={f.name} onChange={set('name')} aria-invalid={!!errs.name} required aria-required="true" />{errs.name && <p className="mt-1 text-xs font-semibold text-accent">{errs.name}</p>}</div>
        <div><label className="label" htmlFor="ce">{c.email}<Req /></label><input id="ce" type="email" className="input" value={f.email} onChange={set('email')} aria-invalid={!!errs.email} required aria-required="true" />{errs.email && <p className="mt-1 text-xs font-semibold text-accent">{errs.email}</p>}</div>
        <div className="sm:col-span-2"><label className="label" htmlFor="cs">{c.subject}</label><select id="cs" className="input" value={f.subject} onChange={set('subject')}>{['Order question', 'Return or exchange', 'Product request', 'Something else'].map((s) => <option key={s} value={s}>{t(s)}</option>)}</select></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="cm">{c.message}<Req /></label><textarea id="cm" rows={6} className="input resize-y" value={f.message} onChange={set('message')} aria-invalid={!!errs.message} required aria-required="true" />{errs.message && <p className="mt-1 text-xs font-semibold text-accent">{errs.message}</p>}</div>
        <div className="sm:col-span-2"><button className="btn" disabled={busy}>{busy ? c.sending : c.send}</button></div>
      </form>
    </Page>
  )
}

export function Faq() {
  useTitle('FAQ')
  const c = useCopy('faq')
  const [open, setOpen] = useState(0)
  const vat = catalogueVatRate() ?? DEFAULT_VAT_RATE
  const pairs = [1, 2, 3, 4, 5, 6].map((i) => [c['q' + i], (c['a' + i] || '').replace('{r}', String(vat))])
  return (
    <Page title={c.title} lead={c.lead}>
      <div className="divide-y divide-line border-y border-line">
        {pairs.map(([q, a], i) => (
          <div key={q}>
            <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-6 py-5 text-start">
              <span className="font-semibold">{q}</span>
              <span className={'text-xl text-mute transition-transform duration-300 ' + (open === i ? 'rotate-45' : '')}>+</span>
            </button>
            <div className={'grid transition-all duration-300 ' + (open === i ? 'grid-rows-[1fr] pb-5 opacity-100' : 'grid-rows-[0fr] opacity-0')}>
              <p className="overflow-hidden text-sm text-mute">{a}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-8 text-sm text-mute">{c.stuck} <Link to="/contact" className="font-semibold text-ink underline">{c.send}</Link>.</p>
    </Page>
  )
}

export function Shipping() {
  useTitle('Shipping and returns')
  const c = useCopy('shipping')
  return (
    <Page title={c.title} lead={c.lead}>
      <div className="space-y-10">
        <section>
          <h2 className="text-xl font-bold">{c.windows}</h2>
          <div className="mt-4 overflow-hidden rounded-2xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-tile text-start text-xs uppercase tracking-wide text-mute"><tr><th className="p-3 text-start">{c.where}</th><th className="p-3 text-start">{c.when}</th><th className="p-3 text-start">{c.cost}</th></tr></thead>
              <tbody className="divide-y divide-line">
                {[[c.r1, c.r1b, c.r1c], [c.r2, c.r2b, c.r2c], [c.r3, c.r3b, c.r3c]].map(([a, b, d]) => (
                  <tr key={a}><td className="p-3 font-medium">{a}</td><td className="p-3 text-mute">{b}</td><td className="p-3 text-mute">{d}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section>
          <h2 className="text-xl font-bold">{c.returns}</h2>
          <ul className="mt-3 space-y-2 text-sm text-mute">
            {[c.b1, c.b2, c.b3, c.b4].map((b) => <li key={b}>{b}</li>)}
          </ul>
        </section>
        <section>
          <h2 className="text-xl font-bold">{c.tracking}</h2>
          <p className="mt-2 text-sm text-mute">{c.trackP}</p>
        </section>
      </div>
    </Page>
  )
}

export function NotFound() {
  useTitle('Page not found')
  const c = useCopy('notfound')
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <p className="text-7xl font-black tracking-tight text-accent">404</p>
      <h1 className="mt-4 text-3xl font-black tracking-tight">{c.title}</h1>
      <p className="mx-auto mt-3 max-w-md text-mute">{c.lead}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/shop" className="btn">{c.shop}</Link>
        <Link to="/" className="btn-ghost">{c.home}</Link>
        <Link to="/contact" className="btn-ghost">{c.contact}</Link>
      </div>
    </div>
  )
}
