// CAMADA: Service
// RESPONSABILIDADE: casos de uso dos profissionais; coordena Mapper e Repository. Também monta a disponibilidade
//                   de um dia, combinando o expediente e as consultas (dado próprio) com o feriado nacional (BrasilAPI).
// REGRAS: nenhuma aqui. A disponibilidade do profissional é aplicada no ConsultaService (R2 e R6).
// ROTAS ATENDIDAS: as de /profissionais em docs/contrato-da-api.md, incluindo GET /profissionais/{id}/disponibilidade.
// SITUAÇÃO: implementada.
import { ProfissionalRequestDTO } from "../dto/ProfissionalRequestDTO";
import { ProfissionalResponseDTO } from "../dto/ProfissionalResponseDTO";
import { DisponibilidadeResponseDTO } from "../dto/DisponibilidadeResponseDTO";
import { ProfissionalMapper } from "../mapper/ProfissionalMapper";
import { ConsultaRepository } from "../repository/ConsultaRepository";
import { ProfissionalRepository } from "../repository/ProfissionalRepository";
import { paraHoraMinuto } from "./datas";
import { ProfissionalNaoEncontradoException } from "./exceptions/ProfissionalNaoEncontradoException";
import { FeriadoService } from "./FeriadoService";

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

export class ProfissionalService {
  constructor(
    private readonly repository: ProfissionalRepository,
    private readonly mapper: ProfissionalMapper,
    private readonly consultaRepository: ConsultaRepository,
    private readonly feriadoService: FeriadoService
  ) {}

  async criar(dto: ProfissionalRequestDTO): Promise<ProfissionalResponseDTO> {
    const salvo = await this.repository.save(this.mapper.toEntity(dto));
    return this.mapper.toResponse(salvo);
  }

  async listar(): Promise<ProfissionalResponseDTO[]> {
    return (await this.repository.findAll()).map((p) => this.mapper.toResponse(p));
  }

  async buscarPorId(id: number): Promise<ProfissionalResponseDTO> {
    const p = await this.repository.findById(id);
    if (!p) throw new ProfissionalNaoEncontradoException(id);
    return this.mapper.toResponse(p);
  }

  // `data` no formato AAAA-MM-DD (já validada pelo Controller).
  async disponibilidade(id: number, data: string): Promise<DisponibilidadeResponseDTO> {
    const p = await this.repository.findById(id);
    if (!p) throw new ProfissionalNaoEncontradoException(id);

    const [ano, mes, dia] = data.split("-").map(Number);
    const inicioDia = new Date(ano, mes - 1, dia);
    const fimDia = new Date(ano, mes - 1, dia + 1);
    const diaDaSemana = inicioDia.getDay();

    // dado próprio (banco) e dado externo (BrasilAPI) buscados ao mesmo tempo
    const [consultas, verificacao] = await Promise.all([
      this.consultaRepository.findAgendadasDoProfissionalNoPeriodo(p.id, inicioDia, fimDia),
      this.feriadoService.verificar(data)
    ]);

    const atende = p.diasAtendimento.split(",").map(Number).includes(diaDaSemana);
    const feriado = verificacao.feriado ? { nome: verificacao.feriado.nome } : null;

    return {
      profissionalId: p.id,
      profissional: p.nome,
      data,
      diaDaSemana: DIAS[diaDaSemana],
      atende,
      expediente: { horaInicio: p.horaInicio.slice(0, 5), horaFim: p.horaFim.slice(0, 5) },
      horariosOcupados: consultas.map((c) => ({
        inicio: paraHoraMinuto(c.dataHora),
        fim: paraHoraMinuto(new Date(c.dataHora.getTime() + c.duracaoMinutos * 60_000))
      })),
      feriado,
      verificacaoFeriado: verificacao.status,
      disponivel: atende && feriado === null,
      ...(verificacao.status === "indisponivel"
        ? { aviso: "Não foi possível consultar os feriados nacionais agora; a disponibilidade considera só o expediente do profissional." }
        : {})
    };
  }
}
