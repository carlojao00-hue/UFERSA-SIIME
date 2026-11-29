# SIIME — demonstração com Firebase

Esta pasta contém uma versão de demonstração do SIIME integrada ao Firebase Authentication e ao Cloud Firestore. O visual das páginas foi preservado.

## Antes de publicar
1. Leia `LEIA-ME-FIREBASE.txt`.
2. Ative o provedor E-mail/senha no Firebase Authentication.
3. Publique as regras de `firestore.rules` no Firestore.
4. Crie previamente a conta profissional e o documento de autorização, conforme o guia.
5. Publique todos os arquivos desta pasta no mesmo site HTTPS.

## Logins
- Paciente: CPF e senha.
- Profissional: CRM e senha; conta criada previamente pelo administrador.

Os CPFs e CRMs são convertidos internamente em identificadores de autenticação fictícios terminados em `.invalid`. Esses identificadores não recebem e-mails; recuperação automática por e-mail não está implementada.

## Segurança e limites
O projeto é exclusivamente acadêmico e demonstrativo. Use somente dados fictícios. O QR Code publica uma ficha reduzida em `emergencyPublic`; qualquer pessoa com o link pode ler esses campos. A coleção `patients` não é pública. Não use este protótipo com dados reais nem o apresente como sistema médico de produção.
