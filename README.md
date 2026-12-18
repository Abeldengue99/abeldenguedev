# Dev Abel Dengue

Portfólio pessoal estático, feito com HTML, CSS e JavaScript. Inclui versões em português e inglês, projectos, trajectória, contactos e imagens de apresentação.

## Executar localmente

Com o XAMPP, coloque a pasta na raiz `htdocs` e abra `http://localhost/Dev%20Abel%20Dengue/`. O site não precisa de instalar dependências nem de configurar uma base de dados.

## Publicar

O projecto pode ser publicado como site estático a partir da raiz do repositório. Para GitHub Pages, seleccione a branch `main` e a pasta raiz nas definições de Pages.

## Segurança e privacidade

- O site não tem backend, autenticação, formulário de envio de ficheiros ou armazenamento de dados de visitantes.
- As páginas aplicam uma Content Security Policy que permite scripts locais e as folhas de estilo/fontes do Google Fonts usadas pelo design.
- Em alojamento Apache, o `.htaccess` acrescenta cabeçalhos de segurança, desactiva a listagem de pastas e bloqueia o acesso a caminhos ocultos como `.git` e `.env`.
- GitHub Pages não aplica regras `.htaccess`; nesse alojamento, a política CSP definida no HTML continua activa, mas os restantes cabeçalhos dependem do serviço de alojamento.
- Imagens visíveis num portfólio público são enviadas ao navegador e podem ser guardadas por quem visita. Não existe uma forma fiável de impedir o download sem restringir o acesso ao próprio site.
- O repositório ignora o CV, uma fotografia não usada, uma captura duplicada e as definições locais do editor. Não guarde palavras-passe, tokens ou chaves privadas no repositório.
