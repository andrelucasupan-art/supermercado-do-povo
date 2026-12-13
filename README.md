# Supermercado do Povo — Sistema de caixa e estoque

Sistema web em HTML, CSS e JavaScript puros, sem build. Hospedado no Vercel.

## Primeiro uso

Não tem login: abre direto no caixa.
O sistema vem com produtos e vendas de exemplo. Para apagar tudo antes de usar de verdade: Configurações → Começar do zero.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Telas: Caixa, Clientes, Estoque, Painel, Produtos, Vendas, Relatórios e Configurações |
| `style.css` | Visual e formato do cupom de 80 mm |
| `app.js` | Toda a lógica. Os dados passam por `load()` e `save()`, o ponto para ligar ao Supabase |
| `sw.js` | Guarda o sistema no computador para abrir sem internet |
| `manifest.json`, `icon.png`, `icon-512.png`, `logo.jpg` | Ícone e logo |
| `vercel.json` | Faz o `sw.js` sempre buscar a versão nova |

## Atalhos do caixa

| Tecla | Ação |
|---|---|
| F1 | Lista de atalhos |
| F2 | Volta para a busca |
| Enter | Adiciona o produto |
| F3 | Muda a quantidade do último item |
| Del | Tira o último item (com a busca vazia) |
| F4 | Finaliza a venda e imprime |
| F5 | Troca a forma de pagamento |
| F6 | Desconto |
| F7 | Consulta de preço |
| F8 | Sangria ou suprimento |
| F9 | Fecha o caixa |
| Esc | Cancela a venda |

## Publicar

1. No GitHub, envie estes arquivos na raiz do repositório.
2. No Vercel: **Add New → Project**, importe o repositório e clique em **Deploy**.

## Abrir no computador do mercado

Atalho na área de trabalho com o destino:

```
"C:\Program Files\Google\Chrome\Application\chrome.exe" --app=https://SEU-LINK.vercel.app --kiosk-printing --user-data-dir="C:\SupermercadoDoPovo"
```

`--kiosk-printing` imprime o cupom direto na impressora padrão, sem janela.
