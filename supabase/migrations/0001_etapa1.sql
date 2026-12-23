-- Etapa 1: documente, încasări/plăți, import Uber. Sumele sunt în bani (bigint).
create table pfa (
  id uuid primary key default gen_random_uuid(),
  nume text not null,
  cif text not null,            -- 25267322 (fără RO)
  cod_tva_ue text,              -- RO52331643, doar operațiuni intracomunitare
  adresa text,
  created_at timestamptz not null default now()
);

create table reguli_fiscale (
  an int not null,
  cheie text not null,
  valoare text not null,
  sursa text,
  verificat_la date,
  primary key (an, cheie)
);

create table parteneri (
  id uuid primary key default gen_random_uuid(),
  nume text not null,
  tip text not null check (tip in ('client','furnizor')),
  cod_fiscal text,
  tara text not null default 'RO',
  cod_tva_ue text
);

create table importuri (
  id uuid primary key default gen_random_uuid(),
  nume_fisier text not null,
  hash text not null unique,    -- același fișier încărcat de două ori nu creează documente noi
  tip text not null,
  rezultat jsonb,
  created_at timestamptz not null default now()
);

create table facturi_emise (
  id uuid primary key default gen_random_uuid(),
  serie text not null,
  numar int not null,
  data date not null,
  client_id uuid references parteneri(id),
  client_nume text,
  net_bani bigint not null,
  tva_afisat_bani bigint not null default 0,
  total_bani bigint not null,
  moneda text not null default 'RON',
  sursa text not null check (sursa in ('uber','manual','spv')),
  fisier_path text,
  import_id uuid references importuri(id),
  unique (serie, numar)
);

create table cheltuieli (
  id uuid primary key default gen_random_uuid(),
  furnizor_id uuid references parteneri(id),
  tip_doc text not null,        -- factura, bon fiscal, ...
  numar text,
  data date not null,
  valoare_bani bigint not null,
  moneda text not null default 'RON',
  categorie text,
  procent_deductibil int not null default 100,
  taxare_inversa boolean not null default false,
  fisier_path text,
  import_id uuid references importuri(id),
  unique (furnizor_id, numar)
);

create table miscari (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  suma_bani bigint not null,    -- pozitiv = încasare, negativ = plată
  cont text not null check (cont in ('casa','banca')),
  tip text not null,
  descriere text
);

create table alocari (
  id uuid primary key default gen_random_uuid(),
  miscare_id uuid not null references miscari(id) on delete cascade,
  factura_id uuid references facturi_emise(id),
  cheltuiala_id uuid references cheltuieli(id),
  suma_bani bigint not null,
  check ((factura_id is null) <> (cheltuiala_id is null))
);

create table rapoarte_z (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  casa text,
  numar text,
  nr_bonuri int,
  valoare_bani bigint not null
);

create table uber_saptamani (
  id uuid primary key default gen_random_uuid(),
  perioada_start date not null,
  perioada_end date not null,
  sold_initial_bani bigint not null,
  castiguri_bani bigint not null,
  numerar_bani bigint not null,
  transfer_banca_bani bigint not null,
  sold_final_bani bigint not null,
  import_id uuid references importuri(id),
  unique (perioada_start, perioada_end)
);

create table uber_curse (
  id uuid primary key default gen_random_uuid(),
  saptamana_id uuid not null references uber_saptamani(id) on delete cascade,
  ora timestamptz not null,
  tip text not null,
  castig_bani bigint not null,
  numerar_bani bigint not null default 0,
  factura_id uuid references facturi_emise(id)
);
