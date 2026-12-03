// Configuração usada em desenvolvimento (ionic serve).
// `ng build --configuration production` troca este arquivo por environment.prod.ts.
//
// apiUrl: endereço da API do back-end. Use o IP da máquina na rede local (ipconfig),
// nunca "localhost": o celular não enxerga o localhost do computador.
// Mantenha o mesmo valor em environment.prod.ts.

export const environment = {
  production: false,
  apiUrl: 'http://192.168.0.7:8080/api',
};
