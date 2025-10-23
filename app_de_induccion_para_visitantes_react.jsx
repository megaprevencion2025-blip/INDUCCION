import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ClipboardList, FileDown, FileText, LogIn, LogOut, Play, RefreshCw, Save, Shield, User, Users } from "lucide-react";
import { jsPDF } from "jspdf";

// --- Utilidades simples ---
const fmt = (d) => new Date(d).toLocaleString();
const uid = () => Math.random().toString(36).slice(2, 10).toUpperCase();

function classNames(...xs){
  return xs.filter(Boolean).join(" ");
}

// --- Componentes UI básicos (estilo Tailwind, sin dependencias externas) ---
const Button = ({ as:Tag="button", className="", variant="primary", children, ...props }) => {
  const base = "inline-flex items-center gap-2 rounded-2xl px-4 py-2 font-medium shadow-sm transition active:scale-[.99]";
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700",
    secondary: "bg-slate-100 text-slate-900 hover:bg-slate-200",
    ghost: "bg-transparent hover:bg-slate-100 text-slate-700",
    success: "bg-emerald-600 text-white hover:bg-emerald-700",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
  };
  return <Tag className={classNames(base, variants[variant], className)} {...props}>{children}</Tag>
}

const Card = ({className="", children}) => (
  <div className={classNames("bg-white rounded-2xl shadow p-5 md:p-6", className)}>{children}</div>
);

const Label = ({htmlFor, children, className=""}) => (
  <label htmlFor={htmlFor} className={classNames("text-sm font-semibold text-slate-700", className)}>{children}</label>
);

const Input = ({className="", ...props}) => (
  <input className={classNames("w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500", className)} {...props} />
);

const TextArea = ({className="", ...props}) => (
  <textarea className={classNames("w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500", className)} {...props} />
);

const Checkbox = ({className="", label, ...props}) => (
  <label className={classNames("flex items-start gap-3 cursor-pointer select-none", className)}>
    <input type="checkbox" className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" {...props} />
    <span className="text-sm text-slate-700">{label}</span>
  </label>
);

const Radio = ({name, value, checked, onChange, label}) => (
  <label className="flex items-center gap-3 cursor-pointer select-none">
    <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="h-4 w-4 text-blue-600 focus:ring-blue-500" />
    <span className="text-sm text-slate-700">{label}</span>
  </label>
);

const Progress = ({value}) => (
  <div className="w-full h-2 bg-slate-200 rounded-full">
    <div className="h-2 bg-blue-600 rounded-full transition-all" style={{width: `${value}%`}} />
  </div>
)

// --- almacenamiento ---
const STORAGE_KEY = "induccion_visitantes_registros_v1";
const loadRegistros = () => {
  try{ return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }catch{ return []; }
}
const saveRegistros = (items) => localStorage.setItem(STORAGE_KEY, JSON.stringify(items));

// --- Contenido de seguridad (editable) ---
const REGLAS_BASE = [
  "Uso obligatorio de casco, chaleco y gafas de seguridad dentro de planta.",
  "Respetar la señalización y rutas peatonales.",
  "Prohibido usar el celular en áreas operativas.",
  "Informe cualquier condición insegura al anfitrión.",
  "En caso de emergencia, siga las rutas de evacuación al punto de encuentro.",
];

const QUIZ_BASE = [
  { q: "¿Qué EPP es obligatorio dentro de planta?", options: ["Solo casco", "Casco, chaleco y gafas", "Ninguno"], a: 1 },
  { q: "¿Qué hacer ante una emergencia?", options: ["Correr sin dirección", "Esperar instrucciones y seguir la ruta de evacuación", "Grabar con el celular"], a: 1 },
  { q: "¿Está permitido usar el celular en áreas operativas?", options: ["Sí", "No", "Solo para fotos"], a: 1 },
  { q: "Si ve una condición insegura, usted debe…", options: ["Ignorarla", "Informar al anfitrión", "Publicarla en redes"], a: 1 },
  { q: "Las rutas peatonales…", options: ["Son opcionales", "Deben respetarse siempre", "Solo para empleados"], a: 1 },
];

// --- Firma simple en Canvas ---
function SignaturePad({onChange}){
  const ref = useRef(null);
  const isDrawing = useRef(false);

  useEffect(()=>{
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const scale = Math.max(devicePixelRatio || 1, 1);
    canvas.width = canvas.offsetWidth * scale;
    canvas.height = canvas.offsetHeight * scale;
    ctx.scale(scale, scale);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#111827"; // slate-900
  }, []);

  const handleDown = (e) => { isDrawing.current = true; draw(e); };
  const handleUp = () => { isDrawing.current = false; if(onChange){ onChange(ref.current.toDataURL("image/png")); } };
  const handleMove = (e) => { if(!isDrawing.current) return; draw(e); };

  const draw = (e) => {
    const canvas = ref.current; const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    const x = (e.touches? e.touches[0].clientX : e.clientX) - rect.left;
    const y = (e.touches? e.touches[0].clientY : e.clientY) - rect.top;
    ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y);
  };

  const clear = () => {
    const canvas = ref.current; const ctx = canvas.getContext("2d");
    ctx.clearRect(0,0,canvas.width, canvas.height);
    if(onChange) onChange("");
  }

  return (
    <div>
      <div className="relative w-full h-40 rounded-xl border border-slate-300 bg-white overflow-hidden">
        <canvas
          ref={ref}
          onMouseDown={handleDown}
          onMouseUp={handleUp}
          onMouseMove={handleMove}
          onMouseLeave={handleUp}
          onTouchStart={handleDown}
          onTouchEnd={handleUp}
          onTouchMove={handleMove}
          className="w-full h-full"
        />
      </div>
      <div className="mt-2 text-right">
        <Button variant="secondary" onClick={clear}><RefreshCw className="h-4 w-4"/> Limpiar firma</Button>
      </div>
    </div>
  );
}

// --- PDF Certificado ---
function generarPDFCert({registro, firmaDataUrl, reglasAceptadas}){
  const doc = new jsPDF({unit:"pt", format:"a4"});
  const margin = 48;
  const line = (y) => doc.line(margin, y, 595 - margin, y);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("CERTIFICADO DE INDUCCIÓN A VISITANTES", 297.5, 80, {align: "center"});
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(`ID Certificado: ${registro.certId}`, margin, 120);
  doc.text(`Fecha/Hora: ${fmt(registro.fecha)}`, margin, 140);
  line(150);

  doc.setFont("helvetica", "bold");
  doc.text("Datos del Visitante", margin, 180);
  doc.setFont("helvetica", "normal");
  doc.text(`Nombre: ${registro.nombre}`, margin, 200);
  doc.text(`Documento: ${registro.documento}`, margin, 220);
  doc.text(`Empresa: ${registro.empresa}`, margin, 240);
  doc.text(`Anfitrión: ${registro.anfitrion}`, margin, 260);

  line(280);
  doc.setFont("helvetica", "bold");
  doc.text("Resultado Evaluación", margin, 310);
  doc.setFont("helvetica", "normal");
  doc.text(`Puntaje: ${registro.puntaje}/5  (${Math.round((registro.puntaje/5)*100)}%)`, margin, 330);
  doc.text(`Estado: ${registro.aprobado ? "APROBADO" : "NO APROBADO"}`, margin, 350);

  line(370);
  doc.setFont("helvetica", "bold");
  doc.text("Declaración y Reglas Aceptadas", margin, 400);
  doc.setFont("helvetica", "normal");
  const reglasTexto = reglasAceptadas.map((r,i)=>`• ${r}`).join("\n");
  doc.text(reglasTexto, margin, 420, {maxWidth: 595 - margin*2});

  // Firma
  if(firmaDataUrl){
    line(660);
    doc.text("Firma del Visitante:", margin, 690);
    doc.addImage(firmaDataUrl, "PNG", margin, 700, 250, 70);
  }

  const filename = `Certificado_${registro.nombre?.replace(/\s+/g,'_')}_${registro.certId}.pdf`;
  doc.save(filename);
}

// --- App principal ---
export default function App(){
  const [paso, setPaso] = useState(0); // 0 registro, 1 inducción, 2 quiz, 3 firma, 4 fin, 99 admin
  const [form, setForm] = useState({ nombre:"", documento:"", empresa:"", anfitrion:"", contacto:"", email:"", notas:"" });
  const [reglas, setReglas] = useState(REGLAS_BASE);
  const [aceptos, setAceptos] = useState(Array(REGLAS_BASE.length).fill(false));
  const [videoUrl, setVideoUrl] = useState("");
  const [quiz, setQuiz] = useState(QUIZ_BASE.map(()=>-1));
  const [firma, setFirma] = useState("");
  const [registros, setRegistros] = useState(loadRegistros());
  const [filtro, setFiltro] = useState("");

  useEffect(()=>{ saveRegistros(registros); }, [registros]);

  const progreso = useMemo(()=> Math.round(((paso+1) / 4) * 100), [paso]);

  const puedeContinuarRegistro = form.nombre && form.documento && form.empresa && form.anfitrion;
  const puedeContinuarInduccion = aceptos.every(Boolean);
  const puntaje = useMemo(()=> quiz.reduce((acc,sel,i)=> acc + (sel === QUIZ_BASE[i].a ? 1 : 0), 0), [quiz]);
  const aprobado = puntaje >= 4; // 80%

  const limpiarFlujo = () => {
    setPaso(0);
    setForm({ nombre:"", documento:"", empresa:"", anfitrion:"", contacto:"", email:"", notas:"" });
    setAceptos(Array(reglas.length).fill(false));
    setQuiz(QUIZ_BASE.map(()=>-1));
    setFirma("");
  }

  const finalizar = () => {
    const registro = {
      id: crypto?.randomUUID?.() || uid(),
      certId: uid(),
      ...form,
      fecha: new Date().toISOString(),
      puntaje,
      aprobado,
    };
    setRegistros([registro, ...registros]);
    generarPDFCert({registro, firmaDataUrl: firma, reglasAceptadas: reglas});
    setPaso(4);
  }

  const exportCSV = () => {
    const headers = ["Fecha","Nombre","Documento","Empresa","Anfitrion","Contacto","Email","Puntaje","Aprobado","CertID"];
    const rows = registros.map(r=>[
      fmt(r.fecha), r.nombre, r.documento, r.empresa, r.anfitrion, r.contacto||"", r.email||"", r.puntaje, r.aprobado?"SI":"NO", r.certId
    ]);
    const csv = [headers.join(","), ...rows.map(x=>x.map(v=>`"${String(v).replaceAll('"','""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], {type: "text/csv;charset=utf-8;"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `registros_induccion_${new Date().toISOString().slice(0,10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  const filtrados = useMemo(()=> registros.filter(r=>{
    const s = (f) => (f||"").toLowerCase();
    const t = s(filtro);
    return [r.nombre, r.documento, r.empresa, r.anfitrion, r.certId].some(v => s(v).includes(t));
  }), [registros, filtro]);

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-5xl px-4">
        {/* Encabezado */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="h-8 w-8 text-blue-600"/>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Inducción a Visitantes</h1>
              <p className="text-sm text-slate-600">Registro · Inducción · Evaluación · Firma · Certificado</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {paso !== 99 ? (
              <Button variant="ghost" onClick={()=>setPaso(99)}><Users className="h-4 w-4"/> Admin</Button>
            ) : (
              <Button variant="ghost" onClick={()=>setPaso(0)}><LogOut className="h-4 w-4"/> Salir de Admin</Button>
            )}
          </div>
        </div>

        {/* Progreso (ocultar en admin/fin) */}
        {paso >=0 && paso <=3 && (
          <Card className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-slate-700">Progreso</span>
              <span className="text-sm text-slate-500">{progreso}%</span>
            </div>
            <Progress value={progreso}/>
          </Card>
        )}

        {/* Paso 0: Registro */}
        {paso === 0 && (
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <LogIn className="h-5 w-5 text-blue-600"/>
              <h2 className="text-xl font-bold text-slate-900">Registro del visitante</h2>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nombre">Nombre y Apellido *</Label>
                <Input id="nombre" value={form.nombre} onChange={(e)=>setForm({...form, nombre:e.target.value})} placeholder="Ej: Ana Pérez"/>
              </div>
              <div>
                <Label htmlFor="documento">Documento *</Label>
                <Input id="documento" value={form.documento} onChange={(e)=>setForm({...form, documento:e.target.value})} placeholder="CC/Pasaporte"/>
              </div>
              <div>
                <Label htmlFor="empresa">Empresa *</Label>
                <Input id="empresa" value={form.empresa} onChange={(e)=>setForm({...form, empresa:e.target.value})} placeholder="Compañía visitante"/>
              </div>
              <div>
                <Label htmlFor="anfitrion">Anfitrión *</Label>
                <Input id="anfitrion" value={form.anfitrion} onChange={(e)=>setForm({...form, anfitrion:e.target.value})} placeholder="Persona que lo recibe"/>
              </div>
              <div>
                <Label htmlFor="contacto">Teléfono de Emergencia</Label>
                <Input id="contacto" value={form.contacto} onChange={(e)=>setForm({...form, contacto:e.target.value})} placeholder="Contacto de emergencia"/>
              </div>
              <div>
                <Label htmlFor="email">Correo</Label>
                <Input id="email" type="email" value={form.email} onChange={(e)=>setForm({...form, email:e.target.value})} placeholder="(Opcional)"/>
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="notas">Notas</Label>
                <TextArea id="notas" rows={3} value={form.notas} onChange={(e)=>setForm({...form, notas:e.target.value})} placeholder="Observaciones"/>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <Button disabled={!puedeContinuarRegistro} onClick={()=>setPaso(1)}>
                Continuar <ClipboardList className="h-4 w-4"/>
              </Button>
            </div>
          </Card>
        )}

        {/* Paso 1: Inducción */}
        {paso === 1 && (
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <Play className="h-5 w-5 text-blue-600"/>
              <h2 className="text-xl font-bold text-slate-900">Inducción de seguridad</h2>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-slate-800 mb-2">Reglas esenciales</h3>
                <ul className="space-y-3">
                  {reglas.map((regla, i)=> (
                    <li key={i} className="flex items-start gap-3">
                      <Checkbox label={regla} checked={aceptos[i]} onChange={(e)=>{
                        const next = [...aceptos]; next[i] = e.target.checked; setAceptos(next);
                      }}/>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 text-sm text-slate-500">Marque todas las casillas para confirmar la lectura y comprensión.</div>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 mb-2">Video / Presentación (opcional)</h3>
                <Input placeholder="Pega URL de YouTube o Vimeo" value={videoUrl} onChange={(e)=>setVideoUrl(e.target.value)} />
                <div className="mt-3 aspect-video w-full overflow-hidden rounded-xl border">
                  {videoUrl ? (
                    <iframe className="w-full h-full" src={videoUrl.replace("watch?v=","embed/")} title="Video Inducción" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                  ) : (
                    <div className="w-full h-full grid place-items-center text-slate-400 text-sm">Sin video</div>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-between">
              <Button variant="secondary" onClick={()=>setPaso(0)}>Atrás</Button>
              <Button disabled={!puedeContinuarInduccion} onClick={()=>setPaso(2)}>Ir a Evaluación</Button>
            </div>
          </Card>
        )}

        {/* Paso 2: Quiz */}
        {paso === 2 && (
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <FileText className="h-5 w-5 text-blue-600"/>
              <h2 className="text-xl font-bold text-slate-900">Evaluación de conocimiento</h2>
            </div>
            <div className="space-y-6">
              {QUIZ_BASE.map((item, idx)=> (
                <div key={idx} className="border rounded-xl p-4">
                  <div className="font-semibold text-slate-800 mb-3">{idx+1}. {item.q}</div>
                  <div className="grid md:grid-cols-3 gap-3">
                    {item.options.map((op, j)=> (
                      <Radio key={j} name={`q${idx}`} value={j} checked={quiz[idx]===j} onChange={()=>{
                        const next = [...quiz]; next[idx] = j; setQuiz(next);
                      }} label={op}/>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex items-center justify-between">
              <div className="text-sm text-slate-600">Puntaje: <span className="font-semibold">{puntaje}/5</span> {quiz.every(v=>v>-1) && (`· ${Math.round((puntaje/5)*100)}%`)}</div>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={()=>setPaso(1)}>Atrás</Button>
                <Button disabled={!quiz.every(v=>v>-1)} onClick={()=>setPaso(3)}>
                  Continuar a Firma <Check className="h-4 w-4"/>
                </Button>
              </div>
            </div>
            {!aprobado && quiz.every(v=>v>-1) && (
              <div className="mt-4 p-3 rounded-xl bg-amber-50 text-amber-800 text-sm">Para aprobar se requiere ≥ 80%. Puede regresar y repasar la inducción.</div>
            )}
          </Card>
        )}

        {/* Paso 3: Firma */}
        {paso === 3 && (
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <Check className="h-5 w-5 text-blue-600"/>
              <h2 className="text-xl font-bold text-slate-900">Declaración y firma</h2>
            </div>
            <div className="space-y-4">
              <Checkbox label="Declaro que he leído y entendido las reglas de seguridad y me comprometo a cumplirlas." checked={aceptos.every(Boolean)} onChange={()=>{}} />
              <Checkbox label="Autorizo el tratamiento de mis datos personales para fines de control de acceso e inducción." />
              <div>
                <Label>Firme en el recuadro</Label>
                <SignaturePad onChange={setFirma} />
                {!firma && <div className="text-xs text-slate-500 mt-1">La firma es requerida para emitir el certificado.</div>}
              </div>
            </div>
            <div className="mt-6 flex items-center justify-between">
              <Button variant="secondary" onClick={()=>setPaso(2)}>Atrás</Button>
              <Button variant={aprobado && firma ? "success" : "primary"} disabled={!aprobado || !firma} onClick={finalizar}>
                Generar Certificado
              </Button>
            </div>
          </Card>
        )}

        {/* Paso 4: Fin */}
        {paso === 4 && (
          <Card className="text-center py-16">
            <div className="mx-auto w-14 h-14 rounded-full bg-emerald-100 grid place-items-center mb-4">
              <Check className="h-7 w-7 text-emerald-700"/>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">¡Certificado generado!</h2>
            <p className="text-slate-600 max-w-xl mx-auto">Se descargó el PDF con su certificado de inducción. Entregue este comprobante en portería si se lo solicitan. ¡Gracias por su visita!</p>
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button onClick={limpiarFlujo}><LogIn className="h-4 w-4"/> Nuevo visitante</Button>
              <Button variant="secondary" onClick={()=>setPaso(99)}><Users className="h-4 w-4"/> Ir a Admin</Button>
            </div>
          </Card>
        )}

        {/* Admin */}
        {paso === 99 && (
          <div className="space-y-6">
            <Card>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600"/>
                  <h2 className="text-xl font-bold text-slate-900">Panel de Administración</h2>
                </div>
                <div className="flex items-center gap-2">
                  <Input placeholder="Buscar por nombre, doc, empresa…" value={filtro} onChange={(e)=>setFiltro(e.target.value)} className="w-72"/>
                  <Button variant="secondary" onClick={exportCSV}><FileDown className="h-4 w-4"/> Exportar CSV</Button>
                </div>
              </div>
            </Card>

            <Card>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-600">
                      <th className="py-2">Fecha</th>
                      <th className="py-2">Nombre</th>
                      <th className="py-2">Documento</th>
                      <th className="py-2">Empresa</th>
                      <th className="py-2">Anfitrión</th>
                      <th className="py-2">Puntaje</th>
                      <th className="py-2">Estado</th>
                      <th className="py-2">CertID</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.map((r)=> (
                      <tr key={r.id} className="border-t">
                        <td className="py-2 pr-4 whitespace-nowrap">{fmt(r.fecha)}</td>
                        <td className="py-2 pr-4">{r.nombre}</td>
                        <td className="py-2 pr-4">{r.documento}</td>
                        <td className="py-2 pr-4">{r.empresa}</td>
                        <td className="py-2 pr-4">{r.anfitrion}</td>
                        <td className="py-2 pr-4">{r.puntaje}/5</td>
                        <td className="py-2 pr-4"><span className={classNames("px-2 py-1 rounded-full text-xs", r.aprobado?"bg-emerald-100 text-emerald-700":"bg-rose-100 text-rose-700")}>{r.aprobado?"APROBADO":"NO"}</span></td>
                        <td className="py-2 pr-4 font-mono">{r.certId}</td>
                      </tr>
                    ))}
                    {filtrados.length===0 && (
                      <tr><td colSpan={8} className="text-center text-slate-500 py-6">Sin registros</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card>
              <h3 className="font-semibold text-slate-800 mb-2">Configuración de contenido</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Reglas de seguridad (una por línea)</Label>
                  <TextArea rows={6} value={reglas.join("\n")} onChange={(e)=>{
                    const arr = e.target.value.split(/\n+/).filter(Boolean);
                    setReglas(arr);
                    setAceptos(Array(arr.length).fill(false));
                  }}/>
                </div>
                <div>
                  <Label>URL de Video (YouTube/Vimeo)</Label>
                  <Input value={videoUrl} onChange={(e)=>setVideoUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..."/>
                  <p className="text-xs text-slate-500 mt-2">El visitante podrá reproducirlo en el paso de inducción.</p>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-slate-400 mt-10">© {new Date().getFullYear()} Inducción a Visitantes • Construido con React + Tailwind</div>
      </div>
    </div>
  );
}
