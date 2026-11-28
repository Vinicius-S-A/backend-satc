// CAMADA: Service
// RESPONSABILIDADE: responder "esta data é feriado nacional?" usando o FeriadoClient (BrasilAPI).
//                   Guarda os feriados de cada ano em memória (não mudam durante o ano) e, se a BrasilAPI falhar,
//                   NÃO lança erro: devolve `indisponivel` e pausa novas chamadas por 60 s, para um serviço fora do ar
//                   não deixar cada requisição esperando o timeout.
// REGRAS: nenhuma (R6 é aplicada no ConsultaService, a partir do que este service informa).
// ROTAS ATENDIDAS: usado por GET /profissionais/{id}/disponibilidade e POST /consultas.
// SITUAÇÃO: implementada.
import { Feriado, FeriadoClient } from "../client/FeriadoClient";

export type VerificacaoFeriado =
  | { status: "confirmada"; feriado: Feriado | null }
  | { status: "indisponivel"; feriado: null };

const PAUSA_APOS_FALHA_MS = 60_000;

export class FeriadoService {
  private readonly porAno = new Map<number, Feriado[]>();
  private falhouEm: number | null = null;

  constructor(
    private readonly client: FeriadoClient,
    private readonly agora: () => number = Date.now
  ) {}

  // `data` no formato AAAA-MM-DD.
  async verificar(data: string): Promise<VerificacaoFeriado> {
    const feriados = await this.feriadosDo(Number(data.slice(0, 4)));
    if (!feriados) return { status: "indisponivel", feriado: null };
    return { status: "confirmada", feriado: feriados.find((f) => f.data === data) ?? null };
  }

  private async feriadosDo(ano: number): Promise<Feriado[] | null> {
    const guardados = this.porAno.get(ano);
    if (guardados) return guardados;
    if (this.falhouEm !== null && this.agora() - this.falhouEm < PAUSA_APOS_FALHA_MS) return null;

    try {
      const feriados = await this.client.buscarFeriadosNacionais(ano);
      this.porAno.set(ano, feriados);
      this.falhouEm = null;
      return feriados;
    } catch (e) {
      this.falhouEm = this.agora();
      console.warn(`[feriados] BrasilAPI indisponível, seguindo sem a checagem: ${e instanceof Error ? e.message : e}`);
      return null;
    }
  }
}
