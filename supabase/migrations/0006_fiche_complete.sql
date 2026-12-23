-- Fiche complète d'un lieu, et propositions des membres pour la compléter.
-- À exécuter une seule fois dans l'éditeur SQL de Supabase, après 0005.

alter table public.lieux
  add column salle boolean not null default false,
  add column saveurs text[] not null default '{}',
  add column ambiances text[] not null default '{}'
    check (ambiances <@ array['calme', 'festive', 'musique', 'match', 'jeux']),
  add column services text[] not null default '{}'
    check (services <@ array['boissons', 'cocktails', 'restauration', 'desserts', 'reservation', 'parking']),
  add column paiements text[] not null default '{}'
    check (paiements <@ array['carte', 'sans_contact', 'especes', 'titres_restaurant']),
  -- Chicha avec tabac, sans tabac, ou les deux ; null = inconnu.
  add column tabac text check (tabac in ('avec', 'sans', 'les_deux')),
  -- Transports et stationnement, en texte libre.
  add column acces text check (char_length(acces) <= 200),
  add column site_web text check (site_web ~* '^https?://' and char_length(site_web) <= 500),
  add column reservation_url text check (reservation_url ~* '^https?://' and char_length(reservation_url) <= 500),
  add column instagram text check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  -- Dernière fois qu'un modérateur a validé les informations.
  add column verifie_le timestamptz;

-- Une liste de prix : [{ "libelle": texte, "prix": nombre positif }], 20 lignes au plus.
create or replace function public.prix_valides(p jsonb) returns boolean
language sql immutable set search_path = public as $$
  select case
    when p is null then true
    when jsonb_typeof(p) <> 'array' then false
    else jsonb_array_length(p) <= 20 and not exists (
      select 1 from jsonb_array_elements(p) e
      where jsonb_typeof(e -> 'libelle') is distinct from 'string'
        or jsonb_typeof(e -> 'prix') is distinct from 'number'
        or char_length(e ->> 'libelle') not between 1 and 60
        or (case when jsonb_typeof(e -> 'prix') = 'number' then (e ->> 'prix')::numeric else 0 end) not between 0.01 and 1000
    )
  end;
$$;

create table public.propositions_lieu (
  id uuid primary key default gen_random_uuid(),
  lieu_id uuid not null references public.lieux (id) on delete cascade,
  utilisateur_id uuid not null references public.utilisateurs (id) on delete cascade,
  -- Seulement les champs modifiés, avec les noms de colonnes de `lieux`.
  donnees jsonb not null default '{}'
    check (jsonb_typeof(donnees) = 'object' and char_length(donnees::text) <= 5000 and public.prix_valides(donnees -> 'prix')),
  photo text check (char_length(photo) <= 200),
  statut text not null default 'en_attente' check (statut in ('en_attente', 'acceptee', 'refusee')),
  cree_le timestamptz not null default now(),
  check (donnees <> '{}'::jsonb or photo is not null)
);

create index propositions_lieu_attente_idx on public.propositions_lieu (cree_le) where statut = 'en_attente';

create or replace function public.mes_propositions_du_jour() returns bigint
language sql stable security definer set search_path = public as $$
  select count(*) from public.propositions_lieu
  where utilisateur_id = auth.uid() and cree_le > now() - interval '24 hours';
$$;

alter table public.propositions_lieu enable row level security;

create policy "Voir ses propositions" on public.propositions_lieu for select
  using (utilisateur_id = auth.uid() or public.est_moderateur());
create policy "Membres majeurs proposent des informations" on public.propositions_lieu for insert
  with check (
    utilisateur_id = auth.uid()
    and statut = 'en_attente'
    and cree_le = now()
    and (photo is null or split_part(photo, '/', 1) = auth.uid()::text)
    and public.mes_propositions_du_jour() < 10
    and exists (select 1 from public.utilisateurs where id = auth.uid() and majeur_confirme)
  );

-- Décision d'un modérateur : accepter reporte les champs proposés sur la fiche.
create or replace function public.traiter_proposition(proposition uuid, accepter boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  p public.propositions_lieu;
  d jsonb;
begin
  if not public.est_moderateur() then
    raise exception 'Réservé aux modérateurs';
  end if;
  select * into p from public.propositions_lieu where id = proposition and statut = 'en_attente' for update;
  if not found then
    raise exception 'Cette proposition a déjà été traitée';
  end if;
  if accepter then
    d := p.donnees;
    update public.lieux l set
      prix = coalesce(d -> 'prix', l.prix),
      terrasse = coalesce((d ->> 'terrasse')::boolean, l.terrasse),
      salle = coalesce((d ->> 'salle')::boolean, l.salle),
      wifi = coalesce((d ->> 'wifi')::boolean, l.wifi),
      accessible_pmr = coalesce((d ->> 'accessible_pmr')::boolean, l.accessible_pmr),
      saveurs = case when d ? 'saveurs' then array(select jsonb_array_elements_text(d -> 'saveurs')) else l.saveurs end,
      ambiances = case when d ? 'ambiances' then array(select jsonb_array_elements_text(d -> 'ambiances')) else l.ambiances end,
      services = case when d ? 'services' then array(select jsonb_array_elements_text(d -> 'services')) else l.services end,
      paiements = case when d ? 'paiements' then array(select jsonb_array_elements_text(d -> 'paiements')) else l.paiements end,
      tabac = case when d ? 'tabac' then d ->> 'tabac' else l.tabac end,
      acces = case when d ? 'acces' then d ->> 'acces' else l.acces end,
      site_web = case when d ? 'site_web' then d ->> 'site_web' else l.site_web end,
      reservation_url = case when d ? 'reservation_url' then d ->> 'reservation_url' else l.reservation_url end,
      instagram = case when d ? 'instagram' then d ->> 'instagram' else l.instagram end,
      photos = case when p.photo is null then l.photos else array_append(l.photos, p.photo) end,
      verifie_le = now()
    where l.id = p.lieu_id;
  end if;
  update public.propositions_lieu set statut = case when accepter then 'acceptee' else 'refusee' end where id = p.id;
end;
$$;

revoke execute on function public.traiter_proposition(uuid, boolean) from public, anon;
grant execute on function public.traiter_proposition(uuid, boolean) to authenticated;

-- Photos des lieux : bucket privé, visibles une fois ajoutées à la fiche.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos-lieux', 'photos-lieux', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

create policy "Envoyer des photos de lieu" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos-lieux' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Voir les photos de lieu" on storage.objects for select
  using (
    bucket_id = 'photos-lieux'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.est_moderateur()
      or exists (select 1 from public.lieux l where objects.name = any (l.photos))
    )
  );
create policy "Retirer des photos de lieu" on storage.objects for delete to authenticated
  using (bucket_id = 'photos-lieux' and ((storage.foldername(name))[1] = auth.uid()::text or public.est_moderateur()));
