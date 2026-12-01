import ProModal from "@/components/ProModal";
import { Colors } from "@/constants/theme";
import { carregarPratos } from "@/data/cardapioStorage";
import { CATEGORIES, MOCK_DISHES } from "@/data/mockDishes";
import type { Dish } from "@/types/dish";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("near_you");
  const [pratos, setPratos] = useState<Dish[]>(MOCK_DISHES);
  const [cupons, setCupons] = useState<string[]>([]);
  const [isPro, setIsPro] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);

  // Sempre que voltar para a Home, carrega favoritos, cupons e plano salvos.
  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      async function carregar() {
        try {
          const [favoritosSalvos, cuponsSalvos, proSalvo, cardapio] =
            await Promise.all([
              AsyncStorage.getItem("gp_favoritos"),
              AsyncStorage.getItem("gp_cupons"),
              AsyncStorage.getItem("gp_pro"),
              carregarPratos(),
            ]);
          if (!ativo) return;
          const favoritos: string[] | null = favoritosSalvos
            ? JSON.parse(favoritosSalvos)
            : null;
          setPratos(
            cardapio.map((prato) => ({
              ...prato,
              isFavorite: favoritos
                ? favoritos.includes(prato.id)
                : !!prato.isFavorite,
            })),
          );
          const dados = cuponsSalvos ? JSON.parse(cuponsSalvos) : null;
          setCupons(dados?.data === new Date().toDateString() ? dados.ids : []);
          setIsPro(proSalvo === "true");
        } catch (erro) {
          console.log("Erro ao carregar Home", erro);
        }
      }
      carregar();
      return () => {
        ativo = false;
      };
    }, []),
  );

  const filtrados = pratos.filter((prato) => {
    const termo = busca.toLowerCase();
    const encontrou =
      prato.name.toLowerCase().includes(termo) ||
      prato.restaurant.toLowerCase().includes(termo);
    return (
      encontrou && (categoria === "near_you" || prato.category === categoria)
    );
  });

  async function favoritar(prato: Dish) {
    const alterados = pratos.map((item) =>
      item.id === prato.id ? { ...item, isFavorite: !item.isFavorite } : item,
    );
    setPratos(alterados);
    const ids = alterados
      .filter((item) => item.isFavorite)
      .map((item) => item.id);
    await AsyncStorage.setItem("gp_favoritos", JSON.stringify(ids));
  }

  async function resgatarCupom(prato: Dish) {
    if (cupons.includes(prato.id)) {
      Alert.alert("Cupom já resgatado", "Você já resgatou este cupom hoje.");
      return;
    }
    if (!isPro && cupons.length >= 2) {
      setModalAberto(true);
      return;
    }
    const novos = [...cupons, prato.id];
    setCupons(novos);
    await AsyncStorage.setItem(
      "gp_cupons",
      JSON.stringify({ data: new Date().toDateString(), ids: novos }),
    );
    Alert.alert(
      "Cupom resgatado!",
      `Seu cupom para ${prato.name} foi salvo em Pedidos > Cupons.`,
    );
  }

  async function ativarPro() {
    await AsyncStorage.setItem("gp_pro", "true");
    setIsPro(true);
    setModalAberto(false);
    Alert.alert("PRO ativado", "Demonstração ativada sem cobrança.");
  }

  return (
    <SafeAreaView style={styles.tela} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.cabecalho}>
          <Text style={styles.logo}>🍽 GastroPulse</Text>
          <Pressable onPress={() => setModalAberto(true)} style={styles.pass}>
            <Text style={styles.passTexto}>
              {isPro ? "👑 PRO ativo" : "👑 Seja PRO"}
            </Text>
          </Pressable>
        </View>
        <Text style={styles.saudacao}>Olá! 👋</Text>
        <Text style={styles.subtitulo}>O que você quer comer hoje?</Text>

        <TextInput
          style={styles.busca}
          placeholder="Buscar pratos ou restaurantes..."
          value={busca}
          onChangeText={setBusca}
          placeholderTextColor={Colors.textMuted}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categorias}
        >
          {CATEGORIES.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => setCategoria(item.id)}
              style={[
                styles.categoria,
                categoria === item.id && styles.categoriaAtiva,
              ]}
            >
              <Text
                style={[
                  styles.categoriaTexto,
                  categoria === item.id && styles.categoriaTextoAtiva,
                ]}
              >
                {item.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.secao}>Pratos em destaque</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cards}
        >
          {filtrados.map((prato) => (
            <View
              key={prato.id}
              style={[styles.card, { width: Math.min(width - 56, 340) }]}
            >
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/prato/[id]",
                    params: { id: prato.id },
                  })
                }
              >
                <Image
                  source={
                    typeof prato.image === "string"
                      ? { uri: prato.image }
                      : prato.image
                  }
                  style={styles.imagem}
                />
                <View style={styles.dados}>
                  <Text style={styles.nome}>{prato.name}</Text>
                  <Text style={styles.cinza}>
                    {prato.restaurant} • {prato.distance}
                  </Text>
                  <Text style={styles.cinza}>⏱ {prato.prepTime}</Text>
                  <Text style={styles.preco}>
                    R$ {prato.price.toFixed(2).replace(".", ",")}
                  </Text>
                </View>
              </Pressable>
              <View style={styles.acoes}>
                <Pressable
                  onPress={() => favoritar(prato)}
                  style={styles.favoritar}
                >
                  <Text style={styles.botaoClaro}>
                    {prato.isFavorite ? "♥ Salvo" : "♡ Favoritar"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => resgatarCupom(prato)}
                  style={styles.resgatar}
                >
                  <Text style={styles.botaoTexto}>
                    {cupons.includes(prato.id)
                      ? "✓ Resgatado"
                      : "Resgatar cupom"}
                  </Text>
                </Pressable>
              </View>
            </View>
          ))}
        </ScrollView>
        {filtrados.length === 0 && (
          <Text style={styles.vazio}>Nenhum prato encontrado.</Text>
        )}

        <Pressable
          style={styles.banner}
          onPress={() => (isPro ? null : setModalAberto(true))}
        >
          <Text style={styles.bannerTexto}>
            🎟 Cupons de hoje: {cupons.length}
            {isPro ? " (ilimitados com PRO)" : "/2 no plano grátis"}
          </Text>
        </Pressable>
      </ScrollView>
      <ProModal
        visible={modalAberto}
        onClose={() => setModalAberto(false)}
        onActivate={ativarPro}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: Colors.background },
  conteudo: { paddingBottom: 32 },
  cabecalho: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    margin: 20,
  },
  logo: { fontSize: 19, fontWeight: "800", color: Colors.primary },
  pass: { backgroundColor: Colors.primaryLight, padding: 10, borderRadius: 16 },
  passTexto: { color: Colors.primary, fontWeight: "700", fontSize: 12 },
  saudacao: {
    fontSize: 23,
    fontWeight: "800",
    color: Colors.text,
    marginHorizontal: 20,
  },
  subtitulo: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  busca: {
    backgroundColor: "white",
    marginHorizontal: 20,
    marginBottom: 18,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    color: Colors.text,
  },
  categorias: { paddingHorizontal: 20, gap: 8, marginBottom: 20 },
  categoria: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoriaAtiva: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoriaTexto: { color: Colors.textSecondary, fontWeight: "600" },
  categoriaTextoAtiva: { color: "white" },
  secao: {
    fontSize: 20,
    fontWeight: "800",
    color: Colors.text,
    marginHorizontal: 20,
    marginBottom: 14,
  },
  cards: { paddingHorizontal: 20, gap: 12 },
  card: {
    backgroundColor: "white",
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  imagem: { width: "100%", height: 205 },
  dados: { padding: 14, gap: 5 },
  nome: { fontWeight: "800", fontSize: 17, color: Colors.text },
  cinza: { fontSize: 13, color: Colors.textSecondary },
  preco: {
    color: Colors.primary,
    fontWeight: "800",
    fontSize: 20,
    marginTop: 5,
  },
  acoes: { flexDirection: "row", padding: 12, gap: 8 },
  favoritar: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.primary,
    padding: 10,
    alignItems: "center",
    flex: 1,
  },
  resgatar: {
    borderRadius: 10,
    backgroundColor: Colors.primary,
    padding: 10,
    alignItems: "center",
    flex: 1,
  },
  botaoClaro: { color: Colors.primary, fontWeight: "700", fontSize: 12 },
  botaoTexto: { color: "white", fontWeight: "700", fontSize: 12 },
  vazio: { color: Colors.textMuted, marginHorizontal: 20 },
  banner: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 12,
    margin: 20,
    padding: 15,
  },
  bannerTexto: {
    color: Colors.primary,
    fontWeight: "700",
    textAlign: "center",
  },
});
