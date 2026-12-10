{
/* ---------- Config: for hosting outside claude.ai, set these to real endpoints ---------- */
const NOTIFY_EMAIL = "info@trace-studio.tech";
const CONFIG = {
  FORM_ENDPOINT: "/api/demo-lead",      // TRACE site: emails the team (Resend)
  CHAT_ENDPOINT: "/api/demo-assistant"  // TRACE site: Gemini, ABB knowledge in src/lib/demo-assistants/abb-bonding.ts
};
/* Form kinds as /api/demo-lead knows them */
const LEAD_KIND = { "Bail request": "application", "Court reminder": "reminders", "Check-in": "checkin", "Anonymous tip": "tip", "Payment": "payment", "Chat lead": "callback", "Callback": "callback" };
const pageKey = () => (window.traceDemo ? traceDemo.page() : (location.hash || "#home").slice(1).replace(/^\//, "")) || "home";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = n => "$" + Math.round(n).toLocaleString("en-US");
let LANG = "en";
try { LANG = localStorage.getItem("abb-lang") || "en"; } catch (e) {}
const L = (en, es) => (LANG === "es" ? es : en);

/* ---------- Data ---------- */
const PHONES = [
  { n: "(865) 985-6758", t: "+18659856758", en: "Main line", es: "Línea principal" },
  { n: "(423) 379-0224", t: "+14233790224", en: "Second line", es: "Segunda línea" },
  { n: "(423) 525-7470", t: "+14235257470", en: "Third line", es: "Tercera línea" }
];
const JAILS = [
  { c: "Sevier", n: "Sevier County Sheriff's Office", a: "137 Commerce St, Sevierville, TN" },
  { c: "Jefferson", n: "Jefferson County Detention Facility", a: "765 Justice Center Dr, Dandridge, TN 37725" },
  { c: "Cocke", n: "Cocke County Sheriff's Office", a: "111 Court Ave, Newport, TN 37821" },
  { c: "Greene", n: "Greene County Detention Center", a: "120 E Depot St, Greeneville, TN 37743" },
  { c: "Grainger", n: "Grainger County Justice Center", a: "270 Justice Center Dr, Rutledge, TN 37861" },
  { c: "Hamblen", n: "Hamblen County Justice Center", a: "510 Allison St, Morristown, TN 37814" },
  { c: "Hawkins", n: "Hawkins County Detention Center", a: "117 Justice Center Dr, Rogersville, TN 37857" },
  { c: "Hancock", n: "Hancock County Jail", a: "265 New Jail St, Sneedville, TN 37869" }
];
const STEPS = [
  { t: ["Minute 0", "Minuto 0"], h: ["You call or start online", "Llama o empieza en línea"], p: ["Tell us who's in custody and which county. That's all you need to start.", "Díganos quién está detenido y en qué condado. Es todo lo que necesita."] },
  { t: ["~15 min", "~15 min"], h: ["We find them", "Lo localizamos"], p: ["We confirm the jail, the charges and the exact bond amount.", "Confirmamos la cárcel, los cargos y el monto exacto de la fianza."] },
  { t: ["~30 min", "~30 min"], h: ["Sign from your phone", "Firme desde su teléfono"], p: ["E-sign the paperwork and pay the premium, or set up a plan.", "Firme electrónicamente y pague la prima, o arme un plan de pagos."] },
  { t: ["~1 hour", "~1 hora"], h: ["We post the bond", "Pagamos la fianza"], p: ["An ABB agent goes to the jail and posts the bond in person.", "Una agente de ABB va a la cárcel y deposita la fianza en persona."] },
  { t: ["Jail processing", "Trámite de la cárcel"], h: ["They walk out", "Sale libre"], p: ["The jail processes the release. We'll tell you when to be there.", "La cárcel procesa la salida. Le avisamos cuándo estar allí."] }
];
const FAQ = [
  [["How much does a bail bond cost in Tennessee?", "¿Cuánto cuesta una fianza en Tennessee?"], ["Tennessee law sets the premium at 10% of the bond for Tennessee residents (T.C.A. § 40-11-316). For defendants who live out of state it can be 10–15%. Small state-allowed fees may apply — we give you the exact total before you sign anything.", "La ley de Tennessee fija la prima en 10% de la fianza para residentes (T.C.A. § 40-11-316). Para personas de otro estado puede ser 10–15%. Pueden aplicar pequeñas tarifas permitidas por el estado; le damos el total exacto antes de firmar."]],
  [["Can I make payments?", "¿Puedo pagar en cuotas?"], ["Yes. Financing is available — usually a down payment today and a plan for the rest, with autopay so you never miss one.", "Sí. Tenemos financiamiento: normalmente un pago inicial hoy y un plan para el resto, con pago automático."]],
  [["How long until they're released?", "¿Cuánto tarda la salida?"], ["Once we post the bond, the jail handles the release. It depends on the jail and how busy booking is — we'll keep you updated and tell you when to head over.", "Después de pagar la fianza, la cárcel procesa la salida. Depende de la cárcel; le mantenemos informado y le decimos cuándo ir."]],
  [["What do I need to get started?", "¿Qué necesito para empezar?"], ["Their full name and the county or jail. Date of birth, charges and bond amount help if you have them. The cosigner will need a photo ID.", "Su nombre completo y el condado o la cárcel. Fecha de nacimiento, cargos y monto ayudan si los tiene. El fiador necesita identificación con foto."]],
  [["Do I need collateral?", "¿Necesito garantía?"], ["Most bonds don't need it. For larger bonds we may ask, and we'll explain why in writing before anything is signed.", "La mayoría no la necesita. En fianzas grandes podemos pedirla y se lo explicamos por escrito antes de firmar."]],
  [["What does a cosigner agree to?", "¿Qué acepta el fiador?"], ["The cosigner (indemnitor) promises the defendant will go to every court date and that the premium and any plan get paid. If the defendant skips court, the cosigner can be responsible for the full bond.", "El fiador promete que el acusado irá a cada cita en la corte y que se pagará la prima. Si no se presenta, el fiador puede ser responsable de la fianza completa."]],
  [["What if a court date gets missed?", "¿Y si falta a la corte?"], ["Call us immediately, day or night. Acting fast is the best way to get a new date and keep the bond in place.", "Llámenos de inmediato, de día o de noche. Actuar rápido es la mejor forma de conseguir otra fecha y mantener la fianza."]],
  [["Do you write out-of-state bonds?", "¿Hacen fianzas de otros estados?"], ["Yes. If your loved one is held outside our counties or outside Tennessee, call us and we'll arrange it.", "Sí. Si su ser querido está detenido fuera de nuestros condados o de Tennessee, llámenos y lo coordinamos."]],
  [["Is the premium refunded if charges are dropped?", "¿Devuelven la prima si retiran los cargos?"], ["The premium is the fee for posting the bond, so it generally isn't refunded once the person has been released.", "La prima es el pago por depositar la fianza, así que normalmente no se devuelve después de la salida."]],
  [["¿Hablan español?", "¿Hablan español?"], ["Sí. Atendemos en español las 24 horas. Llame o escriba y pida hablar en español.", "Sí. Atendemos en español las 24 horas. Llame o escriba y pida hablar en español."]]
];
const HOW = [
  [["1. Find out where they are", "1. Averigüe dónde está"], ["After an arrest, the person is booked at the county jail. If you're not sure which one, call us — we check booking records across all eight counties.", "Tras un arresto, la persona es registrada en la cárcel del condado. Si no sabe cuál, llámenos — revisamos los registros de los ocho condados."]],
  [["2. Get the bond amount", "2. Conozca el monto"], ["A judge or magistrate sets the bond. We confirm the exact amount and any holds that could delay release.", "Un juez o magistrado fija la fianza. Confirmamos el monto exacto y cualquier retención que pueda retrasar la salida."]],
  [["3. Understand the cost", "3. Entienda el costo"], ["In Tennessee the premium is 10% of the bond for residents — a $5,000 bond is a $500 premium. Out-of-state defendants: 10–15%.", "En Tennessee la prima es 10% para residentes: una fianza de $5,000 cuesta $500. Personas de otro estado: 10–15%."]],
  [["4. Sign and pay", "4. Firme y pague"], ["The cosigner signs the agreement — from a phone or in person — and pays the premium or a down payment on a plan.", "El fiador firma el acuerdo — desde el teléfono o en persona — y paga la prima o un pago inicial."]],
  [["5. We post the bond", "5. Depositamos la fianza"], ["An ABB agent takes the bond to the jail. From there, release is up to the jail's processing.", "Una agente de ABB lleva la fianza a la cárcel. Desde allí, la salida depende del trámite de la cárcel."]],
  [["6. Show up to court", "6. Vaya a la corte"], ["The bond stays active as long as every court date is kept. We send reminders and weekly check-ins to make that easy.", "La fianza sigue activa mientras asista a cada cita. Enviamos recordatorios y check-ins semanales."]]
];
const HANDY = [["Their full legal name", "Su nombre legal completo"], ["Date of birth", "Fecha de nacimiento"], ["County or jail", "Condado o cárcel"], ["Bond amount, if you know it", "Monto de la fianza, si lo sabe"], ["Your photo ID", "Su identificación con foto"]];
const COSTF = [
  [["The bond, posted in person", "La fianza, depositada en persona"], ["An agent takes the bond to the jail and handles the paperwork with the clerk.", "Una agente lleva la fianza a la cárcel y hace el trámite con el secretario."]],
  [["Court reminders and check-ins", "Recordatorios y check-ins"], ["Texts before every hearing and simple weekly check-ins for the life of the case.", "Mensajes antes de cada audiencia y check-ins semanales durante el caso."]],
  [["A team that answers", "Un equipo que contesta"], ["Questions at 3 a.m. are normal. So is a real person picking up.", "Preguntas a las 3 a.m. son normales. También que conteste una persona real."]]
];

/* ---------- Spanish ---------- */
const ES = {
  fq_all: "Todas las preguntas",
  of_k: "Nuestra oficina · Contestamos a cualquier hora", of_h1: "Con base en", of_h2: "Sevierville.", of_h3: "En la cárcel cuando nos necesite.", of_p: "La mayoría de las familias no necesita venir. Hacemos el trámite por teléfono y firma electrónica, y nos vemos en la cárcel. Llame y le decimos dónde encontrarnos esta noche.", of_main: "Oficina principal · Condado de Sevier", of_serve: "atendemos 8 condados del Este de TN", of_hours: "Horario", of_lang: "Idiomas", of_phone: "Teléfono", of_dir: "Cómo llegar", of_call: "Llamar",
  sb_open: "Abierto", mb_call: "Llame 24/7", ribbon_s: "Muestra", mb_start: "Iniciar fianza", sb_on: "una agente de ABB está de guardia", call247: "Llame 24/7", close: "Cerrar",
  h_eye: "Sevier · Jefferson · Cocke · Greene · Grainger · Hamblen · Hawkins · Hancock", h_title: "Cuando la libertad", h_title2: "no puede esperar,", h_title3: "llame a ABB.", h_lead: "Contesta una persona real de día o de noche, le dice el costo en números claros y va a la cárcel a pagar la fianza. Empresa de mujeres del Este de Tennessee. Se habla español.", h_live: "Agente de guardia · 3 líneas · llamada o texto",
  tm_k: "Las mujeres que contestan", tm_h1: "Pregunte por Lizbeth, Rachell o Susan.", tm_h2: "Ellas se encargan.", tm_p: "ABB Bonding es una empresa de mujeres, atendida por las personas de estas fotos — en la Oficina del Sheriff de Sevier, en el Centro de Detención de Greene, a las 3 a.m. cuando suena su teléfono. Las mismas personas desde la primera llamada hasta la última cita en la corte.", tm_on: "De guardia ahora", tf1: "Inglés · Español", tf1p: "Todas las horas, todos los días", tf2: "Financiamiento", tf2p: "Pago inicial + plan mensual", tf3: "Fianzas de otros estados", tf3p: "¿Detenido fuera de Tennessee? Llame.", tf4: "100% recomendado", tf4p: "En reseñas de Facebook", tm_call: "Llamar ahora", tm_more: "Conozca al equipo",
  us_k: "ABB Bonding · Este de Tennessee", us_h1: "Contestamos esta llamada", us_h2: "cada noche", us_h3: "del año.", us_p: "Feriados, fines de semana, a medianoche. Un equipo local de mujeres que conoce las cárceles de ocho condados y acompaña a su familia hasta cerrar el caso.", st_1: "Condados del Este de Tennessee", st_2: "Contesta una persona real", st_3: "Líneas — llamada o texto", st_4: "Todas las horas, todos los días",
  mp_k: "Dónde trabajamos", mp_h1: "Cada cárcel en ocho condados.", mp_h2: "Un solo número.", mp_note: "Mapa © colaboradores de OpenStreetMap. Direcciones de listados del condado y del estado — llame antes de ir.",
  o_h1: "Todo lo demás,", o_h2: "en línea.", o_w1: "Próximo pago", o_w2: "Último check-in", o_w3: "Vence", o_w4: "Próxima audiencia", o_w5: "Corte", o_c: "Corte", o_sample: "Valores de ejemplo.",
  fq_k: "Lo que preguntan las familias", fq_h1: "Respuestas", fq_h2: "claras.", fq_p: "¿Todavía con dudas? Llame. Le explicamos todo sin compromiso.",
  bc_k: "Cada hora detenido importa", bc_p: "Abierto 24 horas, incluso feriados. Se habla español. También (423) 379-0224 y (423) 525-7470.", bc_copy: "Copiar número", ft_acc: "Aceptamos",
  ribbon: "Vista previa creada para ABB Bonding por Trace Studio — los datos de ejemplo están marcados",
  brandsub: "Este de Tennessee · 24/7", n_home: "Inicio", n_how: "Cómo funciona", n_cost: "Costo", n_jails: "Cárceles", n_courts: "Fechas de corte", n_pay: "Pagar", n_checkin: "Check-in", n_about: "Nuestro equipo", n_start: "Iniciar fianza", n_wanted: "Se busca", n_staff: "Acceso del personal", n_plan: "Su plan · por TRACE",
 
  h_call: "Llame al (865) 985-6758", h_start: "Iniciar fianza en línea", h_open: "Abierto ahora — hay una agente de guardia", h_counties: "8 condados del Este de TN", h_tagb: "Empresa de mujeres. Local. Despierta.", h_tag: "Las caras que verá en la cárcel.",
  t1: "Abierto 24/7 · 365 días", t2: "Empresa de mujeres", t3: "Financiamiento disponible", t4: "Fianzas fuera del estado", t6: "100% recomendado · Facebook",
  l_k: "Tres líneas. Un equipo.", l_h: "Alguien contesta. Siempre.", l_p: "Sin menús telefónicos ni contestadoras. Llame o escriba a cualquiera de nuestras líneas y hablará con quien realmente irá a la cárcel.",
  s_k: "De la primera llamada a la puerta de casa", s_h: "Esto es exactamente lo que sigue.", s_note: "Tiempos típicos. La salida depende del trámite de cada cárcel.",
  j_k: "Dónde depositamos fianzas", j_h: "Ocho condados. Conocemos cada puerta.",
  d_1: "Oficina del Sheriff de Sevier · 137 Commerce St", d_2: "Centro de Detención de Greene · Greeneville", d_k: "No es un centro de llamadas", d_h: "Llegamos a la cárcel antes que usted.", d_p: "Somos nosotras — no fotos de archivo. Estamos en estas puertas para que su familia no tenga que resolverlo sola a las 2 a.m.", d_btn: "Conozca al equipo",
  o_k: "Después de la salida", o_h: "Cumplir es fácil. Nos aseguramos de eso.", o_1: "Hacer un pago", o_1p: "Pague con tarjeta, banco, Cash App o en persona. Active el pago automático.", o_go1: "Abrir portal", o_2: "Check-in semanal", o_2p: "Dos minutos desde su teléfono. Confirme dirección, trabajo y teléfono.", o_go2: "Hacer check-in", o_3: "Recordatorios de corte", o_3p: "Mensajes 7 días, 2 días y la mañana de cada audiencia, en inglés o español.", o_go3: "Info de corte",
  f_h1: "Tráigalo a casa", f_h2: "esta noche.", f_p: "Una llamada lo empieza. Le decimos el costo exacto antes de firmar.", f_chat: "Pregunte a la asistente",
  how_h: "La fianza en el Este de Tennessee, explicada como lo haría una amiga.", how_p: "Si es su primera vez, es normal no saber cómo funciona. Aquí está todo, de principio a fin.", how_side: "Tenga esto a mano al llamar",
  cost_h: "Números claros. Sin sorpresas.", cost_p: "La ley de Tennessee fija la prima en 10% de la fianza para residentes. Personas de otro estado: 10–15%. Este es su número.", cost_h2: "Qué incluye la prima", cost_side: "¿No alcanza el 10% esta noche?", cost_sidep: "Pregunte por financiamiento. Acordamos un pago inicial y un plan que pueda cumplir, con pago automático.",
  jails_h: "Encuentre la cárcel. Nos vemos allí.", jails_p: "¿No sabe dónde está detenido? Llámenos — lo averiguamos en minutos.", jails_note: "Direcciones de listados del condado y del estado. Llame antes de ir.",
  courts_h: "Nunca falte a la corte.", courts_p: "Faltar a la corte es la forma más rápida de perder una fianza. Regístrese una vez y le avisamos por mensaje.", courts_f: "Registro de recordatorios", courts_btn: "Activar recordatorios", courts_s: "¿Ya faltó a la corte?", courts_sp: "Llámenos ahora mismo. Mientras antes sepamos, más podemos ayudarle a conseguir otra fecha y mantener la fianza.", courts_call: "Llame ya — 24/7",
  f_name: "Nombre completo", f_phone: "Celular", f_bond: "Número de fianza o caso", f_county: "Condado", f_cdate: "Próxima fecha de corte", f_lang: "Mensajes en", f_dname: "Su nombre completo", f_dob: "Fecha de nacimiento (si la sabe)", f_jail: "¿Qué cárcel?", f_charge: "Cargo (si lo sabe)", f_rel: "Parentesco", f_res: "¿Vive en Tennessee?", f_lang2: "Idioma preferido", f_amt: "Monto de la fianza (si lo sabe)", f_pay: "Cómo prefiere pagar", f_notes: "¿Algo que debamos saber?", f_sig: "Firme con el dedo o el mouse", f_clear: "Borrar firma", f_consent: "Acepto que ABB Bonding me llame o escriba sobre esta solicitud. Es una solicitud de servicio, no un contrato de fianza firmado.", f_back: "Atrás", f_next: "Continuar", f_send: "Enviar a una agente",
  start_h: "Inicie la fianza desde su teléfono.", start_p: "Cuatro pasos cortos. Una agente le llama en minutos para confirmar la fianza y el costo exacto — no se cobra nada en línea.", st1: "¿Quién está detenido?", st2: "Sobre usted", st3: "La fianza", st4: "Revise y firme", start_s: "¿Prefiere hablar?", start_sp: "Llamar siempre es lo más rápido. Las solicitudes en línea van directo a la agente de guardia.",
  pay_h: "Haga un pago en menos de un minuto.", pay_p: "Busque su fianza, vea su plan y pague como prefiera.", pay_f: "Busque su fianza", f_bondno: "Número de fianza", f_last: "Apellido del acusado", pay_demo: "La fianza de prueba ya está escrita para que lo intente.", pay_find: "Buscar mi fianza", pay_s: "Otras formas de pagar", pay_sp: "En persona, por teléfono con una agente, o por Cash App / Venmo con su número de fianza en la nota.", pay_call: "Pagar por teléfono",
  ci_h: "Su check-in semanal.", ci_p: "Toma dos minutos. Hacerlo a tiempo mantiene su fianza en regla.", f_emp: "Empleador", f_addr: "Dirección actual", f_moved: "¿Se mudó desde el último check-in?", f_ncd: "Próxima fecha de corte", f_new: "¿Algo nuevo? (teléfono, arresto, viaje)", ci_btn: "Enviar check-in", ci_s: "Por qué hacemos check-in", ci_sp: "Así mantenemos su fianza activa y nos aseguramos de que le lleguen los avisos de la corte.",
  w_h: "¿Faltó a la corte? Ayude a que regrese de la forma correcta.", w_p: "Si sabe dónde está alguien con fianza, un aviso discreto ayuda a todos — sobre todo a esa persona. Es anónimo.", w_sample: "Ejemplos — solo vista previa del diseño.", w_f: "Enviar aviso anónimo", w_who: "¿Sobre quién es?", w_where: "¿Dónde y cuándo lo vio?", w_contact: "Su teléfono (opcional)", w_btn: "Enviar aviso", w_s: "¿Usted es quien faltó a la corte?", w_sp: "Llámenos usted mismo. Presentarse por su cuenta casi siempre termina mejor, y le guiamos.",
  ab_h1: "Empresa de mujeres.", ab_h2: "Del Este de Tennessee de verdad.", ab_p1: "ABB Bonding fue creada por mujeres que conocen estos condados, estas cortes y estas familias. Cuando alguien que ama está en una celda, merece a alguien que conteste, hable claro y le trate como vecino — porque lo es.", ab_p2: "Pregunte por Lizbeth, Rachell o Susan. Trabajamos en Sevier, Jefferson, Cocke, Greene, Grainger, Hancock, Hamblen y Hawkins, hacemos fianzas de otros estados, ofrecemos financiamiento y atendemos en inglés o español.", ab_v: "Con lo que puede contar", v1: "Contestamos.", v1p: "24 horas, 365 días. Feriados, fines de semana, 3 a.m.", v2: "Somos directas.", v2p: "La prima es 10%, fijada por la ley de Tennessee. Verá cada dólar antes de firmar.", v3: "Nos quedamos con usted.", v3p: "Recordatorios, check-ins y ayuda si algo sale mal — hasta cerrar el caso.", ab_fk: "Nos ha visto por ahí", ab_fh: "La misma promesa en cada volante: estamos 24/7.", ab_fp: "Atendemos Hawkins, Hamblen, Hancock, Greene, Sevier, Cocke, Jefferson y Grainger.",
  faq_h: "Respuestas claras a las preguntas de siempre.",
  ft_p: "Fianzas de una empresa de mujeres en el Este de Tennessee. Abierto 24/7/365. Se habla español.", ft_call: "Llame o escriba", ft_help: "Ayuda", ft_on: "Con fianza", ft_legal: "Fiador profesional con licencia, Estado de Tennessee. Prima fijada por T.C.A. § 40-11-316.",
  c_fab: "Chat · 24/7", c_name: "Asistente de ABB Bonding", c_on: "● En línea — agentes de guardia 24/7", c_ft: "Asistente IA · no es asesoría legal · emergencias (865) 985-6758", c_ph: "Escriba su pregunta…"
};
const EN = {};
function applyLang() {
  document.documentElement.lang = LANG;
  $$("[data-t]").forEach(el => {
    const k = el.dataset.t;
    if (!(k in EN)) EN[k] = el.textContent;
    el.textContent = LANG === "es" && ES[k] ? ES[k] : EN[k];
  });
  $$("[data-tp]").forEach(el => { const k = el.dataset.tp; if (!(k in EN)) EN[k] = el.placeholder; el.placeholder = LANG === "es" && ES[k] ? ES[k] : EN[k]; });
  $$(".lang button").forEach(b => b.classList.toggle("on", b.dataset.lang === LANG));
  renderAll();
}
$$(".lang button").forEach(b => b.addEventListener("click", () => { LANG = b.dataset.lang; try { localStorage.setItem("abb-lang", LANG); } catch (e) {} applyLang(); }));

/* ---------- Toast ---------- */
let tt;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 4200); }

/* ---------- Stars ---------- */
(() => { let s = ""; let seed = 7; const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 140; i++) s += `<circle cx="${(r() * 1440).toFixed(1)}" cy="${(r() * 460).toFixed(1)}" r="${(r() * 1.3 + .2).toFixed(2)}" opacity="${(r() * .7 + .15).toFixed(2)}"/>`; const st = $("#stars"); if (st) st.innerHTML = s; })();

/* ---------- Renderers ---------- */
const mapUrl = j => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(j.n + ", " + j.a);
/* real map: OpenStreetMap render, bbox below; jail pins placed by Web Mercator */
const GEO = { Sevier: [35.8679, -83.5616], Jefferson: [36.0246, -83.3972], Cocke: [35.9643, -83.1887], Greene: [36.1636, -82.8306], Grainger: [36.2655, -83.4939], Hamblen: [36.2127, -83.3019], Hawkins: [36.3923, -83.0085], Hancock: [36.5300, -83.2208] };
const BB = { n: 36.64, w: -84.08, s: 35.56, e: -82.62 };
const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
const PCT = (lat, lon) => [(lon - BB.w) / (BB.e - BB.w) * 100, (merc(BB.n) - merc(lat)) / (merc(BB.n) - merc(BB.s)) * 100];
const PIN = `<svg viewBox="0 0 30 38"><path d="M15 0C7 0 1 6 1 14c0 10 14 24 14 24s14-14 14-24C29 6 23 0 15 0z" fill="#17140e" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14" r="5" fill="#fff"/></svg>`;
function mapSvg(id) {
  const pins = JAILS.map((j, i) => { const [x, y] = PCT(...GEO[j.c]); return `<button class="mk" data-i="${i}" data-m="${id}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" aria-label="${j.n}"><span>${j.c}</span>${PIN}</button>`; }).join("");
  return `<img class="base" src="/demos/abb-bonding/img/map-region.webp" alt="Map of East Tennessee showing the eight county jails ABB Bonding serves">${pins}<div class="chip2"><i class="dot"></i>${L("Agent on call · 8 counties", "Agente de guardia · 8 condados")}</div><div class="legend"><span>● ${L("County jail", "Cárcel del condado")}</span><span style="color:#d23b2c">● ${L("Selected", "Seleccionada")}</span></div><span class="attr">© OpenStreetMap contributors</span>`;
}
function jailRows(id) {
  return JAILS.map((j, i) => `<div class="jrow" data-i="${i}" data-m="${id}" tabindex="0"><b>${j.n}</b><span class="ct">${j.c.toUpperCase()} CO.</span><span class="ad">${j.a}</span><span class="ac"><a class="btn btn-gold" href="#start" data-jail="${j.c}">${L("Bail from here", "Fianza aquí")}</a><a class="btn btn-ghost" href="${mapUrl(j)}" target="_blank" rel="noopener"><svg><use href="#i-pin"/></svg>${L("Directions", "Cómo llegar")}</a><a class="btn btn-ghost" href="tel:+18659856758">${L("Call", "Llamar")}</a></span></div>`).join("");
}
function pickJail(m, i) {
  $$(`[data-m="${m}"]`).forEach(el => el.classList.toggle("on", +el.dataset.i === i));
}
document.addEventListener("click", e => { const t = e.target.closest(".mk,.jrow"); if (t && !e.target.closest("a")) pickJail(t.dataset.m, +t.dataset.i); });
document.addEventListener("keydown", e => { if (e.key === "Enter") { const t = e.target.closest?.(".mk,.jrow"); if (t) pickJail(t.dataset.m, +t.dataset.i); } });

function faqHtml(withHead, limit) {
  const items = (limit ? [0, 1, 2, 6, 9].map(i => FAQ[i]) : FAQ).map((f, i) => `<details${i === 0 ? " open" : ""}><summary>${L(f[0][0], f[0][1])}</summary><p>${L(f[1][0], f[1][1])}</p></details>`).join("");
  return `<div class="faq">${withHead ? `<div class="kick">FAQ</div>` : ""}${items}</div>`;
}
function calcHtml(id) {
  return `<div data-calc="${id}">
    <div class="mono" style="color:var(--gold-lo);margin-bottom:14px">${L("Plain numbers", "Números claros")}</div>
    <h2 class="h-cond" style="margin-bottom:26px">${L("What will bail", "¿Cuánto me costará")} <em>${L("cost me?", "la fianza?")}</em></h2>
    <label for="${id}-amt" class="mono" style="font-size:11.5px">${L("Bond amount", "Monto de la fianza")}</label>
    <input id="${id}-amt" class="bigin" inputmode="numeric" value="$5,000" aria-label="Bond amount">
    <input class="rng" id="${id}-rng" type="range" min="500" max="250000" step="500" value="5000" aria-label="Bond amount slider">
    <div class="ticks"><span>$500</span><span>$50K</span><span>$100K</span><span>$150K</span><span>$200K</span><span>$250K</span></div>
    <div class="seg light" data-g="amt">${[5000, 10000, 25000, 50000, 100000].map(v => `<button type="button" data-v="${v}">$${v / 1000}K</button>`).join("")}</div>
    <label class="chk" style="margin:6px 0 16px"><input type="checkbox" data-res><span>${L("Defendant lives outside Tennessee (10–15%)", "El acusado vive fuera de Tennessee (10–15%)")}</span></label>
    <div class="seg light" data-g="plan"><button type="button" data-v="1">${L("Pay in full", "Pago completo")}</button><button type="button" data-v=".35">35% ${L("down", "inicial")}</button><button type="button" data-v=".2">20% ${L("down", "inicial")}</button></div>
    <div class="seg light" data-g="mo"><button type="button" data-v="3">3 ${L("mo", "meses")}</button><button type="button" data-v="6">6 ${L("mo", "meses")}</button><button type="button" data-v="12">12 ${L("mo", "meses")}</button></div>
    <div class="outs"><div><span class="mono">${L("Premium", "Prima")}</span><b data-o="prem">$500</b></div><div><span class="mono">${L("From, today", "Hoy, desde")}</span><b data-o="today">$500</b></div><div><span class="mono">${L("Then monthly", "Luego al mes")}</span><b data-o="monthly">—</b></div></div>
    <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:22px"><a class="btn btn-dark" href="#start">${L("Build a payment plan", "Arme un plan de pagos")}<svg><use href="#i-arrow"/></svg></a><span class="pm dark"><span>VISA</span><span>MC</span><span>AMEX</span><span>Apple Pay</span><span>Cash App</span></span></div>
    <p class="sample" style="margin-top:14px">${L("Estimate. Tennessee sets the premium at 10% for residents (T.C.A. § 40-11-316). Plan terms shown are examples; ABB confirms your exact total before you sign.", "Estimado. Tennessee fija la prima en 10% para residentes. Los planes son ejemplos; ABB confirma el total antes de firmar.")}</p>
  </div>`;
}
const CALC = { amt: 5000, res: 10, plan: .35, mo: 6 };
function bindCalc(root) {
  const id = root.dataset.calc, amt = $("#" + id + "-amt"), rng = $("#" + id + "-rng"), res = $("[data-res]", root);
  const paint = () => {
    const prem = CALC.amt * CALC.res / 100, today = CALC.plan === 1 ? prem : prem * CALC.plan, rest = prem - today;
    $("[data-o=today]", root).textContent = money(today);
    $("[data-o=prem]", root).textContent = (CALC.res === 15 ? L("≤", "≤") : "") + money(prem);
    $("[data-o=monthly]", root).textContent = rest > 0 ? money(rest / CALC.mo) : "—";
    $("[data-g=mo]", root).style.display = CALC.plan === 1 ? "none" : "flex";
    rng.value = Math.min(250000, CALC.amt); res.checked = CALC.res === 15;
    $$(".seg", root).forEach(g => $$("button", g).forEach(x => x.classList.toggle("on", +x.dataset.v === CALC[g.dataset.g])));
    if (document.activeElement !== amt) amt.value = money(CALC.amt);
  };
  amt.addEventListener("input", () => { const n = +amt.value.replace(/[^\d]/g, ""); if (n) { CALC.amt = n; paint(); } });
  amt.addEventListener("blur", paint);
  rng.addEventListener("input", () => { CALC.amt = +rng.value; paint(); });
  res.addEventListener("change", () => { CALC.res = res.checked ? 15 : 10; paint(); });
  $$(".seg", root).forEach(g => g.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; CALC[g.dataset.g] = +b.dataset.v; paint(); }));
  paint();
}
/* Wanted — sample listings (fictional people) */
const WANTED = [
  { id: "W-0412", n: "Dalton R. Haskett", c: ["Theft of property", "Robo de propiedad"], co: "Hamblen", h: "5'11", rw: 1500, d: 61 },
  { id: "W-0415", n: "Brianna L. Coffey", c: ["Possession w/ intent", "Posesión con intención"], co: "Sevier", h: "5'5", rw: 750, d: 84 },
  { id: "W-0419", n: "Wade T. Gentner", c: ["Aggravated assault", "Agresión agravada"], co: "Cocke", h: "6'1", rw: 1000, d: 92 },
  { id: "W-0423", n: "Corey J. Ledbetter", c: ["Evading arrest", "Evadir arresto"], co: "Greene", h: "5'9", rw: 500, d: 117 }
];
function wantedHtml(full) {
  const tapeTxt = L("Failure to appear ★ Rewards offered ★ Do not approach ★ Call 911 if in danger ★ Anonymous tips ★ ", "No se presentó ★ Recompensas ★ No se acerque ★ Llame al 911 si hay peligro ★ Avisos anónimos ★ ");
  const sil = `<svg viewBox="0 0 100 90"><circle cx="50" cy="30" r="19" fill="currentColor"/><path d="M10 90c2-26 20-38 40-38s38 12 40 38z" fill="currentColor"/></svg>`;
  const posters = WANTED.map((w, i) => `<article class="poster" style="--r:${[-1.5, 1.2, -0.8, 1.6][i]}deg"><div class="top2"><b>${L("Wanted", "Se busca")}</b><span>${w.id}</span></div>
    <div class="mug"><div class="hc"></div>${["6'6", "6'0", "5'6", "5'0", "4'6"].map((h, k) => `<span class="hl" style="top:${8 + k * 19.2}%">${h}</span>`).join("")}<img class="face" src="/demos/abb-bonding/img/w${i + 1}.webp" alt="" loading="lazy"><span class="sampl">SAMPLE · FICTIONAL</span><span class="stamp">${L("Failure to appear", "No se presentó")}</span><div class="plate">ABB BAIL · ${w.id}<br>${w.co.toUpperCase()} CO · TN</div></div>
    <h3>${w.n}</h3><div class="ch">${L(w.c[0], w.c[1])} · ${w.h}</div>
    <div class="rew"><div><div class="k">${L("Reward", "Recompensa")}</div><div class="v">${money(w.rw)}</div></div><div class="t">${L("Window closes in", "Cierra en")}<b data-cd="${w.d}">—</b></div></div>
    <div class="ft">${L("Do not approach · Call", "No se acerque · Llame")} (865) 985-6758</div></article>`).join("");
  const total = WANTED.reduce((a, w) => a + w.rw, 0);
  return `<div class="band wantedsec" style="padding-top:40px">
    <div class="tape"><div><span>${tapeTxt.repeat(6)}</span></div></div>
    <div class="wrap" style="margin-top:50px">
      <div class="mono" style="color:#ff7a6b">${L("Fugitive recovery · Cash rewards", "Recuperación · Recompensas en efectivo")}</div>
      <div class="whead"><h2 class="wtitle">${L("Want<b>ed</b>", "Se bus<b>ca</b>")}</h2></div>
      <p class="lead" style="color:#ddd5c3">${L("Each person skipped court on a bond. Information that leads to their safe return pays a cash reward. Tips can be anonymous.", "Cada persona faltó a la corte con una fianza. La información que lleve a su regreso seguro paga una recompensa. Los avisos pueden ser anónimos.")}</p>
      <div class="warnline"><svg><use href="#i-warn"/></svg>${L("Do not approach. Call 911 if anyone is in danger.", "No se acerque. Llame al 911 si alguien está en peligro.")}</div>
      ${full ? `<a class="btn btn-red" href="#f-tip-anchor" onclick="document.getElementById('f-tip').scrollIntoView({behavior:'smooth'});return false">${L("Send an anonymous tip", "Enviar aviso anónimo")}</a>` : `<a class="btn btn-red" href="#wanted">${L("Full wanted list", "Lista completa")}<svg><use href="#i-arrow"/></svg></a>`}
      <div class="posters">${posters}</div>
      <div class="wtotal"><span>${L("Total rewards offered", "Recompensas totales")}: ${money(total)}</span><span>${L("Tip line", "Línea de avisos")} (865) 985-6758 · 24/7 · ${L("Anonymous", "Anónimo")}</span></div>
      <p class="sample">${L("Sample listings with fictional people — layout preview. Real listings are posted from the staff portal.", "Ejemplos con personas ficticias — vista previa. Las listas reales se publican desde el portal del personal.")}</p>
    </div>
    <div class="tape rev" style="margin-top:40px"><div><span>${tapeTxt.repeat(6)}</span></div></div>
  </div>`;
}
const T0 = Date.now();
setInterval(() => { $$("[data-cd]").forEach(el => { let s = Math.max(0, +el.dataset.cd * 86400 - Math.floor((Date.now() - T0) / 1000) - 5400); const d = Math.floor(s / 86400); s %= 86400; const p = n => String(n).padStart(2, "0"); el.textContent = `${d}d ${p(Math.floor(s / 3600))}:${p(Math.floor(s % 3600 / 60))}:${p(s % 60)}`; }); }, 1000);

function renderAll() {
  const mq = L("ABB Bonding ★ Bail bonds ★ Open 24 hours ★ Woman-owned ★ Se habla español ★ East Tennessee ★ Financing available ★ Out-of-state bonds ★ ", "ABB Bonding ★ Fianzas ★ Abierto 24 horas ★ Empresa de mujeres ★ Se habla español ★ Este de Tennessee ★ Financiamiento ★ Fianzas de otros estados ★ ");
  $("#mq").innerHTML = mq.split("★").map(x => x.trim()).filter(Boolean).map(x => `<span>${esc(x)}</span><span>★</span>`).join("").repeat(4);
  $("#sidePhones").innerHTML = PHONES.map(p => `<a class="btn btn-dark" href="tel:${p.t}"><svg><use href="#i-phone"/></svg>${p.n}</a>`).join("");
  $("#map").innerHTML = mapSvg("m1"); $("#jlist").innerHTML = jailRows("m1");
  $("#map2").innerHTML = mapSvg("m2"); $("#jlist2").innerHTML = jailRows("m2");
  pickJail("m1", 0); pickJail("m2", 0);
  $("#faqHome").innerHTML = faqHtml(false, true); $("#faqPage").innerHTML = faqHtml(false);
  $("#howList").innerHTML = HOW.map(h => `<div style="padding:22px 0;border-bottom:1px solid #e6dcc7"><h3 style="margin-bottom:8px;font:700 26px/1.05 var(--cond);text-transform:uppercase">${L(h[0][0], h[0][1])}</h3><p class="muted" style="margin:0">${L(h[1][0], h[1][1])}</p></div>`).join("");
  $("#handy").innerHTML = HANDY.map(h => `<li style="margin:6px 0">${L(h[0], h[1])}</li>`).join("");
  $("#costFacts").innerHTML = COSTF.map(h => `<div style="padding:18px 0;border-bottom:1px solid #e6dcc7"><h3 style="margin-bottom:6px;font:700 24px/1.05 var(--cond);text-transform:uppercase">${L(h[0][0], h[0][1])}</h3><p class="muted" style="margin:0">${L(h[1][0], h[1][1])}</p></div>`).join("");
  $("#calcHome").innerHTML = calcHtml("ch"); $("#calcPage").innerHTML = calcHtml("cp");
  $$("[data-calc]").forEach(bindCalc);
  const opts = JAILS.map(j => `<option value="${j.c} County">${j.c} County — ${j.n}</option>`).join("");
  $$(".jailsel").forEach(s => { const v = s.value; s.innerHTML = `<option value="">${L("Choose a jail", "Elija una cárcel")}</option>${opts}<option value="Not sure">${L("Not sure", "No sé")}</option><option value="Out of state / other">${L("Out of state / other", "Otro estado / otra")}</option>`; s.value = v; });
  $$(".countysel").forEach(s => { const v = s.value; s.innerHTML = JAILS.map(j => `<option>${j.c}</option>`).join(""); if (v) s.value = v; });
  $("#wantedHome").innerHTML = wantedHtml(false); $("#wantedPage").innerHTML = wantedHtml(true);
  updatePreview(); renderQuick();
  if (staffOn) renderInbox();
}

/* Live Google map when hosted outside claude.ai (claude.ai pages cannot embed other sites) */
function liveMaps() {
  if (window.claude && claude.use) return;
  const om = $("#officeMap"); if (om && !om.querySelector("iframe")) om.insertAdjacentHTML("afterbegin", `<iframe title="ABB Bonding — Sevierville, TN on Google Maps" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=Sevierville,+TN&z=14&output=embed"></iframe>`);
  if (om) $$("img, .pinc, .attr", om).forEach(x => x.style.display = "none");
}
liveMaps();
$("#copyAddr")?.addEventListener("click", async () => { try { await navigator.clipboard.writeText("(865) 985-6758"); toast(L("Number copied", "Número copiado")); } catch (e) { toast("(865) 985-6758"); } });

/* Clock (Eastern) */
function tick() { $("#clock").textContent = new Date().toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }); }
tick(); setInterval(tick, 15000);

/* Waving American flag (canvas) */
function flagSource(w, h) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d");
  const sh = h / 13; for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? "#f5f1e8" : "#b22234"; x.fillRect(0, i * sh, w, sh + 1); }
  const cw = w * .4, ch = sh * 7; x.fillStyle = "#3c3b6e"; x.fillRect(0, 0, cw, ch); x.fillStyle = "#f5f1e8";
  const star = (cx, cy, r) => { x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .4 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); };
  for (let row = 0; row < 9; row++) { const n = row % 2 ? 5 : 6; for (let col = 0; col < n; col++) star(cw / 12 * (col * 2 + (row % 2 ? 2 : 1)), ch / 10 * (row + 1), sh * .31); }
  return c;
}
function waveFlag(cv, opt = {}) {
  if (!cv) return; const ctx = cv.getContext("2d"); let src = null, W = 0, H = 0;
  const pole = opt.pole !== false;
  const size = () => { const r = cv.getBoundingClientRect(); if (r.width < 2 || r.height < 2) { src = null; return; } W = cv.width = Math.max(1, r.width * devicePixelRatio); H = cv.height = Math.max(1, r.height * devicePixelRatio); const fw = W * (pole ? .78 : 1.02), fh = fw / 1.9; src = flagSource(Math.round(fw), Math.round(fh)); };
  new ResizeObserver(size).observe(cv); size();
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const draw = t => {
    if (!src) { if (!reduce) requestAnimationFrame(draw); return; } ctx.clearRect(0, 0, W, H);
    const fw = src.width, fh = src.height, ox = pole ? W * .12 : -W * .01, oy = pole ? H * .14 : (H - fh) / 2;
    if (pole) { ctx.fillStyle = "#9a9aa3"; ctx.fillRect(ox - W * .018, oy - H * .06, W * .016, H * .95); ctx.fillStyle = "#c9a44c"; ctx.beginPath(); ctx.arc(ox - W * .01, oy - H * .07, W * .018, 0, 7); ctx.fill(); }
    const slice = Math.max(2, Math.round(fw / 90));
    for (let sx = 0; sx < fw; sx += slice) {
      const k = sx / fw, ph = t / 520 - k * 7.5, amp = fh * .055 * k + 1;
      const dy = Math.sin(ph) * amp, shade = Math.cos(ph) * .22 * k;
      ctx.drawImage(src, sx, 0, slice, fh, ox + sx, oy + dy, slice + 1, fh);
      ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade * .6})` : `rgba(0,0,0,${-shade})`; ctx.fillRect(ox + sx, oy + dy, slice + 1, fh);
    }
    if (!reduce) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
waveFlag($("#flag")); waveFlag($("#flagSmall"), { pole: false }); waveFlag($("#flagBig"), { pole: false });
$("#copyNum").addEventListener("click", async () => { try { await navigator.clipboard.writeText("(865) 985-6758"); toast(L("Number copied", "Número copiado")); } catch (e) { toast("(865) 985-6758"); } });


/* ---------- Router ---------- */
const PAGES = ["home", "how", "cost", "jails", "courts", "start", "pay", "checkin", "wanted", "about", "faq", "staff"];
function route() {
  let h = (location.hash || "#home").slice(1).replace(/^\//, "").split("?")[0]; if (!PAGES.includes(h)) h = "home";
  $$(".page").forEach(p => p.classList.toggle("on", p.id === "p-" + h));
  document.body.dataset.page = h;
  $$("#nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + h));
  $("#drawer").classList.remove("on");
  window.scrollTo(0, 0);
  document.title = h === "home" ? "ABB Bonding — East Tennessee Bail Bonds 24/7" : `${h[0].toUpperCase() + h.slice(1)} · ABB Bonding`;
  if (h === "start") setTimeout(sizeSig, 50);
}
addEventListener("hashchange", route);
document.addEventListener("click", e => {
  const j = e.target.closest("[data-jail]"); if (j) setTimeout(() => { const s = $("#f-start .jailsel"); s.value = j.dataset.jail + " County"; }, 60);
  if (e.target.closest("[data-open-chat]")) openChat();
});
$("#burger").addEventListener("click", () => $("#drawer").classList.add("on"));
$("#dclose").addEventListener("click", () => $("#drawer").classList.remove("on"));

/* ---------- Steps animation ---------- */
let si = 0;
setInterval(() => { const s = $$("#steps .step"); if (!s.length || !$("#p-home").classList.contains("on")) return; s.forEach((x, i) => x.classList.toggle("lit", i === si)); $("#stepbar").style.width = ((si + 1) / s.length * 100) + "%"; si = (si + 1) % s.length; }, 1800);

/* ---------- Backend: claude.ai database or configured endpoint ---------- */
let dbP = null;
function getDb() {
  if (!dbP) dbP = (window.claude && claude.use) ? Promise.race([claude.use("db").catch(() => null), new Promise(r => setTimeout(() => r(null), 9000))]) : Promise.resolve(null);
  return dbP;
}
getDb();
const newRef = () => "ABB-" + Date.now().toString().slice(-6);
let mcpP = null;
function getMcp() { if (!mcpP) mcpP = (window.claude && claude.use) ? Promise.race([claude.use("mcp").catch(() => null), new Promise(r => setTimeout(() => r(null), 8000))]) : Promise.resolve(null); return mcpP; }
function emailBody(kind, ref, data) {
  return `New ${kind} from the ABB Bonding website\nReference: ${ref}\nTime: ${new Date().toLocaleString("en-US", { timeZone: "America/New_York" })} ET\nLanguage: ${LANG === "es" ? "Español" : "English"}\n\n` + Object.entries(data).map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`).join("\n") + `\n\n— Sent by the ABB Bonding website (Trace Studio)`;
}
async function submit(kind, data) {
  const ref = newRef();
  const doc = { kind, ref, lang: LANG, at: Date.now(), page: location.hash || "#home", data };
  let saved = false, emailed = false;
  const db = await getDb();
  if (db) { try { await db.collection("inbox").doc(ref).set(doc); saved = true; } catch (e) { console.warn("db", e); } }
  const mcp = await getMcp();
  if (mcp) {
    const msg = { to: [NOTIFY_EMAIL], subject: `ABB Bonding — ${kind} · ${data.name || data.about || "website"} · ${ref}`, body: emailBody(kind, ref, data) };
    try { await mcp.callTool("Gmail", "send_message", msg); emailed = true; }
    catch (e) { try { const g = await mcp.server("Gmail"); await g.send_message(msg); emailed = true; } catch (e2) { console.warn("gmail", e2); } }
  }
  if (!emailed && CONFIG.FORM_ENDPOINT && !(window.claude && claude.use)) {
    try {
      const fields = { Reference: ref, Language: LANG === "es" ? "Español" : "English" };
      Object.entries(data).forEach(([k, v]) => { v = String(v ?? "").trim(); if (v) fields[(k[0].toUpperCase() + k.slice(1)).replace(/_/g, " ").slice(0, 60)] = v.slice(0, 5800); });
      const r = await fetch(CONFIG.FORM_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: LEAD_KIND[kind] || "callback", site: "ABB Bonding", page: pageKey(), sample: kind === "Payment", fields, from: (document.referrer || "").slice(0, 300), rid: (window.traceTrack && traceTrack.rid && traceTrack.rid()) || undefined }) });
      if (r.ok) emailed = true;
    } catch (e) { console.warn("endpoint", e); }
  }
  return { ok: saved || emailed, ref, emailed };
}
function okHtml(res, title, body) {
  if (!res.ok) return `<div class="tick" style="background:#f3d5cf;color:var(--red)">!</div><h3>${L("We couldn't send this online", "No pudimos enviarlo en línea")}</h3><p class="muted" style="margin-top:10px">${L("Nothing was sent. Please call or text us — we're answering right now.", "No se envió nada. Llámenos o escríbanos — estamos contestando ahora.")}</p><div style="display:grid;gap:8px;margin-top:14px">${PHONES.map(p => `<a class="btn btn-dark" href="tel:${p.t}">${p.n}</a>`).join("")}</div>`;
  return `<div class="tick"><svg><use href="#i-check"/></svg></div><h3>${title}</h3><div class="ref">${L("Reference", "Referencia")} ${res.ref}</div><p class="muted">${body}</p><a class="btn btn-dark" href="tel:+18659856758" style="margin-top:6px"><svg><use href="#i-phone"/></svg>(865) 985-6758</a>`;
}
function readForm(f) { const o = {}; new FormData(f).forEach((v, k) => { if (v !== "" && k !== "consent") o[k] = String(v).trim(); }); return o; }
function validate(f, scope) {
  const bad = $$("[required]", scope || f).find(i => i.type === "checkbox" ? !i.checked : !String(i.value).trim() || (i.type === "tel" && i.value.replace(/\D/g, "").length < 10));
  $("[data-err]", f).textContent = bad ? (bad.type === "tel" ? L("Please enter a 10-digit phone number.", "Escriba un teléfono de 10 dígitos.") : bad.type === "checkbox" ? L("Please check the box to continue.", "Marque la casilla para continuar.") : L("Please fill in the highlighted field.", "Complete el campo marcado.")) : "";
  if (bad) bad.focus();
  return !bad;
}
async function sendForm(f, kind, title, body, extra = {}) {
  if (!validate(f)) return;
  const btn = $("button[type=submit],button:not([type])", f); const was = btn.textContent; btn.disabled = true; btn.textContent = L("Sending…", "Enviando…");
  const res = await submit(kind, { ...readForm(f), ...extra });
  btn.disabled = false; btn.textContent = was;
  const ok = f.parentElement.querySelector(".ok"); ok.innerHTML = okHtml(res, title, body); f.style.display = "none"; ok.style.display = "block";
  if (res.ok) toast(L("Sent to the ABB agent on call ✓", "Enviado a la agente de guardia ✓"));
}

/* Court reminders */
function updatePreview() {
  const d = $("#r-date")?.value; const p = $("#remPreview"); if (!p) return;
  if (!d) { p.textContent = L("Pick a date to see your reminder schedule.", "Elija una fecha para ver sus recordatorios."); return; }
  const [y, m, dd] = d.split("-").map(Number); const base = new Date(y, m - 1, dd);
  const fmt = n => { const x = new Date(base); x.setDate(x.getDate() - n); return x.toLocaleDateString(LANG === "es" ? "es-US" : "en-US", { weekday: "short", month: "short", day: "numeric" }); };
  p.innerHTML = `<b>${L("You'll get texts on:", "Recibirá mensajes el:")}</b><br>${fmt(7)} · ${fmt(2)} · ${fmt(0)} ${L("(7:00 a.m.)", "(7:00 a.m.)")}`;
}
$("#r-date").addEventListener("change", updatePreview);
$("#f-remind").addEventListener("submit", e => { e.preventDefault(); sendForm(e.target, "Court reminder", L("Reminders are on", "Recordatorios activados"), L("We'll text you before every court date. Reply STOP anytime.", "Le escribiremos antes de cada cita. Responda STOP cuando quiera.")); });
$("#f-checkin").addEventListener("submit", e => { e.preventDefault(); sendForm(e.target, "Check-in", L("Check-in received", "Check-in recibido"), L("Thank you — you're checked in for this week. We'll reach out if anything is needed.", "Gracias — su check-in de esta semana está hecho.")); });
$("#f-tip").addEventListener("submit", e => { e.preventDefault(); sendForm(e.target, "Anonymous tip", L("Tip received", "Aviso recibido"), L("Thank you. Your tip goes only to ABB's recovery agent.", "Gracias. Su aviso va solo a la agente de recuperación de ABB.")); });

/* Start bail — 4 steps */
let step = 1;
const sf = $("#f-start");
function showStep() {
  $$(".stepf", sf).forEach(s => s.classList.toggle("on", +s.dataset.s === step));
  $$(".prog span", sf).forEach((s, i) => s.classList.toggle("on", i < step));
  $("#back").style.visibility = step === 1 ? "hidden" : "visible";
  $("#next").style.display = step === 4 ? "none" : ""; $("#send").style.display = step === 4 ? "" : "none";
  $("[data-err]", sf).textContent = "";
  if (step === 3) { const a = +(sf.bond_amount.value.replace(/\D/g, "")); const res = sf.tn_resident.value === "No"; $("#startEst").innerHTML = a ? `${L("Estimated premium", "Prima estimada")}: <b>${res ? L("up to ", "hasta ") + money(a * .15) : money(a * .1)}</b> ${res ? "(10–15%)" : "(10%)"}` : L("Don't know the amount? That's fine — we'll find it.", "¿No sabe el monto? No importa — lo averiguamos."); }
  if (step === 4) { const d = readForm(sf); const rows = [[L("In custody", "Detenido"), d.defendant], [L("Jail", "Cárcel"), d.jail], [L("Your name", "Su nombre"), d.name], [L("Phone", "Teléfono"), d.phone], [L("Bond", "Fianza"), d.bond_amount || L("Unknown", "Desconocido")], [L("Payment", "Pago"), d.plan]]; $("#review").innerHTML = rows.map(r => `<div><span>${esc(r[0])}</span><b>${esc(r[1] || "—")}</b></div>`).join(""); setTimeout(sizeSig, 30); }
}
$("#next").addEventListener("click", () => { if (validate(sf, $(`.stepf[data-s="${step}"]`, sf))) { step++; showStep(); sf.scrollIntoView({ block: "start" }); } });
$("#back").addEventListener("click", () => { step = Math.max(1, step - 1); showStep(); });
$("#f-start [name=bond_amount]").addEventListener("blur", e => { const n = +e.target.value.replace(/\D/g, ""); if (n) e.target.value = money(n); });
sf.addEventListener("submit", e => {
  e.preventDefault();
  if (!signed) { $("[data-err]", sf).textContent = L("Please add your signature.", "Agregue su firma."); return; }
  sendForm(sf, "Bail request", L("An agent has your request", "Una agente tiene su solicitud"), L("Keep your phone close — we'll call within minutes to confirm the bond and the exact cost.", "Tenga el teléfono cerca — le llamamos en minutos para confirmar la fianza y el costo exacto."), { signed_at: new Date().toLocaleString("en-US", { timeZone: "America/New_York" }) + " ET" });
});
showStep();
/* signature */
const cv = $("#sig"), cx = cv.getContext("2d"); let drawing = false, signed = false;
function sizeSig() { const r = cv.getBoundingClientRect(); if (!r.width) return; cv.width = r.width * devicePixelRatio; cv.height = r.height * devicePixelRatio; cx.scale(devicePixelRatio, devicePixelRatio); cx.lineWidth = 2.4; cx.lineCap = "round"; cx.strokeStyle = "#17140e"; signed = false; }
const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener("pointerdown", e => { drawing = true; cv.setPointerCapture(e.pointerId); cx.beginPath(); cx.moveTo(...pt(e)); });
cv.addEventListener("pointermove", e => { if (!drawing) return; cx.lineTo(...pt(e)); cx.stroke(); signed = true; });
cv.addEventListener("pointerup", () => drawing = false);
$("#sigClear").addEventListener("click", sizeSig);

/* Pay */
$("#f-lookup").addEventListener("submit", e => {
  e.preventDefault(); const f = e.target;
  if (f.bond.value.trim().toUpperCase() !== "AB-24117" || f.last.value.trim().toLowerCase() !== "carter") { toast(L("No bond found. Check the number or call us.", "No encontramos la fianza. Revise el número o llámenos.")); return; }
  f.style.display = "none"; const p = $("#payPlan"); p.style.display = "block";
  const sched = [["Nov 12", 500, "paid"], ["Dec 12", 200, "due"], ["Jan 12", 200, "up"], ["Feb 12", 200, "up"], ["Mar 12", 200, "up"], ["Apr 12", 200, "up"]];
  p.innerHTML = `<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><div class="sample">${L("Sample bond", "Fianza de ejemplo")}</div><h3>Marcus Carter · AB-24117</h3><div class="muted" style="font-size:14px">Sevier County · ${L("Bond", "Fianza")} $15,000 · ${L("Premium", "Prima")} $1,500</div></div><div style="text-align:right"><div class="muted" style="font-size:13px;font-weight:700">${L("Balance", "Saldo")}</div><div style="font:400 34px var(--serif)">$1,000</div></div></div>
  <table class="ledger"><tr><th>${L("Date", "Fecha")}</th><th>${L("Status", "Estado")}</th><th>${L("Amount", "Monto")}</th></tr>${sched.map(s => `<tr><td>${s[0]}</td><td><span class="pill ${s[2]}">${{ paid: L("Paid", "Pagado"), due: L("Due", "Pendiente"), up: L("Upcoming", "Próximo") }[s[2]]}</span></td><td>${money(s[1])}</td></tr>`).join("")}</table>
  <label>${L("Pay with", "Pagar con")}</label><div class="methods" id="methods"><button class="on">${L("Card", "Tarjeta")}</button><button>${L("Bank", "Banco")}</button><button>Cash App</button><button>Venmo</button></div>
  <label class="switch"><span><b>${L("Autopay", "Pago automático")}</b><br><span class="muted" style="font-size:14px">${L("Charge $200 on the 12th each month", "Cobrar $200 el día 12 de cada mes")}</span></span><input type="checkbox" id="autopay"></label>
  <button class="btn btn-gold" id="payBtn" style="width:100%">${L("Pay $200 now", "Pagar $200 ahora")}</button>
  <p class="sample" style="margin-top:10px">${L("Preview: in the live site this opens secure card checkout. Here, the payment request is logged for staff — no card is charged.", "Vista previa: en el sitio real se abre un pago seguro con tarjeta. Aquí solo se registra la solicitud — no se cobra.")}</p><div class="ok"></div>`;
  $("#methods").addEventListener("click", ev => { const b = ev.target.closest("button"); if (!b) return; $$("#methods button").forEach(x => x.classList.toggle("on", x === b)); });
  $("#payBtn").addEventListener("click", async ev => {
    const b = ev.target; b.disabled = true; b.textContent = L("Processing…", "Procesando…");
    const res = await submit("Payment", { bond: "AB-24117", name: "Marcus Carter (sample)", amount: "$200", method: $("#methods .on").textContent, autopay: $("#autopay").checked ? "On" : "Off" });
    b.style.display = "none"; const ok = $("#payPlan .ok"); ok.style.display = "block";
    ok.innerHTML = okHtml(res, L("Payment logged", "Pago registrado"), L("Your new balance will show $800 once the agent confirms. A receipt goes to your phone.", "Su saldo quedará en $800 cuando la agente confirme. Recibirá un recibo por mensaje."));
  });
});

/* ---------- Staff portal (TRACE BAIL) ---------- */
let staffOn = false, live = [], tab = "All", unsub = null, firstSnap = true;
const SAMPLE = [
  { kind: "Bail request", ref: "S-1041", at: Date.now() - 38 * 60e3, data: { name: "Tasha Reed", phone: "(865) 555-0142", defendant: "Jordan Reed", jail: "Sevier County", bond_amount: "$7,500", plan: "Down payment + plan" } },
  { kind: "Chat lead", ref: "S-1040", at: Date.now() - 95 * 60e3, data: { name: "Rosa Méndez", phone: "(423) 555-0177", inmate_name: "Luis Méndez", jail: "Hamblen County", language: "Español", notes: "Asked about payment plans" } },
  { kind: "Check-in", ref: "S-1039", at: Date.now() - 3.2 * 36e5, data: { name: "Marcus Carter", bond: "AB-24117", address: "Sevierville, TN", moved: "No" } },
  { kind: "Court reminder", ref: "S-1038", at: Date.now() - 5 * 36e5, data: { name: "Kayla Price", phone: "(423) 555-0109", county: "Greene", court_date: "2026-12-16" } }
];
const fmtAgo = t => { const m = Math.round((Date.now() - t) / 60e3); return m < 1 ? "just now" : m < 60 ? m + " min ago" : Math.round(m / 60) + " h ago"; };
function renderInbox() {
  const all = [...live.map(x => ({ ...x, live: true })), ...SAMPLE].sort((a, b) => b.at - a.at);
  const kinds = ["All", "Bail request", "Chat lead", "Check-in", "Court reminder", "Payment", "Anonymous tip"];
  $("#tabs").innerHTML = kinds.map(k => `<button class="${k === tab ? "on" : ""}" data-k="${k}">${k}${k === "All" ? "" : ` · ${all.filter(x => x.kind === k).length}`}</button>`).join("");
  const rows = all.filter(x => tab === "All" || x.kind === tab);
  $("#inbox").innerHTML = rows.length ? rows.map(x => { const d = x.data || {}; const who = d.name || d.about || "Anonymous"; const sub = [d.defendant || d.inmate_name, d.jail || d.county, d.phone, d.amount].filter(Boolean).join(" · "); return `<div class="lead-row" data-ref="${esc(x.ref)}"><div class="av">${esc(who.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase())}</div><div><b>${esc(who)}</b><small>${esc(x.kind)} · ${esc(sub || "—")} · ${fmtAgo(x.at)}</small><div class="detail">${esc(Object.entries(d).map(([k, v]) => k.replace(/_/g, " ") + ": " + v).join("\n"))}\nref: ${esc(x.ref)}</div></div><span class="typ ${x.live ? "live" : ""}">${x.live ? "LIVE" : "Sample"}</span></div>`; }).join("") : `<p class="muted">Nothing here yet.</p>`;
  const today = all.filter(x => Date.now() - x.at < 864e5).length;
  $("#kpis").innerHTML = [[today, "New in 24 h"], [37, "Active bonds · sample"], [6, "Court this week · sample"], ["$18.4k", "Collected Dec · sample"]].map(k => `<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join("");
  $("#inboxNote").textContent = live.length ? `${live.length} live request(s) from the website. Rows marked Sample are demo data.` : "Rows marked Sample are demo data. Submit any form on the site and it appears here instantly, marked LIVE.";
}
$("#tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; tab = b.dataset.k; renderInbox(); });
$("#inbox").addEventListener("click", e => { const r = e.target.closest(".lead-row"); if (!r) return; const d = $(".detail", r); d.style.display = d.style.display === "block" ? "none" : "block"; });
$("#cal").innerHTML = [["Mon 14", "J. Reed — Sevier Gen. Sessions", "9:00"], ["Tue 15", "L. Méndez — Hamblen Criminal", "1:30"], ["Wed 16", "K. Price — Greene Gen. Sessions", "9:00"], ["Fri 18", "M. Carter — Sevier Circuit", "10:00"]].map(c => `<div><span><b>${c[0]}</b> · ${c[1]}</span><span class="muted">${c[2]}</span></div>`).join("");
$("#f-login").addEventListener("submit", async e => {
  e.preventDefault();
  if ($("#pin").value !== "2468") { toast("Wrong PIN"); return; }
  $("#login").style.display = "none"; $("#dash").style.display = "block"; staffOn = true;
  const hr = +new Date().toLocaleString("en-US", { timeZone: "America/New_York", hour: "numeric", hour12: false });
  $("#greet").textContent = (hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening") + ", Lizbeth";
  renderInbox();
  const db = await getDb();
  if (!db) { $("#liveChip").innerHTML = "Offline preview — sign in to claude.ai to see live requests"; return; }
  if (unsub) return;
  try {
    unsub = db.collection("inbox").orderBy("at", "desc").limit(60).onSnapshot(snap => {
      const prev = new Set(live.map(x => x.ref));
      live = snap.docs.map(d => d.data());
      const fresh = live.filter(x => !prev.has(x.ref));
      renderInbox();
      if (!firstSnap && fresh.length) { const f = fresh[0]; toast(`New ${f.kind.toLowerCase()} — ${f.data?.name || f.data?.about || "website"}`); const r = $(`.lead-row[data-ref="${CSS.escape(f.ref)}"]`); r && r.classList.add("new"); }
      firstSnap = false;
    }, err => { console.warn(err); $("#liveChip").textContent = "Live feed needs owner access"; });
  } catch (err) { console.warn(err); }
});

/* ---------- AI assistant ---------- */
const SYS = `You are the 24/7 website assistant for ABB Bonding, a woman-owned bail bond company based in Sevierville, Tennessee.
FACTS (only use these; never invent others):
- Counties served: Sevier, Jefferson, Cocke, Greene, Grainger, Hancock, Hamblen, Hawkins (East Tennessee). Also arranges out-of-state bonds.
- Open 24 hours, 365 days. Se habla español. Lizbeth (owner), Rachell Norwood and Susan handle cases personally. Email: Lizbeth@Abbbonding.com.
- Phones (call or text): (865) 985-6758 main, (423) 379-0224, (423) 525-7470.
- Cost: Tennessee law (T.C.A. § 40-11-316) sets the premium at 10% of the bond for Tennessee residents; non-residents 10–15%. Small state-allowed fees may apply; ABB quotes the exact total before anything is signed. Premium generally isn't refunded once the person is released.
- Financing available: down payment + payment plan, autopay. Exact terms set by ABB.
- Jails: Sevier County Sheriff's Office (137 Commerce St, Sevierville); Jefferson County Detention Facility (765 Justice Center Dr, Dandridge); Cocke County Sheriff's Office (111 Court Ave, Newport); Greene County Detention Center (120 E Depot St, Greeneville); Grainger County Justice Center (270 Justice Center Dr, Rutledge); Hamblen County Justice Center (510 Allison St, Morristown); Hawkins County Detention Center (117 Justice Center Dr, Rogersville); Hancock County Jail (265 New Jail St, Sneedville).
- Website tools: Start bail online (#start), cost calculator (#cost), payments (#pay), weekly check-in (#checkin), court-date text reminders (#courts).
- Release time depends on the jail's processing; never promise a specific time.
STYLE: warm, calm, plain words, short (2–4 sentences). The person may be scared — acknowledge it briefly, then be useful. Reply in the visitor's language (Spanish if they write Spanish). No legal advice: for questions about charges or defenses, suggest speaking with an attorney. Never guess bond amounts.
GOAL: help, then offer to have an agent call. When the visitor gives their name and phone number (and ideally who is in custody and which jail), call the request_callback tool once, then confirm with the reference number and tell them an agent will call within minutes, and that calling (865) 985-6758 is fastest.`;
let history = [], sampleP = null, busy = false;
function getSample() { if (!sampleP) sampleP = (window.claude && claude.use) ? Promise.race([claude.use("sample").catch(() => null), new Promise(r => setTimeout(() => r(null), 6000))]) : Promise.resolve(null); return sampleP; }
function addMsg(cls, text) { const m = document.createElement("div"); m.className = "m " + cls; m.textContent = text; $("#msgs").appendChild(m); $("#msgs").scrollTop = 1e9; return m; }
function renderQuick() {
  const q = LANG === "es" ? ["¿Cuánto cuesta?", "¿Dónde está detenido?", "¿Cuánto tarda?", "Llámenme"] : ["How much will it cost?", "Which jail are they in?", "How long does release take?", "Hablo español", "Call me back"];
  $("#quick").innerHTML = q.map(x => `<button type="button">${esc(x)}</button>`).join("");
}
$("#quick").addEventListener("click", e => { const b = e.target.closest("button"); if (b) ask(b.textContent); });
function openChat() {
  $("#chat").classList.add("on"); $("#fab").style.display = "none"; document.body.classList.add("chat-on");
  if (!$("#msgs").children.length) addMsg("bot", L("Hi, I'm ABB Bonding's assistant. I'm sorry you're dealing with this — you're in the right place. Who's in custody, and do you know which county?", "Hola, soy la asistente de ABB Bonding. Siento que esté pasando por esto — está en el lugar correcto. ¿Quién está detenido y sabe en qué condado?"));
  setTimeout(() => $("#chatI").focus(), 100); getSample();
}
$("#chatX").addEventListener("click", () => { $("#chat").classList.remove("on"); $("#fab").style.display = ""; document.body.classList.remove("chat-on"); });
/* Trace ribbon: closable, stays closed for the visit */
const hideRibbon = () => { const r = $("#ribbon"); if (r) r.hidden = true; };
try { if (sessionStorage.getItem("abb-rx")) hideRibbon(); } catch (e) {}
$("#ribbon .rx")?.addEventListener("click", () => { hideRibbon(); try { sessionStorage.setItem("abb-rx", "1"); } catch (e) {} });
$("#chatF").addEventListener("submit", e => { e.preventDefault(); const v = $("#chatI").value.trim(); if (v) { $("#chatI").value = ""; ask(v); } });
async function ask(text) {
  if (busy) return; busy = true; $("#quick").innerHTML = "";
  addMsg("me", text); history.push({ role: "user", content: text });
  const bot = addMsg("bot", ""); bot.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
  let reply = "";
  const sample = await getSample();
  if (sample) {
    try {
      const msgs = history.map((m, i) => i === 0 ? { role: "user", content: SYS + "\n\n---\nVisitor: " + m.content } : m);
      const out = await sample(msgs, {
        cache: false,
        onText: ({ text }) => { if (text && !/^Thinking/.test(text)) { bot.textContent = text; $("#msgs").scrollTop = 1e9; } },
        tools: [{
          name: "request_callback",
          description: "Send the visitor's callback request to the ABB Bonding agent on call. Use once the visitor has given a name and a phone number.",
          inputSchema: { type: "object", properties: { name: { type: "string" }, phone: { type: "string" }, inmate_name: { type: "string" }, jail: { type: "string" }, bond_amount: { type: "string" }, language: { type: "string" }, notes: { type: "string" } }, required: ["name", "phone"] },
          execute: async input => { const r = await submit("Chat lead", input); if (r.ok) addMsg("sys", L("✓ Sent to the agent on call · ", "✓ Enviado a la agente · ") + r.ref); return r.ok ? { sent: true, reference: r.ref } : { sent: false, reason: "offline — ask them to call (865) 985-6758" }; }
        }]
      });
      reply = out.text;
    } catch (err) { console.warn("sample", err); reply = ""; }
  }
  let extra = null;
  if (!reply && CONFIG.CHAT_ENDPOINT) {
    try {
      const r = await fetch(CONFIG.CHAT_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ site: "abb-bonding", page: pageKey().replace(/[^\w-]/g, "").slice(0, 40), lang: LANG, messages: history.slice(-24).map(m => ({ role: m.role, text: String(m.content).slice(0, 2000) })) }) });
      if (r.ok) { extra = await r.json(); reply = extra.reply || ""; }
    } catch (e) {}
  }
  if (!reply) { extra = null; await new Promise(r => setTimeout(r, 700)); reply = await localBot(text); }
  bot.textContent = reply; history.push({ role: "assistant", content: reply }); busy = false;
  if (extra) { renderActs(extra.actions || [], extra.urgent); renderChips(extra.chips || []); }
  $("#msgs").scrollTop = 1e9;
}
/* The assistant's next steps, rendered as buttons under its reply */
const ACT = {
  call: () => ({ href: "tel:+18659856758", label: L("Call (865) 985-6758", "Llamar (865) 985-6758"), main: true }),
  callback: () => ({ cb: true, label: L("Have an agent call me", "Que una agente me llame") }),
  start: () => ({ href: "#start", label: L("Start bail online", "Iniciar fianza en línea") }),
  cost: () => ({ href: "#cost", label: L("Cost calculator", "Calculadora de costo") }),
  jails: () => ({ href: "#jails", label: L("Jails we serve", "Cárceles que atendemos") }),
  courts: () => ({ href: "#courts", label: L("Court-date reminders", "Recordatorios de corte") }),
  pay: () => ({ href: "#pay", label: L("Make a payment", "Hacer un pago") }),
  checkin: () => ({ href: "#checkin", label: L("Weekly check-in", "Check-in semanal") }),
  how: () => ({ href: "#how", label: L("How bail works", "Cómo funciona") }),
  faq: () => ({ href: "#faq", label: L("All questions", "Todas las preguntas") })
};
function renderActs(list, urgent) {
  const acts = [...new Set(urgent && !list.includes("call") ? ["call", ...list] : list)].filter(a => ACT[a]).slice(0, 3).map(a => ACT[a]());
  if (!acts.length) return;
  const box = document.createElement("div"); box.className = "acts";
  acts.forEach(a => {
    const el = document.createElement(a.cb ? "button" : "a"); el.textContent = a.label; if (a.main) el.className = "main";
    if (a.cb) { el.type = "button"; el.addEventListener("click", () => { box.remove(); callbackForm(); }); }
    else { el.href = a.href; if (a.href[0] === "#" && innerWidth < 700) el.addEventListener("click", () => $("#chatX").click()); }
    box.appendChild(el);
  });
  $("#msgs").appendChild(box);
}
function renderChips(chips) { $("#quick").innerHTML = chips.map(x => `<button type="button">${esc(x)}</button>`).join(""); }
/* Callback details go in a small form, never typed into the chat */
function callbackForm() {
  const f = document.createElement("form"); f.className = "cbf"; f.noValidate = true;
  f.innerHTML = `<input name="name" required autocomplete="name" placeholder="${L("Your name", "Su nombre")}" aria-label="${L("Your name", "Su nombre")}"><input name="phone" type="tel" required autocomplete="tel" placeholder="${L("Phone number", "Teléfono")}" aria-label="${L("Phone number", "Teléfono")}"><input name="inmate_name" placeholder="${L("Who is in custody? (optional)", "¿Quién está detenido? (opcional)")}" aria-label="${L("Who is in custody?", "¿Quién está detenido?")}"><p data-err role="alert"></p><button>${L("Call me back", "Llámenme")}</button>`;
  f.addEventListener("submit", async e => {
    e.preventDefault(); if (!validate(f)) return;
    const btn = $("button", f); btn.disabled = true; btn.textContent = L("Sending…", "Enviando…");
    const r = await submit("Callback", { ...readForm(f), notes: history.filter(h => h.role === "user").map(h => h.content).join(" | ").slice(0, 1500) });
    f.remove();
    addMsg(r.ok ? "sys" : "bot", r.ok ? L("✓ Sent to the agent on call · ", "✓ Enviado a la agente · ") + r.ref : L("I couldn't send that from here. Please call or text (865) 985-6758 — someone is answering right now.", "No pude enviarlo. Llame o escriba al (865) 985-6758 — están contestando ahora."));
  });
  $("#msgs").appendChild(f); $("#msgs").scrollTop = 1e9; setTimeout(() => $("input", f).focus(), 50);
}
/* Offline fallback: rule-based, same facts */
const lead = {};
async function localBot(t) {
  const s = t.toLowerCase(); const es = LANG === "es" || /[¿ñ]|hola|cu[aá]nto|fianza|c[aá]rcel|espa[ñn]ol|ll[aá]m/.test(s);
  const R = (en, sp) => es ? sp : en;
  const ph = t.match(/(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
  const nm = t.match(/(?:my name is|i'm|i am|me llamo|soy)\s+([a-záéíóúñ]+(?:\s[a-záéíóúñ]+)?)/i);
  if (nm) lead.name = nm[1].replace(/\b\w/g, c => c.toUpperCase());
  const jail = JAILS.find(j => s.includes(j.c.toLowerCase())); if (jail) lead.jail = jail.c + " County";
  if (ph) {
    lead.phone = ph[0]; const r = await submit("Chat lead", { name: lead.name || "Chat visitor", phone: lead.phone, jail: lead.jail || "", language: es ? "Español" : "English", notes: history.filter(h => h.role === "user").map(h => h.content).join(" | ").slice(0, 600) });
    if (r.ok) { addMsg("sys", "✓ " + r.ref); return R(`Got it — I've sent your number to the agent on call (reference ${r.ref}). Expect a call within minutes. If it's urgent, calling (865) 985-6758 is fastest.`, `Listo — envié su número a la agente de guardia (referencia ${r.ref}). Le llamarán en minutos. Si es urgente, llame al (865) 985-6758.`); }
    return R("I couldn't send that from here. Please call or text (865) 985-6758 — someone is answering right now.", "No pude enviarlo desde aquí. Llame o escriba al (865) 985-6758 — están contestando ahora.");
  }
  if (/espa[ñn]ol|spanish/.test(s)) return "¡Claro! Atendemos en español las 24 horas. ¿Quién está detenido y en qué condado? También puede llamar al (865) 985-6758.";
  if (/cost|much|price|fee|premium|cu[aá]nto|costo|precio/.test(s)) { const n = +(t.match(/\$?\s?([\d,]{3,})/)?.[1] || "").replace(/,/g, ""); return n ? R(`For a ${money(n)} bond, the premium is ${money(n * .1)} (10%, set by Tennessee law for residents; 10–15% if they live out of state). Financing is available. Want an agent to call you with the exact total?`, `Para una fianza de ${money(n)}, la prima es ${money(n * .1)} (10%, fijado por ley para residentes; 10–15% si vive fuera). Hay financiamiento. ¿Quiere que una agente le llame?`) : R("In Tennessee the premium is 10% of the bond for residents — a $5,000 bond costs $500. Out-of-state: 10–15%. We also offer financing. Do you know the bond amount?", "En Tennessee la prima es 10% para residentes — una fianza de $5,000 cuesta $500. Fuera del estado: 10–15%. Ofrecemos financiamiento. ¿Sabe el monto?"); }
  if (jail) return R(`${jail.n} — ${jail.a}. We post bonds there regularly. What's their full name, and what's the best number to reach you?`, `${jail.n} — ${jail.a}. Trabajamos allí seguido. ¿Cuál es su nombre completo y a qué número le llamamos?`);
  if (/jail|where|held|c[aá]rcel|d[oó]nde/.test(s)) return R("If you know the county, tell me and I'll give you the jail address. If not, an agent can look them up across all eight counties — share your name and number and we'll call you.", "Si sabe el condado, dígamelo y le doy la dirección. Si no, una agente lo busca en los ocho condados — deje su nombre y número.");
  if (/long|how soon|time|release|tarda|cu[aá]ndo/.test(s)) return R("Once we post the bond, the jail processes the release — timing depends on the jail and how busy booking is. We'll keep you updated the whole way.", "Después de pagar la fianza, la cárcel procesa la salida — depende de la cárcel. Le mantenemos informado.");
  if (/call|callback|ll[aá]m|phone|number/.test(s)) return R("Happy to. What's your name and the best phone number to reach you?", "Con gusto. ¿Su nombre y el mejor número para llamarle?");
  if (/pay|payment|plan|financ|pago/.test(s)) return R("Yes — financing is available: a down payment today and a plan for the rest, with autopay. Existing clients can pay at #pay on this site.", "Sí — hay financiamiento: un pago inicial y un plan, con pago automático. Clientes actuales pueden pagar en la sección Pagar.");
  if (/court|missed|corte|falt/.test(s)) return R("If a court date was missed, call us right now at (865) 985-6758 — acting fast is the best way to keep the bond in place. You can also sign up for text reminders on our Court dates page.", "Si faltó a la corte, llámenos ya al (865) 985-6758 — actuar rápido es lo mejor. También puede activar recordatorios en Fechas de corte.");
  if (/lawyer|attorney|charge|guilty|abogado/.test(s)) return R("I can't give legal advice — an attorney is the right person for questions about the charges. We can get them home while you sort that out.", "No puedo dar asesoría legal — un abogado es la persona indicada. Nosotras podemos sacarlo mientras tanto.");
  return R("I can help with cost, jails, payments and court dates — or have an agent call you. What's your name and number, and who's in custody?", "Puedo ayudar con costos, cárceles, pagos y fechas de corte — o pedir que una agente le llame. ¿Su nombre, número y quién está detenido?");
}

/* ---------- Init ---------- */
applyLang(); route();
}
