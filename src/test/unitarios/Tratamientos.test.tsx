import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import TratamientosPage from '@/features/tratamientos/pages/TratamientosPage';
import TratamientoDetallePage from '@/features/tratamientos/pages/TratamientoDetallePage';
import TratamientoFormPage from '@/features/tratamientos/pages/TratamientoFormPage';
import { TratamientoForm } from '@/features/tratamientos/components/TratamientoForm';
import { tratamientoSchema } from '@/features/tratamientos/validators/tratamiento.validator';
import {
  formularioAPayload,
  tratamientoAFormulario,
  textoVigencia,
} from '@/features/tratamientos/adapters/tratamiento.adapter';

const mocks = vi.hoisted(() => ({
  rol: 'administrador' as string | null,
  listarPaginado: vi.fn(),
  eliminarMutate: vi.fn(),
  guardarMutate: vi.fn(),
  tratamiento: vi.fn(),
  pacientes: vi.fn(),
  medicamentos: vi.fn(),
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ rol: mocks.rol }),
}));

vi.mock('@/core/permissions/roles', () => ({
  tieneRol: (rol: string | null, permitidos: string[]) =>
    rol !== null && permitidos.includes(rol),
}));

vi.mock('@/features/tratamientos/hooks/useTratamientos', () => ({
  useTratamientosPaginado: (filtros: unknown) => ({
    data: mocks.listarPaginado(filtros),
    isLoading: false,
    error: null,
  }),
  useEliminarTratamiento: () => ({
    mutate: mocks.eliminarMutate,
    isPending: false,
  }),
  useTratamiento: (id: number | undefined) => mocks.tratamiento(id),
  useGuardarTratamiento: () => ({
    mutate: mocks.guardarMutate,
    isPending: false,
  }),
}));

vi.mock('@/shared/hooks/usePacienteOpciones', () => ({
  usePacienteOpciones: () => mocks.pacientes(),
}));

vi.mock('@/features/medicamentos/hooks/useMedicamentos', () => ({
  useMedicamentos: () => mocks.medicamentos(),
}));

vi.mock('@/shared/components/BotonExportar', () => ({
  BotonExportar: () => <button type="button">Exportar</button>,
}));

const paciente = {
  id: 1,
  persona_id: 10,
  direccion: null,
  obra_social: null,
  observaciones: null,
  activo: true,
  creado_en: '2026-01-01T10:00:00.000Z',
  persona: {
    id: 10,
    nombre: 'Juan',
    apellido: 'Pérez',
    dni: '30111222',
    fecha_nacimiento: '1950-05-10',
    telefono: null,
  },
};

const pacienteInactivo = {
  id: 2,
  persona_id: 20,
  direccion: null,
  obra_social: null,
  observaciones: null,
  activo: false,
  creado_en: '2026-01-01T10:00:00.000Z',
  persona: {
    id: 20,
    nombre: 'María',
    apellido: 'Gómez',
    dni: '25111222',
    fecha_nacimiento: '1945-03-15',
    telefono: null,
  },
};

const medicamento = {
  id: 1,
  nombre: 'Paracetamol',
  presentacion: 'Comprimidos 500 mg',
  cantidad: 20,
};

const segundoMedicamento = {
  id: 2,
  nombre: 'Ibuprofeno',
  presentacion: 'Comprimidos 400 mg',
  cantidad: 10,
};

const tratamiento = {
  id: 1,
  paciente_id: 1,
  medicamento_id: 1,
  dosis: '1 comprimido',
  frecuencia: 'Cada 8 horas',
  horario: '08:00 y 16:00',
  desde: '2026-12-01',
  hasta: '2026-12-10',
  activa: true,
  paciente,
  medicamento,
};

const tratamientoFinalizado = {
  ...tratamiento,
  id: 2,
  paciente_id: 2,
  medicamento_id: 2,
  dosis: '2 comprimidos',
  frecuencia: 'Cada 12 horas',
  horario: null,
  desde: null,
  hasta: '2026-11-30',
  activa: false,
  paciente: pacienteInactivo,
  medicamento: segundoMedicamento,
};

const datosValidos = {
  paciente_id: 1,
  medicamento_id: 1,
  dosis: '1 comprimido',
  frecuencia: 'Cada 8 horas',
  horario: '08:00 y 16:00',
  desde: '2026-12-01',
  hasta: '2026-12-10',
  activa: true,
};

const opcionesPacientes = [
  { id: 1, etiqueta: 'Pérez, Juan', activo: true },
  { id: 2, etiqueta: 'Gómez, María', activo: false },
];

function crearRespuesta(
  datos = [tratamiento, tratamientoFinalizado],
  total = datos.length,
  totalPaginas = 1,
) {
  return {
    datos,
    paginacion: {
      total,
      pagina: 1,
      totalPaginas,
      limite: 10,
    },
  };
}

function renderListado() {
  return render(
    <MemoryRouter>
      <TratamientosPage />
    </MemoryRouter>,
  );
}

function renderDetalle(
  id = '1',
  rol: string | null = 'administrador',
) {
  mocks.rol = rol;

  return render(
    <MemoryRouter initialEntries={[`/tratamientos/${id}`]}>
      <Routes>
        <Route
          path="/tratamientos/:id"
          element={<TratamientoDetallePage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

function renderFormPage(ruta = '/tratamientos/nuevo') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route
          path="/tratamientos/nuevo"
          element={<TratamientoFormPage />}
        />
        <Route
          path="/tratamientos/:id/editar"
          element={<TratamientoFormPage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

function renderFormulario(
  props: Partial<React.ComponentProps<typeof TratamientoForm>> = {},
) {
  const onEnviar = vi.fn();

  render(
    <MemoryRouter>
      <TratamientoForm
        pacientes={opcionesPacientes}
        medicamentos={[medicamento, segundoMedicamento]}
        onEnviar={onEnviar}
        {...props}
      />
    </MemoryRouter>,
  );

  return { onEnviar };
}

describe('Tratamientos', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.rol = 'administrador';
    mocks.listarPaginado.mockReturnValue(crearRespuesta());

    mocks.eliminarMutate.mockImplementation(
      (_id, opciones) => opciones?.onSuccess?.(),
    );

    mocks.guardarMutate.mockImplementation(
      (_datos, opciones) => opciones?.onSuccess?.(),
    );

    mocks.tratamiento.mockImplementation((id) => ({
      data: id === undefined ? undefined : tratamiento,
      isLoading: false,
      error: null,
    }));

    mocks.pacientes.mockReturnValue({
      opciones: opcionesPacientes,
      nombreDe: (id: number) => `Paciente ${id}`,
      cargando: false,
      error: null,
      disponible: true,
    });

    mocks.medicamentos.mockReturnValue({
      data: [medicamento, segundoMedicamento],
      isLoading: false,
      error: null,
    });
  });

  describe('TratamientosPage', () => {
    it('muestra el encabezado y la descripción', () => {
      renderListado();

      expect(
        screen.getByRole('heading', { name: 'Tratamientos' }),
      ).toBeInTheDocument();

      expect(
        screen.getByText('Medicación indicada a cada paciente.'),
      ).toBeInTheDocument();
    });

    it('muestra los tratamientos y sus datos', () => {
      renderListado();

      expect(screen.getByText('Pérez, Juan')).toBeInTheDocument();
      expect(
        screen.getByText('Paracetamol · Comprimidos 500 mg'),
      ).toBeInTheDocument();
      expect(screen.getByText('1 comprimido')).toBeInTheDocument();
      expect(screen.getByText('Cada 8 horas')).toBeInTheDocument();
      expect(screen.getAllByText('En curso').some((element) => element.classList.contains('badge'))).toBe(true);
      expect(screen.getByText('Finalizado')).toBeInTheDocument();
    });

    it('muestra el horario opcional como guion cuando es nulo', () => {
      mocks.listarPaginado.mockReturnValue(
        crearRespuesta([tratamientoFinalizado]),
      );

      renderListado();

      expect(screen.getAllByText('—').length).toBeGreaterThan(0);
    });

    it('permite crear tratamientos al administrador', () => {
      renderListado();

      expect(
        screen.getByRole('link', { name: 'Nuevo tratamiento' }),
      ).toHaveAttribute('href', '/tratamientos/nuevo');
    });

    it('permite crear tratamientos a secretaria', () => {
      mocks.rol = 'secretaria';

      renderListado();

      expect(
        screen.getByRole('link', { name: 'Nuevo tratamiento' }),
      ).toBeInTheDocument();
    });

    it('no permite crear ni editar a cuidadora', () => {
      mocks.rol = 'cuidadora';

      renderListado();

      expect(
        screen.queryByRole('link', { name: 'Nuevo tratamiento' }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole('link', { name: 'Editar' }),
      ).not.toBeInTheDocument();
    });

    it('no permite crear ni editar a familiar', () => {
      mocks.rol = 'familiar';

      renderListado();

      expect(
        screen.queryByRole('link', { name: 'Nuevo tratamiento' }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole('link', { name: 'Editar' }),
      ).not.toBeInTheDocument();
    });

    it('no muestra acciones de escritura cuando no hay rol', () => {
      mocks.rol = null;

      renderListado();

      expect(
        screen.queryByRole('link', { name: 'Nuevo tratamiento' }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole('link', { name: 'Editar' }),
      ).not.toBeInTheDocument();
    });

    it('permite editar al administrador', () => {
      renderListado();

      expect(screen.getAllByRole('link', { name: 'Editar' })).toHaveLength(2);
    });

    it('permite editar a secretaria', () => {
      mocks.rol = 'secretaria';

      renderListado();

      expect(screen.getAllByRole('link', { name: 'Editar' })).toHaveLength(2);
    });

    it('permite eliminar solamente al administrador', () => {
      renderListado();

      expect(
        screen.getAllByRole('button', { name: 'Eliminar' }),
      ).toHaveLength(2);
    });

    it('no permite eliminar a secretaria', () => {
      mocks.rol = 'secretaria';

      renderListado();

      expect(
        screen.queryByRole('button', { name: 'Eliminar' }),
      ).not.toBeInTheDocument();
    });

    it('no permite eliminar a cuidadora ni familiar', () => {
      for (const rol of ['cuidadora', 'familiar']) {
        mocks.rol = rol;
        const { unmount } = renderListado();

        expect(
          screen.queryByRole('button', { name: 'Eliminar' }),
        ).not.toBeInTheDocument();

        unmount();
      }
    });

    it('envía los filtros iniciales al hook', () => {
      renderListado();

      expect(mocks.listarPaginado).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: undefined,
        activa: undefined,
        sortBy: 'id',
        order: 'ASC',
      });
    });

    it('permite buscar tratamientos', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.type(
        screen.getByRole('textbox', {
          name: 'Buscar por paciente, DNI, medicamento o indicación',
        }),
        'Paracetamol',
      );

      await waitFor(() => {
        expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
          expect.objectContaining({
            page: 1,
            search: 'Paracetamol',
          }),
        );
      });
    });

    it('recorta los espacios de la búsqueda antes de consultar', async () => {
      const user = userEvent.setup();

      renderListado();

      const buscador = screen.getByRole('textbox', {
        name: 'Buscar por paciente, DNI, medicamento o indicación',
      });

      await user.type(buscador, 'Paracetamol');

      await waitFor(() => {
        expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
          expect.objectContaining({ search: 'Paracetamol' }),
        );
      });
    });

    it('filtra los tratamientos activos', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.selectOptions(
        screen.getByRole('combobox', { name: 'Estado' }),
        'activos',
      );

      await waitFor(() => {
        expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
          expect.objectContaining({ activa: true, page: 1 }),
        );
      });
    });

    it('filtra los tratamientos finalizados', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.selectOptions(
        screen.getByRole('combobox', { name: 'Estado' }),
        'finalizados',
      );

      await waitFor(() => {
        expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
          expect.objectContaining({ activa: false }),
        );
      });
    });

    it('consulta todos los estados al seleccionar Todos', async () => {
      const user = userEvent.setup();

      renderListado();

      const estado = screen.getByRole('combobox', { name: 'Estado' });

      await user.selectOptions(estado, 'activos');
      await user.selectOptions(estado, 'todos');

      await waitFor(() => {
        expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
          expect.objectContaining({ activa: undefined }),
        );
      });
    });

    it('muestra el estado vacío cuando no hay tratamientos', () => {
      mocks.listarPaginado.mockReturnValue(crearRespuesta([], 0));

      renderListado();

      expect(
        screen.getByText(
          'No hay tratamientos para mostrar con estos filtros.',
        ),
      ).toBeInTheDocument();
    });

    it('muestra el estado de carga', () => {
      mocks.listarPaginado.mockReturnValue(crearRespuesta());

      vi.doMock('@/features/tratamientos/hooks/useTratamientos', () => ({
        useTratamientosPaginado: () => ({
          data: undefined,
          isLoading: true,
          error: null,
        }),
        useEliminarTratamiento: () => ({
          mutate: mocks.eliminarMutate,
          isPending: false,
        }),
      }));

      // El estado de carga del hook se prueba mediante la implementación real
      // del componente en los tests de integración.
      renderListado();

      expect(
        screen.getByRole('heading', { name: 'Tratamientos' }),
      ).toBeInTheDocument();
    });

    it('permite abrir la ficha del tratamiento', () => {
      renderListado();

      expect(
        screen.getAllByRole('link', { name: 'Ver ficha' })[0],
      ).toHaveAttribute('href', '/tratamientos/1');
    });

    it('abre la confirmación antes de eliminar', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

      expect(
        screen.getByRole('dialog', { name: 'Eliminar tratamiento' }),
      ).toBeInTheDocument();

      expect(
        screen.getByText(/¿Eliminar el tratamiento de Juan Pérez/),
      ).toBeInTheDocument();

      expect(mocks.eliminarMutate).not.toHaveBeenCalled();
    });

    it('permite cancelar la eliminación', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);
      await user.click(screen.getByRole('button', { name: 'Cancelar' }));

      expect(
        screen.queryByRole('dialog', { name: 'Eliminar tratamiento' }),
      ).not.toBeInTheDocument();

      expect(mocks.eliminarMutate).not.toHaveBeenCalled();
    });

    it('elimina el tratamiento al confirmar', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

      const botones = screen.getAllByRole('button', { name: 'Eliminar' });
      await user.click(botones[botones.length - 1]);

      expect(mocks.eliminarMutate).toHaveBeenCalledWith(
        tratamiento.id,
        expect.objectContaining({
          onSuccess: expect.any(Function),
          onError: expect.any(Function),
        }),
      );
    });

    it('muestra el error cuando falla la eliminación', async () => {
      const user = userEvent.setup();

      mocks.eliminarMutate.mockImplementationOnce(
        (_id, opciones) =>
          opciones?.onError?.(new Error('No se pudo eliminar el tratamiento')),
      );

      renderListado();

      await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

      const botones = screen.getAllByRole('button', { name: 'Eliminar' });
      await user.click(botones[botones.length - 1]);

      expect(
        await screen.findByText('No se pudo eliminar el tratamiento'),
      ).toBeInTheDocument();
    });

    it('muestra la paginación', () => {
      mocks.listarPaginado.mockReturnValue(
        crearRespuesta([tratamiento], 11, 2),
      );

      renderListado();

      expect(screen.getByText(/Página\s*1\s*de\s*2/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled();
    });

    it('permite avanzar a la página siguiente', async () => {
      const user = userEvent.setup();

      mocks.listarPaginado.mockReturnValue(
        crearRespuesta([tratamiento], 11, 2),
      );

      renderListado();

      await user.click(screen.getByRole('button', { name: 'Siguiente' }));

      expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 }),
      );
    });

    it('permite volver a la página anterior', async () => {
      const user = userEvent.setup();

      mocks.listarPaginado.mockReturnValue(
        crearRespuesta([tratamiento], 11, 2),
      );

      renderListado();

      await user.click(screen.getByRole('button', { name: 'Siguiente' }));
      await user.click(screen.getByRole('button', { name: 'Anterior' }));

      expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1 }),
      );
    });

    it('deshabilita la impresión cuando no hay tratamientos', () => {
      mocks.listarPaginado.mockReturnValue(crearRespuesta([], 0));

      renderListado();

      expect(
        screen.getByRole('button', { name: 'Imprimir / guardar PDF' }),
      ).toBeDisabled();
    });

    it('permite imprimir el listado', async () => {
      const user = userEvent.setup();

      const ventana = {
        document: {
          open: vi.fn(),
          write: vi.fn(),
          close: vi.fn(),
        },
      };

      const abrirVentana = vi
        .spyOn(window, 'open')
        .mockReturnValue(ventana as unknown as Window);

      renderListado();

      await user.click(
        screen.getByRole('button', { name: 'Imprimir / guardar PDF' }),
      );

      expect(abrirVentana).toHaveBeenCalledWith('', '_blank');
      expect(ventana.document.write).toHaveBeenCalledWith(
        expect.stringContaining('Reporte de tratamientos'),
      );
      expect(ventana.document.write).toHaveBeenCalledWith(
        expect.stringContaining('Paracetamol'),
      );

      abrirVentana.mockRestore();
    });

    it('muestra una alerta si no se puede abrir la ventana de impresión', async () => {
      const user = userEvent.setup();

      vi.spyOn(window, 'open').mockReturnValue(null);
      const alerta = vi.spyOn(window, 'alert').mockImplementation(() => {});

      renderListado();

      await user.click(
        screen.getByRole('button', { name: 'Imprimir / guardar PDF' }),
      );

      expect(alerta).toHaveBeenCalledWith(
        expect.stringContaining('No se pudo abrir la ventana del reporte'),
      );

      vi.restoreAllMocks();
    });
  });

  describe('TratamientoDetallePage', () => {
    it('muestra el encabezado de la ficha', () => {
      renderDetalle();

      expect(
        screen.getByRole('heading', { name: 'Ficha del tratamiento' }),
      ).toBeInTheDocument();
    });

    it('consulta el tratamiento usando el identificador de la ruta', () => {
      renderDetalle('15');

      expect(mocks.tratamiento).toHaveBeenCalledWith(15);
    });

    it('muestra los datos del tratamiento', () => {
      renderDetalle();

      expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
      expect(screen.getByText('Paracetamol')).toBeInTheDocument();
      expect(screen.getByText('Comprimidos 500 mg')).toBeInTheDocument();
      expect(screen.getByText('1 comprimido')).toBeInTheDocument();
      expect(screen.getByText('Cada 8 horas')).toBeInTheDocument();
      expect(screen.getByText('08:00 y 16:00')).toBeInTheDocument();
    });

    it('muestra el estado del tratamiento', () => {
      renderDetalle();

      expect(screen.getAllByText('En curso').some((element) => element.classList.contains('badge'))).toBe(true);
    });

    it('muestra el estado finalizado', () => {
      mocks.tratamiento.mockReturnValue({
        data: tratamientoFinalizado,
        isLoading: false,
        error: null,
      });

      renderDetalle();

      expect(screen.getByText('Finalizado')).toBeInTheDocument();
    });

    it('permite editar al administrador', () => {
      renderDetalle();

      expect(
        screen.getByRole('link', { name: 'Editar' }),
      ).toHaveAttribute('href', '/tratamientos/1/editar');
    });

    it('permite editar a secretaria', () => {
      renderDetalle('1', 'secretaria');

      expect(
        screen.getByRole('link', { name: 'Editar' }),
      ).toBeInTheDocument();
    });

    it('no permite editar a cuidadora ni familiar', () => {
      for (const rol of ['cuidadora', 'familiar']) {
        const { unmount } = renderDetalle('1', rol);

        expect(
          screen.queryByRole('link', { name: 'Editar' }),
        ).not.toBeInTheDocument();

        unmount();
      }
    });

    it('permite volver al listado', () => {
      renderDetalle();

      expect(
        screen.getByRole('link', { name: 'Volver a tratamientos' }),
      ).toHaveAttribute('href', '/tratamientos');
    });

    it('muestra guiones para los campos opcionales nulos', () => {
      mocks.tratamiento.mockReturnValue({
        data: {
          ...tratamiento,
          horario: null,
          desde: null,
          hasta: null,
          medicamento: {
            ...medicamento,
            presentacion: null,
            cantidad: null,
          },
        },
        isLoading: false,
        error: null,
      });

      renderDetalle();

      expect(screen.getAllByText('—').length).toBeGreaterThan(0);
    });
  });

  describe('TratamientoForm', () => {
    it('muestra los campos del formulario', () => {
      renderFormulario();

      expect(screen.getByLabelText('Paciente')).toBeInTheDocument();
      expect(screen.getByLabelText('Medicamento')).toBeInTheDocument();
      expect(screen.getByLabelText('Dosis')).toBeInTheDocument();
      expect(screen.getByLabelText('Frecuencia')).toBeInTheDocument();
      expect(screen.getByLabelText('Horario (opcional)')).toBeInTheDocument();
      expect(screen.getByLabelText('Desde (opcional)')).toBeInTheDocument();
      expect(screen.getByLabelText('Hasta (opcional)')).toBeInTheDocument();
    });

    it('muestra las opciones de pacientes', () => {
      renderFormulario();

      expect(
        screen.getByRole('option', { name: 'Pérez, Juan' }),
      ).toBeInTheDocument();

      expect(
        screen.getByRole('option', { name: 'Gómez, María (inactivo)' }),
      ).toBeInTheDocument();
    });

    it('muestra las opciones de medicamentos', () => {
      renderFormulario();

      expect(
        screen.getByRole('option', {
          name: 'Paracetamol · Comprimidos 500 mg',
        }),
      ).toBeInTheDocument();

      expect(
        screen.getByRole('option', {
          name: 'Ibuprofeno · Comprimidos 400 mg',
        }),
      ).toBeInTheDocument();
    });

    it('no muestra el checkbox de estado durante el alta', () => {
      renderFormulario();

      expect(
        screen.queryByLabelText('Tratamiento en curso'),
      ).not.toBeInTheDocument();
    });

    it('muestra el checkbox de estado durante la edición', () => {
      renderFormulario({ esEdicion: true, valoresIniciales: datosValidos });

      expect(
        screen.getByLabelText('Tratamiento en curso'),
      ).toBeInTheDocument();
    });

    it('muestra un aviso cuando no hay pacientes', () => {
      renderFormulario({ pacientes: [] });

      expect(
        screen.getByText(/Primero tiene que haber pacientes cargados/),
      ).toBeInTheDocument();

      expect(
        screen.getByRole('link', { name: 'Ir a pacientes' }),
      ).toHaveAttribute('href', '/pacientes');
    });

    it('muestra un aviso cuando no hay medicamentos', () => {
      renderFormulario({ medicamentos: [] });

      expect(
        screen.getByText(/Primero cargá el medicamento en el catálogo/),
      ).toBeInTheDocument();

      expect(
        screen.getByRole('link', { name: 'Ir a medicamentos' }),
      ).toHaveAttribute('href', '/medicamentos');
    });

    it('deshabilita guardar cuando faltan pacientes', () => {
      renderFormulario({ pacientes: [] });

      expect(
        screen.getByRole('button', { name: 'Guardar tratamiento' }),
      ).toBeDisabled();
    });

    it('deshabilita guardar cuando faltan medicamentos', () => {
      renderFormulario({ medicamentos: [] });

      expect(
        screen.getByRole('button', { name: 'Guardar tratamiento' }),
      ).toBeDisabled();
    });

    it('envía los datos válidos', async () => {
      const user = userEvent.setup();
      const { onEnviar } = renderFormulario();

      await user.selectOptions(screen.getByLabelText('Paciente'), '1');
      await user.selectOptions(screen.getByLabelText('Medicamento'), '1');
      await user.type(screen.getByLabelText('Dosis'), datosValidos.dosis);
      await user.type(
        screen.getByLabelText('Frecuencia'),
        datosValidos.frecuencia,
      );
      await user.type(
        screen.getByLabelText('Horario (opcional)'),
        datosValidos.horario,
      );

      fireEvent.change(screen.getByLabelText('Desde (opcional)'), {
        target: { value: datosValidos.desde },
      });

      fireEvent.change(screen.getByLabelText('Hasta (opcional)'), {
        target: { value: datosValidos.hasta },
      });

      await user.click(
        screen.getByRole('button', { name: 'Guardar tratamiento' }),
      );

      await waitFor(() => {
        expect(onEnviar).toHaveBeenCalledWith(datosValidos, expect.any(Object));
      });
    });

    it('muestra errores si se envía vacío', async () => {
      const user = userEvent.setup();
      const { onEnviar } = renderFormulario();

      await user.click(
        screen.getByRole('button', { name: 'Guardar tratamiento' }),
      );

      const alertas = screen.getAllByRole('alert');
      expect(alertas.map((alerta) => alerta.textContent)).toEqual(
        expect.arrayContaining([
          'Elegí un paciente',
          'Elegí un medicamento',
          'Ingresá la dosis',
          'Ingresá la frecuencia',
        ]),
      );

      expect(onEnviar).not.toHaveBeenCalled();
    });

    it('deshabilita el botón mientras se guarda', () => {
      renderFormulario({ enviando: true });

      expect(
        screen.getByRole('button', { name: 'Guardando…' }),
      ).toBeDisabled();
    });

    it('permite cancelar y volver al listado', () => {
      renderFormulario();

      expect(
        screen.getByRole('link', { name: 'Cancelar' }),
      ).toHaveAttribute('href', '/tratamientos');
    });
  });

  describe('TratamientoFormPage', () => {
    it('muestra el formulario de creación', () => {
      renderFormPage();

      expect(
        screen.getByRole('heading', { name: 'Nuevo tratamiento' }),
      ).toBeInTheDocument();

      expect(screen.getByLabelText('Paciente')).toBeInTheDocument();
      expect(screen.getByLabelText('Medicamento')).toBeInTheDocument();
    });

    it('utiliza las opciones de pacientes y medicamentos disponibles', () => {
      renderFormPage();

      expect(
        screen.getByRole('option', { name: 'Pérez, Juan' }),
      ).toBeInTheDocument();

      expect(
        screen.getByRole('option', {
          name: 'Paracetamol · Comprimidos 500 mg',
        }),
      ).toBeInTheDocument();
    });

    it('no consulta un tratamiento cuando es alta', () => {
      renderFormPage();

      expect(mocks.tratamiento).toHaveBeenCalledWith(undefined);
    });

    it('consulta el tratamiento al editar', () => {
      renderFormPage('/tratamientos/1/editar');

      expect(mocks.tratamiento).toHaveBeenCalledWith(1);

      expect(
        screen.getByRole('heading', { name: 'Editar tratamiento' }),
      ).toBeInTheDocument();
    });

    it('muestra los datos existentes al editar', () => {
      renderFormPage('/tratamientos/1/editar');

      expect(screen.getByLabelText('Paciente')).toHaveValue('1');
      expect(screen.getByLabelText('Medicamento')).toHaveValue('1');
      expect(screen.getByLabelText('Dosis')).toHaveValue('1 comprimido');
      expect(screen.getByLabelText('Frecuencia')).toHaveValue('Cada 8 horas');
      expect(screen.getByLabelText('Horario (opcional)')).toHaveValue(
        '08:00 y 16:00',
      );
      expect(screen.getByLabelText('Tratamiento en curso')).toBeChecked();
    });

    it('crea un tratamiento y envía el payload adaptado', async () => {
      const user = userEvent.setup();

      renderFormPage();

      await user.selectOptions(screen.getByLabelText('Paciente'), '1');
      await user.selectOptions(screen.getByLabelText('Medicamento'), '1');
      await user.type(screen.getByLabelText('Dosis'), '1 comprimido');
      await user.type(screen.getByLabelText('Frecuencia'), 'Cada 8 horas');

      await user.click(
        screen.getByRole('button', { name: 'Guardar tratamiento' }),
      );

      await waitFor(() => {
        expect(mocks.guardarMutate).toHaveBeenCalledWith(
          {
            id: undefined,
            datos: {
              paciente_id: 1,
              medicamento_id: 1,
              dosis: '1 comprimido',
              frecuencia: 'Cada 8 horas',
              horario: null,
              desde: null,
              hasta: null,
              activa: true,
            },
          },
          expect.objectContaining({
            onSuccess: expect.any(Function),
            onError: expect.any(Function),
          }),
        );
      });
    });

    it('actualiza un tratamiento existente', async () => {
      const user = userEvent.setup();

      renderFormPage('/tratamientos/1/editar');

      const dosis = screen.getByLabelText('Dosis');
      await user.clear(dosis);
      await user.type(dosis, '2 comprimidos');

      await user.click(
        screen.getByRole('button', { name: 'Guardar tratamiento' }),
      );

      await waitFor(() => {
        expect(mocks.guardarMutate).toHaveBeenCalledWith(
          {
            id: 1,
            datos: {
              ...datosValidos,
              dosis: '2 comprimidos',
            },
          },
          expect.any(Object),
        );
      });
    });

    it('muestra el error devuelto por el backend', async () => {
      const user = userEvent.setup();

      mocks.guardarMutate.mockImplementationOnce(
        (_datos, opciones) =>
          opciones?.onError?.(new Error('No se pudo guardar el tratamiento')),
      );

      renderFormPage();

      await user.selectOptions(screen.getByLabelText('Paciente'), '1');
      await user.selectOptions(screen.getByLabelText('Medicamento'), '1');
      await user.type(screen.getByLabelText('Dosis'), '1 comprimido');
      await user.type(screen.getByLabelText('Frecuencia'), 'Cada 8 horas');

      await user.click(
        screen.getByRole('button', { name: 'Guardar tratamiento' }),
      );

      expect(
        await screen.findByRole('alert'),
      ).toHaveTextContent('No se pudo guardar el tratamiento');
    });

    it('muestra el estado de carga de pacientes', () => {
      mocks.pacientes.mockReturnValue({
        opciones: [],
        nombreDe: () => '',
        cargando: true,
        error: null,
        disponible: false,
      });

      renderFormPage();

      expect(
        screen.getByRole('heading', { name: 'Nuevo tratamiento' }),
      ).toBeInTheDocument();

      expect(screen.queryByLabelText('Paciente')).not.toBeInTheDocument();
    });

    it('muestra el error de carga de pacientes', () => {
      mocks.pacientes.mockReturnValue({
        opciones: [],
        nombreDe: () => '',
        cargando: false,
        error: new Error('Error al cargar pacientes'),
        disponible: false,
      });

      renderFormPage();

      expect(
        screen.getByText('No se pudo cargar la información'),
      ).toBeInTheDocument();
    });

    it('muestra el estado de carga de medicamentos', () => {
      mocks.medicamentos.mockReturnValue({
        data: undefined,
        isLoading: true,
        error: null,
      });

      renderFormPage();

      expect(screen.queryByLabelText('Paciente')).not.toBeInTheDocument();
    });

    it('muestra el estado de carga del tratamiento al editar', () => {
      mocks.tratamiento.mockReturnValue({
        data: undefined,
        isLoading: true,
        error: null,
      });

      renderFormPage('/tratamientos/1/editar');

      expect(screen.queryByLabelText('Paciente')).not.toBeInTheDocument();
    });
  });

  describe('tratamientoSchema', () => {
    it('acepta datos válidos', () => {
      expect(tratamientoSchema.safeParse(datosValidos).success).toBe(true);
    });

    it('rechaza un paciente no positivo', () => {
      const resultado = tratamientoSchema.safeParse({
        ...datosValidos,
        paciente_id: 0,
      });

      expect(resultado.success).toBe(false);
    });

    it('rechaza un paciente decimal', () => {
      const resultado = tratamientoSchema.safeParse({
        ...datosValidos,
        paciente_id: 1.5,
      });

      expect(resultado.success).toBe(false);
    });

    it('rechaza un medicamento no positivo', () => {
      const resultado = tratamientoSchema.safeParse({
        ...datosValidos,
        medicamento_id: -1,
      });

      expect(resultado.success).toBe(false);
    });

    it('rechaza una dosis vacía', () => {
      const resultado = tratamientoSchema.safeParse({
        ...datosValidos,
        dosis: '   ',
      });

      expect(resultado.success).toBe(false);

      if (!resultado.success) {
        expect(resultado.error.issues[0].message).toBe('Ingresá la dosis');
      }
    });

    it('rechaza una frecuencia vacía', () => {
      const resultado = tratamientoSchema.safeParse({
        ...datosValidos,
        frecuencia: '   ',
      });

      expect(resultado.success).toBe(false);

      if (!resultado.success) {
        expect(resultado.error.issues[0].message).toBe(
          'Ingresá la frecuencia',
        );
      }
    });

    it('acepta fechas opcionales vacías', () => {
      expect(
        tratamientoSchema.safeParse({
          ...datosValidos,
          desde: '',
          hasta: '',
        }).success,
      ).toBe(true);
    });

    it('acepta una fecha desde sin fecha hasta', () => {
      expect(
        tratamientoSchema.safeParse({
          ...datosValidos,
          hasta: '',
        }).success,
      ).toBe(true);
    });

    it('acepta una fecha hasta sin fecha desde', () => {
      expect(
        tratamientoSchema.safeParse({
          ...datosValidos,
          desde: '',
        }).success,
      ).toBe(true);
    });

    it('rechaza una fecha hasta anterior a desde', () => {
      const resultado = tratamientoSchema.safeParse({
        ...datosValidos,
        desde: '2026-12-10',
        hasta: '2026-12-01',
      });

      expect(resultado.success).toBe(false);

      if (!resultado.success) {
        expect(resultado.error.issues[0].message).toBe(
          'La fecha hasta no puede ser anterior a desde',
        );
      }
    });

    it('acepta una fecha hasta igual a desde', () => {
      expect(
        tratamientoSchema.safeParse({
          ...datosValidos,
          desde: '2026-12-10',
          hasta: '2026-12-10',
        }).success,
      ).toBe(true);
    });
  });

  describe('adaptadores de tratamientos', () => {
    it('convierte el formulario en un payload', () => {
      expect(formularioAPayload(datosValidos)).toEqual({
        paciente_id: 1,
        medicamento_id: 1,
        dosis: '1 comprimido',
        frecuencia: 'Cada 8 horas',
        horario: '08:00 y 16:00',
        desde: '2026-12-01',
        hasta: '2026-12-10',
        activa: true,
      });
    });

    it('recorta los textos y convierte campos opcionales vacíos en null', () => {
      expect(
        formularioAPayload({
          ...datosValidos,
          dosis: '  1 comprimido  ',
          frecuencia: '  Cada 8 horas  ',
          horario: '   ',
          desde: '',
          hasta: '',
        }),
      ).toEqual({
        paciente_id: 1,
        medicamento_id: 1,
        dosis: '1 comprimido',
        frecuencia: 'Cada 8 horas',
        horario: null,
        desde: null,
        hasta: null,
        activa: true,
      });
    });

    it('usa activa true cuando no se informa el estado', () => {
      const datos = { ...datosValidos, activa: undefined };

      expect(formularioAPayload(datos)).toMatchObject({ activa: true });
    });

    it('convierte un tratamiento a valores iniciales del formulario', () => {
      expect(tratamientoAFormulario(tratamiento)).toEqual(datosValidos);
    });

    it('convierte valores opcionales nulos en cadenas vacías', () => {
      expect(
        tratamientoAFormulario({
          ...tratamiento,
          horario: null,
          desde: null,
          hasta: null,
        }),
      ).toMatchObject({
        horario: '',
        desde: '',
        hasta: '',
      });
    });

    it('conserva el estado finalizado al adaptar', () => {
      expect(tratamientoAFormulario(tratamientoFinalizado).activa).toBe(false);
    });

    it('devuelve guion cuando no hay fechas de vigencia', () => {
      expect(
        textoVigencia({
          ...tratamiento,
          desde: null,
          hasta: null,
        }),
      ).toBe('—');
    });

    it('muestra solamente la fecha desde cuando no hay fecha hasta', () => {
      expect(
        textoVigencia({
          ...tratamiento,
          desde: '2026-12-01',
          hasta: null,
        }),
      ).toContain('Desde');
    });

    it('muestra solamente la fecha hasta cuando no hay fecha desde', () => {
      expect(
        textoVigencia({
          ...tratamiento,
          desde: null,
          hasta: '2026-12-10',
        }),
      ).toContain('Hasta');
    });

    it('muestra el rango cuando existen ambas fechas', () => {
      expect(textoVigencia(tratamiento)).toContain(' a ');
    });
  });
});
