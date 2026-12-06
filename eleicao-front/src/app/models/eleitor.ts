export interface Eleitor {
  id: number;
  nome: string;
  cpf: string;
  tituloEleitor: string;
  dataNascimento: string;
}

export interface DadosEleitor {
  nome: string;
  cpf: string;
  tituloEleitor: string;
  dataNascimento: string;
}

export interface NovoEleitor extends DadosEleitor {
  login: string;
  senha: string;
}
