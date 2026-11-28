// CAMADA: Client (integração com serviço externo)
// RESPONSABILIDADE: consumir a BrasilAPI (GET https://brasilapi.com.br/api/feriados/v1/{ano}), pública e sem chave,
//                   e devolver os feriados nacionais já no formato do projeto. Tem timeout e valida o formato da resposta.
//                   Qualquer falha (rede, timeout, HTTP != 2xx, JSON ou formato inesperado) vira
//                   ServicoExternoIndisponivelException: quem decide o que fazer é o Service.
// REGRAS: nenhuma.
// ROTAS ATENDIDAS: usado pelo FeriadoService (GET /profissionais/{id}/disponibilidade e R6 de POST /consultas).
// SITUAÇÃO: implementado.

export interface Feriado {
  data: string; // AAAA-MM-DD
  nome: string;
}

export class ServicoExternoIndisponivelException extends Error {
  constructor(mensagem: string, causa?: unknown) {
    super(mensagem, { cause: causa });
    this.name = "ServicoExternoIndisponivelException";
  }
}

export interface FeriadoClient {
  buscarFeriadosNacionais(ano: number): Promise<Feriado[]>;
}

const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

export class BrasilApiFeriadoClient implements FeriadoClient {
  constructor(
    private readonly baseUrl: string = process.env.BRASILAPI_URL ?? "https://brasilapi.com.br",
    private readonly timeoutMs: number = Number(process.env.BRASILAPI_TIMEOUT_MS ?? 3000)
  ) {}

  async buscarFeriadosNacionais(ano: number): Promise<Feriado[]> {
    let corpo: unknown;
    try {
      // O AbortSignal.timeout cobre a chamada inteira, inclusive a leitura do corpo.
      const resposta = await fetch(`${this.baseUrl}/api/feriados/v1/${ano}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(this.timeoutMs)
      });
      if (!resposta.ok) throw new ServicoExternoIndisponivelException(`BrasilAPI respondeu HTTP ${resposta.status}`);
      corpo = await resposta.json();
    } catch (e) {
      if (e instanceof ServicoExternoIndisponivelException) throw e;
      if ((e as { name?: string })?.name === "TimeoutError") {
        throw new ServicoExternoIndisponivelException(`BrasilAPI não respondeu em ${this.timeoutMs} ms`, e);
      }
      throw new ServicoExternoIndisponivelException("Falha ao chamar a BrasilAPI (rede ou resposta ilegível)", e);
    }
    return this.converter(corpo);
  }

  // Aceita só o que o projeto usa (date e name) e rejeita qualquer formato diferente do esperado.
  private converter(corpo: unknown): Feriado[] {
    if (!Array.isArray(corpo)) throw new ServicoExternoIndisponivelException("BrasilAPI devolveu um formato inesperado");
    return corpo.map((item) => {
      const date = (item as { date?: unknown })?.date;
      const name = (item as { name?: unknown })?.name;
      if (typeof date !== "string" || !DATA_ISO.test(date) || typeof name !== "string") {
        throw new ServicoExternoIndisponivelException("BrasilAPI devolveu um feriado em formato inesperado");
      }
      return { data: date, nome: name };
    });
  }
}
