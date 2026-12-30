'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  MapPin,
  Calendar,
  Users,
  CheckCircle2,
  X,
  Phone,
  Camera,
  Waves,
  Mountain,
  Utensils,
  Compass,
  Sparkles,
  MessageCircle,
  ChevronRight,
  ChevronLeft,
  Coffee,
  Image as ImageIcon,
} from 'lucide-react';

interface Tarifa {
  etiqueta: string;
  personas: number;
  precio: number;
  incluye_desayuno: boolean;
}

interface Cabana {
  id: string;
  nombre: string;
  subtitulo?: string;
  numero?: number;
  descripcion: string;
  capacidad_max?: number;
  precio_noche: number;
  tarifas?: Tarifa[];
  galeria?: string[];
  activa?: boolean;
}

interface ReservaOcupada {
  id: string;
  cabana_id: string;
  fecha_entrada: string;
  fecha_salida: string;
  estado: string;
}

const WHATSAPP_PRINCIPAL = '573206618217';
const TELEFONO_1 = '320 661 8217';
const TELEFONO_2 = '310 383 1495';

export default function HomePage() {
  const [cabanas, setCabanas] = useState<Cabana[]>([]);
  const [reservas, setReservas] = useState<ReservaOcupada[]>([]);
  const [cargando, setCargando] = useState(true);

  const [cabanaSeleccionada, setCabanaSeleccionada] = useState<Cabana | null>(null);
  const [fotoActiva, setFotoActiva] = useState(0);
  const [tarifaIndex, setTarifaIndex] = useState(0);
  const [fechaEntrada, setFechaEntrada] = useState('');
  const [fechaSalida, setFechaSalida] = useState('');
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteTelefono, setClienteTelefono] = useState('');
  const [notas, setNotas] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorReserva, setErrorReserva] = useState('');
  const [reservaExitosa, setReservaExitosa] = useState<{
    cabana: string;
    tarifa: Tarifa;
    entrada: string;
    salida: string;
    noches: number;
    total: number;
    nombre: string;
    telefono: string;
    whatsappUrl: string;
  } | null>(null);

  useEffect(() => {
    cargarDatos();
  }, []);

  async function cargarDatos() {
    setCargando(true);
    const { data: cabanasData } = await supabase
      .from('cabanas')
      .select('*')
      .eq('activa', true)
      .order('numero', { ascending: true });

    const { data: reservasData } = await supabase
      .from('reservas')
      .select('id, cabana_id, fecha_entrada, fecha_salida, estado')
      .neq('estado', 'cancelada');

    if (cabanasData) setCabanas(cabanasData as Cabana[]);
    if (reservasData) setReservas(reservasData as ReservaOcupada[]);
    setCargando(false);
  }

  function obtenerTarifas(c: Cabana): Tarifa[] {
    if (Array.isArray(c.tarifas) && c.tarifas.length > 0) return c.tarifas;
    return [
      {
        etiqueta: `Tarifa base (${c.capacidad_max || 2} personas)`,
        personas: c.capacidad_max || 2,
        precio: Number(c.precio_noche) || 0,
        incluye_desayuno: false,
      },
    ];
  }

  function abrirModalCabana(c: Cabana) {
    setCabanaSeleccionada(c);
    setFotoActiva(0);
    setTarifaIndex(0);
    setFechaEntrada('');
    setFechaSalida('');
    setClienteNombre('');
    setClienteTelefono('');
    setNotas('');
    setErrorReserva('');
    setReservaExitosa(null);
  }

  function cerrarModal() {
    setCabanaSeleccionada(null);
    setReservaExitosa(null);
    setErrorReserva('');
  }

  function calcularNoches(entrada: string, salida: string) {
    if (!entrada || !salida) return 0;
    const d1 = new Date(`${entrada}T00:00:00`);
    const d2 = new Date(`${salida}T00:00:00`);
    const diff = (d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24);
    return diff > 0 ? Math.round(diff) : 0;
  }

  function fechasSeCruzan(cabanaId: string, entrada: string, salida: string) {
    return reservas.some(
      (r) =>
        r.cabana_id === cabanaId &&
        entrada < r.fecha_salida &&
        salida > r.fecha_entrada
    );
  }

  const reservasCabanaActual = cabanaSeleccionada
    ? reservas.filter((r) => r.cabana_id === cabanaSeleccionada.id)
    : [];

  const tarifasActuales = cabanaSeleccionada ? obtenerTarifas(cabanaSeleccionada) : [];
  const tarifaSeleccionada = tarifasActuales[tarifaIndex] || tarifasActuales[0];
  const noches = calcularNoches(fechaEntrada, fechaSalida);
  const totalPagar = tarifaSeleccionada && noches > 0 ? tarifaSeleccionada.precio * noches : 0;

  async function manejarReserva(e: React.FormEvent) {
    e.preventDefault();
    if (!cabanaSeleccionada || !tarifaSeleccionada) return;

    setErrorReserva('');
    if (noches <= 0) {
      setErrorReserva('La fecha de salida debe ser posterior a la fecha de entrada.');
      return;
    }

    if (fechasSeCruzan(cabanaSeleccionada.id, fechaEntrada, fechaSalida)) {
      setErrorReserva(
        'Esas fechas ya están apartadas para esta cabaña. Por favor elige otro rango.'
      );
      return;
    }

    setEnviando(true);
    const notaCompleta = [
      `Plan: ${tarifaSeleccionada.etiqueta}`,
      notas.trim() ? `Notas: ${notas.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const { error } = await supabase.from('reservas').insert({
      cabana_id: cabanaSeleccionada.id,
      cliente_nombre: clienteNombre.trim(),
      cliente_telefono: clienteTelefono.trim(),
      num_personas: tarifaSeleccionada.personas,
      fecha_entrada: fechaEntrada,
      fecha_salida: fechaSalida,
      total_pagar: totalPagar,
      notas: notaCompleta,
      estado: 'pendiente',
    });

    setEnviando(false);

    if (error) {
      setErrorReserva('No pudimos guardar tu solicitud. Intenta de nuevo en unos segundos.');
      return;
    }

    const textoDesayuno = tarifaSeleccionada.incluye_desayuno
      ? 'Sí incluye desayuno'
      : 'No incluye desayuno';

    const mensaje = `Hola Arcoiris del Lago, deseo confirmar mi reserva:
• Cabaña: ${cabanaSeleccionada.numero ? `N°${cabanaSeleccionada.numero} - ` : ''}${cabanaSeleccionada.nombre}
• Tarifa / Ocupación: ${tarifaSeleccionada.etiqueta} (${textoDesayuno})
• Fechas: ${fechaEntrada} al ${fechaSalida} (${noches} ${noches === 1 ? 'noche' : 'noches'})
• Total estimado: $${totalPagar.toLocaleString('es-CO')}
• Nombre: ${clienteNombre.trim()}
• Teléfono: ${clienteTelefono.trim()}${notas.trim() ? `\n• Notas: ${notas.trim()}` : ''}

Quedo atento(a) para confirmar el abono. ¡Gracias!`;

    const whatsappUrl = `https://wa.me/${WHATSAPP_PRINCIPAL}?text=${encodeURIComponent(mensaje)}`;

    setReservaExitosa({
      cabana: cabanaSeleccionada.nombre,
      tarifa: tarifaSeleccionada,
      entrada: fechaEntrada,
      salida: fechaSalida,
      noches,
      total: totalPagar,
      nombre: clienteNombre.trim(),
      telefono: clienteTelefono.trim(),
      whatsappUrl,
    });

    cargarDatos();
  }

  return (
    <div className="min-h-screen bg-[#F0F8FF] text-slate-900">
      {/* Navegación */}
      <header className="sticky top-0 z-40 bg-[#F0F8FF]/90 backdrop-blur-md border-b border-sky-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
          <a href="#inicio" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-sky-800 text-white flex items-center justify-center font-serif text-xl font-bold shadow-sm">
              A
            </div>
            <div>
              <p className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-sky-950 leading-none">
                Arcoíris del Lago
              </p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-sky-700 mt-0.5">
                La Cocha · Desde 2008
              </p>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-700">
            <a href="#historia" className="hover:text-sky-700 transition">
              Nuestra Historia
            </a>
            <a href="#cabanas" className="hover:text-sky-700 transition">
              Cabañas
            </a>
            <a href="#actividades" className="hover:text-sky-700 transition">
              Actividades & Pasadía
            </a>
            <a href="#restaurante" className="hover:text-sky-700 transition">
              Restaurante
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/admin?logout=1"
              className="hidden sm:inline-block text-xs font-semibold text-sky-900 hover:text-sky-700 px-3 py-2 rounded-full border border-sky-300/80 transition"
            >
              Admin
            </Link>
            <a
              href="#cabanas"
              className="text-xs sm:text-sm font-semibold bg-sky-600 hover:bg-sky-500 text-white px-4 py-2.5 rounded-full shadow-sm transition"
            >
              Reservar
            </a>
          </div>
        </div>
      </header>

      {/* Hero Editorial de Bienvenida */}
      <section
        id="inicio"
        className="relative overflow-hidden bg-gradient-to-br from-sky-950 via-sky-900 to-sky-700 text-white"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(56,189,248,0.35),_transparent_45%),radial-gradient(circle_at_bottom_left,_rgba(125,211,252,0.22),_transparent_50%)]" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-28 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-sky-300/30 text-sky-100 text-xs font-medium tracking-wide">
              <MapPin className="w-3.5 h-3.5 text-sky-300" />
              Vereda Santa Clara, Corregimiento El Encano, Nariño
            </div>

            <h1 className="font-serif text-4xl sm:text-6xl font-semibold leading-[1.08] tracking-tight text-white">
              Un refugio familiar frente a la Laguna de La Cocha
            </h1>

            <p className="text-base sm:text-lg text-sky-50/90 leading-relaxed max-w-2xl">
              Arcoíris del Lago nace como un emprendimiento familiar. Desde el año 2008,
              trabajamos con amor y dedicación para ofrecer lo mejor a cada uno de nuestros
              visitantes: descanso en nuestras cabañas, oferta gastronómica en el restaurante
              interno, paseos en kayak y una vista majestuosa a la laguna.
            </p>

            <p className="font-serif italic text-xl text-sky-200">
              ¡Gracias por ser parte de este sueño!
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#cabanas"
                className="inline-flex items-center gap-2 bg-sky-400 hover:bg-sky-300 text-sky-950 font-semibold px-6 py-3.5 rounded-full transition shadow-lg shadow-sky-950/30"
              >
                Explorar las 7 cabañas
                <ChevronRight className="w-4 h-4" />
              </a>
              <a
                href="#actividades"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold px-6 py-3.5 rounded-full border border-sky-200/30 transition"
              >
                Ver Plan Pasadía
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white/10 border border-sky-200/25 rounded-3xl p-6 sm:p-8 backdrop-blur-sm space-y-5">
              <p className="font-serif text-2xl font-semibold text-white">
                Todo lo que te espera
              </p>
              <ul className="space-y-4 text-sm text-sky-50/90">
                <li className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">7 cabañas únicas</strong> para parejas,
                    familias y grupos de hasta 10 personas.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Waves className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Aventura en la laguna:</strong> kayak,
                    recorridos en lancha, senderismo a cascada y pesca.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Utensils className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Restaurante Arcoíris:</strong> trucha
                    arcoíris, hervido de uchuva y dulce de chilacuan.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Atención directa:</strong> {TELEFONO_1} ·{' '}
                    {TELEFONO_2}
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Historia breve */}
      <section id="historia" className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <p className="text-xs uppercase tracking-[0.22em] text-sky-600 font-semibold">
          Catálogo 2026
        </p>
        <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-sky-950">
          Hospitalidad cálida en el corazón de El Encano
        </h2>
        <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
          Ya sea que busques una escapada romántica con jacuzzi frente al agua, una noche junto
          a la chimenea con tu familia o un día completo de naturaleza y gastronomía típica,
          en Arcoíris del Lago te recibimos como en casa.
        </p>
      </section>

      {/* Cabañas */}
      <section id="cabanas" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 pb-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 border-b border-sky-200 pb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-sky-600 font-semibold mb-1">
              Alojamiento
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-sky-950">
              Nuestras Cabañas
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-md">
            Selecciona tu cabaña para ver las tarifas por pareja o grupo, revisar fechas
            disponibles y apartar directamente por WhatsApp.
          </p>
        </div>

        {cargando ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 rounded-3xl bg-sky-100/70 animate-pulse border border-sky-200"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {cabanas.map((c) => {
              const tarifas = obtenerTarifas(c);
              const precioDesde = Math.min(...tarifas.map((t) => t.precio));
              const portada = c.galeria?.[0];

              return (
                <article
                  key={c.id}
                  className="bg-white rounded-3xl border border-sky-100 overflow-hidden shadow-sm hover:shadow-xl hover:shadow-sky-900/10 hover:-translate-y-0.5 transition duration-300 flex flex-col"
                >
                  <div className="relative h-56 bg-gradient-to-br from-sky-800 to-cyan-700 overflow-hidden">
                    {portada ? (
                      <img
                        src={portada}
                        alt={c.nombre}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-sky-950/70 via-transparent to-sky-950/15" />
                    <div className="absolute top-4 left-4 bg-white/95 text-sky-950 text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                      {c.numero ? `Cabaña N°${c.numero}` : 'Cabaña'}
                    </div>
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-sky-200">
                          Desde / noche
                        </p>
                        <p className="font-serif text-2xl font-bold leading-none">
                          ${precioDesde.toLocaleString('es-CO')}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs bg-sky-950/55 backdrop-blur-xs px-2.5 py-1 rounded-full">
                        <Users className="w-3.5 h-3.5" />
                        Hasta {c.capacidad_max || 2}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="font-serif text-2xl font-bold text-sky-950">
                      {c.nombre}
                    </h3>
                    {c.subtitulo && (
                      <p className="text-xs font-medium text-sky-700 mt-1">
                        {c.subtitulo}
                      </p>
                    )}
                    <p className="text-sm text-slate-600 mt-3 leading-relaxed line-clamp-3 flex-1">
                      {c.descripcion}
                    </p>

                    <div className="mt-5 pt-4 border-t border-sky-100 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500">
                        {tarifas.length === 1
                          ? 'Tarifa pareja · Desayuno incl.'
                          : `${tarifas.length} opciones de tarifa`}
                      </span>
                      <button
                        onClick={() => abrirModalCabana(c)}
                        className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold px-4 py-2.5 rounded-full transition cursor-pointer"
                      >
                        Ver fechas y reservar
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Actividades & Plan Pasadía */}
      <section
        id="actividades"
        className="bg-[#E0F2FE]/70 border-y border-sky-200/80 py-20"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs uppercase tracking-[0.22em] text-sky-700 font-semibold">
              Experiencias
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-sky-950 leading-tight">
              Actividades en la Laguna
            </h2>
            <p className="text-slate-700 leading-relaxed">
              En Arcoíris del Lago cada momento es una experiencia inolvidable. La naturaleza
              será tu mejor compañera para relajarte, explorar y conectar.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="bg-white rounded-2xl p-4 border border-sky-100 flex items-center gap-3 shadow-xs">
                <Waves className="w-6 h-6 text-sky-600 shrink-0" />
                <span className="text-sm font-medium text-slate-800">
                  Remar en kayak y nadar
                </span>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-sky-100 flex items-center gap-3 shadow-xs">
                <Compass className="w-6 h-6 text-sky-600 shrink-0" />
                <span className="text-sm font-medium text-slate-800">
                  Recorrido en lancha
                </span>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-sky-100 flex items-center gap-3 shadow-xs">
                <Mountain className="w-6 h-6 text-sky-600 shrink-0" />
                <span className="text-sm font-medium text-slate-800">
                  Senderismo a cascada
                </span>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-sky-100 flex items-center gap-3 shadow-xs">
                <Sparkles className="w-6 h-6 text-sky-600 shrink-0" />
                <span className="text-sm font-medium text-slate-800">
                  Jornada de pesca
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-gradient-to-br from-sky-950 to-sky-800 text-white rounded-3xl p-8 sm:p-10 shadow-xl space-y-6">
              <div>
                <span className="inline-block text-xs font-semibold uppercase tracking-widest text-sky-300 mb-2">
                  Plan especial
                </span>
                <h3 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
                  Plan Pasadía
                </h3>
                <p className="text-sm text-sky-100/85 mt-2">
                  Conéctate con la naturaleza, la cultura y el encanto de La Cocha por un día.
                </p>
              </div>

              <ul className="space-y-2.5 text-sm text-sky-50">
                {[
                  'Desayuno típico',
                  'Caminata ecológica a la cascada Quilinzayaco',
                  'Visita a la reserva local',
                  'Refrigerio',
                  'Almuerzo',
                  'Recorrido en lancha por la laguna',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-sky-300 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="grid sm:grid-cols-2 gap-3 pt-2">
                <div className="bg-white/10 rounded-2xl p-4 border border-sky-300/25">
                  <p className="text-xs text-sky-200">Desde 4 personas</p>
                  <p className="font-serif text-3xl font-bold text-white mt-0.5">
                    $85.000
                  </p>
                  <p className="text-xs text-sky-100/80">por persona</p>
                </div>
                <div className="bg-white/10 rounded-2xl p-4 border border-sky-300/25">
                  <p className="text-xs text-sky-200">Si son 3 personas</p>
                  <p className="font-serif text-3xl font-bold text-white mt-0.5">
                    $120.000
                  </p>
                  <p className="text-xs text-sky-100/80">por persona</p>
                </div>
              </div>

              <a
                href={`https://wa.me/${WHATSAPP_PRINCIPAL}?text=${encodeURIComponent(
                  'Hola Arcoiris del Lago, quiero información y disponibilidad para el Plan Pasadía.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-sky-400 hover:bg-sky-300 text-sky-950 font-semibold py-3.5 rounded-full transition"
              >
                <MessageCircle className="w-4 h-4" />
                Consultar Plan Pasadía por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Restaurante Arcoíris */}
      <section id="restaurante" className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <div className="bg-white rounded-3xl border border-sky-100 p-8 sm:p-12 shadow-sm grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-sky-600">
              <Utensils className="w-4 h-4" />
              Restaurante Arcoíris
            </div>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-sky-950">
              Sabores auténticos de El Encano y Nariño
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Nuestro plato estrella es la <strong className="text-slate-900">trucha arcoíris</strong>,
              preparada al ajillo, frita o acompañada de camarones.
            </p>
            <p className="text-slate-600 leading-relaxed">
              También ofrecemos bebidas tradicionales como el{' '}
              <strong className="text-slate-900">hervido</strong> (especial de uchuva, además de
              mora y maracuyá) y dulces artesanales como el tradicional{' '}
              <strong className="text-slate-900">dulce de chilacuan</strong>.
            </p>
          </div>

          <div className="lg:col-span-5 bg-[#F0F8FF] rounded-2xl p-6 border border-sky-200 text-center space-y-4">
            <p className="font-serif text-2xl font-semibold text-sky-950">
              Nuestro Menú
            </p>
            <div className="mx-auto w-40 h-40 rounded-2xl bg-white border border-sky-200 flex items-center justify-center p-2">
  <img
    src="/catalogo/qr-menu.png"
    alt="QR Menú Restaurante Arcoíris"
    className="w-full h-full object-contain"
  />
</div>
            <a
              href={`https://wa.me/${WHATSAPP_PRINCIPAL}?text=${encodeURIComponent(
                'Hola Arcoiris del Lago, me gustaría ver el menú del Restaurante.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:underline"
            >
              Pedir carta por WhatsApp
              <ChevronRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-sky-950 text-sky-100 py-14 border-t border-sky-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid md:grid-cols-3 gap-10">
          <div className="space-y-3">
            <p className="font-serif text-3xl font-bold text-white">Arcoíris del Lago</p>
            <p className="text-sm text-sky-200/85">
              Vereda Santa Clara, corregimiento El Encano, Nariño.
              <br />
              Laguna de La Cocha · Desde 2008.
            </p>
            <p className="font-serif italic text-sky-300 text-lg">
              ¡Haz parte de este sueño!
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-300">
              Contáctanos
            </p>
            <div className="space-y-2 text-sm">
              <a
                href={`https://wa.me/573103831495`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-white transition"
              >
                <Phone className="w-4 h-4 text-sky-300" />
                {TELEFONO_2}
              </a>
              <a
                href={`https://wa.me/${WHATSAPP_PRINCIPAL}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-white transition"
              >
                <Phone className="w-4 h-4 text-sky-300" />
                {TELEFONO_1}
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-300">
              Nuestras Redes
            </p>
            <div className="space-y-2 text-sm">
              <p className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-sky-300" />
                @alojamiento_arcoris_del_lago
              </p>
              <p className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-sky-300" />
                @arcorisdellago_oficial
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Modal de Reserva y Galería */}
      {cabanaSeleccionada && (
        <div className="fixed inset-0 z-50 bg-sky-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#F0F8FF] rounded-3xl max-w-2xl w-full shadow-2xl border border-sky-200 overflow-hidden my-8">
            {/* Cabecera del modal */}
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-sky-950 to-sky-800 text-white">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-sky-300">
                  {cabanaSeleccionada.numero
                    ? `Cabaña N°${cabanaSeleccionada.numero}`
                    : 'Reserva'}
                </p>
                <h3 className="font-serif text-2xl font-bold">
                  {cabanaSeleccionada.nombre}
                </h3>
              </div>
              <button
                onClick={cerrarModal}
                className="p-2 rounded-full hover:bg-white/15 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reservaExitosa ? (
              <div className="p-8 text-center space-y-5">
                <div className="mx-auto w-14 h-14 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="font-serif text-3xl font-bold text-sky-950">
                  ¡Fechas apartadas!
                </h4>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Tu solicitud para <strong>{reservaExitosa.cabana}</strong> fue registrada.
                  Ahora envía la confirmación por WhatsApp para finalizar tu reserva.
                </p>
                <div className="bg-white rounded-2xl border border-sky-200 p-4 text-left text-sm space-y-1.5 max-w-md mx-auto">
                  <p>
                    <span className="text-slate-500">Plan:</span>{' '}
                    <strong>{reservaExitosa.tarifa.etiqueta}</strong>
                  </p>
                  <p>
                    <span className="text-slate-500">Fechas:</span>{' '}
                    <strong>
                      {reservaExitosa.entrada} → {reservaExitosa.salida}
                    </strong>{' '}
                    ({reservaExitosa.noches}{' '}
                    {reservaExitosa.noches === 1 ? 'noche' : 'noches'})
                  </p>
                  <p>
                    <span className="text-slate-500">Total estimado:</span>{' '}
                    <strong className="text-sky-900">
                      ${reservaExitosa.total.toLocaleString('es-CO')}
                    </strong>
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                  <a
                    href={reservaExitosa.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold px-6 py-3 rounded-full transition"
                  >
                    <MessageCircle className="w-5 h-5" />
                    Enviar confirmación por WhatsApp
                  </a>
                  <button
                    onClick={cerrarModal}
                    className="px-6 py-3 rounded-full border border-sky-300 text-sky-900 font-semibold hover:bg-sky-100 transition cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
                {/* Galería simple */}
                {cabanaSeleccionada.galeria && cabanaSeleccionada.galeria.length > 0 && (
                  <div className="relative h-48 rounded-2xl overflow-hidden bg-sky-100 flex items-center justify-center">
                    <img
                      src={cabanaSeleccionada.galeria[fotoActiva]}
                      alt={`${cabanaSeleccionada.nombre} foto ${fotoActiva + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                    <div className="absolute inset-0 -z-10 flex items-center justify-center text-sky-700 text-xs gap-2">
                      <ImageIcon className="w-4 h-4" />
                      Agrega las fotos en public/catalogo/
                    </div>

                    {cabanaSeleccionada.galeria.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setFotoActiva(
                              (prev) =>
                                (prev - 1 + cabanaSeleccionada.galeria!.length) %
                                cabanaSeleccionada.galeria!.length
                            )
                          }
                          className="absolute left-3 top-1/2 -translate-y-1/2 bg-sky-950/55 hover:bg-sky-950/75 text-white p-1.5 rounded-full cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFotoActiva(
                              (prev) => (prev + 1) % cabanaSeleccionada.galeria!.length
                            )
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 bg-sky-950/55 hover:bg-sky-950/75 text-white p-1.5 rounded-full cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                )}

                {/* Fechas ya reservadas */}
                {reservasCabanaActual.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs text-amber-900">
                    <p className="font-semibold mb-1">Fechas ya reservadas:</p>
                    <div className="flex flex-wrap gap-2">
                      {reservasCabanaActual.map((r) => (
                        <span
                          key={r.id}
                          className="bg-amber-100 px-2.5 py-1 rounded-full font-medium"
                        >
                          {r.fecha_entrada} → {r.fecha_salida}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <form onSubmit={manejarReserva} className="space-y-4">
                  {/* Selector de tarifa / ocupación */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-sky-900 mb-1.5">
                      Elige ocupación y tarifa (por noche)
                    </label>
                    <select
                      value={tarifaIndex}
                      onChange={(e) => setTarifaIndex(Number(e.target.value))}
                      className="w-full bg-white border border-sky-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      {tarifasActuales.map((t, i) => (
                        <option key={t.etiqueta} value={i}>
                          {t.etiqueta} — ${t.precio.toLocaleString('es-CO')}
                        </option>
                      ))}
                    </select>
                    {tarifaSeleccionada && (
                      <p className="text-xs text-sky-800 mt-1.5 flex items-center gap-1.5">
                        <Coffee className="w-3.5 h-3.5" />
                        {tarifaSeleccionada.incluye_desayuno
                          ? 'Esta tarifa incluye desayuno.'
                          : 'Esta tarifa no incluye desayuno.'}
                      </p>
                    )}
                  </div>

                  {/* Fechas */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Fecha de entrada
                      </label>
                      <input
                        type="date"
                        required
                        value={fechaEntrada}
                        onChange={(e) => setFechaEntrada(e.target.value)}
                        className="w-full bg-white border border-sky-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Fecha de salida
                      </label>
                      <input
                        type="date"
                        required
                        value={fechaSalida}
                        onChange={(e) => setFechaSalida(e.target.value)}
                        className="w-full bg-white border border-sky-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  </div>

                  {/* Datos del cliente */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Tu nombre completo
                      </label>
                      <input
                        type="text"
                        required
                        value={clienteNombre}
                        onChange={(e) => setClienteNombre(e.target.value)}
                        placeholder="Ej: Laura Gómez"
                        className="w-full bg-white border border-sky-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Teléfono / WhatsApp
                      </label>
                      <input
                        type="tel"
                        required
                        value={clienteTelefono}
                        onChange={(e) => setClienteTelefono(e.target.value)}
                        placeholder="Ej: 3201234567"
                        className="w-full bg-white border border-sky-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Notas adicionales (opcional)
                    </label>
                    <input
                      type="text"
                      value={notas}
                      onChange={(e) => setNotas(e.target.value)}
                      placeholder="Ej: Celebración especial, hora de llegada..."
                      className="w-full bg-white border border-sky-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  {/* Resumen de total */}
                  <div className="bg-sky-100/80 border border-sky-200 rounded-2xl p-4 flex items-center justify-between">
                    <div className="text-sm text-sky-950">
                      <span className="flex items-center gap-1.5 font-semibold">
                        <Calendar className="w-4 h-4 text-sky-600" />
                        {noches > 0
                          ? `${noches} ${noches === 1 ? 'noche' : 'noches'}`
                          : 'Selecciona las fechas'}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-sky-800">Total estimado</p>
                      <p className="font-serif text-2xl font-bold text-sky-950">
                        ${totalPagar.toLocaleString('es-CO')}
                      </p>
                    </div>
                  </div>

                  {errorReserva && (
                    <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">
                      {errorReserva}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={enviando}
                    className="w-full bg-sky-600 hover:bg-sky-500 disabled:bg-slate-400 text-white font-semibold py-3.5 rounded-full transition shadow-sm cursor-pointer"
                  >
                    {enviando
                      ? 'Guardando solicitud...'
                      : 'Apartar fechas y continuar a WhatsApp'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}