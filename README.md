# Supermercado do Povo — Caixa + Retaguarda

Dois sistemas separados que usam o mesmo banco de dados (Supabase):

| Sistema | Endereço | Onde fica | O que faz |
|---|---|---|---|
| **Caixa (PDV)** | `/caixa/` | Computador do balcão | Vende, recebe, imprime o cupom, abre e fecha o caixa. Continua vendendo sem internet e envia as vendas quando a conexão volta. |
| **Retaguarda** | `/retaguarda/` | Computador do escritório | Produtos, entradas com ou sem nota fiscal, estoque, vendas, cancelamentos, relatórios e configurações. |

Cadastrou ou mudou o preço na Retaguarda, o Caixa recebe. Vendeu no Caixa, o estoque baixa na Retaguarda.

## Instalação (uma vez)

### 1. Supabase
1. Crie um projeto novo em supabase.com.
2. **SQL Editor → New query**: cole todo o arquivo `supabase.sql` e clique em **Run**.
3. **Authentication → Users → Add user → Create new user**: e-mail e senha do mercado, com **Auto Confirm User** marcado.
4. **Authentication → Sign In / Providers**: desligue **Allow new users to sign up**. Assim ninguém de fora cria conta.
5. **Project Settings → API**: copie a **Project URL** e a chave **anon public**.

### 2. config.js
Cole a URL e a chave no `config.js`.

### 3. GitHub + Vercel
Suba a pasta inteira, com as subpastas `caixa`, `retaguarda` e `shared`, num repositório novo. Depois importe no Vercel e clique em **Deploy**.

### 4. Nos computadores do mercado
- **Balcão**: atalho do Chrome com impressão direta:
  ```
  "C:\Program Files\Google\Chrome\Application\chrome.exe" --app=https://SEU-LINK.vercel.app/caixa/ --kiosk-printing --user-data-dir="C:\SupermercadoDoPovo"
  ```
- **Escritório**: abra `https://SEU-LINK.vercel.app/retaguarda/`.
- Em cada computador, entre **uma vez** com o e-mail e a senha do passo 1.3. Depois fica conectado.

## Arquivos

| Arquivo | O que é |
|---|---|
| `supabase.sql` | Tabelas, segurança e as funções de venda, cancelamento, entradas e caixa |
| `config.js` | URL e chave do Supabase, e o nome do caixa |
| `index.html` | Página inicial com os dois botões |
| `shared/base.css`, `shared/comum.js` | Visual, login, cupom e balança (usados pelos dois) |
| `caixa/index.html`, `caixa/caixa.js`, `caixa/sw.js` | O Caixa e o funcionamento sem internet |
| `retaguarda/index.html`, `retaguarda/retaguarda.js` | A Retaguarda |

## Etiquetas de preço (prateleira)
Retaguarda → Produtos → **Imprimir etiquetas** (ou o botão **Etiqueta** em cada produto).
Sai na impressora de cupom de 80 mm (ex.: Elgin i8): nome, preço e código de barras.
O botão **Novos e preços alterados hoje** coloca na lista tudo que precisa de etiqueta nova.
A impressora fica no computador do caixa: lá, clique em **Trocar sistema → Retaguarda** para imprimir.
Se a guilhotina não cortar entre uma etiqueta e outra, troque o **Corte** para "Tudo numa tira só".

## Observações
- O caixa precisa de internet para **abrir** e **fechar** o caixa. Vender e fazer sangria funcionam sem internet.
- Mais de um caixa: cada computador do balcão precisa de um nome diferente em `terminal`.
- O sistema começa vazio. Os produtos podem entrar pela planilha (Retaguarda → Produtos → Importar planilha).
