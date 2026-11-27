# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript and enable type-aware lint rules. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Menu lateral da loja

Os componentes da loja ficam em `src/components` e os estilos globais do Tailwind ficam em `src/index.css`. O painel em `src/components/ui/curved-menu.jsx` recebe seus links de `src/components/StoreNavigation.jsx`. Essa pasta mantém o painel reutilizável entre os cabeçalhos da loja. A integração usa o React Router e CSS no projeto Vite atual.

Para incorporar outros componentes em TSX, instale `typescript` como dependência de desenvolvimento, configure o `tsconfig.json` e use `npx tsc --noEmit` para conferir os tipos. Para importar componentes do shadcn, configure o alias `@/` para `src/` no Vite e no `tsconfig.json` e execute `npx shadcn@latest init` na pasta `frontend`. O projeto já usa Tailwind CSS. [TypeScript no Vite](https://vite.dev/guide/features.html#typescript) · [shadcn/ui em projetos Vite](https://ui.shadcn.com/docs/installation/vite)
