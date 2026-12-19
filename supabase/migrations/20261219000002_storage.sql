-- Buckets do Supabase Storage e políticas de acesso
insert into storage.buckets (id, name, public, file_size_limit) values
  ('course-media', 'course-media', false, 524288000),   -- vídeos, MP3, PDFs das aulas (privado)
  ('public-media', 'public-media', true, 10485760),     -- capas, produtos, mentores, banners
  ('avatars', 'avatars', true, 2097152),
  ('ticket-attachments', 'ticket-attachments', false, 10485760)
on conflict (id) do nothing;

-- course-media: caminho courses/<course_id>/...
create policy "course_media_read" on storage.objects for select to authenticated using (
  bucket_id = 'course-media' and (
    public.is_staff()
    or (
      (storage.foldername(name))[1] = 'courses'
      and exists (
        select 1 from public.lessons l
         where l.course_id::text = (storage.foldername(name))[2]
           and (l.audio_path = storage.objects.name or l.video_url = storage.objects.name)
           and public.can_access_lesson(l.id))
    )
    or exists (
      select 1 from public.lesson_assets a
       where a.storage_path = storage.objects.name
         and case when a.lesson_id is null then public.can_access_course(a.course_id) else public.can_access_lesson(a.lesson_id) end)
  ));
create policy "course_media_admin" on storage.objects for all to authenticated
  using (bucket_id = 'course-media' and public.is_admin())
  with check (bucket_id = 'course-media' and public.is_admin());

-- public-media: leitura pública, escrita só admin
create policy "public_media_admin" on storage.objects for all to authenticated
  using (bucket_id = 'public-media' and public.is_admin())
  with check (bucket_id = 'public-media' and public.is_admin());

-- avatars: cada usuário grava na própria pasta <user_id>/...
create policy "avatars_own_write" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars_own_update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars_own_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ticket-attachments: <user_id>/<ticket_id>/arquivo
create policy "ticket_files_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'ticket-attachments' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()));
create policy "ticket_files_read" on storage.objects for select to authenticated
  using (bucket_id = 'ticket-attachments' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()));

-- mentorias: materiais em course-media/mentorships/<mentorship_id>/...
create policy "mentorship_media_read" on storage.objects for select to authenticated using (
  bucket_id = 'course-media' and (storage.foldername(name))[1] = 'mentorships'
  and exists (select 1 from public.mentorship_materials m
               where m.storage_path = storage.objects.name
                 and (public.is_staff() or exists (select 1 from public.mentorship_requests r
                        where r.mentorship_id = m.mentorship_id and r.user_id = auth.uid() and r.status in ('scheduled','completed')))));
