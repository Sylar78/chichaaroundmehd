-- Photo jointe à un avis, et renforcement contre les faux avis.
-- Peut être exécuté une seule fois dans l'éditeur SQL de Supabase, après 0001 à 0003.

alter table public.avis add column photo text check (photo is null or char_length(photo) <= 200);

-- Nombre d'avis déposés par le membre connecté sur les dernières 24 heures.
create or replace function public.mes_avis_du_jour() returns bigint
language sql stable security definer set search_path = public as $$
  select count(*) from public.avis where utilisateur_id = auth.uid() and cree_le > now() - interval '24 hours';
$$;

drop policy "Membres majeurs déposent un avis en attente" on public.avis;
create policy "Membres majeurs déposent un avis en attente" on public.avis for insert
  with check (
    utilisateur_id = auth.uid()
    and statut = 'en_attente'
    and signalements = 0
    -- La date est celle de la base : on ne peut pas antidater un avis pour passer sous la limite.
    and cree_le = now()
    and (photo is null or split_part(photo, '/', 1) = auth.uid()::text)
    and public.mes_avis_du_jour() < 5
    and exists (select 1 from public.utilisateurs where id = auth.uid() and majeur_confirme)
  );

-- Photos : bucket privé, un dossier par membre, 5 Mo au plus.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos-avis', 'photos-avis', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

create policy "Envoyer ses photos d'avis" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos-avis' and (storage.foldername(name))[1] = auth.uid()::text);

-- Une photo n'est visible des autres qu'une fois son avis publié.
create policy "Voir les photos d'avis" on storage.objects for select
  using (
    bucket_id = 'photos-avis'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.est_moderateur()
      or exists (select 1 from public.avis a where a.photo = objects.name and a.statut = 'publie')
    )
  );

create policy "Retirer ses photos d'avis" on storage.objects for delete to authenticated
  using (bucket_id = 'photos-avis' and ((storage.foldername(name))[1] = auth.uid()::text or public.est_moderateur()));
