// Modelo do arquivo de configuração da API.
//
// O arquivo usado de verdade é api.config.ts (mesma pasta). Ele fica fora do Git,
// porque o IP muda de máquina para máquina. O `npm install` cria esse arquivo
// a partir deste modelo se ele ainda não existir; depois, é só trocar o IP.
//
// Use o IP da máquina que roda o back-end na rede local (ipconfig → Endereço IPv4),
// nunca "localhost": o celular não enxerga o localhost do computador.

export const API_URL = 'http://SEU-IP-AQUI:8080/api';
