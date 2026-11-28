// CAMADA: DTO
// RESPONSABILIDADE: parâmetro de consulta (?data=AAAA-MM-DD) de GET /profissionais/{id}/disponibilidade, com as validações (Zod).
// REGRAS: nenhuma (só validação de campo).
// ROTAS ATENDIDAS: GET /profissionais/{id}/disponibilidade.
// SITUAÇÃO: implementada.
import { z } from "zod";

// A data precisa existir de verdade (2026-02-30 não passa) e estar entre 1900 e 2199, que é o intervalo da BrasilAPI.
function dataValida(iso: string): boolean {
  const [ano, mes, dia] = iso.split("-").map(Number);
  const d = new Date(ano, mes - 1, dia);
  return ano >= 1900 && ano <= 2199 && d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia;
}

export const DisponibilidadeQuerySchema = z.object({
  data: z
    .string({ required_error: "data é obrigatória" })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "data deve estar no formato AAAA-MM-DD")
    .refine(dataValida, "data inexistente ou fora do intervalo de 1900 a 2199")
});

export type DisponibilidadeQueryDTO = z.infer<typeof DisponibilidadeQuerySchema>;
