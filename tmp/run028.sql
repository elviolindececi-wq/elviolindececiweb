-- 028 · Guías exclusivas del blog: el texto completo solo lo leen las parejas con acceso (o Ceci).
create table if not exists public.pwe_articles (
  slug       text primary key check (slug ~ '^[a-z0-9-]{3,90}$'),
  title      text not null,
  html       text not null,
  updated_at timestamptz not null default now()
);
alter table public.pwe_articles enable row level security;
create or replace function public.pwe_is_couple() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.pwe_members m join public.pwe_weddings w on w.id = m.wedding_id
                  where m.user_id = auth.uid() and w.status <> 'cancelled');
$$;
revoke all on function public.pwe_is_couple() from public, anon;
grant execute on function public.pwe_is_couple() to authenticated;
drop policy if exists pwe_articles_read on public.pwe_articles;
create policy pwe_articles_read on public.pwe_articles for select to authenticated using (public.pwe_is_couple() or public.pwe_is_admin());
drop policy if exists pwe_articles_admin on public.pwe_articles;
create policy pwe_articles_admin on public.pwe_articles for all to authenticated using (public.pwe_is_admin()) with check (public.pwe_is_admin());
grant select, insert, update, delete on public.pwe_articles to authenticated;

insert into public.pwe_articles(slug,title,html) values ('el-protocolo-musical', $g$El protocolo musical: el documento que puede transformar la ejecución de una ceremonia$g$, $g$<p>Cuando trabajamos en bodas, el timing general suele ser uno de los documentos más importantes. Sin embargo, en ceremonias con diferentes intervenciones musicales puede ser muy útil contar con un protocolo específico.</p>
<h2>¿Qué es un protocolo musical?</h2>
<p>Un documento que conecta los momentos de la ceremonia con sus interpretaciones y señales. Permite que músicos, wedding planners y celebrantes conozcan cómo se desarrollará cada intervención.</p>
<h2>Ejemplo de estructura</h2>
<div class="wj-table"><table>
<thead>
<tr>
<th style="text-align: left;"><strong>Momento</strong></th>
<th style="text-align: left;"><strong>Música</strong></th>
<th style="text-align: left;"><strong>Señal</strong></th>
</tr>
</thead>
<tbody>
<tr>
<td style="text-align: left;">Previa</td>
<td style="text-align: left;">Repertorio ambiental</td>
<td style="text-align: left;">Llegada de invitados</td>
</tr>
<tr>
<td style="text-align: left;">Padres</td>
<td style="text-align: left;">Canción seleccionada</td>
<td style="text-align: left;">Confirmación del cortejo</td>
</tr>
<tr>
<td style="text-align: left;">Padrinos</td>
<td style="text-align: left;">Canción seleccionada</td>
<td style="text-align: left;">Señal de coordinación</td>
</tr>
<tr>
<td style="text-align: left;">Novio</td>
<td style="text-align: left;">Canción seleccionada</td>
<td style="text-align: left;">Cortejo preparado</td>
</tr>
<tr>
<td style="text-align: left;">Novia</td>
<td style="text-align: left;">Versión personalizada</td>
<td style="text-align: left;">Apertura coordinada</td>
</tr>
<tr>
<td style="text-align: left;">Salida</td>
<td style="text-align: left;">Canción seleccionada</td>
<td style="text-align: left;">Indicación del celebrante</td>
</tr>
</tbody>
</table></div>
<h2>Información adicional</h2>
<p>Puede contemplar versiones, participantes, duración aproximada e indicaciones del espacio. En ceremonias religiosas debe respetar lo acordado con el celebrante.</p>
<h2>Una herramienta flexible</h2>
<p>El protocolo no pretende controlar la emoción ni imponer duraciones exactas. Permite conocer la estructura y responder adecuadamente. Desde mi experiencia, facilita la preparación artística. La interpretación puede ser profundamente sensible y al mismo tiempo estar cuidadosamente organizada. Una buena estructura permite más libertad para interpretar.</p>$g$) on conflict (slug) do update set title=excluded.title, html=excluded.html, updated_at=now();
insert into public.pwe_articles(slug,title,html) values ('como-armar-el-timing-de-tu-boda', $g$Cómo armar el timing de tu boda sin convertirla en una carrera contra el reloj$g$, $g$<p>Un buen timing no debería sentirse como una agenda que persigue a los novios durante toda la celebración. Debería permitir que las cosas sucedan con naturalidad.</p>
<h2>Comenzá por los horarios fijos</h2>
<p>La ceremonia, restricciones de locación, servicios contratados y traslados orientan la planificación. A partir de ahí organicen el resto.</p>
<h2>Considerá los tiempos de transición</h2>
<p>Pasar de la ceremonia a la recepción implica felicitaciones, acomodar invitados, fotografías y preparación de proveedores. Estas acciones necesitan tiempo.</p>
<h2>Un ejemplo orientativo de timing</h2>
<div class="wj-table"><table>
<thead>
<tr>
<th style="text-align: left;"><strong>Horario</strong></th>
<th style="text-align: left;"><strong>Momento</strong></th>
</tr>
</thead>
<tbody>
<tr>
<td style="text-align: left;">16:30</td>
<td style="text-align: left;">Llegada y bienvenida</td>
</tr>
<tr>
<td style="text-align: left;">17:00</td>
<td style="text-align: left;">Ceremonia</td>
</tr>
<tr>
<td style="text-align: left;">18:00</td>
<td style="text-align: left;">Felicitaciones y cocktail</td>
</tr>
<tr>
<td style="text-align: left;">19:00</td>
<td style="text-align: left;">Recepción de los novios</td>
</tr>
<tr>
<td style="text-align: left;">19:30</td>
<td style="text-align: left;">Cena</td>
</tr>
<tr>
<td style="text-align: left;">21:00</td>
<td style="text-align: left;">Baile de novios</td>
</tr>
<tr>
<td style="text-align: left;">21:15</td>
<td style="text-align: left;">Apertura de pista</td>
</tr>
<tr>
<td style="text-align: left;">22:30</td>
<td style="text-align: left;">Intervención musical sorpresa</td>
</tr>
</tbody>
</table></div>
<p>Adaptá este ejemplo al tipo de ceremonia, costumbres, invitados y servicios.</p>
<h2>Dejá margen para la emoción</h2>
<p>Un abrazo puede durar más de lo previsto. Una conversación puede ser importante. Desde mi lugar como artista, necesito conocer el timing para preparar cada intervención. Pero su verdadero valor está en permitir que los novios se olviden de él. Una buena planificación debería darles libertad para disfrutar.</p>$g$) on conflict (slug) do update set title=excluded.title, html=excluded.html, updated_at=now();
insert into public.pwe_articles(slug,title,html) values ('el-ensayo-de-boda', $g$El ensayo de boda: por qué puede marcar la diferencia en tu ceremonia$g$, $g$<p>No todas las bodas requieren un ensayo completo. Pero cuando existe un cortejo numeroso, varias entradas, niños, intervenciones musicales específicas o una locación compleja, ensayar aporta tranquilidad.</p>
<h2>¿Qué deberían revisar?</h2>
<p>Orden de entradas, ubicaciones, distancia entre participantes y señales. También quién lleva los anillos, dónde estarán los familiares y cómo se realizará la salida.</p>
<h2>¿Quién debería participar?</h2>
<p>Dependiendo de la ceremonia, la wedding planner, el celebrante, familiares, cortejo y otros profesionales. No siempre es necesario reunir a todos físicamente. Algunas cuestiones pueden resolverse mediante coordinación previa.</p>
<h2>La música y las señales</h2>
<p>Para quienes acompañamos musicalmente, es importante entender cuándo comienza cada interpretación y qué está sucediendo. Una señal clara evita silencios innecesarios o entradas descoordinadas.</p>
<h2>No busquen una ejecución robótica</h2>
<p>Ensayar no significa transformar la ceremonia en una representación rígida. Significa que cada persona conozca lo que debe hacer para hacerlo con naturalidad. La emoción real no necesita ensayarse. Esa llegará sola. Y cuando llegue, lo ideal es que exista una estructura suficientemente organizada para sostenerla sin quitarle espontaneidad.</p>$g$) on conflict (slug) do update set title=excluded.title, html=excluded.html, updated_at=now();
insert into public.pwe_articles(slug,title,html) values ('como-disenar-el-momento-wow-de-una-boda', $g$Cómo diseñar el momento WOW de una boda sin caer en una producción forzada$g$, $g$<p>Cada vez que diseñamos una experiencia artística existe la posibilidad de incorporar un momento que sorprenda a los invitados. Pero no considero que el impacto dependa únicamente del tamaño del show. Depende de su integración con la celebración.</p>
<h2>Conocer la personalidad de la pareja</h2>
<p>Algunas parejas desean una presentación elegante y visual. Otras imaginan una pista completamente encendida. La propuesta debe responder a esa identidad.</p>
<h2>Considerar el comportamiento de los invitados</h2>
<p>Una intervención con una pista que ya tiene energía elevada puede funcionar de manera diferente a una pensada para iniciar la fiesta.</p>
<h2>Coordinar los elementos de producción</h2>
<p>Iluminación, sonido, accesos, seguridad, circulación y cobertura audiovisual forman parte de la preparación. El factor sorpresa debe existir para los invitados, no para el equipo técnico.</p>
<h2>Evitar la saturación</h2>
<p>Demasiadas intervenciones pueden fragmentar la celebración. Un único momento cuidadosamente diseñado puede tener un impacto mayor.</p>
<h2>Crear algo que se pueda vivir</h2>
<p>No debería pensarse exclusivamente para generar un video espectacular. Debe ser una experiencia para quienes están presentes. Si además conseguimos un recuerdo audiovisual precioso, mucho mejor. El verdadero éxito ocurre cuando los invitados dejan de ser espectadores y se sienten parte de lo que sucede.</p>$g$) on conflict (slug) do update set title=excluded.title, html=excluded.html, updated_at=now();
insert into public.pwe_articles(slug,title,html) values ('lo-que-una-violinista-necesita-de-una-wedding-planner', $g$Lo que una violinista necesita de una wedding planner para crear una ceremonia inolvidable$g$, $g$<p>Uno de los aspectos que más valoro del trabajo en bodas es colaborar con otros profesionales. Una experiencia musical puede estar perfectamente preparada desde el punto de vista artístico, pero necesita integrarse al funcionamiento general. Ahí el trabajo de la wedding planner adquiere una importancia enorme.</p>
<h2>Un protocolo claro</h2>
<p>Conocer orden de entradas, participantes e intervenciones permite preparar cada momento. Las modificaciones deben comunicarse a las personas involucradas.</p>
<h2>Señales previamente acordadas</h2>
<p>Una entrada requiere coordinación entre puertas, cortejo y músicos. Contar con una persona responsable de transmitir la señal facilita la ejecución.</p>
<h2>Información técnica</h2>
<p>Ubicación, acceso, horarios de montaje y condiciones eléctricas deberían definirse anticipadamente, especialmente al aire libre o con técnicos externos.</p>
<h2>Comunicación durante el evento</h2>
<p>Es importante saber quién será nuestro contacto principal y cómo comunicarnos ante un cambio. Un documento claro y una coordinación puntual pueden ser suficientes.</p>
<h2>Confianza entre profesionales</h2>
<p>Cuando una planner conoce nuestra propuesta y nosotros comprendemos la dinámica del evento, trabajamos con mayor autonomía y sensibilidad. Las parejas no deberían percibir la complejidad de lo que estamos coordinando. Deberían experimentar una celebración que fluye. Y esa fluidez es el resultado de un verdadero trabajo en equipo.</p>$g$) on conflict (slug) do update set title=excluded.title, html=excluded.html, updated_at=now();
insert into public.pwe_articles(slug,title,html) values ('segundos-antes-de-que-se-abran-las-puertas', $g$Lo que sucede segundos antes de que se abran las puertas$g$, $g$<p>Existe una parte de las bodas que los invitados no siempre llegan a ver. Son esos segundos antes de la entrada de la novia.</p>
<p>El cortejo ya está preparado. Las personas responsables del protocolo confirman las últimas señales. El novio espera. Los invitados dirigen sus miradas hacia las puertas. Y nosotros, los músicos, estamos listos.</p>
<p>Me gusta especialmente ese instante porque todo lo que conversamos durante la planificación está a punto de convertirse en algo real. La canción que elegimos. La versión que preparamos. La manera en que imaginamos el comienzo de la entrada.</p>
<p>Pero hay algo que no podemos preparar completamente: la emoción. Podemos organizar los tiempos, ensayar y coordinar las señales. No podemos anticipar cómo reaccionará una persona al ver entrar al amor de su vida. Ni cómo se sentirá una mamá al escuchar aquella melodía que su hija eligió. Ni lo que sucederá cuando dos personas se encuentren después de tantos meses imaginando ese momento.</p>
<p>Esa incertidumbre es una de las partes más hermosas de mi trabajo. Porque aunque haya interpretado una canción anteriormente, nunca estoy acompañando exactamente la misma historia. Cada boda tiene sus propios rostros, emociones y manera de transformar la música en un recuerdo. Y cuando finalmente se abren las puertas, todo aquello que preparamos encuentra su verdadero significado.</p>$g$) on conflict (slug) do update set title=excluded.title, html=excluded.html, updated_at=now();
select count(*) as guias from public.pwe_articles;
