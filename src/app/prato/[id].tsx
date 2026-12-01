import { Shimmer, concluirTransicao } from "@/components/Microinteracoes";
import ProModal from "@/components/ProModal";
import { Colors } from "@/constants/theme";
import { carregarPratos } from "@/data/cardapioStorage";
import { MOCK_DISHES } from "@/data/mockDishes";
import type { Dish } from "@/types/dish";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useLayoutEffect, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

export default function DetalhePrato() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const [prato, setPrato] = useState<Dish | undefined>(undefined);
  const [carregando, setCarregando] = useState(true);
  const [favorito, setFavorito] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
  const [fotoAtual, setFotoAtual] = useState(0);
  const [zoomAberto, setZoomAberto] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    async function carregar() {
      setCarregando(true);
      try {
        const [salvos, pro, cardapio] = await Promise.all([
          AsyncStorage.getItem("gp_favoritos"),
          AsyncStorage.getItem("gp_pro"),
          carregarPratos(),
        ]);
        const encontrado = cardapio.find((item) => item.id === id);
        setPrato(encontrado);
        const ids: string[] | null = salvos ? JSON.parse(salvos) : null;
        setFavorito(ids ? ids.includes(id) : !!encontrado?.isFavorite);
        setIsPro(pro === "true");
      } catch (erro) {
        console.log("Erro ao carregar detalhes", erro);
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, [id]);

  useLayoutEffect(() => {
    if (!carregando) concluirTransicao(id);
  }, [carregando, id]);

  if (carregando) {
    return (
      <View style={styles.tela}>
        <Shimmer largura={width} />
      </View>
    );
  }

  if (!prato) {
    return (
      <View style={styles.tela}>
        <Text style={styles.titulo}>Prato não encontrado.</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.botaoClaro}>Voltar</Text>
        </Pressable>
      </View>
    );
  }

  const fotos = prato.gallery?.length ? prato.gallery : [prato.image];

  async function favoritar() {
    if (!prato) return;
    const salvo = await AsyncStorage.getItem("gp_favoritos");
    const ids: string[] = salvo
      ? JSON.parse(salvo)
      : MOCK_DISHES.filter((item) => item.isFavorite).map((item) => item.id);
    const novos = ids.includes(prato.id)
      ? ids.filter((item) => item !== prato.id)
      : [...ids, prato.id];
    await AsyncStorage.setItem("gp_favoritos", JSON.stringify(novos));
    setFavorito(novos.includes(prato.id));
  }

  async function compartilhar() {
    if (!prato) return;
    try {
      const texto = `Confira ${prato.name} do ${prato.restaurant} no GastroPulse!`;
      if (Platform.OS === "web") {
        const url = window.location.href;
        if (typeof navigator.share === "function") {
          await navigator.share({ title: prato.name, text: texto, url });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(`${texto} ${url}`);
          setAviso("Link copiado!");
        } else {
          window.prompt("Copie o link do prato:", url);
        }
      } else {
        await Share.share({ message: texto });
      }
    } catch (erro) {
      if (erro instanceof Error && erro.name === "AbortError") return;
      setAviso("Não foi possível compartilhar.");
    }
  }

  async function ativarPro() {
    await AsyncStorage.setItem("gp_pro", "true");
    setIsPro(true);
    setModalAberto(false);
    Alert.alert("PRO ativado!", "Assinatura de demonstração ativada.");
  }

  return (
    <View style={styles.tela}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.barra}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.voltar}>‹ Voltar</Text>
          </Pressable>
          <Pressable onPress={compartilhar}>
            <Text style={styles.voltar}>Compartilhar ↗</Text>
          </Pressable>
        </View>

        {!!aviso && <Text style={styles.contador}>{aviso}</Text>}
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={(evento) =>
            setFotoAtual(Math.round(evento.nativeEvent.contentOffset.x / width))
          }
          scrollEventThrottle={100}
        >
          {fotos.map((foto, index) => (
            <Image
              key={index}
              nativeID={index === 0 ? `foto-detalhe-${id}` : undefined}
              source={typeof foto === "string" ? { uri: foto } : foto}
              style={{ width, height: 280 }}
              resizeMode="cover"
            />
          ))}
        </ScrollView>
        {fotos.length > 1 && (
          <Text style={styles.contador}>
            Foto {fotoAtual + 1} de {fotos.length}
          </Text>
        )}

        <Pressable
          style={[styles.botaoBorda, { marginHorizontal: 20 }]}
          onPress={() => {
            if (!isPro) {
              setModalAberto(true);
              return;
            }
            setZoom(1);
            setZoomAberto(true);
          }}
        >
          <Text style={styles.botaoClaro}>
            🔍 {isPro ? "Ampliar foto" : "Zoom exclusivo PRO"}
          </Text>
        </Pressable>
        <View style={styles.conteudo}>
          <Text style={styles.titulo}>{prato.name}</Text>
          <Text style={styles.cinza}>
            {prato.restaurant} • {prato.distance}
          </Text>
          {prato.address && (
            <Text style={styles.cinza}>📍 {prato.address}</Text>
          )}
          <View style={styles.linha}>
            <Text style={styles.preco}>
              R$ {prato.price.toFixed(2).replace(".", ",")}
            </Text>
            <Text style={styles.cinza}>⏱ {prato.prepTime}</Text>
          </View>

          <Pressable onPress={favoritar} style={styles.botaoBorda}>
            <Text style={styles.botaoClaro}>
              {favorito ? "♥ Remover dos favoritos" : "♡ Salvar nos favoritos"}
            </Text>
          </Pressable>
          <Text style={styles.descricao}>{prato.description}</Text>

          <Text style={styles.secao}>Informações nutricionais e alérgenos</Text>
          <View style={styles.nutricao}>
            {prato.nutritionalInfo ? (
              <View style={!isPro && { opacity: 0.12 }}>
                <Text style={styles.cinza}>
                  Calorias: {prato.nutritionalInfo.calories}
                </Text>
                <Text style={styles.cinza}>
                  Carboidratos: {prato.nutritionalInfo.carbs}
                </Text>
                <Text style={styles.cinza}>
                  Proteínas: {prato.nutritionalInfo.protein}
                </Text>
                <Text style={styles.cinza}>
                  Gorduras: {prato.nutritionalInfo.fat}
                </Text>
                <Text style={styles.cinza}>
                  Alérgenos: {prato.nutritionalInfo.allergens.join(", ")}
                </Text>
              </View>
            ) : (
              <Text style={styles.cinza}>
                Dados nutricionais não disponíveis.
              </Text>
            )}
            {!isPro && (
              <View style={styles.bloqueio}>
                <Text style={styles.bloqueioTexto}>
                  🔒 Exclusivo GastroPulse Pass
                </Text>
                <Pressable
                  style={styles.botao}
                  onPress={() => setModalAberto(true)}
                >
                  <Text style={styles.botaoTexto}>Desbloquear com PRO</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
      <Modal
        visible={zoomAberto}
        onRequestClose={() => setZoomAberto(false)}
        animationType="fade"
      >
        <View style={{ flex: 1, backgroundColor: "#111", paddingTop: 35 }}>
          <View style={styles.barra}>
            <Pressable onPress={() => setZoomAberto(false)}>
              <Text style={{ color: "white" }}>Fechar</Text>
            </Pressable>
            <Pressable onPress={() => setZoom((z) => Math.max(1, z - 0.5))}>
              <Text style={{ color: "white" }}>− Zoom</Text>
            </Pressable>
            <Pressable onPress={() => setZoom((z) => Math.min(3, z + 0.5))}>
              <Text style={{ color: "white" }}>+ Zoom</Text>
            </Pressable>
          </View>
          <ScrollView>
            <ScrollView horizontal>
              <Image
                source={
                  typeof fotos[
                    Math.min(fotos.length - 1, Math.max(0, fotoAtual))
                  ] === "string"
                    ? {
                        uri: fotos[
                          Math.min(fotos.length - 1, Math.max(0, fotoAtual))
                        ] as string,
                      }
                    : (fotos[
                        Math.min(fotos.length - 1, Math.max(0, fotoAtual))
                      ] as number)
                }
                style={{ width: width * zoom, height: 400 * zoom }}
                resizeMode="contain"
              />
            </ScrollView>
          </ScrollView>
        </View>
      </Modal>
      <ProModal
        visible={modalAberto}
        onClose={() => setModalAberto(false)}
        onActivate={ativarPro}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: Colors.background },
  barra: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  voltar: { color: Colors.primary, fontSize: 15, fontWeight: "700" },
  contador: {
    textAlign: "center",
    marginVertical: 8,
    color: Colors.textSecondary,
  },
  conteudo: { padding: 20 },
  titulo: {
    fontSize: 24,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 6,
  },
  cinza: { fontSize: 14, color: Colors.textSecondary, lineHeight: 23 },
  linha: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 16,
  },
  preco: { fontSize: 24, fontWeight: "800", color: Colors.primary },
  botaoBorda: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 12,
    alignItems: "center",
    padding: 12,
    marginBottom: 14,
  },
  botaoClaro: { color: Colors.primary, fontWeight: "700" },
  descricao: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 4,
    marginBottom: 24,
  },
  secao: {
    fontSize: 17,
    fontWeight: "800",
    color: Colors.text,
    marginBottom: 12,
  },
  nutricao: {
    backgroundColor: "white",
    borderRadius: 14,
    padding: 18,
    minHeight: 160,
    justifyContent: "center",
  },
  bloqueio: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    gap: 12,
  },
  bloqueioTexto: { fontWeight: "800", color: Colors.text },
  botao: { backgroundColor: Colors.primary, padding: 12, borderRadius: 12 },
  botaoTexto: { color: "white", fontWeight: "700" },
});
