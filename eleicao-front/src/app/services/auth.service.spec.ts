import { sessaoDoToken } from './auth.service';

/** Monta um JWT falso (assinatura irrelevante: o front só lê o payload). */
function jwt(payload: object): string {
  const base64url = (obj: object) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${base64url({ alg: 'HS256' })}.${base64url(payload)}.assinatura`;
}

describe('sessaoDoToken', () => {
  it('lê id, perfil e expiração do payload', () => {
    const token = jwt({ sub: '7', perfil: 'ELEITOR', exp: 2000000000 });
    expect(sessaoDoToken(token)).toEqual({
      token,
      perfil: 'ELEITOR',
      usuarioId: 7,
      expiraEm: 2000000000 * 1000,
    });
  });

  it('rejeita perfil desconhecido', () => {
    expect(sessaoDoToken(jwt({ sub: '1', perfil: 'ADMIN', exp: 2000000000 }))).toBeNull();
  });

  it('rejeita token malformado', () => {
    expect(sessaoDoToken('nao-e-um-jwt')).toBeNull();
    expect(sessaoDoToken('a.%%%.c')).toBeNull();
  });
});
