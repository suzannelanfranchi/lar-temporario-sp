🇧🇷 [Leia em português](README.md)

# 🐾 Lar Temporário SP

A mobile app that connects **people who found an animal on the street** with **volunteers and NGOs who can offer temporary foster care**, in the city of São Paulo, Brazil.

> **Interactive prototype demo:** https://suzannelanfranchi.github.io/lar-temporario-sp/
> (code in [`docs/index.html`](docs/index.html); it simulates the full flow, including chat, commitment agreement and weekly follow-up. The interface is in Portuguese.)

## The problem

People who rescue an animal usually look for a foster home in WhatsApp groups: with no filter by region, size or availability, and no way to tell whether the other person can be trusted. This app organizes that process.

## Features

| Feature | Prototype | App (code) |
|---|:---:|:---:|
| Volunteer profile (animal types, sizes, sex, accepted donations, Pix key) | ✅ | ✅ |
| Maximum foster duration, restrictions and a "pause" switch | ✅ | ✅ |
| Radius search (3 to 20 km) with filters | ✅ | ✅ |
| Help request with animal details and up to 3 photos | ✅ | ✅ |
| Lost pets board ("Procura-se") | ✅ | ✅ |
| "I found an animal" checklist | ✅ | ✅ |
| Share a request on WhatsApp | ✅ | ✅ |
| Phone verification (SMS) and verified-NGO badge | ✅ | ✅ |
| In-app chat with contact release | ✅ | 🔜 |
| Commitment agreement | ✅ | 🔜 |
| Weekly follow-up and ratings | ✅ | 🔜 |

## Design decisions

- **Privacy by default:** tables are locked down (row level security with no policies) and every access goes through specific SQL functions. Search returns only the neighborhood and the distance, never coordinates, address or WhatsApp number.
- **Geographic search in the database:** PostGIS (`ST_DWithin`) with a GiST index.
- **Badges controlled by the server:** users cannot mark themselves as a "verified NGO"; only an administrator can change that field.
- **Donations stay outside the app:** volunteers only signal what they accept. This avoids handling payments and reduces the risk of scams.
- **Regional launch:** start in a few areas of São Paulo to build a critical mass of volunteers.

## Tech stack

React Native + Expo (TypeScript) · Supabase (Auth, Postgres, PostGIS, Storage) · expo-location · expo-image-picker

## Running the project

1. Create a project at [supabase.com](https://supabase.com) and run `supabase/schema.sql` in the SQL Editor.
2. Under **Authentication > Providers**: keep email enabled (turn off "Confirm email" for quick testing) and, for phone verification, configure an SMS provider under **Phone**.
3. Copy `.env.example` to `.env` and fill in the project URL and the `anon` key (Project Settings > API).
4. Install and run:
```bash
npm install
npx expo start
```
5. Open it on your phone with the **Expo Go** app.

## Approving an NGO badge (administrator)

In the Supabase SQL Editor:
```sql
select * from solicitacoes_ong where status = 'pendente';
update voluntarios set ong_confirmada = true where user_id = 'USER_ID';
update solicitacoes_ong set status = 'aprovada' where user_id = 'USER_ID';
```

## Project structure

```
App.tsx              tab navigation and session handling
lib/                 Supabase client, shared components and constants
screens/             Login, Buscar (search), PedidosHub (Requests, Procura-se, Achei),
                     Cadastro (profile), Verificacao (badges)
supabase/schema.sql  tables, access rules and functions
docs/index.html      interactive prototype (GitHub Pages)
```

## Roadmap

In-app chat with contact release, commitment agreement, weekly follow-up with ratings, push notifications, report and block, account deletion, terms of use and a privacy policy (LGPD, the Brazilian data protection law).

## License

MIT
