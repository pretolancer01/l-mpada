// Interface em espanhol. O português é o idioma base; aqui ficam as traduções da interface.
// O tradutor percorre só a interface: esboços, versículos, anotações e títulos do usuário nunca são alterados.
let lang = 'pt';
export const getLang = () => lang;
export const locale = () => (lang === 'es' ? 'es' : 'pt-BR');

const BOOKS_ES = ['Génesis', 'Éxodo', 'Levítico', 'Números', 'Deuteronomio', 'Josué', 'Jueces', 'Rut', '1 Samuel', '2 Samuel', '1 Reyes', '2 Reyes', '1 Crónicas', '2 Crónicas', 'Esdras', 'Nehemías', 'Ester', 'Job', 'Salmos', 'Proverbios', 'Eclesiastés', 'Cantares', 'Isaías', 'Jeremías', 'Lamentaciones', 'Ezequiel', 'Daniel', 'Oseas', 'Joel', 'Amós', 'Abdías', 'Jonás', 'Miqueas', 'Nahúm', 'Habacuc', 'Sofonías', 'Hageo', 'Zacarías', 'Malaquías', 'Mateo', 'Marcos', 'Lucas', 'Juan', 'Hechos', 'Romanos', '1 Corintios', '2 Corintios', 'Gálatas', 'Efesios', 'Filipenses', 'Colosenses', '1 Tesalonicenses', '2 Tesalonicenses', '1 Timoteo', '2 Timoteo', 'Tito', 'Filemón', 'Hebreos', 'Santiago', '1 Pedro', '2 Pedro', '1 Juan', '2 Juan', '3 Juan', 'Judas', 'Apocalipsis'];
const BOOKS_PT = ['Gênesis', 'Êxodo', 'Levítico', 'Números', 'Deuteronômio', 'Josué', 'Juízes', 'Rute', '1 Samuel', '2 Samuel', '1 Reis', '2 Reis', '1 Crônicas', '2 Crônicas', 'Esdras', 'Neemias', 'Ester', 'Jó', 'Salmos', 'Provérbios', 'Eclesiastes', 'Cantares', 'Isaías', 'Jeremias', 'Lamentações', 'Ezequiel', 'Daniel', 'Oseias', 'Joel', 'Amós', 'Obadias', 'Jonas', 'Miqueias', 'Naum', 'Habacuque', 'Sofonias', 'Ageu', 'Zacarias', 'Malaquias', 'Mateus', 'Marcos', 'Lucas', 'João', 'Atos', 'Romanos', '1 Coríntios', '2 Coríntios', 'Gálatas', 'Efésios', 'Filipenses', 'Colossenses', '1 Tessalonicenses', '2 Tessalonicenses', '1 Timóteo', '2 Timóteo', 'Tito', 'Filemom', 'Hebreus', 'Tiago', '1 Pedro', '2 Pedro', '1 João', '2 João', '3 João', 'Judas', 'Apocalipse'];
const BOOK = new Map(BOOKS_PT.map((n, i) => [n, BOOKS_ES[i]]));

const ES = {
  'Bíblia toda': 'Biblia completa', 'Antigo Testamento': 'Antiguo Testamento', 'Novo Testamento': 'Nuevo Testamento', 'Livros': 'Libros', 'Bíblia em 2 anos': 'Biblia en 2 años', 'Bíblia em 6 meses': 'Biblia en 6 meses', 'Antigo Testamento em 1 ano': 'Antiguo Testamento en 1 año', 'Pentateuco (Gênesis a Deuteronômio) em 50 dias': 'Pentateuco (Génesis a Deuteronomio) en 50 días', 'Livros históricos (Josué a Ester) em 90 dias': 'Libros históricos (Josué a Ester) en 90 días', 'Livros poéticos (Jó a Cantares) em 80 dias': 'Libros poéticos (Job a Cantares) en 80 días', 'Profetas Maiores (Isaías a Daniel) em 60 dias': 'Profetas Mayores (Isaías a Daniel) en 60 días', 'Profetas Menores (Oseias a Malaquias) em 30 dias': 'Profetas Menores (Oseas a Malaquías) en 30 días', 'Todos os Profetas em 120 dias': 'Todos los Profetas en 120 días', 'Novo Testamento em 6 meses': 'Nuevo Testamento en 6 meses', 'Evangelhos em 30 dias': 'Evangelios en 30 días', 'Evangelhos e Atos em 40 dias': 'Evangelios y Hechos en 40 días', 'Cartas de Paulo (Romanos a Filemom) em 30 dias': 'Cartas de Pablo (Romanos a Filemón) en 30 días', 'Hebreus, cartas gerais e Apocalipse em 30 dias': 'Hebreos, cartas generales y Apocalipsis en 30 días', 'Salmos em 30 dias': 'Salmos en 30 días', 'Provérbios em 31 dias (um por dia)': 'Proverbios en 31 días (uno por día)', 'Evangelho de João em 21 dias': 'Evangelio de Juan en 21 días', 'Gênesis em 50 dias': 'Génesis en 50 días', 'Atos dos Apóstolos em 28 dias': 'Hechos de los Apóstoles en 28 días',
  'Contador anônimo de uso': 'Contador anónimo de uso', 'Contador anônimo ligado': 'Contador anónimo activado', 'Contador anônimo desligado': 'Contador anónimo desactivado',
  'Ver novidades': 'Ver novedades', 'Atualização disponível': 'Actualización disponible', 'O que há de novo': 'Novedades', 'Depois': 'Después', 'Seus esboços, notas e ajustes continuam no app.': 'Sus bosquejos, notas y ajustes siguen en la app.',
  'Procurar atualização do app': 'Buscar actualización de la app', 'Baixar e instalar': 'Descargar e instalar', 'Procurando…': 'Buscando…',
  'Por que combina:': 'Por qué encaja:', 'Contexto:': 'Contexto:', 'No hebraico:': 'En hebreo:', 'No grego:': 'En griego:', '(sentido em inglês)': '(sentido en inglés)', 'Veja também:': 'Vea también:', 'Sua nota:': 'Su nota:', 'Copiar explicação': 'Copiar explicación', 'Montando as explicações…': 'Preparando las explicaciones…',
  // navegação e telas
  'Início': 'Inicio', 'Bíblia': 'Biblia', 'Plano': 'Plan', 'Esboços': 'Bosquejos', 'Ajustes': 'Ajustes', 'Lâmpada': 'Lámpara',
  'Plano de leitura': 'Plan de lectura', 'Esboço': 'Bosquejo', 'Modo Púlpito': 'Modo Púlpito', 'Voltar': 'Volver', 'Navegação principal': 'Navegación principal',
  'Abrindo…': 'Abriendo…', 'Carregando…': 'Cargando…', 'Fechar': 'Cerrar', 'Confirmar': 'Confirmar', 'Cancelar': 'Cancelar', 'OK': 'OK',
  // início
  'Bom dia': 'Buenos días', 'Boa tarde': 'Buenas tardes', 'Boa noite': 'Buenas noches',
  '＋ Novo esboço de estudo': '＋ Nuevo bosquejo de estudio', '＋ Novo de púlpito': '＋ Nuevo de púlpito', 'Últimos esboços': 'Últimos bosquejos',
  'Seus esboços aparecem aqui.': 'Tus bosquejos aparecen aquí.', 'Ver todos': 'Ver todos', 'Leitura recente': 'Lectura reciente', 'Comece pela Bíblia.': 'Empieza por la Biblia.',
  'Abrir a Bíblia': 'Abrir la Biblia', 'Ver plano': 'Ver plan', 'Estudo': 'Estudio', 'Púlpito': 'Púlpito', 'continuar lendo': 'seguir leyendo',
  'Fazer backup': 'Hacer copia', 'Depois': 'Después', 'Você ainda não fez backup dos esboços.': 'Aún no hiciste copia de seguridad de los bosquejos.', 'Eles ficam só neste aparelho.': 'Solo están en este dispositivo.',
  // bíblia
  'Escolher livro e capítulo': 'Elegir libro y capítulo', 'Buscar': 'Buscar', 'Favoritos e histórico': 'Favoritos e historial', 'Versão': 'Versión',
  '‹ Anterior': '‹ Anterior', 'Próximo ›': 'Siguiente ›', 'Livro e capítulo': 'Libro y capítulo', 'Antigo Testamento': 'Antiguo Testamento', 'Novo Testamento': 'Nuevo Testamento', '‹ Livros': '‹ Libros',
  'Buscar na Bíblia': 'Buscar en la Biblia', 'Jo 3:16, Tg 2 ou uma palavra': 'Jo 3:16, Tg 2 o una palabra', 'Nada encontrado.': 'No se encontró nada.',
  'Favoritos': 'Favoritos', 'Histórico': 'Historial', 'Toque num versículo e escolha “Favoritar”.': 'Toca un versículo y elige “Favorito”.', 'Nenhuma leitura ainda.': 'Ninguna lectura aún.',
  '☆ Favoritar': '☆ Favorito', '★ Remover dos favoritos': '★ Quitar de favoritos', '⇆ Comparar versões': '⇆ Comparar versiones', '＋ Inserir no esboço': '＋ Insertar en el bosquejo', 'Copiar': 'Copiar',
  'Referências cruzadas': 'Referencias cruzadas', 'Grego / hebraico': 'Griego / hebreo', 'Abrir na Bíblia': 'Abrir en la Biblia', 'Ler na Bíblia Livre': 'Leer en la Biblia Livre', 'Abrir Ajustes': 'Abrir Ajustes',
  'Favoritado': 'Agregado a favoritos', 'Removido dos favoritos': 'Quitado de favoritos', 'Copiado': 'Copiado', 'Inserir no esboço': 'Insertar en el bosquejo', '＋ Novo tópico no final': '＋ Nuevo tema al final',
  '+ Novo esboço de estudo': '+ Nuevo bosquejo de estudio', 'Nenhum esboço ainda.': 'Aún no hay bosquejos.', 'Hebraico': 'Hebreo', 'Grego': 'Griego',
  'Nenhuma referência cruzada para este versículo.': 'No hay referencias cruzadas para este versículo.', 'Sem dados para este versículo.': 'Sin datos para este versículo.',
  'Toque numa palavra para ver o verbete. Sentidos em inglês (fonte livre).': 'Toca una palabra para ver la entrada. Significados en inglés (fuente libre).',
  'Definição completa (inglês)': 'Definición completa (inglés)', 'Copiar para a anotação': 'Copiar a la nota', 'Verbete não encontrado.': 'Entrada no encontrada.',
  'Não foi possível carregar (sem internet na primeira vez?).': 'No se pudo cargar (¿sin internet la primera vez?).',
  // plano
  'Bíblia em 1 ano': 'Biblia en 1 año', 'Novo Testamento em 90 dias': 'Nuevo Testamento en 90 días', 'Salmos e Provérbios em 60 dias': 'Salmos y Proverbios en 60 días',
  'Mostrar todos os dias': 'Mostrar todos los días', 'Marcar capítulo': 'Marcar capítulo', 'Trocar de plano? O progresso atual será zerado.': '¿Cambiar de plan? Se borrará el progreso actual.', 'Trocar': 'Cambiar',
  // lista de esboços
  'Buscar por título, tema, igreja, série, etiqueta, texto…': 'Buscar por título, tema, iglesia, serie, etiqueta, texto…', 'Buscar esboços': 'Buscar bosquejos', 'Filtros': 'Filtros',
  'Todos': 'Todos', 'Agenda': 'Agenda', 'Ilustrações': 'Ilustraciones', 'Arquivados': 'Archivados', 'Lixeira': 'Papelera',
  '＋ Esboço de estudo': '＋ Bosquejo de estudio', '＋ De púlpito': '＋ De púlpito', 'Mais ações': 'Más acciones',
  'Nenhum esboço arquivado.': 'Ningún bosquejo archivado.', 'Nada encontrado com esses filtros.': 'Nada encontrado con esos filtros.', 'A lixeira está vazia.': 'La papelera está vacía.',
  'Esboços excluídos ficam aqui por 30 dias.': 'Los bosquejos eliminados quedan aquí por 30 días.', 'Restaurar': 'Restaurar', 'Esvaziar lixeira': 'Vaciar papelera', 'Esvaziar': 'Vaciar',
  'Apagar definitivamente todos os esboços da lixeira?': '¿Borrar definitivamente todos los bosquejos de la papelera?', 'Lixeira esvaziada': 'Papelera vaciada', 'Esboço restaurado': 'Bosquejo restaurado', 'Restaure o esboço para abri-lo': 'Restaura el bosquejo para abrirlo',
  'Filtrar esboços': 'Filtrar bosquejos', 'Livro do texto-base': 'Libro del texto base', 'Igreja': 'Iglesia', 'Etiqueta': 'Etiqueta', 'Desde': 'Desde', 'Até': 'Hasta', 'Limpar': 'Limpiar', 'Aplicar': 'Aplicar',
  'Próximas pregações': 'Próximas predicaciones', '＋ Planejar série': '＋ Planear serie', 'Pregados recentemente': 'Predicados recientemente', 'Nada agendado. Coloque a data no esboço ou planeje uma série.': 'Nada agendado. Pon la fecha en el bosquejo o planea una serie.',
  'Planejar série': 'Planear serie', 'Nome da série': 'Nombre de la serie', 'Ex.: A fé que age — Tiago': 'Ej.: La fe que actúa — Santiago', 'Primeira data': 'Primera fecha', 'Quantas mensagens': 'Cuántos mensajes', 'Intervalo': 'Intervalo',
  'Semanal': 'Semanal', 'Quinzenal': 'Quincenal', 'Mensal': 'Mensual', 'Textos-base (um por linha, opcional)': 'Textos base (uno por línea, opcional)', 'Tipo': 'Tipo', 'Criar esboços': 'Crear bosquejos',
  'Nada aqui ainda. Destaques com título ou anotação aparecem nesta biblioteca para reaproveitar.': 'Nada aquí todavía. Los resaltados con título o nota aparecen en esta biblioteca para reutilizar.',
  'Usado em:': 'Usado en:', 'Todas': 'Todas', 'Biblioteca de ilustrações': 'Biblioteca de ilustraciones', 'Buscar na biblioteca': 'Buscar en la biblioteca', 'Nenhum destaque com título ou anotação ainda.': 'Aún no hay resaltados con título o nota.',
  // menu do esboço
  '▶ Modo Púlpito': '▶ Modo Púlpito', 'Duplicar': 'Duplicar', 'Salvar como modelo': 'Guardar como plantilla', 'Compartilhar como modelo (sem anotações)': 'Compartir como plantilla (sin notas)',
  'Arquivar': 'Archivar', 'Desarquivar': 'Desarchivar', 'Excluir': 'Eliminar', 'Esboço duplicado': 'Bosquejo duplicado', 'Arquivado': 'Archivado', 'Desarquivado': 'Desarchivado',
  'Mover para a lixeira': 'Mover a la papelera', 'Movido para a lixeira': 'Movido a la papelera', 'Nome do modelo': 'Nombre de la plantilla', 'Salvar': 'Guardar', 'Modelo salvo': 'Plantilla guardada',
  'Meus modelos': 'Mis plantillas', 'Meus modelos…': 'Mis plantillas…', 'Importar modelo (arquivo .json)': 'Importar plantilla (archivo .json)', 'Modelo importado': 'Plantilla importada', 'Apagar este modelo?': '¿Borrar esta plantilla?', 'Apagar': 'Borrar', 'Apagar modelo': 'Borrar plantilla',
  'Nenhum modelo salvo. No menu ⋯ de um esboço, use “Salvar como modelo”.': 'No hay plantillas. En el menú ⋯ de un bosquejo, usa “Guardar como plantilla”.',
  // editor
  'Esboço de estudo': 'Bosquejo de estudio', 'Esboço de púlpito': 'Bosquejo de púlpito', 'Título da mensagem': 'Título del mensaje', 'Texto-base': 'Texto base', 'Alterar': 'Cambiar', 'Alterar texto-base': 'Cambiar texto base',
  'Referência não reconhecida. Ex.: Tg 2:19, Jo 3:16-18, Sl 23.': 'Referencia no reconocida. Ej.: Tg 2:19, Jo 3:16-18, Sl 23.', 'Data, igreja, tema, série e versão': 'Fecha, iglesia, tema, serie y versión',
  'Data': 'Fecha', 'Tema': 'Tema', 'Série': 'Serie', 'Versão dos popups': 'Versión de las ventanas', 'Tempo-alvo (minutos)': 'Tiempo objetivo (minutos)', 'Etiquetas (separadas por vírgula)': 'Etiquetas (separadas por coma)',
  'Ex.: santa ceia, jovens, evangelística': 'Ej.: santa cena, jóvenes, evangelística', 'Vinculado ao estudo': 'Vinculado al estudio', 'Abrir estudo': 'Abrir estudio', 'O estudo de origem foi excluído.': 'El estudio de origen fue eliminado.',
  'Versões de púlpito:': 'Versiones de púlpito:', 'Converter para esboço de púlpito': 'Convertir en bosquejo de púlpito', 'PDF': 'PDF', 'Anotações gerais': 'Notas generales', 'Contexto, exegese, ideias soltas…': 'Contexto, exégesis, ideas sueltas…',
  'Dica: deixe frases curtas e palavras-chave. Os destaques e as anotações continuam aqui.': 'Consejo: deja frases cortas y palabras clave. Los resaltados y las notas siguen aquí.',
  'Tópicos': 'Temas', 'Começar com um modelo:': 'Empezar con una plantilla:', 'Expositivo': 'Expositivo', 'Temático (3 pontos)': 'Temático (3 puntos)', 'Narrativo': 'Narrativo', 'Introdução · Desenvolvimento · Apelo': 'Introducción · Desarrollo · Llamado',
  'Escreva o tópico…': 'Escribe el tema…', 'Sub-tópico': 'Subtema', 'Subir': 'Subir', 'Descer': 'Bajar', '＋ sub': '＋ sub', 'Virar tópico': 'Convertir en tema', 'Excluir tópico': 'Eliminar tema', '✦ versículo': '✦ versículo',
  'Sugerir versículo para este tópico': 'Sugerir versículo para este tema', '＋ Tópico': '＋ Tema', 'Ferramentas do esboço': 'Herramientas del bosquejo', 'Destacar': 'Resaltar', 'Referência': 'Referencia', 'Sugerir versículo': 'Sugerir versículo', 'Negrito': 'Negrita',
  'Modelo aplicado: escreva em cada tópico': 'Plantilla aplicada: escribe en cada tema', 'Salvando…': 'Guardando…', 'Salvo agora': 'Guardado ahora', 'Erro ao salvar': 'Error al guardar',
  'Selecione uma palavra ou trecho no esboço primeiro': 'Selecciona primero una palabra o fragmento del bosquejo', 'Esse trecho já tem destaque ou referência': 'Ese fragmento ya tiene resaltado o referencia',
  'Inserir referência': 'Insertar referencia', 'Ex.: Rm 8:28 ou Jo 3:16-18': 'Ej.: Rm 8:28 o Jo 3:16-18', 'Inserir': 'Insertar', 'Referência não reconhecida': 'Referencia no reconocida', 'Destaque removido': 'Resaltado quitado',
  'Excluir este tópico?': '¿Eliminar este tema?', 'Excluir este tópico e seus sub-tópicos?': '¿Eliminar este tema y sus subtemas?',
  // destaque
  'Novo destaque': 'Nuevo resaltado', 'Editar destaque': 'Editar resaltado', 'Usar da biblioteca de ilustrações…': 'Usar de la biblioteca de ilustraciones…', 'Categoria e cor': 'Categoría y color', '＋ Categoria': '＋ Categoría',
  'Cor deste destaque': 'Color de este resaltado', 'Título': 'Título', 'Ex.: crer não basta': 'Ej.: creer no basta', 'Mini-anotação': 'Mini-nota', 'O que falar sobre esta palavra': 'Qué decir sobre esta palabra',
  'Versículos relacionados (opcional)': 'Versículos relacionados (opcional)', 'Só falar se der tempo': 'Solo decir si hay tiempo', 'Criar destaque': 'Crear resaltado', 'Nova categoria': 'Nueva categoría', 'Criar': 'Crear',
  'Ex.: Pergunta retórica': 'Ej.: Pregunta retórica', 'só se der tempo': 'solo si hay tiempo', 'Sem anotação ainda.': 'Sin nota aún.', 'Versículos relacionados': 'Versículos relacionados', 'Remover destaque': 'Quitar resaltado', 'Editar': 'Editar',
  'Palavra-chave': 'Palabra clave', 'Versículo': 'Versículo', 'Ilustração': 'Ilustración', 'Apelo / aplicação': 'Llamado / aplicación', 'Explicação / original': 'Explicación / original', 'Destaque': 'Resaltado',
  // converter e pdf
  'Converter para esboço de púlpito ': 'Convertir en bosquejo de púlpito', 'Resumir para mim': 'Resumir por mí', '1ª frase de cada tópico + destaques e referências como palavras-chave': '1.ª frase de cada tema + resaltados y referencias como palabras clave',
  'Copiar tudo': 'Copiar todo', 'eu mesmo enxugo depois': 'yo lo resumo después', 'Esboço de púlpito criado. O estudo ficou intacto.': 'Bosquejo de púlpito creado. El estudio quedó intacto.',
  'Exportar PDF': 'Exportar PDF', 'PDF limpo': 'PDF limpio', 'só o esboço, sem anotações': 'solo el bosquejo, sin notas', 'PDF completo': 'PDF completo', 'com anotações dos destaques e versículos ao final': 'con las notas de los resaltados y los versículos al final',
  'Abre a impressão do sistema: escolha “Salvar como PDF”.': 'Abre la impresión del sistema: elige “Guardar como PDF”.', 'Copiar o esboço como texto': 'Copiar el bosquejo como texto', 'Ver prévia do PDF': 'Ver vista previa del PDF', 'Prévia do PDF': 'Vista previa del PDF',
  // sugerir
  'Sugerir versículos': 'Sugerir versículos', 'Escreva uma frase, tema ou o desfecho da pregação. Ex.: não basta crer, a fé verdadeira se mostra nas atitudes': 'Escribe una frase, tema o el cierre de la predicación. Ej.: no basta creer, la fe verdadera se muestra en las acciones',
  '🔒 A sugestão roda neste aparelho. O texto do esboço não é enviado para lugar nenhum.': '🔒 La sugerencia funciona en este dispositivo. El texto del bosquejo no se envía a ningún lugar.',
  'Procurando…': 'Buscando…', 'IA local (sentido da frase, no aparelho)': 'IA local (sentido de la frase, en el dispositivo)', 'Busca por palavras-chave e temas (reserva local)': 'Búsqueda por palabras clave y temas (respaldo local)',
  'IA em nuvem (ligada por você)': 'IA en la nube (activada por ti)', 'Não encontrei versículos. Tente outras palavras.': 'No encontré versículos. Prueba otras palabras.', 'Escreva uma frase um pouco maior': 'Escribe una frase un poco más larga',
  'Carregando índice de versículos…': 'Cargando índice de versículos…', 'Carregando modelo local…': 'Cargando modelo local…', 'Entendendo o sentido da frase…': 'Entendiendo el sentido de la frase…',
  // púlpito
  'Sair do Modo Púlpito': 'Salir del Modo Púlpito', 'Iniciar ou pausar cronômetro': 'Iniciar o pausar cronómetro', 'Zerar cronômetro': 'Reiniciar cronómetro', 'Encerrar e ver o tempo de cada tópico': 'Terminar y ver el tiempo de cada tema',
  'Ensaio': 'Ensayo', 'Modo ensaio: avança os tópicos sozinho': 'Modo ensayo: avanza los temas solo', 'Ocultar trechos só se der tempo': 'Ocultar fragmentos de “solo si hay tiempo”', 'Só se der tempo': 'Solo si hay tiempo',
  'Diminuir fonte': 'Reducir letra', 'Aumentar fonte': 'Aumentar letra', 'Claro ou escuro': 'Claro u oscuro', 'Fim do esboço': 'Fin del bosquejo', 'Tópico anterior': 'Tema anterior', 'Próximo tópico': 'Tema siguiente',
  'Tempo da pregação': 'Tiempo de la predicación', 'Tópico': 'Tema', 'Real': 'Real', 'Em vermelho: tópicos que passaram mais de 25% do tempo planejado.': 'En rojo: temas que pasaron más del 25 % del tiempo planeado.',
  'Descartar': 'Descartar', 'Salvar no esboço': 'Guardar en el bosquejo', 'Tempo salvo no esboço': 'Tiempo guardado en el bosquejo', 'Tempo-alvo da mensagem (minutos)': 'Tiempo objetivo del mensaje (minutos)', 'Começar ensaio': 'Empezar ensayo',
  'Ocultando “só se der tempo”': 'Ocultando “solo si hay tiempo”', 'Mostrando tudo': 'Mostrando todo',
  // ajustes
  'Você': 'Tú', 'Nome (aparece na saudação e no PDF)': 'Nombre (aparece en el saludo y en el PDF)', 'Ex.: Pr. João': 'Ej.: Pr. Juan', 'Nome salvo': 'Nombre guardado',
  'Aparência e acessibilidade': 'Apariencia y accesibilidad', 'Automático': 'Automático', 'Claro': 'Claro', 'Escuro': 'Oscuro', 'Tamanho do texto do aplicativo': 'Tamaño del texto de la app', 'Normal': 'Normal', 'Grande': 'Grande', 'Muito grande': 'Muy grande',
  'Alto contraste (textos e bordas mais fortes)': 'Alto contraste (textos y bordes más fuertes)', 'No Modo Púlpito, a letra se ajusta com A− e A+, e os dois temas já usam contraste máximo.': 'En el Modo Púlpito, la letra se ajusta con A− y A+, y ambos temas ya usan contraste máximo.',
  'Idioma': 'Idioma', 'Em espanhol, a Bíblia padrão passa a ser a Reina-Valera 1909 (domínio público). A sugestão de versículos entende frases em espanhol pelo modelo local.': 'En español, la Biblia predeterminada pasa a ser la Reina-Valera 1909 (dominio público). La sugerencia de versículos entiende frases en español con el modelo local.', 'Versões bíblicas': 'Versiones bíblicas', 'Importar arquivo': 'Importar archivo', 'Remover': 'Quitar', 'Formato do arquivo': 'Formato del archivo',
  'incluída (texto livre)': 'incluida (texto libre)', 'incluída (com autorização do detentor)': 'incluida (con autorización del titular)', 'importada neste aparelho': 'importada en este dispositivo', 'conectada por API': 'conectada por API', 'não instalada · requer licença': 'no instalada · requiere licencia',
  'Cores e categorias de destaque': 'Colores y categorías de resaltado', 'Excluir categoria': 'Eliminar categoría', 'Restaurar sugestão inicial': 'Restaurar sugerencia inicial', 'Mantenha ao menos uma categoria': 'Mantén al menos una categoría',
  'IA local · Sugerir versículo': 'IA local · Sugerir versículo', 'Usar modelo local de sentido (recomendado)': 'Usar modelo local de sentido (recomendado)', 'Testar modelo': 'Probar modelo', 'Testando…': 'Probando…',
  'IA em nuvem (opcional)': 'IA en la nube (opcional)', 'Desligada por padrão.': 'Desactivada por defecto.', 'Permitir IA em nuvem': 'Permitir IA en la nube', 'Endereço (compatível com OpenAI)': 'Dirección (compatible con OpenAI)', 'Modelo': 'Modelo', 'Chave de API': 'Clave de API',
  'Backup e sincronização': 'Copia de seguridad y sincronización', 'Fazer backup agora': 'Hacer copia ahora', 'Backup protegido por senha': 'Copia protegida con contraseña', 'criptografado (AES-256): ideal para nuvem e para sincronizar': 'cifrada (AES-256): ideal para la nube y para sincronizar',
  'Abrir backup / sincronizar de outro aparelho': 'Abrir copia / sincronizar desde otro dispositivo', 'Lembrar de fazer backup a cada': 'Recordar hacer copia cada', 'nunca': 'nunca', '3 dias': '3 días', '7 dias': '7 días', '14 dias': '14 días', '30 dias': '30 días',
  'Nenhum backup feito ainda.': 'Aún no se hizo ninguna copia.', 'Crie uma senha para o backup': 'Crea una contraseña para la copia', 'mínimo 6 caracteres': 'mínimo 6 caracteres', 'Continuar': 'Continuar', 'Repita a senha': 'Repite la contraseña', 'Criar backup': 'Crear copia',
  'Use pelo menos 6 caracteres': 'Usa al menos 6 caracteres', 'As senhas não conferem': 'Las contraseñas no coinciden', 'Backup feito ✓': 'Copia hecha ✓', 'Senha do backup': 'Contraseña de la copia', 'Abrir': 'Abrir', 'Arquivo salvo em Downloads': 'Archivo guardado en Descargas',
  'Sobre': 'Acerca de', 'Sem rede social, sem anúncios, sem rastreamento.': 'Sin redes sociales, sin anuncios, sin rastreo.', 'Ver a apresentação de novo': 'Ver la presentación otra vez',
  // atualização e boas-vindas
  'Nova versão do Lâmpada disponível.': 'Nueva versión de Lámpara disponible.', 'Atualizar': 'Actualizar', 'Atualizando…': 'Actualizando…',
  'Bem-vindo ao Lâmpada': 'Bienvenido a Lámpara', 'Pular': 'Saltar', 'Próximo': 'Siguiente', 'Começar': 'Empezar', 'Como você quer ser chamado?': '¿Cómo quieres que te llamemos?', 'Criar um esboço de exemplo para explorar': 'Crear un bosquejo de ejemplo para explorar',
  'Bíblia, plano e pregação num só lugar': 'Biblia, plan y predicación en un solo lugar', 'Leia a Bíblia, acompanhe o plano de leitura e monte seus esboços. Tudo fica no seu aparelho e funciona sem internet.': 'Lee la Biblia, sigue el plan de lectura y arma tus bosquejos. Todo queda en tu dispositivo y funciona sin internet.',
  'Esboço limpo, anotações por trás': 'Bosquejo limpio, notas detrás', 'Selecione uma palavra e toque em Destacar: ela ganha cor e uma mini-anotação que abre num toque. No esboço aparece só a sigla (Tg 2:19); o versículo abre por cima.': 'Selecciona una palabra y toca Resaltar: recibe color y una mini-nota que se abre con un toque. En el bosquejo aparece solo la sigla (Tg 2:19); el versículo se abre encima.',
  'Letra grande, tópico atual em destaque, cronômetro discreto com tempo-alvo e tela sempre acesa. Converta o estudo num esboço de púlpito enxuto com um toque.': 'Letra grande, tema actual resaltado, cronómetro discreto con tiempo objetivo y pantalla siempre encendida. Convierte el estudio en un bosquejo de púlpito breve con un toque.',
  "Roteiro de preparo": "Guía de preparación",
  "Ideia central": "Idea central",
  "Ex.: A fé que salva se mostra em obediência": "Ej.: La fe que salva se muestra en obediencia",
  "Contexto do texto (autor, destinatários, situação)": "Contexto del texto (autor, destinatarios, situación)",
  "Palavras-chave e estrutura do texto": "Palabras clave y estructura del texto",
  "Ideia central em uma frase": "Idea central en una frase",
  "Ligação com Cristo e o evangelho": "Conexión con Cristo y el evangelio",
  "Aplicação prática para a igreja": "Aplicación práctica para la iglesia",
  "Ilustração escolhida": "Ilustración elegida",
  "Apelo e conclusão": "Llamado y conclusión",
  "Orei por esta mensagem": "Oré por este mensaje",
  "Sobre o livro": "Sobre el libro",
  "Autor": "Autor",
  "Para quem": "Para quién",
  "Versículo-chave": "Versículo clave",
  "Datas aproximadas; autoria segundo a tradição quando o livro não a declara.": "Fechas aproximadas; autoría según la tradición cuando el libro no la declara.",
  "Grifar": "Subrayar",
  "Sem grifo": "Sin subrayado",
  "Grifar com esta cor": "Subrayar con este color",
  "Minha nota neste versículo": "Mi nota en este versículo",
  "Escreva uma observação; ela aparece sempre que você ler este texto": "Escribe una observación; aparecerá siempre que leas este texto",
  "Minha nota:": "Mi nota:",
  "Ver todas as passagens": "Ver todos los pasajes",
  "Mostrar mais": "Mostrar más",
  "Meia folha (A5)": "Media hoja (A5)",
  "letra grande, para levar ao púlpito no papel": "letra grande, para llevar al púlpito en papel",
  "Enviar resumo para a igreja (WhatsApp)": "Enviar resumen a la iglesia (WhatsApp)",
  "Resumo para a igreja": "Resumen para la iglesia",
  "Sem anotações pessoais. Palavras-chave vão em negrito no WhatsApp.": "Sin notas personales. Las palabras clave van en negrita en WhatsApp.",
  "Compartilhar": "Compartir",
  "Bíblia ao lado": "Biblia al lado",
  "Mostrar a Bíblia ao lado do esboço": "Mostrar la Biblia junto al bosquejo",
  "Toque num versículo para inserir a sigla no tópico em que você está.": "Toca un versículo para insertar la sigla en el tema en que estás.",
  "Sincronização automática (Google Drive)": "Sincronización automática (Google Drive)",
  "Ativar sincronização automática": "Activar sincronización automática",
  "ID do cliente do Google (OAuth)": "ID de cliente de Google (OAuth)",
  "Ainda não sincronizado.": "Aún no sincronizado.",
  "Conectar e sincronizar agora": "Conectar y sincronizar ahora",
  "Desconectar": "Desconectar",
  "Como conseguir o ID do cliente (grátis, uma vez só)": "Cómo obtener el ID de cliente (gratis, una sola vez)",
  "Sincronizando…": "Sincronizando…",
  "Desconectado do Google Drive": "Desconectado de Google Drive",
  "ID salvo": "ID guardado",
  "Google Drive: toque para sincronizar": "Google Drive: toca para sincronizar",
  "Usar da biblioteca de ilustrações…": "Usar de la biblioteca de ilustraciones…",
  "Encerrar e ver o tempo de cada tópico": "Terminar y ver el tiempo de cada tema",
  'Sem conexão': 'Sin conexión', 'Esboço não encontrado.': 'Bosquejo no encontrado.', 'Nada encontrado': 'Nada encontrado',
};

const RULES = [
  [/^(Bom dia|Boa tarde|Boa noite), (.+)\.$/, (m, a, b) => `${ES[a]}, ${b === 'pastor' ? 'pastor' : b}.`],
  [/^(\d+) de (\d+) capítulos · hoje é o dia (\d+)$/, (m, a, b, c) => `${a} de ${b} capítulos · hoy es el día ${c}`],
  [/^(\d+)\/(\d+) capítulos · (\d+)\/(\d+) dias concluídos$/, (m, a, b, c, d) => `${a}/${b} capítulos · ${c}/${d} días completados`],
  [/^Dia (\d+)( · hoje)?$/, (m, a, h) => `Día ${a}${h ? ' · hoy' : ''}`],
  [/^Salvo às (.+)$/, (m, a) => `Guardado a las ${a}`],
  [/^(\d+|150\+) resultado\(s\)$/, (m, a) => `${a} resultado(s)`],
  [/^Favoritos \((\d+)\)$/, (m, a) => `Favoritos (${a})`],
  [/^Filtros \((\d+)\)$/, (m, a) => `Filtros (${a})`],
  [/^Último backup: (.+) \(há (\d+) dias?\)$/, (m, a, b) => `Última copia: ${a} (hace ${b} día${b === '1' ? '' : 's'})`],
  [/^Seu último backup foi há (\d+) dias\.$/, (m, a) => `Tu última copia fue hace ${a} días.`],
  [/^Última pregação: (.+)$/, (m, a) => `Última predicación: ${a.replace('menos de 1 min', 'menos de 1 min').replace('alvo', 'objetivo')}`],
  [/^(\d+) referência\(s\) · Treasury of Scripture Knowledge$/, (m, a) => `${a} referencia(s) · Treasury of Scripture Knowledge`],
  [/^Referências de (.+)$/, (m, a) => `Referencias de ${a}`],
  [/^(Hebraico|Grego) · (.+)$/, (m, a, b) => `${ES[a]} · ${b}`],
  [/^Versículo (\d+)$/, (m, a) => `Versículo ${a}`],
  [/^Inserir (.+ \d+(:[\d,-]+)?)$/, (m, a) => `Insertar ${a}`],
  [/^(.+) inserido$/, (m, a) => `${a} insertado`],
  [/^(\d+) esboços criados na agenda$/, (m, a) => `${a} bosquejos creados en la agenda`],
  [/^Sincronizado: (\d+) novos, (\d+) atualizados$/, (m, a, b) => `Sincronizado: ${a} nuevos, ${b} actualizados`],
  [/^Ensaio: (\d+) min, os tópicos avançam sozinhos$/, (m, a) => `Ensayo: ${a} min, los temas avanzan solos`],
  [/^Dia (\d+) concluído$/, (m, a) => `Día ${a} completado`],
  [/^usada (\d+)x · última: (.+)$/, (m, a, b) => `usada ${a} veces · última: ${b}`],
  [/^Versão (\S+) · (.+)$/, (m, a, b) => `Versión ${a} · ${b}`],
  [/^Sincronizado agora ✓ \((\d+) novos, (\d+) atualizados\)$/, (m, a, b) => `Sincronizado ahora ✓ (${a} nuevos, ${b} actualizados)`],
  [/^Última sincronização: (.+)$/, (m, a) => `Última sincronización: ${a}`],
  [/^(\d+) passagem\(ns\)$/, (m, a) => `${a} pasaje(s)`],
  [/^(\d+)\/(\d+)$/, (m) => m],
  [/^(\d+) tópicos$/, (m, a) => `${a} temas`],
  [/^Mover “(.+)” para a lixeira\? Dá para restaurar por 30 dias\.$/, (m, a) => `¿Mover “${a}” a la papelera? Se puede restaurar durante 30 días.`],
  [/^(\S+) · continuar lendo$/, (m, a) => `${a} · seguir leyendo`],
  [/^(.+) (\d+) ▾$/, (m, a, b) => (BOOK.has(a) ? `${BOOK.get(a)} ${b} ▾` : m)],
  [/^(.+) (\d+)$/, (m, a, b) => (BOOK.has(a) ? `${BOOK.get(a)} ${b}` : m)],
];

function tr(text) {
  const t = text.trim(); if (!t) return null;
  if (ES[t] !== undefined) return text.replace(t, ES[t]);
  if (BOOK.has(t)) return text.replace(t, BOOK.get(t));
  for (const [re, fn] of RULES) { const m = t.match(re); if (m) { const out = fn(...m); if (out !== m[0]) return text.replace(t, out); } }
  return null;
}

// Nunca traduz o conteúdo: texto bíblico, esboços, anotações, títulos digitados, campos de edição
const SKIP = '.tx,.ptx,.v,.vp-text,.sg-text,.fv,.orig,.hl-note,.hl-trecho,.pl-body h1,.lex-head,.xlist .item span,.libitem p.small,.title-inp,[contenteditable],textarea,.pdoc,.ocard-main b,.reader h2 + .v,.credit,#print';
function attrs(el) { for (const a of ['placeholder', 'aria-label', 'title', 'data-ph']) { const v = el.getAttribute(a); if (v) { const t = tr(v); if (t) el.setAttribute(a, t); } } }
function textNode(n) { const p = n.parentElement; if (!p || p.closest(SKIP)) return; const t = tr(n.nodeValue); if (t !== null && t !== n.nodeValue) n.nodeValue = t; }
function walk(root) {
  if (lang !== 'es' || !root || (root.closest && root.closest(SKIP))) return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let n = root;
  do { if (n.nodeType === 1) attrs(n); else textNode(n); } while ((n = tw.nextNode()));
}

let obs = null;
export function setLang(l) {
  lang = l === 'es' ? 'es' : 'pt';
  document.documentElement.lang = lang === 'es' ? 'es' : 'pt-BR';
  if (lang === 'es') {
    walk(document.body);
    if (!obs) {
      obs = new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') { textNode(m.target); continue; } m.addedNodes.forEach((n) => (n.nodeType === 3 ? textNode(n) : n.nodeType === 1 && walk(n))); } });
      obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  } else if (obs) { obs.disconnect(); obs = null; }
}
export const t = (s) => (lang === 'es' ? (tr(s) ?? s) : s);
