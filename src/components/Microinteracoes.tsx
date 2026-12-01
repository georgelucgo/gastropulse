import { Colors } from "@/constants/theme";
import type { ComponentRef } from "react";
import { useEffect, useRef, type ReactNode } from "react";
import {
    Animated,
    Platform,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from "react-native";
import Svg, {
    Circle,
    Defs,
    LinearGradient,
    Path,
    Rect,
    Stop,
} from "react-native-svg";

// Inclinação suave baseada na posição do mouse.
export function TiltCard({
  children,
  style,
}: {
  children: ReactNode;
  style: StyleProp<ViewStyle>;
}) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const elemento = ref.current as unknown as HTMLElement | null;
    if (!elemento || !elemento.addEventListener) return;
    function mover(e: MouseEvent) {
      if (
        !elemento ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      const r = elemento.getBoundingClientRect();
      elemento.style.transform = `perspective(900px) rotateX(${(0.5 - (e.clientY - r.top) / r.height) * 10}deg) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 10}deg)`;
    }
    function sair() {
      if (elemento) elemento.style.transform = "";
    }
    elemento.style.transition = "transform 120ms ease-out";
    elemento.addEventListener("mousemove", mover);
    elemento.addEventListener("mouseleave", sair);
    return () => {
      elemento.removeEventListener("mousemove", mover);
      elemento.removeEventListener("mouseleave", sair);
      sair();
    };
  }, []);
  return (
    <View ref={ref} style={style}>
      {children}
    </View>
  );
}

// Faixa luminosa que atravessa o esqueleto durante o carregamento.
export function Shimmer({ largura }: { largura: number }) {
  const larguraSegura = Math.max(1, largura); // Evita SVG com width negativo durante montagem da web.
  const animacao = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(animacao, {
        toValue: 1,
        duration: 1100,
        useNativeDriver: Platform.OS !== "web",
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [animacao]);
  return (
    <View
      accessibilityLabel="Carregando"
      style={{
        width: larguraSegura,
        height: 320,
        borderRadius: 18,
        backgroundColor: "#e2e8f0",
        overflow: "hidden",
      }}
    >
      <View style={{ height: 205, backgroundColor: "#cbd5e1" }} />
      <View
        style={{
          margin: 14,
          height: 20,
          width: "70%",
          backgroundColor: "#cbd5e1",
          borderRadius: 6,
        }}
      />
      <View
        style={{
          marginHorizontal: 14,
          height: 14,
          width: "45%",
          backgroundColor: "#cbd5e1",
          borderRadius: 6,
        }}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [
              {
                translateX: animacao.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-larguraSegura, larguraSegura],
                }),
              },
            ],
          },
        ]}
      >
        <Svg width={larguraSegura} height="100%">
          <Defs>
            <LinearGradient id="brilho" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0" stopColor="white" stopOpacity={0} />
              <Stop offset="0.5" stopColor="white" stopOpacity={0.7} />
              <Stop offset="1" stopColor="white" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#brilho)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

export function RefreshIndicator({
  ativo,
  progresso,
}: {
  ativo: boolean;
  progresso: number;
}) {
  const giro = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!ativo) {
      giro.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(giro, {
        toValue: 1,
        duration: 750,
        useNativeDriver: Platform.OS !== "web",
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [ativo, giro]);
  return (
    <View style={{ alignItems: "center", padding: 10, gap: 4 }}>
      <Animated.View
        style={{
          transform: [
            {
              rotate: ativo
                ? giro.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0deg", "360deg"],
                  })
                : `${progresso * 4}deg`,
            },
          ],
        }}
      >
        <Svg width={28} height={28} viewBox="0 0 28 28">
          <Circle
            cx={14}
            cy={14}
            r={10}
            stroke={Colors.primary}
            strokeWidth={2}
            fill="none"
            strokeDasharray="45 18"
          />
          <Path
            d="M23 4 L24 11 L17 10"
            stroke={Colors.primary}
            strokeWidth={2}
            fill="none"
          />
        </Svg>
      </Animated.View>
      <Text style={{ color: Colors.textSecondary, fontSize: 12 }}>
        {ativo ? "Atualizando..." : "Puxe para atualizar ou toque aqui"}
      </Text>
    </View>
  );
}

// A transição aguarda a montagem da foto na tela de detalhes.
type Transicao = { finished: Promise<void> };
let pendente: { id: string; concluir: () => void } | undefined;
export function abrirDetalhes(id: string, navegar: () => void) {
  if (Platform.OS !== "web" || typeof document === "undefined") {
    navegar();
    return;
  }
  const doc = document as unknown as {
    startViewTransition?: (callback: () => Promise<void>) => Transicao;
  };
  const foto = document.getElementById(`foto-card-${id}`);
  if (
    !doc.startViewTransition ||
    !foto ||
    pendente ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    navegar();
    return;
  }
  foto.style.setProperty("view-transition-name", "foto-prato");
  let destino: HTMLElement | null = null;
  const transicao = doc.startViewTransition(async () => {
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        pendente = undefined;
        resolve();
      }, 1500);
      pendente = {
        id,
        concluir: () => {
          clearTimeout(timer);
          pendente = undefined;
          resolve();
        },
      };
      navegar();
    });
    foto.style.removeProperty("view-transition-name");
    destino = document.getElementById(`foto-detalhe-${id}`);
    destino?.style.setProperty("view-transition-name", "foto-prato");
  });
  const limpar = () => {
    foto.style.removeProperty("view-transition-name");
    destino?.style.removeProperty("view-transition-name");
  };
  void transicao.finished.then(limpar, limpar);
}
export function concluirTransicao(id: string) {
  if (pendente?.id === id) pendente.concluir();
}
