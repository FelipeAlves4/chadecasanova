const MESSAGES: Record<string, string> = {
  'unavailable': 'Não foi possível conectar. Confira sua internet e tente de novo.',
  'permission-denied': 'Esta alteração não foi permitida. Atualize a página e tente de novo.',
  'resource-exhausted': 'O site recebeu muitos acessos hoje. Tente de novo mais tarde.',
  'not-found': 'Este item não existe mais. Atualize a página.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/invalid-email': 'Confira o endereço de e-mail.',
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/too-many-requests': 'Foram muitas tentativas. Aguarde alguns minutos e tente de novo.',
  'auth/network-request-failed': 'Não foi possível conectar. Confira sua internet e tente de novo.',
};

export function errorCode(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
}

export function errorMessage(error: unknown): string {
  return MESSAGES[errorCode(error)] ?? 'Algo não funcionou. Tente de novo em alguns instantes.';
}
