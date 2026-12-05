import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import MedicamentosPage from '@/features/medicamentos/pages/MedicamentosPage';
import { MedicamentoFormModal } from '@/features/medicamentos/components/MedicamentoFormModal';
import { medicamentoSchema } from '@/features/medicamentos/validators/medicamento.validator';

const mocks = vi.hoisted(() => ({
  rol: 'administrador' as string | null,
  listarPaginado: vi.fn(),
  guardarMutate: vi.fn(),
  eliminarMutate: vi.fn(),
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ rol: mocks.rol }),
}));

vi.mock('@/core/permissions/roles', () => ({
  tieneRol: (rol: string | null, permitidos: string[]) =>
    rol !== null && permitidos.includes(rol),
}));

vi.mock('@/features/medicamentos/hooks/useMedicamentos', () => ({
  useMedicamentosPaginado: (filtros: unknown) => ({
    data: mocks.listarPaginado(filtros),
    isLoading: false,
    error: null,
  }),
  useGuardarMedicamento: () => ({
    mutate: mocks.guardarMutate,
    isPending: false,
  }),
  useEliminarMedicamento: () => ({
    mutate: mocks.eliminarMutate,
    isPending: false,
  }),
}));

vi.mock('@/shared/components/BotonExportar', () => ({
  BotonExportar: () => <button type="button">Exportar</button>,
}));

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

const datosValidos = {
  nombre: 'Amoxicilina',
  presentacion: 'Cápsulas 500 mg',
  cantidad: 16,
};

function crearRespuesta(
  datos = [medicamento, segundoMedicamento],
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
  return render(<MedicamentosPage />);
}

function renderModal(
  props: Partial<React.ComponentProps<typeof MedicamentoFormModal>> = {},
) {
  const onCerrar = vi.fn();
  const onEnviar = vi.fn();

  render(
    <MedicamentoFormModal
      abierto
      medicamento={null}
      enviando={false}
      error={null}
      onCerrar={onCerrar}
      onEnviar={onEnviar}
      {...props}
    />,
  );

  return { onCerrar, onEnviar };
}

describe('Medicamentos', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.rol = 'administrador';
    mocks.listarPaginado.mockReturnValue(crearRespuesta());

    mocks.guardarMutate.mockImplementation(
      (_datos, opciones) => opciones?.onSuccess?.(),
    );

    mocks.eliminarMutate.mockImplementation(
      (_id, opciones) => opciones?.onSuccess?.(),
    );
  });

  describe('MedicamentosPage', () => {
    it('muestra el encabezado y la descripción', () => {
      renderListado();

      expect(
        screen.getByRole('heading', { name: 'Medicamentos' }),
      ).toBeInTheDocument();

      expect(
        screen.getByText('Catálogo que se usa al indicar tratamientos.'),
      ).toBeInTheDocument();
    });

    it('muestra los medicamentos y sus datos', () => {
      renderListado();

      expect(screen.getByText('Paracetamol')).toBeInTheDocument();
      expect(screen.getByText('Comprimidos 500 mg')).toBeInTheDocument();
      expect(screen.getByText('Ibuprofeno')).toBeInTheDocument();
      expect(screen.getByText('Comprimidos 400 mg')).toBeInTheDocument();
    });

    it('muestra el total de medicamentos encontrados', () => {
      renderListado();

      expect(
        screen.getByText('Se encontraron 2 medicamentos.'),
      ).toBeInTheDocument();
    });

    it('muestra el singular cuando hay un solo medicamento', () => {
      mocks.listarPaginado.mockReturnValue(
        crearRespuesta([medicamento], 1),
      );

      renderListado();

      expect(
        screen.getByText('Se encontraron 1 medicamento.'),
      ).toBeInTheDocument();
    });

    it('permite crear medicamentos al administrador', () => {
      renderListado();

      expect(
        screen.getByRole('button', { name: 'Nuevo medicamento' }),
      ).toBeInTheDocument();
    });

    it('permite crear medicamentos a secretaria', () => {
      mocks.rol = 'secretaria';

      renderListado();

      expect(
        screen.getByRole('button', { name: 'Nuevo medicamento' }),
      ).toBeInTheDocument();
    });

    it('no permite crear ni editar a cuidadora', () => {
      mocks.rol = 'cuidadora';

      renderListado();

      expect(
        screen.queryByRole('button', { name: 'Nuevo medicamento' }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole('button', { name: 'Editar' }),
      ).not.toBeInTheDocument();
    });

    it('no permite crear ni editar a familiar', () => {
      mocks.rol = 'familiar';

      renderListado();

      expect(
        screen.queryByRole('button', { name: 'Nuevo medicamento' }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole('button', { name: 'Editar' }),
      ).not.toBeInTheDocument();
    });

    it('no muestra acciones cuando no hay rol', () => {
      mocks.rol = null;

      renderListado();

      expect(
        screen.queryByRole('button', { name: 'Nuevo medicamento' }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole('button', { name: 'Editar' }),
      ).not.toBeInTheDocument();
    });

    it('permite editar al administrador', () => {
      renderListado();

      expect(
        screen.getAllByRole('button', { name: 'Editar' }),
      ).toHaveLength(2);
    });

    it('permite editar a secretaria', () => {
      mocks.rol = 'secretaria';

      renderListado();

      expect(
        screen.getAllByRole('button', { name: 'Editar' }),
      ).toHaveLength(2);
    });

    it('permite eliminar al administrador', () => {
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

    it('no permite eliminar a otros roles', () => {
      mocks.rol = 'cuidadora';

      renderListado();

      expect(
        screen.queryByRole('button', { name: 'Eliminar' }),
      ).not.toBeInTheDocument();
    });

    it('envía los filtros iniciales al hook', () => {
      renderListado();

      expect(mocks.listarPaginado).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: undefined,
        sortBy: 'nombre',
        order: 'ASC',
      });
    });

    it('permite escribir una búsqueda', async () => {
      const user = userEvent.setup();

      renderListado();

      const buscador = screen.getByRole('textbox', {
        name: 'Buscar por nombre o presentación',
      });

      await user.type(buscador, 'Paracetamol');

      await waitFor(() => {
        expect(mocks.listarPaginado).toHaveBeenLastCalledWith({
          page: 1,
          limit: 10,
          search: 'Paracetamol',
          sortBy: 'nombre',
          order: 'ASC',
        });
      });
    });

    it('abre el formulario para crear un medicamento', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(
        screen.getByRole('button', { name: 'Nuevo medicamento' }),
      );

      expect(
        screen.getByRole('dialog', { name: 'Nuevo medicamento' }),
      ).toBeInTheDocument();
    });

    it('abre el formulario con los datos del medicamento seleccionado', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(screen.getAllByRole('button', { name: 'Editar' })[0]);

      expect(
        screen.getByRole('dialog', { name: 'Editar medicamento' }),
      ).toBeInTheDocument();

      expect(screen.getByLabelText('Nombre')).toHaveValue('Paracetamol');
      expect(screen.getByLabelText('Presentación')).toHaveValue(
        'Comprimidos 500 mg',
      );
      expect(screen.getByLabelText('Cantidad')).toHaveValue(20);
    });

    it('guarda un medicamento nuevo', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(
        screen.getByRole('button', { name: 'Nuevo medicamento' }),
      );

      await user.type(screen.getByLabelText('Nombre'), datosValidos.nombre);
      await user.type(
        screen.getByLabelText('Presentación'),
        datosValidos.presentacion,
      );
      await user.type(
        screen.getByLabelText('Cantidad'),
        String(datosValidos.cantidad),
      );

      await user.click(
        screen.getByRole('button', { name: 'Guardar medicamento' }),
      );

      await waitFor(() => {
        expect(mocks.guardarMutate).toHaveBeenCalledWith(
          {
            id: undefined,
            datos: datosValidos,
          },
          expect.objectContaining({
            onSuccess: expect.any(Function),
            onError: expect.any(Function),
          }),
        );
      });
    });

    it('actualiza un medicamento existente', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(screen.getAllByRole('button', { name: 'Editar' })[0]);

      const nombre = screen.getByLabelText('Nombre');

      await user.clear(nombre);
      await user.type(nombre, 'Paracetamol actualizado');

      await user.click(
        screen.getByRole('button', { name: 'Guardar medicamento' }),
      );

      await waitFor(() => {
        expect(mocks.guardarMutate).toHaveBeenCalledWith(
          {
            id: medicamento.id,
            datos: {
              nombre: 'Paracetamol actualizado',
              presentacion: medicamento.presentacion,
              cantidad: medicamento.cantidad,
            },
          },
          expect.any(Object),
        );
      });
    });

    it('abre la confirmación antes de eliminar', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

      expect(
        screen.getByRole('dialog', { name: 'Eliminar medicamento' }),
      ).toBeInTheDocument();

      expect(
        screen.getByText(/¿Eliminar "Paracetamol"\?/),
      ).toBeInTheDocument();

      expect(mocks.eliminarMutate).not.toHaveBeenCalled();
    });

    it('elimina el medicamento al confirmar', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

      const botonesEliminar = screen.getAllByRole('button', {
        name: 'Eliminar',
      });

      await user.click(botonesEliminar[botonesEliminar.length - 1]);

      expect(mocks.eliminarMutate).toHaveBeenCalledWith(
        medicamento.id,
        expect.objectContaining({
          onSuccess: expect.any(Function),
          onError: expect.any(Function),
        }),
      );
    });

    it('permite cancelar la eliminación', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

      await user.click(
        screen.getByRole('button', { name: 'Cancelar' }),
      );

      expect(
        screen.queryByRole('dialog', { name: 'Eliminar medicamento' }),
      ).not.toBeInTheDocument();

      expect(mocks.eliminarMutate).not.toHaveBeenCalled();
    });

    it('muestra el error cuando falla la eliminación', async () => {
      const user = userEvent.setup();

      mocks.eliminarMutate.mockImplementationOnce(
        (_id, opciones) => opciones?.onError?.(new Error('No se pudo eliminar')),
      );

      renderListado();

      await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

      const botonesEliminar = screen.getAllByRole('button', {
        name: 'Eliminar',
      });

      await user.click(botonesEliminar[botonesEliminar.length - 1]);

      expect(
        await screen.findByText(/No se pudo eliminar/),
      ).toBeInTheDocument();
    });

    it('muestra el estado vacío cuando no hay medicamentos', () => {
      mocks.listarPaginado.mockReturnValue(crearRespuesta([], 0));

      renderListado();

      expect(
        screen.getByText('Todavía no hay medicamentos cargados.'),
      ).toBeInTheDocument();
    });

    it('muestra un mensaje vacío cuando la búsqueda no tiene coincidencias', async () => {
      const user = userEvent.setup();

      mocks.listarPaginado.mockReturnValue(crearRespuesta([], 0));

      renderListado();

      await user.type(
        screen.getByRole('textbox', {
          name: 'Buscar por nombre o presentación',
        }),
        'Inexistente',
      );

      expect(
        await screen.findByText(
          'Ningún medicamento coincide con la búsqueda.',
        ),
      ).toBeInTheDocument();
    });

    it('deshabilita la impresión cuando no hay medicamentos', () => {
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
        expect.stringContaining('Reporte de medicamentos'),
      );
      expect(ventana.document.write).toHaveBeenCalledWith(
        expect.stringContaining('Paracetamol'),
      );

      abrirVentana.mockRestore();
    });

    it('muestra una alerta si no puede abrir la ventana de impresión', async () => {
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

    it('muestra la paginación cuando hay más de una página', () => {
      mocks.listarPaginado.mockReturnValue(
        crearRespuesta([medicamento], 11, 2),
      );

      renderListado();

      expect(screen.getByText('Página 1 de 2')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Anterior' }),
      ).toBeDisabled();
      expect(
        screen.getByRole('button', { name: 'Siguiente' }),
      ).toBeEnabled();
    });

    it('permite avanzar a la página siguiente', async () => {
      const user = userEvent.setup();

      mocks.listarPaginado.mockReturnValue(
        crearRespuesta([medicamento], 11, 2),
      );

      renderListado();

      await user.click(screen.getByRole('button', { name: 'Siguiente' }));

      expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 }),
      );
    });
  });

  describe('MedicamentoFormModal', () => {
    it('muestra los campos del formulario', () => {
      renderModal();

      expect(screen.getByLabelText('Nombre')).toBeInTheDocument();
      expect(screen.getByLabelText('Presentación')).toBeInTheDocument();
      expect(screen.getByLabelText('Cantidad')).toBeInTheDocument();
    });

    it('muestra el título de alta', () => {
      renderModal();

      expect(
        screen.getByRole('heading', { name: 'Nuevo medicamento' }),
      ).toBeInTheDocument();
    });

    it('muestra los datos al editar', () => {
      renderModal({ medicamento });

      expect(
        screen.getByRole('heading', { name: 'Editar medicamento' }),
      ).toBeInTheDocument();

      expect(screen.getByLabelText('Nombre')).toHaveValue('Paracetamol');
      expect(screen.getByLabelText('Presentación')).toHaveValue(
        'Comprimidos 500 mg',
      );
      expect(screen.getByLabelText('Cantidad')).toHaveValue(20);
    });

    it('envía los datos válidos', async () => {
      const user = userEvent.setup();
      const { onEnviar } = renderModal();

      await user.type(screen.getByLabelText('Nombre'), datosValidos.nombre);
      await user.type(
        screen.getByLabelText('Presentación'),
        datosValidos.presentacion,
      );
      await user.type(
        screen.getByLabelText('Cantidad'),
        String(datosValidos.cantidad),
      );

      await user.click(
        screen.getByRole('button', { name: 'Guardar medicamento' }),
      );

      await waitFor(() => {
        expect(onEnviar.mock.calls[0][0]).toEqual(datosValidos);
      });
    });

    it('muestra errores si se envía vacío', async () => {
      const user = userEvent.setup();
      const { onEnviar } = renderModal();

      await user.click(
        screen.getByRole('button', { name: 'Guardar medicamento' }),
      );

      expect(
        await screen.findByText('Ingresá el nombre del medicamento'),
      ).toBeInTheDocument();

      expect(
        screen.getByText('Ingresá la presentación'),
      ).toBeInTheDocument();

      expect(onEnviar).not.toHaveBeenCalled();
    });

    it('muestra el error recibido del servidor', () => {
      renderModal({ error: 'No se pudo guardar el medicamento' });

      expect(screen.getByRole('alert')).toHaveTextContent(
        'No se pudo guardar el medicamento',
      );
    });

    it('deshabilita el botón mientras está enviando', () => {
      renderModal({ enviando: true });

      expect(
        screen.getByRole('button', { name: 'Guardando…' }),
      ).toBeDisabled();
    });

    it('permite cancelar el formulario', async () => {
      const user = userEvent.setup();
      const { onCerrar } = renderModal();

      await user.click(screen.getByRole('button', { name: 'Cancelar' }));

      expect(onCerrar).toHaveBeenCalledOnce();
    });
  });

  describe('medicamentoSchema', () => {
    it('acepta datos válidos', () => {
      expect(medicamentoSchema.safeParse(datosValidos).success).toBe(true);
    });

    it('rechaza un nombre vacío', () => {
      const resultado = medicamentoSchema.safeParse({
        ...datosValidos,
        nombre: '   ',
      });

      expect(resultado.success).toBe(false);

      if (!resultado.success) {
        expect(resultado.error.issues[0].message).toBe(
          'Ingresá el nombre del medicamento',
        );
      }
    });

    it('rechaza una presentación vacía', () => {
      const resultado = medicamentoSchema.safeParse({
        ...datosValidos,
        presentacion: '   ',
      });

      expect(resultado.success).toBe(false);

      if (!resultado.success) {
        expect(resultado.error.issues[0].message).toBe(
          'Ingresá la presentación',
        );
      }
    });

    it('rechaza una cantidad que no sea entera', () => {
      const resultado = medicamentoSchema.safeParse({
        ...datosValidos,
        cantidad: 2.5,
      });

      expect(resultado.success).toBe(false);

      if (!resultado.success) {
        expect(resultado.error.issues[0].message).toBe(
          'Debe ser un número entero',
        );
      }
    });

    it('rechaza una cantidad igual a cero', () => {
      const resultado = medicamentoSchema.safeParse({
        ...datosValidos,
        cantidad: 0,
      });

      expect(resultado.success).toBe(false);

      if (!resultado.success) {
        expect(resultado.error.issues[0].message).toBe(
          'Debe ser mayor a 0',
        );
      }
    });

    it('rechaza una cantidad negativa', () => {
      const resultado = medicamentoSchema.safeParse({
        ...datosValidos,
        cantidad: -5,
      });

      expect(resultado.success).toBe(false);
    });

    it('rechaza una cantidad de tipo texto', () => {
      const resultado = medicamentoSchema.safeParse({
        ...datosValidos,
        cantidad: '10',
      });

      expect(resultado.success).toBe(false);
    });
  });
});
