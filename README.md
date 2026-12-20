🇺🇸 [Read in English](README.en.md)

🇺🇸 [Read in English](README.en.md)

# 🐾 Lar Temporário SP

App mobile que conecta **quem achou um animal na rua** a **voluntários e ONGs que podem oferecer lar temporário**, na cidade de São Paulo.

> **Demo navegável do protótipo:** https://suzannelanfranchi.github.io/lar-temporario-sp/
> (código em [`docs/index.html`](docs/index.html), simula o fluxo completo, incluindo chat, termo e acompanhamento)

## O problema

Quem resgata um animal costuma procurar lar temporário em grupos de WhatsApp: sem filtro por região, porte ou disponibilidade, e sem saber se a pessoa é confiável. O app organiza isso.

## Funcionalidades

| Funcionalidade | Protótipo | App (código) |
|---|:---:|:---:|
| Cadastro de voluntário (tipos, portes, sexo, doações aceitas, Pix) | ✅ | ✅ |
| Duração máxima do lar, restrições e botão "pausar" | ✅ | ✅ |
| Busca por raio (3 a 20 km) com filtros | ✅ | ✅ |
| Pedido de ajuda com ficha do animal e até 3 fotos | ✅ | ✅ |
| Procura-se (animais perdidos) | ✅ | ✅ |
| Checklist "Achei um animal" | ✅ | ✅ |
| Compartilhar pedido pelo WhatsApp | ✅ | ✅ |
| Verificação de telefone (SMS) e selo de ONG confirmada | ✅ | ✅ |
| Chat interno com liberação de contato | ✅ | 🔜 |
| Termo de compromisso | ✅ | 🔜 |
| Acompanhamento semanal e avaliações | ✅ | 🔜 |

## Decisões de projeto

- **Privacidade por padrão:** as tabelas ficam fechadas (RLS sem políticas) e todo acesso passa por funções SQL específicas. A busca devolve só bairro e distância, nunca coordenadas, endereço ou WhatsApp.
- **Busca geográfica no banco:** PostGIS (`ST_DWithin`) com índice GiST.
- **Selos controlados pelo servidor:** o usuário não consegue marcar a si mesmo como "ONG confirmada"; só um administrador altera esse campo.
- **Doações fora do app:** o voluntário só sinaliza o que aceita. Isso evita processar pagamentos e reduz o risco de golpes.
- **Lançamento regional:** começar em poucas regiões de SP para criar densidade de voluntários.

## Tecnologias

React Native + Expo (TypeScript) · Supabase (Auth, Postgres, PostGIS, Storage) · expo-location · expo-image-picker

## Como rodar

1. Crie um projeto em [supabase.com](https://supabase.com) e execute `supabase/schema.sql` no SQL Editor.
2. Em **Authentication > Providers**: deixe e-mail ativo (desative "Confirm email" para testar rápido) e, para a verificação de telefone, configure o provedor de SMS em **Phone**.
3. Copie `.env.example` para `.env` e preencha a URL e a chave `anon` (Project Settings > API).
4. Instale e rode:
```bash
npm install
npx expo start
```
5. Abra no celular com o app **Expo Go**.

## Aprovar selo de ONG (administrador)

Pelo SQL Editor do Supabase:
```sql
select * from solicitacoes_ong where status = 'pendente';
update voluntarios set ong_confirmada = true where user_id = 'ID_DO_USUARIO';
update solicitacoes_ong set status = 'aprovada' where user_id = 'ID_DO_USUARIO';
```

## Estrutura

```
App.tsx              navegação por abas e controle de sessão
lib/                 cliente Supabase, componentes e constantes
screens/             Login, Buscar, PedidosHub (Pedidos, Procura, Achei), Cadastro, Verificacao
supabase/schema.sql  tabelas, regras de acesso e funções
docs/index.html      protótipo navegável (GitHub Pages)
```

## Próximos passos

Chat com liberação de contato, termo de compromisso, acompanhamento semanal com avaliações, notificações push, denúncia e bloqueio, exclusão de conta, termos de uso e política de privacidade (LGPD).

## Licença

MIT
