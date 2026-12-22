-- 023 · Audios del catálogo (links de la presentación de Ceci)
update public.pwe_library set audio_url = 'https://elviolindececi.com/mi-boda/audio/catalogo/enchanted.mp3' where title = 'Enchanted';
update public.pwe_library set audio_url = 'https://elviolindececi.com/mi-boda/audio/catalogo/here-comes-the-bride.mp3' where title = 'Here Comes the Bride';
update public.pwe_library set audio_url = 'https://elviolindececi.com/mi-boda/audio/catalogo/ho-hey.mp3' where title = 'Ho Hey';
update public.pwe_library set audio_url = 'https://elviolindececi.com/mi-boda/audio/catalogo/you-are-the-best-thing.mp3', title = 'You Are the Best Thing', artist = 'Ray LaMontagne' where title = 'You''re the Best Thing';
update public.pwe_library set audio_url = 'https://elviolindececi.com/mi-boda/audio/catalogo/how-long-will-i-love-you.mp3' where title = 'How Long Will I Love You';
update public.pwe_library set audio_url = 'https://elviolindececi.com/mi-boda/audio/catalogo/your-song.mp3' where title = 'Your Song';
update public.pwe_library set audio_url = 'https://elviolindececi.com/mi-boda/audio/catalogo/latch.mp3' where title = 'Latch';
update public.pwe_library set audio_url = 'https://elviolindececi.com/mi-boda/audio/catalogo/signed-sealed-delivered.mp3' where title = 'Signed, Sealed, Delivered';
update public.pwe_library set audio_url = 'https://elviolindececi.com/mi-boda/audio/catalogo/uptown-funk.mp3' where title = 'Uptown Funk';
update public.pwe_library set audio_url = 'https://elviolindececi.com/mi-boda/audio/catalogo/i-gotta-feeling.mp3' where title = 'I Gotta Feeling';
update public.pwe_library set audio_url = 'https://elviolindececi.com/mi-boda/audio/catalogo/cant-stop-the-feeling.mp3' where title = 'Can''t Stop the Feeling!';
update public.pwe_library set audio_url = 'https://elviolindececi.com/mi-boda/audio/catalogo/happy.mp3' where title = 'Happy';
select title, audio_url is not null as con_audio from public.pwe_library order by sort, title;
