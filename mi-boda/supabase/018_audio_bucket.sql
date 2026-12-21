-- 018 · Fotos y audios públicos de la propuesta: el bucket pwe-public acepta también audio (temas para escuchar) hasta 20 MB.
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    update storage.buckets
       set allowed_mime_types = array['image/jpeg','image/png','image/webp','audio/mpeg','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/ogg'],
           file_size_limit = 20971520
     where id = 'pwe-public';
  end if;
end $$;
