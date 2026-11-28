// CAMADA: Controller
// RESPONSABILIDADE: rotas HTTP de /profissionais. Valida o DTO, chama o Service e devolve status e corpo.
//                   Não importa nada de `model` e não decide nada do domínio.
// REGRAS: nenhuma (ficam no ProfissionalService).
// ROTAS ATENDIDAS: POST /profissionais, GET /profissionais, GET /profissionais/:id, GET /profissionais/:id/disponibilidade.
// SITUAÇÃO: implementada.
import { Request, Response, Router } from "express";
import { DisponibilidadeQuerySchema } from "../dto/DisponibilidadeQueryDTO";
import { ProfissionalRequestSchema } from "../dto/ProfissionalRequestDTO";
import { ProfissionalService } from "../service/ProfissionalService";
import { IdSchema, validar } from "./validar";

export class ProfissionalController {
  readonly router = Router();

  constructor(private readonly service: ProfissionalService) {
    this.router.post("/", (req, res) => this.criar(req, res));
    this.router.get("/", (req, res) => this.listar(req, res));
    this.router.get("/:id", (req, res) => this.buscarPorId(req, res));
    this.router.get("/:id/disponibilidade", (req, res) => this.disponibilidade(req, res));
  }

  private async criar(req: Request, res: Response) {
    const dto = validar(ProfissionalRequestSchema, req.body);
    res.status(201).json(await this.service.criar(dto));
  }

  private async listar(_req: Request, res: Response) {
    res.status(200).json(await this.service.listar());
  }

  private async buscarPorId(req: Request, res: Response) {
    const id = validar(IdSchema, req.params.id);
    res.status(200).json(await this.service.buscarPorId(id));
  }

  private async disponibilidade(req: Request, res: Response) {
    const id = validar(IdSchema, req.params.id);
    const { data } = validar(DisponibilidadeQuerySchema, req.query);
    res.status(200).json(await this.service.disponibilidade(id, data));
  }
}
