import OrderCard from "@/components/orders/OrderCard";
import { Colors } from "@/constants/theme";
import { carregarPratos } from "@/data/cardapioStorage";
import { MOCK_DISHES } from "@/data/mockDishes";
import { mockOrders } from "@/data/mockOrders";
import {
  carregarPedidos,
  registrarSincronizacao,
  salvarPedidos,
} from "@/data/pedidosStorage";
import type { Dish } from "@/types/dish";
import type { Order } from "@/types/order";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
type Aba = "ativos" | "historico" | "salvos" | "cupons";
export default function PedidosScreen() {
  const router = useRouter();
  const [aba, setAba] = useState<Aba>("ativos");
  const [pedidos, setPedidos] = useState<Order[]>(mockOrders);
  const [pratos, setPratos] = useState<Dish[]>(MOCK_DISHES);
  const [favoritos, setFavoritos] = useState<string[]>(
    MOCK_DISHES.filter((d) => d.isFavorite).map((d) => d.id),
  );
  const [cupons, setCupons] = useState<string[]>([]);
  const [online, setOnline] = useState(true);
  const [carregado, setCarregado] = useState(false);
  const [pratoId, setPratoId] = useState(MOCK_DISHES[0].id);
  const [quantidade, setQuantidade] = useState(1);
  const [isPro, setIsPro] = useState(false);
  useEffect(() => {
    let ativo = true;
    async function carregar() {
      try {
        const dados = await carregarPedidos();
        if (ativo && dados) {
          setPedidos(dados);
        }
        if (ativo) setCarregado(true);
      } catch (erro) {
        console.error("Erro ao carregar pedidos:", erro);
      }
    }
    carregar();
    const cancelar = NetInfo.addEventListener((rede) =>
      setOnline(rede.isConnected !== false),
    );
    return () => {
      ativo = false;
      cancelar();
    };
  }, []);
  useEffect(() => {
    if (Platform.OS === "web") return;
    if (!carregado || !online) return;
    setPedidos((atuais) => {
      if (!atuais.some((p) => !p.isSynced)) return atuais;
      return atuais.map((p) => ({
        ...p,
        isSynced: true,
      }));
    });
  }, [online, carregado]);
  useFocusEffect(
    useCallback(() => {
      async function carregarExtras() {
        setPratos(await carregarPratos());
        setIsPro((await AsyncStorage.getItem("gp_pro")) === "true");
        const salvos = await AsyncStorage.getItem("gp_favoritos");
        if (salvos) setFavoritos(JSON.parse(salvos));
        const dados = await AsyncStorage.getItem("gp_cupons");
        if (!dados) {
          setCupons([]);
          return;
        }
        const info = JSON.parse(dados);
        setCupons(info.data === new Date().toDateString() ? info.ids : []);
      }
      carregarExtras();
    }, []),
  );
  // Guarda os pedidos e registra a sincronização.
  useEffect(() => {
    if (!carregado) return;
    async function salvar() {
      try {
        await salvarPedidos(pedidos);
        if (Platform.OS === "web" && pedidos.some((p) => !p.isSynced)) {
          await registrarSincronizacao();
        }
      } catch (erro) {
        console.error("Erro ao salvar ou sincronizar:", erro);
      }
    }
    salvar();
  }, [pedidos, carregado]);
  // Atualiza a tela quando os pedidos são sincronizados.
  useEffect(() => {
    if (Platform.OS !== "web") return;
    if (!("serviceWorker" in navigator)) return;

    async function receberMensagem(event: MessageEvent) {
      if (event.data?.type !== "PEDIDOS_SINCRONIZADOS") return;

      try {
        const dados = await carregarPedidos();

        if (!dados) return;

        setPedidos((atuais) => {
          let alterou = false;

          const atualizados = atuais.map((pedido) => {
            const salvo = dados.find((p) => p.id === pedido.id);

            if (salvo?.isSynced && !pedido.isSynced) {
              alterou = true;

              return {
                ...pedido,
                isSynced: true,
              };
            }

            return pedido;
          });

          return alterou ? atualizados : atuais;
        });
      } catch (erro) {
        console.error("Erro ao atualizar pedidos:", erro);
      }
    }

    navigator.serviceWorker.addEventListener("message", receberMensagem);

    return () => {
      navigator.serviceWorker.removeEventListener("message", receberMensagem);
    };
  }, []);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    if (!online || !carregado) return;
    registrarSincronizacao().catch((erro) => {
      console.error("Erro na sincronização:", erro);
    });
  }, [online, carregado]);
  function criarPedido() {
    if (!carregado) return;
    const prato = pratos.find((d) => d.id === pratoId);
    if (!prato) return;
    const novo: Order = {
      id: String(Date.now()),
      dishId: prato.id,
      quantity: quantidade,
      total: prato.price * quantidade,
      status: "received",
      createdAt: new Date().toISOString(),
      isSynced: Platform.OS === "web" ? false : online,
      priority: isPro,
    };
    setPedidos((atuais) => [novo, ...atuais]);
    setQuantidade(1);
    if (Platform.OS === "web") {
      if (typeof navigator.vibrate === "function") navigator.vibrate(100);
    } else {
      Vibration.vibrate(100);
    }
  }
  function avancarPedido(id: string) {
    if (!carregado) return;
    setPedidos((atuais) =>
      atuais.map((pedido) => {
        if (pedido.id !== id) return pedido;
        const proximo: Record<Order["status"], Order["status"]> = {
          received: "preparing",
          preparing: "delivering",
          delivering: "delivered",
          delivered: "delivered",
        };
        return { ...pedido, status: proximo[pedido.status] };
      }),
    );
  }
  const listaPedidos = pedidos.filter((p) =>
    aba === "ativos" ? p.status !== "delivered" : p.status === "delivered",
  );
  if (aba === "ativos") {
    listaPedidos.sort(
      (a, b) =>
        Number(!!b.priority) - Number(!!a.priority) ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }
  const listaPratos = pratos.filter((d) =>
    aba === "salvos" ? favoritos.includes(d.id) : cupons.includes(d.id),
  );
  return (
    <SafeAreaView style={styles.tela} edges={["top"]}>
      <Text style={styles.titulo}>Meus Pedidos</Text>
      <Text style={styles.subtitulo}>
        {online ? "Conectado" : "Sem internet: seus pedidos serão salvos"}
      </Text>
      <View style={styles.abas}>
        {(["ativos", "historico", "salvos", "cupons"] as Aba[]).map((item) => (
          <Pressable
            key={item}
            onPress={() => setAba(item)}
            style={[styles.aba, aba === item && styles.abaAtiva]}
          >
            <Text style={[styles.textoAba, aba === item && styles.textoAtivo]}>
              {item === "ativos"
                ? "Andamento"
                : item === "historico"
                  ? "Histórico"
                  : item === "salvos"
                    ? "Salvos"
                    : "Cupons"}
            </Text>
          </Pressable>
        ))}
      </View>
      {aba === "ativos" || aba === "historico" ? (
        <FlatList
          data={listaPedidos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <OrderCard
              order={item}
              dish={pratos.find((d) => d.id === item.dishId)}
              onAdvance={
                aba === "ativos" ? () => avancarPedido(item.id) : undefined
              }
            />
          )}
          contentContainerStyle={styles.conteudo}
          ListEmptyComponent={
            <Text style={styles.vazio}>Nenhum pedido nesta categoria.</Text>
          }
          ListHeaderComponent={
            aba === "ativos" ? (
              <View style={styles.novoPedido}>
                <Text style={styles.nome}>Novo pedido (teste)</Text>
                <Text style={styles.destaque}>
                  {isPro ? "PRO: preparo prioritário" : "Free: preparo normal"}
                </Text>
                {pratos.map((prato) => (
                  <Pressable
                    key={prato.id}
                    onPress={() => setPratoId(prato.id)}
                    style={styles.opcao}
                  >
                    <Text
                      style={{
                        color:
                          pratoId === prato.id ? Colors.primary : Colors.text,
                      }}
                    >
                      {pratoId === prato.id ? "● " : "○ "}
                      {prato.name}
                    </Text>
                  </Pressable>
                ))}
                <View style={styles.linha}>
                  <Pressable
                    onPress={() => setQuantidade((q) => Math.max(1, q - 1))}
                    style={styles.quantidade}
                  >
                    <Text>−</Text>
                  </Pressable>
                  <Text>{quantidade}</Text>
                  <Pressable
                    onPress={() => setQuantidade((q) => q + 1)}
                    style={styles.quantidade}
                  >
                    <Text>+</Text>
                  </Pressable>
                  <Pressable onPress={criarPedido} style={styles.criar}>
                    <Text style={styles.criarTexto}>Criar pedido</Text>
                  </Pressable>
                </View>
              </View>
            ) : undefined
          }
        />
      ) : (
        <FlatList
          data={listaPratos}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.conteudo}
          ListEmptyComponent={
            <Text style={styles.vazio}>Nenhum item por aqui ainda.</Text>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.pratoCard}
              onPress={() =>
                router.push({
                  pathname: "/prato/[id]",
                  params: { id: item.id },
                })
              }
            >
              <Image
                source={
                  typeof item.image === "string"
                    ? { uri: item.image }
                    : item.image
                }
                style={styles.imagem}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.nome}>{item.name}</Text>
                <Text style={styles.subtitulo}>{item.restaurant}</Text>
                <Text style={styles.destaque}>
                  {aba === "salvos" ? "Prato favorito" : "Cupom resgatado"}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: Colors.background },
  titulo: {
    marginTop: 14,
    marginHorizontal: 20,
    fontSize: 24,
    fontWeight: "800",
    color: Colors.text,
  },
  subtitulo: {
    marginHorizontal: 20,
    marginTop: 5,
    color: Colors.textSecondary,
    fontSize: 13,
  },
  abas: {
    flexDirection: "row",
    marginHorizontal: 12,
    marginTop: 20,
    marginBottom: 8,
    gap: 4,
  },
  aba: { flex: 1, alignItems: "center", paddingVertical: 11, borderRadius: 10 },
  abaAtiva: { backgroundColor: Colors.primary },
  textoAba: { fontSize: 11, fontWeight: "700", color: Colors.textSecondary },
  textoAtivo: { color: "#FFF" },
  conteudo: { padding: 16, paddingBottom: 30, flexGrow: 1 },
  vazio: { textAlign: "center", padding: 24, color: Colors.textSecondary },
  novoPedido: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  nome: { fontSize: 15, fontWeight: "700", color: Colors.text },
  opcao: { paddingVertical: 9 },
  linha: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14 },
  quantidade: {
    width: 30,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 8,
  },
  criar: {
    flex: 1,
    alignItems: "center",
    padding: 12,
    backgroundColor: Colors.primary,
    borderRadius: 10,
  },
  criarTexto: { color: "#FFF", fontWeight: "700" },
  pratoCard: {
    backgroundColor: "#FFF",
    flexDirection: "row",
    gap: 12,
    padding: 12,
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  imagem: { width: 84, height: 84, borderRadius: 10 },
  destaque: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 8,
  },
});
