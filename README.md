# Supermercado do Povo — Sistema de caixa e estoque

Sistema web em HTML, CSS e JavaScript puros, sem build. Hospedado no Vercel.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Estrutura das telas: Caixa, Painel, Produtos, Estoque e Vendas |
| `style.css` | Visual do sistema e formato do cupom de 80 mm na impressão |
| `app.js` | Toda a lógica: caixa, produtos, estoque, vendas e cupom |
| `sw.js` | Guarda o sistema no computador para abrir sem internet |
| `manifest.json`, `icon.png`, `icon-512.png`, `logo.jpg` | Ícone e logo |
| `vercel.json` | Faz o `sw.js` sempre buscar a versão nova |

## Publicar

1. No GitHub, crie um repositório e envie estes arquivos na raiz.
2. No Vercel: **Add New → Project**, importe o repositório e clique em **Deploy**. Não tem build nem configuração.

## Abrir no computador do mercado

Atalho na área de trabalho com o destino:

```
"C:\Program Files\Google\Chrome\Application\chrome.exe" --app=https://SEU-LINK.vercel.app --kiosk-printing --user-data-dir="C:\SupermercadoDoPovo"
```

- `--kiosk-printing` imprime o cupom direto na impressora padrão, sem janela.
- Os dados ficam no navegador, dentro de `C:\SupermercadoDoPovo`. Para backup, copie essa pasta.

## Próximo passo

Ligar ao Supabase, como na barbearia, para guardar os dados na nuvem.
