-- Suppression de son compte par le membre lui-même (exigée par l'App Store).
-- À exécuter dans l'éditeur SQL de Supabase, après 0004.

-- Supprimer le compte efface en cascade le profil, les avis, les favoris et les signalements.
-- Les photos sont retirées avant par l'application, via l'API Storage.
create or replace function public.supprimer_mon_compte() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Connexion requise';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.supprimer_mon_compte() from public, anon;
grant execute on function public.supprimer_mon_compte() to authenticated;
