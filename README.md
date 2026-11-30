# SIIME — Sistema Integrado de Informações Médicas

O **SIIME** é um projeto estudantil que propõe uma plataforma digital para
organizar informações médicas e facilitar sua consulta em situações nas quais
o paciente não consiga informar seus próprios dados de saúde.

Esta versão é uma **demonstração acadêmica**, desenvolvida para apresentar a
proposta e suas principais funcionalidades. Ela não é um sistema hospitalar,
não possui integração com instituições de saúde e não deve ser utilizada para
armazenar ou consultar dados médicos reais.

## Funcionalidades da demonstração

- **Cadastro:** preenchimento de uma ficha de paciente com dados fictícios.
- **Login:** entrada na demonstração.
- **Dashboard:** visualização resumida das informações do paciente.
- **Ficha médica:** consulta e edição dos dados cadastrados.
- **QR Code:** acesso à ficha emergencial demonstrativa correspondente.
- **Painel profissional:** localização de pacientes pelo CPF de demonstração,
  com ou sem pontuação.

> A disponibilidade e o comportamento de cada funcionalidade dependem da
> implementação presente nesta versão do código.

## Identidade visual

A demonstração preserva a identidade visual do SIIME, incluindo sua paleta de
cores, logotipo, estilo médico, cartões de informação e navegação por menu
lateral.

## Tecnologias

A implementação foi planejada com:

- HTML
- CSS
- JavaScript
- Armazenamento local do navegador para os dados da demonstração

Consulte os arquivos do projeto para confirmar os recursos efetivamente
implementados nesta versão.

## Como executar

1. Clone ou baixe este repositório.
2. Abra a pasta do projeto.
3. Inicie um servidor local simples na pasta, caso o projeto utilize módulos
   JavaScript ou recursos que não funcionem diretamente ao abrir o arquivo.
4. Acesse o endereço local indicado pelo servidor no navegador.

Se o projeto possuir instruções específicas de execução ou dependências,
consulte os arquivos de configuração e atualize esta seção para refletir o
procedimento definitivo.

## Dados e limitações

- Utilize somente dados fictícios na demonstração.
- O armazenamento local não equivale a um banco de dados compartilhado.
- Dados salvos no navegador não são automaticamente sincronizados entre
  dispositivos.
- O acesso por QR Code em outro dispositivo depende de uma implementação que
  disponibilize a ficha demonstrativa nesse ambiente.
- Esta versão não oferece garantias de segurança, disponibilidade ou
  integridade adequadas para uso clínico.

**O SIIME é um protótipo educacional. Não utilize suas informações como base
para decisões médicas ou atendimentos de emergência.**

## Autoria

Projeto desenvolvido por:

- Pedro Gabriel Abreu de Lima
- João Carlos de Sousa
- Luiz Gustavo da Silva Barros

**Instituição:** Escola Estadual Jêronimo Vingt Rosado Maia  
**Turma:** 9º ano B  
**Área temática:** Saúde e Tecnologia

## Licença e direitos autorais

**Todos os direitos reservados.**

O código-fonte, a documentação e os materiais originais deste projeto não
estão disponibilizados sob uma licença de código aberto. Consulte o arquivo
[`LICENSE.txt`](LICENSE.txt) para conhecer os termos de uso.

A visualização pública do repositório não concede permissão para copiar,
modificar, distribuir ou reutilizar o projeto sem autorização dos titulares
dos direitos.
