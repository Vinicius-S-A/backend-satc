// CAMADA: DTO
// RESPONSABILIDADE: JSON de saída de GET /profissionais/{id}/disponibilidade. Junta dado próprio (expediente e
//                   consultas do banco) com dado externo (feriado nacional da BrasilAPI).
// REGRAS: nenhuma.
// ROTAS ATENDIDAS: GET /profissionais/{id}/disponibilidade.
// SITUAÇÃO: implementada.
export interface DisponibilidadeResponseDTO {
  profissionalId: number;
  profissional: string;
  data: string;
  diaDaSemana: string;
  // dado próprio
  atende: boolean;
  expediente: { horaInicio: string; horaFim: string };
  horariosOcupados: { inicio: string; fim: string }[];
  // dado externo (BrasilAPI)
  feriado: { nome: string } | null;
  verificacaoFeriado: "confirmada" | "indisponivel";
  // resultado da combinação: atende nesse dia da semana e a data não é feriado nacional
  disponivel: boolean;
  // só aparece quando a BrasilAPI não pôde ser consultada
  aviso?: string;
}
