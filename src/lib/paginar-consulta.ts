const TAMANHO_PAGINA = 500;

/** A consulta deve aplicar uma ordenação estável antes de definir o intervalo. */
export async function paginarConsulta<T>(
  buscar: (inicio: number, fim: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const registros: T[] = [];
  for (;;) {
    const inicio = registros.length;
    const { data, error } = await buscar(inicio, inicio + TAMANHO_PAGINA - 1);
    if (error) throw error;
    if (!data?.length) return registros;
    registros.push(...data);
  }
}
