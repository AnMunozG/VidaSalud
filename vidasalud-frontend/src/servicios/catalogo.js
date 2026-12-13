import api from './api';
import * as mock from '../componentes/Datos.js';
import { USE_MOCKS } from './api';

// Prestaciones y centros se consumen siempre desde el microservicio de catálogo
// (/api/catalogo/**), persistido en la DB. Solo boxes y cupos siguen usando los
// mocks según VITE_USE_MOCKS mientras no exista su backend.
const USA_API_CENTROS = import.meta.env.VITE_USE_API_CENTROS !== 'false';

// Duración por defecto solo para prestaciones antiguas o sin dato persisido.
const DURACION_DEFAULT = 20;

// Traduce Prestacion del backend a la forma de la UI. Los valores nuevos
// (categoria, duracionMin, requiereBox, activa) se persisten; se mantienen
// respaldos por si llegan filas sin esos datos.
const aPrestacionUI = (p) => ({
  id: p.id,
  nombre: p.nombre,
  categoria: p.categoria || 'medicina',
  duracionMin: p.duracionMin ?? DURACION_DEFAULT,
  requiereBox: p.requiereBox !== false,
  activa: p.activa !== false,
  precio: p.precio,
  codigoBox: p.codigoBox,
  cuposDisponibles: p.cuposDisponibles,
});

const aCentroUI = (c) => ({
  id: c.id,
  nombre: c.nombre,
  tipo: c.tipo || 'cesfam',
  direccion: c.direccion || '',
  ciudad: c.ciudad || '',
  telefono: c.telefono || '',
  activa: c.activa !== false,
});

export const catalogoService = {
  getCentros: () => {
    if (USA_API_CENTROS) {
      return api.get('/catalogo/centros').then((lista) => lista.map(aCentroUI));
    }
    if (USE_MOCKS) return Promise.resolve([...mock.centros]);
    return api.get('/catalogo/centros').then((lista) => lista.map(aCentroUI));
  },
  createCentro: (data) => {
    if (USA_API_CENTROS) {
      return api
        .post('/catalogo/centros', {
          nombre: data.nombre,
          tipo: data.tipo || 'cesfam',
          direccion: data.direccion || '',
          ciudad: data.ciudad || '',
          telefono: data.telefono || '',
          activa: data.activa !== false,
        })
        .then(aCentroUI);
    }
    if (USE_MOCKS) return Promise.resolve({ id: Date.now(), ...data, activa: true });
    return api.post('/catalogo/centros', data).then(aCentroUI);
  },
  updateCentro: (id, data) => {
    if (USA_API_CENTROS) {
      return api.get(`/catalogo/centros/${id}`).then((existente) =>
        api
          .put(`/catalogo/centros/${id}`, {
            nombre: data.nombre ?? existente.nombre,
            tipo: data.tipo ?? existente.tipo,
            direccion: data.direccion ?? existente.direccion,
            ciudad: data.ciudad ?? existente.ciudad,
            telefono: data.telefono ?? existente.telefono,
            activa: data.activa ?? existente.activa,
          })
          .then(aCentroUI)
      );
    }
    if (USE_MOCKS) return Promise.resolve({ id, ...data });
    return api.put(`/catalogo/centros/${id}`, data).then(aCentroUI);
  },
  getPrestaciones: () => api.get('/catalogo/prestaciones').then((lista) => lista.map(aPrestacionUI)),
  createPrestacion: (data) =>
    api
      .post('/catalogo/prestaciones', {
        nombre: data.nombre,
        categoria: data.categoria || 'medicina',
        duracionMin: Number(data.duracionMin) || DURACION_DEFAULT,
        requiereBox: data.requiereBox !== false,
        activa: data.activa !== false,
        codigoBox: '',
        cuposDisponibles: 0,
        precio: 0,
      })
      .then(aPrestacionUI),
  updatePrestacion: (id, data) =>
    // Se re-lee la prestación para no perder campos que la UI no edita y se
    // aplica el cambio que sí llega (p. ej. activa al activar/desactivar).
    api.get(`/catalogo/prestaciones/${id}`).then((existente) =>
      api
        .put(`/catalogo/prestaciones/${id}`, {
          nombre: existente.nombre,
          codigoBox: existente.codigoBox,
          cuposDisponibles: existente.cuposDisponibles,
          precio: existente.precio,
          categoria: existente.categoria,
          duracionMin: existente.duracionMin,
          requiereBox: existente.requiereBox,
          activa: data.activa,
        })
        .then(aPrestacionUI)
    ),
  getBoxes: () => {
    if (USE_MOCKS) return mock.mockListBoxes();
    return api.get('/boxes');
  },
  createBox: (data, actor) => {
    if (USE_MOCKS) return mock.mockCreateBox(data, actor);
    return api.post('/boxes', data);
  },
  updateBox: (id, data) => {
    if (USE_MOCKS) return mock.mockUpdateBox(id, data);
    return api.patch(`/boxes/${id}`, data);
  },
  getCupos: (params) => {
    if (USE_MOCKS) return mock.mockListCupos(params);
    return api.get('/cupos', { params });
  },
  generarCupos: (data, actor) => {
    if (USE_MOCKS) return mock.mockGenerarCupos(data, actor);
    return api.post('/cupos/generar', data);
  },
};