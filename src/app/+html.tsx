import {
    ScrollViewStyleReset,
    useServerDocumentContext,
} from "expo-router/html";
import type { PropsWithChildren } from "react";

export default function Root({ children }: PropsWithChildren) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } =
    useServerDocumentContext();

  return (
    <html lang="pt-BR" {...htmlAttributes}>
      <head>
        <title>GastroPulse | Descubra pratos perto de você</title>
        <meta
          name="description"
          content="Explore pratos e restaurantes próximos, salve favoritos, resgate cupons e acompanhe pedidos pelo GastroPulse."
        />
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        <meta name="theme-color" content="#E94E1B" />

        <link rel="manifest" href="/manifest.json" />

        <ScrollViewStyleReset />

        {headNodes}
      </head>

      <body {...bodyAttributes}>
        {children}
        {bodyNodes}

        {!__DEV__ && (
          <script
            dangerouslySetInnerHTML={{
              __html: `
                if ("serviceWorker" in navigator) {
                  window.addEventListener("load", () => {
                    navigator.serviceWorker.register("/sw.js")
                      .then(() => {
                        console.log("Service Worker registrado!");
                      })
                      .catch((erro) => {
                        console.error("Erro no Service Worker:", erro);
                      });
                  });
                }
              `,
            }}
          />
        )}
      </body>
    </html>
  );
}
