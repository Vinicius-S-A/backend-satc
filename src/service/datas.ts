// CAMADA: Service (apoio)
// RESPONSABILIDADE: formata datas no fuso do servidor, o mesmo que a R2 usa para dia da semana e expediente.
// REGRAS: nenhuma.
// ROTAS ATENDIDAS: usado por ConsultaService e ProfissionalService.
// SITUAÇÃO: implementada.
const dois = (n: number) => String(n).padStart(2, "0");

export const paraDataIso = (d: Date): string => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
export const paraHoraMinuto = (d: Date): string => `${dois(d.getHours())}:${dois(d.getMinutes())}`;
export const paraDataBr = (iso: string): string => iso.split("-").reverse().join("/");
