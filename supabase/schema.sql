create table if not exists public."Convidados" (
    id uuid primary key default gen_random_uuid(),
    "Nome" text not null unique,
    "Acompanhantes" text not null default 'Nenhum'
);

alter table
    public."Convidados" enable row level security;

create policy "Permitir inserção pública" on public."Convidados" for
insert
    with check (true);

insert into storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
values (
    'uploads',
    'uploads',
    true,
    52428800,
    array[
        'image/avif',
        'image/gif',
        'image/heic',
        'image/heif',
        'image/jpeg',
        'image/png',
        'image/webp',
        'video/3gpp',
        'video/mp4',
        'video/quicktime',
        'video/webm',
        'video/x-m4v'
    ]
)
on conflict (id) do update
set
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Mídias públicas podem ser visualizadas" on storage.objects;
create policy "Mídias públicas podem ser visualizadas" on storage.objects
for select to anon
using (
    bucket_id = 'uploads'
    and (storage.foldername(name))[1] = 'gallery'
);

drop policy if exists "Visitantes podem enviar mídias" on storage.objects;
create policy "Visitantes podem enviar mídias" on storage.objects
for insert to anon
with check (
    bucket_id = 'uploads'
    and (storage.foldername(name))[1] = 'gallery'
);