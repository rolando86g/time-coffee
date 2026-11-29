import {
  agregarTurno,
  atenderSiguienteTurno,
  colaEnMemoria,
  estadoServicio,
  limpiarColaEnMemoria,
} from '@/lib/cola-en-memoria';

const sinCache = { 'Cache-Control': 'no-store, max-age=0' };

export async function GET() {
  return Response.json(
    { turnos: colaEnMemoria.turnos, servicio: estadoServicio() },
    { headers: sinCache },
  );
}

export async function POST(request: Request) {
  const servicio = estadoServicio();
  if (!servicio.abierto) {
    return Response.json(
      {
        error: 'El servicio está pausado. Consulta con la barista.',
        servicio,
      },
      { status: 423, headers: sinCache },
    );
  }

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json(
      { error: 'No se pudo leer el pedido. Inténtalo nuevamente.' },
      { status: 400, headers: sinCache },
    );
  }

  if (
    typeof cuerpo !== 'object' ||
    cuerpo === null ||
    !('nombre' in cuerpo) ||
    typeof cuerpo.nombre !== 'string'
  ) {
    return Response.json(
      { error: 'Escribe tu nombre para pedir un turno.' },
      { status: 400, headers: sinCache },
    );
  }

  const nombre = cuerpo.nombre.trim().replace(/\s+/g, ' ');
  if (!nombre || nombre.length > 50) {
    return Response.json(
      { error: 'El nombre debe tener entre 1 y 50 caracteres.' },
      { status: 400, headers: sinCache },
    );
  }

  const turno = agregarTurno(nombre);
  return Response.json(
    { turno },
    { status: 201, headers: sinCache },
  );
}

export async function DELETE(request: Request) {
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json(
      { error: 'No se pudo identificar el turno.' },
      { status: 400, headers: sinCache },
    );
  }

  if (
    typeof cuerpo !== 'object' ||
    cuerpo === null ||
    !('id' in cuerpo) ||
    typeof cuerpo.id !== 'number' ||
    !Number.isSafeInteger(cuerpo.id)
  ) {
    return Response.json(
      { error: 'El turno seleccionado no es válido.' },
      { status: 400, headers: sinCache },
    );
  }

  const siguiente = colaEnMemoria.turnos[0];
  if (!siguiente || siguiente.id !== cuerpo.id) {
    return Response.json(
      { error: 'La cola es FIFO: solo se puede atender el primer turno.' },
      { status: 409, headers: sinCache },
    );
  }

  const turno = atenderSiguienteTurno(cuerpo.id);
  if (!turno) {
    return Response.json(
      { error: 'No se pudo avanzar la cola. Inténtalo nuevamente.' },
      { status: 409, headers: sinCache },
    );
  }

  return Response.json({ turno }, { headers: sinCache });
}

export async function PATCH(request: Request) {
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json(
      { error: 'No se pudo interpretar la acción.' },
      { status: 400, headers: sinCache },
    );
  }

  if (
    typeof cuerpo !== 'object' ||
    cuerpo === null ||
    !('accion' in cuerpo) ||
    cuerpo.accion !== 'limpiar'
  ) {
    return Response.json(
      { error: 'La acción solicitada no es válida.' },
      { status: 400, headers: sinCache },
    );
  }

  limpiarColaEnMemoria();
  return Response.json(
    { ok: true, turnos: [], servicio: estadoServicio() },
    { headers: sinCache },
  );
}
