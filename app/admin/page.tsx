'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  CheckCircle2,
  XCircle,
  Trash2,
  Lock,
  LogOut,
  Calendar,
  Users,
  Phone,
  RefreshCw,
  Plus,
} from 'lucide-react';

interface Cabana {
  id: string;
  nombre: string;
  numero?: number;
  precio_noche: number;
}

interface Reserva {
  id: string;
  cabana_id: string;
  cliente_nombre: string;
  cliente_telefono: string;
  num_personas: number;
  fecha_entrada: string;
  fecha_salida: string;
  total_pagar: number;
  notas: string;
  estado: 'pendiente' | 'confirmada' | 'cancelada';
  created_at?: string;
}

const CLAVE_ADMIN = 'arcoiris2026';

export default function AdminPage() {
  const [autenticado, setAutenticado] = useState(false);
  const [claveInput, setClaveInput] = useState('');
  const [errorLogin, setErrorLogin] = useState('');

  const [cabanas, setCabanas] = useState<Cabana[]>([]);
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [cargando, setCargando] = useState(false);
  const [filtroEstado, setFiltroEstado] = useState<string>('todas');

  const [mostrarBloqueo, setMostrarBloqueo] = useState(false);
  const [bCabanaId, setBCabanaId] = useState('');
  const [bEntrada, setBEntrada] = useState('');
  const [bSalida, setBSalida] = useState('');
  const [bNota, setBNota] = useState('Reserva directa / Bloqueo manual');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('logout') === '1') {
      localStorage.removeItem('admin_arcoiris_ok');
      setAutenticado(false);
      window.history.replaceState({}, '', '/admin');
      return;
    }

    const sesion = localStorage.getItem('admin_arcoiris_ok');
    if (sesion === 'true') {
      setAutenticado(true);
    }
  }, []);

  useEffect(() => {
    if (autenticado) {
      cargarDatos();
    }
  }, [autenticado]);

  function iniciarSesion(e: React.FormEvent) {
    e.preventDefault();
    if (claveInput === CLAVE_ADMIN) {
      setAutenticado(true);
      localStorage.setItem('admin_arcoiris_ok', 'true');
      setErrorLogin('');
    } else {
      setErrorLogin('Clave incorrecta. Intenta de nuevo.');
    }
  }

  function cerrarSesion() {
    setAutenticado(false);
    localStorage.removeItem('admin_arcoiris_ok');
  }

  async function cargarDatos() {
    setCargando(true);
    const { data: cabanasData } = await supabase
      .from('cabanas')
      .select('id, nombre, numero, precio_noche')
      .order('numero', { ascending: true });

    const { data: reservasData } = await supabase
      .from('reservas')
      .select('*')
      .order('fecha_entrada', { ascending: false });

    if (cabanasData) {
      setCabanas(cabanasData as Cabana[]);
      if (cabanasData.length > 0 && !bCabanaId) {
        setBCabanaId(cabanasData[0].id);
      }
    }
    if (reservasData) setReservas(reservasData as Reserva[]);
    setCargando(false);
  }

  async function cambiarEstado(
    id: string,
    nuevoEstado: 'confirmada' | 'cancelada' | 'pendiente'
  ) {
    const { error } = await supabase
      .from('reservas')
      .update({ estado: nuevoEstado })
      .eq('id', id);

    if (!error) {
      setReservas((prev) =>
        prev.map((r) => (r.id === id ? { ...r, estado: nuevoEstado } : r))
      );
    }
  }

  async function eliminarReserva(id: string) {
    if (!confirm('¿Seguro que deseas eliminar esta reserva permanentemente?')) return;
    const { error } = await supabase.from('reservas').delete().eq('id', id);
    if (!error) {
      setReservas((prev) => prev.filter((r) => r.id !== id));
    }
  }

  async function crearBloqueoManual(e: React.FormEvent) {
    e.preventDefault();
    if (!bCabanaId || !bEntrada || !bSalida) return;

    const { error } = await supabase.from('reservas').insert({
      cabana_id: bCabanaId,
      cliente_nombre: 'Bloqueo Admin',
      cliente_telefono: '3206618217',
      num_personas: 1,
      fecha_entrada: bEntrada,
      fecha_salida: bSalida,
      total_pagar: 0,
      notas: bNota,
      estado: 'confirmada',
    });

    if (!error) {
      setBEntrada('');
      setBSalida('');
      setMostrarBloqueo(false);
      cargarDatos();
    }
  }

  function nombreCabana(id: string) {
    const c = cabanas.find((item) => item.id === id);
    if (!c) return 'Cabaña';
    return c.numero ? `Cabaña N°${c.numero} · ${c.nombre}` : c.nombre;
  }

  const reservasFiltradas =
    filtroEstado === 'todas'
      ? reservas
      : reservas.filter((r) => r.estado === filtroEstado);

  const totalPendientes = reservas.filter((r) => r.estado === 'pendiente').length;
  const totalConfirmadas = reservas.filter((r) => r.estado === 'confirmada').length;

  if (!autenticado) {
    return (
      <div className="min-h-screen bg-[#F0F8FF] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-lg max-w-sm w-full p-8 border border-sky-200">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="bg-sky-100 text-sky-700 p-3.5 rounded-full mb-3">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-serif text-3xl font-bold text-sky-950">
              Panel Administrativo
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Alojamiento Arcoíris del Lago
            </p>
          </div>

          <form onSubmit={iniciarSesion} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sky-900 mb-1.5">
                Clave de acceso
              </label>
              <input
                type="password"
                required
                value={claveInput}
                onChange={(e) => setClaveInput(e.target.value)}
                placeholder="Ingresa la clave"
                className="w-full border border-sky-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            {errorLogin && <p className="text-sm text-red-600">{errorLogin}</p>}

            <button
              type="submit"
              className="w-full bg-sky-600 hover:bg-sky-500 text-white font-semibold py-2.5 rounded-full transition cursor-pointer"
            >
              Ingresar al panel
            </button>
          </form>

          <Link
            href="/"
            className="block text-center text-sm text-slate-500 hover:text-sky-700 mt-5 transition"
          >
            ← Volver a la página principal
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F0F8FF] text-slate-900 pb-16">
      <header className="bg-gradient-to-r from-sky-950 to-sky-800 text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="font-serif text-3xl font-bold text-white">
              Panel de Reservas
            </h1>
            <p className="text-sky-200 text-xs uppercase tracking-[0.18em] mt-0.5">
              Arcoíris del Lago · Gestión interna
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-sm bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full border border-sky-200/25 transition"
            >
              Ver web pública
            </Link>
            <button
              onClick={cerrarSesion}
              className="flex items-center gap-1.5 text-sm bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-full transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Resumen rápido */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-5 rounded-2xl border border-sky-200 shadow-xs">
            <p className="text-xs text-slate-500 font-medium">Total Reservas</p>
            <p className="font-serif text-3xl font-bold text-sky-950 mt-1">
              {reservas.length}
            </p>
          </div>
          <div className="bg-amber-50 p-5 rounded-2xl border border-amber-200 shadow-xs">
            <p className="text-xs text-amber-800 font-medium">Pendientes</p>
            <p className="font-serif text-3xl font-bold text-amber-900 mt-1">
              {totalPendientes}
            </p>
          </div>
          <div className="bg-sky-100 p-5 rounded-2xl border border-sky-300 shadow-xs">
            <p className="text-xs text-sky-800 font-medium">Confirmadas</p>
            <p className="font-serif text-3xl font-bold text-sky-950 mt-1">
              {totalConfirmadas}
            </p>
          </div>
          <button
            onClick={() => setMostrarBloqueo(!mostrarBloqueo)}
            className="bg-sky-600 hover:bg-sky-500 text-white p-5 rounded-2xl shadow-xs flex flex-col items-center justify-center gap-1 transition cursor-pointer"
          >
            <Plus className="w-5 h-5 text-sky-100" />
            <span className="text-xs font-semibold">Bloquear fecha</span>
          </button>
        </div>

        {/* Formulario de bloqueo manual */}
        {mostrarBloqueo && (
          <form
            onSubmit={crearBloqueoManual}
            className="bg-white p-5 rounded-2xl border border-sky-200 shadow-sm mb-6 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Cabaña
              </label>
              <select
                value={bCabanaId}
                onChange={(e) => setBCabanaId(e.target.value)}
                className="w-full border border-sky-200 rounded-xl px-3 py-2 text-sm bg-white"
              >
                {cabanas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.numero ? `N°${c.numero} - ${c.nombre}` : c.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Entrada
              </label>
              <input
                type="date"
                required
                value={bEntrada}
                onChange={(e) => setBEntrada(e.target.value)}
                className="w-full border border-sky-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Salida
              </label>
              <input
                type="date"
                required
                value={bSalida}
                onChange={(e) => setBSalida(e.target.value)}
                className="w-full border border-sky-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nota
              </label>
              <input
                type="text"
                value={bNota}
                onChange={(e) => setBNota(e.target.value)}
                className="w-full border border-sky-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="bg-sky-600 hover:bg-sky-500 text-white font-semibold py-2 px-4 rounded-xl text-sm cursor-pointer"
            >
              Guardar bloqueo
            </button>
          </form>
        )}

        {/* Filtros y recarga */}
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <div className="flex flex-wrap gap-2">
            {['todas', 'pendiente', 'confirmada', 'cancelada'].map((estado) => (
              <button
                key={estado}
                onClick={() => setFiltroEstado(estado)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition cursor-pointer ${
                  filtroEstado === estado
                    ? 'bg-sky-900 text-white'
                    : 'bg-white text-slate-600 border border-sky-200 hover:bg-sky-50'
                }`}
              >
                {estado}
              </button>
            ))}
          </div>

          <button
            onClick={cargarDatos}
            className="flex items-center gap-1.5 text-xs font-semibold text-sky-900 hover:text-sky-700 bg-white border border-sky-200 px-3.5 py-1.5 rounded-full cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>

        {/* Lista de reservas */}
        {reservasFiltradas.length === 0 ? (
          <div className="bg-white rounded-2xl border border-sky-200 p-10 text-center text-slate-500">
            No hay reservas en esta categoría.
          </div>
        ) : (
          <div className="space-y-3">
            {reservasFiltradas.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-2xl border border-sky-200 p-5 shadow-xs flex flex-col md:flex-row justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif font-bold text-sky-950 text-xl">
                      {nombreCabana(r.cabana_id)}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                        r.estado === 'confirmada'
                          ? 'bg-sky-100 text-sky-800'
                          : r.estado === 'cancelada'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {r.estado}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-800">
                    {r.cliente_nombre}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-sky-600" />
                      {r.fecha_entrada} → {r.fecha_salida}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-sky-600" />
                      {r.num_personas} personas
                    </span>
                    <a
                      href={`https://wa.me/57${r.cliente_telefono.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-sky-700 hover:underline font-medium"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {r.cliente_telefono}
                    </a>
                  </div>

                  {r.notas && (
                    <p className="text-xs text-slate-500 italic">Nota: {r.notas}</p>
                  )}
                </div>

                <div className="flex flex-row md:flex-col justify-between items-end gap-3">
                  <span className="font-serif font-bold text-sky-950 text-2xl">
                    ${Number(r.total_pagar).toLocaleString('es-CO')}
                  </span>

                  <div className="flex items-center gap-2">
                    {r.estado !== 'confirmada' && (
                      <button
                        onClick={() => cambiarEstado(r.id, 'confirmada')}
                        className="flex items-center gap-1 text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white px-3 py-1.5 rounded-full transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Confirmar
                      </button>
                    )}
                    {r.estado !== 'cancelada' && (
                      <button
                        onClick={() => cambiarEstado(r.id, 'cancelada')}
                        className="flex items-center gap-1 text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white px-3 py-1.5 rounded-full transition cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancelar
                      </button>
                    )}
                    <button
                      onClick={() => eliminarReserva(r.id)}
                      title="Eliminar reserva"
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}